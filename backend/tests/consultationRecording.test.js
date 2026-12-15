// Consultation recording with a real (in-memory) database: who may record, how pieces become one file, what happens
// when the browser goes away, admin playback, and retention. S3 is an in-memory fake.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { installFakeS3 } = require("./helpers/fakeRecordingS3");

const fake = installFakeS3();
// Signed links need a real S3 client; the link itself is not what is under test here.
const presignerFile = require.resolve("@aws-sdk/s3-request-presigner");
require.cache[presignerFile] = {
  id: presignerFile,
  filename: presignerFile,
  loaded: true,
  exports: { getSignedUrl: async (_client, command) => `https://signed.example/${command.input.Key}` },
};

process.env.CONSULTATION_RECORDING_ENABLED = "true";

const Appointment = require("../models/Appointment");
const DirectVideoRoom = require("../models/DirectVideoRoom");
const ConsultationRecording = require("../models/ConsultationRecording");
const RetentionPolicy = require("../models/RetentionPolicy");
const service = require("../services/consultationRecording/recordingService");
const ctrl = require("../controllers/consultationRecordingController");
const { signSessionToken } = require("../utils/directSessionToken");
const { runRetentionCleanup } = require("../jobs/retentionJobs");
const { runConsultationRecordingJob } = require("../jobs/consultationRecordingJob");

const oid = () => new mongoose.Types.ObjectId();
const ROOM = "a1b2c3d4e5f6a7b8c9d0";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs the background job until no part is waiting to be joined. finish also starts a join right away, and the job
// skips while that one runs, so it is run a few times.
async function drain(opts) {
  for (let i = 0; i < 40; i += 1) {
    await runConsultationRecordingJob(opts);
    const busy = await ConsultationRecording.exists({ "segments.status": { $in: ["pending_assembly", "assembling"] } });
    if (!busy) return;
    await wait(25);
  }
  throw new Error("recordings never settled");
}

