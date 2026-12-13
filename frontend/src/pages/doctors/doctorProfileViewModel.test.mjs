import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeStepStatus, doctorState, STATE_CHIP, STATE_MESSAGE, waitingChanges, waitingRows, pendingAmount,
  maskAccount, v1Extras, EDIT_NOTE, SAVE_LABEL,
} from "./doctorProfileViewModel.js";

const statusOf = (record, key) => computeStepStatus(record).steps.find((s) => s.key === key).status;

const V2_IDENTITY = {
  onboardingVersion: 2, firstName: "A", surname: "B", phoneNumber: "9", dob: "1980-01-01", country: "IN", state: "MH", city: "Pune", referralSource: "google",
};

test("v2: identity is completed when every required field is there, filled when partly, not_filled when empty", () => {
  assert.equal(statusOf(V2_IDENTITY, "identity"), "completed");
  assert.equal(statusOf({ ...V2_IDENTITY, city: "" }, "identity"), "filled");
  assert.equal(statusOf({ onboardingVersion: 2 }, "identity"), "not_filled");
});

test("v2: a country without states does not need a state", () => {
  assert.equal(statusOf({ ...V2_IDENTITY, country: "VA", state: "" }, "identity"), "completed");
});

test("v2: the stepsDone flag completes a step; a missing licence document stops it for a doctor not yet approved", () => {
  assert.equal(statusOf({ onboardingVersion: 2, stepsDone: { professional: true } }, "professional"), "completed");
  const licence = {
    onboardingVersion: 2, registrationCountry: "IN", medicalCouncilName: "MCI", medicalRegistrationNumber: "1", medicalLicenseFile: "a.pdf",
    internationalLicenses: ["GB"], additionalLicences: [], stepsDone: { licence: true },
  };
  assert.equal(statusOf(licence, "licence"), "filled");
  assert.equal(statusOf({ ...licence, approvalStatus: "approved" }, "licence"), "completed");
});

test("v2: optional steps are filled by any main field", () => {
  assert.equal(statusOf({ onboardingVersion: 2, specialization: "Cardiology" }, "professional"), "filled");
  assert.equal(statusOf({ onboardingVersion: 2, houseCallFee: 20 }, "availability"), "filled");
  assert.equal(statusOf({ onboardingVersion: 2, accountNumber: "123" }, "payout"), "filled");
});

test("v1 (old form): completeness follows what the old form asked", () => {
  const old = { firstName: "A", phoneNumber: "9", dob: "1980-01-01", country: "IN", medicalLicenseFile: "a.pdf", medicalLicense: "R1" };
  assert.equal(statusOf(old, "identity"), "completed");
  assert.equal(statusOf(old, "licence"), "completed");
  assert.equal(computeStepStatus(old).version, 1);
  assert.equal(statusOf({ availability: { Monday: { enabled: true, blocks: [] } } }, "availability"), "filled");
  assert.equal(statusOf({ paypalId: "x@y.z" }, "payout"), "filled");
});

test("the five doctor states", () => {
  assert.equal(doctorState({}), "not_submitted");
  assert.equal(doctorState({ formCompleted: true, approvalStatus: "pending" }), "pending");
  assert.equal(doctorState({ formCompleted: true, approvalStatus: "approved" }), "approved");
  assert.equal(doctorState({ formCompleted: true, approvalStatus: "rejected" }), "rejected");
  assert.equal(STATE_CHIP.not_submitted.label, "Not submitted");
  assert.equal(STATE_CHIP.pending.label, "Under review");
  assert.match(STATE_MESSAGE.rejected, /rejected/);
  assert.equal(STATE_MESSAGE.approved, "");
  assert.equal(EDIT_NOTE, "Changes need admin approval");
  assert.equal(SAVE_LABEL.rejected, "Save and resubmit");
});

