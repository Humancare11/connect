import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyClinicForm, formFromListing, payloadFromForm, phoneIsoFor, phoneOptions } from "./clinicFormModel.js";
import { validateClinicListing } from "./clinicRules.js";

// A few entries in the phone widget's shape.
const OPTIONS = phoneOptions([
  { code: "IN", dial: "91", name: "India" }, { code: "US", dial: "1", name: "United States" },
  { code: "CA", dial: "1", name: "Canada" }, { code: "GB", dial: "44", name: "United Kingdom" },
  { code: "AC", dial: "247", name: "Ascension Island" }, { code: "XX", dial: "", name: "Broken" },
]);

const filled = () => ({
  ...emptyClinicForm(), clinicName: " Sunrise Family Clinic ", clinicType: "General clinic", serviceList: ["GP", " "],
  contactPerson: "Meera Joshi", email: "c@sunrise.example", phoneIso: "IN", phone: "98200-11223",
  countryIso: "IN", state: "MH", city: "Pune", zip: "411001", street: "Shop 4, Lane 7",
});

test("the payload carries the dial code of the chosen option, digits only, trimmed values", () => {
  const p = payloadFromForm(filled(), OPTIONS);
  assert.equal(p.phoneCode, "+91");
  assert.equal(p.phone, "9820011223");
  assert.equal(p.clinicName, "Sunrise Family Clinic");
  assert.deepEqual(p.serviceList, ["GP"]);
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
  assert.deepEqual(form.serviceList, ["GP"]);
  assert.equal(form.state, "MH");
});

test("an older listing (country name, one address line, text services, typed phone) is mapped", () => {
  const old = { clinicName: "City Clinic", country: "India", city: "Chennai", address: "1 Main Road, Chennai 600001", services: "GP, ENT; Lab\nX-ray", phone: "+91 98400 12345" };
  const form = formFromListing(old, OPTIONS);
  assert.equal(form.countryIso, "IN");
  assert.equal(form.street, "1 Main Road, Chennai 600001");
  assert.deepEqual(form.serviceList, ["GP", "ENT", "Lab", "X-ray"]);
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
