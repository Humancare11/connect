// The Incomplete Profiles hooks in the signup handlers (sendRegisterOTP, register, googleAuthUser),
// against an in-memory MongoDB. The OTP mailer, admin notifications and Google's userinfo call are
// stubbed; everything else is the real handler.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

// Seams replaced BEFORE authController is required (it destructures them at load time).
const otpCalls = [];
let otpValid = true;
const otpUtils = require("../utils/otpUtils");
otpUtils.createAndSendOTP = async (email, type) => { otpCalls.push({ email, type }); };
otpUtils.verifyOTPCode = async () => (otpValid ? { valid: true } : { valid: false, msg: "Invalid OTP. Please try again." });
require("../utils/userRegistrationNotifications").notifyAdminsByEmailUserRegistered = async () => {};

const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const { sendRegisterOTP, register, googleAuthUser } = require("../controllers/authController");

const CHROME_WIN =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const PASSWORD = "Str0ng!Passw0rd";

const call = async (handler, body = {}) => {
  const out = { status: 200, body: null, cookies: [] };
  const res = {
    status(c) { out.status = c; return this; },
    json(b) { out.body = b; return this; },
    cookie(name) { out.cookies.push(name); return this; },
  };
  await handler({ headers: { "user-agent": CHROME_WIN }, ip: "203.0.113.5", body, params: {}, query: {} }, res);
  return out;
};

const registerForm = (over = {}) => ({
  name: "Asha Rao",
  email: "asha@example.com",
  password: PASSWORD,
  mobile: "+919876543210",
  country: "India",
  state: "Karnataka",
  city: "Bengaluru",
  privacyConsent: true,
  hipaaConsent: true,
  ...over,
});

// Google's userinfo endpoint, as fetch() sees it.
let googleProfile = null;
const originalFetch = global.fetch;
const findPending = (email) => PendingRegistration.findOne({ email }).lean();

