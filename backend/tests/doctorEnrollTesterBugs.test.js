const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB only: never MONGO_URI, UAT or production. No mail, no S3.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
const mailer = require("../utils/sendEmail");
for (const name of Object.keys(mailer)) if (typeof mailer[name] === "function") mailer[name] = async () => {};

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const Session = require("../models/Session");
const { signAccessToken } = require("../middleware/verifyToken");
const { uploadToken, DOCUMENT_FIELDS } = require("../utils/doctorDocuments");
const rules = require("../utils/doctorFieldRules");

const errorsFor = (data, stored = {}) => rules.validateEnrollmentFields(data, { stored }).errors;

describe("tester bug rules (shared field rules)", () => {
  test("qualification: letters, spaces and . , ( ) - / & only; 100 max", () => {
    for (const ok of ["MBBS, MD", "M.D. (Cardiology)", "MBBS/MS & FRCS-Ed", "एमबीबीएस", "a".repeat(100)]) {
      assert.equal(errorsFor({ qualification: ok }).qualification, undefined, ok);
    }
    for (const bad of ["MD 2020", "MBBS; MD", "MD #1", "<b>", "MD_", "a".repeat(101)]) {
      assert.equal(errorsFor({ qualification: bad }).qualification, rules.MESSAGES.qualification, bad);
    }
    // A value saved before the rule existed can be sent back unchanged.
    assert.equal(errorsFor({ qualification: "MD 2020" }, { qualification: "MD 2020" }).qualification, undefined);
  });

  test("a fee needs a currency in the same save", () => {
    assert.equal(errorsFor({ consultantFees: 500 }).feeCurrency, "Please select a currency");
    assert.equal(errorsFor({ consultantFees: 500, feeCurrency: "" }).feeCurrency, "Please select a currency");
    // The schema default (USD) on the record never counts as chosen.
    assert.equal(errorsFor({ consultantFees: 500 }, { feeCurrency: "USD" }).feeCurrency, "Please select a currency");
    assert.equal(errorsFor({ consultantFees: 500, feeCurrency: "INR" }).feeCurrency, undefined);
    assert.equal(errorsFor({ consultantFees: null }).feeCurrency, undefined);
    assert.equal(errorsFor({ feeCurrency: "INR" }).feeCurrency, undefined);
  });

  test("payout: nothing, or all four", () => {
    assert.deepEqual(rules.payoutMissing({}), []);
    assert.deepEqual(rules.payoutMissing({ country: "IN", payoutCountry: "IN" }), [], "the pre-filled country alone is not a start");
    assert.deepEqual(rules.payoutMissing({ country: "IN", payoutCountry: "GB" }), ["accountHolderName", "payoutMethod", "accountNumber"]);
    assert.deepEqual(rules.payoutMissing({ country: "IN", payoutMethod: "upi" }), ["payoutCountry", "accountHolderName", "accountNumber"]);
    // A record saved before the method was asked: its free-text bank / method counts as the method.
    assert.deepEqual(rules.payoutMissing({ country: "IN", bankName: "HDFC" }), ["payoutCountry", "accountHolderName", "accountNumber"]);
    assert.deepEqual(rules.payoutMissing({ payoutCountry: "IN", accountHolderName: "A", bankName: "B", accountNumber: "123456" }), []);
    assert.deepEqual(rules.payoutMissing({ country: "IN", accountHolderName: "  " }), []);
  });
});

