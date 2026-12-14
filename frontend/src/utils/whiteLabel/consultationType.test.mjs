import { test } from "node:test";
import assert from "node:assert/strict";
import { consultationTypeLabel, patientPlace, patientPlaceText, visitLine } from "./consultationType.js";

test("labels the three types and falls back to video", () => {
  assert.equal(consultationTypeLabel("house-call"), "House call");
  assert.equal(consultationTypeLabel("in-clinic"), "Clinic visit");
  assert.equal(consultationTypeLabel("video"), "Video consultation");
  assert.equal(consultationTypeLabel(undefined), "Video consultation");
  assert.equal(consultationTypeLabel("teleport"), "Video consultation");
});

test("the visit line shows the address or the clinic", () => {
  assert.equal(visitLine("house-call", { address: "12 MG Road" }), "12 MG Road");
  assert.equal(visitLine("in-clinic", { clinicName: "Pune Care", clinicAddress: "1 FC Road" }), "Pune Care, 1 FC Road");
  assert.equal(visitLine("video", { address: "x" }), "");
  assert.equal(visitLine("house-call", null), "");
});

test("the patient's address and ZIP: both fields, the older house-call address, and nothing for video", () => {
  assert.deepEqual(patientPlace("house-call", { patientAddress: "12 MG Road", zip: "411001", address: "12 MG Road" }), { address: "12 MG Road", zip: "411001" });
  assert.deepEqual(patientPlace("house-call", { address: "Old booking street" }), { address: "Old booking street", zip: "" }, "older house call");
  assert.deepEqual(patientPlace("in-clinic", { clinicAddress: "1 FC Road" }), { address: "", zip: "" }, "the clinic's address is not the patient's");
  assert.deepEqual(patientPlace("video", { patientAddress: "x", zip: "y" }), { address: "", zip: "" });
});

test("the admin line says Not provided for older bookings, and nothing for video", () => {
  assert.equal(patientPlaceText("house-call", { patientAddress: "12 MG Road", zip: "411001" }), "12 MG Road · ZIP 411001");
  assert.equal(patientPlaceText("in-clinic", { patientAddress: "5 Lake Rd" }), "5 Lake Rd");
  assert.equal(patientPlaceText("in-clinic", { zip: "560038" }), "ZIP 560038");
  assert.equal(patientPlaceText("in-clinic", { clinicName: "C" }), "Not provided");
  assert.equal(patientPlaceText("house-call", null), "Not provided");
  assert.equal(patientPlaceText("video", { patientAddress: "x" }), "");
});

test("a house call's visit line has the address and ZIP on one line", () => {
  assert.equal(visitLine("house-call", { address: "12 MG Road", patientAddress: "12 MG Road", zip: "411001" }), "12 MG Road · ZIP 411001");
  assert.equal(visitLine("house-call", { address: "12 MG Road" }), "12 MG Road");
});
