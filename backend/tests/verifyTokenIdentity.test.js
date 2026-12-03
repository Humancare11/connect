const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
const { verifyToken, signAccessToken, validateDecodedSession } = require("../middleware/verifyToken");
const Session = require("../models/Session");

// Pins the behaviour of the app-wide verifyToken: which identity wins, and when it answers 401.
describe("verifyToken identity selection (unchanged behaviour)", () => {
  let mongod;
  const ids = {};
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    for (const k of ["admin", "doctor", "user", "partner", "emp"]) ids[k] = new mongoose.Types.ObjectId();
    await mongoose.connection.collection("users").insertMany([{ _id: ids.admin }, { _id: ids.user }, { _id: ids.partner }, { _id: ids.emp }]);
    await mongoose.connection.collection("doctors").insertOne({ _id: ids.doctor });
  });
  after(async () => { await mongoose.disconnect(); await mongod.stop(); });

  async function tok(id, role, { revoked = false, stale = false } = {}) {
    const sid = new mongoose.Types.ObjectId();
    await Session.collection.insertOne({
      _id: sid, userId: String(id), role,
      lastActivityAt: new Date(Date.now() - (stale ? 3600e3 : 0)), expiresAt: new Date(Date.now() + 3600e3),
      ...(revoked ? { revokedAt: new Date() } : {}),
    });
    return signAccessToken({ _id: id, email: "x@e.co", role }, sid);
  }
  async function run(req) {
    const out = {};
    const res = { status(c) { out.status = c; return this; }, json(b) { out.body = b; return this; } };
    await verifyToken({ headers: {}, originalUrl: "/x", get() {}, ip: "1.1.1.1", ...req }, res, () => { out.next = true; });
    return out;
  }
  const who = (req) => run(req).then((o) => (o.next ? null : o));

  test("priority: admin > doctor > user > employeeadmin > partner > bearer", async () => {
    const a = await tok(ids.admin, "admin"), d = await tok(ids.doctor, "doctor"), u = await tok(ids.user, "user");
    const e = await tok(ids.emp, "employeeadmin"), p = await tok(ids.partner, "partner");
    const pick = async (cookies, headers = {}) => { const req = { cookies, headers }; let got; const res = { status() { return this; }, json() { return this; } }; await verifyToken(req, res, () => { got = req.user; }); return got && got.role; };
    assert.equal(await pick({ adminToken: a, doctorToken: d, userToken: u }), "admin");
    assert.equal(await pick({ doctorToken: d, userToken: u }), "doctor");
    assert.equal(await pick({ userToken: u, employeeAdminToken: e, partnerToken: p }), "user");
    assert.equal(await pick({ employeeAdminToken: e, partnerToken: p }), "employeeadmin");
    assert.equal(await pick({ partnerToken: p }), "partner");
    assert.equal(await pick({}, { authorization: `Bearer ${u}` }), "user");
  });

  test("a bad higher-priority cookie falls through to the next valid one (as before)", async () => {
    const u = await tok(ids.user, "user");
    const badDoctor = await tok(ids.doctor, "doctor", { revoked: true });
    let got; const req = { cookies: { doctorToken: badDoctor, userToken: u }, headers: {} };
    await verifyToken(req, { status() { return this; }, json() { return this; } }, () => { got = req.user; });
    assert.equal(got.role, "user");
  });

  test("401 behaviour: no token, forged, revoked, inactive, wrong secret", async () => {
    assert.equal((await who({ cookies: {} })).status, 401);
    assert.match((await who({ cookies: {} })).body.msg, /No token provided/);
    const forged = jwt.sign({ id: String(ids.user), role: "user", sid: "x" }, "other");
    assert.equal((await who({ cookies: { userToken: forged } })).status, 401);
    assert.equal((await who({ cookies: { userToken: await tok(ids.user, "user", { revoked: true }) } })).status, 401);
    assert.equal((await who({ cookies: { userToken: await tok(ids.user, "user", { stale: true }) } })).status, 401);
    const refresh = jwt.sign({ id: String(ids.user), role: "user", sid: "x", type: "refresh" }, process.env.JWT_SECRET);
    assert.match((await who({ cookies: { userToken: refresh } })).body.msg, /Invalid, expired/);
  });

  test("validateDecodedSession is the same function verifyToken uses", async () => {
    assert.equal(typeof validateDecodedSession, "function");
    assert.equal(await validateDecodedSession({ id: String(ids.user), role: "user", sid: String(new mongoose.Types.ObjectId()) }), false);
  });
});

