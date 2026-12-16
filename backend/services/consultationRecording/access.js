// Who may upload a recording. Only the doctor's side of a call records:
//   - appointment calls: the logged-in doctor of that booking (the same rule that lets them into the call room);
//   - PIN direct calls: the device that currently holds the room's doctor seat (its direct session token).
// Patients and strangers can never write or read recordings. Playback is admin only (see the routes).
const mongoose = require("mongoose");
const DirectVideoRoom = require("../../models/DirectVideoRoom");
const { decideAppointmentAccess } = require("../../utils/appointmentRoomAccess");
const { verifySessionToken } = require("../../utils/directSessionToken");
const { RecordingError } = require("./recordingService");

const DIRECT_ROOM_ID_PATTERN = /^[a-f0-9]{16,128}$/i;

function assertAppointmentId(id) {
  if (!mongoose.Types.ObjectId.isValid(String(id || "")) || String(id).length !== 24) {
    throw new RecordingError("Invalid appointment.", 400, "invalid");
  }
}

function assertRoomId(id) {
  if (!DIRECT_ROOM_ID_PATTERN.test(String(id || ""))) throw new RecordingError("Invalid meeting.", 400, "invalid");
}

// `starting` true: the call must be open right now (confirmed, not completed). For later pieces of a part that has
// already started, a booking the doctor just marked complete is still accepted, so the last seconds are not lost.
async function appointmentDoctor({ userId, appointmentId, starting }) {
  assertAppointmentId(appointmentId);
  const decision = await decideAppointmentAccess({ userId: String(userId), role: "doctor" }, appointmentId);
  const ok = decision.allowed || (!starting && decision.reason === "appointment_ended" && decision.participant);
  if (!ok) throw new RecordingError("You can't record this call.", 403, "forbidden");
  return {
    kind: "appointment",
    refId: String(appointmentId),
    bookingKind: decision.kind || "appointment",
    doctorId: String(userId),
  };
}

async function directDoctor({ roomId, sessionToken, starting }) {
  assertRoomId(roomId);
  const decoded = verifySessionToken(sessionToken);
  if (!decoded || String(decoded.roomId) !== String(roomId) || decoded.role !== "doctor") {
    throw new RecordingError("You can't record this call.", 403, "forbidden");
  }
  const room = await DirectVideoRoom.findOne({ roomId }).select("status expiresAt doctorSession").lean();
  if (!room || room.doctorSession?.sessionId !== decoded.sessionId) {
    throw new RecordingError("You can't record this call.", 403, "forbidden");
  }
  if (starting) {
    const open = room.status === "active" && room.expiresAt && new Date(room.expiresAt) > new Date();
    if (!open) throw new RecordingError("This meeting is not open.", 403, "forbidden");
  }
  return { kind: "direct", refId: String(roomId), bookingKind: "", doctorId: "" };
}

module.exports = { appointmentDoctor, directDoctor, assertAppointmentId, assertRoomId };
