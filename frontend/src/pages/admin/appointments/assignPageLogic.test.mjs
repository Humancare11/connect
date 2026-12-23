import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assignUrl, buildView, matchesDoctorSearch, normalizeSearch, doctorDisplayName, isCurrentDoctor, listUrl, rankDoctors, safeListQuery, savedMessage, scoreDoctor, clinicChoice,
} from "./assignPageLogic.js";

test("the list's tab, Hide testing and page travel to the assign page and back; nothing else does", () => {
  assert.equal(safeListQuery("?tab=confirmed&page=3&hideTesting=1"), "tab=confirmed&hideTesting=1&page=3");
  assert.equal(safeListQuery("tab=all&evil=http://x.test&page=../../a"), "tab=all");
  assert.equal(safeListQuery(""), "");
  assert.equal(safeListQuery(null), "");
  assert.equal(listUrl("tab=assigned&page=2"), "/admin-dashboard/appointments?tab=assigned&page=2");
  assert.equal(listUrl(""), "/admin-dashboard/appointments");
  assert.equal(listUrl("tab=<script>"), "/admin-dashboard/appointments");
  assert.equal(assignUrl("abc", "?tab=pending&page=2"), "/admin-dashboard/appointments/abc/assign?from=tab%3Dpending%26page%3D2");
  assert.equal(assignUrl("abc", ""), "/admin-dashboard/appointments/abc/assign");
  // round trip: the link the list builds is read back to the same list address
  const from = new URLSearchParams(assignUrl("abc", "?tab=complete&hideTesting=1&page=4").split("?")[1]).get("from");
  assert.equal(listUrl(from), "/admin-dashboard/appointments?tab=complete&hideTesting=1&page=4");
});

const doctors = [
  { id: "e1", doctorId: 10001, mongoId: "m1", name: "Martin Perlin", specialty: "Cardiology", country: "US" },
  { id: "e2", doctorId: 10002, mongoId: "m2", name: "Nobita Mestry", specialty: "General Medicine", country: "IN", experience: 12 },
  { id: "e3", doctorId: 10003, mongoId: "m3", name: "Farah Siddiqui", specialty: "Dermatology", country: "AE" },
];

test("doctors are ranked by specialty, then country, then licence country, then fit, then name (the old page's order)", () => {
  assert.deepEqual(rankDoctors(doctors, { specialty: "Dermatology", country: "IN" }, "").map((d) => d.name), ["Farah Siddiqui", "Nobita Mestry", "Martin Perlin"]);
  assert.deepEqual(rankDoctors(doctors, { specialty: "", country: "IN" }, "").map((d) => d.name), ["Nobita Mestry", "Farah Siddiqui", "Martin Perlin"]);
  assert.deepEqual(rankDoctors(doctors, {}, "").map((d) => d.name), ["Nobita Mestry", "Farah Siddiqui", "Martin Perlin"], "no fit: 10+ years of experience first, then by name");
  assert.ok(scoreDoctor(doctors[1], { specialty: "general", country: "IN" }).score > scoreDoctor(doctors[1], { specialty: "x", country: "IN" }).score);
});

test("the search matches name, id, specialty and country; an empty list or no match is fine", () => {
  assert.deepEqual(rankDoctors(doctors, {}, "cardio").map((d) => d.id), ["e1"]);
  assert.deepEqual(rankDoctors(doctors, {}, "10003").map((d) => d.id), ["e3"]);
  assert.deepEqual(rankDoctors(doctors, {}, "  IN ").map((d) => d.id).sort(), ["e1", "e2"], "Martin (name) and a doctor in IN (country)");
  assert.deepEqual(rankDoctors(doctors, {}, "zzzz"), []);
  assert.deepEqual(rankDoctors(null, {}, ""), []);
  assert.equal(doctorDisplayName("Nobita Mestry"), "Dr. Nobita Mestry");
  assert.equal(doctorDisplayName("Dr. Nobita Mestry"), "Dr. Nobita Mestry");
  assert.equal(doctorDisplayName(""), "Doctor");
});

const row = (over = {}) => ({ kind: "appointment", status: "assigned", doctorName: "Martin Perlin", originalDoctorName: "", patient: { name: "Rachel", country: "US" }, ...over });

