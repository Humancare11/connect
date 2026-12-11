import { test } from "node:test";
import assert from "node:assert/strict";
import { patchData, stepData, stepErrors, toForm } from "./formModel.js";
import { isValidNpi, isUsCountry } from "./fieldRules.js";

const us = () => ({ ...toForm({ country: "US", registrationCountry: "US" }), medicalCouncilName: "Board", medicalRegistrationNumber: "A-1", medicalLicenseFile: "doctors/x/r.pdf" });

test("NPI: Luhn check, required for a US registration only", () => {
  assert.equal(isValidNpi("1234567893"), true);
  assert.equal(isValidNpi("1234567890"), false);
  assert.equal(isUsCountry("US"), true);
  assert.ok(stepErrors("licence", us(), {}).npiNumber);
  assert.equal(stepErrors("licence", { ...us(), npiNumber: "1234567893" }, {}).npiNumber, undefined);
  assert.ok(stepErrors("licence", { ...us(), npiNumber: "1234567890" }, {}).npiNumber);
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
