const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB only: never MONGO_URI, UAT or production.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";

// Mocked mail provider, installed BEFORE the routes load.
const mailer = require("../utils/sendEmail");
const mails = [];
mailer.sendOTPEmail = async (to, code, type) => { mails.push({ kind: type, to, code }); };

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const ClinicListing = require("../models/ClinicListing");
const Ticket = require("../models/Ticket");
const { validateClinicListing } = require("../utils/clinicListing");
const { uploadToken, DOCUMENT_FIELDS, isSignableDoctorDocumentKey } = require("../utils/doctorDocuments");

// What the browser sends after an upload: the key with the server's proof for this doctor.
const uploaded = (doctorId, data) => Object.fromEntries(Object.entries(data).map(([field, value]) =>
  [field, DOCUMENT_FIELDS.includes(field) && value ? { key: value, uploadToken: uploadToken(doctorId, value) } : value]));

const PASSWORD = "Passw0rd!x";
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
  phoneNumber: "9876543210", gender: "Prefer not to say", dob: "1985-04-02", country: "IN", state: "TN", city: "Chennai",
  zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
};
const LICENCE = {
  registrationCountry: "IN", medicalCouncilName: "TN Medical Council", medicalRegistrationNumber: "TN-123",
  medicalLicense: "TN-123", licenseExpiryDate: "", medicalLicenseFile: "doctors/jane/reg.pdf",
};

