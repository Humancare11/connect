// Consultation recording.
//
//   GET  /settings                                                public: is recording (and its notice) on
//
//   Doctor side, appointment calls (logged-in doctor of the booking):
//   POST /doctor/appointment/:refId/segments                      open a new part -> { enabled, segmentNo }
//   POST /doctor/appointment/:refId/segments/:segmentNo/chunks/:seq   one piece (raw bytes)
//   POST /doctor/appointment/:refId/segments/:segmentNo/finish        close the part
//
//   Doctor side, PIN direct calls (the device holding the doctor seat, X-Direct-Session header):
//   POST /direct/:refId/segments ... the same three paths
//
//   Admin:
//   GET  /admin/:kind/:refId                                       parts and their state (kind: appointment | direct)
//   GET  /admin/:kind/:refId/segments/:segmentNo/link              5 minute signed link (?download=1 to save)
const express = require("express");
const router = express.Router();
const { verifyDoctorToken, verifyToken, adminOnly } = require("../middleware/verifyToken");
const { consultationRecordingLimiter } = require("../middleware/rateLimiters");
const { CHUNK_MAX_BYTES } = require("../services/consultationRecording/config");
const ctrl = require("../controllers/consultationRecordingController");

const rawChunk = express.raw({ type: "application/octet-stream", limit: CHUNK_MAX_BYTES });

router.get("/settings", ctrl.getSettings);

function doctorRoutes(base, kind, auth) {
  router.post(`${base}/:refId/segments`, ...auth, consultationRecordingLimiter, ctrl.startSegment(kind));
  router.post(
    `${base}/:refId/segments/:segmentNo/chunks/:seq`,
    ...auth,
    consultationRecordingLimiter,
    rawChunk,
    ctrl.uploadChunk(kind),
  );
  router.post(`${base}/:refId/segments/:segmentNo/finish`, ...auth, consultationRecordingLimiter, ctrl.finishSegment(kind));
}

doctorRoutes("/doctor/appointment", "appointment", [verifyDoctorToken]);
doctorRoutes("/direct", "direct", []);

for (const kind of ["appointment", "direct"]) {
  router.get(`/admin/${kind}/:refId`, verifyToken, adminOnly, ctrl.adminList(kind));
  router.get(`/admin/${kind}/:refId/segments/:segmentNo/link`, verifyToken, adminOnly, ctrl.adminLink(kind));
}

// A piece larger than the limit is answered as JSON like every other refusal here.
router.use((err, _req, res, next) => {
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ msg: "Recording piece is too large.", code: "too_large" });
  }
  return next(err);
});

module.exports = router;
