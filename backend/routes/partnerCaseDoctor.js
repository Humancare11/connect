// The reports of a partner case that our team shared with the doctor: /api/partner/doctor/*. The link in the doctor's email
// opens them. Mounted inside routes/partner.js BEFORE its partner login check, with the doctor's own login instead.
// Every request looks at the case again, so access ends at once when the doctor is changed or the case is cancelled.
const path = require("node:path");
const express = require("express");
const mongoose = require("mongoose");
const PartnerCase = require("../models/PartnerCase");
const { verifyDoctorToken, doctorOnly } = require("../middleware/verifyToken");
const { FlowError, isTracked } = require("../services/partnerPortal/flow");
const { serviceName } = require("../services/partnerPortal/services");
const { docId, sharedDocs } = require("../services/partnerPortal/view");
const { handle, onlyWhenOn } = require("../services/partnerPortal/http");
const uploadStorage = require("../utils/uploadStorage");
const { belongsToCase } = require("../utils/partnerCaseFiles");
const { servedFileType } = require("../utils/servedFileType");

const router = express.Router();
router.use(onlyWhenOn, verifyDoctorToken, doctorOnly);

// The same answer for a wrong case, another doctor's case and a case that ended: it tells nobody which one it is.
async function caseOf(req) {
  const c = mongoose.isValidObjectId(req.params.id)
    ? await PartnerCase.findOne({ _id: req.params.id, source: { $ne: "white-label" }, status: { $ne: "cancelled" }, "portal.offer.doctorId": req.user.id }).lean()
    : null;
  // The old pages can also have changed the doctor.
  if (!c || !isTracked(c) || (c.assignedDoctor && String(c.assignedDoctor) !== String(req.user.id))) throw new FlowError(404, "not_found", "You cannot open the reports of this case.");
  return c;
}

router.get("/cases/:id", handle("doctor case", async (req, res) => {
  const c = await caseOf(req);
  res.set("Cache-Control", "no-store");
  res.json({ no: c.caseNumber, service: serviceName(c.serviceType), files: sharedDocs(c).map((d, i) => ({ id: docId(d.key), name: `Report ${i + 1}` })) });
}));

// Sent through this server, because the address of the stored file has its original name in it.
router.get("/cases/:id/files/:file", handle("doctor file", async (req, res) => {
  const c = await caseOf(req), docs = sharedDocs(c), i = docs.findIndex((d) => docId(d.key) === req.params.file);
  if (i < 0 || !(await belongsToCase(c, docs[i].key))) throw new FlowError(404, "not_found", "You cannot open this report.");
  const data = await uploadStorage.getUploadBuffer(docs[i].key);
  res.set({
    "Content-Type": servedFileType(docs[i].key).contentType,
    "Content-Disposition": `attachment; filename="Report ${i + 1}${path.extname(docs[i].key).toLowerCase()}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.send(data);
}));

module.exports = router;