test("a regular appointment is shown from the appointment record, as the old page did", () => {
  const appointment = { patientId: { name: "Rachel S", country: "US" }, category: "Travel", specialty: "Cardiology", condition: "Chest pain", date: "2026-11-01", time: "10:00 AM", doctorId: { _id: "m1", name: "Martin Perlin" } };
  const view = buildView(row(), appointment, undefined);
  assert.equal(view.patientName, "Rachel S");
  assert.equal(view.category, "Travel");
  assert.equal(view.time, "10:00 AM");
  assert.equal(view.hasDoctor, true);
  assert.equal(view.needsTime, false);
  assert.equal(view.closed, false);
  assert.deepEqual(view.fit, { specialty: "Cardiology", category: "Travel", condition: "Chest pain", country: "US" });
  assert.equal(isCurrentDoctor(doctors[0], view), true);
  assert.equal(isCurrentDoctor(doctors[1], view), false);
});

test("a category consultation is shown from its detail; a Next Available one with no doctor needs a time", () => {
  const detail = { concern: "Rash", severity: "mild", supportType: "chat", urgency: "next", timeWindow: "", appointmentType: "NEXT_AVAILABLE", assignedSlot: null, specialtyName: "Dermatology", categoryName: "Skin", assignedDoctorId: null };
  const view = buildView(row({ kind: "category", doctorName: null, status: "upcoming" }), null, detail);
  assert.equal(view.concern, "Rash");
  assert.equal(view.needsTime, true);
  assert.equal(view.hasDoctor, false);
  assert.equal(view.initialTime, "");
  assert.equal(view.date, "", "no date stored");
  assert.equal(buildView(row({ kind: "category", doctorName: null }), null, { ...detail, date: "2026-12-22" }).date, "2026-12-22");
  assert.deepEqual(view.fit, { specialty: "Dermatology", category: "Skin", condition: undefined, country: "US" });

  const flexible = buildView(row({ kind: "category", doctorName: null }), null, { ...detail, appointmentType: "FLEXIBLE_TIME", slot: "05:30 PM", date: "2026-12-22" });
  assert.equal(flexible.needsTime, false);
  assert.equal(flexible.slotText, "05:30 PM");
  assert.equal(flexible.date, "2026-12-22");

  const withDoctor = buildView(row({ kind: "category" }), null, { ...detail, assignedDoctorId: "e2", assignedSlot: "04:00 PM" });
  assert.equal(withDoctor.needsTime, false, "no time is asked when changing the doctor");
  assert.equal(withDoctor.slotText, "04:00 PM");
  assert.equal(isCurrentDoctor(doctors[1], withDoctor), true);
  assert.equal(isCurrentDoctor(doctors[0], withDoctor), false);
});

test("a booking whose doctor no longer exists is treated as having none; a Complete or Cancelled one is closed", () => {
  const view = buildView(row({ doctorName: null }), { doctorId: null }, undefined);
  assert.equal(view.hasDoctor, false);
  assert.equal(isCurrentDoctor(doctors[0], view), false);
  assert.equal(buildView(row({ status: "complete" }), {}, undefined).closed, true);
  assert.equal(buildView(row({ status: "cancelled" }), {}, undefined).closed, true);
  assert.equal(buildView(row({ status: "confirmed" }), {}, undefined).closed, false);
});

test("the original doctor is carried so the page can offer Go back", () => {
  assert.equal(buildView(row({ originalDoctorName: "Old Doc" }), {}, undefined).originalDoctorName, "Old Doc");
  assert.equal(buildView(row(), {}, undefined).originalDoctorName, "");
});

test("the toast after saving says the doctor still has to confirm", () => {
  assert.match(savedMessage("assign"), /need to confirm/);
  assert.match(savedMessage("alternate"), /new doctor needs to confirm/);
  assert.equal(savedMessage("revert", "Dr Old"), "The booking is back with Dr Old. They need to confirm it.");
});

const searchDocs = [
  { id: "s1", doctorId: 10010, name: "Dr. José  Álvarez", email: "Jose.Alvarez@Clinic.example.com", countryCode: "+91", phoneNumber: "98765 43210", specialty: "Cardiology", country: "IN" },
  { id: "s2", doctorId: 10011, name: "Dr.  Rao", email: "rao@example.org", countryCode: "+1", phoneNumber: "415-555-0199", specialty: "Dermatology", country: "US" },
  { id: "s3", doctorId: 10012, name: "Dr. Mary Ann Smith", email: "", specialty: "General Medicine", country: "GB" },
];
const found = (q) => rankDoctors(searchDocs, {}, q).map((d) => d.id).sort();