const STAGED = {
  approvalStatus: "approved", consultantFees: 50, feeCurrency: "USD", houseCallFee: 30, houseCallCurrency: "USD",
  pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
  pendingProfileChanges: [
    { field: "consultantFees", label: "Consultation Fee", previousValue: 50, newValue: 80 },
    { field: "city", label: "City", previousValue: "Pune", newValue: "Mumbai" },
    { field: "medicalLicenseFile", label: "Registration certificate", previousValue: "a/old.pdf", newValue: "a/new.pdf" },
    { field: "houseCallFee", label: "House call fee", previousValue: 30, newValue: "" },
  ],
};

test("waiting changes: only a pending profile update counts, and rows read as text", () => {
  assert.equal(waitingChanges({ ...STAGED, profileUpdateRequestStatus: "approved" }).length, 0);
  assert.equal(waitingChanges({}).length, 0);
  const rows = waitingRows(STAGED);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.find((r) => r.field === "city"), { field: "city", label: "City", from: "Pune", to: "Mumbai" });
  assert.equal(rows.find((r) => r.field === "medicalLicenseFile").to, "new.pdf");
});

test("pending fee: shown for a waiting new amount, 'Removed' for a cleared one, empty otherwise", () => {
  assert.match(pendingAmount(STAGED, "video"), /80/);
  assert.equal(pendingAmount(STAGED, "house"), "Removed");
  assert.equal(pendingAmount(STAGED, "clinic"), "");
  assert.equal(pendingAmount({ ...STAGED, profileUpdateRequestStatus: "approved" }, "video"), "");
});

test("account number is masked to the last four digits", () => {
  assert.equal(maskAccount(""), "");
  assert.equal(maskAccount("1234567890"), "•••• •••• 7890");
  assert.equal(maskAccount("12 34"), "•••• 1234");
  assert.ok(!maskAccount("1234567890").includes("123456"));
});

test("old-form extras appear only for v1 and only when filled", () => {
  const old = { clinicName: "Care", clinicAddress: "", ifscCode: "SWIFT1", paypalId: "", availability: { Monday: { enabled: true, blocks: [{ start: "09:00", end: "17:00" }] } } };
  const extras = v1Extras(old);
  assert.deepEqual(extras.clinic.map((r) => r.label), ["Clinic name"]);
  assert.deepEqual(extras.payout.map((r) => r.label), ["SWIFT / BIC"]);
  assert.ok(extras.schedule.some((c) => c.on));
  assert.deepEqual(v1Extras({ ...old, onboardingVersion: 2 }), { clinic: [], schedule: [], payout: [] });
  assert.deepEqual(v1Extras({}), { clinic: [], schedule: [], payout: [] });
});

import { stagedFile, stagedLicenceFile } from "./doctorProfileViewModel.js";
test("a document that only waits for approval is named; a live or unchanged one is not", () => {
  const e = {
    approvalStatus: "approved", medicalLicenseFile: "doctors/a/old.pdf", degreeFile: "doctors/a/deg.pdf",
    additionalLicences: [{ kind: "us_state", name: "NJ", file: "doctors/a/nj.pdf" }],
    pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
    pendingProfileChanges: [
      { field: "medicalLicenseFile", previousValue: "doctors/a/old.pdf", newValue: "doctors/a/new.pdf" },
      { field: "degreeFile", previousValue: "doctors/a/deg.pdf", newValue: "/api/uploads/doctors/a/deg.pdf" },
      { field: "additionalLicences", previousValue: [], newValue: [{ kind: "us_state", name: "NJ", file: "doctors/a/nj.pdf" }, { kind: "country", name: "GB", file: "doctors/a/gb.pdf" }] },
    ],
  };
  assert.equal(stagedFile(e, "medicalLicenseFile"), "new.pdf");
  assert.equal(stagedFile(e, "degreeFile"), "");
  assert.equal(stagedFile(e, "idProof"), "");
  assert.equal(stagedLicenceFile(e, "country", "GB"), "gb.pdf");
  assert.equal(stagedLicenceFile(e, "us_state", "NJ"), "");
  assert.equal(stagedFile({ ...e, profileUpdateRequestStatus: "approved" }, "medicalLicenseFile"), "");
});
