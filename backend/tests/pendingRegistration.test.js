// PendingRegistration model + utils/pendingRegistration.js, against an in-memory MongoDB.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const {
  savePendingEmailRegistration,
  savePendingGoogleRegistration,
  markPendingRegistrationCompleted,
  toAdminRow,
} = require("../utils/pendingRegistration");

const CHROME_WIN =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const req = (headers = {}) => ({ headers: { "user-agent": CHROME_WIN, ...headers }, ip: "203.0.113.5" });

const emailFields = (over = {}) => ({
  email: "Asha@Example.com ",
  name: "Asha Rao",
  mobile: "+919876543210",
  country: "India",
  state: "Karnataka",
  city: "Bengaluru",
  ...over,
});

const find = (email) => PendingRegistration.findOne({ email }).lean();

describe("pending registrations", () => {
  let mongod;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([User.init(), PendingRegistration.init()]);
  });

  after(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), PendingRegistration.deleteMany({})]);
  });

  test("the schema has no password field and no TTL index; steps include typing and completed", async () => {
    assert.equal(PendingRegistration.schema.path("password"), undefined);
    assert.equal(PendingRegistration.schema.path("passwordHash"), undefined);
    assert.deepEqual(PendingRegistration.schema.path("pendingStep").enumValues, ["typing", "otp", "profile", "completed"]);
    const indexes = await PendingRegistration.collection.indexes();
    assert.ok(indexes.every((ix) => ix.expireAfterSeconds === undefined), "no TTL index");
    const emailIndex = indexes.find((ix) => ix.key.email === 1);
    assert.equal(emailIndex.unique, true);
  });

  test("an email signup is created with what was entered, the email normalised", async () => {
    assert.equal(await savePendingEmailRegistration(req(), emailFields()), true);
    const doc = await find("asha@example.com");
    assert.equal(doc.signupMethod, "email");
    assert.equal(doc.pendingStep, "otp");
    assert.equal(doc.name, "Asha Rao");
    assert.equal(doc.mobile, "+919876543210");
    assert.deepEqual([doc.country, doc.state, doc.city], ["India", "Karnataka", "Bengaluru"]);
    assert.equal(doc.attemptCount, 1);
    assert.ok(doc.lastAttemptAt instanceof Date);
    assert.ok(doc.createdAt instanceof Date);
    assert.equal(doc.registrationIp, "203.0.113.5");
    assert.equal(doc.registrationPlatform, "web");
  });

  test("signing up again overwrites every field, counts the attempt and keeps createdAt", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    const first = await find("asha@example.com");
    await new Promise((r) => setTimeout(r, 5));

    // Second attempt sends no location and a different name/mobile.
    await savePendingEmailRegistration(req(), { email: "asha@example.com", name: "Asha R", mobile: "+14155550123" });
    const second = await find("asha@example.com");

    assert.equal(await PendingRegistration.countDocuments(), 1, "still one record per email");
    assert.equal(second.name, "Asha R");
    assert.equal(second.mobile, "+14155550123");
    assert.deepEqual([second.country, second.state, second.city], ["", "", ""], "nothing kept from the earlier attempt");
    assert.equal(second.attemptCount, 2);
    assert.equal(second.createdAt.getTime(), first.createdAt.getTime());
    assert.ok(second.lastAttemptAt.getTime() > first.lastAttemptAt.getTime());
  });

  test("nothing is written when an account with the email already exists", async () => {
    await User.create({ name: "Asha", email: "asha@example.com", password: "x", role: "user" });
    assert.equal(await savePendingEmailRegistration(req(), emailFields()), false);
    assert.equal(
      await savePendingGoogleRegistration(req(), { email: "asha@example.com", googleId: "g1", profileName: "Asha" }),
      false
    );
    assert.equal(await PendingRegistration.countDocuments(), 0);
  });

  test("the same mobile on two emails gives two records", async () => {
    await savePendingEmailRegistration(req(), emailFields({ email: "one@example.com" }));
    await savePendingEmailRegistration(req(), emailFields({ email: "two@example.com" }));
    assert.equal(await PendingRegistration.countDocuments({ mobile: "+919876543210" }), 2);
  });

  test("a new Google signup is pending on the profile step", async () => {
    await savePendingGoogleRegistration(req(), {
      email: "g@example.com", googleId: "google-123", profileName: "Gita Google", fallbackName: "g",
    });
    const doc = await find("g@example.com");
    assert.equal(doc.signupMethod, "google");
    assert.equal(doc.pendingStep, "profile");
    assert.equal(doc.googleId, "google-123");
    assert.equal(doc.name, "Gita Google");
    assert.equal(doc.attemptCount, 1);
  });

  test("a Google signup with no name from Google uses the fallback name", async () => {
    await savePendingGoogleRegistration(req(), { email: "g@example.com", googleId: "g", profileName: "", fallbackName: "g" });
    assert.equal((await find("g@example.com")).name, "g");
  });

  test("an email-pending record switched to Google keeps mobile and location and changes only method, step and googleId", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    await savePendingGoogleRegistration(req(), {
      email: "asha@example.com", googleId: "google-9", profileName: "Asha From Google", fallbackName: "asha",
    });
    const doc = await find("asha@example.com");
    assert.equal(doc.signupMethod, "google");
    assert.equal(doc.pendingStep, "profile");
    assert.equal(doc.googleId, "google-9");
    assert.equal(doc.name, "Asha From Google", "Google's name is used when Google gives one");
    assert.equal(doc.mobile, "+919876543210");
    assert.deepEqual([doc.country, doc.state, doc.city], ["India", "Karnataka", "Bengaluru"]);
    assert.equal(doc.attemptCount, 2);
  });

  test("the switch keeps the existing name when Google gives none", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    await savePendingGoogleRegistration(req(), {
      email: "asha@example.com", googleId: "google-9", profileName: "", fallbackName: "asha",
    });
    assert.equal((await find("asha@example.com")).name, "Asha Rao");
  });

  test("a Google-pending record signing up by email again becomes an email/OTP record", async () => {
    await savePendingGoogleRegistration(req(), { email: "g@example.com", googleId: "g1", profileName: "Gita" });
    await savePendingEmailRegistration(req(), emailFields({ email: "g@example.com", name: "Gita E" }));
    const doc = await find("g@example.com");
    assert.equal(doc.signupMethod, "email");
    assert.equal(doc.pendingStep, "otp");
    assert.equal(doc.googleId, "");
    assert.equal(doc.name, "Gita E");
  });

  test("two signups for a new email at the same time leave one record", async () => {
    await Promise.all([
      savePendingEmailRegistration(req(), emailFields({ name: "First" })),
      savePendingEmailRegistration(req(), emailFields({ name: "Second" })),
    ]);
    assert.equal(await PendingRegistration.countDocuments({ email: "asha@example.com" }), 1);
  });

  test("markPendingRegistrationCompleted keeps the record, marked completed with the account id", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    const userId = new mongoose.Types.ObjectId();
    assert.equal(await markPendingRegistrationCompleted("ASHA@example.com", userId), true);
    const doc = await find("asha@example.com");
    assert.equal(doc.pendingStep, "completed");
    assert.ok(doc.completedAt instanceof Date);
    assert.equal(String(doc.userId), String(userId));
    assert.equal(doc.name, "Asha Rao", "the signup data is kept");
    assert.equal(doc.attemptCount, 1);
  });

  test("markPendingRegistrationCompleted creates nothing when there is no record", async () => {
    assert.equal(await markPendingRegistrationCompleted("nobody@example.com", new mongoose.Types.ObjectId()), true);
    assert.equal(await PendingRegistration.countDocuments(), 0);
  });

  test("re-register exception: a completed record whose account is gone goes back to otp", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    await markPendingRegistrationCompleted("asha@example.com", new mongoose.Types.ObjectId());

    // While the account exists, nothing changes it.
    await User.create({ name: "Asha", email: "asha@example.com", password: "x", role: "user" });
    assert.equal(await savePendingEmailRegistration(req(), emailFields({ name: "Other" })), false);
    assert.equal((await find("asha@example.com")).pendingStep, "completed");

    // The admin deleted the account; the person registers again.
    await User.deleteMany({});
    assert.equal(await savePendingEmailRegistration(req(), emailFields({ name: "Asha Again" })), true);
    const doc = await find("asha@example.com");
    assert.equal(doc.pendingStep, "otp");
    assert.equal(doc.completedAt, null);
    assert.equal(doc.userId, null);
    assert.equal(doc.name, "Asha Again");
  });

  test("re-register exception via Google: a completed record whose account is gone goes back to profile", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    await markPendingRegistrationCompleted("asha@example.com", new mongoose.Types.ObjectId());
    await savePendingGoogleRegistration(req(), { email: "asha@example.com", googleId: "g9", profileName: "Asha G" });
    const doc = await find("asha@example.com");
    assert.equal(doc.pendingStep, "profile");
    assert.equal(doc.completedAt, null);
    assert.equal(doc.userId, null);
  });

  test("Send OTP with a draftId takes over that browser's draft and removes its typing records under other emails", async () => {
    const draftId = "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f";
    await PendingRegistration.create([
      { email: "old@example.com", signupMethod: "email", pendingStep: "typing", draftId },
      { email: "asha@example.com", signupMethod: "email", pendingStep: "typing", draftId },
      { email: "other@example.com", signupMethod: "email", pendingStep: "typing", draftId: "11111111-2222-4333-8444-555555555555" },
      { email: "sent@example.com", signupMethod: "email", pendingStep: "otp", draftId },
    ]);
    await savePendingEmailRegistration(req(), emailFields({ draftId }));

    const asha = await find("asha@example.com");
    assert.equal(asha.pendingStep, "otp");
    assert.equal(asha.draftId, draftId);
    assert.equal(asha.attemptCount, 1);
    assert.equal(await find("old@example.com"), null, "this browser's stale typing record is removed");
    assert.ok(await find("other@example.com"), "another browser's draft is untouched");
    assert.ok(await find("sent@example.com"), "only typing records are ever removed");
    assert.equal(await PendingRegistration.countDocuments({ email: "asha@example.com" }), 1);
  });

  test("Send OTP without a draftId (app clients) works as before and removes nothing", async () => {
    await PendingRegistration.create({
      email: "old@example.com", signupMethod: "email", pendingStep: "typing", draftId: "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f",
    });
    await savePendingEmailRegistration(req(), emailFields({ draftId: "not-a-uuid" }));
    assert.equal((await find("asha@example.com")).draftId, "");
    assert.ok(await find("old@example.com"));
  });

  test("writes never throw: a database error returns false", async () => {
    const original = PendingRegistration.updateOne;
    PendingRegistration.updateOne = async () => { throw new Error("db down"); };
    const originalError = console.error;
    console.error = () => {};
    try {
      assert.equal(await savePendingEmailRegistration(req(), emailFields()), false);
      assert.equal(await savePendingGoogleRegistration(req(), { email: "x@example.com", googleId: "g" }), false);
      assert.equal(await markPendingRegistrationCompleted("x@example.com", null), false);
    } finally {
      PendingRegistration.updateOne = original;
      console.error = originalError;
    }
  });

  test("toAdminRow: completed rows are verified, carry completedAt and userId, and are never 'already registered'", () => {
    const completedAt = new Date("2026-12-03T10:00:00Z");
    const userId = new mongoose.Types.ObjectId();
    const row = toAdminRow(
      { _id: "x", email: "e@example.com", signupMethod: "email", pendingStep: "completed", completedAt, userId },
      true
    );
    assert.equal(row.completed, true);
    assert.equal(row.emailVerified, true);
    assert.equal(row.completedAt, completedAt);
    assert.equal(row.userId, String(userId));
    assert.equal(row.alreadyRegistered, false);

    const typing = toAdminRow({ _id: "y", email: "t@example.com", signupMethod: "email", pendingStep: "typing" });
    assert.equal(typing.completed, false);
    assert.equal(typing.emailVerified, false);
    assert.equal(typing.completedAt, null);
  });

  test("toAdminRow: emailVerified only for Google, alreadyRegistered passed through", async () => {
    await savePendingEmailRegistration(req(), emailFields());
    const row = toAdminRow(await find("asha@example.com"), true);
    assert.equal(row.emailVerified, false);
    assert.equal(row.alreadyRegistered, true);
    assert.equal(typeof row._id, "string");
    assert.equal(row.password, undefined);
    assert.equal(row.googleId, undefined);

    const googleRow = toAdminRow({ _id: "x", email: "g@example.com", signupMethod: "google", pendingStep: "profile" });
    assert.equal(googleRow.emailVerified, true);
    assert.equal(googleRow.alreadyRegistered, false);
  });
});
