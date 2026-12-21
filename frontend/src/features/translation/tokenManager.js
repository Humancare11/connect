// Keeps a valid Azure Speech token for the call.
//
//   • One token at a time, shared by the recognizer and the voice. It is NEVER fetched per sentence.
//   • Refreshed about 60 seconds before it runs out (the server says how long it has: expiresInSeconds), not on a fixed timer.
//   • Fetches are single-flight: many callers asking at once cause one request.
//   • A failed refresh is retried with backoff while the old token is still good; the call is never interrupted by it.
//   • Permanent refusals (403 not a participant, 404 feature off, 429 the per-appointment cap) stop the retrying.
import { backoffDelay, statusOf, retryAfterMs } from "./backoff.js";

export const REFRESH_BEFORE_MS = 60 * 1000;
const MIN_REFRESH_DELAY_MS = 5000;
const USABLE_MARGIN_MS = 5000; // a token with less than this left is treated as expired
export const RETRY_MAX_MS = 2 * 60 * 1000; // with retryRefusals: the longest wait between two tries (unless the server says Retry-After)

const PERMANENT = new Set([400, 403, 404]);
// The server itself keeps failing (e.g. 502 = Azure refuses the key). Every request counts against the per-appointment cap,
// so after this many in a row we stop until the person picks a language again (reset()) or reloads.
export const MAX_SERVER_FAILURES = 3;

export function createTokenManager({
  fetchToken, // async () => { token, region, expiresInSeconds }   (throws an axios-style error on failure)
  onToken = () => {},
  onPermanentFailure = () => {},
  onRefreshError = () => {}, // ({ status, code }) every failed fetch, for the diagnostics only (codes, never the token)
  refreshBeforeMs = REFRESH_BEFORE_MS, // how long before the end a token is refreshed (TRANSCRIPT_TOKEN_EARLY_REFRESH: 2 minutes)
  // TRANSCRIPT_TOKEN_RETRY: a 429 (any code) or a run of server errors is never a permanent stop: tried again after Retry-After or with
  // backoff (up to RETRY_MAX_MS). Only 400 / 403 / 404 (not a participant, feature off, consent, ended) stop for good.
  retryRefusals = false,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  random = Math.random,
} = {}) {
  let current = null; // { token, region, expiresAt }
  let timer = null;
  let inflight = null;
  let attempts = 0;
  let stopped = false;
  let permanentlyFailed = false;
  let serverFailures = 0; // consecutive 5xx answers
  // Read-only numbers for the health line (stats()). Nothing below reads them back: they never change what this manager does.
  const counts = { refreshes: 0, failures: 0, lastStatus: 0, lastCode: "", permanentReason: "", issuedAt: null };

  // `floor` keeps a normal refresh from being scheduled absurdly soon; a RETRY after a failure follows the backoff exactly.
  function schedule(delayMs, { floor = MIN_REFRESH_DELAY_MS } = {}) {
    clearTimer(timer);
    timer = null;
    if (stopped || permanentlyFailed) return;
    timer = setTimer(() => { timer = null; refresh().catch(() => {}); }, Math.max(floor, delayMs));
  }

  function refresh() {
    if (stopped) return Promise.reject(new Error("token manager stopped"));
    if (inflight) return inflight;
    inflight = (async () => {
      try {
        const res = await fetchToken();
        const token = res && typeof res.token === "string" ? res.token : "";
        const seconds = Number(res && res.expiresInSeconds);
        if (!token || !Number.isFinite(seconds) || seconds <= 0) throw Object.assign(new Error("bad token answer"), { response: { status: 502 } });
        current = { token, region: String(res.region || ""), expiresAt: now() + seconds * 1000 };
        counts.refreshes += 1; counts.lastStatus = 200; counts.lastCode = ""; counts.issuedAt = now();
        attempts = 0;
        serverFailures = 0;
        schedule(seconds * 1000 - refreshBeforeMs);
        onToken({ token: current.token, region: current.region });
        return current;
      } catch (error) {
        const status = statusOf(error);
        const code = error && error.response && error.response.data && typeof error.response.data.code === "string" ? error.response.data.code : "";
        counts.failures += 1; counts.lastStatus = Number.isInteger(status) ? status : 0; counts.lastCode = code;
        try { onRefreshError({ status: counts.lastStatus, code }); } catch { /* diagnostics only */ }
        if (retryRefusals && !PERMANENT.has(status)) {
          const wait = retryAfterMs(error) ?? backoffDelay(attempts, { random, maxMs: RETRY_MAX_MS });
          attempts += 1;
          schedule(wait, { floor: 0 });
        } else if (PERMANENT.has(status) || (status === 429 && error.response && error.response.data && error.response.data.code === "appointment_cap")) {
          permanentlyFailed = true;
          counts.permanentReason = code || `status_${status}`;
          onPermanentFailure({ status });
        } else if (status >= 500 && (serverFailures += 1) >= MAX_SERVER_FAILURES) {
          permanentlyFailed = true;
          counts.permanentReason = "server_errors";
          onPermanentFailure({ status, reason: "server_errors" });
        } else {
          const wait = retryAfterMs(error) ?? backoffDelay(attempts, { random });
          attempts += 1;
          schedule(wait, { floor: 0 });
        }
        throw error;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  // A token that is good for at least a few more seconds, fetching one if needed.
  async function getToken() {
    if (current && current.expiresAt - now() > USABLE_MARGIN_MS) return { token: current.token, region: current.region };
    const fresh = await refresh();
    return { token: fresh.token, region: fresh.region };
  }

  return {
    getToken,
    refresh,
    peek: () => (current ? { token: current.token, region: current.region, expiresAt: current.expiresAt } : null),
    isPermanentlyFailed: () => permanentlyFailed,
    // A token that is still good for a few seconds is in hand (nothing has to wait for the next fetch).
    hasUsableToken: () => Boolean(current && current.expiresAt - now() > USABLE_MARGIN_MS),
    // Numbers and codes only (never the token): how old the current token is, how long it has left, how many refreshes and failures.
    stats() {
      const t = now();
      return {
        ageMs: counts.issuedAt === null ? -1 : Math.max(0, t - counts.issuedAt),
        expiresInMs: current ? current.expiresAt - t : -1,
        refreshes: counts.refreshes,
        failures: counts.failures,
        lastStatus: counts.lastStatus,
        lastCode: counts.lastCode,
        permanentlyFailed,
        permanentReason: permanentlyFailed ? counts.permanentReason : "",
      };
    },
    // The person asked again (picked a language): allow a new try after the "server keeps failing" stop. Real refusals stay.
    resetServerFailures() {
      if (!permanentlyFailed || stopped || serverFailures < MAX_SERVER_FAILURES) return false;
      permanentlyFailed = false; serverFailures = 0; attempts = 0;
      return true;
    },
    stop() { stopped = true; clearTimer(timer); timer = null; },
  };
}
