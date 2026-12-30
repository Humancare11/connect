// Plain logic for the admin case pages (PartnerCases.jsx, PartnerCaseDetail.jsx): what a white label case shows, read
// from the case and from its linked appointment (populated by GET /api/admin/partner-cases). Nothing is copied or stored
// again. No React: tested with `node --test` (see partnerCaseRows.test.mjs).
import { assignUrl, detailsUrl } from "./appointments/assignPageLogic.js";
import { canAlternate, canAssign, formatBookedOn, formatConsultation, originalDoctorHint } from "./appointments/bookingFormat.js";
import { isVideoService } from "../partner/caseConstants.js";

export const isWhiteLabel = (c) => c?.source === "white-label";

// The populated appointment, or null (an older case, a deleted appointment, or an id that was not populated).
export const appointmentOf = (c) => (c?.linkedAppointment && typeof c.linkedAppointment === "object" ? c.linkedAppointment : null);

// The appointment's id whether or not it was populated.
export const appointmentIdOf = (c) => {
  const link = c?.linkedAppointment;
  if (!link) return "";
  return String(typeof link === "object" ? link._id || "" : link);
};

const VISIT_LABELS = { teleconsultation: "Video consultation", "house-call": "House call", "in-clinic": "Clinic visit" };
// A white label case says "Video consultation"; a Partner Dashboard case keeps its own wording (Teleconsultation).
export const visitLabel = (c, fallback = "") => (isWhiteLabel(c) ? VISIT_LABELS[c.serviceType] : "") || fallback || c?.serviceType || "";

export const specialtyOf = (c) => appointmentOf(c)?.specialty || "";

// City and ZIP only (the list never shows the street address).
export function placeOf(c) {
  const zip = c?.location?.postalCode || appointmentOf(c)?.visit?.zip || "";
  return { city: c?.location?.city || appointmentOf(c)?.visit?.city || "", zip };
}
export const placeText = (c) => {
  const { city, zip } = placeOf(c);
  return [city, zip].filter(Boolean).join(" · ");
};

// The clinic of a clinic visit once the admin picked one; "" before that and for every other visit type.
export const clinicOf = (c) => (c?.serviceType === "in-clinic" ? appointmentOf(c)?.visit?.clinicName || c?.location?.clinicName || "" : "");

export const doctorOf = (c) => appointmentOf(c)?.doctorId?.name || c?.assignedDoctor?.name || "";

// The patient's own address for a house call: for the DETAIL page only (the list response does not carry it).
export const houseAddressOf = (c) => (c?.serviceType === "house-call" ? appointmentOf(c)?.visit?.address || appointmentOf(c)?.visit?.patientAddress || "" : "");

const APPOINTMENT_STATUS = {
  pending: "Pending",
  upcoming: "Upcoming",
  requested: "Requested",
  assigned: "Assigned",
  confirmed: "Confirmed",
  complete: "Complete",
  completed: "Complete",
  cancelled: "Cancelled",
};
// The booking's own status, shown next to the case status. "" when there is no linked appointment.
export const appointmentStatusLabel = (c) => {
  const status = appointmentOf(c)?.status;
  return status ? APPOINTMENT_STATUS[status] || status : "";
};

const CLOSED = ["completed", "invoiced", "cancelled"];
// The button on a white label case: "Assign" while it still needs a doctor, "Open" otherwise. null when there is no appointment to open.
export function assignAction(c, listSearch = "") {
  const id = appointmentIdOf(c);
  if (!isWhiteLabel(c) || !id) return null;
  const open = Boolean(doctorOf(c)) || CLOSED.includes(c.status);
  return { label: open ? "Open" : "Assign", href: assignUrl(id, listSearch, "cases") };
}

// ── White Label Cases list ───────────────────────────────────────────────────

// "Booked 14 Dec 2026": when the case was created, in the Appointments list's format.
export const bookedOnOf = (c) => formatBookedOn(c?.createdAt);

// The scheduled visit as { day, time, asap }, formatted like the Appointments list (the patient's own wall-clock time, no
// timezone). The booking's date and time, else the case's own copy; null when there is neither ("Not scheduled").
export function whenOf(c) {
  const appointment = appointmentOf(c);
  const date = appointment?.date || c?.preferredDate || "";
  if (!date) return null;
  const formatted = formatConsultation({ date, time: appointment?.date ? appointment.time : c?.preferredTime });
  return formatted ? { ...formatted, asap: c?.asap === true } : null;
}

// The patient's contact email for the list (from the admin list response); "" when there is none.
export const patientEmailOf = (c) => String(c?.patientEmail || "");

// Where the visit happens, for the list: "Online" for video; city and ZIP for a house call or clinic visit. Never the street
// address. { line1, line2 } with "—" when nothing is known.
export function locationOf(c) {
  if (isVideoService(c?.serviceType)) return { line1: "Online", line2: "" };
  const { city, zip } = placeOf(c);
  if (!city && !zip) return { line1: "—", line2: "" };
  return { line1: city || `ZIP ${zip}`, line2: city && zip ? `ZIP ${zip}` : "" };
}

// The booking as the Appointments list's rules see it: its doctor, and whether it is closed ("complete" / "cancelled").
export function bookingRowOf(c) {
  const raw = appointmentOf(c)?.status || "";
  let status = raw === "completed" ? "complete" : raw;
  if (!["complete", "cancelled"].includes(status)) {
    if (["completed", "invoiced"].includes(c?.status)) status = "complete";
    else if (c?.status === "cancelled") status = "cancelled";
    else status = status || "pending";
  }
  return { doctorName: doctorOf(c) || null, status, originalDoctorName: appointmentOf(c)?.originalDoctorName || "" };
}

// The Doctor cell: the assigned doctor (or none), a hover hint naming the original doctor after a swap, and the text link
// the Appointments list shows ("Assign doctor" while there is none, "Alternate doctor" once there is one). Same rules
// (canAssign / canAlternate), same assign page, with ?from so Back returns to this list.
export function doctorCellOf(c, listSearch = "") {
  const row = bookingRowOf(c);
  const id = appointmentIdOf(c);
  const hint = originalDoctorHint(row);
  let link = null;
  if (id && canAssign(row)) link = { label: "Assign doctor", href: assignUrl(id, listSearch, "cases") };
  else if (id && canAlternate(row)) link = { label: "Alternate doctor", href: assignUrl(id, listSearch, "cases") };
  return { name: row.doctorName || "", hint, link };
}

// The one button on a white label row: the booking's details page, keeping the list's filters for Back. null without a booking.
export function detailsAction(c, listSearch = "") {
  const id = appointmentIdOf(c);
  return isWhiteLabel(c) && id ? { label: "View details", href: detailsUrl(id, listSearch, "cases") } : null;
}
