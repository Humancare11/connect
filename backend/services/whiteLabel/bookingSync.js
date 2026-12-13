// Keeps a partner-covered booking's PartnerCase and the patient's bell in step with the appointment.
//
// The existing admin and doctor actions call syncBooking(appointment, event) once, after their own work is saved
// (assign / alternate doctor, doctor confirm, admin reschedule, complete, reopen, cancel). For a normal booking
// (no billing, or billing.type "patient") it returns at once and touches nothing. It never throws: a failure is logged
// by appointment id only, so the action that called it is never affected.
const PartnerCase = require("../../models/PartnerCase");
const Doctor = require("../../models/Doctor");
const WhiteLabelNotification = require("../../models/WhiteLabelNotification");
const Appointment = require("../../models/Appointment");

// The case status each appointment event moves to. A case that is already invoiced is never moved back.
const CASE_STATUS = {
  assigned: "assigned",
  confirmed: "in-progress",
  reopened: "in-progress",
  completed: "completed",
  cancelled: "cancelled",
};
const FROZEN = ["invoiced"];

const isCovered = (appointment) => appointment?.billing?.type === "partner" && appointment.billing.partner;

function whenText(appointment) {
  const at = appointment.appointmentDateTimeUtc ? new Date(appointment.appointmentDateTimeUtc) : null;
  if (at && !Number.isNaN(at.getTime())) {
    let timeZone;
    try {
      timeZone = appointment.patientTimezone || undefined;
      new Intl.DateTimeFormat("en-GB", { timeZone });
    } catch {
      timeZone = undefined;
    }
    const day = new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short", year: "numeric" }).format(at);
    const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(at).replace(/ /g, " ");
    return `${day}, ${time}`;
  }
  return [appointment.date, appointment.time].filter(Boolean).join(", ");
}

const withDr = (name) => (!name ? "a doctor" : /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`);

// The bell text for an event, or "" for none. Fixed wording plus a doctor name and a time; no health details.
function notificationText(event, { doctorName, appointment }) {
  switch (event) {
    case "received":
      return `We received your booking request for ${whenText(appointment)}. We will send it to a doctor.`;
    case "assigned":
      return `Your request was sent to ${withDr(doctorName)}. They will confirm your time.`;
    case "confirmed":
      return `${withDr(doctorName)} confirmed your appointment for ${whenText(appointment)}.`;
    case "rescheduled":
      return `Your appointment time was changed to ${whenText(appointment)}.`;
    case "completed":
      return `Your consultation${doctorName ? ` with ${withDr(doctorName)}` : ""} is complete.`;
    case "cancelled":
      return "Your appointment request was cancelled.";
    default:
      return "";
  }
}

async function doctorNameOf(appointment) {
  if (!appointment.doctorId) return "";
  const id = appointment.doctorId._id || appointment.doctorId;
  const doctor = await Doctor.findById(id).select("name").lean();
  return doctor?.name || "";
}

async function syncCase(appointment, event, actor) {
  const caseId = appointment.billing.partnerCase;
  if (!caseId) return;
  const now = new Date();
  const set = {};
  const next = CASE_STATUS[event];
  if (event === "assigned" && appointment.doctorId) set.assignedDoctor = appointment.doctorId._id || appointment.doctorId;
  // A clinic visit: the clinic the admin picked when assigning goes on the case too.
  if (event === "assigned" && appointment.consultationType === "in-clinic" && appointment.visit?.clinicName) {
    set["location.clinicName"] = appointment.visit.clinicName;
    set["location.address"] = appointment.visit.clinicAddress || "";
  }
  if (event === "rescheduled") {
    set.preferredDate = appointment.date || "";
    set.preferredTime = appointment.time || "";
  }
  const filter = { _id: caseId, partner: appointment.billing.partner, status: { $nin: FROZEN } };
  const update = { $set: set };
  if (next) {
    // Only record a history line when the status really changes.
    await PartnerCase.updateOne(
      { ...filter, status: { $nin: [...FROZEN, next] } },
      {
        $set: { ...set, status: next },
        $push: { statusHistory: { status: next, at: now, byId: actor?.id || null, byName: actor?.name || "", byRole: actor?.role || "system" } },
      }
    );
  }
  if (Object.keys(set).length) await PartnerCase.updateOne(filter, update);
}

// event: "received" | "assigned" | "confirmed" | "rescheduled" | "completed" | "reopened" | "cancelled".
// actor (optional): { id, name, role } for the case history.
// The partner webhook (Phase 5). Loaded lazily: webhookService also reads this file's callers' models.
const webhooks = () => require("./webhookService");

async function syncBooking(appointment, event, actor = null) {
  try {
    if (!isCovered(appointment)) return;
    if (event !== "received") await syncCase(appointment, event, actor);
    // Queued, sent in the background: the partner is never waited for.
    if (webhooks().SYNC_EVENT[event]) void webhooks().enqueue(webhooks().SYNC_EVENT[event], appointment._id);
    const doctorName = ["assigned", "confirmed", "completed"].includes(event) ? await doctorNameOf(appointment) : "";
    const text = notificationText(event, { doctorName, appointment });
    if (!text) return;
    await WhiteLabelNotification.create({
      user: appointment.patientId._id || appointment.patientId,
      partner: appointment.billing.partner,
      appointment: appointment._id,
      type: event,
      text,
    });
  } catch (err) {
    console.error(`[whiteLabel] booking sync failed for appointment ${appointment?._id || "?"} (${event}):`, err?.name || "Error");
  }
}

// ── Documents ready ──────────────────────────────────────────────────────────
// Called after a doctor or admin adds a document for a patient. For a partner-covered appointment it adds a
// "Documents ready" bell item (in-app; email and push stay behind the partner switch, see notificationGate.js), queues
// the partner's documents.ready webhook, and tells the hooks registered with onDocumentsReady. Only the document type is passed on, never
// its contents. Never throws.
const DOCUMENT_LABEL = {
  prescription: "prescription",
  consultationReport: "visit note",
  certificate: "medical certificate",
  medicalReport: "medical report",
};
const documentHooks = [];
const onDocumentsReady = (fn) => documentHooks.push(fn);

async function documentsReady({ appointmentId = null, patientId = null, type }) {
  try {
    if (!DOCUMENT_LABEL[type]) return;
    const query = appointmentId
      ? { _id: appointmentId }
      : patientId
        ? { patientId, "billing.type": "partner" }
        : null;
    if (!query) return;
    // A document not tied to an appointment (an admin medical report) goes on the patient's latest covered booking.
    const appointment = await Appointment.findOne(query).sort({ createdAt: -1 }).select("patientId billing").lean();
    if (!isCovered(appointment)) return;
    await WhiteLabelNotification.create({
      user: appointment.patientId,
      partner: appointment.billing.partner,
      appointment: appointment._id,
      type: "documents",
      text: `Your ${DOCUMENT_LABEL[type]} is ready. Open My Records to view it.`,
    });
    void webhooks().enqueue("documents.ready", appointment._id, { types: [type] });
    for (const hook of documentHooks) {
      try {
        await hook({ appointment, type });
      } catch (err) {
        console.error(`[whiteLabel] documents hook failed for appointment ${appointment._id}:`, err?.name || "Error");
      }
    }
  } catch (err) {
    console.error(`[whiteLabel] documents-ready failed (${type}):`, err?.name || "Error");
  }
}

module.exports = { syncBooking, notificationText, CASE_STATUS, documentsReady, onDocumentsReady, DOCUMENT_LABEL };
