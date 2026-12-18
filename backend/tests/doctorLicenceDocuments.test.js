const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB only: never MONGO_URI, UAT or production. No real email, no S3.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";

const mailer = require("../utils/sendEmail");
const mails = [];
mailer.sendOTPEmail = async (to, code, type) => { mails.push({ kind: type, to, code }); };

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const rules = require("../utils/doctorFieldRules");
const { uploadToken, DOCUMENT_FIELDS } = require("../utils/doctorDocuments");
const { computeStepStatus, missingForApproval } = require("../utils/enrollmentSteps");

const PASSWORD = "Passw0rd!x";
const NPI = "1234567893";
let seq = 0;
let mongod, server, base;

async function call(method, path, { body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, body: json };
}

const IDENTITY = {
  profilePhoto: "doctors/jane/photo.png", firstName: "Jane", surname: "Roe", countryCode: "+91",
  phoneNumber: "9876543210", gender: "Female", dob: "1985-04-02", country: "IN", state: "TN", city: "Chennai",
  zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
};
const LICENCE = {
  registrationCountry: "IN", medicalCouncilName: "TN Medical Council", medicalRegistrationNumber: "TN-123",
  medicalLicense: "TN-123", medicalLicenseFile: "doctors/jane/reg.pdf",
};
const US_LICENCE = { ...LICENCE, registrationCountry: "US", npiNumber: NPI };
const doc = (kind, name, key) => ({ kind, name, file: key });

