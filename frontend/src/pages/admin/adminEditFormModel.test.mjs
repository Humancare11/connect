import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInitial, buildPayload, changedGroups, computeErrors } from "./adminEditFormModel.js";

const RECORD = {
  _id: "e1", onboardingVersion: 2, firstName: "Asha", surname: "Rao", gender: "Female", dob: "1985-04-02", countryCode: "+1", phoneNumber: "2125550148",
  country: "US", state: "NY", city: "New York", zip: "10118", address: "350 5th Ave", languagesKnown: ["English"], referralSource: "referral",
  registrationCountry: "US", medicalCouncilName: "Board", medicalRegistrationNumber: "NY-1", medicalLicense: "NY-1", npiNumber: "1234567893",
  licensedStates: ["NY", "NJ"], internationalLicenses: ["CA"], additionalLicences: [{ kind: "us_state", name: "NY", file: "doctors/a/ny.pdf" }],
  specialization: "Cardiology", qualification: "MD", experience: 12, timezone: "America/New_York", feeCurrency: "USD", consultantFees: 80, feeInputMode: "patient",
  houseCallFee: 150, houseCallCurrency: "USD", payoutCountry: "US", payoutMethod: "bank", hasAccountNumber: true, accountNumberLast4: "4821",
};
const initial = buildInitial(RECORD);
const edit = (changes) => ({ ...initial, ...changes });

test("nothing changed: nothing is sent, nothing is wrong", () => {
  assert.equal(changedGroups(initial, initial).length, 0);
  assert.deepEqual(buildPayload(initial, initial), {});
  assert.deepEqual(computeErrors(initial, initial, RECORD), {});
});

test("the form reads the record: codes for places, the registration number, no account number", () => {
  assert.deepEqual(initial.licensedStates, ["NY", "NJ"]);
  assert.deepEqual(initial.internationalLicenses, ["CA"]);
  assert.equal(initial.registrationNumber, "NY-1");
  assert.equal(initial.accountNumber, "");
  assert.equal(initial.houseCallFee, "150");
  assert.equal(buildInitial({ ...RECORD, country: "India", state: "Tamil Nadu" }).country, "IN");
  assert.equal(buildInitial({ ...RECORD, licensedStates: ["Texas"], internationalLicenses: ["India"] }).licensedStates[0], "TX");
});

test("only what changed is sent, and linked values travel together", () => {
  assert.deepEqual(buildPayload(edit({ city: "Albany" }), initial), { city: "Albany" });
  // a new country takes its state with it
  const moved = buildPayload(edit({ country: "IN", state: "" }), initial);
  assert.equal(moved.country, "IN");
  assert.ok("state" in moved);
  // a fee and its currency
  const fee = buildPayload(edit({ houseCallFee: "175" }), initial);
  assert.deepEqual(fee, { houseCallFee: "175", houseCallCurrency: "USD" });
  assert.deepEqual(buildPayload(edit({ clinicVisitCurrency: "EUR" }), initial), { clinicVisitFee: "", clinicVisitCurrency: "EUR" });
  // the registration number also goes to the licence number (the wizard keeps them equal)
  assert.deepEqual(buildPayload(edit({ registrationNumber: "NY-2" }), initial), { medicalRegistrationNumber: "NY-2", medicalLicense: "NY-2" });
  // a specialty named by hand
  assert.equal(buildPayload(edit({ specialization: "Other", customSpecialty: "Sleep medicine" }), initial).specialization, "Sleep medicine");
  // a new list takes its documents with it
  assert.ok("additionalLicences" in buildPayload(edit({ internationalLicenses: ["CA", "AE"] }), initial));
  // an account number is sent only when typed
  assert.deepEqual(buildPayload(edit({ accountNumber: "" }), initial), {});
  assert.equal(buildPayload(edit({ accountNumber: " 123456789012 " }), initial).accountNumber, "123456789012");
});

test("a licence file added to one place leaves the others in the list that is sent", () => {
  const file = { kind: "country", name: "CA", file: "doctors/a/ca.pdf" };
  const payload = buildPayload(edit({ additionalLicences: [...initial.additionalLicences, file] }), initial);
  assert.deepEqual(payload.additionalLicences.map((x) => x.name), ["NY", "CA"]);
});

test("errors: the doctor's rules for what was changed, and 'is required' for a value that was emptied", () => {
  assert.equal(computeErrors(edit({ city: "" }), initial, RECORD).city, "City is required");
  assert.equal(computeErrors(edit({ firstName: "" }), initial, RECORD).firstName, "First name is required");
  assert.ok(computeErrors(edit({ npiNumber: "123" }), initial, RECORD).npiNumber);
  assert.ok(computeErrors(edit({ houseCallFee: "abc" }), initial, RECORD).houseCallFee);
  assert.ok(computeErrors(edit({ houseCallFee: "-5" }), initial, RECORD).houseCallFee);
  assert.ok(computeErrors(edit({ phoneNumber: "12" }), initial, RECORD).phoneNumber);
  assert.deepEqual(computeErrors(edit({ houseCallFee: "175" }), initial, RECORD), {});
  // an older record with a blank required value is not blocked from saving something else
  const old = buildInitial({ ...RECORD, city: "", referralSource: "" });
  assert.deepEqual(computeErrors({ ...old, zip: "10118" }, old, { ...RECORD, city: "", referralSource: "" }), {});
});