describe("consultation recording", () => {
  let mongod, server, base, doctorId, patientId, appt;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await ConsultationRecording.init();

    // The real controller behind a stand-in login: x-test-doctor / x-test-admin set req.user.
    const app = express();
    const asDoctor = (req, res, next) => {
      const id = req.get("x-test-doctor");
      if (!id) return res.status(401).json({ msg: "login" });
      req.user = { id, role: "doctor" };
      next();
    };
    const asAdmin = (req, res, next) => {
      if (!req.get("x-test-admin")) return res.status(403).json({ msg: "Admins only" });
      req.user = { id: "admin-1", role: "admin" };
      next();
    };
    const raw = express.raw({ type: "application/octet-stream", limit: 4 * 1024 * 1024 });
    app.use(express.json());
    app.get("/settings", ctrl.getSettings);
    for (const [prefix, kind, auth] of [["/doctor/appointment", "appointment", [asDoctor]], ["/direct", "direct", []]]) {
      app.post(`${prefix}/:refId/segments`, ...auth, ctrl.startSegment(kind));
      app.post(`${prefix}/:refId/segments/:segmentNo/chunks/:seq`, ...auth, raw, ctrl.uploadChunk(kind));
      app.post(`${prefix}/:refId/segments/:segmentNo/finish`, ...auth, ctrl.finishSegment(kind));
    }
    app.get("/admin/:kind/:refId", asAdmin, (req, res) => ctrl.adminList(req.params.kind)(req, res));
    app.get("/admin/:kind/:refId/segments/:segmentNo/link", asAdmin, (req, res) => ctrl.adminLink(req.params.kind)(req, res));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Appointment.deleteMany({}),
      DirectVideoRoom.deleteMany({}),
      ConsultationRecording.deleteMany({}),
      RetentionPolicy.deleteMany({}),
    ]);
    fake.state.objects.clear();
    fake.state.failGetKeys.clear();
    doctorId = oid();
    patientId = oid();
    appt = await Appointment.create({ patientId, doctorId, date: "2026-12-16", time: "10:00 AM", status: "confirmed" });
    process.env.CONSULTATION_RECORDING_ENABLED = "true";
  });

  const post = (url, { doctor, session, body, json } = {}) =>
    fetch(`${base}${url}`, {
      method: "POST",
      headers: {
        ...(doctor ? { "x-test-doctor": String(doctor) } : {}),
        ...(session ? { "x-direct-session": session } : {}),
        ...(json ? { "content-type": "application/json" } : { "content-type": "application/octet-stream" }),
      },
      body: json ? JSON.stringify(json) : body,
    });
  const start = (doctor, ref = appt._id) =>
    post(`/doctor/appointment/${ref}/segments`, { doctor, json: { mimeType: "video/webm;codecs=vp8,opus" } });
  const chunk = (doctor, no, seq, data, ref = appt._id) =>
    post(`/doctor/appointment/${ref}/segments/${no}/chunks/${seq}`, { doctor, body: data });
  const finish = (doctor, no, ref = appt._id) => post(`/doctor/appointment/${ref}/segments/${no}/finish`, { doctor, json: {} });

  async function directRoom(overrides = {}) {
    const sessionId = "sess-doctor-1";
    await DirectVideoRoom.create({
      roomId: ROOM,
      createdBy: oid(),
      status: "active",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      doctorSession: { sessionId, guestId: "g1", startedAt: new Date() },
      patientSession: { sessionId: "sess-patient-1", guestId: "g2", startedAt: new Date() },
      ...overrides,
    });
    return {
      doctorToken: signSessionToken({ roomId: ROOM, role: "doctor", sessionId }),
      patientToken: signSessionToken({ roomId: ROOM, role: "patient", sessionId: "sess-patient-1" }),
    };
  }

  test("recording switched off: the doctor is told not to record and nothing is stored", async () => {
    process.env.CONSULTATION_RECORDING_ENABLED = "false";
    const res = await start(doctorId);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { enabled: false });
    assert.equal(await ConsultationRecording.countDocuments(), 0);
    const settings = await (await fetch(`${base}/settings`)).json();
    assert.deepEqual(settings, { enabled: false, notice: false });
  });

  test("the booking's doctor records; pieces are joined in order into one file and then removed", async () => {
    const res = await start(doctorId);
    assert.equal(res.status, 201);
    const { segmentNo, notice } = await res.json();
    assert.equal(segmentNo, 1);
    assert.equal(notice, true);

    // Sent out of order, and piece 1 twice (a retry): the file is still 0, 1, 2.
    assert.equal((await chunk(doctorId, 1, 2, Buffer.from("CC"))).status, 200);
    assert.equal((await chunk(doctorId, 1, 0, Buffer.from("AA"))).status, 200);
    assert.equal((await chunk(doctorId, 1, 1, Buffer.from("BB"))).status, 200);
    assert.equal((await chunk(doctorId, 1, 1, Buffer.from("BB"))).status, 200);
    assert.equal((await finish(doctorId, 1)).status, 200);

    await drain();
    const doc = await ConsultationRecording.findOne({ kind: "appointment", refId: String(appt._id) }).lean();
    const seg = doc.segments[0];
    assert.equal(seg.status, "ready");
    assert.equal(seg.finalKey, `recordings/appointment/${appt._id}/part-1.webm`);
    assert.equal(fake.state.objects.get(seg.finalKey).toString(), "AABBCC");
    assert.equal(seg.finalBytes, 6);
    const left = [...fake.state.objects.keys()].filter((k) => k.includes("/chunk-"));
    assert.deepEqual(left, []);

    // A closed part takes no more pieces.
    assert.equal((await chunk(doctorId, 1, 3, Buffer.from("DD"))).status, 409);
  });

  test("a second start (refresh, reconnect) opens part 2 and keeps part 1", async () => {
    await start(doctorId);
    const second = await (await start(doctorId)).json();
    assert.equal(second.segmentNo, 2);
    const doc = await ConsultationRecording.findOne().lean();
    assert.deepEqual(doc.segments.map((s) => s.no), [1, 2]);
  });

  test("another doctor, a missing login, an unconfirmed or finished booking cannot start a recording", async () => {
    assert.equal((await start(oid())).status, 403);
    assert.equal((await start(null)).status, 401);
    const pending = await Appointment.create({ patientId, doctorId, date: "2026-12-16", time: "11:00 AM", status: "pending" });
    assert.equal((await start(doctorId, pending._id)).status, 403);
    const done = await Appointment.create({ patientId, doctorId, date: "2026-12-16", time: "12:00 PM", status: "completed" });
    assert.equal((await start(doctorId, done._id)).status, 403);
    assert.equal((await start(doctorId, "not-an-id")).status, 400);
    assert.equal(await ConsultationRecording.countDocuments(), 0);
  });

  test("the last pieces still arrive after the doctor marks the booking complete", async () => {
    await start(doctorId);
    await Appointment.updateOne({ _id: appt._id }, { $set: { status: "complete" } });
    assert.equal((await chunk(doctorId, 1, 0, Buffer.from("AA"))).status, 200);
    assert.equal((await finish(doctorId, 1)).status, 200);
    // But nobody else's pieces.
    assert.equal((await chunk(oid(), 1, 1, Buffer.from("XX"))).status, 403);
  });

  test("bad piece numbers, empty pieces and unknown formats are refused", async () => {
    await start(doctorId);
    assert.equal((await chunk(doctorId, 1, -1, Buffer.from("A"))).status, 400);
    assert.equal((await chunk(doctorId, 1, "x", Buffer.from("A"))).status, 400);
    assert.equal((await chunk(doctorId, 0, 0, Buffer.from("A"))).status, 400);
    assert.equal((await chunk(doctorId, 1, 0, Buffer.alloc(0))).status, 400);
    assert.equal((await chunk(doctorId, 9, 0, Buffer.from("A"))).status, 409);
    const bad = await post(`/doctor/appointment/${appt._id}/segments`, { doctor: doctorId, json: { mimeType: "text/html" } });
    assert.equal(bad.status, 400);
  });

  test("a part whose browser went away is closed after the idle time and still becomes a file", async () => {
    await start(doctorId);
    await chunk(doctorId, 1, 0, Buffer.from("AA"));
    // Nothing happens while it is fresh.
    let result = await runConsultationRecordingJob();
    assert.equal(result.closed, 0);
    // Six minutes later the part is closed and joined.
    result = await runConsultationRecordingJob({ now: Date.now() + 6 * 60 * 1000 });
    assert.equal(result.closed, 1);
    await drain();
    const seg = (await ConsultationRecording.findOne().lean()).segments[0];
    assert.equal(seg.status, "ready");
    assert.equal(seg.endReason, "idle");
  });

  test("a part with no pieces ends as empty; a failing join is retried, then marked failed", async () => {
    await start(doctorId);
    await finish(doctorId, 1);
    await drain();
    assert.equal((await ConsultationRecording.findOne().lean()).segments[0].status, "empty");

    await start(doctorId);
    await chunk(doctorId, 2, 0, Buffer.from("AA"));
    fake.state.failGetKeys.add(`recordings/appointment/${appt._id}/seg-2/chunk-000000`);
    await finish(doctorId, 2);
    await drain();
    const seg = (await ConsultationRecording.findOne().lean()).segments.find((s) => s.no === 2);
    assert.equal(seg.status, "failed");
    assert.equal(seg.assemblyAttempts, 3);
    // The pieces are kept, so nothing recorded is lost.
    assert.equal(fake.state.objects.has(`recordings/appointment/${appt._id}/seg-2/chunk-000000`), true);
  });

  test("direct call: only the device holding the doctor seat records", async () => {
    const { doctorToken, patientToken } = await directRoom();
    const startDirect = (session) =>
      post(`/direct/${ROOM}/segments`, { session, json: { mimeType: "video/mp4" } });
    assert.equal((await startDirect(patientToken)).status, 403);
    assert.equal((await startDirect("")).status, 403);
    assert.equal((await startDirect(signSessionToken({ roomId: ROOM, role: "doctor", sessionId: "old" }))).status, 403);
    const ok = await startDirect(doctorToken);
    assert.equal(ok.status, 201);
    assert.equal((await ok.json()).segmentNo, 1);
    assert.equal((await post(`/direct/${ROOM}/segments/1/chunks/0`, { session: doctorToken, body: Buffer.from("MP4") })).status, 200);
    assert.equal((await post(`/direct/${ROOM}/segments/1/chunks/1`, { session: patientToken, body: Buffer.from("X") })).status, 403);
    assert.equal((await post(`/direct/${ROOM}/segments/1/finish`, { session: doctorToken, json: {} })).status, 200);
    await drain();
    const seg = (await ConsultationRecording.findOne({ kind: "direct" }).lean()).segments[0];
    assert.equal(seg.finalKey, `recordings/direct/${ROOM}/part-1.mp4`);
  });

  test("direct call: a closed or expired meeting cannot start a recording", async () => {
    const { doctorToken } = await directRoom({ status: "closed" });
    const res = await post(`/direct/${ROOM}/segments`, { session: doctorToken, json: { mimeType: "video/webm" } });
    assert.equal(res.status, 403);
  });

  test("admin sees the parts and gets a short signed link; each opening is logged", async () => {
    await start(doctorId);
    await chunk(doctorId, 1, 0, Buffer.from("AA"));
    await finish(doctorId, 1);
    await drain();

    assert.equal((await fetch(`${base}/admin/appointment/${appt._id}`)).status, 403);
    const list = await (await fetch(`${base}/admin/appointment/${appt._id}`, { headers: { "x-test-admin": "1" } })).json();
    assert.equal(list.segments.length, 1);
    assert.equal(list.segments[0].status, "ready");
    assert.equal(list.segments[0].bytes, 2);

    const link = await (await fetch(`${base}/admin/appointment/${appt._id}/segments/1/link?download=1`, { headers: { "x-test-admin": "1" } })).json();
    assert.equal(link.url, `https://signed.example/recordings/appointment/${appt._id}/part-1.webm`);
    assert.equal(link.expiresIn, 300);
    const doc = await ConsultationRecording.findOne().lean();
    assert.equal(doc.views.length, 1);
    assert.equal(doc.views[0].download, true);

    const missing = await fetch(`${base}/admin/appointment/${appt._id}/segments/7/link`, { headers: { "x-test-admin": "1" } });
    assert.equal(missing.status, 404);
  });

  test("retention removes old recordings and their files, and keeps new ones", async () => {
    await start(doctorId);
    await chunk(doctorId, 1, 0, Buffer.from("AA"));
    await finish(doctorId, 1);
    await drain();
    const other = await Appointment.create({ patientId, doctorId, date: "2026-12-16", time: "1:00 PM", status: "confirmed" });
    await start(doctorId, other._id);
    await ConsultationRecording.collection.updateOne(
      { refId: String(appt._id) },
      { $set: { createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000) } },
    );
    await RetentionPolicy.create({ key: "callRecordings", label: "Consultation call recordings", retentionDays: 30, enabled: true });

    const result = await runRetentionCleanup();
    assert.equal(result.deleted.callRecordings, 1);
    assert.equal(await ConsultationRecording.countDocuments({ refId: String(appt._id) }), 0);
    assert.equal(await ConsultationRecording.countDocuments({ refId: String(other._id) }), 1);
    const left = [...fake.state.objects.keys()].filter((k) => k.includes(String(appt._id)));
    assert.deepEqual(left, []);
  });

  test("service: finishing twice is harmless", async () => {
    const { segmentNo } = await service.startSegment({ kind: "direct", refId: ROOM, mimeType: "video/webm" });
    const first = await service.finishSegment({ kind: "direct", refId: ROOM, segmentNo });
    const second = await service.finishSegment({ kind: "direct", refId: ROOM, segmentNo });
    assert.equal(first.closed, true);
    assert.equal(second.closed, false);
    // Let the background join finish before the database closes.
    await drain();
  });
});