describe("licence documents for each listed state and country (real routes, in-memory MongoDB)", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Doctor.init();
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/doctor", require("../routes/doctorAuth"));
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await Doctor.init();
    mails.length = 0;
  });

  async function newDoctor() {
    const email = `lic.doctor${++seq}@example.com`;
    const name = "Jane Roe";
    await call("POST", "/api/doctor/send-register-otp", { body: { email, name } });
    const otp = [...mails].reverse().find((m) => m.to === email)?.code;
    const res = await call("POST", "/api/doctor/register", { body: { name, email, password: PASSWORD, confirmPassword: PASSWORD, otp } });
    return { token: res.body.accessToken, doctorId: String(res.body.doctor.id), email };
  }
  // What the browser sends after an upload: the key with the server's proof for this doctor.
  const proven = (d, key) => ({ key, uploadToken: uploadToken(d.doctorId, key) });
  const withProof = (d, data) => Object.fromEntries(Object.entries(data).map(([field, value]) =>
    [field, DOCUMENT_FIELDS.includes(field) && value ? proven(d, value) : value]));
  const save = (d, step, data) => call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.doctorId, step, data: withProof(d, data) } });
  const submit = (d, data) => call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.doctorId, onboardingVersion: 2, ...withProof(d, data) } });
  const stored = (d) => Enrollment.findOne({ doctorId: d.doctorId }).lean();
  const licenceEntry = (d, kind, name, key) => ({ kind, name, file: proven(d, key) });

  test("a licence step with listed states needs a document for each; removing a place drops its document", async () => {
    const d = await newDoctor();
    await save(d, "identity", IDENTITY);
    let res = await save(d, "licence", { ...US_LICENCE, licensedStates: ["CA", "TX"] });
    assert.equal(res.status, 200);
    let row = await stored(d);
    assert.equal(row.stepsDone.licence, false, "no document for CA or TX yet");
    assert.deepEqual(rules.missingLicenceFiles(row).map((m) => m.label), ["Licence for California", "Licence for Texas"]);

    // A document for California only.
    res = await save(d, "licence", { additionalLicences: [licenceEntry(d, "us_state", "CA", "doctors/jane/ca.pdf")] });
    assert.equal(res.status, 200);
    row = await stored(d);
    assert.deepEqual(row.additionalLicences, [{ kind: "us_state", name: "CA", file: "doctors/jane/ca.pdf" }]);
    assert.equal(row.stepsDone.licence, false, "Texas still has none");
    assert.deepEqual(rules.missingLicenceFiles(row).map((m) => m.label), ["Licence for Texas"]);
    assert.deepEqual(missingForApproval({ ...row, onboardingVersion: 2 }), ["Licence for Texas"]);

    // Saving a document for Texas does not wipe California's.
    res = await save(d, "licence", { additionalLicences: [
      doc("us_state", "CA", "doctors/jane/ca.pdf"), licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf"),
    ] });
    assert.equal(res.status, 200);
    row = await stored(d);
    assert.deepEqual(row.additionalLicences.map((e) => e.name).sort(), ["CA", "TX"]);
    assert.equal(row.stepsDone.licence, true);

    // Texas taken off the list: its document goes with it, even though the request names only the list.
    res = await save(d, "licence", { licensedStates: ["CA"] });
    assert.equal(res.status, 200);
    row = await stored(d);
    assert.deepEqual(row.additionalLicences, [{ kind: "us_state", name: "CA", file: "doctors/jane/ca.pdf" }]);
    assert.equal(row.stepsDone.licence, true);
  });

  test("a draft save never fails for a file it cannot vouch for: the file is left out and named, the rest is stored", async () => {
    const d = await newDoctor();
    await save(d, "licence", { ...US_LICENCE, licensedStates: ["TX"] });
    // A picture, a key nobody issued, and a plain key without proof.
    const bad = async (entry) => {
      const res = await save(d, "licence", { additionalLicences: [entry] });
      assert.equal(res.status, 200, "autosave is not refused");
      return res.body;
    };
    assert.match((await bad(licenceEntry(d, "us_state", "TX", "doctors/jane/tx.png"))).licenceNotice[0], /Licence for Texas/);
    assert.match((await bad({ kind: "us_state", name: "TX", file: { key: "doctors/jane/tx.pdf", uploadToken: "nope" } })).licenceNotice[0], /Licence for Texas/);
    assert.match((await bad(doc("us_state", "TX", "doctors/other/tx.pdf"))).licenceNotice[0], /Licence for Texas/);
    // Not a real place.
    assert.ok((await bad({ kind: "us_state", name: "ZZ", file: proven(d, "doctors/jane/zz.pdf") })).licenceNotice.length);
    assert.ok((await bad({ kind: "planet", name: "TX", file: proven(d, "doctors/jane/x.pdf") })).licenceNotice.length);
    assert.deepEqual((await stored(d)).additionalLicences, []);

    // A document for a place that is not listed is dropped, not stored.
    const res = await save(d, "licence", { additionalLicences: [licenceEntry(d, "us_state", "NY", "doctors/jane/ny.pdf"), licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf")] });
    assert.equal(res.status, 200);
    assert.deepEqual((await stored(d)).additionalLicences.map((e) => e.name), ["TX"]);
  });

  test("three states and three countries are stored together, even when one file is refused; a place without a file is fine", async () => {
    const d = await newDoctor();
    await save(d, "licence", { ...US_LICENCE, licensedStates: ["TX"] });
    const res = await save(d, "licence", {
      licensedStates: ["TX", "CA", "NY"], internationalLicenses: ["IN", "AE", "GB"],
      additionalLicences: [
        licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf"),
        licenceEntry(d, "country", "AE", "doctors/jane/ae.pdf"),
        doc("country", "GB", "doctors/jane/not-issued.pdf"), // no proof: left out
        { kind: "us_state", name: "NY", file: "" }, // a row without a file yet
      ],
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.licenceNotice.length, 1);
    assert.deepEqual(res.body.licenceRefused, [{ kind: "country", name: "GB" }]);
    const row = await stored(d);
    assert.deepEqual(row.licensedStates, ["TX", "CA", "NY"]);
    assert.deepEqual(row.internationalLicenses, ["IN", "AE", "GB"]);
    assert.deepEqual(row.additionalLicences.map((e) => `${e.kind}:${e.name}`).sort(), ["country:AE", "us_state:TX"]);
    assert.equal(rules.missingLicenceFiles(row).length, 4);
  });

  test("a non-US doctor: states are ignored, a listed country needs its document", async () => {
    const d = await newDoctor();
    await save(d, "identity", IDENTITY);
    await save(d, "licence", { ...LICENCE, licensedStates: ["TX"], internationalLicenses: ["AE"] });
    let row = await stored(d);
    assert.deepEqual(rules.missingLicenceFiles(row).map((m) => m.label), ["Licence for United Arab Emirates"]);
    const res = await save(d, "licence", { additionalLicences: [licenceEntry(d, "country", "AE", "doctors/jane/ae.pdf")] });
    assert.equal(res.status, 200);
    row = await stored(d);
    assert.equal(row.stepsDone.licence, true);
    assert.deepEqual(rules.missingLicenceFiles(row), []);
  });

  test("submit is refused until every listed place has a document, and names the missing ones", async () => {
    const d = await newDoctor();
    const data = { ...IDENTITY, ...US_LICENCE, licensedStates: ["CA", "TX"], internationalLicenses: ["AE"] };
    const refused = await submit(d, data);
    assert.equal(refused.status, 400);
    assert.match(refused.body.message, /Licence for California, Licence for Texas, Licence for United Arab Emirates/);
    const ok = await submit(d, { ...data, additionalLicences: [
      licenceEntry(d, "us_state", "CA", "doctors/jane/ca.pdf"), licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf"), licenceEntry(d, "country", "AE", "doctors/jane/ae.pdf"),
    ] });
    assert.equal(ok.status, 201);
    assert.equal((await stored(d)).additionalLicences.length, 3);
  });

  test("a doctor with places but no documents is not locked out, and an approved doctor stays approved", async () => {
    const d = await newDoctor();
    // Saved the old way: lists, no documents.
    await Enrollment.updateOne({ doctorId: d.doctorId }, {
      ...IDENTITY, ...US_LICENCE, licensedStates: ["TX"], internationalLicenses: ["AE"], onboardingVersion: 2,
      approvalStatus: "approved", verified: true, formCompleted: true, stepsDone: { identity: true, licence: true },
    });
    const row = await stored(d);
    assert.equal(computeStepStatus(row).steps.find((s) => s.key === "licence").status, "completed", "an approved doctor keeps the step as it was");
    const login = await call("GET", `/api/doctor/enrollment/${d.doctorId}`, { token: d.token });
    assert.equal(login.status, 200);
    assert.equal(login.body.approvalStatus, "approved");
    // The same record, pending: the step is incomplete and approval would name what is missing.
    const pending = { ...row, approvalStatus: "pending" };
    assert.equal(computeStepStatus(pending).steps.find((s) => s.key === "licence").status, "filled");
    assert.deepEqual(missingForApproval(pending), ["Licence for Texas", "Licence for United Arab Emirates"]);
  });

  test("an approved doctor's licence documents are staged for review, never live until approved", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, {
      ...IDENTITY, ...US_LICENCE, licensedStates: [], onboardingVersion: 2, approvalStatus: "approved", verified: true, formCompleted: true,
    });
    const post = (body) => call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.doctorId, ...body } });

    // A new state without its document is refused, by name.
    let res = await post({ licensedStates: ["TX"] });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Licence for Texas/);
    assert.equal((await stored(d)).pendingRequestType === "profile_update", false);

    // With the document: staged, and the live record is untouched.
    res = await post({ licensedStates: ["TX"], additionalLicences: [licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf")] });
    assert.equal(res.status, 201);
    const row = await stored(d);
    assert.equal(row.approvalStatus, "approved");
    assert.deepEqual(row.licensedStates, []);
    assert.deepEqual(row.additionalLicences, []);
    assert.equal(row.pendingRequestType, "profile_update");
    const change = row.pendingProfileChanges.find((c) => c.field === "additionalLicences");
    assert.ok(change, "the documents are a staged change");
    assert.deepEqual(change.newValue, [{ kind: "us_state", name: "TX", file: "doctors/jane/tx.pdf" }]);
    assert.ok(row.pendingProfileChanges.some((c) => c.field === "licensedStates"));
  });

  test("under review (submitted, pending): a step save goes straight to the record; a decided record is left alone", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, {
      ...IDENTITY, ...US_LICENCE, licensedStates: ["CA"], onboardingVersion: 2, approvalStatus: "pending", formCompleted: true, pendingRequestType: "new_enrollment",
      stepsDone: { identity: true, licence: false },
    });
    // A new state, its document, and the existing list in one autosave.
    let res = await save(d, "licence", { licensedStates: ["CA", "TX"], additionalLicences: [licenceEntry(d, "us_state", "TX", "doctors/jane/tx.pdf")] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    let row = await stored(d);
    assert.deepEqual(row.licensedStates, ["CA", "TX"]);
    assert.deepEqual(row.additionalLicences, [{ kind: "us_state", name: "TX", file: "doctors/jane/tx.pdf" }]);
    assert.equal(row.approvalStatus, "pending");
    assert.equal(row.formCompleted, true);
    assert.deepEqual(row.pendingProfileChanges || [], [], "nothing is staged: the save is live");

    // The file removed again (the list stays).
    res = await save(d, "licence", { additionalLicences: [] });
    assert.equal(res.status, 200);
    row = await stored(d);
    assert.deepEqual(row.additionalLicences, []);
    assert.deepEqual(row.licensedStates, ["CA", "TX"]);

    // Decided records are not written by a step save.
    for (const approvalStatus of ["approved", "rejected"]) {
      await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus, licensedStates: ["CA"], additionalLicences: [] });
      res = await save(d, "licence", { licensedStates: ["CA", "NY"] });
      assert.equal(res.status, 200);
      assert.deepEqual((await stored(d)).licensedStates, ["CA"], approvalStatus);
    }
  });

  test("the doctor can open the document of one place, and only their own", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, { additionalLicences: [{ kind: "country", name: "AE", file: "doctors/jane/ae.pdf" }] });
    const ask = (id, query) => call("GET", `/api/doctor/enrollment/${id}/documents/additionalLicences/access-url?${query}`, { token: d.token });
    assert.equal((await ask(d.doctorId, "kind=country&name=NO")).status, 404, "no document for that place");
    assert.equal((await ask("someone-else", "kind=country&name=AE")).status, 403);
  });
});
