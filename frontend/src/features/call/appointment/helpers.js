// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). Small pure helpers of the appointment call.
import { extractSdpDirections } from "../../../utils/webrtcSdp";
import { retryDebugLog } from "../../../utils/retryDebug";
import createLogger from "../../../utils/logger";

const logger = createLogger("video-call");

// [RETRY-DEBUG] Logs the negotiated direction of each m-section of the local
// ANSWER right after createAnswer(), and warns when any is not sendrecv while
// we hold a live local track of that kind. A receive-only answer with local
// media available is the silent one-way-call failure this guards against
// (the answer was built before local tracks were attached to the pc).
export function logLocalAnswerDirections(role, appointmentId, answerSdp, localStream, source) {
  const directions = extractSdpDirections(answerSdp);
  const hasLiveLocal = (kind) =>
    Boolean(
      localStream &&
      localStream
        .getTracks()
        .some((t) => t.kind === kind && t.readyState !== "ended"),
    );
  const notSendrecv = directions.filter((d) => {
    const [kind, dir] = d.split(":");
    return hasLiveLocal(kind) && dir !== "sendrecv";
  });
  retryDebugLog(role, appointmentId, "answer:local_directions", {
    source,
    directions,
    localAudio: hasLiveLocal("audio"),
    localVideo: hasLiveLocal("video"),
  });
  if (notSendrecv.length > 0) {
    logger.warn("Local answer is not sendrecv although local tracks exist:", notSendrecv);
    retryDebugLog(role, appointmentId, "answer:WARN_not_sendrecv_with_local_tracks", {
      source,
      notSendrecv,
    });
  }
}

// Which role (doctor/patient) this tab is using for a given appointment is
// normally known upfront — both entry points (DoctorAppointments' "Join" and
// the patient's "Join Consultation") pass it via router state. But router
// state doesn't survive every reload path (a fresh tab restore after a
// mobile OS discards a backgrounded page, a bookmarked/shared link, opening
// the URL directly) — and without it, the role used to be *guessed* from
// which of the two independent auth checks (doctor vs. patient) happened to
// resolve truthy. If a browser also holds a leftover, still-valid session
// for the other role (common when testing both sides of a call from one
// browser), that guess can pick the wrong one. Persisting the role actually
// confirmed by a successful appointment fetch removes the need to guess on
// a later reload for the same appointment.
export function loadPersistedRole(appointmentId) {
  try {
    const role = sessionStorage.getItem(`hc-vc-role-${appointmentId}`);
    return role === "doctor" || role === "user" ? role : "";
  } catch {
    return "";
  }
}

export function persistRole(appointmentId, role) {
  try {
    sessionStorage.setItem(`hc-vc-role-${appointmentId}`, role);
  } catch {
    // Storage unavailable (private mode, etc.) — just falls back to the
    // ordinary role-detection attempts on the next reload.
  }
}

export const isPcConnected = (peer) =>
  !!peer &&
  (peer.connectionState === "connected" ||
    peer.iceConnectionState === "connected" ||
    peer.iceConnectionState === "completed");

// Chat messages have no server-issued id in the payload this page receives,
// so array-index keys were being used for the message list — fine while
// messages are only ever appended, but a landmine for any future reorder/
// dedupe/pagination. Tag each message with a stable client-side key at the
// moment it enters state instead.
export const makeMessageKey = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Unique per created offer, echoed back in its answer — lets handleAnswer
// tell a genuine fresh answer apart from a stale/replayed one (see
// pendingOfferIdRef).
export const makeOfferId = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `offer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const fmtTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const fmtDuration = (secs) => {
  const h = Math.floor(secs / 3600);
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
};
