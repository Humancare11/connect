// Cloudflare Realtime TURN: short-lived credentials minted server-side, offered
// next to our own coturn (utils/iceServers.js). Off unless
// TURN_PROVIDER=cloudflare. Any problem yields null, so callers carry on with
// coturn only. The key id and API token are never logged or returned.
// https://developers.cloudflare.com/realtime/turn/generate-credentials/

const API_BASE = "https://rtc.live.cloudflare.com/v1/turn/keys";
const DEFAULT_TTL_SECONDS = 6 * 60 * 60;
const MIN_TTL_SECONDS = 600;
const MAX_TTL_SECONDS = 48 * 60 * 60; // Cloudflare's limit
const DEFAULT_TIMEOUT_MS = 1500;
const COOLDOWN_MS = 60_000;
const MAX_CACHED = 2000;

// UDP 3478, TCP 3478 and TLS 443. Offering every URL Cloudflare returns only
// slows candidate gathering (and browsers block its port 53).
const WANTED_URLS = [/^turn:[^?]+:3478\?transport=(udp|tcp)$/i, /^turns:[^?]+:443\?transport=tcp$/i];

const providerName = (env) => String(env.TURN_PROVIDER || "none").trim().toLowerCase() || "none";
const isCloudflareEnabled = (env = process.env) => providerName(env) === "cloudflare";

// A startup warning, or "" when the settings are coherent.
function turnProviderWarning(env = process.env) {
  const name = providerName(env);
  if (name === "none") return "";
  if (name !== "cloudflare") return "TURN_PROVIDER is not 'cloudflare' or 'none'; using coturn only.";
  const missing = ["CLOUDFLARE_TURN_KEY_ID", "CLOUDFLARE_TURN_API_TOKEN"].filter((key) => !env[key]);
  return missing.length ? `TURN_PROVIDER=cloudflare but ${missing.join(" and ")} is not set; using coturn only.` : "";
}

const boundedNumber = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
};

// The documented shape is an array; accept a single object too.
function pickTurnEntry(body) {
  for (const entry of [].concat(body?.iceServers || [])) {
    const urls = [].concat(entry?.urls || []).filter((url) => WANTED_URLS.some((re) => re.test(String(url))));
    if (urls.length && typeof entry.username === "string" && typeof entry.credential === "string") {
      return { urls, username: entry.username, credential: entry.credential };
    }
  }
  return null;
}

function createCloudflareTurn({ env = process.env, fetchImpl, now = Date.now, log = console.warn } = {}) {
  const cache = new Map(); // identifier -> { urls, username, credential, expiresAt }
  const inFlight = new Map();
  let blockedUntil = 0;

  async function mint(identifier, ttlSeconds) {
    const startedAt = now();
    const fail = (why) => {
      blockedUntil = now() + COOLDOWN_MS;
      log(`[turn] Cloudflare credentials unavailable (${why}); using coturn only for ${COOLDOWN_MS / 1000}s.`);
      return null;
    };
    try {
      const res = await (fetchImpl || fetch)(
        `${API_BASE}/${encodeURIComponent(env.CLOUDFLARE_TURN_KEY_ID)}/credentials/generate-ice-servers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.CLOUDFLARE_TURN_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ttl: ttlSeconds }),
          signal: AbortSignal.timeout(
            boundedNumber(env.CLOUDFLARE_TURN_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, 100, 10_000),
          ),
        },
      );
      if (!res.ok) return fail(`HTTP ${res.status}`);
      const entry = pickTurnEntry(await res.json());
      if (!entry) return fail("unexpected response");
      // Counted from before the request, so never later than the real expiry.
      const minted = { ...entry, expiresAt: startedAt + ttlSeconds * 1000 };
      cache.delete(identifier);
      cache.set(identifier, minted);
      if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
      return minted;
    } catch (error) {
      // The name only: a message could repeat the request URL.
      return fail(error?.name === "TimeoutError" ? "timeout" : error?.name || "request failed");
    }
  }

  // { urls, username, credential, ttlSeconds (what is left) } or null.
  async function getServer(identifier) {
    if (!isCloudflareEnabled(env) || turnProviderWarning(env)) return null;
    const key = String(identifier || "anonymous");
    const ttlSeconds = boundedNumber(env.CLOUDFLARE_TURN_TTL_SECONDS, DEFAULT_TTL_SECONDS, MIN_TTL_SECONDS, MAX_TTL_SECONDS);

    // Reused only while at least half its life remains.
    let entry = cache.get(key);
    if (!entry || entry.expiresAt - now() < (ttlSeconds * 1000) / 2) {
      if (now() < blockedUntil) return null;
      if (!inFlight.has(key)) inFlight.set(key, mint(key, ttlSeconds).finally(() => inFlight.delete(key)));
      entry = await inFlight.get(key);
    }
    if (!entry) return null;
    return {
      urls: [...entry.urls],
      username: entry.username,
      credential: entry.credential,
      ttlSeconds: Math.floor((entry.expiresAt - now()) / 1000),
    };
  }

  return { getServer };
}

module.exports = { createCloudflareTurn, isCloudflareEnabled, turnProviderWarning, DEFAULT_TTL_SECONDS };
