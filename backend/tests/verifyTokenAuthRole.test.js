const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB only. No real email, no S3.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const Doctor = require("../models/Doctor");
const Session = require("../models/Session");
const User = require("../models/User");
const { signAccessToken, verifyToken, verifyAdminToken, verifyDoctorToken, adminOnly, doctorOnly } = require("../middleware/verifyToken");

let mongod, server, base, seq = 0;

const get = async (path, { cookies = {}, header, bearer } = {}) => {
  const cookie = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
  const res = await fetch(`${base}${path}`, {
    headers: { ...(cookie ? { cookie } : {}), ...(header ? { "X-Auth-Role": header } : {}), ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) },
  });
  let body = null;
  try { body = await res.json(); } catch { /* empty */ }
  return { status: res.status, body };
};

describe("verifyToken: X-Auth-Role only puts that role's own valid session first", () => {
  let admin, doctor, expiredDoctor;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express();
    app.use(cookieParser());
    app.get("/who", verifyToken, (req, res) => res.json({ role: req.user.role, id: req.user.id }));
    app.get("/admin-only", verifyAdminToken, adminOnly, (req, res) => res.json({ role: req.user.role }));
    app.get("/doctor-only", verifyDoctorToken, doctorOnly, (req, res) => res.json({ role: req.user.role }));
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    const adminUser = await User.create({ name: "admin", email: `admin-${++seq}@test.co`, password: "x", role: "admin" });
    const adminSession = await Session.create({ userId: String(adminUser._id), role: "admin", expiresAt: new Date(Date.now() + 3600e3) });
    admin = signAccessToken(adminUser, adminSession._id);
    const doctorUser = await Doctor.create({ name: "Asha Rao", email: `asha${++seq}@example.com`, password: "Passw0rd!x" });
    const doctorSession = await Session.create({ userId: String(doctorUser._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
    doctor = signAccessToken({ ...doctorUser.toObject(), role: "doctor" }, doctorSession._id);
    expiredDoctor = jwt.sign({ id: String(doctorUser._id), email: doctorUser.email, role: "doctor", sid: String(doctorSession._id) }, process.env.JWT_SECRET, { expiresIn: -60 });
  });
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  });

  test("admin and doctor cookies: header doctor gives the doctor, header admin the admin, no header the admin as before", async () => {
    const cookies = { adminToken: admin, doctorToken: doctor };
    assert.equal((await get("/who", { cookies, header: "doctor" })).body.role, "doctor");
    assert.equal((await get("/who", { cookies, header: "admin" })).body.role, "admin");
    assert.equal((await get("/who", { cookies })).body.role, "admin");
    assert.equal((await get("/who", { cookies, header: "DOCTOR" })).body.role, "doctor", "the header is not case sensitive");
  });

  test("header doctor without a doctor cookie, an unknown role, or an expired doctor token: today's order", async () => {
    assert.equal((await get("/who", { cookies: { adminToken: admin }, header: "doctor" })).body.role, "admin");
    assert.equal((await get("/who", { cookies: { adminToken: admin, doctorToken: doctor }, header: "wizard" })).body.role, "admin");
    assert.equal((await get("/who", { cookies: { adminToken: admin, doctorToken: expiredDoctor }, header: "doctor" })).body.role, "admin");
    assert.equal((await get("/who", { cookies: { doctorToken: expiredDoctor }, header: "doctor" })).status, 401, "an expired token is never made valid by the header");
  });

  test("the header cannot make a token valid: no token, or only a doctor token on the admin side", async () => {
    assert.equal((await get("/who", { header: "doctor" })).status, 401);
    assert.equal((await get("/who", { header: "admin", cookies: { doctorToken: doctor } })).body.role, "doctor", "asking for admin without an admin session gives the doctor's own session, not admin");
  });

  test("role middlewares are unchanged: a doctor is refused on admin routes and an admin on doctor-only routes", async () => {
    assert.equal((await get("/admin-only", { cookies: { doctorToken: doctor }, header: "admin" })).status, 401);
    assert.equal((await get("/admin-only", { cookies: { adminToken: admin, doctorToken: doctor }, header: "doctor" })).body.role, "admin");
    assert.equal((await get("/doctor-only", { cookies: { adminToken: admin }, header: "doctor" })).status, 401);
    assert.equal((await get("/doctor-only", { cookies: { adminToken: admin, doctorToken: doctor }, header: "admin" })).body.role, "doctor");
  });

  test("a doctor Bearer token alone is still accepted, as before", async () => {
    assert.equal((await get("/who", { bearer: doctor, header: "doctor" })).body.role, "doctor");
    assert.equal((await get("/who", { bearer: doctor })).body.role, "doctor");
  });
});
