import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonths, clampDate, displayDate, inRange, parseIso, parseTyped, yearsFromToday } from "./dateField.js";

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
