// What a company user may see about a case. Built field by field (never by copying the document), so a field
// added to PartnerCase later is NOT exposed by accident. Never included: complaint / reason for visit, messages,
// attachments, admin notes, video link, amounts and invoices, assigned-by, who changed a status, addresses,
// phone, date of birth, gender.
const VISIT_OF = { teleconsultation: "video", "house-call": "house-call", "in-clinic": "in-clinic" };

function caseListItem(c, extra = {}) {
  return {
    id: String(c._id),
    caseNumber: c.caseNumber,
    reference: c.externalId || "",
    policyNumber: c.policyNumber || "",
    patientName: c.patient?.name || "",
    visitType: VISIT_OF[c.serviceType] || "video",
    status: c.status,
    urgency: c.urgency,
    asap: !!c.asap,
    preferredDate: c.preferredDate || "",
    preferredTime: c.preferredTime || "",
    doctor: extra.doctor || null,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

function caseDetail(c, extra = {}) {
  return {
    ...caseListItem(c, extra),
    scheduled: extra.scheduled || null,
    timeline: (c.statusHistory || []).map((h) => ({ status: h.status, at: h.at })),
  };
}

module.exports = { caseListItem, caseDetail };
