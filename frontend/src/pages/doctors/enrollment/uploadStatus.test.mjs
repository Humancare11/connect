import { test } from "node:test";
import assert from "node:assert/strict";
import { documentSaved, fileStatus, licenceSaved } from "./uploadStatus.js";

const pending = { formCompleted: true, approvalStatus: "pending" };
const LIC = { additionalLicences: [{ kind: "us_state", name: "AL", file: "doctors/a/al.pdf" }, { kind: "country", name: "Anguilla", file: "doctors/a/ai.pdf" }] };

test("licence stored on the record: by place and file, also when an older record names the country", () => {
  assert.equal(licenceSaved(LIC, "us_state", "AL", "doctors/a/al.pdf"), true);
  assert.equal(licenceSaved(LIC, "us_state", "AL", "doctors/a/other.pdf"), false, "another file is not stored yet");
  assert.equal(licenceSaved(LIC, "us_state", "AS", "doctors/a/al.pdf"), false);
  assert.equal(licenceSaved(LIC, "country", "AI", "doctors/a/ai.pdf"), true, "Anguilla by name is the place AI");
  assert.equal(licenceSaved({}, "us_state", "AL", "x"), false);
  assert.equal(documentSaved({ degreeFile: "doctors/a/d.pdf" }, "degreeFile", "doctors/a/d.pdf"), true);
  assert.equal(documentSaved({ degreeFile: "" }, "degreeFile", ""), false);
});

test("status: no file, stored, waiting, saving, failed, held", () => {
  const base = { file: "k.pdf", saved: false, record: pending, saveState: "unsaved", waiting: true };
  assert.equal(fileStatus({ ...base, file: "" }), "none");
  assert.equal(fileStatus({ ...base, saved: true }), "saved");
  assert.equal(fileStatus(base), "saving", "picked, not sent yet");
  assert.equal(fileStatus({ ...base, saveState: "saving" }), "saving");
  assert.equal(fileStatus({ ...base, saveState: "saving", waiting: false }), "saving", "in flight");
  assert.equal(fileStatus({ ...base, saveState: "error" }), "failed");
  assert.equal(fileStatus({ ...base, saveState: "held" }), "held");
});

test("status: nothing left to wait for counts as saved, and one file's failure is not another's", () => {
  const base = { file: "k.pdf", saved: false, record: pending, waiting: false };
  assert.equal(fileStatus({ ...base, saveState: "saved" }), "saved");
  assert.equal(fileStatus({ ...base, saveState: "idle" }), "saved");
  assert.equal(fileStatus({ ...base, saveState: "error" }), "saved", "the failing save is about another field");
  assert.equal(fileStatus({ ...base, saveState: "held" }), "saved");
});

test("approved and rejected doctors keep the plain look: their edits are staged, not autosaved", () => {
  for (const approvalStatus of ["approved", "rejected"]) {
    for (const saveState of ["unsaved", "saving", "error", "held", "idle"]) {
      assert.equal(fileStatus({ file: "k.pdf", saved: false, record: { formCompleted: true, approvalStatus }, saveState, waiting: true }), "saved", `${approvalStatus}/${saveState}`);
    }
  }
});
