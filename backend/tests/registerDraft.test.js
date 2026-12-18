// POST /api/auth/register-draft (controllers/registerDraftController.js + the draft rules in
// utils/pendingRegistration.js), against an in-memory MongoDB.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const { registerDraft } = require("../controllers/registerDraftController");
const { registerDraftLimiter } = require("../middleware/rateLimiters");

const CHROME_WIN =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const DRAFT_A = "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f";
const DRAFT_B = "0a1b2c3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d";

const call = async (body = {}, headers = {}) => {
  const out = { status: 200, body: undefined, ended: false };
  const res = {
    status(c) { out.status = c; return this; },
    json(b) { out.body = b; out.ended = true; return this; },
    end() { out.ended = true; return this; },
  };
  await registerDraft({ headers: { "user-agent": CHROME_WIN, ...headers }, ip: "203.0.113.9", body }, res);
  return out;
};

const draft = (over = {}) => ({
  draftId: DRAFT_A,
  email: "asha@example.com",
  name: "Asha",
  mobile: "+9198765",
  country: "India",
  state: "Karnataka",
  city: "Bengaluru",
  ...over,
});
const find = (email) => PendingRegistration.findOne({ email }).lean();

describe("register drafts", () => {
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

  test("a draft is saved on the typing step, with no attempt counted", async () => {
    const out = await call(draft());
    assert.equal(out.status, 204);
    assert.equal(out.body, undefined, "no response body");
    const doc = await find("asha@example.com");
    assert.equal(doc.signupMethod, "email");
    assert.equal(doc.pendingStep, "typing");
    assert.equal(doc.draftId, DRAFT_A);
    assert.equal(doc.name, "Asha");
    assert.equal(doc.mobile, "+9198765", "a partly typed mobile is kept as typed");
    assert.deepEqual([doc.country, doc.state, doc.city], ["India", "Karnataka", "Bengaluru"]);
    assert.equal(doc.attemptCount, 0);
    assert.equal(doc.lastAttemptAt, null);
    assert.equal(doc.registrationPlatform, "web");
  });

  test("later saves from the same browser update the same record", async () => {
    await call(draft());
    const first = await find("asha@example.com");
    await call(draft({ name: "Asha Rao", city: "" }));
    assert.equal(await PendingRegistration.countDocuments(), 1);
    const doc = await find("asha@example.com");
    assert.equal(String(doc._id), String(first._id));
    assert.equal(doc.name, "Asha Rao");
    assert.equal(doc.city, "");
    assert.equal(doc.attemptCount, 0);
  });

  test("a password, or any other field, is never stored", async () => {
    await call(draft({ password: "Str0ng!Passw0rd", role: "admin", pendingStep: "completed", attemptCount: 99 }));
    const raw = await PendingRegistration.collection.findOne({ email: "asha@example.com" });
    assert.ok(!JSON.stringify(raw).includes("Str0ng!Passw0rd"));
    assert.equal(raw.password, undefined);
    assert.equal(raw.role, undefined);
    assert.equal(raw.pendingStep, "typing");
    assert.equal(raw.attemptCount, 0);
  });

  test("changing the email mid-form moves the draft and removes the old typing record", async () => {
    await call(draft({ email: "asha@exmaple.com" }));
    await call(draft({ email: "asha@example.com" }));
    assert.equal(await find("asha@exmaple.com"), null);
    assert.equal((await find("asha@example.com")).pendingStep, "typing");
    assert.equal(await PendingRegistration.countDocuments(), 1);
  });

  test("a typing record is taken over by another browser (cleared storage, other device): no duplicate", async () => {
    await call(draft({ draftId: DRAFT_A, name: "First" }));
    await call(draft({ draftId: DRAFT_B, name: "Second" }));
    assert.equal(await PendingRegistration.countDocuments(), 1);
    const doc = await find("asha@example.com");
    assert.equal(doc.draftId, DRAFT_B);
    assert.equal(doc.name, "Second");
  });

  test("another browser's draft under a different email is left alone", async () => {
    await call(draft({ draftId: DRAFT_A, email: "a@example.com" }));
    await call(draft({ draftId: DRAFT_B, email: "b@example.com" }));
    assert.equal(await PendingRegistration.countDocuments(), 2);
  });

  for (const step of ["otp", "profile"]) {
    test(`a draft never changes a record on the ${step} step (even a late one from the same browser)`, async () => {
      await PendingRegistration.create({
        email: "asha@example.com",
        signupMethod: step === "otp" ? "email" : "google",
        pendingStep: step,
        draftId: DRAFT_A,
        name: "Real Name",
        attemptCount: 1,
      });
      const out = await call(draft({ name: "Late Draft" }));
      assert.equal(out.status, 204);
      const doc = await find("asha@example.com");
      assert.equal(doc.pendingStep, step);
      assert.equal(doc.name, "Real Name");
      assert.equal(await PendingRegistration.countDocuments(), 1);
    });
  }

  test("a draft never changes a completed record while its account exists, and gets the same 204", async () => {
    const user = await User.create({ name: "Asha", email: "asha@example.com", password: "x", role: "user" });
    await PendingRegistration.create({
      email: "asha@example.com", signupMethod: "email", pendingStep: "completed",
      completedAt: new Date(), userId: user._id, name: "Asha",
    });
    const out = await call(draft({ name: "Someone Else" }));
    assert.equal(out.status, 204);
    const doc = await find("asha@example.com");
    assert.equal(doc.pendingStep, "completed");
    assert.equal(doc.name, "Asha");
  });

  test("re-register exception: a completed record whose account was deleted goes back to typing", async () => {
    await PendingRegistration.create({
      email: "asha@example.com", signupMethod: "google", pendingStep: "completed",
      completedAt: new Date(), userId: new mongoose.Types.ObjectId(), name: "Asha", googleId: "g1",
    });
    await call(draft({ name: "Asha Again" }));
    const doc = await find("asha@example.com");
    assert.equal(doc.pendingStep, "typing");
    assert.equal(doc.signupMethod, "email");
    assert.equal(doc.completedAt, null);
    assert.equal(doc.userId, null);
    assert.equal(doc.googleId, "");
    assert.equal(doc.name, "Asha Again");
  });

  test("an email with an account: nothing saved, the same 204, and this browser's typing records are removed", async () => {
    await call(draft({ email: "typo@example.com" }));
    await User.create({ name: "Asha", email: "asha@example.com", password: "x", role: "user" });
    const registered = await call(draft());
    const unknown = await call(draft({ draftId: DRAFT_B, email: "new@example.com" }));
    assert.equal(registered.status, unknown.status);
    assert.deepEqual(registered.body, unknown.body);
    assert.equal(await find("asha@example.com"), null);
    assert.equal(await find("typo@example.com"), null);
    assert.ok(await find("new@example.com"));
  });

  test("an invalid draftId or an incomplete email saves nothing", async () => {
    for (const body of [
      draft({ draftId: "abc" }),
      draft({ draftId: undefined }),
      draft({ email: "asha@" }),
      draft({ email: "asha@example" }),
      draft({ email: "" }),
      draft({ email: { $ne: "" } }),
      [],
      "nope",
    ]) {
      const out = await call(body);
      assert.equal(out.status, 204, JSON.stringify(body));
    }
    assert.equal(await PendingRegistration.countDocuments(), 0);
  });

  test("an oversized body gets 413 and nothing is saved", async () => {
    const big = await call(draft({ name: "x".repeat(3000) }));
    assert.equal(big.status, 413);
    const declared = await call(draft(), { "content-length": "5000" });
    assert.equal(declared.status, 413);
    assert.equal(await PendingRegistration.countDocuments(), 0);
  });

  test("long fields are cut to their caps", async () => {
    await call(draft({ name: "n".repeat(300), mobile: "9".repeat(60), city: "c".repeat(300) }));
    const doc = await find("asha@example.com");
    assert.equal(doc.name.length, 100);
    assert.equal(doc.mobile.length, 32);
    assert.equal(doc.city.length, 100);
  });

  test("a database error still answers 204", async () => {
    const original = PendingRegistration.updateOne;
    const originalError = console.error;
    PendingRegistration.updateOne = async () => { throw new Error("db down"); };
    console.error = () => {};
    try {
      assert.equal((await call(draft())).status, 204);
    } finally {
      PendingRegistration.updateOne = original;
      console.error = originalError;
    }
  });

  test("two first saves for a new email at once leave one record", async () => {
    await Promise.all([call(draft({ name: "One" })), call(draft({ draftId: DRAFT_B, name: "Two" }))]);
    assert.equal(await PendingRegistration.countDocuments(), 1);
  });

  describe("over HTTP, through express.json()", () => {
    let server;
    let base;

    before(async () => {
      const app = express();
      app.set("trust proxy", false);
      app.use(express.json()); // the same global parser as server.js
      app.use("/api/auth", require("../routes/auth"));
      server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      base = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
      await new Promise((resolve) => server.close(resolve));
    });

    test("a sendBeacon payload (Blob of type application/json) is parsed and saved", async () => {
      // What navigator.sendBeacon(url, new Blob([json], { type: "application/json" })) sends.
      const body = new Blob([JSON.stringify(draft())], { type: "application/json" });
      const res = await fetch(`${base}/api/auth/register-draft`, { method: "POST", body, headers: { "user-agent": CHROME_WIN } });
      assert.equal(res.status, 204);
      assert.equal(await res.text(), "");
      const doc = await find("asha@example.com");
      assert.equal(doc.pendingStep, "typing");
      assert.equal(doc.name, "Asha");
    });

    test("a plain-text beacon is not parsed, so nothing is saved (why the Blob must be application/json)", async () => {
      const res = await fetch(`${base}/api/auth/register-draft`, {
        method: "POST", body: JSON.stringify(draft()), headers: { "content-type": "text/plain" },
      });
      assert.equal(res.status, 204);
      assert.equal(await PendingRegistration.countDocuments(), 0);
    });
  });
});

describe("register-draft route and limiter", () => {
  test("the route is POST /register-draft behind registerDraftLimiter only", () => {
    const router = require("../routes/auth");
    const layer = router.stack.find((l) => l.route?.path === "/register-draft");
    assert.ok(layer, "route exists");
    assert.deepEqual(Object.keys(layer.route.methods), ["post"]);
    const handles = layer.route.stack.map((s) => s.handle);
    assert.equal(handles.length, 2);
    assert.equal(handles[0], registerDraftLimiter);
    assert.equal(handles[1], registerDraft);
  });

  test("120 requests per IP per 15 minutes, then 429; other IPs are unaffected", () => {
    const run = (ip) => {
      let passed = false;
      const out = { status: 200 };
      const res = {
        set() { return this; },
        status(c) { out.status = c; return this; },
        json() { return this; },
      };
      registerDraftLimiter({ ip, headers: {}, originalUrl: "/api/auth/register-draft" }, res, () => { passed = true; });
      return passed ? 200 : out.status;
    };
    for (let i = 0; i < 120; i += 1) assert.equal(run("198.51.100.7"), 200, `request ${i + 1}`);
    assert.equal(run("198.51.100.7"), 429);
    assert.equal(run("198.51.100.8"), 200);
  });
});