test("search ignores case, extra spaces, accents and the Dr. prefix", () => {
  assert.equal(normalizeSearch("  Dr.   José  "), "dr jose");
  assert.deepEqual(found("JOSE"), ["s1"]);
  assert.deepEqual(found("  jose    alvarez "), ["s1"]);
  assert.deepEqual(found("dr jose"), ["s1"]);
  assert.deepEqual(found("Dr.Jose"), ["s1"]);
  assert.deepEqual(found("dr. rao"), ["s2"]);
  assert.deepEqual(found("dr"), ["s1", "s2", "s3"], "a lone Dr matches everyone, it is not an error");
  assert.deepEqual(found("   "), ["s1", "s2", "s3"]);
});

test("search matches partial text in any word order, and the email", () => {
  assert.deepEqual(found("alv"), ["s1"]);
  assert.deepEqual(found("smith mary"), ["s3"]);
  assert.deepEqual(found("ann smi"), ["s3"]);
  assert.deepEqual(found("rao@example"), ["s2"]);
  assert.deepEqual(found("CLINIC.EXAMPLE"), ["s1"]);
  assert.deepEqual(found("derm us"), ["s2"]);
  assert.deepEqual(found("jose smith"), [], "every word has to match the same doctor");
});

test("search matches phone numbers by digits only, whatever the typing", () => {
  assert.deepEqual(found("9876543210"), ["s1"]);
  assert.deepEqual(found("98765 43210"), ["s1"]);
  assert.deepEqual(found("98765-43210"), ["s1"]);
  assert.deepEqual(found("+91 98765 43210"), ["s1"]);
  assert.deepEqual(found("+919876543210"), ["s1"]);
  assert.deepEqual(found("(415) 555 0199"), ["s2"]);
  assert.deepEqual(found("+1 415"), ["s2"]);
  assert.deepEqual(found("555-0199"), ["s2"]);
  assert.deepEqual(found("0000000"), []);
  assert.equal(matchesDoctorSearch({ name: "No Phone" }, "98765"), false, "no phone and no crash");
  assert.deepEqual(found("10010"), ["s1"], "a doctor ID still matches");
});

test("a covered clinic visit needs a clinic from the admin: a listed one or a typed name and address", () => {
  const row = (visit, doctor = null) => ({
    kind: "appointment",
    id: "a1",
    status: "Pending",
    doctorName: doctor || "",
    covered: { partnerName: "Acko", specialty: "GP", specialties: ["GP"], consultationType: "in-clinic", location: { city: "Pune" }, visit },
  });
  const appt = { _id: "a1", patientId: { name: "R" }, specialty: "GP" };
  const fresh = buildView(row({ clinicName: "", clinicAddress: "", city: "Pune" }), appt, null);
  assert.equal(fresh.isClinicVisit, true);
  assert.equal(fresh.needsClinic, true);
  assert.equal(buildView(row({ clinicName: "Pune Care", clinicAddress: "1 FC Road" }), appt, null).needsClinic, false);
  const video = buildView({ ...row(null), covered: { ...row(null).covered, consultationType: "video" } }, appt, null);
  assert.equal(video.isClinicVisit, false);
  assert.equal(video.needsClinic, false);

  assert.deepEqual(clinicChoice({ mode: "list", clinicId: "c1" }), { clinic: { clinicId: "c1" } });
  assert.deepEqual(clinicChoice({ mode: "list", clinicId: "" }), {});
  assert.deepEqual(clinicChoice({ mode: "typed", name: " City Clinic ", address: " 2 MG Road " }), { clinic: { clinicName: "City Clinic", clinicAddress: "2 MG Road" } });
  assert.ok(clinicChoice({ mode: "typed", name: "City Clinic", address: "" }).error);
  assert.deepEqual(clinicChoice({ mode: "typed", name: "", address: "" }), {});
});

