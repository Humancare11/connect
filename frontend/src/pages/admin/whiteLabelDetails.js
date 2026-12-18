// What the admin appointment details page adds for a WHITE LABEL booking (AdminAppointmentDetails.jsx). No React: tested
// with `node --test` (see whiteLabelDetails.test.mjs). A normal booking never goes through here.
import { assignUrl } from "./appointments/assignPageLogic.js";
import { canAlternate, canAssign, originalDoctorHint } from "./appointments/bookingFormat.js";
import { consultationTypeLabel, patientPlace } from "../../utils/whiteLabel/consultationType.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const idOf = (value) => String(typeof value === "object" && value ? value._id || "" : value || "");

// The booking's partner case id (the single-booking row names it; the appointment record is the fallback), or "".
export function caseIdOf(row, appointment) {
  const id = row?.covered?.partnerCaseId || idOf(appointment?.billing?.partnerCase);
  return OBJECT_ID.test(id) ? id : "";
}

// The existing case page (messages, notes, billing). It stays as it is and is also where bell notifications open.
export const caseHrefOf = (row, appointment) => (caseIdOf(row, appointment) ? `/admin-dashboard/partner-cases/${caseIdOf(row, appointment)}` : "");

// The existing patient page of Manage Users, or "" when the booking has no patient id.
export function patientHrefOf(appointment) {
  const id = idOf(appointment?.patientId);
  return OBJECT_ID.test(id) ? `/admin-dashboard/manage-users/${id}` : "";
}

// "Assign doctor" while there is no doctor, "Alternate doctor" once there is one; null for a completed or cancelled booking
// (or with no row). The same canAssign / canAlternate rules as the Appointments list. The link opens the assign page with
// the list's own query (`from`), so saving goes back to White Label Cases as the admin left it.
export function doctorActionOf(row, id, from = "") {
  if (!row || !id) return null;
  if (canAssign(row)) return { label: "Assign doctor", href: assignUrl(id, from, "cases") };
  if (canAlternate(row)) return { label: "Alternate doctor", href: assignUrl(id, from, "cases") };
  return null;
}

// "Originally with X" under the doctor's name after a swap; "" otherwise.
export const originallyWith = (row) => originalDoctorHint(row || {});

// The Fee tile: a partner-covered booking costs the patient nothing.
export const COVERED_FEE = "Covered";

// The "White Label Case" panel. The street address and ZIP appear here and on the case page only, never in a list.
// A clinic visit has no home address: it shows the clinic, and the address row says so.
export function whiteLabelPanelFields(row, appointment) {
  const type = row?.covered?.consultationType || appointment?.consultationType || "video";
  const visit = appointment?.visit || row?.covered?.visit || null;
  const { address, zip } = patientPlace(type, visit);
  const city = visit?.city || appointment?.patientCity || row?.covered?.location?.city || "";
  const clinic = type === "in-clinic" ? [visit?.clinicName, visit?.clinicAddress].filter(Boolean).join(", ") : "";
  return [
    { label: "Partner", value: row?.covered?.partnerName || row?.partner?.name || "Partner" },
    { label: "Case number", value: row?.covered?.caseNumber || "—" },
    { label: "Visit type", value: consultationTypeLabel(type) },
    { label: "Address", value: type === "house-call" ? address || "Not provided" : "Not applicable" },
    { label: "City / ZIP", value: [city, zip].filter(Boolean).join(" · ") || "—" },
    { label: "Clinic", value: type === "in-clinic" ? clinic || "Not chosen yet" : "Not applicable" },
    { label: "Billing", value: "Covered by partner (invoice)" },
  ];
}
