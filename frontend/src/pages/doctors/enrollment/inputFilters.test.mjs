import { test } from "node:test";
import assert from "node:assert/strict";
import { stripTo, afterPaste, splitServiceText } from "./inputFilters.js";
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

test("account holder keeps letters, spaces and . ' - (as the server rule allows)", () => {
  assert.equal(stripTo("holder", "O'Brien-Smith"), "O'Brien-Smith");
  assert.equal(stripTo("holder", "Mary J. O’Neil"), "Mary J. O’Neil");
  assert.equal(stripTo("holder", "John123 @#"), "John ");
  for (const raw of ["O'Brien-Smith", "Dr. A. Kumar", "प्रिया शर्मा", "Jo3hn!"]) {
    assert.equal(errors({ accountHolderName: stripTo("holder", raw) }).accountHolderName, undefined, raw);
  }
});

test("city keeps letters, spaces and . ' -", () => {
  assert.equal(stripTo("city", "St. John's"), "St. John's");
  assert.equal(stripTo("city", "Winston-Salem 27"), "Winston-Salem ");
  assert.equal(stripTo("city", "Pune@#$123"), "Pune");
  assert.equal(stripTo("city", "சென்னை"), "சென்னை");
  for (const raw of ["Pune123", "St. Louis", "N'Djamena!"]) assert.equal(errors({ city: stripTo("city", raw) }).city, undefined, raw);
  // Punctuation alone gets through the filter but not the rule: shown when the field is left.
  assert.ok(errors({ city: stripTo("city", "---") }).city);
});

test("medical council keeps letters, digits, spaces and . , ( ) & ' / -", () => {
  assert.equal(stripTo("council", "GMC (UK) - 2019 & Co's/x"), "GMC (UK) - 2019 & Co's/x");
  assert.equal(stripTo("council", "Medical@#$%Council!!123"), "MedicalCouncil123");
  assert.equal(stripTo("council", "MCI 😀_#"), "MCI ");
  for (const raw of ["Medical@#$%Council!!123", "Ordre des médecins", "TN Medical Council"]) {
    assert.equal(errors({ medicalCouncilName: stripTo("council", raw) }).medicalCouncilName, undefined, raw);
  }
});

test("years of experience keep digits only; pasted text is cut to two", () => {
  assert.equal(stripTo("digits", "1e1"), "11");
  assert.equal(stripTo("digits", "abc"), "");
  assert.equal(stripTo("digits", "-5.5"), "55");
  assert.equal(afterPaste("digits", "", "12 years", 0, 0, 2), "12");
});

test("bank account numbers lose their spaces", () => {
  assert.equal(stripTo("noSpaces", "GB82 WEST 1234 5698 7654 32"), "GB82WEST12345698765432");
  assert.equal(errors({ payoutMethod: "bank", accountNumber: stripTo("noSpaces", "GB82 WEST 1234 5698 7654 32") }).accountNumber, undefined);
});

test("service text keeps letters (any script) and spaces only", () => {
  assert.equal(stripTo("service", "ENT 123 !@#"), "ENT  ");
  assert.equal(stripTo("service", "X-ray & Women's health (adult)"), "Xray  Womens health adult");
  assert.equal(stripTo("service", "प्रिया शर्मा அருண் José"), "प्रिया शर्मा அருண் José");
  assert.equal(afterPaste("service", "Car", "dio1logy!", 3, 3, 60), "Cardiology");
  assert.equal(afterPaste("service", "", "a".repeat(80), 0, 0, 60).length, 60);
});

test("a comma ends a service and is never part of one", () => {
  assert.deepEqual(splitServiceText("GP,", 60), { chips: ["GP"], rest: "" });
  assert.deepEqual(splitServiceText("Cardiology, Lab 2, X-ray", 60), { chips: ["Cardiology", "Lab"], rest: "Xray" });
  assert.deepEqual(splitServiceText(" ,, ENT  care ,", 60), { chips: ["ENT care"], rest: "" });
  assert.deepEqual(splitServiceText("Derma", 60), { chips: [], rest: "Derma" });
  assert.deepEqual(splitServiceText("a,".concat("b".repeat(70)), 60), { chips: ["a"], rest: "b".repeat(60) });
});
