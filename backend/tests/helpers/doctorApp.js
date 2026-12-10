// The real auth, doctor, admin, ticket and upload routes on an in-memory MongoDB, for the security tests.
// No email, S3 or other network call leaves the process: mail is captured and everything else is refused.
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-1234";
process.env.STRIPE_SECRET_KEY = "sk_test_dummy_not_used";
process.env.AWS_S3_BUCKET = "test-bucket";
process.env.AWS_REGION = "us-east-1";
process.env.AWS_ACCESS_KEY_ID = "test";
process.env.AWS_SECRET_ACCESS_KEY = "test";
Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: "1", SMTP_USER: "test", SMTP_PASS: "test", EMAIL_USER: "test@example.com" });

const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const mails = [];
require("nodemailer").createTransport = () => ({ sendMail: async (mail) => { mails.push(mail); return {}; } });
const { s3Client } = require("../../config/s3");
s3Client.send = async () => { throw new Error("S3 is not available in tests"); };

// Outside calls: a test may answer one by setting app.outside.
const realFetch = global.fetch;

const Doctor = require("../../models/Doctor");
const Enrollment = require("../../models/Enrollment");
const User = require("../../models/User");
const Session = require("../../models/Session");
const { signAccessToken } = require("../../middleware/verifyToken");

const PASSWORD = "Passw0rd!x";

function createDoctorApp() {
  let mongod, server, base;
  let seq = 0;
  const app = { mails, PASSWORD, outside: null };

  global.fetch = async (url, options) => {
    if (base && String(url).startsWith(base)) return realFetch(url, options);
    if (app.outside) return app.outside(String(url), options);
    throw new Error(`Network is not available in tests: ${url}`);
  };

  app.start = async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([Doctor.init(), User.init(), Enrollment.init()]);
    const api = express();
    api.use(express.json());
    api.use(cookieParser());
    api.use("/api/auth", require("../../routes/auth"));
    api.use("/api/admin", require("../../routes/admin"));
    api.use("/api/doctor", require("../../routes/doctorAuth"));
    api.use("/api/tickets", require("../../routes/tickets"));
    api.use("/api/upload", require("../../routes/upload"));
    server = http.createServer(api);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  };
  Object.defineProperty(app, "url", { get: () => base });
  app.stop = async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
    global.fetch = realFetch;
  };

  app.call = async (method, path, { body, token, cookie } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, body: json, cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
  };

  app.email = (name = "person") => `${name}${++seq}@example.com`;
  const tokenFor = async (account, role) => {
    const session = await Session.create({
      userId: String(account._id), role, lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 3_600_000),
    });
    return signAccessToken({ _id: account._id, email: account.email, role }, session._id);
  };
  app.doctor = async (enrollment = {}) => {
    const doctor = await Doctor.create({ name: "Jane Roe", email: app.email("doctor"), password: PASSWORD });
    const record = await Enrollment.create({ doctorId: doctor._id, firstName: "Jane", surname: "Roe", email: doctor.email, ...enrollment });
    return { id: String(doctor._id), enrollmentId: String(record._id), email: doctor.email, token: await tokenFor(doctor, "doctor") };
  };
  app.user = async (role = "user", fields = {}) => {
    const user = await User.create({
      name: `Test ${role}`, email: app.email(role), role, mobile: "+919876543210",
      password: await require("bcryptjs").hash(PASSWORD, 4), ...fields,
    });
    return { id: String(user._id), email: user.email, token: await tokenFor(user, role) };
  };
  app.record = (doctor) => Enrollment.findOne({ doctorId: doctor.id }).lean();
  // The six-digit code in the newest email to this address.
  app.codeFor = (email) => {
    const mail = mails.findLast((m) => m.to === email);
    return /\b(\d{6})\b/.exec(String(mail?.html || "").replace(/#[0-9a-f]{6}\b/gi, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " "))?.[1];
  };
  return app;
}

module.exports = { createDoctorApp };
