import { test } from "node:test";
import assert from "node:assert/strict";
import { patchData, stepData, stepErrors, toForm } from "./formModel.js";
import { isValidNpi, isUsCountry } from "./fieldRules.js";

const us = () => ({ ...toForm({ country: "US", registrationCountry: "US" }), medicalCouncilName: "Board", medicalRegistrationNumber: "A-1", medicalLicenseFile: "doctors/x/r.pdf" });

test("NPI: exactly ten digits, required for a US registration only", () => {
  assert.equal(isValidNpi("1234567893"), true);
  assert.equal(isValidNpi("1497758545"), true, "no check digit is verified");
  assert.equal(isValidNpi("123456789"), false);
  assert.equal(isValidNpi("12345678901"), false);
  assert.equal(isValidNpi("12345abcde"), false);
  assert.equal(isUsCountry("US"), true);
  assert.ok(stepErrors("licence", us(), {}).npiNumber);
  assert.equal(stepErrors("licence", { ...us(), npiNumber: "1234567893" }, {}).npiNumber, undefined);
  assert.equal(stepErrors("licence", { ...us(), npiNumber: "1234567890" }, {}).npiNumber, undefined, "ten digits are enough");
  assert.ok(stepErrors("licence", { ...us(), npiNumber: "123456789" }, {}).npiNumber);
  assert.equal(stepErrors("licence", { ...us(), registrationCountry: "IN" }, {}).npiNumber, undefined);
});

test("the optional licence fields never block, and a non-US record sends no NPI or states", () => {
  const form = { ...us(), registrationCountry: "IN", npiNumber: "1234567893", licensedStates: ["TX"], internationalLicenses: ["GB"], idProof: "doctors/x/id.png" };
  const errors = stepErrors("licence", form, {});
  assert.equal(errors.licensedStates, undefined);
  assert.equal(errors.internationalLicenses, undefined);
  assert.equal(errors.idProof, undefined);
  const data = stepData("licence", form);
  assert.equal("npiNumber" in data, false);
  assert.equal("licensedStates" in data, false);
  assert.deepEqual(data.internationalLicenses, ["GB"]);
});

test("a change to the new fields is autosaved with its step", () => {
  const form = { ...us(), npiNumber: "1234567893", licensedStates: ["TX"], subSpecialization: "Interventional", timezone: "Asia/Kolkata" };
  const lic = patchData("licence", ["npiNumber", "licensedStates", "idProof"], form, {}).data;
  assert.equal(lic.npiNumber, "1234567893");
  assert.deepEqual(lic.licensedStates, ["TX"]);
  assert.equal(patchData("professional", ["subSpecialization"], form, {}).data.subSpecialization, "Interventional");
  assert.equal(patchData("availability", ["timezone"], form, {}).data.timezone, "Asia/Kolkata");
});

test("an old US record shows its NPI from the registration number", () => {
  assert.equal(toForm({ registrationCountry: "US", medicalRegistrationNumber: "1234567893", medicalLicense: "LIC-9" }).npiNumber, "1234567893");
  assert.equal(toForm({ registrationCountry: "US", medicalRegistrationNumber: "A-1", medicalLicense: "A-1" }).npiNumber, "");
});

test("identity step: last name and city are required; photo, gender, ZIP and languages are optional", () => {
  const form = { ...toForm({ country: "IN" }), country: "IN", firstName: "Jane", phoneNumber: "9876543210", dob: "1985-04-02", state: "TN", referralSource: "google" };
  const errors = stepErrors("identity", form, {});
  assert.ok(errors.surname);
  assert.ok(errors.city);
  for (const field of ["profilePhoto", "gender", "zip", "languagesKnown"]) assert.equal(errors[field], undefined, field);
  assert.deepEqual(Object.keys(stepErrors("identity", { ...form, surname: "Roe", city: "Chennai" }, {})), []);
  // A ZIP that is filled still has to fit its country.
  assert.ok(stepErrors("identity", { ...form, surname: "Roe", city: "Chennai", zip: "!!" }, {}).zip);
});
