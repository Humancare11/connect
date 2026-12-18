import { test } from "node:test";
import assert from "node:assert/strict";
import { doctorInitial, formatPolicyDate, greeting, timeAgo } from "./dashboardFormat.js";

test("greeting follows the hour", () => {
  assert.equal(greeting(8), "Good morning");
  assert.equal(greeting(12), "Good afternoon");
  assert.equal(greeting(17), "Good evening");
});

test("policy date is shown as a calendar day and never shifts", () => {
  assert.equal(formatPolicyDate("2026-12-31"), "31 Dec 2026");
  assert.equal(formatPolicyDate("2027-01-01"), "1 Jan 2027");
});

test("policy date rejects anything that is not a real day", () => {
  for (const bad of ["", null, undefined, "2026-02-30", "31/12/2026", "2026-12-31T00:00:00Z"]) {
    assert.equal(formatPolicyDate(bad), "");
  }
});

test("timeAgo handles past, future and missing times", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  assert.equal(timeAgo("2026-12-10T11:59:40Z", now), "Just now");
  assert.equal(timeAgo("2026-12-10T11:30:00Z", now), "30m ago");
  assert.equal(timeAgo("2026-12-10T09:00:00Z", now), "3h ago");
  assert.equal(timeAgo("2026-12-08T12:00:00Z", now), "2d ago");
  assert.equal(timeAgo("2026-12-12T12:00:00Z", now), "in 2d");
  assert.equal(timeAgo("", now), "");
  assert.equal(timeAgo("not a date", now), "");
});

test("doctorInitial: neutral until a doctor is assigned, then the doctor's initial", () => {
  assert.equal(doctorInitial(""), "");
  assert.equal(doctorInitial(null), "");
  assert.equal(doctorInitial("   "), "");
  assert.equal(doctorInitial("Dr Meera Rao"), "M");
  assert.equal(doctorInitial("Dr. meera Rao"), "M");
  assert.equal(doctorInitial("Anil Shah"), "A");
  assert.equal(doctorInitial("Dr"), "");
});
