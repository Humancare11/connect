import { test } from "node:test";
import assert from "node:assert/strict";
import { TIME_OPTIONS, daysText, hoursText, isPickerDays, isPickerHours, parseDays, parseHours } from "./availabilityText.js";

test("days are written in week order, the way the server accepts them", () => {
  assert.equal(daysText(["Fri", "Mon", "Wed"]), "Mon, Wed, Fri");
  assert.equal(daysText([]), "");
});

test("saved day texts: the pickers' own, and the old free-text forms that can be read", () => {
  assert.deepEqual(parseDays(""), []);
  assert.deepEqual(parseDays("Mon, Wed, Fri"), ["Mon", "Wed", "Fri"]);
  assert.deepEqual(parseDays("Mon–Fri"), ["Mon", "Tue", "Wed", "Thu", "Fri"]);
  assert.deepEqual(parseDays("mon - fri"), ["Mon", "Tue", "Wed", "Thu", "Fri"]);
  assert.deepEqual(parseDays("Monday to Wednesday"), ["Mon", "Tue", "Wed"]);
  assert.deepEqual(parseDays("Monday & Friday"), ["Mon", "Fri"]);
  assert.deepEqual(parseDays("Sat-Mon"), ["Mon", "Sat", "Sun"]);
  assert.deepEqual(parseDays("Tues, Thurs"), ["Tue", "Thu"]);
  // Not readable: the picker shows the saved text instead.
  for (const text of ["mornings except Sunday", "blah blah 123 !!!", "Weekdays", "Mon-Funday"]) assert.equal(parseDays(text), null, text);
  assert.ok(isPickerDays("Mon, Tue") && isPickerDays("") && !isPickerDays("Mon–Fri"));
});

test("saved hour texts: the pickers' own, and the old free-text forms that can be read", () => {
  assert.deepEqual(parseHours(""), { start: "", end: "" });
  assert.deepEqual(parseHours("09:00-17:00"), { start: "09:00", end: "17:00" });
  assert.deepEqual(parseHours("9:00 – 13:30"), { start: "09:00", end: "13:30" });
  assert.deepEqual(parseHours("09:15 to 17:45"), { start: "09:15", end: "17:45" });
  for (const text of ["9am-5pm", "17:00-09:00", "25:00-26:00", "99:99 to abc!!", "morning"]) assert.equal(parseHours(text), null, text);
  assert.ok(isPickerHours("09:00-17:00") && isPickerHours("") && !isPickerHours("9:00 - 17:00"));
});

test("time options every 30 minutes; a pair is written only when both are chosen", () => {
  assert.equal(TIME_OPTIONS.length, 48);
  assert.equal(TIME_OPTIONS[0], "00:00");
  assert.equal(TIME_OPTIONS[47], "23:30");
  assert.equal(hoursText("09:00", "17:00"), "09:00-17:00");
  assert.equal(hoursText("09:00", ""), "");
});

import { hoursSummary, time12 } from "./availabilityText.js";
test("12-hour labels and the hours-a-day summary", () => {
  assert.equal(time12("09:00"), "09:00 AM");
  assert.equal(time12("00:30"), "12:30 AM");
  assert.equal(time12("12:00"), "12:00 PM");
  assert.equal(time12("17:30"), "05:30 PM");
  assert.equal(hoursSummary("09:00", "17:00"), "8 hours a day");
  assert.equal(hoursSummary("09:00", "10:00"), "1 hour a day");
  assert.equal(hoursSummary("09:00", "17:30"), "8 hours 30 minutes a day");
  assert.equal(hoursSummary("20:00", "02:00"), "6 hours a day");
  assert.equal(hoursSummary("09:00", ""), "");
});
