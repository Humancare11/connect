// Admin "Incomplete Profiles" API (controllers/incompleteProfilesController.js), against an
// in-memory MongoDB. recordActivity is captured to check what each action logs.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
// routes/admin.js loads adminController, which builds a Stripe client at load time; this key is never used.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";

// Replaced BEFORE the controller is required (it destructures recordActivity at load time).
const activity = [];
require("../utils/activityLogger").recordActivity = async (_req, entry) => { activity.push(entry); };

const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const {
  listIncompleteProfiles,
  getIncompleteProfile,
  deleteIncompleteProfile,
  bulkDeleteIncompleteProfiles,
} = require("../controllers/incompleteProfilesController");

const call = async (handler, { query = {}, params = {}, body = {} } = {}) => {
  const out = { status: 200, body: null };
  const res = { status(c) { out.status = c; return this; }, json(b) { out.body = b; return this; } };
  await handler({ headers: {}, query, params, body, user: { id: "admin1", role: "admin" } }, res);
  return out;
};

const DAY = 24 * 60 * 60 * 1000;
const BASE = new Date("2026-11-01T10:00:00Z").getTime();

// Inserted through the raw collection so createdAt can be set exactly.
async function seed(rows) {
  const docs = rows.map((r, i) => ({
    email: `user${i}@example.com`,
    signupMethod: "email",
    pendingStep: "otp",
    name: `User ${i}`,
    mobile: "",
    country: "",
    state: "",
    city: "",
    googleId: "",
    attemptCount: 1,
    createdAt: new Date(BASE + i * DAY),
    updatedAt: new Date(BASE + i * DAY),
    lastAttemptAt: new Date(BASE + i * DAY),
    ...r,
  }));
  await PendingRegistration.collection.insertMany(docs);
  return PendingRegistration.find({}).sort({ createdAt: 1 }).lean();
}

