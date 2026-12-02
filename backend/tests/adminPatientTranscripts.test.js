const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const Appointment = require("../models/Appointment");
const CategoryConsultation = require("../models/CategoryConsultation");
const Enrollment = require("../models/Enrollment");
const TranscriptSegment = require("../models/TranscriptSegment");
const TranscriptAccessLog = require("../models/TranscriptAccessLog");
const { createAdminPatientTranscriptsRouter } = require("../routes/adminPatientTranscripts");

const T0 = new Date("2026-11-12T10:00:00.000Z");

describe("an admin erases one patient's transcripts on the patient's request", () => {
  let mongod;
  let patientA;
  let patientB;
  let doctorId;
  let enrollment;
  const servers = [];
  before(async () => { mongod = await MongoMemoryServer.create(); await mongoose.connect(mongod.getUri()); });
  after(async () => {
    await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await Promise.all([Appointment.deleteMany({}), CategoryConsultation.deleteMany({}), Enrollment.deleteMany({}), TranscriptSegment.deleteMany({}), TranscriptAccessLog.deleteMany({})]);
    patientA = new mongoose.Types.ObjectId();
    patientB = new mongoose.Types.ObjectId();
    doctorId = new mongoose.Types.ObjectId();
    enrollment = await Enrollment.create({ firstName: "N", surname: "M", doctorId, approvalStatus: "approved" });
  });

  const fakeAuth = [(req, res, next) => { req.user = JSON.parse(req.get("x-test-user")); next(); }];
  const admin = (role = "admin") => ({ id: String(new mongoose.Types.ObjectId()), role });
  const appointmentFor = (patientId) => Appointment.create({ patientId, doctorId, date: "2026-11-01", time: "10:00 AM", status: "confirmed" });
  const consultationFor = (patientId) => CategoryConsultation.create({ concern: "x", severity: "mild", supportType: "chat", urgency: "flexible", date: "2026-11-01", slot: "10:00 AM", patientId, assignedDoctorId: enrollment._id, status: "Confirmed" });
  let seq = 0;
  const rows = async (booking, model, count, speaker = "patient") => {
    const docs = Array.from({ length: count }, () => {
      seq += 1;
      return { appointmentId: booking._id, appointmentModel: model, recordedBy: new mongoose.Types.ObjectId(), speakerRole: speaker, clientId: `row-${seq}`, kind: "gap", gapReason: "muted", gapFrom: T0, gapTo: T0, receivedAt: T0, spokeAt: T0 };
    });
    await TranscriptSegment.insertMany(docs);
  };

  async function start(over = {}) {
    const app = express();
    app.use(express.json());
    app.use("/api/admin/patient-transcripts", createAdminPatientTranscriptsRouter({ auth: fakeAuth, limiter: (req, res, next) => next(), now: () => T0, ...over }));
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
    servers.push(server);
    const base = `http://127.0.0.1:${server.address().port}/api/admin/patient-transcripts`;
    return async (patientId, user, body) => {
      const res = await fetch(`${base}/${patientId}`, { method: "DELETE", headers: { "content-type": "application/json", "x-test-user": JSON.stringify(user) }, body: JSON.stringify(body) });
      let json = null;
      try { json = await res.json(); } catch { /* empty */ }
      return { status: res.status, body: json };
    };
  }
  const total = (filter = {}) => TranscriptSegment.countDocuments(filter);

  test("every transcript of that patient goes (appointments and category consultations, both speakers); everyone else's stays", async () => {
    const a1 = await appointmentFor(patientA);
    const a2 = await appointmentFor(patientA);
    const c1 = await consultationFor(patientA);
    const other = await appointmentFor(patientB);
    await rows(a1, "Appointment", 3);
    await rows(a1, "Appointment", 2, "doctor");
    await rows(a2, "Appointment", 1);
    await rows(c1, "CategoryConsultation", 4);
    await rows(other, "Appointment", 5);
    const call = await start();
    const r = await call(patientA, admin(), { reason: "Patient asked by email on 2 Dec" });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { bookings: 3, deleted: 10 });
    assert.equal(await total({ appointmentId: { $in: [a1._id, a2._id, c1._id] } }), 0);
    assert.equal(await total({ appointmentId: other._id }), 5, "another patient's transcript is untouched");
    assert.equal(await Appointment.countDocuments({ _id: { $in: [a1._id, a2._id] } }), 2, "the bookings stay");
  });

  test("audited, one row per booking: who, role, reason (marked as a patient request), the patient, the count; no words", async () => {
    const a1 = await appointmentFor(patientA);
    const a2 = await appointmentFor(patientA);
    await rows(a1, "Appointment", 3);
    await rows(a2, "Appointment", 2);
    const who = admin("superadmin");
    const call = await start();
    await call(patientA, who, { reason: "Patient request, ticket 4411" });
    const log = await TranscriptAccessLog.find({ patientId: patientA }).sort({ count: 1 }).lean();
    assert.equal(log.length, 2);
    assert.deepEqual(log.map((l) => l.count), [2, 3]);
    for (const l of log) {
      assert.equal(l.action, "delete");
      assert.equal(String(l.userId), who.id);
      assert.equal(l.role, "superadmin");
      assert.equal(l.reason, "Patient request: Patient request, ticket 4411");
      assert.equal(l.at.toISOString(), T0.toISOString());
    }
  });

  test("a reason is required (3 to 300 characters), and only admin or superadmin may do it: nothing is deleted otherwise", async () => {
    const a1 = await appointmentFor(patientA);
    await rows(a1, "Appointment", 2);
    const call = await start();
    for (const reason of [undefined, "", "  ", "ab", "x".repeat(301), 5]) {
      const r = await call(patientA, admin(), { reason });
      assert.equal(r.status, 400, String(reason));
    }
    for (const role of ["doctor", "user", "partner", "employeeadmin"]) {
      const r = await call(patientA, { id: String(new mongoose.Types.ObjectId()), role }, { reason: "Patient request" });
      assert.equal(r.status, 403, role);
    }
    assert.equal((await call("not-an-id", admin(), { reason: "Patient request" })).status, 400);
    assert.equal(await total(), 2, "nothing was deleted");
    assert.equal(await TranscriptAccessLog.countDocuments(), 0, "and nothing was logged");
  });

  test("fail closed: if the audit rows cannot be saved, nothing is deleted", async () => {
    const a1 = await appointmentFor(patientA);
    await rows(a1, "Appointment", 2);
    const call = await start();
    const real = TranscriptAccessLog.insertMany;
    TranscriptAccessLog.insertMany = async () => { throw new Error("db down"); };
    const quiet = console.error;
    console.error = () => {};
    try {
      const r = await call(patientA, admin(), { reason: "Patient request" });
      assert.equal(r.status, 503);
      assert.equal(r.body.code, "audit_unavailable");
    } finally {
      TranscriptAccessLog.insertMany = real;
      console.error = quiet;
    }
    assert.equal(await total(), 2);
  });

  test("a patient with no transcript: nothing to delete, nothing logged", async () => {
    await appointmentFor(patientA);
    const call = await start();
    const r = await call(patientA, admin(), { reason: "Patient request" });
    assert.deepEqual(r.body, { bookings: 0, deleted: 0 });
    assert.equal(await TranscriptAccessLog.countDocuments(), 0);
  });
});
