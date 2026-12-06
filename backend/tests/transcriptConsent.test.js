// Consent mode on the server: every answer is kept on the notice record, and neither the speech token nor saved lines work until both
// people have said yes.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const Appointment = require("../models/Appointment");
const { createAppointmentTranscriptRouter } = require("../routes/appointmentTranscript");
const { createSpeechTokenRouter } = require("../routes/speechToken");
const { createSpeechTokenService } = require("../utils/speech/speechTokenService");
const { consentAllowsTranscription, consentState } = require("../utils/speech/transcriptNotice");

const T0 = new Date("2026-11-12T10:00:00.000Z");

describe("consent mode: the answers on the notice record, the speech token gate and saved lines", () => {
  let mongod;
  let patientId;
  let doctorId;
  const servers = [];
  before(async () => { mongod = await MongoMemoryServer.create(); await mongoose.connect(mongod.getUri()); });
  after(async () => {
    await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await Appointment.deleteMany({});
    patientId = new mongoose.Types.ObjectId();
    doctorId = new mongoose.Types.ObjectId();
  });

  const fakeAuth = (req, res, next) => { req.user = JSON.parse(req.get("x-test-user")); next(); };
  const pass = (req, res, next) => next();
  const patient = () => ({ id: String(patientId), role: "user" });
  const doctor = () => ({ id: String(doctorId), role: "doctor" });
  const make = () => Appointment.create({ patientId, doctorId, date: "2026-11-01", time: "10:00 AM", status: "confirmed" });
  const stored = (id) => Appointment.findById(id).select("+transcriptNotice").lean();

  async function startAll(modeName = "consent") {
    const app = express();
    app.use(express.json());
    app.use("/api/appointments/:id", createAppointmentTranscriptRouter({ auth: fakeAuth, noticeLimiter: pass, writeLimiter: pass, readLimiter: pass, isEnabled: () => true, mode: () => modeName, now: () => T0 }));
    const service = createSpeechTokenService({
      fetchFn: async () => ({ ok: true, status: 200, text: async () => "azure-token" }),
      getConfig: () => ({ ok: true, key: "test-azure-key-0123456789abcdef", region: "eastus" }),
    });
    app.use("/api/speech-token", createSpeechTokenRouter({ auth: fakeAuth, limiter: pass, service, isEnabled: () => true, mode: () => modeName }));
    const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
    servers.push(server);
    const base = `http://127.0.0.1:${server.address().port}`;
    return async (method, path, user, body) => {
      const res = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", "x-test-user": JSON.stringify(user) }, body: body === undefined ? undefined : JSON.stringify(body) });
      let json = null;
      try { json = await res.json(); } catch { /* empty */ }
      return { status: res.status, body: json };
    };
  }
  const say = (call, id, who, consent) => call("POST", `/api/appointments/${id}/transcript-notice`, who, { consent, version: "consent-v0-placeholder" });

  test("every answer is kept: the latest counts, the log keeps who/when/what/wording, the first notice time never moves", async () => {
    const b = await make();
    const call = await startAll();
    for (const answer of ["accepted", "declined", "accepted"]) {
      const r = await say(call, b._id, patient(), answer);
      assert.equal(r.status, 200);
      assert.equal(r.body.consent, answer);
    }
    const entry = (await stored(b._id)).transcriptNotice.patient;
    assert.equal(entry.consent, "accepted");
    assert.deepEqual(entry.consentLog.map((a) => a.answer), ["accepted", "declined", "accepted"]);
    assert.ok(entry.consentLog.every((a) => a.version === "consent-v0-placeholder" && a.at instanceof Date));
    assert.equal(String(entry.userId), String(patientId), "the answer belongs to the signed-in person");
    assert.equal(entry.shownAt.toISOString(), T0.toISOString(), "the first time stays");
  });

  test("the log keeps the last 50 answers", async () => {
    const b = await make();
    const call = await startAll();
    for (let i = 0; i < 53; i += 1) await say(call, b._id, doctor(), i % 2 ? "declined" : "accepted");
    const entry = (await stored(b._id)).transcriptNotice.doctor;
    assert.equal(entry.consentLog.length, 50);
  });

  test("no speech token until BOTH people have said yes; it stops again when one says no", async () => {
    const b = await make();
    const call = await startAll();
    const token = (who) => call("GET", `/api/speech-token?appointmentId=${b._id}`, who);
    assert.equal((await token(patient())).status, 403);
    assert.equal((await token(patient())).body.code, "consent_required");
    await say(call, b._id, patient(), "accepted");
    assert.equal((await token(doctor())).status, 403, "only one of them has agreed");
    await say(call, b._id, doctor(), "accepted");
    assert.equal((await token(patient())).status, 200);
    assert.equal((await token(doctor())).status, 200);
    await say(call, b._id, doctor(), "declined");
    assert.equal((await token(patient())).status, 403, "the doctor turned it off: no new token for anyone");
    assert.equal(await consentAllowsTranscription({ kind: "appointment", appointmentId: b._id, current: true }), false);
    assert.equal(await consentAllowsTranscription({ kind: "appointment", appointmentId: b._id, current: false }), true, "both did agree at some time");
  });

  test("terms mode: consent is outside the app, so the token and the saved lines need no answer from anyone", async () => {
    const b = await make();
    const call = await startAll("terms");
    assert.equal((await call("GET", `/api/speech-token?appointmentId=${b._id}`, patient())).status, 200);
    assert.equal((await call("GET", `/api/speech-token?appointmentId=${b._id}`, doctor())).status, 200);
    const send = (who, n) => call("POST", `/api/appointments/${b._id}/transcript`, who, { items: [{ type: "line", clientId: `line-0000${n}`, original: "hello", translations: { en: "hello" }, sourceLang: "en-US", confidence: 0.9 }] });
    assert.equal((await send(patient(), 1)).body.accepted, 1);
    assert.equal((await send(doctor(), 2)).body.accepted, 1);
    // an answer sent anyway is not recorded as a consent answer
    await call("POST", `/api/appointments/${b._id}/transcript-notice`, patient(), { consent: "declined" });
    assert.equal((await call("GET", `/api/speech-token?appointmentId=${b._id}`, patient())).status, 200, "a stray \"declined\" cannot switch it off");
    assert.equal((await send(patient(), 3)).body.accepted, 1);
  });

  test("saved lines wait for both people; a line spoken while both agreed still arrives after one turned it off", async () => {
    const b = await make();
    const call = await startAll();
    const send = (who, n) => call("POST", `/api/appointments/${b._id}/transcript`, who, { items: [{ type: "line", clientId: `line-0000${n}`, original: "hello", translations: { en: "hello" }, sourceLang: "en-US", confidence: 0.9 }] });
    assert.equal((await send(patient(), 1)).status, 403);
    await say(call, b._id, patient(), "accepted");
    assert.equal((await send(patient(), 2)).status, 403, "the doctor has not agreed yet");
    await say(call, b._id, doctor(), "accepted");
    assert.equal((await send(patient(), 3)).body.accepted, 1);
    await say(call, b._id, doctor(), "declined");
    assert.equal((await send(patient(), 4)).body.accepted, 1, "the last words of the agreed stretch are kept");
    assert.deepEqual(consentState(await stored(b._id)), { patient: "accepted", doctor: "declined", bothAccepted: false, bothEver: true });
  });
});
