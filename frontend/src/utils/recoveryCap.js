// A stop for the automatic reconnect loop (VITE_RTC_RECONNECT_CAP, off unless set).
// Without it a page whose peer is gone (and that missed the "left" event) asks
// for an ICE restart every 15 s for as long as the tab is open.
//
// Same interface as retryBackoff.js's createRestartRequestBackoff
// ({ tryAcquire, reset }), plus:
//   begin(now)      - the loop is running (starts the 5 min clock once)
//   exhausted(now)  - stop the loop: 5 min of continuous trouble, or 8 requests
// reset() (called on connect, peer joined, network back, Retry) starts it all
// again, so a later problem gets the full budget.

export function reconnectCapEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

export const CAP_REQUEST_DELAYS_MS = [5000, 10000, 20000, 40000, 60000];
export const CAP_MAX_REQUESTS = 8;
export const CAP_MAX_TROUBLE_MS = 5 * 60 * 1000;

export function createRecoveryCap({
  delays = CAP_REQUEST_DELAYS_MS,
  maxRequests = CAP_MAX_REQUESTS,
  maxTroubleMs = CAP_MAX_TROUBLE_MS,
} = {}) {
  let sent = 0;
  let lastSentAt = 0;
  let troubleSince = null;
  return {
    tryAcquire(now = Date.now()) {
      if (troubleSince === null) troubleSince = now;
      if (sent >= maxRequests) return false;
      if (sent > 0 && now - lastSentAt < delays[Math.min(sent, delays.length) - 1]) return false;
      sent += 1;
      lastSentAt = now;
      return true;
    },
    begin(now = Date.now()) {
      if (troubleSince === null) troubleSince = now;
    },
    exhausted(now = Date.now()) {
      return sent >= maxRequests || (troubleSince !== null && now - troubleSince >= maxTroubleMs);
    },
    reset() {
      sent = 0;
      lastSentAt = 0;
      troubleSince = null;
    },
    get sent() {
      return sent;
    },
  };
}

// After our join is confirmed: how long to wait for "peer joined" before
// treating a peer we still think is here as gone.
export const PEER_PRESENT_PROBE_MS = 3000;

// After that probe finds no peer, how long our media may still look connected
// (it can take a few seconds to notice they are gone) before we stop waiting
// for it to drop. A connection that stays up for this long is left alone.
export const PEER_ABSENT_MEDIA_WAIT_MS = 30000;
