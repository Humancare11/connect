// Timers that keep their time in a hidden desktop tab. Chrome slows the timers of a hidden tab (at most once a second, and after 5 minutes
// hidden, chained timers can be held back to once a minute), but the microphone's audio keeps arriving in real time. So every timer is ALSO
// checked each time a chunk of audio arrives (pulse()): a timer that is due fires then, even if the browser has held its own timeout back.
// A timer fires once, whichever comes first. Without audio (muted, nothing captured) the browser's timer still fires as usual.
export function createPulsedTimers({ setTimer, clearTimer, now }) {
  const pending = new Map(); // our id -> { at, fn, real }
  let nextId = 0;
  function fire(id) {
    const t = pending.get(id);
    if (!t) return;
    pending.delete(id);
    try { clearTimer(t.real); } catch { /* already gone */ }
    t.fn();
  }
  return {
    setTimer(fn, ms) {
      const id = `p${++nextId}`;
      const entry = { at: now() + Math.max(0, Number(ms) || 0), fn, real: null };
      pending.set(id, entry);
      entry.real = setTimer(() => fire(id), ms);
      return id;
    },
    clearTimer(id) {
      const t = pending.get(id);
      if (!t) { try { clearTimer(id); } catch { /* not ours */ } return; }
      pending.delete(id);
      try { clearTimer(t.real); } catch { /* already gone */ }
    },
    // A chunk of audio arrived: fire every timer that is due, oldest first.
    pulse() {
      if (pending.size === 0) return 0;
      const t = now();
      const due = [...pending.entries()].filter(([, v]) => v.at <= t).sort((a, b) => a[1].at - b[1].at).map(([id]) => id);
      for (const id of due) fire(id);
      return due.length;
    },
    size: () => pending.size,
  };
}
