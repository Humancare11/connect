import { test } from "node:test";
import assert from "node:assert/strict";
import { appointmentIdOf, appointmentStatusLabel, assignAction, clinicOf, doctorOf, houseAddressOf, isWhiteLabel, placeText, specialtyOf, visitLabel } from "./partnerCaseRows.js";
import { caseListOf, WHITE_LABEL_CASES_NAME } from "./caseListKinds.js";
import { listLabelOf, listPathOf, listUrl, safeListQuery } from "./appointments/assignPageLogic.js";

const appt = (over = {}) => ({ _id: "a1", specialty: "Pediatrics", consultationType: "house-call", status: "pending", visit: { zip: "560038", city: "Bengaluru" }, doctorId: null, ...over });
const wl = (over = {}) => ({ _id: "c1", source: "white-label", serviceType: "house-call", status: "submitted", location: { city: "Bengaluru", postalCode: "560038" }, linkedAppointment: appt(), ...over });

test("a white label case names its visit type, specialty, city and ZIP", () => {
  assert.equal(visitLabel(wl({ serviceType: "teleconsultation" })), "Video consultation");
  assert.equal(visitLabel(wl({ serviceType: "in-clinic" })), "Clinic visit");
  assert.equal(visitLabel({ serviceType: "teleconsultation" }, "Teleconsultation"), "Teleconsultation", "a Partner Dashboard case keeps its own wording");
  assert.equal(specialtyOf(wl()), "Pediatrics");
  assert.equal(placeText(wl()), "Bengaluru · 560038");
});

test("an old case with no appointment, no ZIP and no source does not break anything", () => {
  const old = { _id: "o1", serviceType: "teleconsultation", status: "submitted", linkedAppointment: null };
  assert.equal(isWhiteLabel(old), false);
  assert.equal(specialtyOf(old), "");
  assert.equal(placeText(old), "");
  assert.equal(clinicOf(old), "");
  assert.equal(doctorOf(old), "");
  assert.equal(appointmentStatusLabel(old), "");
  assert.equal(houseAddressOf(old), "");
  assert.equal(assignAction(old), null);
  assert.equal(appointmentIdOf(old), "");
  // an id that was not populated still opens the booking
  assert.equal(appointmentIdOf({ linkedAppointment: "abc123" }), "abc123");
  assert.equal(specialtyOf({ linkedAppointment: "abc123" }), "");
});

test("the ZIP falls back to the appointment's when the case has none", () => {
  assert.equal(placeText(wl({ location: { city: "Pune" }, linkedAppointment: appt({ visit: { zip: "411001" } }) })), "Pune · 411001");
});

test("the clinic shows only for a clinic visit, after the admin picked one", () => {
  assert.equal(clinicOf(wl({ serviceType: "in-clinic", linkedAppointment: appt({ visit: { clinicName: "Apollo Clinic" } }) })), "Apollo Clinic");
  assert.equal(clinicOf(wl({ serviceType: "in-clinic" })), "");
  assert.equal(clinicOf(wl({ serviceType: "house-call", linkedAppointment: appt({ visit: { clinicName: "x" } }) })), "");
});

test("the doctor comes from the appointment, else from the case", () => {
  assert.equal(doctorOf(wl({ linkedAppointment: appt({ doctorId: { name: "Dr. A" } }) })), "Dr. A");
  assert.equal(doctorOf(wl({ assignedDoctor: { name: "Dr. B" } })), "Dr. B");
});

test("the house address is read only from a house call's appointment (the detail response)", () => {
  assert.equal(houseAddressOf(wl({ linkedAppointment: appt({ visit: { address: "12 MG Road" } }) })), "12 MG Road");
  assert.equal(houseAddressOf(wl({ serviceType: "in-clinic", linkedAppointment: appt({ visit: { address: "12 MG Road" } }) })), "");
  assert.equal(houseAddressOf(wl()), "", "the list response has no address");
});

test("the appointment status is shown in words", () => {
  assert.equal(appointmentStatusLabel(wl()), "Pending");
  assert.equal(appointmentStatusLabel(wl({ linkedAppointment: appt({ status: "confirmed" }) })), "Confirmed");
  assert.equal(appointmentStatusLabel(wl({ linkedAppointment: appt({ status: "completed" }) })), "Complete");
});

test("the button is Assign while no doctor, Open once there is one or the case is closed, and goes to the existing assign page", () => {
  const assign = assignAction(wl(), "?status=submitted&page=2");
  assert.equal(assign.label, "Assign");
  assert.equal(assign.href, "/admin-dashboard/appointments/a1/assign?from=" + encodeURIComponent("page=2&status=submitted&list=cases"));
  assert.equal(assignAction(wl({ linkedAppointment: appt({ doctorId: { name: "Dr. A" } }) })).label, "Open");
  assert.equal(assignAction(wl({ status: "cancelled" })).label, "Open");
  assert.equal(assignAction({ ...wl(), source: undefined }), null, "a Partner Dashboard case has no booking to open");
});

test("White Label Cases is a list the assign page goes back to, with its status and page", () => {
  assert.equal(listPathOf("cases"), "/admin-dashboard/white-label-cases");
  assert.equal(listLabelOf("cases"), WHITE_LABEL_CASES_NAME);
  assert.equal(safeListQuery("status=in-progress&page=3&q=<x>"), "page=3&status=in-progress");
  assert.equal(listUrl("status=assigned&page=2&list=cases"), "/admin-dashboard/white-label-cases?page=2&status=assigned");
  assert.equal(listUrl("tab=assigned"), "/admin-dashboard/appointments?tab=assigned");
});

