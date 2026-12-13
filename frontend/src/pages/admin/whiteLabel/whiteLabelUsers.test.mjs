import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_USERS, addUserProblem, mailOutcome, toAddPayload, userActions, userStateLabel } from "./whiteLabelUsers.js";

test("state labels", () => {
  assert.equal(userStateLabel({ status: "invited" }), "Invited");
  assert.equal(userStateLabel({ status: "active", locked: true }), "Locked");
  assert.equal(userStateLabel({ status: "active" }), "Active");
  assert.equal(userStateLabel({ status: "disabled", locked: true }), "Disabled");
  assert.equal(userStateLabel({ status: "x" }), "Unknown");
});

test("the add form needs a name, a valid email and room under the limit", () => {
  assert.equal(addUserProblem({ name: "Ann", email: "ann@acko.example" }, 0), "");
  assert.match(addUserProblem({ name: " ", email: "ann@acko.example" }, 0), /name/);
  assert.match(addUserProblem({ name: "Ann", email: "nope" }, 0), /email/);
  assert.match(addUserProblem({ name: "Ann", email: "ann@acko.example" }, MAX_USERS), /at most 10/);
});

test("the payload is only name and lower-case email; no password", () => {
  const p = toAddPayload({ name: " Ann ", email: " Ann@Acko.Example ", password: "x" });
  assert.deepEqual(p, { name: "Ann", email: "ann@acko.example" });
});

test("the outcome message never contains a link and says plainly when email failed", () => {
  const sent = mailOutcome("invite", { email: "a@b.co" }, true);
  assert.equal(sent.ok, true);
  const failed = mailOutcome("reset", { email: "a@b.co" }, false);
  assert.equal(failed.ok, false);
  assert.match(failed.text, /could not be emailed/);
  assert.match(failed.text, /Send reset link/);
  assert.equal(/https?:|token/i.test(sent.text + failed.text), false);
});

test("actions per state", () => {
  assert.deepEqual(userActions({ status: "invited" }), { resend: true, reset: false, toggle: "Disable" });
  assert.deepEqual(userActions({ status: "active" }), { resend: false, reset: true, toggle: "Disable" });
  assert.deepEqual(userActions({ status: "disabled" }), { resend: false, reset: false, toggle: "Enable" });
});
