// Everything the partner dashboard knows about a video room is in this file, because video calls will move to an SDK
// later. A room is made, extended and closed only by the existing Direct Video API. This file only reads: is the room
// open, its link, its two PINs, and who is in it now. A case keeps only the id of its room, never a PIN.
const DirectVideoRoom = require("../../models/DirectVideoRoom");
const { decryptPin } = require("../../utils/directPinCrypto");
const { kindOf } = require("./services");
const { videoEnabled } = require("./switches");

const HOUR = 36e5;
const ROOM_HOURS = 72; // the longest that the Direct Video API allows
const FROM_HOURS = 48; // a link can be made this long before the visit, so it still works a day after the start
const madeFrom = (visitAt) => new Date(visitAt).getTime() - FROM_HOURS * HOUR;

// The switch is on and this is a video visit.
const hasVideo = (c) => videoEnabled() && kindOf(c.serviceType) === "video";

// The same address that the Direct Video API gives.
const linkOf = (roomId) => {
  const site = String(process.env.FRONTEND_URL || "").split(",")[0].trim() || "https://humancareconnect.co";
  return `${site.replace(/\/+$/, "")}/direct-video-call/${roomId}`;
};

const stateOf = (room, at = Date.now()) => (room.status === "active" && new Date(room.expiresAt).getTime() <= at ? "expired" : room.status === "active" ? "open" : room.status);

// id -> { state: "open" | "expired" | "closed", made, until }. The database deletes a room 30 days after it expired.
async function roomsOf(ids) {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  const found = wanted.length ? await DirectVideoRoom.find({ roomId: { $in: wanted } }).select("roomId status expiresAt createdAt").lean() : [];
  const map = new Map(wanted.map((id) => [id, { state: "expired", made: 0, until: 0 }]));
  for (const r of found) map.set(r.roomId, { state: stateOf(r), made: new Date(r.createdAt).getTime(), until: new Date(r.expiresAt).getTime() });
  return map;
}

// May this admin put this room on a case? Gives the reason when not, otherwise "".
async function whyNot(roomId, adminId, visitAt) {
  const room = await DirectVideoRoom.findOne({ roomId }).select("status expiresAt createdBy doctorPinEncrypted patientPinEncrypted").lean();
  if (!room || String(room.createdBy) !== String(adminId)) return "This video link was not made by you. Please make it again.";
  if (stateOf(room) !== "open") return "This video link is not open any more. Please make a new one.";
  if (!room.doctorPinEncrypted || !room.patientPinEncrypted) return "This video link has no PINs. Please make a new one.";
  if (visitAt && new Date(room.expiresAt) <= new Date(visitAt)) return "This video link ends before the visit. Please make a new one.";
  return "";
}

// Read from the room every time, so a PIN that was changed on the Direct Video page is the new one here.
async function pinsOf(roomId) {
  const room = await DirectVideoRoom.findOne({ roomId }).select("status expiresAt doctorPinEncrypted patientPinEncrypted").lean();
  if (!room || stateOf(room) !== "open" || !room.patientPinEncrypted) return null;
  return { doctor: decryptPin(room.doctorPinEncrypted), patient: decryptPin(room.patientPinEncrypted) };
}

// Who is connected now, from the live list that server.js shares. In a room with PINs every connection has its role, so
// doctor and patient are never mixed up. null when it cannot be told.
function whoIsIn(app, roomId) {
  const sockets = app?.get?.("directRoomSockets");
  if (!(sockets instanceof Map)) return null;
  const roles = [...sockets.values()].filter((s) => String(s?.roomId) === String(roomId)).map((s) => s.role);
  if (roles.some((r) => r !== "doctor" && r !== "patient")) return null;
  return { doctor: roles.includes("doctor"), patient: roles.includes("patient") };
}

const currentRoom = (p) => (p?.rooms || []).find((r) => !r.old);
const roomIds = (p) => (p?.rooms || []).map((r) => r.roomId);

module.exports = { ROOM_HOURS, FROM_HOURS, madeFrom, hasVideo, linkOf, roomsOf, whyNot, pinsOf, whoIsIn, currentRoom, roomIds, videoEnabled };
