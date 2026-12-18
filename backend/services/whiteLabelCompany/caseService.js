const PartnerCase = require("../../models/PartnerCase");
const Appointment = require("../../models/Appointment");
const Doctor = require("../../models/Doctor");
const { caseListItem, caseDetail } = require("./serializers");
const { escapeRegex, isObjectId, STATUSES } = require("./validators");

// Every query starts from the company that is signed in and from white label bookings only. The company id is
// the caller's own (set by the auth middleware), never a request value.
const base = (partnerId) => ({ partner: partnerId, source: "white-label" });

const LIST_FIELDS = "caseNumber externalId policyNumber patient.name serviceType status urgency asap preferredDate preferredTime linkedAppointment assignedDoctor createdAt updatedAt";

// One batch each for appointments and doctors (3 queries per page, no per-row lookups).
async function doctorsFor(cases) {
  const apptIds = cases.map((c) => c.linkedAppointment).filter(Boolean);
  const appts = apptIds.length ? await Appointment.find({ _id: { $in: apptIds } }).select("doctorId specialty date time").lean() : [];
  const apptById = new Map(appts.map((a) => [String(a._id), a]));
  const docIds = [...new Set([...appts.map((a) => a.doctorId), ...cases.map((c) => c.assignedDoctor)].filter(Boolean).map(String))];
  const docs = docIds.length ? await Doctor.find({ _id: { $in: docIds } }).select("name").lean() : [];
  const docName = new Map(docs.map((d) => [String(d._id), d.name]));
  return (c) => {
    const a = c.linkedAppointment ? apptById.get(String(c.linkedAppointment)) : null;
    const did = a?.doctorId || c.assignedDoctor;
    const name = did ? docName.get(String(did)) : null;
    return {
      doctor: name ? { name, specialty: a?.specialty || "" } : null,
      scheduled: a && a.date ? { date: a.date, time: a.time || "" } : null,
    };
  };
}

async function listCases(partnerId, f) {
  const q = base(partnerId);
  if (f.status) q.status = f.status;
  if (f.serviceType) q.serviceType = f.serviceType;
  if (f.from || f.to) q.createdAt = { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lte: f.to } : {}) };
  if (f.text) {
    const re = new RegExp(escapeRegex(f.text), "i");
    q.$or = [{ caseNumber: re }, { externalId: re }, { policyNumber: re }, { "patient.name": re }];
  }
  const [rows, total] = await Promise.all([
    PartnerCase.find(q).select(LIST_FIELDS).sort({ createdAt: -1, _id: -1 }).skip((f.page - 1) * f.limit).limit(f.limit).lean(),
    PartnerCase.countDocuments(q),
  ]);
  const extra = await doctorsFor(rows);
  return {
    items: rows.map((c) => caseListItem(c, extra(c))),
    page: f.page, limit: f.limit, total, pages: Math.max(1, Math.ceil(total / f.limit)),
  };
}

// null for a missing id and for another company's id alike: the caller answers 404 in both cases.
async function getCase(partnerId, id) {
  if (!isObjectId(id)) return null;
  const c = await PartnerCase.findOne({ _id: id, ...base(partnerId) }).select(`${LIST_FIELDS} statusHistory.status statusHistory.at`).lean();
  if (!c) return null;
  const extra = await doctorsFor([c]);
  return caseDetail(c, extra(c));
}

async function summary(partnerId) {
  const rows = await PartnerCase.aggregate([
    { $match: base(partnerId) },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  let total = 0;
  for (const r of rows) { if (r._id in byStatus) byStatus[r._id] = r.n; total += r.n; }
  return { total, byStatus };
}

module.exports = { listCases, getCase, summary };
