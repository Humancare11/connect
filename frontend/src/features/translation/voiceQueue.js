// The translated voice: one sentence at a time, never overlapping, and never falling far behind.
//
//   • Sentences are spoken in the order they arrive, strictly one after the other.
//   • At most 3 wait; if more arrive the OLDEST waiting one is dropped (a late sentence is worse than a missing one).
//   • Switching the voice off (or the echo breaker tripping) empties the queue and stops what is playing at once.
//   • A sentence that fails to play never blocks the ones behind it.
//   • itemTimeoutMs (TRANSCRIPT_VOICE_TIMEOUT, 10 s): a sentence that has not finished by its deadline is stopped and skipped (onTimeout),
//     so one item that never ends (a suspended audio output, a synthesis that never answers) cannot block the voice for the rest of the
//     call. keepAlive(ms) moves the deadline when the sound has really started (a long sentence is allowed its length). With it, clear()
//     also frees an item that is stuck, so switching the voice off and on always works.
export const MAX_WAITING = 3;

export function createVoiceQueue({ speak, stop = () => {}, maxWaiting = MAX_WAITING, onStart = () => {}, onEnd = () => {}, onDrop = () => {}, onError = () => {}, onTimeout = () => {}, now = () => Date.now(), itemTimeoutMs = 0, setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id) } = {}) {
  const waiting = [];
  let current = null;
  // Read-only numbers for the health line (stats()); nothing reads them back.
  const counts = { queued: 0, played: 0, failed: 0, dropped: 0, timedOut: 0 };
  let deadlineTimer = null;
  let deadline = null; // { item, at }
  const enqueuedAt = new WeakMap(); // item -> when it was queued
  let currentSince = null; // when the item being spoken now started
  let enabled = true;
  let generation = 0; // bumped on clear(), so a sentence that finishes after being cancelled does not restart the pump

  async function pump() {
    if (current || !enabled) return;
    const item = waiting.shift();
    if (!item) return;
    current = item;
    currentSince = now();
    const mine = generation;
    onStart(item);
    let ok = true;
    let timedOut = false;
    try {
      if (itemTimeoutMs > 0) {
        deadline = { item, at: now() + itemTimeoutMs };
        const expired = new Promise((resolve) => { armDeadline(resolve); });
        timedOut = (await Promise.race([Promise.resolve(speak(item)).then(() => false), expired])) === true;
      } else {
        await speak(item);
      }
    } catch (error) {
      ok = false;
      onError(error, item);
    } finally {
      clearTimer(deadlineTimer); deadlineTimer = null; deadline = null;
    }
    if (timedOut) {
      ok = false;
      counts.timedOut += 1;
      try { stop(item); } catch { /* nothing more to do */ }
      try { onTimeout(item); } catch { /* diagnostics only */ }
    }
    if (ok) counts.played += 1; else if (!timedOut) counts.failed += 1;
    if (current !== item) return; // cleared meanwhile (and maybe already replaced): this late finish changes nothing
    current = null; currentSince = null;
    onEnd(item);
    if (mine === generation || itemTimeoutMs > 0) pump();
  }

  // The current item's deadline: fires `resolve(true)` when it passes (re-armed by keepAlive).
  let resolveDeadline = null;
  function armDeadline(resolve) {
    if (resolve) resolveDeadline = resolve;
    clearTimer(deadlineTimer);
    if (!deadline) return;
    deadlineTimer = setTimer(() => {
      deadlineTimer = null;
      if (deadline && now() >= deadline.at) { const r = resolveDeadline; resolveDeadline = null; if (r) r(true); }
      else armDeadline();
    }, Math.max(1, deadline.at - now()));
  }

  return {
    enqueue(item) {
      if (!enabled) return false;
      while (waiting.length >= maxWaiting) { counts.dropped += 1; onDrop(waiting.shift()); }
      counts.queued += 1;
      if (item && typeof item === "object") enqueuedAt.set(item, now());
      waiting.push(item);
      pump();
      return true;
    },
    setEnabled(value) {
      enabled = Boolean(value);
      if (!enabled) this.clear();
    },
    clear() {
      generation += 1;
      counts.dropped += waiting.length;
      waiting.length = 0;
      if (current) { try { stop(current); } catch { /* nothing more to do */ } }
      // with a timeout: never leave a stuck item in place (its late finish is ignored), so the next sentence can play at once
      if (itemTimeoutMs > 0 && current) { current = null; currentSince = null; clearTimer(deadlineTimer); deadlineTimer = null; deadline = null; resolveDeadline = null; }
    },
    // The sound of the current item really started and lasts about `ms`: its deadline becomes now + ms (never earlier than it was).
    keepAlive(ms) {
      if (!deadline || !current || deadline.item !== current) return;
      deadline.at = Math.max(deadline.at, now() + Math.max(0, ms));
      armDeadline();
    },
    isSpeaking: () => current !== null,
    waitingCount: () => waiting.length,
    isEnabled: () => enabled,
    // Numbers only: totals, how many wait, how long the oldest waiting and the current item have been there (-1 = none).
    stats() {
      const t = now();
      const first = waiting[0];
      const oldest = first && typeof first === "object" && enqueuedAt.has(first) ? Math.max(0, t - enqueuedAt.get(first)) : -1;
      return { ...counts, waiting: waiting.length, oldestWaitingMs: oldest, currentMs: current && currentSince !== null ? Math.max(0, t - currentSince) : -1 };
    },
  };
}
