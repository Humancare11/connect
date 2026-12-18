import { test } from "node:test";
import assert from "node:assert/strict";
import { saveMode, SAVE_TEXT, initialValues, buildDoctorPayload, doctorErrors, mapServerErrors } from "./doctorProfileEditModel.js";

const RECORD = {
  onboardingVersion: 2, firstName: "Asha", surname: "Rao", phoneNumber: "9876543210", countryCode: "+91", dob: "1980-01-01",
  country: "IN", state: "MH", city: "Pune", referralSource: "google", registrationCountry: "IN", medicalCouncilName: "MCI",
  medicalRegistrationNumber: "R123", medicalLicenseFile: "doctors/a/reg.pdf", consultantFees: 50, feeCurrency: "USD", accountNumber: "9876543210123",
};
const edit = (e, patch) => { const initial = initialValues(e); return { initial, v: { ...initial, ...patch } }; };

test("save mode and button text by doctor state", () => {
  assert.equal(saveMode({ approvalStatus: "approved" }), "staged");
  assert.equal(saveMode({ approvalStatus: "rejected" }), "resubmit");
  assert.equal(saveMode({ approvalStatus: "pending" }), "live");
  assert.equal(saveMode({}), "live");
  assert.equal(SAVE_TEXT.resubmit, "Save and resubmit");
  assert.equal(SAVE_TEXT.staged, "Save changes");
});

test("approved and under-review doctors send only what changed, never the email or the account number untouched", () => {
  for (const status of ["approved", "pending"]) {
    const e = { ...RECORD, approvalStatus: status, email: "a@b.c" };
    const { initial, v } = edit(e, { city: "Mumbai", houseCallFee: "30", houseCallCurrency: "USD" });
    const payload = buildDoctorPayload(v, initial, saveMode(e));
    assert.deepEqual(Object.keys(payload).sort(), ["city", "houseCallCurrency", "houseCallFee"]);
    assert.equal("email" in payload, false);
    assert.equal("accountNumber" in payload, false);
  }
});

test("a rejected doctor sends the whole form", () => {
  const e = { ...RECORD, approvalStatus: "rejected" };
  const { initial, v } = edit(e, { city: "Mumbai" });
  const payload = buildDoctorPayload(v, initial, "resubmit");
  for (const key of ["firstName", "surname", "city", "country", "state", "medicalCouncilName", "medicalRegistrationNumber", "medicalLicenseFile", "registrationCountry", "referralSource"]) {
    assert.ok(key in payload, `${key} is sent`);
  }
  assert.equal(payload.city, "Mumbai");
  assert.equal("email" in payload, false);
});

test("a changed account number is sent; the masked one is not part of the form", () => {
  const e = { ...RECORD, approvalStatus: "approved" };
  assert.equal(initialValues(e).accountNumber, "");
  const { initial, v } = edit(e, { accountNumber: " 111122223333 " });
  assert.equal(buildDoctorPayload(v, initial, "staged").accountNumber, "111122223333");
});

test("approved: a second edit starts from the changes already waiting", () => {
  const e = { ...RECORD, approvalStatus: "approved", pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
    pendingProfileChanges: [{ field: "consultantFees", newValue: 80, previousValue: 50 }] };
  const initial = initialValues(e);
  assert.equal(initial.consultantFees, "80");
  assert.equal("consultantFees" in buildDoctorPayload({ ...initial, city: "Goa" }, initial, "staged"), false);
});

test("an invalid NPI and a past licence expiry are errors", () => {
  const e = { ...RECORD, approvalStatus: "approved", registrationCountry: "US", country: "US", state: "NY" };
  const a = edit(e, { npiNumber: "12345" });
  assert.ok(doctorErrors(a.v, a.initial, e, "staged").npiNumber);
  const b = edit(e, { licenseExpiryDate: "2020-01-01" });
  assert.ok(doctorErrors(b.v, b.initial, e, "staged").licenseExpiryDate);
  const ok = edit(e, { npiNumber: "1234567890", licenseExpiryDate: "2099-01-01" });
  const errors = doctorErrors(ok.v, ok.initial, e, "staged");
  assert.equal(errors.npiNumber, undefined);
  assert.equal(errors.licenseExpiryDate, undefined);
});

test("a rejected doctor must have every required field and a licence document for each place", () => {
  const e = { ...RECORD, approvalStatus: "rejected", firstName: "", city: "", medicalLicenseFile: "", internationalLicenses: ["GB"], additionalLicences: [] };
  const { initial, v } = edit(e, {});
  const errors = doctorErrors(v, initial, e, "resubmit");
  assert.ok(errors.firstName && errors.city && errors.medicalLicenseFile && errors.additionalLicences);
  const live = doctorErrors(v, initial, { ...e, approvalStatus: "pending" }, "live");
  assert.equal(live.firstName, undefined, "an under-review save does not demand what was already empty");
});

test("a valid rejected record has no errors; server errors map to form keys", () => {
  const e = { ...RECORD, approvalStatus: "rejected" };
  const { initial, v } = edit(e, {});
  assert.deepEqual(doctorErrors(v, initial, e, "resubmit"), {});
  assert.deepEqual(mapServerErrors({ medicalRegistrationNumber: "bad", city: "x" }), { registrationNumber: "bad", city: "x" });
});

import { isStagedFile, isV1, V1_FIELDS } from "./doctorProfileEditModel.js";
test("v1 only: clinic, SWIFT and PayPal are in the form, sent when changed, staged like the rest", () => {
  const v1 = { ...RECORD, onboardingVersion: 1, approvalStatus: "approved", clinicName: "Care", paypalId: "" };
  const initial = initialValues(v1);
  for (const f of V1_FIELDS) assert.ok(f in initial);
  const payload = buildDoctorPayload({ ...initial, paypalId: "a@b.c" }, initial, "staged");
  assert.deepEqual(payload, { paypalId: "a@b.c" });
  assert.equal(isV1(v1), true);
  const v2 = initialValues({ ...RECORD, clinicName: "Hidden" });
  for (const f of V1_FIELDS) assert.equal(f in v2, false);
  assert.equal("clinicName" in buildDoctorPayload({ ...v2 }, v2, "resubmit"), false);
});

test("v1 rejected sends the four fields; SWIFT is checked by the shared rule, empty is allowed", () => {
  const e = { ...RECORD, onboardingVersion: 1, approvalStatus: "rejected", zip: "411001", medicalLicense: "R123" };
  const initial = initialValues(e);
  assert.ok(V1_FIELDS.every((f) => f in buildDoctorPayload(initial, initial, "resubmit")));
  assert.deepEqual(doctorErrors(initial, initial, e, "resubmit"), {});
  assert.ok(doctorErrors({ ...initial, ifscCode: "abc" }, initial, e, "resubmit").ifscCode);
  assert.equal(doctorErrors({ ...initial, ifscCode: "ABCD0123456" }, initial, e, "resubmit").ifscCode, undefined);
});

test("a staged file is told from a live one", () => {
  assert.equal(isStagedFile("doctors/a/old.pdf", "doctors/a/new.pdf"), true);
  assert.equal(isStagedFile("doctors/a/old.pdf", "/api/uploads/doctors/a/old.pdf"), false);
  assert.equal(isStagedFile("", ""), false);
});
