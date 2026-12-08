// Retry while the socket is connected but not confirmed in the room: a rebuild
// would go nowhere (the direct call even ignored the tap). Ask to join again,
// then rebuild once the server confirms. VITE_RTC_RETRY_REJOIN, off unless set.

export const retryRejoinEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

export const REJOIN_TAP_GAP_MS = 10_000;
// A confirmation later than this no longer belongs to the tap.
export const REJOIN_PENDING_MS = 30_000;

export function createRetryRejoin({ enabled, now = () => Date.now() }) {
  let askedAt = null;
  let pending = false;
  return {
    // "proceed": do what Retry always did. "rejoin": join again now.
    // "ignore": asked too recently.
    tap({ connected, gateOpen }) {
      if (!enabled || !connected || gateOpen) return "proceed";
      if (askedAt !== null && now() - askedAt < REJOIN_TAP_GAP_MS) return "ignore";
      askedAt = now();
      pending = true;
      return "rejoin";
    },
    // True once, when the join a tap asked for has been confirmed.
    confirmed() {
      const due = pending && now() - askedAt <= REJOIN_PENDING_MS;
      pending = false;
      return due;
    },
  };
}
