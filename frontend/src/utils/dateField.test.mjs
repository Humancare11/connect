import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonths, clampDate, commitAction, displayDate, inRange, parseIso, parseTyped, textOnFocus, yearsFromToday } from "./dateField.js";

test("a date shows as 03 Dec 1984; only real dates are read", () => {
  assert.equal(displayDate("1984-12-03"), "03 Dec 1984");
  assert.equal(displayDate("1984-02-30"), "");
  assert.equal(parseIso("2024-02-29") !== null, true);
  assert.equal(parseIso("2023-02-29"), null);
});

test("typed dates: DD/MM/YYYY and the other common ways", () => {
  for (const text of ["03/12/1984", "3-12-1984", "3.12.1984", "03 Dec 1984", "3 december 1984", "1984-12-03"]) assert.equal(parseTyped(text), "1984-12-03", text);
  for (const text of ["", "31/02/2020", "12/13/2020", "1/1/84", "hello"]) assert.equal(parseTyped(text), null, text);
});

test("moving by days and months, and the allowed range", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2026-01-15", -1), "2025-12-15");
  assert.equal(clampDate("2030-01-01", "2026-12-11", "2026-12-31"), "2026-12-31");
  assert.equal(clampDate("2000-01-01", "2026-12-11", ""), "2026-12-11");
  assert.equal(inRange("2026-12-11", "2026-12-11", ""), true);
  assert.equal(inRange("2026-12-10", "2026-12-11", ""), false);
  assert.equal(yearsFromToday(-18, new Date(2026, 1, 28)), "2008-02-28");
  assert.equal(yearsFromToday(-18, new Date(2024, 1, 29)), "2006-02-28");
});

test("leaving the box: only typed text changes the date", () => {
  assert.equal(commitAction({ text: null, typed: true }), "keep");
  assert.equal(commitAction({ text: "", typed: false }), "keep"); // focus copied an empty date: never clears
  assert.equal(commitAction({ text: "03 Dec 1984", typed: false }), "keep"); // focus copied the old date: never reverts
  assert.equal(commitAction({ text: "", typed: true }), "clear");
  assert.equal(commitAction({ text: "  ", typed: true }), "clear");
  assert.deepEqual(commitAction({ text: "03/12/1984", typed: true }), { set: "1984-12-03" });
  assert.equal(commitAction({ text: "31/02/1984", typed: true }), "problem");
});

test("focus guard: the focus caused by picking a day, or while typing, changes nothing", () => {
  assert.equal(textOnFocus({ picking: true, text: null, value: "" }), null);
  assert.equal(textOnFocus({ picking: false, text: "03/1", value: "1984-12-03" }), null);
  assert.equal(textOnFocus({ picking: false, text: null, value: "1984-12-03" }), "03 Dec 1984");
  assert.equal(textOnFocus({ picking: false, text: null, value: "" }), "");
  assert.equal(textOnFocus({ picking: false, text: null, value: undefined }), "");
});

test("date of birth range (100 to 18 years ago) and licence expiry (from today)", () => {
  const now = new Date(2026, 11, 14);
  const min = yearsFromToday(-100, now);
  const max = yearsFromToday(-18, now);
  assert.equal(min, "1926-12-14");
  assert.equal(max, "2008-12-14");
  assert.equal(inRange("1985-01-01", min, max), true);
  assert.equal(inRange("2008-12-14", min, max), true);
  assert.equal(inRange("2008-12-15", min, max), false);
  assert.equal(inRange("1926-12-13", min, max), false);
  assert.equal(clampDate("2020-01-01", min, max), max);
  assert.equal(clampDate("1900-01-01", min, max), min);
  assert.equal(inRange("2026-12-14", "2026-12-14", ""), true);
  assert.equal(inRange("2026-12-13", "2026-12-14", ""), false);
  assert.equal(clampDate("2026-01-01", "2026-12-14", ""), "2026-12-14");
});
