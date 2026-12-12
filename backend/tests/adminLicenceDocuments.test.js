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

// The signing step is replaced before the routes load: it only reports which key it was asked to sign.
const signer = require("../utils/s3PresignedUrl");
signer.createS3PresignedGetUrl = async (key) => ({ url: `https://signed.example/${key}`, key, expiresIn: 300, expiresAt: new Date().toISOString() });

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const Session = require("../models/Session");
const User = require("../models/User");
const { signAccessToken } = require("../middleware/verifyToken");

let mongod, server, base, seq = 0;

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

describe("admin: licence documents of the listed states and countries (real routes, in-memory MongoDB)", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Doctor.init();
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/admin", require("../routes/admin"));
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
  });

  const adminToken = async () => {
    const user = await User.create({ name: "admin", email: `admin-${++seq}@test.co`, password: "x", role: "admin" });
    const session = await Session.create({ userId: String(user._id), role: "admin", expiresAt: new Date(Date.now() + 3600e3) });
    return signAccessToken(user, session._id);
  };
  async function makeDoctor(extra = {}) {
    const doctor = await Doctor.create({ name: "Asha Rao", email: `asha${++seq}@example.com`, password: "Passw0rd!x" });
    const enrollment = await Enrollment.create({
      doctorId: doctor._id, firstName: "Asha", surname: "Rao", email: doctor.email, onboardingVersion: 2,
      approvalStatus: "pending", formCompleted: true, phoneNumber: "9876543210", dob: "1985-04-02", country: "IN", city: "Chennai", state: "TN",
      referralSource: "online_search", registrationCountry: "US", medicalCouncilName: "Board", medicalRegistrationNumber: "R1",
      medicalLicenseFile: "doctors/asha/reg.pdf", npiNumber: "1234567893", ...extra,
    });
    return enrollment;
  }
  const ask = (token, id, query) => call("GET", `/api/admin/doctors/${id}/documents/additionalLicences/access-url?${query}`, { token });
  const approve = async (token, id) => {
    const view = await call("GET", `/api/admin/doctors/${id}`, { token });
    return call("PUT", `/api/admin/doctors/${id}/approve`, { token, body: { reviewCode: view.body.reviewCode } });
  };

  test("the page data carries the licence documents", async () => {
    const e = await makeDoctor({ licensedStates: ["TX"], additionalLicences: [{ kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" }] });
    const res = await call("GET", `/api/admin/doctors/${e._id}`, { token: await adminToken() });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.additionalLicences, [{ kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" }]);
  });

  test("View: the live file of one place, signed like the other certificates; the pending file with source=pending", async () => {
    const e = await makeDoctor({
      licensedStates: ["TX"], internationalLicenses: ["AE"],
      additionalLicences: [{ kind: "us_state", name: "TX", file: "doctors/asha/tx-live.pdf" }],
      approvalStatus: "approved", pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
      pendingProfileChanges: [{ field: "additionalLicences", label: "Licence documents", previousValue: [],
        newValue: [{ kind: "us_state", name: "TX", file: "doctors/asha/tx-new.pdf" }, { kind: "country", name: "AE", file: "doctors/asha/ae-new.pdf" }] }],
    });
    const admin = await adminToken();
    let res = await ask(admin, e._id, "kind=us_state&name=TX");
    assert.equal(res.status, 200);
    assert.equal(res.body.key, "doctors/asha/tx-live.pdf");
    assert.equal(res.body.url, "https://signed.example/doctors/asha/tx-live.pdf");
    res = await ask(admin, e._id, "kind=us_state&name=TX&source=pending");
    assert.equal(res.body.key, "doctors/asha/tx-new.pdf");
    res = await ask(admin, e._id, "kind=country&name=AE&source=pending");
    assert.equal(res.body.key, "doctors/asha/ae-new.pdf");
    // A place without a live file, an unknown place and a missing token.
    assert.equal((await ask(admin, e._id, "kind=country&name=AE")).status, 404);
    assert.equal((await ask(admin, e._id, "kind=us_state&name=ZZ")).status, 404);
    assert.equal((await ask(admin, e._id, "name=TX")).status, 404);
    assert.equal((await ask("", e._id, "kind=us_state&name=TX")).status, 401);
    // Other fields still need to be a document field.
    assert.equal((await call("GET", `/api/admin/doctors/${e._id}/documents/accountNumber/access-url`, { token: admin })).status, 400);
  });

  test("a staged file is only offered while its request is waiting, and only if it is a doctor document", async () => {
    const e = await makeDoctor({
      pendingRequestType: "none",
      pendingProfileChanges: [{ field: "additionalLicences", label: "Licence documents", previousValue: [], newValue: [{ kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" }] }],
    });
    const admin = await adminToken();
    assert.equal((await ask(admin, e._id, "kind=us_state&name=TX&source=pending")).status, 404, "no request is waiting");
    await Enrollment.updateOne({ _id: e._id }, { additionalLicences: [{ kind: "us_state", name: "TX", file: "patients/someone/record.pdf" }] });
    const res = await ask(admin, e._id, "kind=us_state&name=TX");
    assert.equal(res.status, 403, "only doctor documents are signed");
  });

  test("Approve names the missing place; a US state of a non-US doctor never blocks it", async () => {
    const admin = await adminToken();
    const e = await makeDoctor({ licensedStates: ["CA", "TX"], additionalLicences: [{ kind: "us_state", name: "CA", file: "doctors/asha/ca.pdf" }] });
    let res = await approve(admin, e._id);
    assert.equal(res.status, 400);
    assert.equal(res.body.msg, "Cannot approve. Missing: Licence for Texas.");
    assert.deepEqual(res.body.missing, ["Licence for Texas"]);
    assert.equal((await Enrollment.findById(e._id).lean()).approvalStatus, "pending");

    await Enrollment.updateOne({ _id: e._id }, { $push: { additionalLicences: { kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" } } });
    res = await approve(admin, e._id);
    assert.equal(res.status, 200);

    // Not registered in the US: the old listed states are not asked for.
    const abroad = await makeDoctor({ registrationCountry: "IN", npiNumber: undefined, licensedStates: ["TX"] });
    res = await approve(admin, abroad._id);
    assert.equal(res.status, 200, "a listed state of a non-US doctor does not block approval");
  });

  test("approving a staged licence change makes the documents live", async () => {
    const admin = await adminToken();
    const e = await makeDoctor({
      approvalStatus: "approved", verified: true, licensedStates: [], additionalLicences: [],
      pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
      pendingProfileChanges: [
        { field: "licensedStates", label: "State/Territory Licensing", previousValue: [], newValue: ["TX"] },
        { field: "additionalLicences", label: "Licence documents", previousValue: [], newValue: [{ kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" }] },
      ],
    });
    const res = await approve(admin, e._id);
    assert.equal(res.status, 200);
    const row = await Enrollment.findById(e._id).lean();
    assert.deepEqual(row.licensedStates, ["TX"]);
    assert.deepEqual(row.additionalLicences, [{ kind: "us_state", name: "TX", file: "doctors/asha/tx.pdf" }]);
    assert.equal(row.approvalStatus, "approved");
  });
});
