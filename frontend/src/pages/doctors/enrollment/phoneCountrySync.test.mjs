import { test } from "node:test";
import assert from "node:assert/strict";
import { countryAfterPhonePick, phoneAfterCountryPick } from "./phoneCountrySync.js";

// The Country dropdown's list ({ isoCode }) and the phone picker's list ({ code }). Several entries share a dial code.
const COUNTRIES = ["AL", "AR", "US", "CA", "RU", "KZ", "GB", "GG"].map((isoCode) => ({ isoCode }));
const PICKER = ["AL", "AR", "US", "CA", "RU", "KZ", "GB", "GG", "AC"].map((code) => ({ code }));

test("phone pick -> country: the picked code's own country, also over a different country already chosen", () => {
  assert.deepEqual(countryAfterPhonePick("AL", "AR", COUNTRIES), { iso: "AL", notInList: false });
  assert.deepEqual(countryAfterPhonePick("AL", "", COUNTRIES), { iso: "AL", notInList: false });
  // The same country again: nothing to change.
  assert.deepEqual(countryAfterPhonePick("AL", "AL", COUNTRIES), { iso: null, notInList: false });
  // Case and spaces do not matter.
  assert.deepEqual(countryAfterPhonePick(" al ", "AR", COUNTRIES), { iso: "AL", notInList: false });
});

test("country pick -> phone: the country's own code, also over a different code already chosen", () => {
  assert.deepEqual(phoneAfterCountryPick("AR", "AL", PICKER), { iso: "AR", notInList: false });
  assert.deepEqual(phoneAfterCountryPick("AR", "", PICKER), { iso: "AR", notInList: false });
  assert.deepEqual(phoneAfterCountryPick("AR", "AR", PICKER), { iso: null, notInList: false });
});

test("shared dial codes (+1, +7, +44): the choice is by ISO code, so the other country is never picked", () => {
  for (const [a, b] of [["US", "CA"], ["RU", "KZ"], ["GB", "GG"]]) {
    assert.deepEqual(countryAfterPhonePick(a, b, COUNTRIES), { iso: a, notInList: false });
    assert.deepEqual(countryAfterPhonePick(b, a, COUNTRIES), { iso: b, notInList: false });
    assert.deepEqual(phoneAfterCountryPick(a, b, PICKER), { iso: a, notInList: false });
    assert.deepEqual(phoneAfterCountryPick(b, a, PICKER), { iso: b, notInList: false });
  }
});

test("a country missing from the other list changes nothing and is reported", () => {
  // Ascension Island has a phone code but no Country entry.
  assert.deepEqual(countryAfterPhonePick("AC", "AR", COUNTRIES), { iso: null, notInList: true });
  // A Country with no phone entry.
  assert.deepEqual(phoneAfterCountryPick("XK", "AR", PICKER), { iso: null, notInList: true });
});

test("empty choices change nothing", () => {
  for (const empty of ["", null, undefined, "  "]) {
    assert.deepEqual(countryAfterPhonePick(empty, "AR", COUNTRIES), { iso: null, notInList: false });
    assert.deepEqual(phoneAfterCountryPick(empty, "AR", PICKER), { iso: null, notInList: false });
  }
});

test("the helpers only answer: they never touch the lists or the current values (nothing moves on load)", () => {
  const countries = Object.freeze(COUNTRIES.map((c) => Object.freeze({ ...c })));
  const picker = Object.freeze(PICKER.map((c) => Object.freeze({ ...c })));
  // A saved Albania code with an Argentina Country is a state the helpers are never asked about: they take
  // a pick and return a change. Asking about the saved pair again just reports what a pick would do.
  assert.deepEqual(countryAfterPhonePick("AL", "AR", countries), { iso: "AL", notInList: false });
  assert.deepEqual(phoneAfterCountryPick("AR", "AL", picker), { iso: "AR", notInList: false });
});
