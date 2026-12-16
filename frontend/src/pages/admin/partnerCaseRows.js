// Plain logic for the Partner Cases pages (PartnerCases.jsx, PartnerCaseDetail.jsx): what a white label case shows, read
// from the case and from its linked appointment (populated by GET /api/admin/partner-cases). Nothing is copied or stored
// again. No React: tested with `node --test` (see partnerCaseRows.test.mjs).
import { assignUrl } from "./appointments/assignPageLogic.js";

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
