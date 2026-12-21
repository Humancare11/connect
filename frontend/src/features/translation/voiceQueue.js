// The translated voice: one sentence at a time, never overlapping, and never falling far behind.
//
//   • Sentences are spoken in the order they arrive, strictly one after the other.
//   • At most 3 wait; if more arrive the OLDEST waiting one is dropped (a late sentence is worse than a missing one).
//   • Switching the voice off (or the echo breaker tripping) empties the queue and stops what is playing at once.
//   • A sentence that fails to play never blocks the ones behind it.
export const MAX_WAITING = 3;

export function createVoiceQueue({ speak, stop = () => {}, maxWaiting = MAX_WAITING, onStart = () => {}, onEnd = () => {}, onDrop = () => {}, onError = () => {}, now = () => Date.now() } = {}) {
  const waiting = [];
  let current = null;
  // Read-only numbers for the health line (stats()); nothing reads them back.
  const counts = { queued: 0, played: 0, failed: 0, dropped: 0 };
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
    try {
      await speak(item);
    } catch (error) {
      ok = false;
      onError(error, item);
    }
    if (ok) counts.played += 1; else counts.failed += 1;
    if (current === item) { current = null; currentSince = null; }
    onEnd(item);
    if (mine === generation) pump();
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
