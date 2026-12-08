// What the direct-call page SHOWS while the call is not connected. Render only:
// it reads the call status and whether the other person is in the room, and never
// changes either (the status itself still drives nothing but this text).
//
// A lone participant must never be told "both participants are ready" or that the
// connection is being "restored": with nobody else in the room there is only
// waiting. This was visible on production (room a9ff8e5d): a doctor alone after a
// refresh saw "Reconnecting... Restoring your connection to the call." and the
// other person's name as "Guest".

export const WAITING_SUB = "Share the meeting link with the other person to begin.";
export const CONNECTING_SUB = "Both participants are ready. Video starting soon.";
export const RECONNECTING_SUB = "Restoring your connection to the call.";

// PIN rooms know the other person's role: a doctor waits for the patient and back.
function otherRoleWord(hasPin, role) {
  if (!hasPin) return "";
  if (role === "doctor") return "patient";
  if (role === "patient") return "doctor";
  return "";
}

export function directWaitingView({ callStatus, peerPresent, hasPin, role, peerName }) {
  if (callStatus === "connected") {
    return { phase: "connected", title: "", sub: "", peerLabel: peerName || "Guest" };
  }

  // Nobody else is in the room: only waiting, whatever the call status says.
  if (!peerPresent) {
    const word = otherRoleWord(hasPin, role);
    return {
      phase: "waiting",
      title: word ? `Waiting for the ${word} to join...` : "Waiting for the other participant to join...",
      sub: WAITING_SUB,
      peerLabel: word ? `Waiting for the ${word}` : "Waiting for the other participant",
    };
  }

  const peerLabel = peerName || "Guest";
  if (callStatus === "reconnecting") {
    return { phase: "reconnecting", title: "Reconnecting...", sub: RECONNECTING_SUB, peerLabel };
  }
  if (callStatus === "connecting") {
    return { phase: "connecting", title: `Connecting${peerName ? ` to ${peerName}` : ""}...`, sub: CONNECTING_SUB, peerLabel };
  }
  return { phase: "waiting", title: "Waiting for the other participant to join...", sub: WAITING_SUB, peerLabel };
}
