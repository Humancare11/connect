// Moved unchanged from pages/DirectVideoCall.jsx (Phase 2, move only). Small pure helpers of the direct call. Not merged with the appointment call's: fmtDuration differs.
import { SESSION_TOKEN_KEY_PREFIX } from "./constants.js";

// PIN-verified session token — mirrors getOrCreateGuestId's storage pattern
// so it survives a refresh/new-tab the same way, but is never auto-created:
// a missing token always means "ask for the PIN again" (no anonymous
// fallback, unlike guestId).
export function getStoredSessionToken(roomId) {
  try {
    return localStorage.getItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`) || "";
  } catch {
    return "";
  }
}

export function storeSessionToken(roomId, token) {
  try {
    if (token) localStorage.setItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`, token);
    else localStorage.removeItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`);
  } catch {
    // Storage unavailable — the PIN will just need to be re-entered next time.
  }
}

export function roleLabel(role) {
  return role === "doctor" ? "Doctor" : role === "patient" ? "Patient" : "";
}

export function getOrCreateGuestId(roomId) {
  const key = `dvc-guest-id-${roomId}`;
  let id = "";
  // localStorage (not sessionStorage): the same guestId must survive a new
  // tab, closing and reopening the tab, or an in-app browser handing off to
  // the system browser — all extremely common ways to open the same link
  // twice on one phone. sessionStorage gave each of those a fresh random
  // guestId, so the server (see join-direct-room's seat map, keyed by
  // guestId) saw a 3rd participant and rejected the real 2nd person with
  // "This meeting already has two participants" — confirmed in production.
  try {
    id = localStorage.getItem(key) || "";
  } catch {
    id = "";
  }
  if (!id) {
    id = typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      localStorage.setItem(key, id);
    } catch {
      // Storage unavailable (private mode, etc.) — fine, id just won't persist across a refresh.
    }
  }
  return id;
}

export const fmtDuration = (secs) => {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
};

export const fmtTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Chat messages here have no server-issued id — array-index keys were being
// used for the message list, fine only while messages are strictly appended.
// Tag each message with a stable client-side key at the moment it enters state.
export const makeMessageKey = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Tags each offer so a stale/replayed answer (e.g. a redelivered socket
// event across a reconnect) can be told apart from a genuine fresh one —
// see handleAnswer's offerId correlation, mirrored from VideoCall.jsx.
export const makeOfferId = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `offer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const isPcConnected = (peer) =>
  !!peer &&
  (peer.connectionState === "connected" ||
    peer.iceConnectionState === "connected" ||
    peer.iceConnectionState === "completed");

// Turns raw WebRTC stats into a coarse, user-facing quality bucket. Inbound
// packet loss is derived from the DELTA between this poll and the previous
// one (not the raw cumulative counter) — using the cumulative value directly
// would mean a single lost packet early in a long call marks the connection
// "poor" for its entire remaining duration. packetsLost / packetsReceived
// come from the inbound-rtp reports (they don't exist on candidate-pair).
export const deriveConnectionQuality = (diagnostics, previousSample) => {
  if (diagnostics.rtt === null) return "unknown";

  let lossRatio = 0;
  if (previousSample) {
    const deltaReceived = diagnostics.packetsReceived - previousSample.packetsReceived;
    const deltaLost = diagnostics.packetsLost - previousSample.packetsLost;
    if (deltaLost > 0 && deltaReceived + deltaLost > 0) {
      lossRatio = deltaLost / (deltaReceived + deltaLost);
    }
  }

  if (diagnostics.rtt > 400 || lossRatio > 0.08) return "poor";
  if (diagnostics.rtt > 200 || lossRatio > 0.03) return "weak";
  return "good";
};
