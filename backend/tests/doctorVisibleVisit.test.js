const { test } = require("node:test");
const assert = require("node:assert/strict");
const { forDoctor } = require("../utils/doctorVisibleVisit");

const visit = { address: "12 MG Road", patientAddress: "12 MG Road", zip: "411001", clinicName: "Pune Care", clinicAddress: "1 FC Road", city: "Pune" };

test("a doctor sees the patient's address and ZIP of a house call", () => {
  const appt = { consultationType: "house-call", visit };
  assert.equal(forDoctor(appt), appt);
});

test("a clinic visit's patient address and ZIP are removed for the doctor; the clinic stays", () => {
  const appt = { consultationType: "in-clinic", visit };
  const shown = forDoctor(appt);
  assert.equal("patientAddress" in shown.visit, false);
  assert.equal("zip" in shown.visit, false);
  assert.equal(shown.visit.clinicName, "Pune Care");
  assert.equal(appt.visit.zip, "411001", "the stored document is not changed");
});

test("video, no visit and older bookings pass through untouched", () => {
  assert.deepEqual(forDoctor({ consultationType: "video" }), { consultationType: "video" });
  assert.equal(forDoctor(null), null);
  const old = { consultationType: "in-clinic", visit: { clinicName: "C", city: "Pune" } };
  assert.equal(forDoctor(old), old);
  const noType = { visit: { patientAddress: "x", zip: "y" } };
  assert.equal("zip" in forDoctor(noType).visit, false);
});
