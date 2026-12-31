// "Is this customer covered right now?" Two modes per partner:
//   token     - trust the policy fields the partner signed into the token.
//   verifyUrl - ask the partner's server (server-to-server, 3 s timeout, fail closed). A successful answer is cached for
//               10 minutes so reopening the page does not hit the partner every time.
const crypto = require("crypto");
const { fail } = require("./errors");
const { policyIsActive } = require("./tokenVerifier");
const { postJson } = require("./safeHttp");
const { decryptPHI } = require("../../utils/phiCrypto");

const CACHE_MAX = 5000;
const cache = new Map(); // key -> expiresAt (ms)
const NGROK_HOST_RE = /\.ngrok(?:-free)?\.(?:dev|app|io)$/i;

const cacheKey = (partner, claims) => `${partner._id}:${claims.externalId}:${claims.policy?.number || ""}`;

function remember(key, ttlMs, now) {
  if (cache.size >= CACHE_MAX) {
    for (const [k, exp] of cache) if (exp <= now) cache.delete(k);
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  }
  cache.set(key, now + ttlMs);
}

// The partner can check that the call is ours with the same HMAC scheme as webhooks, when a webhook secret exists.
function signatureHeaders(config, rawBody, now) {
  const secret = config.webhook?.secretEnc ? decryptPHI(config.webhook.secretEnc)?.secret : "";
  if (!secret) return {};
  const timestamp = String(Math.floor(now / 1000));
  const mac = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return { "X-Humancare-Timestamp": timestamp, "X-Humancare-Signature": `sha256=${mac}` };
}

function devNgrokHeaders(verifyUrl) {
  if (process.env.NODE_ENV === "production") return {};
  if (String(process.env.WL_NGROK_SKIP_BROWSER_WARNING || "").trim().toLowerCase() !== "true") return {};
  try {
    const { hostname } = new URL(verifyUrl);
    return NGROK_HOST_RE.test(hostname) ? { "ngrok-skip-browser-warning": "true" } : {};
  } catch {
    return {};
  }
}

// Resolves when the customer is covered. Throws policy_inactive (not covered) or policy_unverified (could not find out).
async function assertEligible({ partner, config, claims }, { now = Date.now(), post = postJson } = {}) {
  if (config.eligibility.mode !== "verifyUrl") {
    if (!policyIsActive(claims.policy, now)) throw fail("policy_inactive", 403);
    return;
  }

  if (!claims?.externalId) throw fail("policy_inactive", 403);
  const policyNumber = claims.policy?.number || "";
  const key = cacheKey(partner, claims);
  if ((cache.get(key) || 0) > now) return;

  const body = policyNumber ? { customerId: claims.externalId, policyNumber } : { customerId: claims.externalId };
  const rawBody = JSON.stringify(body);
  let reply;
  try {
    reply = await post(config.eligibility.verifyUrl, rawBody, {
      timeoutMs: config.eligibility.timeoutMs || 3000,
      headers: {
        ...devNgrokHeaders(config.eligibility.verifyUrl),
        ...signatureHeaders(config, rawBody, now),
      },
    });
  } catch {
    throw fail("policy_unverified", 503);
  }
  let answer;
  try {
    answer = JSON.parse(reply.body);
  } catch {
    answer = null;
  }
  if (reply.status < 200 || reply.status >= 300 || typeof answer?.active !== "boolean") throw fail("policy_unverified", 503);
  if (!answer.active) throw fail("policy_inactive", 403);
  remember(key, (config.eligibility.cacheSeconds || 600) * 1000, now);
}

const clearEligibilityCache = () => cache.clear();

module.exports = { assertEligible, clearEligibilityCache };
