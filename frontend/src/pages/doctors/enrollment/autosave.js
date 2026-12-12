// The enrollment wizard's autosave queue: which fields are waiting, when they are due,
// one request at a time, and retries. No React and no HTTP here, so it can be tested.

const RETRY_DELAYS = [2000, 4000, 8000, 16000, 30000];

// Whether the server takes autosaves for this record: before submission and while the application is under review
// (submitted, not decided): the save goes straight to the record. Like the server, it refuses only a decided record:
// an approved one stages edits for the admin and a rejected one is resubmitted, also while the doctor edits it.
export const autosaves = (record) => !["approved", "rejected"].includes(record?.approvalStatus);

// True when the access token is unknown or ends within a minute.
export function tokenNeedsRefresh(token, now = Date.now()) {
  try {
    const payload = String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).exp * 1000 - now < 60_000;
  } catch {
    return true;
  }
}

/*
 * canSave()                  false while the server does not take autosaves
 * buildPatch(step, keys)     -> { data, keys, invalid }: what can be sent now
 * send(step, data)           -> resolves true when stored, false when the server ignored it
 * onRejected(errors)         the server's field errors of a refused save
 * rejectedKeys(errors, keys) -> which of the sent form keys those errors are about
 * onChange()                 the waiting set or the status changed
 */
export function createAutosave({
  canSave, buildPatch, send, onRejected = () => {}, rejectedKeys = () => [], onChange = () => {},
  setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id),
}) {
  const entries = new Map(); // key -> { step, version, ready, onBlur, blocked, invalid, timer }
  let version = 0;
  let inFlight = null;
  let locked = 0;
  let retryTimer = null;
  let failures = 0;
  let failed = false;
  let savedOnce = false;

  const stopTimer = (entry) => {
    if (entry.timer !== null) clearTimer(entry.timer);
    entry.timer = null;
  };
  const stopRetry = () => {
    if (retryTimer !== null) clearTimer(retryTimer);
    retryTimer = null;
  };

  const status = () => {
    if (inFlight) return "saving";
    if (failed) return "error";
    const waiting = [...entries.values()];
    if (waiting.some((e) => e.blocked || e.invalid)) return "held";
    if (waiting.length) return "unsaved";
    return savedOnce ? "saved" : "idle";
  };

  const nextPatch = () => {
    const byStep = new Map();
    for (const [key, entry] of entries) {
      if (!entry.ready || entry.blocked) continue;
      byStep.set(entry.step, [...(byStep.get(entry.step) || []), key]);
    }
    for (const [step, keys] of byStep) {
      const patch = buildPatch(step, keys);
      for (const key of keys) entries.get(key).invalid = patch.invalid.includes(key);
      if (patch.keys.length) return { step, ...patch };
    }
    return null;
  };

  function pump() {
    if (inFlight || locked || retryTimer !== null || failed || !canSave()) return onChange();
    const patch = nextPatch();
    if (!patch) return onChange();

    const sent = new Map(patch.keys.filter((k) => entries.has(k)).map((k) => [k, entries.get(k).version]));
    // A field edited again after it was sent keeps waiting.
    const settle = (act) => {
      for (const [key, was] of sent) if (entries.get(key)?.version === was) act(key, entries.get(key));
    };

    inFlight = Promise.resolve()
      .then(() => send(patch.step, patch.data))
      .then((stored) => {
        failures = 0;
        if (stored === false) return false;
        savedOnce = true;
        settle((key) => entries.delete(key));
        return true;
      })
      .catch((error) => {
        const code = error?.response?.status;
        if (code === 400) {
          const errors = error.response.data?.errors || {};
          const bad = rejectedKeys(errors, patch.keys);
          settle((key, entry) => {
            if (!bad.length || bad.includes(key)) entry.blocked = true;
          });
          onRejected(errors);
          return true;
        }
        failed = true;
        if (!code || code >= 500 || code === 429) {
          const delay = RETRY_DELAYS[Math.min(failures, RETRY_DELAYS.length - 1)];
          failures += 1;
          retryTimer = setTimer(() => {
            retryTimer = null;
            failed = false;
            pump();
          }, delay);
        }
        return false;
      })
      .then((carryOn) => {
        inFlight = null;
        if (carryOn) pump();
        else onChange();
      });
    return onChange();
  }

  const makeReady = (entry) => {
    stopTimer(entry);
    entry.ready = true;
  };

  return {
    status,
    pendingKeys: () => [...entries.keys()],
    // delay in ms, or null for a field that is only saved once the doctor leaves it.
    touch(key, step, delay) {
      const old = entries.get(key);
      if (old) stopTimer(old);
      const entry = { step, version: ++version, ready: false, onBlur: delay === null, blocked: false, invalid: false, timer: null };
      entries.set(key, entry);
      // A refusal that is not retried (such as 403) gets a fresh try on the next edit.
      if (retryTimer === null) failed = false;
      if (delay !== null) {
        entry.timer = setTimer(() => {
          entry.timer = null;
          entry.ready = true;
          pump();
        }, delay);
      }
      onChange();
    },
    blur(key) {
      const entry = entries.get(key);
      if (!entry) return;
      makeReady(entry);
      pump();
    },
    // all: also the leave-to-save fields (the doctor left the step).
    flush({ all = false } = {}) {
      for (const entry of entries.values()) if (all || !entry.onBlur) makeReady(entry);
      pump();
    },
    retry() {
      stopRetry();
      failed = false;
      pump();
    },
    // What a closing page may still send, as [step, keys] pairs.
    unsent() {
      const byStep = new Map();
      for (const [key, entry] of entries) {
        if (entry.blocked || (entry.onBlur && !entry.ready)) continue;
        byStep.set(entry.step, [...(byStep.get(entry.step) || []), key]);
      }
      return [...byStep];
    },
    // Runs a button's own request with the queue held. task resolves to the keys it
    // stored ("all" for everything); those not edited meanwhile stop waiting.
    async run(task) {
      locked += 1;
      try {
        while (inFlight) await inFlight;
        const before = new Map([...entries].map(([k, e]) => [k, e.version]));
        const stored = await task();
        for (const [key, was] of before) {
          const entry = entries.get(key);
          if (entry?.version === was && (stored === "all" || stored?.includes(key))) {
            stopTimer(entry);
            entries.delete(key);
          }
        }
        if (stored === "all" || stored?.length) {
          savedOnce = true;
          failures = 0;
          failed = false;
          stopRetry();
        }
      } finally {
        locked -= 1;
        pump();
      }
    },
  };
}