describe("admin incomplete profiles API", () => {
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
    activity.length = 0;
  });

  describe("list", () => {
    test("newest first by default, with paging metadata", async () => {
      await seed([{}, {}, {}]);
      const out = await call(listIncompleteProfiles);
      assert.equal(out.status, 200);
      assert.deepEqual(out.body.rows.map((r) => r.email), ["user2@example.com", "user1@example.com", "user0@example.com"]);
      assert.equal(out.body.total, 3);
      assert.equal(out.body.page, 1);
      assert.equal(out.body.limit, 20);
      assert.equal(out.body.totalPages, 1);
    });

    test("server-side paging: page and limit, limit capped at 50", async () => {
      await seed(Array.from({ length: 55 }, () => ({})));
      const page2 = await call(listIncompleteProfiles, { query: { page: "2", limit: "20" } });
      assert.equal(page2.body.rows.length, 20);
      assert.equal(page2.body.rows[0].email, "user34@example.com");
      assert.equal(page2.body.totalPages, 3);

      const big = await call(listIncompleteProfiles, { query: { limit: "500" } });
      assert.equal(big.body.rows.length, 50);
      assert.equal(big.body.limit, 50);

      const junk = await call(listIncompleteProfiles, { query: { page: "-3", limit: "abc" } });
      assert.equal(junk.body.page, 1);
      assert.equal(junk.body.limit, 20);
    });

    test("filters by method and step; unknown values are ignored", async () => {
      await seed([
        { signupMethod: "email", pendingStep: "otp" },
        { signupMethod: "google", pendingStep: "profile" },
        { signupMethod: "google", pendingStep: "profile" },
      ]);
      assert.equal((await call(listIncompleteProfiles, { query: { method: "google" } })).body.total, 2);
      assert.equal((await call(listIncompleteProfiles, { query: { step: "otp" } })).body.total, 1);
      assert.equal((await call(listIncompleteProfiles, { query: { method: "email", step: "profile" } })).body.total, 0);
      assert.equal((await call(listIncompleteProfiles, { query: { method: "fax", step: { $ne: 1 } } })).body.total, 3);
    });

    test("filters by created date range (date-only `to` includes the whole day; invalid dates ignored)", async () => {
      await seed([{}, {}, {}, {}]); // Nov 1, 2, 3, 4 at 10:00 UTC
      const range = await call(listIncompleteProfiles, { query: { from: "2026-11-02", to: "2026-11-03" } });
      assert.deepEqual(range.body.rows.map((r) => r.email).sort(), ["user1@example.com", "user2@example.com"]);

      const iso = await call(listIncompleteProfiles, {
        query: { from: "2026-11-02T00:00:00.000Z", to: "2026-11-02T23:59:59.999Z" },
      });
      assert.deepEqual(iso.body.rows.map((r) => r.email), ["user1@example.com"]);

      assert.equal((await call(listIncompleteProfiles, { query: { from: "not-a-date" } })).body.total, 4);
    });

    test("search matches name, email or mobile, case-insensitive, with regex characters escaped", async () => {
      await seed([
        { name: "Asha Rao", email: "asha@example.com" },
        { name: "Ravi", mobile: "+919876543210" },
        { name: "a.b (test)", email: "weird@example.com" },
      ]);
      const byName = await call(listIncompleteProfiles, { query: { q: "ASHA" } });
      assert.deepEqual(byName.body.rows.map((r) => r.name), ["Asha Rao"]);
      const byMobile = await call(listIncompleteProfiles, { query: { q: "98765" } });
      assert.deepEqual(byMobile.body.rows.map((r) => r.name), ["Ravi"]);
      const literal = await call(listIncompleteProfiles, { query: { q: "a.b (test" } });
      assert.equal(literal.status, 200);
      assert.deepEqual(literal.body.rows.map((r) => r.name), ["a.b (test)"]);
      const dotIsLiteral = await call(listIncompleteProfiles, { query: { q: "." } });
      assert.equal(dotIsLiteral.body.total, 3, "every row's email has a literal dot");
      const star = await call(listIncompleteProfiles, { query: { q: ".*" } });
      assert.equal(star.body.total, 0);
    });

    test("sort: oldest and latest attempt", async () => {
      await seed([
        { lastAttemptAt: new Date(BASE + 10 * DAY) },
        {},
        {},
      ]);
      const oldest = await call(listIncompleteProfiles, { query: { sort: "oldest" } });
      assert.equal(oldest.body.rows[0].email, "user0@example.com");
      const latest = await call(listIncompleteProfiles, { query: { sort: "lastAttempt" } });
      assert.equal(latest.body.rows[0].email, "user0@example.com");
      const newest = await call(listIncompleteProfiles, { query: { sort: "bogus" } });
      assert.equal(newest.body.rows[0].email, "user2@example.com");
    });

    test("rows: Unverified only for email signups, alreadyRegistered when an account exists, no secrets", async () => {
      await seed([
        { email: "e@example.com", signupMethod: "email", pendingStep: "otp" },
        { email: "g@example.com", signupMethod: "google", pendingStep: "profile", googleId: "secret-google-id" },
      ]);
      await User.create({ name: "E", email: "e@example.com", password: "x", role: "user" });

      const out = await call(listIncompleteProfiles);
      const byEmail = Object.fromEntries(out.body.rows.map((r) => [r.email, r]));
      assert.equal(byEmail["e@example.com"].emailVerified, false);
      assert.equal(byEmail["e@example.com"].alreadyRegistered, true);
      assert.equal(byEmail["g@example.com"].emailVerified, true);
      assert.equal(byEmail["g@example.com"].alreadyRegistered, false);
      const json = JSON.stringify(out.body);
      assert.ok(!json.includes("secret-google-id"));
      assert.ok(!/password/i.test(json));
    });
  });

  describe("typing and completed steps", () => {
    test("the step filter accepts typing and completed; the default shows every step", async () => {
      await seed([
        { pendingStep: "typing" },
        { pendingStep: "otp" },
        { signupMethod: "google", pendingStep: "profile" },
        { pendingStep: "completed", completedAt: new Date(BASE + 5 * DAY) },
        { signupMethod: "google", pendingStep: "completed", completedAt: new Date(BASE + 6 * DAY) },
      ]);
      assert.equal((await call(listIncompleteProfiles)).body.total, 5);
      assert.equal((await call(listIncompleteProfiles, { query: { step: "typing" } })).body.total, 1);
      assert.equal((await call(listIncompleteProfiles, { query: { step: "completed" } })).body.total, 2);
      assert.equal((await call(listIncompleteProfiles, { query: { step: "completed", method: "google" } })).body.total, 1);
    });

    test("completed rows carry the tag fields, completedAt and userId, and are verified for both methods", async () => {
      const completedAt = new Date(BASE + 9 * DAY);
      const userId = new mongoose.Types.ObjectId();
      await seed([
        { email: "e@example.com", signupMethod: "email", pendingStep: "completed", completedAt, userId },
        { email: "g@example.com", signupMethod: "google", pendingStep: "completed", completedAt, userId },
        { email: "t@example.com", signupMethod: "email", pendingStep: "typing" },
      ]);
      // The accounts exist, as they would for completed signups.
      await User.create([
        { name: "E", email: "e@example.com", password: "x", role: "user" },
        { name: "G", email: "g@example.com", password: "x", role: "user" },
      ]);
      const rows = Object.fromEntries((await call(listIncompleteProfiles)).body.rows.map((r) => [r.email, r]));
      for (const email of ["e@example.com", "g@example.com"]) {
        assert.equal(rows[email].completed, true);
        assert.equal(rows[email].pendingStep, "completed");
        assert.equal(rows[email].emailVerified, true, "no Unverified badge on a completed row");
        assert.equal(new Date(rows[email].completedAt).getTime(), completedAt.getTime());
        assert.equal(rows[email].userId, String(userId));
        assert.equal(rows[email].alreadyRegistered, false, "Completed replaces Already registered");
      }
      assert.equal(rows["t@example.com"].completed, false);
      assert.equal(rows["t@example.com"].emailVerified, false);
      assert.equal(rows["t@example.com"].completedAt, null);
      assert.ok(rows["t@example.com"].updatedAt, "typing rows show when they were last updated");
    });

    test("completed rows can be deleted, singly and in bulk", async () => {
      const docs = await seed([
        { pendingStep: "completed", completedAt: new Date() },
        { pendingStep: "completed", completedAt: new Date() },
        { pendingStep: "completed", completedAt: new Date() },
      ]);
      assert.equal((await call(deleteIncompleteProfile, { params: { id: String(docs[0]._id) } })).status, 200);
      const bulk = await call(bulkDeleteIncompleteProfiles, { body: { ids: [String(docs[1]._id), String(docs[2]._id)] } });
      assert.equal(bulk.body.deletedCount, 2);
      assert.equal(await PendingRegistration.countDocuments(), 0);
    });
  });

  describe("cost of one poll", () => {
    const { _internals: { buildFilter, SORTS } } = require("../controllers/incompleteProfilesController");

    const stagesOf = (plan, out = []) => {
      if (!plan || typeof plan !== "object") return out;
      if (plan.stage) out.push(plan.stage);
      for (const key of ["inputStage", "queryPlan"]) stagesOf(plan[key], out);
      for (const child of plan.inputStages || []) stagesOf(child, out);
      return out;
    };

    test("every sort the page offers is read from an index (no in-memory sort), with and without filters", async () => {
      await seed(Array.from({ length: 30 }, (_, i) => ({
        pendingStep: ["typing", "otp", "profile", "completed"][i % 4],
        signupMethod: i % 2 ? "google" : "email",
      })));
      const queries = [{}, { step: "typing" }, { method: "google" }, { step: "otp", method: "email" },
        { from: "2026-11-05", to: "2026-11-20" }, { q: "user 1" }];
      for (const query of queries) {
        for (const [name, sort] of Object.entries(SORTS)) {
          const explained = await PendingRegistration.find(buildFilter(query)).sort(sort).skip(0).limit(20).explain("queryPlanner");
          const stages = stagesOf(explained.queryPlanner.winningPlan);
          assert.ok(stages.includes("IXSCAN"), `${JSON.stringify(query)} ${name}: ${stages}`);
          assert.ok(!stages.includes("SORT"), `${JSON.stringify(query)} ${name}: in-memory sort (${stages})`);
          assert.ok(!stages.includes("COLLSCAN"), `${JSON.stringify(query)} ${name}: collection scan (${stages})`);
        }
      }
    });

    test("an unfiltered poll runs only the page query and a metadata count; the account check is skipped when every row is completed", async () => {
      await seed([
        { pendingStep: "completed", completedAt: new Date() },
        { pendingStep: "completed", completedAt: new Date() },
      ]);
      const ops = [];
      mongoose.set("debug", (collection, method) => ops.push(`${collection}.${method}`));
      try {
        const out = await call(listIncompleteProfiles);
        assert.equal(out.body.total, 2);
      } finally {
        mongoose.set("debug", false);
      }
      assert.deepEqual(ops.sort(), ["pendingregistrations.estimatedDocumentCount", "pendingregistrations.find"]);
    });

    test("a filtered poll counts with the same filter, and checks accounts once for the page's open rows", async () => {
      await seed([{ pendingStep: "otp" }, { pendingStep: "otp" }, { pendingStep: "typing" }]);
      const ops = [];
      mongoose.set("debug", (collection, method) => ops.push(`${collection}.${method}`));
      try {
        const out = await call(listIncompleteProfiles, { query: { step: "otp" } });
        assert.equal(out.body.total, 2);
      } finally {
        mongoose.set("debug", false);
      }
      assert.deepEqual(ops.sort(), ["pendingregistrations.countDocuments", "pendingregistrations.find", "users.find"]);
    });
  });

  describe("get one", () => {
    test("returns the row and logs the view", async () => {
      const [doc] = await seed([{ email: "one@example.com", name: "One" }]);
      const out = await call(getIncompleteProfile, { params: { id: String(doc._id) } });
      assert.equal(out.status, 200);
      assert.equal(out.body.email, "one@example.com");
      assert.equal(out.body.name, "One");
      assert.equal(activity.at(-1).action, "ADMIN_VIEW_PENDING_REGISTRATION");
    });

    test("404 for an invalid or unknown id", async () => {
      assert.equal((await call(getIncompleteProfile, { params: { id: "nope" } })).status, 404);
      const unknown = new mongoose.Types.ObjectId().toString();
      assert.equal((await call(getIncompleteProfile, { params: { id: unknown } })).status, 404);
    });
  });

  describe("delete one", () => {
    test("deletes the record and logs it with the email", async () => {
      const [a, b] = await seed([{ email: "a@example.com" }, { email: "b@example.com" }]);
      const out = await call(deleteIncompleteProfile, { params: { id: String(a._id) } });
      assert.equal(out.status, 200);
      assert.equal(out.body.deletedCount, 1);
      assert.equal(await PendingRegistration.countDocuments(), 1);
      assert.ok(await PendingRegistration.exists({ _id: b._id }));
      assert.equal(activity.at(-1).action, "ADMIN_DELETE_PENDING_REGISTRATION");
      assert.equal(activity.at(-1).details.email, "a@example.com");
    });

    test("404 for an invalid or already-deleted id", async () => {
      const [a] = await seed([{}]);
      assert.equal((await call(deleteIncompleteProfile, { params: { id: "123" } })).status, 404);
      await call(deleteIncompleteProfile, { params: { id: String(a._id) } });
      assert.equal((await call(deleteIncompleteProfile, { params: { id: String(a._id) } })).status, 404);
    });
  });

  describe("bulk delete", () => {
    test("deletes the given records, ignores invalid ids, logs one entry with count and emails", async () => {
      const docs = await seed([{ email: "a@example.com" }, { email: "b@example.com" }, { email: "c@example.com" }]);
      const out = await call(bulkDeleteIncompleteProfiles, {
        body: { ids: [String(docs[0]._id), String(docs[1]._id), "not-an-id", 42, null, String(docs[0]._id)] },
      });
      assert.equal(out.status, 200);
      assert.equal(out.body.deletedCount, 2);
      assert.deepEqual((await PendingRegistration.find().lean()).map((d) => d.email), ["c@example.com"]);

      assert.equal(activity.length, 1, "one activity entry for the batch");
      assert.equal(activity[0].action, "ADMIN_BULK_DELETE_PENDING_REGISTRATIONS");
      assert.equal(activity[0].details.count, 2);
      assert.deepEqual(activity[0].details.emails.sort(), ["a@example.com", "b@example.com"]);
    });

    test("rejects more than 50 ids", async () => {
      const ids = Array.from({ length: 51 }, () => new mongoose.Types.ObjectId().toString());
      const out = await call(bulkDeleteIncompleteProfiles, { body: { ids } });
      assert.equal(out.status, 400);
    });

    test("accepts exactly 50 ids", async () => {
      const docs = await seed(Array.from({ length: 50 }, () => ({})));
      const out = await call(bulkDeleteIncompleteProfiles, { body: { ids: docs.map((d) => String(d._id)) } });
      assert.equal(out.status, 200);
      assert.equal(out.body.deletedCount, 50);
    });

    test("400 when ids is missing, empty or not an array", async () => {
      for (const body of [{}, { ids: [] }, { ids: "abc" }, { ids: { $in: [] } }]) {
        assert.equal((await call(bulkDeleteIncompleteProfiles, { body })).status, 400, JSON.stringify(body));
      }
    });

    test("only invalid or unknown ids: nothing deleted, nothing logged", async () => {
      await seed([{}]);
      const out = await call(bulkDeleteIncompleteProfiles, {
        body: { ids: ["bad", new mongoose.Types.ObjectId().toString()] },
      });
      assert.equal(out.status, 200);
      assert.equal(out.body.deletedCount, 0);
      assert.equal(await PendingRegistration.countDocuments(), 1);
      assert.equal(activity.length, 0);
    });
  });
});

describe("admin routes", () => {
  test("every incomplete-profiles route requires an admin token and the admin role; bulk-delete is above /:id", () => {
    const router = require("../routes/admin");
    const { verifyAdminToken, adminOnly } = require("../middleware/verifyToken");
    const layers = router.stack.filter((l) => l.route && l.route.path.startsWith("/incomplete-profiles"));
    const seen = layers.map((l) => `${Object.keys(l.route.methods)[0].toUpperCase()} ${l.route.path}`);
    assert.deepEqual(seen, [
      "GET /incomplete-profiles",
      "POST /incomplete-profiles/bulk-delete",
      "GET /incomplete-profiles/:id",
      "DELETE /incomplete-profiles/:id",
    ]);
    for (const layer of layers) {
      const handles = layer.route.stack.map((s) => s.handle);
      assert.equal(handles[0], verifyAdminToken);
      assert.equal(handles[1], adminOnly);
    }
  });
});
