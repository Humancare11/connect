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
mailer.sendOTPEmail = async () => {};

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const ClinicListing = require("../models/ClinicListing");
const AdminNotification = require("../models/AdminNotification");
const Session = require("../models/Session");
const User = require("../models/User");
const { signAccessToken } = require("../middleware/verifyToken");
const { uploadToken, DOCUMENT_FIELDS } = require("../utils/doctorDocuments");
const { computeStepStatus } = require("../utils/enrollmentSteps");

const FULL_NUMBER = "123456784821";
let mongod, server, base, seq = 0;

async function call(method, path, { body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* empty */ }
  return { status: res.status, body: json, text };
}

const statuses = (record) => computeStepStatus(record).steps.map((s) => s.status);

describe("computeStepStatus", () => {
  test("v2 pending: only the steps flagged in stepsDone are completed", () => {
    const record = { onboardingVersion: 2, stepsDone: { identity: true, licence: true, professional: false, availability: false, payout: false } };
    assert.deepEqual(statuses(record), ["completed", "completed", "not_filled", "not_filled", "not_filled"]);
  });

  test("v2: an optional step with data but no flag is filled; mandatory flags are never invented", () => {
    const record = {
      onboardingVersion: 2,
      stepsDone: { identity: true, licence: false },
      medicalCouncilName: "Council", // licence started, not complete
      aboutDoctor: "Bio",
      bankName: "Bank",
    };
    assert.deepEqual(statuses(record), ["completed", "filled", "filled", "not_filled", "filled"]);
  });

  test("v2: mandatory steps are mandatory, the rest optional", () => {
    const steps = computeStepStatus({ onboardingVersion: 2 }).steps;
    assert.deepEqual(steps.map((s) => s.mandatory), [true, true, false, false, false]);
    assert.deepEqual(steps.map((s) => s.number), [1, 2, 3, 4, 5]);
  });

  test("old (v1) record without stepsDone is judged from its data", () => {
    const record = {
      firstName: "Asha", phoneNumber: "1", gender: "Female", dob: "1980-01-01", country: "IN",
      medicalRegistrationNumber: "R1", medicalLicenseFile: "doctors/x/lic.pdf",
      specialization: "Cardiology",
      availability: { Mon: { enabled: false, blocks: [] } }, // an all-off week is not data
      timezone: "",
      accountNumber: "123456",
    };
    assert.deepEqual(statuses(record), ["completed", "completed", "filled", "not_filled", "filled"]);
  });

  test("v1 approved doctor with partial legacy identity is filled, not completed", () => {
    assert.deepEqual(statuses({ approvalStatus: "approved", firstName: "A", country: "IN" }), ["filled", "not_filled", "not_filled", "not_filled", "not_filled"]);
  });

  test("an approved v2 doctor with stale stepsDone still shows filled data", () => {
    const record = { onboardingVersion: 2, approvalStatus: "approved", stepsDone: {}, consultantFees: 50 };
    assert.equal(statuses(record)[3], "filled");
  });

  test("empty record: nothing filled", () => {
    assert.deepEqual(statuses({}), Array(5).fill("not_filled"));
  });
});

