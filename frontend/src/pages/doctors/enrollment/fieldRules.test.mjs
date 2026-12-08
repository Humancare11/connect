import { test } from "node:test";
import assert from "node:assert/strict";
import { GENDERS, LANGUAGES, SPECIALTIES, DURATIONS, FEE_CURRENCIES, validateEnrollmentFields } from "./fieldRules.js";
import * as content from "./content.js";

const NOW = new Date(2026, 11, 8);
const errorsFor = (data) => validateEnrollmentFields(data, { now: NOW }).errors;
const cases = (field, valid, invalid, extra = {}) => {
  for (const v of valid) assert.equal(errorsFor({ ...extra, [field]: v })[field], undefined, `${field} valid ${v}`);
  for (const v of invalid) assert.ok(errorsFor({ ...extra, [field]: v })[field], `${field} invalid ${v}`);
};

test("names", () => {
  cases("firstName", ["José", "प्रिया", "Mary Jane"], ["O'Brien", "Mary-Jane", "@#$", "....", "12345", "<script>"]);
});

test("mobile numbers", () => {
  cases("phoneNumber", ["9876543210"], ["1", "987654321", "98765432101", "1234567890123456"], { countryCode: "+91" });
});

test("date of birth and fees", () => {
  cases("dob", ["2008-12-08"], ["2026-12-09", "2026-12-08", "2008-12-09", "1925-12-08", "abc"]);
  cases("consultantFees", [100], [-1, 0, 10001]);
});

test("the dropdowns only offer values the rules accept", () => {
  for (const [offered, allowed] of [
    [content.GENDERS, GENDERS], [content.LANGUAGES, LANGUAGES], [content.SPECIALTIES, SPECIALTIES],
    [content.DURATIONS.map(Number), DURATIONS], [content.CURRENCIES, FEE_CURRENCIES],
  ]) {
    for (const value of offered) assert.ok(allowed.includes(value), String(value));
  }
});
