// The standard partner portal (login, /api/partner/*) is closed to an account whose company is a white label company:
// those have their own read-only login. A standard company is unaffected.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";

const User = require("../models/User");
const Partner = require("../models/Partner");
const PartnerCase = require("../models/PartnerCase");
const Session = require("../models/Session");

const PASSWORD = "Passw0rd!x";
let mongod, server, base, creator;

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

const makeCompany = (code, extra = {}) =>
  Partner.create({ partnerCode: code, companyName: `Co ${code}`, slug: code.toLowerCase(), status: "active", createdBy: creator, ...extra });
const makeLogin = async (company, email) =>
  User.create({ name: "Pat", email, password: await bcrypt.hash(PASSWORD, 10), role: "partner", partner: company._id });
const login = (email) => call("POST", "/api/auth/partner-login", { body: { email, password: PASSWORD } });

describe("the partner portal and white label companies", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/auth", require("../routes/auth"));
    app.use("/api/partner", require("../routes/partner"));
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
    await Promise.all([User.deleteMany({}), Partner.deleteMany({}), PartnerCase.deleteMany({}), Session.deleteMany({})]);
    creator = new mongoose.Types.ObjectId();
  });

  test("a standard partner still logs in and reads its dashboard and cases", async () => {
    const co = await makeCompany("STD-1", { kind: "standard" });
    await makeLogin(co, "std@x.example");
    const res = await login("std@x.example");
    assert.equal(res.status, 200);
    assert.equal((await call("GET", "/api/partner/dashboard", { token: res.body.accessToken })).status, 200);
    assert.equal((await call("GET", "/api/partner/cases", { token: res.body.accessToken })).status, 200);
  });

  test("a company saved before kind existed (no kind, no whiteLabel) is standard", async () => {
    const co = await makeCompany("OLD-1");
    await makeLogin(co, "old@x.example");
    assert.equal((await login("old@x.example")).status, 200);
  });

  test("a white label company's login is refused, with no session or cookie", async () => {
    const co = await makeCompany("WL-1", { kind: "white-label", whiteLabel: { enabled: true, status: "test" } });
    await makeLogin(co, "wl@x.example");
    const res = await fetch(`${base}/api/auth/partner-login`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "wl@x.example", password: PASSWORD }),
    });
    assert.equal(res.status, 403);
    assert.match((await res.json()).msg, /white label company login/);
    assert.equal(res.headers.get("set-cookie"), null);
    assert.equal(await Session.countDocuments({}), 0);
  });

  test("an old login with no kind but a whiteLabel object (the \"test\" company) is refused too", async () => {
    const co = await makeCompany("WL-2", { whiteLabel: { enabled: true, status: "test" } });
    await makeLogin(co, "legacy@x.example");
    assert.equal((await login("legacy@x.example")).status, 403);
  });

  test("a wrong password gives the normal 401, not a hint that the company is white label", async () => {
    const co = await makeCompany("WL-3", { kind: "white-label", whiteLabel: { enabled: true, status: "test" } });
    await makeLogin(co, "wl3@x.example");
    const res = await call("POST", "/api/auth/partner-login", { body: { email: "wl3@x.example", password: "Wrong-password1" } });
    assert.equal(res.status, 401);
  });

  test("a session that already exists stops working the moment the company is white label", async () => {
    const co = await makeCompany("STD-2", { kind: "standard" });
    await makeLogin(co, "later@x.example");
    const res = await login("later@x.example");
    assert.equal(res.status, 200);
    const token = res.body.accessToken;
    assert.equal((await call("GET", "/api/partner/cases", { token })).status, 200);
    // The company is moved to white label (here directly in the data; the API cannot convert a kind).
    await Partner.collection.updateOne({ _id: co._id }, { $set: { whiteLabel: { enabled: true, status: "test" } }, $unset: { kind: "" } });
    for (const [method, path, body] of [
      ["GET", "/api/partner/dashboard"], ["GET", "/api/partner/cases"], ["GET", `/api/partner/cases/${new mongoose.Types.ObjectId()}`],
      ["POST", "/api/partner/cases", { serviceType: "teleconsultation", patient: { name: "X" } }], ["GET", "/api/partner/invoices"],
    ]) {
      assert.equal((await call(method, path, { token, body })).status, 403, `${method} ${path}`);
    }
    assert.equal(await PartnerCase.countDocuments({}), 0, "nothing was created");
    assert.equal((await call("GET", "/api/auth/partner-me", { token })).status, 403);
  });
});