describe("doctor onboarding v2 (real routes, in-memory MongoDB)", () => {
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
    const email = `v2.doctor${++seq}@example.com`;
    const name = "Jane Roe";
    await call("POST", "/api/doctor/send-register-otp", { body: { email, name } });
    const otp = [...mails].reverse().find((m) => m.to === email)?.code;
    const res = await call("POST", "/api/doctor/register", {
      body: { name, email, password: PASSWORD, confirmPassword: PASSWORD, otp },
    });
    return { token: res.body.accessToken, doctorId: String(res.body.doctor.id), email };
  }
  const save = (d, step, data) =>
    call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.doctorId, step, data: uploaded(d.doctorId, data) } });
  const submit = (d, data) =>
    call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.doctorId, onboardingVersion: 2, ...uploaded(d.doctorId, data) } });
  const stored = (d) => Enrollment.findOne({ doctorId: d.doctorId }).lean();

  test("named step saves write only that step's fields and never protected ones", async () => {
    const d = await newDoctor();
    for (const step of ["identity", "licence", "professional", "availability", "payout"]) {
      const res = await save(d, step, {
        approvalStatus: "approved", verified: true, email: "other@example.com", formCompleted: true,
        stepsDone: { payout: true }, onboardingVersion: 9, somethingUnknown: "x",
      });
      assert.equal(res.status, 200, step);
    }
    const doc = await stored(d);
    assert.equal(doc.approvalStatus, "pending");
    assert.equal(doc.verified, false);
    assert.equal(doc.email, d.email);
    assert.equal(doc.formCompleted, false);
    assert.equal(doc.onboardingVersion, 2);
    assert.equal(doc.somethingUnknown, undefined);

    await save(d, "payout", { bankName: "Bank", firstName: "Not in this step" });
    const after = await stored(d);
    assert.equal(after.bankName, "Bank");
    assert.equal(after.firstName, "Jane");
  });

  test("unknown step names are refused", async () => {
    const d = await newDoctor();
    for (const step of ["admin", "__proto__", "constructor", 0, 5, 1.5]) {
      assert.equal((await save(d, step, { city: "x" })).status, 400, String(step));
    }
  });

  test("stepsDone and progress follow the required fields", async () => {
    const d = await newDoctor();
    await save(d, "identity", { firstName: "Jane" });
    let doc = await stored(d);
    assert.equal(doc.stepsDone.identity, false);
    assert.equal(doc.completedSteps, 0);
    assert.equal(doc.currentStepLabel, "Identity");

    await save(d, "identity", IDENTITY);
    await save(d, "licence", LICENCE);
    doc = await stored(d);
    assert.equal(doc.stepsDone.identity, true);
    assert.equal(doc.stepsDone.licence, true);
    assert.equal(doc.completedSteps, 2);
    assert.equal(doc.currentStepLabel, "Medical Licence");
    assert.equal(doc.hasProfilePhoto, true);

    // The old progress call cannot overwrite the v2 count.
    await call("PATCH", "/api/doctor/enrollment/progress", { token: d.token, body: { doctorId: d.doctorId, completedSteps: 4, currentStep: 4 } });
    assert.equal((await stored(d)).completedSteps, 2);

    // Languages are optional: emptying them leaves the step done. City is required: emptying it does not.
    await save(d, "identity", { languagesKnown: [] });
    assert.equal((await stored(d)).stepsDone.identity, true, "languages are optional");
    await save(d, "identity", { city: "" });
    assert.equal((await stored(d)).stepsDone.identity, false, "required city emptied");
  });

  test("autosave: a partial payload changes only its own fields, and a blank is stored", async () => {
    const d = await newDoctor();
    await save(d, "identity", IDENTITY);
    assert.equal((await save(d, "identity", { zip: "600002" })).status, 200);
    let doc = await stored(d);
    assert.equal(doc.zip, "600002");
    assert.equal(doc.firstName, "Jane");
    assert.equal(doc.profilePhoto, IDENTITY.profilePhoto);
    assert.equal(doc.stepsDone.identity, true);

    assert.equal((await save(d, "identity", { zip: "" })).status, 200);
    doc = await stored(d);
    assert.equal(doc.zip, "");
    assert.equal(doc.surname, "Roe");
    assert.equal(doc.stepsDone.identity, true, "ZIP is optional: a blank ZIP leaves the step done");
    // A required value emptied does make the step not done.
    assert.equal((await save(d, "identity", { city: "" })).status, 200);
    doc = await stored(d);
    assert.equal(doc.city, "");
    assert.equal(doc.stepsDone.identity, false);
    assert.equal(doc.formCompleted, false);
  });

  test("autosave: an optional step is done only when one of its main fields is filled", async () => {
    const d = await newDoctor();
    const cases = [
      ["professional", { subSpecialization: "Sports" }, { qualification: "MBBS" }, { qualification: "" }],
      ["availability", { consultationDuration: "30" }, { availableDaysText: "Mon" }, { availableDaysText: "" }],
      ["payout", { payoutCountry: "IN" }, { bankName: "Bank" }, { bankName: "" }],
    ];
    for (const [step, minor, main, cleared] of cases) {
      assert.equal((await save(d, step, minor)).status, 200, step);
      assert.equal((await stored(d)).stepsDone[step], false, step);
      await save(d, step, main);
      assert.equal((await stored(d)).stepsDone[step], true, step);
      await save(d, step, cleared);
      assert.equal((await stored(d)).stepsDone[step], false, step);
    }
  });

  test("autosave: nothing is stored for an approved or rejected doctor", async () => {
    for (const approvalStatus of ["approved", "rejected"]) {
      const d = await newDoctor();
      await save(d, "identity", IDENTITY);
      await Enrollment.updateOne({ doctorId: d.doctorId }, { $set: { approvalStatus } });
      const res = await save(d, "identity", { zip: "999999", firstName: "" });
      assert.equal(res.status, 200, approvalStatus);
      assert.equal(res.body.enrollment.approvalStatus, approvalStatus);
      const doc = await stored(d);
      assert.equal(doc.zip, IDENTITY.zip);
      assert.equal(doc.firstName, "Jane");
    }
  });

  test("State is required where the country has states, and must belong to it", async () => {
    const d = await newDoctor();
    const { state, ...noState } = IDENTITY;
    await save(d, "identity", noState);
    assert.equal((await stored(d)).stepsDone.identity, false);
    await save(d, "licence", LICENCE);
    const refused = await submit(d, { ...noState, ...LICENCE });
    assert.equal(refused.status, 400);
    assert.deepEqual(refused.body.missing, ["state"]);
    assert.ok((await save(d, "identity", { state: "Texas" })).body.errors.state);
    assert.equal((await save(d, "identity", { state })).status, 200);
    assert.equal((await stored(d)).stepsDone.identity, true);
    await save(d, "identity", { country: "GI", state: "", zip: "GX11 1AA" });
    assert.equal((await stored(d)).stepsDone.identity, true);
  });

  test("old saved values that break the new rules still save and submit", async () => {
    const d = await newDoctor();
    await save(d, "identity", IDENTITY);
    const old = { firstName: "Mary-Jane", surname: "O'Brien", city: "Sector 5", address: "x".repeat(400) };
    await Enrollment.updateOne({ doctorId: d.doctorId }, { $set: old });
    assert.equal((await save(d, "identity", { ...IDENTITY, ...old })).status, 200);
    assert.equal((await submit(d, { ...IDENTITY, ...old, ...LICENCE })).status, 201);
    assert.ok((await save(d, "identity", { surname: "O'Neil" })).body.errors.surname);
  });

  test("saving the professional step leaves languages alone", async () => {
    const d = await newDoctor();
    await save(d, "identity", IDENTITY);
    await save(d, "professional", { qualification: "MBBS", languagesKnown: [] });
    assert.deepEqual((await stored(d)).languagesKnown, ["English"]);
  });

  test("final submit: 400 when a licence field is missing, 201 with only steps 1 and 2", async () => {
    const d = await newDoctor();
    const { medicalCouncilName, ...partial } = LICENCE;
    const bad = await submit(d, { ...IDENTITY, ...partial });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.missing, ["medicalCouncilName"]);
    assert.equal((await stored(d)).formCompleted, false);

    const ok = await submit(d, { ...IDENTITY, ...LICENCE, feeInputMode: "", approvalStatus: "approved" });
    assert.equal(ok.status, 201);
    const doc = await stored(d);
    assert.equal(doc.formCompleted, true);
    assert.equal(doc.approvalStatus, "pending");
    assert.equal(doc.onboardingVersion, 2);
    assert.equal(doc.completedSteps, 2);
    assert.equal(doc.currentStepLabel, "Submitted");
  });

  test("a v1 record's separate licence number is not overwritten", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, { medicalRegistrationNumber: "NPI-1", medicalLicense: "LIC-9" });
    await save(d, "licence", LICENCE);
    const doc = await stored(d);
    assert.equal(doc.medicalLicense, "LIC-9");
    assert.equal(doc.medicalRegistrationNumber, "TN-123");
  });

  test("old numeric steps 1-4 still save, without turning the record into v2", async () => {
    const d = await newDoctor();
    const cases = [[1, { city: "Austin" }], [2, { medicalSchool: "AIIMS" }], [3, { timezone: "Asia/Kolkata" }], [4, { ifscCode: "SWIFT123" }]];
    for (const [step, data] of cases) assert.equal((await save(d, step, data)).status, 200, `step ${step}`);
    const doc = await stored(d);
    assert.equal(doc.city, "Austin");
    assert.equal(doc.medicalSchool, "AIIMS");
    assert.equal(doc.timezone, "Asia/Kolkata");
    assert.equal(doc.ifscCode, "SWIFT123");
    assert.equal(doc.onboardingVersion, 1);
  });

  test("referral accepts new and old values", async () => {
    const d = await newDoctor();
    for (const value of ["referral", "online_search", "social_media", "colleague", "others", "indeed", "google", "ai"]) {
      assert.equal((await save(d, "identity", { referralSource: value })).status, 200, value);
      assert.equal((await stored(d)).referralSource, value);
    }
    assert.equal((await save(d, "identity", { referralSource: "twitter" })).status, 400);
  });

  test("an approved doctor's edit is still staged for review, without v2 validation", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", formCompleted: true, onboardingVersion: 2 });
    const res = await call("POST", "/api/doctor/enrollment", {
      token: d.token, body: { doctorId: d.doctorId, city: "Chennai", licenseExpiryDate: "2030-01-01" },
    });
    assert.equal(res.status, 201);
    const doc = await stored(d);
    assert.equal(doc.pendingRequestType, "profile_update");
    assert.deepEqual(doc.pendingProfileChanges.map((c) => c.field).sort(), ["city", "licenseExpiryDate"]);
  });

  const post = (d, body) => call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.doctorId, ...body } });

  test("step save: bad values answer 400 with field errors and save nothing", async () => {
    const d = await newDoctor();
    const res = await save(d, "identity", { firstName: "@#$", city: "Chennai", dob: "2999-01-01", phoneNumber: "1", countryCode: "+91" });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Please correct the highlighted fields.");
    assert.deepEqual(Object.keys(res.body.errors).sort(), ["dob", "firstName", "phoneNumber"]);
    const doc = await stored(d);
    assert.equal(doc.firstName, "Jane");
    assert.equal(doc.city, undefined);

    assert.equal((await save(d, "availability", { consultantFees: -50, feeCurrency: "XXX" })).status, 400);
    assert.equal((await save(d, 1, { zip: "!!!!" })).status, 400, "old numeric steps are checked too");
    assert.equal((await save(d, "identity", { firstName: { $ne: "" } })).status, 400);
  });

  test("submit without onboardingVersion still needs the mandatory fields, and valid formats", async () => {
    const d = await newDoctor();
    const bypass = await post(d, { zip: "600001" });
    assert.equal(bypass.status, 400);
    assert.ok(bypass.body.missing.includes("medicalLicenseFile"));
    assert.equal((await stored(d)).formCompleted, false);

    await save(d, "identity", IDENTITY);
    await save(d, "licence", LICENCE);
    await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "rejected", onboardingVersion: 1 });
    const bad = await post(d, { zip: "600001", licenseExpiryDate: "2000-01-01" });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.licenseExpiryDate);
    assert.equal((await post(d, { zip: "600001" })).status, 201);
  });

  test("an approved doctor can change one field while another holds old bad data", async () => {
    const d = await newDoctor();
    const legacy = { dob: "April 2nd 1985", country: "India", gender: "Others", firstName: "J4ne", feeCurrency: "AED",
      profilePhoto: "uploads/old photo.png", languagesKnown: ["Malayalam"] };
    await Enrollment.updateOne({ doctorId: d.doctorId }, { ...legacy, approvalStatus: "approved", formCompleted: true });
    // The profile page sends the whole form back, document values as /api/uploads URLs.
    const form = { ...legacy, profilePhoto: "/api/uploads/uploads/old%20photo.png", zip: "600001" };
    const ok = await post(d, { ...form, city: "Chennai", languagesKnown: ["Malayalam", "English"], timezone: "Asia/Kolkata (IST)" });
    assert.equal(ok.status, 201);
    assert.deepEqual((await stored(d)).pendingProfileChanges.map((c) => c.field).sort(), ["city", "languagesKnown", "timezone", "zip"]);

    const bad = await post(d, { ...form, dob: "2999-01-01" });
    assert.equal(bad.status, 400);
    assert.deepEqual(Object.keys(bad.body.errors), ["dob"]);
  });

  test("document fields take only this doctor's upload, or the value already stored", async () => {
    const d = await newDoctor();
    const other = await newDoctor();
    const key = "doctors/Jane-Roe/reg-1.pdf";
    const refused = [
      "patients/Someone/report.pdf",
      key,
      { key, uploadToken: "0".repeat(64) },
      { key, uploadToken: uploadToken(other.doctorId, key) },
      { key: "doctors/Jane-Roe/page.png", uploadToken: uploadToken(d.doctorId, "doctors/Jane-Roe/page.png") },
    ];
    for (const value of refused) {
      const res = await call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.doctorId, step: "licence", data: { medicalLicenseFile: value } } });
      assert.equal(res.status, 400, JSON.stringify(value));
      assert.equal(res.body.message, "Please upload the file again.");
    }
    assert.equal((await post(d, { zip: "1234", idProof: "employee-tasks/a/b.pdf" })).status, 400);
    assert.equal((await stored(d)).medicalLicenseFile, undefined);

    assert.equal((await save(d, "licence", { medicalLicenseFile: key })).status, 200);
    const again = await call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.doctorId, step: "licence", data: { medicalLicenseFile: `/api/uploads/${key}` } } });
    assert.equal(again.status, 200);
    assert.equal((await stored(d)).medicalLicenseFile, key);
  });

  const US_LICENCE = { ...LICENCE, registrationCountry: "US", medicalRegistrationNumber: "A-1", medicalLicense: "A-1" };
  const NPI = "1234567893";

  test("NPI is needed to submit a US record, not a non-US one", async () => {
    const d = await newDoctor();
    const bad = await submit(d, { ...IDENTITY, ...US_LICENCE });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.missing, ["npiNumber"]);
    const ok = await submit(d, { ...IDENTITY, ...US_LICENCE, npiNumber: NPI });
    assert.equal(ok.status, 201);
    assert.equal((await stored(d)).npiNumber, NPI);
    const other = await newDoctor();
    assert.equal((await submit(other, { ...IDENTITY, ...LICENCE })).status, 201);
  });

  test("the new licence and professional fields save, validate and never block", async () => {
    const d = await newDoctor();
    const res = await save(d, "licence", {
      ...US_LICENCE, npiNumber: NPI, licensedStates: ["TX", "CA"], internationalLicenses: ["IN"],
      idProof: "doctors/jane/id.jpg", malpracticeInsuranceFile: "doctors/jane/mal.pdf",
    });
    assert.equal(res.status, 200);
    const doc = await stored(d);
    assert.deepEqual(doc.licensedStates, ["TX", "CA"]);
    assert.deepEqual(doc.internationalLicenses, ["IN"]);
    assert.equal(doc.idProof, "doctors/jane/id.jpg");
    assert.equal(doc.malpracticeInsuranceFile, "doctors/jane/mal.pdf");
    assert.equal((await save(d, "professional", { specialization: "Cardiology", subSpecialization: "Interventional" })).status, 200);
    assert.equal((await stored(d)).subSpecialization, "Interventional");
    for (const data of [{ npiNumber: "123456789" }, { npiNumber: "12345678901" }, { npiNumber: "12345abcde" }, { licensedStates: ["ZZ"] }, { internationalLicenses: ["XX"] }]) {
      assert.equal((await save(d, "licence", data)).status, 400, JSON.stringify(data));
    }
    // Ten digits are enough: the check digit is not verified.
    assert.equal((await save(d, "licence", { npiNumber: "1234567890" })).status, 200);
    assert.equal((await save(d, "professional", { subSpecialization: "<b>x" })).status, 400);
    // The optional fields left empty do not stop a submit.
    const e = await newDoctor();
    assert.equal((await submit(e, { ...IDENTITY, ...LICENCE })).status, 201);
  });

  test("Government ID takes PDF, JPG or PNG; malpractice insurance takes PDF only", async () => {
    const d = await newDoctor();
    for (const key of ["doctors/jane/id.pdf", "doctors/jane/id.jpeg", "doctors/jane/id.png"]) {
      assert.equal((await save(d, "licence", { idProof: key })).status, 200, key);
    }
    assert.equal((await save(d, "licence", { idProof: "doctors/jane/id.gif" })).status, 400);
    assert.equal((await save(d, "licence", { malpracticeInsuranceFile: "doctors/jane/m.png" })).status, 400);
    assert.equal((await save(d, "licence", { malpracticeInsuranceFile: "doctors/jane/m.pdf" })).status, 200);
  });

  test("bare and labelled timezones both save and stay as stored", async () => {
    const d = await newDoctor();
    assert.equal((await save(d, "availability", { timezone: "Asia/Kolkata" })).status, 200);
    assert.equal((await stored(d)).timezone, "Asia/Kolkata");
    assert.equal((await save(d, "availability", { timezone: "Asia/Kolkata (IST)" })).status, 200);
    assert.equal((await save(d, "availability", { timezone: "Mars/Base" })).status, 400);
  });

  test("an approved doctor's NPI change is staged with its label", async () => {
    const d = await newDoctor();
    await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", formCompleted: true, onboardingVersion: 2, registrationCountry: "US" });
    const res = await post(d, { npiNumber: NPI });
    assert.equal(res.status, 201);
    const doc = await stored(d);
    assert.equal(doc.npiNumber, "");
    const change = doc.pendingProfileChanges.find((c) => c.field === "npiNumber");
    assert.ok(change);
    assert.equal(change.label, "NPI Number (US)");
  });

  test("last name and city are required to submit; photo, gender, ZIP and languages are not", async () => {
    const d = await newDoctor();
    // Registering fills the last name from the signup name; clear it so that it is really missing.
    await Enrollment.updateOne({ doctorId: d.doctorId }, { surname: "" });
    const { surname, city, profilePhoto, gender, zip, languagesKnown, ...rest } = IDENTITY;
    const bad = await submit(d, { ...rest, ...LICENCE });
    assert.equal(bad.status, 400);
    assert.deepEqual([...bad.body.missing].sort(), ["city", "surname"]);
    const ok = await submit(d, { ...rest, surname, city, ...LICENCE }); assert.equal(ok.status, 201, JSON.stringify(ok.body));
  });

  test("ZIP is optional at the final submit for a v2 doctor, and still required for an old-form record", async () => {
    // v2: only the required fields, no ZIP, photo, gender or languages.
    const d = await newDoctor();
    const { profilePhoto, gender, zip, languagesKnown, ...required } = IDENTITY;
    const res = await submit(d, { ...required, ...LICENCE });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const row = await stored(d);
    assert.equal(row.formCompleted, true);
    assert.ok(!row.zip, "no ZIP was stored");

    // An old-form record (no onboardingVersion 2) keeps the old rule.
    const o = await newDoctor();
    await save(o, "identity", IDENTITY);
    await save(o, "licence", LICENCE);
    await Enrollment.updateOne({ doctorId: o.doctorId }, { approvalStatus: "rejected", onboardingVersion: 1 });
    const noZip = await post(o, { zip: "" });
    assert.equal(noZip.status, 400);
    assert.equal(noZip.body.message, "ZIP / Postal Code is required.");
    assert.equal((await post(o, { zip: "600001" })).status, 201);
  });

  test("access-url refuses keys outside the doctor upload folders", async () => {
    const d = await newDoctor();
    for (const key of ["patients/a/report.pdf", "invoices/x.pdf", "manual-invoices/x.pdf", "employee-tasks/a.pdf", "doctors/../patients/a.pdf"]) {
      await Enrollment.updateOne({ doctorId: d.doctorId }, { degreeFile: key });
      const res = await call("GET", `/api/doctor/enrollment/${d.doctorId}/documents/degreeFile/access-url`, { token: d.token });
      assert.equal(res.status, 403, key);
      assert.ok(!JSON.stringify(res.body).includes(key));
    }
    assert.ok(isSignableDoctorDocumentKey("doctors/Jane-Roe/a.pdf"));
    assert.ok(isSignableDoctorDocumentKey("uploads/a.pdf"));
  });

  test("consultation fee keeps refusing negatives and applies the cap", async () => {
    const d = await newDoctor();
    const set = (consultantFees) => call("PATCH", `/api/doctor/enrollment/${d.doctorId}/consultation-fee`, { token: d.token, body: { consultantFees } });
    assert.equal((await set(-1)).status, 400);
    assert.equal((await set(10001)).status, 400);
    assert.equal((await set(100)).status, 200);
  });

  test("signup refuses malformed emails and names, and accepts accented names", async () => {
    const otp = (email, name) => call("POST", "/api/doctor/send-register-otp", { body: { email, name } });
    for (const email of ["a b@c.de", "a@@b..cd", "a@b.c", "abc", `${"x".repeat(250)}@b.com`]) {
      assert.equal((await otp(email, "Jane Roe")).status, 400, email);
    }
    for (const name of ["....", "@#$", "12345", "<script>", "J"]) {
      assert.equal((await otp("name.check@example.com", name)).status, 400, name);
      const res = await call("POST", "/api/doctor/register", { body: { name, email: "name.check@example.com", password: PASSWORD, confirmPassword: PASSWORD, otp: "000000" } });
      assert.equal(res.status, 400, name);
    }
    assert.equal((await otp("jose.obrien@example.com", "José O'Brien")).status, 200);
  });

  test("clinic listing checks phone, contact person and angle brackets", async () => {
    const d = await newDoctor();
    // The structured form (clinic listing redesign): the same checks, field names of the new form.
    const res = await call("POST", "/api/doctor/clinic-listing", { token: d.token, body: {
      clinicName: "<script>", clinicType: "General clinic", contactPerson: "@@@###", email: "a@clinic.example", phoneCode: "+91", phone: "hello!!",
      countryIso: "IN", state: "TN", city: "Chennai", zip: "600001", street: "1 <b> Road", serviceList: ["GP"],
    } });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errors).sort(), ["clinicName", "contactPerson", "phone", "street"]);
    assert.equal(await ClinicListing.countDocuments(), 0);
  });

  test("clinic listing: validation, submit, and only the own latest one is returned", async () => {
    const d = await newDoctor();
    const clinic = {
      clinicName: "City Clinic", clinicType: "General clinic", contactPerson: "Sam", email: "front@clinic.example", phoneCode: "+91", phone: "9840012345",
      countryIso: "IN", state: "TN", city: "Chennai", zip: "600001", street: "1 Main Road", serviceList: ["GP", "ENT"],
    };
    const post = (body) => call("POST", "/api/doctor/clinic-listing", { token: d.token, body });

    const empty = await post({ email: "empty@clinic.example" });
    assert.equal(empty.status, 400);
    assert.ok(empty.body.errors.clinicName && empty.body.errors.serviceList);
    assert.equal((await post({ ...clinic, email: "nope" })).status, 400);
    assert.equal((await post({ ...clinic, email: "a@clinic.example", website: "javascript:alert(1)" })).status, 400);

    const ok = await post({ ...clinic, website: "https://clinic.example", status: "closed", submittedByDoctorId: "x" });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.listing.status, "new");
    assert.equal(ok.body.listing.submittedByDoctorId, d.doctorId);
    assert.equal(await ClinicListing.countDocuments(), 1);

    const mine = await call("GET", "/api/doctor/clinic-listing", { token: d.token });
    assert.equal(mine.body.listing.clinicName, "City Clinic");
    const other = await newDoctor();
    assert.equal((await call("GET", "/api/doctor/clinic-listing", { token: other.token })).body.listing, null);
    assert.equal((await call("GET", "/api/doctor/clinic-listing")).status, 401);
  });
});

test("clinic listing field limits and types", () => {
  const long = validateClinicListing({ clinicName: "x".repeat(101), serviceList: ["y".repeat(61)], street: "z".repeat(201), countryIso: "IN", city: { $ne: "" } });
  assert.ok(long.errors.clinicName);
  assert.ok(long.errors.street);
  assert.ok(long.errors.city);
  assert.ok(long.errors.serviceList);
});

test("support tickets accept the onboarding category", () => {
  const ticket = new Ticket({ title: "t", description: "d", category: "onboarding", createdBy: new mongoose.Types.ObjectId() });
  assert.equal(ticket.validateSync(), undefined);
});