test("the assign page goes back to White Label Cases when it came from there", () => {
  const url = assignUrl("abc", "?status=assigned&page=2", "cases");
  const from = new URLSearchParams(url.split("?")[1]).get("from");
  assert.equal(listUrl(from), "/admin-dashboard/white-label-cases?page=2&status=assigned");
  // The old request pages no longer exist: their list kinds fall back to Appointments.
  assert.equal(listUrl("list=house&tab=pending"), "/admin-dashboard/appointments?tab=pending");
  assert.equal(listUrl("list=clinic"), "/admin-dashboard/appointments");
  // Anything else falls back to Appointments.
  assert.equal(listUrl("list=evil&tab=pending"), "/admin-dashboard/appointments?tab=pending");
  assert.equal(listUrl("list=__proto__"), "/admin-dashboard/appointments");
  assert.equal(assignUrl("abc", "", "video"), "/admin-dashboard/appointments/abc/assign");
});

import { listKindOf, listLabelOf, listPathOf, listUrlFor, listUrlForKind } from "./assignPageLogic.js";
import { WHITE_LABEL_CASES_NAME } from "../caseListKinds.js";

test("a white label booking of any visit type belongs to White Label Cases: row or appointment record", () => {
  for (const consultationType of ["house-call", "in-clinic", "video"]) {
    assert.equal(listKindOf({ covered: { consultationType } }), "cases", consultationType);
    assert.equal(listKindOf({ billing: { type: "partner" }, consultationType }), "cases", consultationType);
  }
  assert.equal(listKindOf({ billing: { type: "partner" } }), "cases", "an older white label booking with no visit type");
  // Not a white label booking, or nothing known: Appointments.
  assert.equal(listKindOf({ consultationType: "house-call" }), "");
  assert.equal(listKindOf({ billing: { type: "patient" } }), "");
  assert.equal(listKindOf({}), "");
  assert.equal(listKindOf(null), "");
});

test("the Back link and the lit menu entry go to the booking's own list", () => {
  assert.equal(listPathOf("cases"), "/admin-dashboard/white-label-cases");
  assert.equal(listPathOf(""), "/admin-dashboard/appointments");
  assert.equal(listPathOf("nope"), "/admin-dashboard/appointments");
  assert.equal(listLabelOf("cases"), WHITE_LABEL_CASES_NAME);
  assert.equal(listLabelOf(""), "Appointments");
  assert.equal(listUrlFor("", { covered: { consultationType: "house-call" } }), "/admin-dashboard/white-label-cases");
  assert.equal(listUrlFor("status=assigned&page=2", { covered: { consultationType: "in-clinic" } }), "/admin-dashboard/white-label-cases?page=2&status=assigned");
  assert.equal(listUrlFor("", { covered: { consultationType: "video" } }), "/admin-dashboard/white-label-cases");
  assert.equal(listUrlFor("", { consultationType: "video" }), "/admin-dashboard/appointments");
  assert.equal(listUrlFor("tab=pending", null), "/admin-dashboard/appointments?tab=pending");
  // The booking wins over a stale ?list= in the address.
  assert.equal(listUrlForKind("tab=pending", ""), "/admin-dashboard/appointments?tab=pending");
});

test("the assign page view carries the list kind", () => {
  const row = { kind: "appointment", status: "pending", doctorName: null, patient: { name: "A" }, covered: { consultationType: "in-clinic", specialties: [], visit: {}, location: {} } };
  assert.equal(buildView(row, { patientDetails: {} }, null).listKind, "cases");
});

import { detailsUrl as detailsUrlOf, safeListQuery as safeQueryOf } from "./assignPageLogic.js";

test("the list's search text survives in ?from, and nothing unsafe does", () => {
  assert.equal(safeQueryOf("?q=asha%20v&status=assigned"), "status=assigned&q=asha+v");
  assert.equal(safeQueryOf("?q=%3Cscript%3E"), "");
  assert.equal(safeQueryOf("?q=" + "a".repeat(81)), "");
  assert.equal(safeQueryOf("?q=asha&evil=1"), "q=asha");
});

test("detailsUrl opens the booking details with the list's query in ?from", () => {
  assert.equal(detailsUrlOf("b1", "?status=assigned&page=2", "cases"), "/admin-dashboard/appointments/b1?from=" + encodeURIComponent("page=2&status=assigned&list=cases"));
  assert.equal(detailsUrlOf("b1", "", "cases"), "/admin-dashboard/appointments/b1?from=" + encodeURIComponent("list=cases"));
});