// Fewer round trips per request (a database far away makes each one cost ~200 ms): same answers, fewer waits.
describe("session checks cost fewer database round trips (same answers)", () => {
  const User = require("../models/User");
  const RevokedToken = require("../models/RevokedToken");
  const { collectParticipantIdentities } = require("../utils/participantIdentity");
  let mongod;
  before(async () => { mongod = await MongoMemoryServer.create(); await mongoose.connect(mongod.getUri()); });
  after(async () => { await mongoose.disconnect(); await mongod.stop(); });

  test("the three reads of validateDecodedSession start together (they wait for the slowest, not for the sum)", async () => {
    const uid = new mongoose.Types.ObjectId(), sid = new mongoose.Types.ObjectId();
    await mongoose.connection.collection("users").insertOne({ _id: uid });
    await Session.collection.insertOne({ _id: sid, userId: String(uid), role: "user", lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 3600e3) });
    const started = [];
    const wrap = (model, name, fn) => { const orig = model[name]; model[name] = function (...a) { started.push(model.modelName + "." + name); const q = orig.apply(this, a); return fn ? fn(q) : q; }; return () => { model[name] = orig; }; };
    const undo = [wrap(Session, "findById"), wrap(RevokedToken, "exists"), wrap(User, "findById")];
    try {
      const p = validateDecodedSession({ sid: String(sid), id: String(uid), role: "user" });
      assert.deepEqual(started.sort(), ["RevokedToken.exists", "Session.findById", "User.findById"], "all three were started before any of them was awaited");
      assert.equal(await p, true);
    } finally { undo.forEach((u) => u()); }
  });

  test("same answers as before: unknown session, revoked session, revoked token, disabled account, wrong person, wrong role", async () => {
    const uid = new mongoose.Types.ObjectId(), did = new mongoose.Types.ObjectId();
    await mongoose.connection.collection("users").insertOne({ _id: uid, accountDisabled: false });
    await mongoose.connection.collection("doctors").insertOne({ _id: did, accountDisabled: true });
    const mk = async (userId, role, extra = {}) => { const sid = new mongoose.Types.ObjectId(); await Session.collection.insertOne({ _id: sid, userId: String(userId), role, lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 3600e3), ...extra }); return { sid: String(sid), id: String(userId), role }; };
    assert.equal(await validateDecodedSession(await mk(uid, "user")), true);
    assert.equal(await validateDecodedSession({ sid: String(new mongoose.Types.ObjectId()), id: String(uid), role: "user" }), false, "unknown session");
    assert.equal(await validateDecodedSession(await mk(uid, "user", { revokedAt: new Date() })), false, "revoked session");
    const withRevokedToken = await mk(uid, "user");
    await RevokedToken.collection.insertOne({ sessionId: withRevokedToken.sid, userId: String(uid), expiresAt: new Date(Date.now() + 3600e3) });
    assert.equal(await validateDecodedSession(withRevokedToken), false, "revoked token");
    assert.equal(await validateDecodedSession(await mk(did, "doctor")), false, "disabled doctor");
    assert.equal(await validateDecodedSession({ ...(await mk(uid, "user")), id: String(did) }), false, "session of someone else");
    assert.equal(await validateDecodedSession({ ...(await mk(uid, "user")), role: "doctor" }), false, "wrong role");
  });

  test("the login verifyToken just checked is not checked again; another login in the browser still is, and the order is kept", async () => {
    const jwtLib = require("jsonwebtoken");
    const mkTok = (id, role, sid) => jwtLib.sign({ id: String(id), role, sid: String(sid), email: "x@e.co" }, process.env.JWT_SECRET);
    const u = new mongoose.Types.ObjectId(), d = new mongoose.Types.ObjectId(), su = new mongoose.Types.ObjectId(), sd = new mongoose.Types.ObjectId();
    const calls = [];
    const validate = async (decoded) => { calls.push(decoded.role); await new Promise((r) => setTimeout(r, 20)); return true; };
    const doctorTok = mkTok(d, "doctor", sd), userTok = mkTok(u, "user", su);
    const req = { user: jwtLib.decode(doctorTok), cookies: { doctorToken: doctorTok, userToken: userTok } };
    const ids = await collectParticipantIdentities(req, validate);
    assert.deepEqual(calls, ["user"], "only the other login is checked");
    assert.deepEqual(ids.map((i) => i.role), ["doctor", "user"]);
    const start = Date.now();
    calls.length = 0;
    const both = await collectParticipantIdentities({ user: null, cookies: { doctorToken: doctorTok, userToken: userTok } }, validate);
    assert.deepEqual(both.map((i) => i.role), ["user", "doctor"], "the cookie order, not the finishing order");
    assert.ok(Date.now() - start < 38, "the two checks ran together");
    const bad = await collectParticipantIdentities({ user: null, cookies: { doctorToken: doctorTok, userToken: userTok } }, async (x) => x.role === "user");
    assert.deepEqual(bad.map((i) => i.role), ["user"], "a login that does not validate is left out");
  });
});
