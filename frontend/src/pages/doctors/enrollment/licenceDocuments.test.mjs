import { test } from "node:test";
import assert from "node:assert/strict";
import { STEP_FORM_KEYS, isStepComplete, patchData, requiredErrors, stepData, stepErrors, toForm } from "./formModel.js";
import { licencePlaces } from "./fieldRules.js";
import { withUploadTokens, rememberUploadToken } from "../../../utils/uploadTokens.js";

const US_RECORD = {
  registrationCountry: "US", medicalCouncilName: "Board", medicalRegistrationNumber: "1", medicalLicenseFile: "doctors/a/reg.pdf", npiNumber: "1234567893",
};
const form = (extra) => ({ ...toForm({ ...US_RECORD, country: "US" }), ...extra });
const entry = (kind, name, file = `doctors/a/${name}.pdf`) => ({ kind, name, file });

test("the documents are part of the licence step and load as plain entries", () => {
  assert.ok(STEP_FORM_KEYS.licence.includes("additionalLicences"));
  assert.deepEqual(toForm({ additionalLicences: [{ kind: "us_state", name: "CA", file: "a.pdf" }, { kind: "country", name: "AE", file: "" }] }).additionalLicences,
    [{ kind: "us_state", name: "CA", file: "a.pdf" }]);
  assert.deepEqual(toForm({}).additionalLicences, []);
});

test("Continue is blocked by name while a listed state or country has no document", () => {
  const f = form({ licensedStates: ["CA", "TX"], internationalLicenses: ["AE"], additionalLicences: [entry("us_state", "CA")] });
  assert.equal(stepErrors("licence", f, {}).additionalLicences, "Licence for Texas is required");
  assert.equal(requiredErrors("licence", f).additionalLicences, "Licence for Texas is required");
  const all = { ...f, additionalLicences: [entry("us_state", "CA"), entry("us_state", "TX"), entry("country", "AE")] };
  assert.equal(stepErrors("licence", all, {}).additionalLicences, undefined);
  // Removing Texas from the list lifts the block.
  assert.equal(stepErrors("licence", { ...f, licensedStates: ["CA"], internationalLicenses: [], additionalLicences: [entry("us_state", "CA")] }, {}).additionalLicences, undefined);
});

test("a non-US doctor: listed states are not asked for, a listed country is", () => {
  const f = { ...form({ registrationCountry: "IN", licensedStates: ["TX"], internationalLicenses: ["AE"] }) };
  assert.equal(stepErrors("licence", f, {}).additionalLicences, "Licence for United Arab Emirates is required");
  assert.equal(stepErrors("licence", { ...f, internationalLicenses: [] }, {}).additionalLicences, undefined);
});

test("what is saved: only documents of places that are still listed, and the states stay for a switch back to the US", () => {
  const f = form({ licensedStates: ["CA"], internationalLicenses: [], additionalLicences: [entry("us_state", "CA"), entry("us_state", "NY"), entry("country", "AE")] });
  assert.deepEqual(stepData("licence", f).additionalLicences, [entry("us_state", "CA")]);
  const abroad = stepData("licence", { ...f, registrationCountry: "IN" });
  assert.equal(abroad.licensedStates, undefined, "states are not sent for another country");
  assert.deepEqual(abroad.additionalLicences, [entry("us_state", "CA")], "its document is kept, not wiped");
});

test("autosave sends a document together with the lists it belongs to", () => {
  const f = form({ licensedStates: ["CA", "TX"], additionalLicences: [entry("us_state", "CA")] });
  const sent = patchData("licence", ["additionalLicences"], f, {});
  assert.deepEqual(sent.data.additionalLicences, [entry("us_state", "CA")]);
  assert.deepEqual(sent.data.licensedStates, ["CA", "TX"]);
  assert.deepEqual(sent.data.internationalLicenses, []);
  assert.deepEqual(patchData("licence", ["internationalLicenses"], f, {}).keys.includes("additionalLicences"), true);
});

test("the progress panel counts the licence step as incomplete until every place has its document", () => {
  const record = { ...US_RECORD, licensedStates: ["TX"], additionalLicences: [] };
  assert.equal(isStepComplete("licence", record), false);
  assert.equal(isStepComplete("licence", { ...record, additionalLicences: [entry("us_state", "TX")] }), true);
  assert.equal(isStepComplete("licence", { ...US_RECORD }), true, "nothing listed, nothing to upload");
});

test("each document travels with its upload token", () => {
  rememberUploadToken("doctors/a/TX.pdf", "tok-tx");
  const out = withUploadTokens({ additionalLicences: [entry("us_state", "TX"), entry("us_state", "CA", "doctors/a/unknown.pdf")] });
  assert.deepEqual(out.additionalLicences[0].file, { key: "doctors/a/TX.pdf", uploadToken: "tok-tx" });
  assert.equal(out.additionalLicences[1].file, "doctors/a/unknown.pdf", "a document without a token is sent as it is");
});

test("three states and three countries: six rows' worth of places, and each one's document is sent together with the lists", () => {
  const f = form({
    licensedStates: ["TX", "CA", "NY"], internationalLicenses: ["IN", "AE", "GB"],
    additionalLicences: [entry("us_state", "TX"), entry("country", "AE")],
  });
  assert.deepEqual(licencePlaces({ registrationCountry: "US", licensedStates: f.licensedStates, internationalLicenses: f.internationalLicenses }).map((p) => `${p.kind}:${p.name}`),
    ["us_state:TX", "us_state:CA", "us_state:NY", "country:IN", "country:AE", "country:GB"]);
  // Names saved earlier (the profile page saved names) give the same six places.
  assert.equal(licencePlaces({ registrationCountry: "US", licensedStates: ["Texas", "California", "New York"], internationalLicenses: ["India", "United Arab Emirates", "United Kingdom"] }).length, 6);
  // A file saved for one place travels with the full list, so it never wipes the others.
  const sent = patchData("licence", ["additionalLicences"], f, {}).data;
  assert.deepEqual(sent.additionalLicences.map((e) => e.name).sort(), ["AE", "TX"]);
  assert.deepEqual(sent.internationalLicenses, ["IN", "AE", "GB"]);
  assert.deepEqual(sent.licensedStates, ["TX", "CA", "NY"]);
});

test("a half-typed NPI number does not hold back the list of licensed states", () => {
  const f = form({ npiNumber: "123", licensedStates: ["TX", "CA"] });
  const patch = patchData("licence", ["licensedStates"], f, {});
  assert.ok(patch.keys.includes("licensedStates"));
  assert.deepEqual(patch.data.licensedStates, ["TX", "CA"]);
  assert.equal(patch.data.npiNumber, undefined);
});
