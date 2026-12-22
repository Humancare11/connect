// Reliable delivery of my FINISHED captions to the other person (TRANSCRIPT_RELIABLE_CAPTIONS). Partials stay best-effort: a lost partial
// is replaced by the next one within a quarter of a second, a lost final is a sentence the other person never sees or hears.
//
//   • Every final is kept until the other browser acknowledges it ("caption-ack" with its id). No ack within ACK_TIMEOUT_MS: sent again,
//     with a growing wait (2, 4, 8, 8 s), at most MAX_TRIES times in all. After that it is dropped here (it is still in the saved
//     transcript, and the other side fetches missed lines after a reconnect: backfill).
//   • While the socket is down, or the room re-join after a reconnect is not confirmed yet, nothing is sent (the server would refuse it
//     with not_in_room); the captions wait, in order, and go out at once when the room is confirmed (resume()). A wait that is not
//     confirmed within PAUSE_LIMIT_MS sends anyway, so a missing confirmation can never hold the captions forever.
//   • The receiver drops a caption id it has already shown, so a resend is never shown or spoken twice.
// Counts only (no text) in stats().
export const ACK_TIMEOUT_MS = 2000;
export const MAX_WAIT_MS = 8000;
export const MAX_TRIES = 5;
export const MAX_PENDING = 60;
export const PAUSE_LIMIT_MS = 15000;
const CHECK_PAUSED_MS = 1000;

export function createCaptionOutbox({
  emit, // (message) => void: socket.emit("caption", message)
  isConnected = () => true, // the socket is up
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
} = {}) {
  const pending = new Map(); // id -> { msg, tries, nextAt }  (a Map keeps the order they were spoken in)
  const counts = { sent: 0, resent: 0, acked: 0, gaveUp: 0, overflow: 0 };
  const rtts = []; // first send -> ack (ms), the last 200: half of it is about how long a caption takes to reach the other side
  let pausedSince = null; // the room re-join is awaited since
  let timer = null;
  let stopped = false;

  const canSend = () => isConnected() !== false && (pausedSince === null || now() - pausedSince >= PAUSE_LIMIT_MS);
  const waitAfter = (tries) => Math.min(MAX_WAIT_MS, ACK_TIMEOUT_MS * 2 ** Math.max(0, tries - 1));

  function schedule(ms) {
    clearTimer(timer);
    timer = null;
    if (stopped || pending.size === 0) return;
    timer = setTimer(() => { timer = null; pump(); }, Math.max(1, ms));
  }

  function pump() {
    if (stopped) return;
    if (!canSend()) { schedule(CHECK_PAUSED_MS); return; }
    const t = now();
    let next = Infinity;
    for (const [id, p] of pending) {
      if (p.nextAt > t) { next = Math.min(next, p.nextAt); continue; }
      if (p.tries >= MAX_TRIES) { pending.delete(id); counts.gaveUp += 1; continue; }
      if (p.tries === 0) p.firstAt = t;
      try { emit(p.msg); } catch { /* the socket refused it: the next try will tell */ }
      if (p.tries === 0) counts.sent += 1; else counts.resent += 1;
      p.tries += 1;
      p.nextAt = t + waitAfter(p.tries);
      next = Math.min(next, p.nextAt);
    }
    if (Number.isFinite(next)) schedule(next - t);
  }

  return {
    // A finished caption (it must carry its id).
    send(msg) {
      if (stopped || !msg || typeof msg.id !== "string") return;
      if (pending.has(msg.id)) return;
      while (pending.size >= MAX_PENDING) { pending.delete(pending.keys().next().value); counts.overflow += 1; }
      pending.set(msg.id, { msg, tries: 0, nextAt: 0 });
      pump();
    },
    ack(ids) {
      for (const id of Array.isArray(ids) ? ids : []) {
        const p = pending.get(id);
        if (!p) continue;
        pending.delete(id); counts.acked += 1;
        if (Number.isFinite(p.firstAt) && p.tries === 1) { rtts.push(now() - p.firstAt); if (rtts.length > 200) rtts.shift(); } // a resent caption's time says little
      }
      if (pending.size === 0) schedule(0);
    },
    // The socket dropped: hold everything until the room is confirmed again.
    pause() { if (pausedSince === null) pausedSince = now(); clearTimer(timer); timer = null; if (pending.size) schedule(CHECK_PAUSED_MS); },
    // The room re-join is confirmed: send every waiting caption now, in order.
    resume() {
      pausedSince = null;
      for (const p of pending.values()) p.nextAt = 0;
      pump();
    },
    canSend,
    isPaused: () => pausedSince !== null,
    stats: () => ({ ...counts, pending: pending.size }),
    ackTimes: () => [...rtts],
    stop() { stopped = true; clearTimer(timer); timer = null; },
  };
}

// The receiver's memory of the finished captions it already handled (ids), so a resend or a backfilled copy is never shown twice.
export function createSeenIds(max = 500) {
  const seen = new Set();
  return {
    has: (id) => seen.has(id),
    add(id) {
      if (typeof id !== "string" || !id) return;
      seen.add(id);
      while (seen.size > max) seen.delete(seen.values().next().value);
    },
    size: () => seen.size,
  };
}
