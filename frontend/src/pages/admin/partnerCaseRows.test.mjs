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
