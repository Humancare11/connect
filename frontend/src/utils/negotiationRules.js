// Who may negotiate, and when, on the appointment call. The patient is the only
// side that offers a new session; the doctor answers. After a rejoin exactly one
// path runs: the doctor's fresh connection asks the patient to rebuild, the
// patient sends one offer, the doctor answers.

// The patient leaves this long for that request before restarting ICE itself.
export const REJOIN_RESTART_HOLD_MS = 2500;

// "send", or the reason an offer must not be created now.
export function offerBlocker({
  isDoctor,
  iceRestart,
  hasRemoteDescription,
  mediaSettled,
  rebuildInProgress,
  socketConnected,
  now,
  holdUntil,
}) {
  if (rebuildInProgress) return "rebuild_in_progress";
  // An offer built before the camera is attached negotiates "I send nothing".
  if (!mediaSettled) return "media_not_ready";
  // It could not be delivered, and would leave the connection waiting for an answer.
  if (!socketConnected) return "signaling_down";
  // The doctor only renegotiates a session that already exists.
  if (isDoctor && !hasRemoteDescription) return "doctor_has_no_session";
  if (iceRestart && hasRemoteDescription && now < holdUntil) return "waiting_for_rejoin";
  return "send";
}

// An ICE restart only means something for an established, idle session.
export const canRequestPeerRestart = ({ hasRemoteDescription, signalingState, rebuildInProgress }) =>
  Boolean(hasRemoteDescription && signalingState === "stable" && !rebuildInProgress);

// The other side asked for an ICE restart: "process", "park" until stable, or
// "drop" (a rebuild or a first offer supersedes it).
export function restartRequestAction({ hasRemoteDescription, signalingState, rebuildInProgress }) {
  if (rebuildInProgress || !hasRemoteDescription) return "drop";
  return signalingState === "stable" ? "process" : "park";
}

// A doctor connection that has never negotiated, in a call that was already
// running, needs the patient to start a new session with it - unless an offer
// has already reached it (a connection built to answer the patient's Retry).
export const doctorNeedsPatientRebuild = ({
  isDoctor,
  resumedCall,
  hasRemoteDescription,
  signalingState,
  offerReceived,
}) =>
  Boolean(isDoctor && resumedCall && !offerReceived && !hasRemoteDescription && signalingState === "stable");

// Rebuilds that answer the OTHER side having a new connection (it refreshed or
// rebuilt). Each one is legitimate, so they must not share the small budget that
// stops a side from looping on its own trouble: a few refreshes used it up, the
// next offer was dropped, and the call never connected.
export const PEER_REBUILD_REASONS = [
  "fingerprint_changed",
  "answer_fingerprint_changed",
  "sdp_error",
  "peer_requested",
];
export const PEER_REBUILD_MAX_COUNT = 15; // per window; still ends a runaway loop

export const isPeerDrivenRebuild = (reason) => PEER_REBUILD_REASONS.includes(reason);

// A connection that still has no session this long after both sides could
// negotiate gets an offer (patient) or asks for one (doctor), then again with
// growing gaps. Nothing else is needed to get out of "new".
export const FIRST_OFFER_DELAYS_MS = [10000, 15000, 20000, 30000];
export const firstOfferDelay = (tries) =>
  FIRST_OFFER_DELAYS_MS[Math.min(tries, FIRST_OFFER_DELAYS_MS.length - 1)];

// A signaling event the server refused as rate limited is sent again after
// these waits (the longest outlasts the server's window).
export const RATE_LIMITED_RETRY_DELAYS_MS = [3000, 6000, 12000];
