// The white label additions of the admin appointment details page: buttons, doctor action, fee, panel and Back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseHrefOf, caseIdOf, COVERED_FEE, doctorActionOf, originallyWith, patientHrefOf, whiteLabelPanelFields } from "./whiteLabelDetails.js";
import { listKindOf, listUrlFor, detailsUrl, safeListQuery } from "./appointments/assignPageLogic.js";

const CASE = "a1b2c3d4e5f6a1b2c3d4e5f6";
const USER = "0123456789abcdef01234567";
const row = (over = {}, covered = {}) => ({ id: "b1", status: "pending", doctorName: null, originalDoctorName: "", covered: { partnerName: "Acko", partnerCaseId: CASE, caseNumber: "HC-2026-000007", consultationType: "house-call", visit: { address: "12 MG Road", zip: "560038", city: "Bengaluru" }, ...covered }, ...over });

test("the case button opens the existing case page, from the row or from the appointment record", () => {
  assert.equal(caseHrefOf(row(), null), `/admin-dashboard/partner-cases/${CASE}`);
  assert.equal(caseIdOf(null, { billing: { type: "partner", partnerCase: CASE } }), CASE);
  assert.equal(caseHrefOf(row({}, { partnerCaseId: "" }), { billing: {} }), "", "no case, no button");
  assert.equal(caseHrefOf(row({}, { partnerCaseId: "../x" }), null), "", "only a real id");
});

test("the patient button opens the Manage Users page of the booking's patient", () => {
  assert.equal(patientHrefOf({ patientId: { _id: USER, name: "A" } }), `/admin-dashboard/manage-users/${USER}`);
  assert.equal(patientHrefOf({ patientId: USER }), `/admin-dashboard/manage-users/${USER}`);
  assert.equal(patientHrefOf({}), "");
});

test("Assign doctor while there is none, Alternate doctor once there is one, nothing when completed or cancelled", () => {
  const from = "page=2&status=assigned&list=cases";
  const assign = doctorActionOf(row(), "b1", from);
  assert.equal(assign.label, "Assign doctor");
  assert.equal(assign.href, "/admin-dashboard/appointments/b1/assign?from=" + encodeURIComponent("page=2&status=assigned&list=cases"));
  assert.equal(doctorActionOf(row({ doctorName: "Dr. A", status: "assigned" }), "b1", from).label, "Alternate doctor");
  assert.equal(doctorActionOf(row({ doctorName: "Dr. A", status: "confirmed" }), "b1", from).label, "Alternate doctor");
  for (const status of ["complete", "cancelled"]) {
    assert.equal(doctorActionOf(row({ status }), "b1", from), null, status);
    assert.equal(doctorActionOf(row({ status, doctorName: "Dr. A" }), "b1", from), null, `${status} with a doctor`);
  }
  assert.equal(doctorActionOf(null, "b1"), null);
});

test("'Originally with X' only after a swap", () => {
  assert.equal(originallyWith(row({ originalDoctorName: "Dr. Old" })), "Originally with Dr. Old");
  assert.equal(originallyWith(row()), "");
  assert.equal(originallyWith(null), "");
  assert.equal(COVERED_FEE, "Covered");
});

const field = (fields, label) => fields.find((f) => f.label === label).value;

test("the panel shows the address and ZIP of a house call, and only the clinic for a clinic visit", () => {
  const house = whiteLabelPanelFields(row(), { visit: { address: "12 MG Road", patientAddress: "12 MG Road", zip: "560038", city: "Bengaluru" } });
  assert.equal(field(house, "Partner"), "Acko");
  assert.equal(field(house, "Case number"), "HC-2026-000007");
  assert.equal(field(house, "Visit type"), "House call");
  assert.equal(field(house, "Address"), "12 MG Road");
  assert.equal(field(house, "City / ZIP"), "Bengaluru · 560038");
  assert.equal(field(house, "Clinic"), "Not applicable");
  assert.equal(field(house, "Billing"), "Covered by partner (invoice)");

  const clinic = whiteLabelPanelFields(row({}, { consultationType: "in-clinic" }), { visit: { patientAddress: "Home St 1", zip: "560038", city: "Bengaluru", clinicName: "Care Clinic", clinicAddress: "5 Church St" } });
  assert.equal(field(clinic, "Visit type"), "Clinic visit");
  assert.equal(field(clinic, "Address"), "Not applicable", "no home address for a clinic visit");
  assert.ok(!JSON.stringify(clinic).includes("Home St 1"));
  assert.equal(field(clinic, "Clinic"), "Care Clinic, 5 Church St");
  assert.equal(field(whiteLabelPanelFields(row({}, { consultationType: "in-clinic" }), { visit: { city: "Pune" } }), "Clinic"), "Not chosen yet");

  const video = whiteLabelPanelFields(row({}, { consultationType: "video", visit: null }), { patientCity: "Pune" });
  assert.equal(field(video, "Visit type"), "Video consultation");
  assert.equal(field(video, "Address"), "Not applicable");
  assert.equal(field(video, "City / ZIP"), "Pune");
  assert.equal(field(video, "Clinic"), "Not applicable");
});

test("Back from the details page keeps the list's status, page and search; a normal booking is unchanged", () => {
  const from = new URLSearchParams(detailsUrl("b1", "?status=assigned&page=3&q=asha%20v&x=1", "cases").split("?from=")[1].replace(/^/, "from=")).get("from");
  assert.equal(from, "page=3&status=assigned&q=asha+v&list=cases");
  assert.equal(safeListQuery(from), "page=3&status=assigned&q=asha+v");
  const wl = { covered: { consultationType: "video" } };
  assert.equal(listUrlFor(from, wl), "/admin-dashboard/white-label-cases?page=3&status=assigned&q=asha+v");
  assert.equal(listKindOf(wl), "cases");
  assert.equal(listUrlFor("", wl), "/admin-dashboard/white-label-cases");
  assert.equal(listUrlFor("tab=pending", { consultationType: "video" }), "/admin-dashboard/appointments?tab=pending");
});
