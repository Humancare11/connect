import { test } from "node:test";
import assert from "node:assert/strict";
import { stripTo, afterPaste } from "./inputFilters.js";
import { validateEnrollmentFields } from "./fieldRules.js";

const errors = (data) => validateEnrollmentFields(data).errors;

test("names keep letters (any script) and spaces only", () => {
  assert.equal(stripTo("letters", "J0hn Smith!"), "Jhn Smith");
  assert.equal(stripTo("letters", "José Müller"), "José Müller");
  assert.equal(stripTo("letters", "प्रिया शर्मा"), "प्रिया शर्मा");
  assert.equal(stripTo("letters", "அருண்"), "அருண்");
  assert.equal(stripTo("letters", "O'Brien-Lee #1 <b>"), "OBrienLee  b");
  assert.equal(stripTo("letters", "١٢٣ 123 ½"), "  ");
  assert.equal(stripTo("letters", null), "");
});

test("whatever the name filter keeps passes the server rule", () => {
  for (const raw of ["José", "प्रिया", "அருண்", "Mary Jane", "Ann3 Lee!"]) {
    assert.equal(errors({ firstName: stripTo("letters", raw) }).firstName, undefined, raw);
  }
});

test("qualification keeps letters, spaces and . , ( ) - / & only", () => {
  assert.equal(stripTo("qualification", "MBBS, MD"), "MBBS, MD");
  assert.equal(stripTo("qualification", "M.D. (Cardiology) - A/B & C"), "M.D. (Cardiology) - A/B & C");
  assert.equal(stripTo("qualification", "MD2 #@!*_+=;:'\"<>"), "MD ");
  assert.equal(errors({ qualification: stripTo("qualification", "MBBS, MD (Gen) 2020 !") }).qualification, undefined);
});

test("paste: filtered, inserted at the selection, cut to the limit", () => {
  assert.equal(afterPaste("letters", "Jo", "hn 123", 2, 2, 25), "John ");
  assert.equal(afterPaste("letters", "Anna", "bel", 0, 4, 25), "bel");
  assert.equal(afterPaste("letters", "", "12345" + "a".repeat(30), 0, 0, 25), "a".repeat(25));
  assert.equal(afterPaste("letters", "ab", "!!", undefined, undefined, 25), "ab");
});
