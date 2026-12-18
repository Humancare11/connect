// People waiting at the pre-call camera/mic gate. One of them has abandoned it
// when they leave the page, or their connection goes and they neither come back
// to the gate nor join within the grace period.
const GRACE_MS = 60 * 1000;

function createGateWatch({ onAbandon, graceMs = GRACE_MS }) {
  const waiting = new Map(); // key -> { socketId, info, timer }

  function forget(key) {
    clearTimeout(waiting.get(key)?.timer);
    waiting.delete(key);
  }

  function abandon(key) {
    const entry = waiting.get(key);
    if (!entry) return;
    forget(key);
    onAbandon(entry.info);
  }

  return {
    held(key, socketId, info) {
      forget(key);
      waiting.set(key, { socketId, info, timer: null });
    },
    joined: forget,
    left: abandon,
    disconnected(socketId) {
      for (const [key, entry] of waiting) {
        if (entry.socketId !== socketId || entry.timer) continue;
        entry.timer = setTimeout(() => abandon(key), graceMs);
        entry.timer.unref?.();
      }
    },
  };
}

module.exports = { createGateWatch, GRACE_MS };
