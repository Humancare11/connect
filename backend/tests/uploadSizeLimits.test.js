const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB; placeholder S3 settings. Signing a URL is done offline: nothing is sent to S3,
// and every request below is refused before anything would be stored.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.AWS_ACCESS_KEY_ID = "test-placeholder";
process.env.AWS_SECRET_ACCESS_KEY = "test-placeholder";
process.env.AWS_REGION = "us-east-1";
process.env.AWS_S3_BUCKET = "test-placeholder-bucket";

const Doctor = require("../models/Doctor");
const Session = require("../models/Session");
const { signAccessToken } = require("../middleware/verifyToken");
const { createS3PresignedPutUrl } = require("../utils/s3PresignedUrl");

const MB = 1024 * 1024;
// A real JPEG / PDF start, so the content check passes and the size rule is what decides.
const JPEG_HEAD = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PDF_HEAD = Buffer.from("%PDF-1.4\n");
const fileOf = (head, bytes) => Buffer.concat([head, Buffer.alloc(bytes - head.length, 0x20)]);

describe("upload size limits: photo 5 MB, documents 10 MB", () => {
  let mongod, server, base, token;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const doctor = await Doctor.create({ name: "Size Test", email: "size@example.com", password: "Passw0rd!x" });
    const session = await Session.create({ userId: String(doctor._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
    token = signAccessToken({ _id: doctor._id, id: doctor._id, email: doctor.email, role: "doctor" }, session._id);
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/upload", require("../routes/upload"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });

  const presign = async (body) => {
    const res = await fetch(`${base}/api/upload/presign`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const direct = async (name, type, buffer, purpose) => {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type }), name);
    form.append("purpose", purpose);
    const res = await fetch(`${base}/api/upload`, { method: "POST", headers: { authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };

  test("presign: a photo over 5 MB and a document over 10 MB are refused", async () => {
    const photo = await presign({ originalName: "me.jpg", contentType: "image/jpeg", size: 5 * MB + 1, purpose: "profilePhoto" });
    assert.equal(photo.status, 400);
    assert.match(photo.body.msg, /5 MB or smaller/);
    const doc = await presign({ originalName: "licence.pdf", contentType: "application/pdf", size: 10 * MB + 1, purpose: "document" });
    assert.equal(doc.status, 400);
    assert.match(doc.body.msg, /10 MB/);
    const wrongType = await presign({ originalName: "licence.png", contentType: "image/png", size: 1000, purpose: "document" });
    assert.equal(wrongType.status, 400);
    assert.equal((await presign({ originalName: "x.pdf", contentType: "application/pdf", size: 0, purpose: "document" })).status, 400);
  });

  test("presign: within the limit, the URL is signed for exactly the declared size", async () => {
    for (const [body, size] of [
      [{ originalName: "me.jpg", contentType: "image/jpeg", purpose: "profilePhoto" }, 5 * MB],
      [{ originalName: "licence.pdf", contentType: "application/pdf", purpose: "document" }, 10 * MB],
    ]) {
      const res = await presign({ ...body, size });
      assert.equal(res.status, 200, JSON.stringify(res.body));
      const url = new URL(res.body.uploadUrl);
      // S3 refuses a PUT whose Content-Length differs from a signed one.
      assert.match(url.searchParams.get("X-Amz-SignedHeaders"), /(^|;)content-length(;|$)/);
    }
  });

  test("signed length: different sizes give different signatures; no length keeps the old behaviour", async () => {
    const a = new URL((await createS3PresignedPutUrl("doctors/x/a.pdf", { contentType: "application/pdf", contentLength: 1000 })).url);
    const b = new URL((await createS3PresignedPutUrl("doctors/x/a.pdf", { contentType: "application/pdf", contentLength: 1001 })).url);
    assert.notEqual(a.searchParams.get("X-Amz-Signature"), b.searchParams.get("X-Amz-Signature"));
    const none = new URL((await createS3PresignedPutUrl("doctors/x/a.pdf", { contentType: "application/pdf" })).url);
    assert.doesNotMatch(none.searchParams.get("X-Amz-SignedHeaders"), /content-length/);
  });

  test("direct upload (fallback): the real file size is checked, before anything is stored", async () => {
    const photo = await direct("me.jpg", "image/jpeg", fileOf(JPEG_HEAD, 5 * MB + 10), "profilePhoto");
    assert.equal(photo.status, 400);
    assert.match(photo.body.msg, /5 MB or smaller/);
    const doc = await direct("licence.pdf", "application/pdf", fileOf(PDF_HEAD, 10 * MB + 10), "document");
    // Over the 10 MB multer limit: the upload router's own error handler answers 400.
    assert.equal(doc.status, 400);
    assert.match(doc.body.msg, /too large/i);
  });

  test("an empty (0-byte) file gets its own message on both paths, not \"too large\"", async () => {
    const signed = await presign({ originalName: "licence.pdf", contentType: "application/pdf", size: 0, purpose: "document" });
    assert.equal(signed.status, 400);
    assert.equal(signed.body.msg, "The file is empty. Please choose another file.");
    const uploaded = await direct("licence.pdf", "application/pdf", Buffer.alloc(0), "document");
    assert.equal(uploaded.status, 400);
    assert.equal(uploaded.body.msg, "The file is empty. Please choose another file.");
    // A missing size is still refused as before.
    assert.equal((await presign({ originalName: "licence.pdf", contentType: "application/pdf", purpose: "document" })).status, 400);
  });
});
