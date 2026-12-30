import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyClinicForm, formFromListing, payloadFromForm, phoneIsoFor, phoneOptions } from "./clinicFormModel.js";
import { serviceProblem, validateClinicListing } from "./clinicRules.js";

// A few entries in the phone widget's shape.
const OPTIONS = phoneOptions([
  { code: "IN", dial: "91", name: "India" }, { code: "US", dial: "1", name: "United States" },
  { code: "CA", dial: "1", name: "Canada" }, { code: "GB", dial: "44", name: "United Kingdom" },
  { code: "AC", dial: "247", name: "Ascension Island" }, { code: "XX", dial: "", name: "Broken" },
]);

const filled = () => ({
  ...emptyClinicForm(), clinicName: " Sunrise Family Clinic ", clinicType: "General clinic", serviceList: ["General Practice", " "],
  contactPerson: "Meera Joshi", email: "c@sunrise.example", phoneIso: "IN", phone: "98200-11223",
  countryIso: "IN", state: "MH", city: "Pune", zip: "411001", street: "Shop 4, Lane 7",
});

test("the payload carries the dial code of the chosen option, digits only, trimmed values", () => {
  const p = payloadFromForm(filled(), OPTIONS);
  assert.equal(p.phoneCode, "+91");
  assert.equal(p.phone, "9820011223");
  assert.equal(p.clinicName, "Sunrise Family Clinic");
  assert.deepEqual(p.serviceList, ["General Practice"]);
  assert.deepEqual(validateClinicListing(p).errors, {});
  assert.equal(payloadFromForm({ ...filled(), phoneIso: "" }, OPTIONS).phoneCode, "");
});

test("phone options: sorted by name, broken entries left out; shared codes pick the clinic's country, then the US", () => {
  assert.deepEqual(OPTIONS.map((o) => o.code), ["AC", "CA", "IN", "GB", "US"]);
  assert.equal(phoneIsoFor("+1", "CA", OPTIONS), "CA");
  assert.equal(phoneIsoFor("+1", "IN", OPTIONS), "US");
  assert.equal(phoneIsoFor("", "IN", OPTIONS), "");
});

test("a new listing comes back into the form unchanged", () => {
  const sent = validateClinicListing(payloadFromForm(filled(), OPTIONS)).data;
  const form = formFromListing(sent, OPTIONS);
  assert.equal(form.phoneIso, "IN");
  assert.equal(form.phone, "9820011223");
  assert.equal(form.street, "Shop 4, Lane 7");
  assert.deepEqual(form.serviceList, ["General Practice"]);
  assert.equal(form.state, "MH");
});

test("an older listing (country name, one address line, text services, typed phone) is mapped", () => {
  const old = { clinicName: "City Clinic", country: "India", city: "Chennai", address: "1 Main Road, Chennai 600001", services: "GP, ENT; Lab\nX-ray", phone: "+91 98400 12345" };
  const form = formFromListing(old, OPTIONS);
  assert.equal(form.countryIso, "IN");
  assert.equal(form.street, "1 Main Road, Chennai 600001");
  // Services that are not on the list go into the text of "Other", so nothing gets lost.
  assert.deepEqual(form.serviceList, ["ENT", "Other"]);
  assert.equal(form.customSpecialty, "GP, Lab, X-ray");
  assert.equal(form.phoneIso, "IN");
  assert.equal(form.phone, "9840012345");
  // A number typed without a code takes the clinic's country.
  assert.equal(formFromListing({ country: "India", phone: "98400 12345" }, OPTIONS).phoneIso, "IN");
  // Junk stays junk (digits kept, shown for correction), and never throws.
  const junk = formFromListing({ clinicName: "folower grow1234!@#$", phone: "1234567812345678912345678sdfgh" }, OPTIONS);
  assert.equal(junk.phone.length, 14);
  assert.ok(validateClinicListing(payloadFromForm(junk, OPTIONS)).errors.clinicName);
  assert.deepEqual(formFromListing(null, OPTIONS), emptyClinicForm());
});

