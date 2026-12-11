import test from "node:test";
import assert from "node:assert/strict";
import { editableSchedule } from "./scheduleForm.js";
import { isSchedule } from "./enrollment/fieldRules.js";

test("an edit form always gets seven well-formed days", () => {
  const good = { Monday: { enabled: true, blocks: [{ start: "20:00", end: "02:00" }] } };
  for (const stored of [undefined, null, "junk", [], { Monday: null }, { Monday: { enabled: true, blocks: "x" } }, good]) {
    const week = editableSchedule(stored);
    assert.equal(Object.keys(week).length, 7);
    assert.ok(isSchedule(week));
  }
  assert.deepEqual(editableSchedule(good).Monday, good.Monday);
  assert.equal(editableSchedule(good).Tuesday.enabled, false);
});