test("a case's own list: white label cases go to White Label Cases, everything else to Partner Cases", () => {
  assert.equal(caseListOf(wl()).path, "/admin-dashboard/white-label-cases");
  assert.equal(caseListOf({ source: "partner-portal" }).path, "/admin-dashboard/partner-cases");
  assert.equal(caseListOf({}).name, "Partner Cases");
  assert.equal(caseListOf(undefined).source, "standard");
});

// ── White Label Cases list (columns, appointment, location, doctor links, one button) ──
import { bookedOnOf, detailsAction, doctorCellOf, locationOf, patientEmailOf, whenOf } from "./partnerCaseRows.js";
import { CASE_LISTS } from "./caseListKinds.js";

test("column flags: Partner Cases keeps Urgency and Amount; White Label Cases drops them and has the one button", () => {
  const std = CASE_LISTS.standard, wlist = CASE_LISTS["white-label"];
  assert.deepEqual([std.showUrgency, std.showAmount, std.showDetailsButton, std.columns], [true, true, false, 9]);
  assert.deepEqual([wlist.showUrgency, wlist.showAmount, wlist.showDetailsButton, wlist.columns], [false, false, true, 9]);
});

test("Appointment column: date and time as the Appointments list formats them, ASAP beside the time, 'not scheduled' without a date", () => {
  const w = whenOf(wl({ asap: true, linkedAppointment: appt({ date: "2026-12-17", time: "05:30 PM" }) }));
  assert.equal(w.day, "17 Dec 2026");
  assert.equal(w.time, "05:30 PM");
  assert.equal(w.asap, true);
  assert.equal(whenOf(wl({ linkedAppointment: appt({ date: "2026-12-17", time: "05:30 PM" }) })).asap, false);
  assert.equal(whenOf(wl({ preferredDate: "2026-12-20", preferredTime: "09:00 AM", linkedAppointment: appt() })).day, "20 Dec 2026");
  assert.equal(whenOf(wl({ linkedAppointment: appt() })), null);
  assert.match(bookedOnOf({ createdAt: "2026-12-14T10:00:00Z" }), /14 Dec 2026/);
});

test("Patient column: the contact email from the list response; empty when absent", () => {
  assert.equal(patientEmailOf({ patientEmail: "asha@example.com" }), "asha@example.com");
  assert.equal(patientEmailOf({}), "");
});

test("Location column: Online for video, City and ZIP for visits, never the street address, a dash when unknown", () => {
  assert.deepEqual(locationOf(wl({ serviceType: "teleconsultation" })), { line1: "Online", line2: "" });
  assert.deepEqual(locationOf(wl()), { line1: "Bengaluru", line2: "ZIP 560038" });
  assert.deepEqual(locationOf(wl({ serviceType: "in-clinic" })), { line1: "Bengaluru", line2: "ZIP 560038" });
  const withStreet = locationOf(wl({ linkedAppointment: appt({ visit: { zip: "1", city: "X", address: "12 MG Road", patientAddress: "12 MG Road" } }), location: {} }));
  assert.ok(!JSON.stringify(withStreet).includes("MG Road"));
  assert.deepEqual(locationOf(wl({ location: {}, linkedAppointment: appt({ visit: {} }) })), { line1: "—", line2: "" });
  assert.deepEqual(locationOf(wl({ location: { postalCode: "560038" }, linkedAppointment: appt({ visit: {} }) })), { line1: "ZIP 560038", line2: "" });
});

test("Doctor column: Assign doctor / Alternate doctor with the Appointments rules, a hint after a swap, nothing when closed", () => {
  const un = doctorCellOf(wl(), "?status=submitted&page=2");
  assert.equal(un.name, "");
  assert.equal(un.link.label, "Assign doctor");
  assert.equal(un.link.href, "/admin-dashboard/appointments/a1/assign?from=" + encodeURIComponent("page=2&status=submitted&list=cases"));
  const as = doctorCellOf(wl({ linkedAppointment: appt({ doctorId: { name: "Dr. A" }, originalDoctorName: "Dr. Old", status: "assigned" }) }));
  assert.equal(as.name, "Dr. A");
  assert.equal(as.link.label, "Alternate doctor");
  assert.equal(as.hint, "Originally with Dr. Old");
  const closed = doctorCellOf(wl({ status: "cancelled" }));
  assert.equal(closed.link, null);
  assert.equal(doctorCellOf(wl({ linkedAppointment: appt({ doctorId: { name: "Dr. A" }, status: "complete" }) })).link, null);
  assert.equal(doctorCellOf(wl({ status: "completed", linkedAppointment: appt({ doctorId: { name: "Dr. A" } }) })).link, null);
});

test("View details: the booking page with the list's filters in ?from; none without a booking or for a standard case", () => {
  const d = detailsAction(wl(), "?status=assigned&page=3&q=asha");
  assert.equal(d.label, "View details");
  assert.equal(d.href, "/admin-dashboard/appointments/a1?from=" + encodeURIComponent("page=3&status=assigned&q=asha&list=cases"));
  assert.equal(detailsAction(wl({ linkedAppointment: null })), null);
  assert.equal(detailsAction({ _id: "x", linkedAppointment: appt() }), null);
});
