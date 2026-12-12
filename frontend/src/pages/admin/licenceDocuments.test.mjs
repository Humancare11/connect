import { test } from "node:test";
import assert from "node:assert/strict";
import { describeChangeValue, licenceChangeRows, licenceDocuments } from "./doctorProfileViewHelpers.js";

test("a staged value is always readable: lists of objects and objects never show as [object Object]", () => {
  assert.equal(describeChangeValue(undefined), "—");
  assert.equal(describeChangeValue(""), "—");
  assert.equal(describeChangeValue([]), "—");
  assert.equal(describeChangeValue(["TX", "CA"]), "TX, CA");
  assert.equal(describeChangeValue(42), "42");
  assert.equal(describeChangeValue([{ kind: "us_state", name: "TX", file: "doctors/a/tx.pdf" }]), "kind: us_state · name: TX · file: doctors/a/tx.pdf");
  assert.equal(describeChangeValue({ a: 1, b: { c: "x" } }), "a: 1 · b: c: x");
  for (const value of [[{ x: 1 }, { y: 2 }], { nested: [{ z: 3 }] }, [[{ q: 1 }]]]) {
    assert.ok(!describeChangeValue(value).includes("[object Object]"));
  }
});

test("licence documents: a row for each listed place with its file, 'missing', or 'not required'", () => {
  const record = {
    registrationCountry: "US", licensedStates: ["CA", "TX"], internationalLicenses: ["AE"],
    additionalLicences: [{ kind: "us_state", name: "CA", file: "doctors/a/ca%20licence.pdf" }],
  };
  const rows = licenceDocuments(record);
  assert.deepEqual(rows.map((r) => [r.label, r.status]), [["California", "uploaded"], ["Texas", "missing"], ["United Arab Emirates", "missing"]]);
  assert.equal(rows[0].fileName, "ca licence.pdf");
  assert.equal(rows[0].file, "doctors/a/ca%20licence.pdf");
  // A doctor not registered in the US: the old listed states are "not required", never missing.
  const abroad = licenceDocuments({ ...record, registrationCountry: "IN" });
  assert.deepEqual(abroad.map((r) => [r.label, r.status]), [["California", "uploaded"], ["Texas", "not_required"], ["United Arab Emirates", "missing"]]);
  assert.deepEqual(licenceDocuments({}), []);
});

test("a staged licence change reads as rows: what is uploaded and what is removed", () => {
  const rows = licenceChangeRows({
    previousValue: [{ kind: "us_state", name: "CA", file: "doctors/a/ca.pdf" }, { kind: "country", name: "AE", file: "doctors/a/ae.pdf" }],
    newValue: [{ kind: "us_state", name: "CA", file: "doctors/a/ca2.pdf" }, { kind: "us_state", name: "TX", file: "doctors/a/tx.pdf" }],
  });
  assert.deepEqual(rows.map((r) => [r.label, r.state, r.fileName]), [
    ["California", "uploaded", "ca2.pdf"], ["Texas", "uploaded", "tx.pdf"], ["United Arab Emirates", "removed", "ae.pdf"],
  ]);
  assert.deepEqual(licenceChangeRows({ previousValue: [], newValue: [] }), []);
  assert.deepEqual(licenceChangeRows({}), []);
});

test("three states and three countries give six rows, found by code or by name", () => {
  const rows = licenceDocuments({ registrationCountry: "US", licensedStates: ["TX", "California", "NY"], internationalLicenses: ["IN", "United Arab Emirates", "GB"], additionalLicences: [{ kind: "country", name: "AE", file: "doctors/a/ae.pdf" }] });
  assert.equal(rows.length, 6);
  assert.equal(rows.filter((r) => r.status === "uploaded").length, 1);
  assert.equal(rows.filter((r) => r.status === "missing").length, 5);
});
