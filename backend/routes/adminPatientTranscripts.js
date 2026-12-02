const express = require("express");
const mongoose = require("mongoose");
const { verifyAdminToken, adminOnly } = require("../middleware/verifyToken");
const { transcriptReadLimiter } = require("../middleware/rateLimiters");
const { getClientIp } = require("../utils/clientIp");
const Appointment = require("../models/Appointment");
const CategoryConsultation = require("../models/CategoryConsultation");
const TranscriptSegment = require("../models/TranscriptSegment");
const TranscriptAccessLog = require("../models/TranscriptAccessLog");

// DELETE /api/admin/patient-transcripts/:patientId        body { reason }
//
// Erases the saved call transcripts of ONE patient, on that patient's request: every line and gap of every appointment and category
// consultation where this person is the patient (what the doctor said in those calls goes with it: the transcript is one document).
// Admin or superadmin only. The reason (3 to 300 characters, say who asked and how) is required.
//
//   • Audited, and fail closed: for every booking that has a transcript an audit row (TranscriptAccessLog, action "delete", the reason,
//     the patient, and later the number of rows removed) is written BEFORE anything is removed; if that cannot be saved nothing is deleted.
//   • What stays: the notice / consent record on each booking (it is the proof of who agreed and when), the bookings themselves, and the audit rows.
//   • No automatic deletion exists; this is the only way a patient's transcripts are removed besides the per-appointment delete.
const MAX_REASON = 300;

function createAdminPatientTranscriptsRouter({
  auth = [verifyAdminToken, adminOnly],
  limiter = transcriptReadLimiter,
  now = () => new Date(),
} = {}) {
  const router = express.Router();

  router.delete("/:patientId", ...auth, limiter, async (req, res) => {
    res.set("Cache-Control", "no-store");
    const patientId = String(req.params.patientId || "");
    if (!mongoose.isValidObjectId(patientId)) return res.status(400).json({ msg: "A valid patient id is required.", code: "invalid_patient" });
    const adminId = req.user?.id ? String(req.user.id) : "";
    const role = req.user?.role;
    if (!adminId || !mongoose.isValidObjectId(adminId) || (role !== "admin" && role !== "superadmin")) {
      return res.status(403).json({ msg: "Access denied. Admins only." });
    }

    const reason = typeof req.body?.reason === "string" ? req.body.reason.replace(/[\u0000-\u001F\u007F-\u009F]/g, " ").replace(/\s+/g, " ").trim() : "";
    if (reason.length < 3) return res.status(400).json({ msg: "Please give a reason (at least 3 characters).", code: "reason_required" });
    if (reason.length > MAX_REASON) return res.status(400).json({ msg: `The reason must be at most ${MAX_REASON} characters.`, code: "reason_too_long" });

    let perBooking;
    try {
      const [appointments, consultations] = await Promise.all([
        Appointment.find({ patientId }).select("_id").lean(),
        CategoryConsultation.find({ patientId }).select("_id").lean(),
      ]);
      const ids = [...appointments, ...consultations].map((b) => b._id);
      perBooking = ids.length
        ? await TranscriptSegment.aggregate([{ $match: { appointmentId: { $in: ids } } }, { $group: { _id: "$appointmentId", rows: { $sum: 1 } } }])
        : [];
    } catch (err) {
      console.error("[patient-transcripts] could not look up:", err?.name || "error");
      return res.status(500).json({ msg: "Could not look up the transcripts." });
    }
    if (perBooking.length === 0) return res.json({ bookings: 0, deleted: 0 });

    // Audit first, for every booking that has a transcript: fail closed.
    let audits;
    try {
      const at = now();
      const base = { userId: adminId, role, action: "delete", count: null, reason: `Patient request: ${reason}`.slice(0, MAX_REASON), patientId, ip: getClientIp(req), userAgent: String(req.get("user-agent") || "").slice(0, 300), at };
      audits = await TranscriptAccessLog.insertMany(perBooking.map((b) => ({ ...base, appointmentId: b._id })));
    } catch (err) {
      console.error("[patient-transcripts] audit write failed, nothing deleted:", err?.name || "error");
      return res.status(503).json({ msg: "The transcripts cannot be deleted right now. Please try again.", code: "audit_unavailable" });
    }

    let deleted = 0;
    try {
      for (const audit of audits) {
        const result = await TranscriptSegment.deleteMany({ appointmentId: audit.appointmentId });
        deleted += result.deletedCount;
        await TranscriptAccessLog.updateOne({ _id: audit._id }, { $set: { count: result.deletedCount } }).catch((err) =>
          console.error("[patient-transcripts] could not complete the audit row:", err?.name || "error")
        );
      }
      return res.json({ bookings: perBooking.length, deleted });
    } catch (err) {
      console.error("[patient-transcripts] could not delete:", err?.name || "error");
      return res.status(500).json({ msg: "Could not delete all the transcripts. The rows removed so far are in the audit log; please try again.", deleted });
    }
  });

  return router;
}

module.exports = createAdminPatientTranscriptsRouter();
module.exports.createAdminPatientTranscriptsRouter = createAdminPatientTranscriptsRouter;
