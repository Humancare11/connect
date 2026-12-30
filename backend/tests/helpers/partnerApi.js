// Shared setup for the partner case tests: an in-memory MongoDB, the real partner and admin case routers over HTTP, and
// signed-in accounts. File links are only signed with placeholder keys; nothing is sent to S3, mail or any other service.
Object.assign(process.env, {
  JWT_SECRET: process.env.JWT_SECRET || "test-secret",
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used",
  AWS_S3_BUCKET: "test-placeholder-bucket",
  AWS_REGION: "us-east-1",
  AWS_ACCESS_KEY_ID: "test-placeholder",
  AWS_SECRET_ACCESS_KEY: "test-placeholder",
});
delete process.env.AWS_SESSION_TOKEN;
delete process.env.AWS_PROFILE;

const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

require("../../models/Appointment"); // the admin case routes populate it
require("../../models/Doctor");
const Partner = require("../../models/Partner");
const Session = require("../../models/Session");
const User = require("../../models/User");
const { signAccessToken } = require("../../middleware/verifyToken");

// The storage of these tests: files are kept in memory, with the details that the real upload code writes on them.
const files = new Map();
require("../../config/s3").s3Client.send = async (command) => {
  const { Key, Body, ContentType, Metadata } = command.input, name = command.constructor.name;
  if (name === "PutObjectCommand") { files.set(Key, { Body, ContentType, Metadata }); return {}; }
  const file = files.get(Key);
  if (!file) throw Object.assign(new Error("not there"), { name: "NotFound", $metadata: { httpStatusCode: 404 } });
  return { ...file, ContentLength: file.Body.length };
};
const keepFile = (key, user) => files.set(key, { Body: Buffer.from("x"), ContentType: "application/pdf", Metadata: { uploadedby: String(user._id), uploadedbyrole: user.role } });

// `directVideo` adds the existing Direct Video routes; `shared` is what server.js gives with app.set().
async function startPartnerApi({ directVideo = false, uploads = false, shared = {} } = {}) {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/partner", require("../../routes/partner"));
  app.use("/api/admin/partner-cases", require("../../routes/adminPartnerCases"));
  if (uploads) app.use("/api/upload", require("../../routes/upload"));
  if (directVideo) app.use("/api/direct-video-room", require("../../routes/directVideoRoom"));
  for (const [name, value] of Object.entries(shared)) app.set(name, value);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const creator = new mongoose.Types.ObjectId();
  let n = 0;

  async function signIn(fields) {
    n += 1;
    const user = await User.create({ email: `account${n}@x.example`, password: "x", ...fields });
    const session = await Session.create({ userId: String(user._id), role: user.role, expiresAt: new Date(Date.now() + 3600e3) });
    return { user, token: signAccessToken(user, session._id) };
  }

  return {
    files, keepFile, signIn,
    // A company with one signed-in partner account.
    async company(code, extra = {}) {
      const partner = await Partner.create({ partnerCode: code, companyName: `Co ${code}`, slug: code.toLowerCase(), status: "active", createdBy: creator, ...extra });
      return { partner, ...(await signIn({ name: `Partner ${code}`, role: "partner", partner: partner._id })) };
    },
    async staff(role) {
      return (await signIn({ name: "Sam Staffname", role })).token;
    },
    async call(method, path, { body, token } = {}) {
      const res = await fetch(`${base}${path}`, {
        method,
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: res.status, body: json, text, headers: res.headers };
    },
    async upload(path, form, token) {
      const res = await fetch(`${base}${path}`, { method: "POST", headers: { authorization: `Bearer ${token}` }, body: form });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: res.status, body: json, text };
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.disconnect();
      await mongod.stop();
    },
  };
}

module.exports = { startPartnerApi };
