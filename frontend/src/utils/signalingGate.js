// Holds call signaling until the server has confirmed that this socket is in
// the room. Without it, socket.io sends everything queued while offline before
// the "connect" handler can rejoin, and the server drops it as not_in_room.
//
// "Confirmed" belongs to one socket connection, not to one peer connection: a
// rebuild of the peer connection keeps the socket in the room.

export const SIGNAL_TTL_MS = 60_000;
export const MAX_QUEUED_CANDIDATES = 100;
// Offers and restart requests go stale quickly: after this they are dropped, not sent.
export const SHORT_SIGNAL_TTL_MS = 10_000;
// How long to wait for a join to be confirmed before asking again on the same
// socket; after a second wait the page takes one fresh socket, then stops and
// offers Retry. Nothing is ever sent without a confirmation.
export const JOIN_CONFIRM_TIMEOUT_MS = 8000;

// Signaling the server refuses from a socket that is not in the room.
export const GATED_EVENTS = [
  "video-offer",
  "video-answer",
  "ice-candidate",
  "ice-restart-request",
  "request-peer-rebuild",
  "camera-state",
  "call-connected",
];

// The direct (guest link) call's signaling the server refuses from a socket that
// is not in the room. "direct-manual-retry" is not here on purpose: a retry
// that waited for a rejoin would fire much later, so the caller drops it instead.
export const DIRECT_GATED_EVENTS = [
  "direct-video-offer",
  "direct-video-answer",
  "direct-ice-candidate",
  "direct-ice-restart-request",
  "direct-media-state",
  "direct-precall-check",
  "direct-media-health",
  "direct-room-message",
  "direct-call-connected",
  "direct-playback",
];

// Events whose refusal as "not_in_room" means the socket left the room. Includes
// the ones that are not queued (see above) so that they still start a rejoin.
export const DIRECT_NOT_IN_ROOM_EVENTS = [...DIRECT_GATED_EVENTS, "direct-manual-retry"];

// After "not_in_room": rejoin after these gaps. The budget refills once a
// minute has passed without needing it.
export const REJOIN_DELAYS_MS = [500, 2000, 5000, 10_000, 20_000];
export const REJOIN_QUIET_MS = 60_000;
// What was sent this long before the first rejection is sent again.
export const RESEND_WINDOW_MS = 5000;
const MAX_REMEMBERED = 150;

export function createRejoinBudget({ now = () => Date.now() } = {}) {
  let used = 0;
  let lastAt = 0;
  return {
    // The delay before the next rejoin, or null when there are none left.
    next() {
      const at = now();
      if (at - lastAt > REJOIN_QUIET_MS) used = 0;
      if (used >= REJOIN_DELAYS_MS.length) return null;
      lastAt = at;
      used += 1;
      return REJOIN_DELAYS_MS[used - 1];
    },
  };
}

// `candidateEvent` is the name of the ICE candidate event: candidates queue (up
// to a cap) and are all kept, every other event keeps only its newest.
export function createSignalingGate({ emit, currentSocketId, now = () => Date.now(), candidateEvent = "ice-candidate" }) {
  let confirmedId = "";
  // Moves on every close, so a late confirmation of an earlier join is ignored.
  let epoch = 0;
  let queue = [];
  // Recently sent, oldest first: the server may turn out to have refused it.
  let sent = [];

  // Candidates, and anything sent with `many`, are all kept; the rest keep only the newest.
  const isMany = (item) => item.event === candidateEvent || item.many;

  const isOpen = () => Boolean(confirmedId) && confirmedId === currentSocketId();

  const deliver = (item) => {
    // `isCurrent` is false once the item no longer matches the connection it
    // was made for (rebuilt, rolled back, answered).
    if (item.isCurrent && !item.isCurrent()) return false;
    emit(item.event, item.payload);
    if (!isMany(item)) sent = sent.filter((s) => s.item.event !== item.event);
    sent.push({ item, sentAt: now() });
    if (sent.length > MAX_REMEMBERED) sent.shift();
    item.onSent?.();
    return true;
  };

  // Returns "sent", "queued" or "stale".
  // `ttlMs` is how long it may wait in the queue; `many` keeps every one (chat).
  function send(event, payload, { isCurrent, onSent, id, ttlMs, many } = {}) {
    const item = { event, payload, isCurrent, onSent, id, ttlMs, many, at: now() };
    if (isOpen()) return deliver(item) ? "sent" : "stale";
    if (isMany(item)) {
      queue.push(item);
      const same = queue.filter((q) => q.event === event);
      if (same.length > MAX_QUEUED_CANDIDATES) queue.splice(queue.indexOf(same[0]), 1);
      return "queued";
    }
    // One of each other kind: the newest wins. The same offer sent again keeps
    // its place, ahead of its candidates.
    const index = queue.findIndex((q) => q.event === event);
    const queued = queue[index];
    // A plain resend must not lose the first send's checks and callback.
    if (index >= 0 && id !== undefined && queued.id === id) {
      queue[index] = { ...item, isCurrent: isCurrent || queued.isCurrent, onSent: onSent || queued.onSent };
    } else {
      if (index >= 0) queue.splice(index, 1);
      queue.push(item);
    }
    return "queued";
  }

  // `forEpoch` is what epochNow() returned when the join was sent.
  function confirm(socketId, forEpoch = epoch) {
    if (!socketId || socketId !== currentSocketId() || forEpoch !== epoch) return false;
    confirmedId = socketId;
    const waiting = queue;
    queue = [];
    for (const item of waiting) {
      if (now() - item.at <= (item.ttlMs ?? SIGNAL_TTL_MS)) deliver(item);
    }
    return true;
  }

  // The socket left the room, or may have: hold from now on.
  function close() {
    confirmedId = "";
    epoch += 1;
  }

  // The call is over: nothing queued may be sent later.
  function reset() {
    close();
    queue = [];
    sent = [];
  }

  // Puts what was sent since `since` back in front of the queue, to go out at
  // the next confirmation (if still current). A newer queued item wins.
  function requeueSince(since) {
    const again = sent
      .filter((s) => s.sentAt >= since)
      .map((s) => ({ ...s.item, at: now() }))
      .filter((item) => isMany(item) || !queue.some((q) => q.event === item.event));
    sent = sent.filter((s) => s.sentAt < since);
    queue = [...again, ...queue];
    return again.length;
  }

  return {
    send,
    confirm,
    close,
    reset,
    requeueSince,
    isOpen,
    epochNow: () => epoch,
    pending: () => queue.map((item) => item.event),
  };
}

// True while `candidate` belongs to the description the connection has now (a
// restart or rebuild changes the ufrag).
export function candidateIsCurrent(candidate, localSdp) {
  const ufrag = candidate?.usernameFragment;
  if (!ufrag) return true;
  return String(localSdp || "").split(/\r?\n/).includes(`a=ice-ufrag:${ufrag}`);
}