describe("signup handlers and pending registrations", () => {
  let mongod;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([User.init(), PendingRegistration.init()]);
    // Google answers twice: whose token it is (tokeninfo, must be one of ours) and the profile (userinfo).
    process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";
    global.fetch = async (url) => ({
      ok: true,
      json: async () => (String(url).includes("/tokeninfo") ? { aud: process.env.GOOGLE_CLIENT_ID, sub: googleProfile?.sub } : googleProfile),
    });
  });

  after(async () => {
    global.fetch = originalFetch;
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), PendingRegistration.deleteMany({})]);
    otpCalls.length = 0;
    otpValid = true;
    googleProfile = { sub: "google-1", email: "gita@example.com", name: "Gita Google", email_verified: true };
  });

  describe("sendRegisterOTP", () => {
    test("saves what was entered (no password) and still sends the OTP with the same response", async () => {
      const out = await call(sendRegisterOTP, registerForm());
      assert.equal(out.status, 200);
      assert.deepEqual(out.body, { msg: "OTP sent to your email." });
      assert.deepEqual(otpCalls, [{ email: "asha@example.com", type: "register" }]);

      const doc = await findPending("asha@example.com");
      assert.equal(doc.signupMethod, "email");
      assert.equal(doc.pendingStep, "otp");
      assert.equal(doc.name, "Asha Rao");
      assert.equal(doc.mobile, "+919876543210");
      assert.deepEqual([doc.country, doc.state, doc.city], ["India", "Karnataka", "Bengaluru"]);

      // No password, hashed or not, anywhere in the stored document.
      const raw = await PendingRegistration.collection.findOne({ email: "asha@example.com" });
      assert.equal(raw.password, undefined);
      assert.equal(raw.passwordHash, undefined);
      assert.ok(!JSON.stringify(raw).includes(PASSWORD));
      assert.ok(!/\$2[aby]\$/.test(JSON.stringify(raw)), "no bcrypt hash stored");
    });

    test("an invalid location is not stored and does not fail the request", async () => {
      const out = await call(sendRegisterOTP, registerForm({ country: "Narnia", state: "Nowhere" }));
      assert.equal(out.status, 200);
      assert.equal(otpCalls.length, 1);
      const doc = await findPending("asha@example.com");
      assert.deepEqual([doc.country, doc.state, doc.city], ["", "", ""]);
      assert.equal(doc.name, "Asha Rao");
    });

    test("an old client that sends only the email still gets a (partial) record", async () => {
      const out = await call(sendRegisterOTP, { email: "old@example.com" });
      assert.equal(out.status, 200);
      const doc = await findPending("old@example.com");
      assert.equal(doc.name, "");
      assert.equal(doc.mobile, "");
    });

    test("registering again overwrites the pending record", async () => {
      await call(sendRegisterOTP, registerForm());
      await call(sendRegisterOTP, registerForm({ name: "Asha New", mobile: "+14155550123", city: "" }));
      assert.equal(await PendingRegistration.countDocuments(), 1);
      const doc = await findPending("asha@example.com");
      assert.equal(doc.name, "Asha New");
      assert.equal(doc.mobile, "+14155550123");
      assert.equal(doc.city, "");
      assert.equal(doc.attemptCount, 2);
    });

    test("an already-registered email gets the same 409 and no pending record", async () => {
      await User.create({ name: "Asha", email: "asha@example.com", password: "x", role: "user" });
      const out = await call(sendRegisterOTP, registerForm());
      assert.equal(out.status, 409);
      assert.equal(otpCalls.length, 0);
      assert.equal(await PendingRegistration.countDocuments(), 0);
    });

    test("validation errors are unchanged and store nothing", async () => {
      const out = await call(sendRegisterOTP, registerForm({ mobile: "123" }));
      assert.equal(out.status, 400);
      assert.equal(await PendingRegistration.countDocuments(), 0);
    });

    test("a failure saving the pending record never fails the signup", async () => {
      const original = PendingRegistration.updateOne;
      const originalError = console.error;
      PendingRegistration.updateOne = async () => { throw new Error("db down"); };
      console.error = () => {};
      try {
        const out = await call(sendRegisterOTP, registerForm());
        assert.equal(out.status, 200);
        assert.equal(otpCalls.length, 1, "the OTP is still sent");
      } finally {
        PendingRegistration.updateOne = original;
        console.error = originalError;
      }
    });
  });

  describe("register", () => {
    test("a successful registration keeps the record, marked completed with the new account id", async () => {
      await call(sendRegisterOTP, registerForm());
      assert.ok(await findPending("asha@example.com"));

      const out = await call(register, registerForm({ otp: "123456" }));
      assert.equal(out.status, 201, JSON.stringify(out.body));
      assert.equal(out.body.user.email, "asha@example.com");

      assert.equal(await PendingRegistration.countDocuments(), 1);
      const doc = await findPending("asha@example.com");
      assert.equal(doc.pendingStep, "completed");
      assert.ok(doc.completedAt instanceof Date);
      assert.equal(String(doc.userId), String(out.body.user._id));
    });

    test("Send OTP takes over the browser's live draft (same record, step otp)", async () => {
      const draftId = "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f";
      await PendingRegistration.create({
        email: "asha@example.com", signupMethod: "email", pendingStep: "typing", draftId, name: "Ash",
      });
      const before = await findPending("asha@example.com");
      const out = await call(sendRegisterOTP, registerForm({ draftId }));
      assert.equal(out.status, 200);
      assert.deepEqual(out.body, { msg: "OTP sent to your email." });
      const doc = await findPending("asha@example.com");
      assert.equal(String(doc._id), String(before._id), "the same record, not a new one");
      assert.equal(doc.pendingStep, "otp");
      assert.equal(doc.name, "Asha Rao");
      assert.equal(await PendingRegistration.countDocuments(), 1);
    });

    test("an account created after the admin deleted the earlier one is completed again", async () => {
      await call(sendRegisterOTP, registerForm());
      const first = await call(register, registerForm({ otp: "123456" }));
      await User.deleteMany({}); // the admin deleted the account
      await call(sendRegisterOTP, registerForm({ name: "Asha Again" }));
      assert.equal((await findPending("asha@example.com")).pendingStep, "otp");
      const second = await call(register, registerForm({ otp: "123456", name: "Asha Again" }));
      assert.equal(second.status, 201);
      const doc = await findPending("asha@example.com");
      assert.equal(doc.pendingStep, "completed");
      assert.equal(String(doc.userId), String(second.body.user._id));
      assert.notEqual(String(doc.userId), String(first.body.user._id));
    });

    test("a wrong OTP leaves the pending record in place", async () => {
      await call(sendRegisterOTP, registerForm());
      otpValid = false;
      const out = await call(register, registerForm({ otp: "000000" }));
      assert.equal(out.status, 400);
      assert.ok(await findPending("asha@example.com"));
    });

    test("a failure marking the record completed never fails the registration", async () => {
      await call(sendRegisterOTP, registerForm());
      const original = PendingRegistration.updateOne;
      const originalError = console.error;
      PendingRegistration.updateOne = async () => { throw new Error("db down"); };
      console.error = () => {};
      try {
        const out = await call(register, registerForm({ otp: "123456" }));
        assert.equal(out.status, 201);
      } finally {
        PendingRegistration.updateOne = original;
        console.error = originalError;
      }
    });
  });

  describe("googleAuthUser", () => {
    test("a new Google user gets a profile-pending record and the same isNewUser response", async () => {
      const out = await call(googleAuthUser, { accessToken: "tok" });
      assert.equal(out.status, 200);
      assert.deepEqual(out.body, { isNewUser: true, googleName: "Gita Google", googleEmail: "gita@example.com" });

      const doc = await findPending("gita@example.com");
      assert.equal(doc.signupMethod, "google");
      assert.equal(doc.pendingStep, "profile");
      assert.equal(doc.googleId, "google-1");
      assert.equal(doc.name, "Gita Google");
    });

    test("an email-pending record switches to google/profile and keeps mobile and location", async () => {
      await call(sendRegisterOTP, registerForm({ email: "gita@example.com", name: "Gita Email" }));
      await call(googleAuthUser, { accessToken: "tok" });

      const doc = await findPending("gita@example.com");
      assert.equal(doc.signupMethod, "google");
      assert.equal(doc.pendingStep, "profile");
      assert.equal(doc.googleId, "google-1");
      assert.equal(doc.name, "Gita Google");
      assert.equal(doc.mobile, "+919876543210");
      assert.deepEqual([doc.country, doc.state, doc.city], ["India", "Karnataka", "Bengaluru"]);
    });

    test("when Google gives no name, the switched record keeps the existing one", async () => {
      await call(sendRegisterOTP, registerForm({ email: "gita@example.com", name: "Gita Email" }));
      googleProfile = { ...googleProfile, name: "" };
      const out = await call(googleAuthUser, { accessToken: "tok" });
      assert.equal(out.body.googleName, "gita", "the response still uses the usual fallback name");
      assert.equal((await findPending("gita@example.com")).name, "Gita Email");
    });

    test("completing the profile creates the account and marks the record completed", async () => {
      await call(googleAuthUser, { accessToken: "tok" });
      const out = await call(googleAuthUser, {
        accessToken: "tok",
        mobile: "+919876543210",
        country: "India",
        state: "Karnataka",
        privacyConsent: true,
        hipaaConsent: true,
      });
      assert.equal(out.status, 201, JSON.stringify(out.body));
      assert.equal(out.body.msg, "Registration successful.");
      assert.equal(await PendingRegistration.countDocuments(), 1);
      const doc = await findPending("gita@example.com");
      assert.equal(doc.signupMethod, "google");
      assert.equal(doc.pendingStep, "completed");
      assert.ok(doc.completedAt instanceof Date);
      assert.equal(String(doc.userId), String(out.body.user._id));
    });

    test("an existing user signing in with Google creates no pending record", async () => {
      await User.create({ name: "Gita", email: "gita@example.com", googleId: "google-1", role: "user" });
      const out = await call(googleAuthUser, { accessToken: "tok" });
      assert.equal(out.status, 200);
      assert.equal(out.body.msg, "Login successful.");
      assert.equal(await PendingRegistration.countDocuments(), 0);
    });
  });
});