describe("admin doctor profile: API (real routes, in-memory MongoDB)", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Doctor.init();
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/admin", require("../routes/admin"));
    app.use("/api/doctor", require("../routes/doctorAuth"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await Doctor.init();
  });

  const tokenFor = async (role) => {
    const user = await User.create({ name: role, email: `${role}-${++seq}@test.co`, password: "x", role });
    const session = await Session.create({ userId: String(user._id), role, expiresAt: new Date(Date.now() + 3600e3) });
    return signAccessToken(user, session._id);
  };

  async function makeDoctor(extra = {}, accountExtra = {}) {
    const doctor = await Doctor.create({ name: "Asha Rao", email: `asha${++seq}@example.com`, password: "Passw0rd!x", ...accountExtra });
    const enrollment = await Enrollment.create({
      doctorId: doctor._id, firstName: "Asha", surname: "Rao", email: doctor.email,
      accountNumber: FULL_NUMBER, bankName: "HDFC", approvalStatus: "approved", formCompleted: true,
      ...extra,
    });
    return { doctor, enrollment };
  }

  test("GET never contains the full account number, only the last four", async () => {
    const { enrollment } = await makeDoctor({
      pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
      pendingProfileChanges: [{ field: "accountNumber", label: "Account Number", previousValue: FULL_NUMBER, newValue: "999900001111" }],
      profileUpdateSnapshot: { accountNumber: FULL_NUMBER },
    });
    const admin = await tokenFor("admin");
    const res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: admin });
    assert.equal(res.status, 200);
    assert.equal(res.body.accountNumber, undefined);
    assert.equal(res.body.hasAccountNumber, true);
    assert.equal(res.body.accountNumberLast4, "4821");
    assert.ok(!res.text.includes(FULL_NUMBER), "previous number leaked");
    assert.ok(!res.text.includes("999900001111"), "new number leaked");
    assert.ok(!res.text.includes("123456784821"));
  });

  test("email and UPI payout details are masked by type, never in full; the method is shown", async () => {
    const admin = await tokenFor("admin");
    const cases = [
      ["paypal", "jane.doe@example.com", "j•••@example.com"],
      ["upi", "janedoe@okaxis", "•••@okaxis"],
      ["bank", FULL_NUMBER, "•••• •••• 4821"],
    ];
    for (const [payoutMethod, accountNumber, masked] of cases) {
      const { enrollment } = await makeDoctor({
        payoutMethod, accountNumber,
        pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
        pendingProfileChanges: [{ field: "accountNumber", label: "Account Number", previousValue: accountNumber, newValue: accountNumber }],
      });
      const res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: admin });
      assert.equal(res.status, 200);
      assert.equal(res.body.payoutMethod, payoutMethod);
      assert.equal(res.body.accountNumberMasked, masked);
      assert.ok(!res.text.includes(accountNumber), `${payoutMethod} details leaked`);
      assert.equal(res.body.pendingProfileChanges[0].previousValue, masked.replace("•••• •••• ", "•••• "));
    }
  });

  test("admin Save: the payment method must be one of the five; a blank clears it", async () => {
    const { enrollment } = await makeDoctor();
    const admin = await tokenFor("admin");
    const refused = await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { payoutMethod: "cash" } });
    assert.equal(refused.status, 400);
    assert.equal(refused.body.msg, "Choose a valid payment method.");
    assert.equal((await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { payoutMethod: "upi" } })).status, 200);
    assert.equal((await Enrollment.findById(enrollment._id).lean()).payoutMethod, "upi");
    assert.equal((await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { payoutMethod: "" } })).status, 200);
    assert.equal((await Enrollment.findById(enrollment._id).lean()).payoutMethod, "");
  });

  test("a doctor without an account number reports none", async () => {
    const { enrollment } = await makeDoctor({ accountNumber: undefined });
    const res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: await tokenFor("admin") });
    assert.equal(res.body.hasAccountNumber, false);
    assert.equal(res.body.accountNumberLast4, "");
  });

  test("GET includes stepStatus for the five steps", async () => {
    const { enrollment } = await makeDoctor({ onboardingVersion: 2, stepsDone: { identity: true, licence: true }, approvalStatus: "pending", formCompleted: false });
    const res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: await tokenFor("admin") });
    assert.equal(res.body.stepStatus.version, 2);
    assert.deepEqual(res.body.stepStatus.steps.map((s) => s.status), ["completed", "completed", "not_filled", "not_filled", "filled"]);
  });

  test("reveal: superadmin only, no store, full number", async () => {
    const { enrollment } = await makeDoctor();
    const url = `/api/admin/doctors/${enrollment._id}/payout-account`;
    assert.equal((await call("GET", url)).status, 401);
    assert.equal((await call("GET", url, { token: await tokenFor("admin") })).status, 403);
    assert.equal((await call("GET", url, { token: await tokenFor("paymentadmin") })).status, 403);
    const ok = await call("GET", url, { token: await tokenFor("superadmin") });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.accountNumber, FULL_NUMBER);
    assert.equal((await call("GET", `/api/admin/doctors/${new mongoose.Types.ObjectId()}/payout-account`, { token: await tokenFor("superadmin") })).status, 404);
    assert.equal((await call("GET", "/api/admin/doctors/not-an-id/payout-account", { token: await tokenFor("superadmin") })).status, 404);
  });

  test("admin Save: a blank account number keeps the stored one; a new one replaces it; response is masked", async () => {
    const { enrollment } = await makeDoctor();
    const admin = await tokenFor("admin");
    const blank = await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { bankName: "ICICI", accountNumber: "" } });
    assert.equal(blank.status, 200);
    assert.equal(blank.body.enrollment.accountNumber, undefined);
    assert.equal(blank.body.enrollment.accountNumberLast4, "4821");
    let stored = await Enrollment.findById(enrollment._id).lean();
    assert.equal(stored.accountNumber, FULL_NUMBER);
    assert.equal(stored.bankName, "ICICI");
    await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { accountNumber: "   " } });
    assert.equal((await Enrollment.findById(enrollment._id).lean()).accountNumber, FULL_NUMBER);
    const changed = await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { accountNumber: "5555666677" } });
    assert.equal((await Enrollment.findById(enrollment._id).lean()).accountNumber, "5555666677");
    assert.ok(!changed.text.includes("5555666677"));
  });

  test("admin Save without availability leaves the stored schedule untouched (and unset stays unset)", async () => {
    const { enrollment } = await makeDoctor({ onboardingVersion: 2 });
    const admin = await tokenFor("admin");
    await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { city: "Pune", timezone: "Asia/Kolkata (IST)" } });
    let stored = await Enrollment.findById(enrollment._id).lean();
    assert.equal(stored.availability, undefined);
    assert.equal(stored.city, "Pune");
    const week = { Mon: { enabled: true, blocks: [{ start: "09:00", end: "12:00" }] } };
    await Enrollment.updateOne({ _id: enrollment._id }, { availability: week });
    await call("PUT", `/api/admin/doctors/${enrollment._id}`, { token: admin, body: { city: "Delhi" } });
    stored = await Enrollment.findById(enrollment._id).lean();
    assert.deepEqual(stored.availability, week);
  });

  test("approve and reject responses are masked too", async () => {
    const { enrollment } = await makeDoctor({ approvalStatus: "pending", formCompleted: true, completedSteps: 5 });
    const admin = await tokenFor("admin");
    const rejected = await call("PUT", `/api/admin/doctors/${enrollment._id}/reject`, { token: admin, body: {} });
    assert.equal(rejected.status, 200);
    assert.ok(!rejected.text.includes(FULL_NUMBER));
    assert.equal(rejected.body.enrollment.accountNumberLast4, "4821");
    assert.ok(rejected.body.enrollment.stepStatus);
    assert.ok(rejected.body.enrollment.clinicListing);
  });

  test("clinic listing summary: none, then the doctor's own latest", async () => {
    const { doctor, enrollment } = await makeDoctor();
    const admin = await tokenFor("admin");
    let res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: admin });
    assert.deepEqual(res.body.clinicListing, { count: 0, latest: null });
    const base = { clinicName: "C", contactPerson: "P", email: "c@x.co", phone: "1", country: "IN", city: "Pune", address: "A", services: "S" };
    await ClinicListing.create({ ...base, submittedByDoctorId: doctor._id, status: "new" });
    await ClinicListing.create({ ...base, submittedByDoctorId: doctor._id, status: "contacted" });
    const other = await Doctor.create({ name: "Other", email: `o${++seq}@example.com`, password: "Passw0rd!x" });
    await ClinicListing.create({ ...base, submittedByDoctorId: other._id });
    res = await call("GET", `/api/admin/doctors/${enrollment._id}`, { token: admin });
    assert.equal(res.body.clinicListing.count, 2);
    assert.equal(res.body.clinicListing.latest.status, "contacted");
  });

  test("dates: stored submittedAt wins; the notification fills in older records; otherwise null; nothing is written", async () => {
    const stored = new Date("2026-11-01T10:00:00Z");
    const stored2 = new Date("2026-11-05T10:00:00Z");
    const { enrollment: a } = await makeDoctor({ submittedAt: stored, lastSubmittedAt: stored2 });
    const admin = await tokenFor("admin");
    let res = await call("GET", `/api/admin/doctors/${a._id}`, { token: admin });
    assert.equal(res.body.submittedAt, stored.toISOString());
    assert.equal(res.body.lastSubmittedAt, stored2.toISOString());
    assert.equal(res.body.submissionDatesSource, "record");

    const { enrollment: b } = await makeDoctor();
    res = await call("GET", `/api/admin/doctors/${b._id}`, { token: admin });
    assert.equal(res.body.submittedAt, null);
    assert.equal(res.body.lastSubmittedAt, null);

    const first = new Date("2026-12-01T08:00:00Z");
    const again = new Date("2026-12-03T09:30:00Z");
    await AdminNotification.create({ type: "doctor_enrollment_submitted", title: "Doctor enrollment submitted", refType: "enrollment", refId: String(b._id), dedupeKey: `doctor_enrollment_submitted:${b._id}`, createdAt: first });
    res = await call("GET", `/api/admin/doctors/${b._id}`, { token: admin });
    assert.equal(res.body.submittedAt, first.toISOString());
    assert.equal(res.body.lastSubmittedAt, first.toISOString());
    assert.equal(res.body.submissionDatesSource, "notification");
    await AdminNotification.create({ type: "doctor_enrollment_submitted", title: "Doctor enrollment resubmitted", refType: "enrollment", refId: String(b._id), dedupeKey: `doctor_enrollment_submitted:${b._id}:resubmitted:1`, createdAt: again });
    res = await call("GET", `/api/admin/doctors/${b._id}`, { token: admin });
    assert.equal(res.body.lastSubmittedAt, again.toISOString());
    const raw = await Enrollment.findById(b._id).lean();
    assert.equal(raw.submittedAt, undefined, "a read must not write the date");
  });

  describe("submission dates are written by POST /api/doctor/enrollment", () => {
    const IDENTITY = {
      profilePhoto: "doctors/jane/photo.png", firstName: "Jane", surname: "Roe", countryCode: "+91",
      phoneNumber: "9876543210", gender: "Female", dob: "1985-04-02", country: "IN", state: "TN", city: "Chennai",
      zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
    };
    const LICENCE = {
      registrationCountry: "IN", medicalCouncilName: "TN Medical Council", medicalRegistrationNumber: "TN-123",
      medicalLicense: "TN-123", medicalLicenseFile: "doctors/jane/reg.pdf",
    };
    const uploaded = (doctorId, data) => Object.fromEntries(Object.entries(data).map(([f, v]) =>
      [f, DOCUMENT_FIELDS.includes(f) && v ? { key: v, uploadToken: uploadToken(doctorId, v) } : v]));

    async function newDoctor() {
      const doctor = await Doctor.create({ name: "Jane Roe", email: `jane${++seq}@example.com`, password: "Passw0rd!x" });
      const session = await Session.create({ userId: String(doctor._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
      return { doctorId: String(doctor._id), token: signAccessToken({ _id: doctor._id, id: doctor._id, email: doctor.email, role: "doctor" }, session._id) };
    }
    const submit = (d, extra = {}) => call("POST", "/api/doctor/enrollment", {
      token: d.token,
      body: { doctorId: d.doctorId, onboardingVersion: 2, ...uploaded(d.doctorId, { ...IDENTITY, ...LICENCE, ...extra }) },
    });
    const stored = (d) => Enrollment.findOne({ doctorId: d.doctorId }).lean();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    test("first submit sets both; a resubmit moves only lastSubmittedAt", async () => {
      const d = await newDoctor();
      const res = await submit(d);
      assert.equal(res.status, 201, res.text);
      const first = await stored(d);
      assert.ok(first.submittedAt instanceof Date);
      assert.equal(first.submittedAt.getTime(), first.lastSubmittedAt.getTime());
      await wait(15);
      assert.equal((await submit(d, { city: "Chennai" })).status, 201);
      const second = await stored(d);
      assert.equal(second.submittedAt.getTime(), first.submittedAt.getTime());
      assert.ok(second.lastSubmittedAt.getTime() > first.submittedAt.getTime());
    });

    test("a rejected doctor resubmitting moves lastSubmittedAt, not submittedAt", async () => {
      const d = await newDoctor();
      await submit(d);
      const first = await stored(d);
      await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "rejected", applicationStatus: "Rejected" });
      await wait(15);
      assert.equal((await submit(d)).status, 201);
      const after = await stored(d);
      assert.equal(after.submittedAt.getTime(), first.submittedAt.getTime());
      assert.ok(after.lastSubmittedAt.getTime() > first.lastSubmittedAt.getTime());
    });

    test("an approved doctor's profile update changes neither date", async () => {
      const d = await newDoctor();
      await submit(d);
      await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", applicationStatus: "Approved", verified: true });
      const before = await stored(d);
      await wait(15);
      const res = await submit(d, { city: "Madurai", aboutDoctor: "New bio" });
      assert.equal(res.status, 201, res.text);
      const after = await stored(d);
      assert.equal(after.pendingRequestType, "profile_update");
      assert.equal(after.submittedAt.getTime(), before.submittedAt.getTime());
      assert.equal(after.lastSubmittedAt.getTime(), before.lastSubmittedAt.getTime());
    });

    test("an approved doctor without dates stays without dates after an update", async () => {
      const d = await newDoctor();
      await submit(d);
      await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", applicationStatus: "Approved", verified: true, $unset: { submittedAt: 1, lastSubmittedAt: 1 } });
      await submit(d, { city: "Salem" });
      const after = await stored(d);
      assert.equal(after.submittedAt, undefined);
      assert.equal(after.lastSubmittedAt, undefined);
    });

    test("the client cannot set the dates", async () => {
      const d = await newDoctor();
      const res = await submit(d, { submittedAt: "2000-01-01T00:00:00Z", lastSubmittedAt: "2000-01-01T00:00:00Z" });
      assert.equal(res.status, 201, res.text);
      assert.ok((await stored(d)).submittedAt.getFullYear() >= 2026);
    });
  });
});