describe("tester bug routes (real routes, in-memory MongoDB)", () => {
  let mongod, server, base, seq = 0;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Doctor.init();
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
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

  const IDENTITY = {
    profilePhoto: "doctors/jane/photo.png", firstName: "Jane", surname: "Roe", countryCode: "+91", phoneNumber: "9876543210",
    gender: "Female", dob: "1985-04-02", country: "IN", state: "TN", city: "Chennai", zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
  };
  const LICENCE = {
    registrationCountry: "IN", medicalCouncilName: "TN Medical Council", medicalRegistrationNumber: "TN-123", medicalLicense: "TN-123",
    medicalLicenseFile: "doctors/jane/reg.pdf",
  };
  const uploaded = (doctorId, data) => Object.fromEntries(Object.entries(data).map(([f, v]) =>
    [f, DOCUMENT_FIELDS.includes(f) && v ? { key: v, uploadToken: uploadToken(doctorId, v) } : v]));

  async function newDoctor() {
    const doctor = await Doctor.create({ name: "Jane Roe", email: `jane${++seq}@example.com`, password: "Passw0rd!x" });
    const session = await Session.create({ userId: String(doctor._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
    return { doctorId: String(doctor._id), token: signAccessToken({ _id: doctor._id, id: doctor._id, email: doctor.email, role: "doctor" }, session._id) };
  }
  const call = async (d, method, path, body) => {
    const res = await fetch(base + path, { method, headers: { "content-type": "application/json", authorization: `Bearer ${d.token}` }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const step = (d, name, data, extra = {}) => call(d, "PATCH", "/api/doctor/enrollment/step", { doctorId: d.doctorId, step: name, data: uploaded(d.doctorId, data), ...extra });
  const submit = (d, data) => call(d, "POST", "/api/doctor/enrollment", { doctorId: d.doctorId, onboardingVersion: 2, ...uploaded(d.doctorId, { ...IDENTITY, ...LICENCE, ...data }) });
  const stored = (d) => Enrollment.findOne({ doctorId: d.doctorId }).lean();

  test("names: the server rule is unchanged (digits and punctuation refused)", async () => {
    const d = await newDoctor();
    assert.equal((await step(d, "identity", { firstName: "J0hn" })).status, 400);
    assert.equal((await step(d, "identity", { surname: "O'Neil" })).status, 400);
    assert.equal((await step(d, "identity", { firstName: "प्रिया" })).status, 200);
    // Account holder keeps its own (wider) server rule.
    assert.equal((await step(d, "payout", { accountHolderName: "Mary-Jane O'Neil" })).status, 200);
  });

  test("qualification with digits is refused on save and submit", async () => {
    const d = await newDoctor();
    const res = await step(d, "professional", { qualification: "MBBS 1999" });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.qualification, rules.MESSAGES.qualification);
    assert.equal((await step(d, "professional", { qualification: "MBBS, MD" })).status, 200);
    assert.equal((await submit(d, { qualification: "MD #1" })).status, 400);
  });

  test("currency: a fee without one is refused on step save and submit; stored only together", async () => {
    const d = await newDoctor();
    const refused = await step(d, "availability", { consultantFees: 500, feeInputMode: "patient" });
    assert.equal(refused.status, 400);
    assert.equal(refused.body.errors.feeCurrency, "Please select a currency");
    assert.equal((await stored(d))?.consultantFees, undefined);
    assert.equal((await submit(d, { consultantFees: 500 })).status, 400);
    assert.equal((await step(d, "availability", { consultantFees: 500, feeCurrency: "INR" })).status, 200);
    const saved = await stored(d);
    assert.equal(saved.consultantFees, 500);
    assert.equal(saved.feeCurrency, "INR");
  });

  test("currency: an approved doctor changing only the fee is judged with the currency sent", async () => {
    const d = await newDoctor();
    assert.equal((await submit(d, { consultantFees: 500, feeCurrency: "INR" })).status, 201);
    await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", applicationStatus: "Approved" });
    const res = await submit(d, { consultantFees: 700, feeCurrency: "INR" });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal((await stored(d)).pendingRequestType, "profile_update");
  });

  test("payout: autosave field by field is fine; Save/Continue (final) and submit need all four", async () => {
    const d = await newDoctor();
    assert.equal((await step(d, "payout", { accountHolderName: "Jane Roe" })).status, 200, "autosave of one field");
    const refused = await step(d, "payout", { accountHolderName: "Jane Roe" }, { final: true });
    assert.equal(refused.status, 400);
    assert.deepEqual(Object.keys(refused.body.errors).sort(), ["accountNumber", "payoutCountry", "payoutMethod"]);
    assert.equal(refused.body.errors.payoutMethod, "Please choose a payment method");
    // The stored values count: only the missing ones are reported.
    await step(d, "payout", { payoutMethod: "bank" });
    const second = await step(d, "payout", { payoutCountry: "IN" }, { final: true });
    assert.deepEqual(Object.keys(second.body.errors), ["accountNumber"]);
    assert.equal((await submit(d, {})).status, 400, "submit with a started payout");
    assert.equal((await step(d, "payout", { payoutCountry: "IN", accountNumber: "1234567890" }, { final: true })).status, 200);
    assert.equal((await submit(d, {})).status, 201);
  });

  test("submit checks payout completeness itself: no final flag is involved", async () => {
    // Incomplete payout sent in the submit body.
    const d = await newDoctor();
    const res = await call(d, "POST", "/api/doctor/enrollment", {
      doctorId: d.doctorId, onboardingVersion: 2,
      ...uploaded(d.doctorId, { ...IDENTITY, ...LICENCE, payoutCountry: "IN", accountHolderName: "Jane Roe", bankName: "", accountNumber: "" }),
    });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errors).sort(), ["accountNumber", "payoutMethod"]);
    const notSubmitted = await stored(d);
    assert.ok(!notSubmitted?.formCompleted, "nothing was submitted");
    assert.equal(notSubmitted?.submittedAt, undefined);

    // Incomplete payout already stored by autosave (saves without final), submit body without payout fields.
    // The free-text bank name of an older record stands in for the method.
    const e = await newDoctor();
    assert.equal((await step(e, "payout", { bankName: "HDFC" })).status, 200);
    assert.equal((await step(e, "payout", { accountHolderName: "Jane Roe" })).status, 200);
    const second = await submit(e, {});
    assert.equal(second.status, 400);
    assert.deepEqual(Object.keys(second.body.errors).sort(), ["accountNumber", "payoutCountry"]);
    // A final flag sent to the submit route changes nothing.
    const flagged = await call(e, "POST", "/api/doctor/enrollment", { doctorId: e.doctorId, onboardingVersion: 2, final: false, ...uploaded(e.doctorId, { ...IDENTITY, ...LICENCE }) });
    assert.equal(flagged.status, 400);
    // Completed: accepted.
    assert.equal((await submit(e, { payoutCountry: "IN", accountNumber: "1234567890" })).status, 201);
  });

  test("payout: untouched, or only the pre-filled own country, passes; another country alone does not", async () => {
    const d = await newDoctor();
    assert.equal((await step(d, "payout", {}, { final: true })).status, 200);
    assert.equal((await step(d, "payout", { payoutCountry: "" }, { final: true })).status, 200);
    assert.equal((await submit(d, { payoutCountry: "IN" })).status, 201);
    const e = await newDoctor();
    const res = await step(e, "payout", { payoutCountry: "GB" }, { final: true });
    assert.equal(res.status, 400);
  });

  test("round 2: council, days, hours and account details are refused on step save; good values are stored", async () => {
    const d = await newDoctor();
    const council = await step(d, "licence", { medicalCouncilName: "Medical@#$%Council!!123" });
    assert.equal(council.status, 400);
    assert.equal(council.body.errors.medicalCouncilName, rules.MESSAGES.council);
    assert.equal((await step(d, "licence", { medicalCouncilName: "GMC (UK) - 2019" })).status, 200);

    assert.equal((await step(d, "availability", { availableDaysText: "blah blah 123 !!!" })).body.errors.availableDaysText, rules.MESSAGES.days);
    assert.equal((await step(d, "availability", { availableHoursText: "17:00-09:00" })).body.errors.availableHoursText, rules.MESSAGES.hours);
    assert.equal((await step(d, "availability", { availableDaysText: "Mon, Wed, Fri", availableHoursText: "09:00-13:30" })).status, 200);

    assert.equal((await step(d, "payout", { payoutMethod: "cash" })).body.errors.payoutMethod, rules.MESSAGES.payoutMethod);
    const paypal = await step(d, "payout", { payoutMethod: "paypal", accountNumber: "12345678" });
    assert.equal(paypal.status, 400);
    assert.equal(paypal.body.errors.accountNumber, rules.MESSAGES.accountPaypal);
    assert.equal((await step(d, "payout", { payoutMethod: "upi", accountNumber: "name@ok.axis" })).body.errors.accountNumber, rules.MESSAGES.accountUpi);
    assert.equal((await step(d, "payout", { payoutMethod: "bank", accountNumber: "GB82WEST12345698765431" })).body.errors.accountNumber, rules.MESSAGES.iban);
    assert.equal((await step(d, "payout", { payoutMethod: "paypal", accountNumber: "jane@example.com" })).status, 200);
    // The saved method judges account details sent alone.
    assert.equal((await step(d, "payout", { accountNumber: "12345678" })).body.errors.accountNumber, rules.MESSAGES.accountPaypal);

    const saved = await stored(d);
    assert.equal(saved.medicalCouncilName, "GMC (UK) - 2019");
    assert.equal(saved.availableDaysText, "Mon, Wed, Fri");
    assert.equal(saved.availableHoursText, "09:00-13:30");
    assert.equal(saved.payoutMethod, "paypal");
    assert.equal(saved.accountNumber, "jane@example.com");
  });

  test("round 2: old free-text values saved earlier never block a submit", async () => {
    const d = await newDoctor();
    assert.equal((await step(d, "identity", IDENTITY)).status, 200);
    // Values the old boxes accepted, written straight to the record.
    const old = { availableDaysText: "Mon–Fri mornings", availableHoursText: "9am-5pm", medicalCouncilName: "hjfh!!", bankName: "HDFC Bank", accountNumber: "1234567890" };
    await Enrollment.updateOne({ doctorId: d.doctorId }, old);
    // The wizard sends every step on submit, the old values among them.
    const res = await submit(d, { ...old, payoutCountry: "IN", accountHolderName: "Jane Roe" });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    // Editing one of them applies the new rule.
    const e = await newDoctor();
    assert.equal((await step(e, "identity", IDENTITY)).status, 200);
    await Enrollment.updateOne({ doctorId: e.doctorId }, old);
    assert.equal((await step(e, "availability", { availableDaysText: "Mon–Fri mornings" })).status, 200, "unchanged");
    assert.equal((await step(e, "availability", { availableDaysText: "Mon–Fri" })).status, 400, "edited");
    assert.equal((await stored(e)).availableDaysText, "Mon–Fri mornings");
  });

  test("round 2: an approved doctor changing only the method has the saved account details re-checked", async () => {
    const d = await newDoctor();
    const payout = { payoutCountry: "IN", accountHolderName: "Jane Roe", payoutMethod: "bank", accountNumber: "1234567890" };
    assert.equal((await submit(d, payout)).status, 201);
    await Enrollment.updateOne({ doctorId: d.doctorId }, { approvalStatus: "approved", applicationStatus: "Approved" });
    const refused = await submit(d, { ...payout, payoutMethod: "paypal" });
    assert.equal(refused.status, 400);
    assert.equal(refused.body.errors.accountNumber, rules.MESSAGES.accountPaypal);
    const accepted = await submit(d, { ...payout, payoutMethod: "paypal", accountNumber: "jane@example.com" });
    assert.equal(accepted.status, 201, JSON.stringify(accepted.body));
    const saved = await stored(d);
    assert.equal(saved.pendingRequestType, "profile_update");
    assert.ok(saved.pendingProfileChanges.some((c) => c.field === "payoutMethod" && c.label === "Payment Method"));
  });

  test("duration: the default 15 is stored when sent with the step or the submit", async () => {
    const d = await newDoctor();
    assert.equal((await step(d, "availability", { consultationDuration: 15 })).status, 200);
    assert.equal((await stored(d)).consultationDuration, 15);
    const e = await newDoctor();
    assert.equal((await submit(e, { consultationDuration: 15 })).status, 201);
    assert.equal((await stored(e)).consultationDuration, 15);
  });
});
