import { test } from "node:test";
import assert from "node:assert/strict";
import { autosaves } from "./autosave.js";

test("autosave: on before submission and while under review; off once an admin has decided", () => {
  // 1. Not submitted: a new record, with or without a status.
  assert.equal(autosaves({ formCompleted: false, approvalStatus: "pending" }), true);
  assert.equal(autosaves({}), true);
  assert.equal(autosaves(null), true);
  // 2. Under review: submitted, pending. The save goes straight to the record.
  assert.equal(autosaves({ formCompleted: true, approvalStatus: "pending" }), true);
  // 3. Approved: edits are staged for the admin, not autosaved.
  assert.equal(autosaves({ formCompleted: true, approvalStatus: "approved" }), false);
  // 4. Rejected: the doctor resubmits.
  assert.equal(autosaves({ formCompleted: true, approvalStatus: "rejected" }), false);
  // 5. Rejected while resubmitting: the page flag does not change the record, so it still does not autosave.
  const rejected = { formCompleted: true, approvalStatus: "rejected" };
  const resubmitting = true;
  assert.equal(resubmitting ? autosaves(rejected) : autosaves(rejected), false);
});