test("country and phone code follow each other, whichever the doctor changes, also after a hand pick", async () => {
  const { countryAndCodeAfterCountryPick: byCountry, countryAndCodeAfterCodePick: byCode, defaultCountryAndCode: byDefault } = await import("./clinicFormModel.js");
  const countries = [{ isoCode: "IN" }, { isoCode: "US" }, { isoCode: "GB" }];
  const form = { ...emptyClinicForm() };
  // Country -> code.
  assert.deepEqual(byCountry(form, "IN", OPTIONS), { countryIso: "IN", state: "", phoneIso: "IN" });
  // ... also when a code is already there (the case that used to stay out of step: Albania, then Argentina).
  assert.deepEqual(byCountry({ ...form, phoneIso: "IN", countryIso: "IN" }, "GB", OPTIONS), { countryIso: "GB", state: "", phoneIso: "GB" });
  // Code -> country, also when a country is already there.
  assert.deepEqual(byCode(form, "GB", countries), { phoneIso: "GB", countryIso: "GB", state: "" });
  assert.deepEqual(byCode({ ...form, countryIso: "US" }, "GB", countries), { phoneIso: "GB", countryIso: "GB", state: "" });
  // Same value again: nothing else changes (the state is kept).
  assert.deepEqual(byCode({ ...form, countryIso: "GB", state: "ENG" }, "GB", countries), { phoneIso: "GB" });
  // The visitor's country fills only an empty form; a saved or hand-picked value wins.
  assert.deepEqual(byDefault(form, "IN", countries, OPTIONS, { countryByHand: false, phoneByHand: false }), { countryIso: "IN", phoneIso: "IN" });
  assert.equal(byDefault({ ...form, countryIso: "US" }, "IN", countries, OPTIONS, { countryByHand: false, phoneByHand: false }), null);
  assert.equal(byDefault({ ...form, phoneIso: "US" }, "IN", countries, OPTIONS, { countryByHand: false, phoneByHand: false }), null);
  assert.equal(byDefault(form, "IN", countries, OPTIONS, { countryByHand: true, phoneByHand: false }), null);
  assert.equal(byDefault(form, "ZZ", countries, OPTIONS, { countryByHand: false, phoneByHand: false }), null);
});

test("a saved listing whose code and country disagree is shown as saved: nothing follows on load", async () => {
  const { defaultCountryAndCode: byDefault } = await import("./clinicFormModel.js");
  const options = phoneOptions([{ code: "AL", dial: "355", name: "Albania" }, { code: "AR", dial: "54", name: "Argentina" }]);
  const form = formFromListing({ phoneCode: "+355", phone: "691234567", countryIso: "AR", state: "B" }, options);
  assert.equal(form.phoneIso, "AL");
  assert.equal(form.countryIso, "AR");
  assert.equal(form.state, "B");
  // The visitor lookup leaves a form with saved values alone as well.
  assert.equal(byDefault(form, "AL", [{ isoCode: "AL" }, { isoCode: "AR" }], options, { countryByHand: false, phoneByHand: false }), null);
});

test("services: only the specialties of the list, and Other needs its own text", () => {
  const base = { clinicName: "City Clinic", clinicType: "General clinic", contactPerson: "Meera Joshi", email: "a@b.co", phoneCode: "+91", phone: "9820011223", countryIso: "IN", state: "MH", city: "Pune", zip: "411001", street: "1 Main Road" };
  const errorsFor = (serviceList, customSpecialty = "") => validateClinicListing({ ...base, serviceList, customSpecialty }).errors;
  assert.deepEqual(errorsFor(["Cardiology", "ENT"]), {});
  for (const bad of ["X-ray", "Ear nose throat", "GP", "A", "a".repeat(61)]) assert.ok(errorsFor([bad]).serviceList, bad);
  assert.ok(errorsFor(["Other"]).customSpecialty);
  assert.deepEqual(errorsFor(["Other"], "Women's health, X-ray"), {});
  assert.equal(serviceProblem("Cardiology"), "");
  assert.ok(serviceProblem("X-ray"));
});

test("the map pin travels with the form: from the listing, into the payload, and Remove pin sends two nulls", () => {
  const form = formFromListing({ clinicName: "A", latitude: 19.076, longitude: 72.8777 }, OPTIONS);
  assert.deepEqual([form.latitude, form.longitude, form.pinRemoved], [19.076, 72.8777, false]);
  const sent = payloadFromForm(form, OPTIONS);
  assert.deepEqual([sent.latitude, sent.longitude], [19.076, 72.8777]);
  const removed = payloadFromForm({ ...form, latitude: null, longitude: null, pinRemoved: true }, OPTIONS);
  assert.deepEqual([removed.latitude, removed.longitude], [null, null]);
  const none = payloadFromForm(formFromListing({ clinicName: "Old" }, OPTIONS), OPTIONS);
  assert.equal("latitude" in none || "longitude" in none, false);
  assert.equal("pinRemoved" in removed, false);
});
