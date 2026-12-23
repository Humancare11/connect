// Live translation health lines (TRANSCRIPT_HEALTH_LOG): the health line schema, the POST /translation-health route, the per-call report
// and the speech-token 429 lines. Numbers and codes only, never words. Run: node --test tests/translationHealth.test.js (from backend/)
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const express = require("express");
const mongoose = require("mongoose");
const { HEALTH_FIELDS, MAX_BYTES, MAX_INT, parseHealth, formatHealthLine } = require("../utils/speech/healthSchema");
const { createCallReport } = require("../utils/speech/callReport");
const { createAppointmentTranscriptRouter } = require("../routes/appointmentTranscript");
const { createSpeechTokenRouter } = require("../routes/speechToken");
const { translationHealthLimiter, transcriptWriteLimiter, transcriptNoticeLimiter, speechTokenLimiter } = require("../middleware/rateLimiters");

const frontendHealth = () => import(pathToFileURL(path.join(__dirname, "../../frontend/src/features/translation/healthStats.js")).href);
const APPT = String(new mongoose.Types.ObjectId());

async function sample(over = {}) {
  const { createHealthMonitor } = await frontendHealth();
  const h = createHealthMonitor({ now: () => 1000 });
  h.captionSent({ final: true, connected: true });
  return { ...h.snapshot({ role: "patient", build: "5cfddadb", callSec: 612, why: "tick" }), ...over };
}

// ------------------------------------------------------------------------------------------------------------------ schema
test("the server's field list is exactly the browser's (same keys, same types, same codes)", async () => {
  const fe = await frontendHealth();
  assert.deepEqual(JSON.parse(JSON.stringify(HEALTH_FIELDS)), JSON.parse(JSON.stringify(fe.HEALTH_FIELDS)));
  assert.equal(MAX_INT, fe.MAX_INT);
});

test("a real health line from the browser is accepted as it is", async () => {
  const body = await sample();
  const r = parseHealth(body);
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(r.health, body);
});

test("refused whole: words in a code field, an unknown key, a missing key, wrong types, out of range, another version, too big, not an object", async () => {
  const cases = [
    [{ vis: "I have chest pain" }, "bad_value"],
    [{ tokCode: "Bearer eyJhbGciOi" }, "bad_value"],
    [{ build: "main; rm -rf" }, "bad_value"],
    [{ capSF: "9" }, "bad_value"],
    [{ capSF: 1.5 }, "bad_value"],
    [{ capSF: -2 }, "bad_value"],
    [{ capSF: MAX_INT + 1 }, "bad_value"],
    [{ sock: "true" }, "bad_value"],
    [{ v: 2 }, "bad_version"],
    [{ text: "hello" }, "unknown_field"],
    [{ captionText: "" }, "unknown_field"],
  ];
  for (const [over, reason] of cases) assert.deepEqual(parseHealth(await sample(over)), { ok: false, reason }, JSON.stringify(over));
  const missing = await sample(); delete missing.callSec;
  assert.deepEqual(parseHealth(missing), { ok: false, reason: "missing_field" });
  const big = await sample(); big.build = "a".repeat(40);
  assert.equal(parseHealth(big).ok, true, "the largest real line still fits");
  assert.deepEqual(parseHealth({ ...(await sample()), pad: "x".repeat(MAX_BYTES) }), { ok: false, reason: "too_big" });
  for (const bad of [null, "text", [1, 2], 42]) assert.equal(parseHealth(bad).ok, false);
});

test("the log line: appointment, server build, browser build and callSec first, then key=value; no 'v'", async () => {
  const { health } = parseHealth(await sample());
  const line = formatHealthLine({ appointmentId: APPT, health, serverBuild: "abcdef12" });
  assert.match(line, new RegExp(`^\\[tr-health\\] appt=${APPT} srv=abcdef12 build=5cfddadb role=patient why=tick callSec=612 vis=unknown capSF=1 `));
  assert.ok(!/ v=/.test(line));
  assert.match(formatHealthLine({ appointmentId: "../etc", health }), /appt=invalid/);
});

// ------------------------------------------------------------------------------------------------------------------ route
async function startRoute({ enabled = true, health = true, participant = true, limiter } = {}) {
  const lines = [];
  const app = express();
  app.use(express.json());
  const fakeAuth = (req, res, next) => {
    const raw = req.get("x-test-user");
    if (!raw) return res.status(401).json({ msg: "No token provided." });
    req.user = JSON.parse(raw);
    next();
  };
  const pass = (req, res, next) => next();
  app.use("/api/appointments/:id", createAppointmentTranscriptRouter({
    auth: fakeAuth, noticeLimiter: pass, writeLimiter: pass, readLimiter: pass, healthLimiter: limiter || pass,
    isEnabled: () => enabled, healthLogEnabled: () => health, logHealth: (l) => lines.push(l), serverBuild: () => "abcdef12",
    lookupParticipant: async () => ({ appointment: { _id: APPT, status: "confirmed" }, allowed: participant }),
  }));
  const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
  const url = (id = APPT) => `http://127.0.0.1:${server.address().port}/api/appointments/${id}/translation-health`;
  const post = async (body, { user = { id: String(new mongoose.Types.ObjectId()), role: "user" }, id } = {}) => {
    const res = await fetch(url(id), { method: "POST", headers: { "content-type": "application/json", ...(user ? { "x-test-user": JSON.stringify(user) } : {}) }, body: JSON.stringify(body) });
    return res.status;
  };
  return { post, lines, close: () => new Promise((r) => server.close(r)) };
}

test("POST /translation-health: 204 and one [tr-health] line with the server-checked role; nothing else logged", async () => {
  const t = await startRoute();
  try {
    assert.equal(await t.post(await sample({ role: "doctor" })), 204);
    assert.equal(t.lines.length, 1);
    assert.match(t.lines[0], /^\[tr-health\] appt=[0-9a-f]{24} srv=abcdef12 build=5cfddadb role=patient why=tick callSec=612 /, "the role is the login's (a patient), not what the body said");
  } finally { await t.close(); }
});

test("POST /translation-health: 404 unless both TRANSCRIPT_HEALTH_LOG and the live feature are on; 401 without a login; 403 for a non-participant; 400 for a bad line or id", async () => {
  for (const [enabled, health] of [[true, false], [false, true]]) {
    const off = await startRoute({ enabled, health });
    try { assert.equal(await off.post(await sample()), 404); assert.equal(off.lines.length, 0); } finally { await off.close(); }
  }
  const t = await startRoute({ participant: false });
  try {
    assert.equal(await t.post(await sample(), { user: null }), 401);
    assert.equal(await t.post(await sample()), 403);
    assert.equal(await t.post(await sample(), { user: { id: String(new mongoose.Types.ObjectId()), role: "admin" } }), 403);
    assert.equal(await t.post(await sample({ vis: "chest pain" })), 400);
    assert.equal(await t.post(await sample(), { id: "not-an-id" }), 400);
    assert.equal(t.lines.length, 0);
  } finally { await t.close(); }
});

test("the health limiter allows 3 a minute per person, and has its own count (the transcript, notice and token limiters are separate)", async () => {
  translationHealthLimiter.reset();
  const t = await startRoute({ limiter: translationHealthLimiter });
  const user = { id: String(new mongoose.Types.ObjectId()), role: "user" };
  try {
    for (let i = 0; i < 3; i++) assert.equal(await t.post(await sample(), { user }), 204, `post ${i + 1}`);
    assert.equal(await t.post(await sample(), { user }), 429);
    assert.equal(await t.post(await sample(), { user: { ...user, id: String(new mongoose.Types.ObjectId()) } }), 204, "another person is not affected");
  } finally { await t.close(); translationHealthLimiter.reset(); }
  const stores = new Set([translationHealthLimiter, transcriptWriteLimiter, transcriptNoticeLimiter, speechTokenLimiter]);
  assert.equal(stores.size, 4);
});

// ------------------------------------------------------------------------------------------------------------------ call report
function report({ enabled = true } = {}) {
  let t = 0;
  let tick = null;
  const lines = [];
  const r = createCallReport({ isEnabled: () => enabled, log: (l) => lines.push(l), serverBuild: () => "abcdef12", now: () => t, setIntervalFn: (fn) => { tick = fn; return { unref() {} }; }, clearIntervalFn: () => {} });
  return { r, lines, advance: (ms) => { t += ms; }, tick: () => tick && tick() };
}

test("call report: counts per appointment and role, a line every interval while active, one final line when the room empties, then nothing", () => {
  const { r, lines, advance, tick } = report();
  r.start();
  r.joined(APPT, "doctor"); r.joined(APPT, "user"); r.joined(APPT, "user"); r.left(APPT, "user");
  for (let i = 0; i < 9; i++) r.relayed(APPT, "user", "caption");
  r.relayed(APPT, "doctor", "tr-status");
  r.relayed(APPT, "doctor", "video-offer"); // not a translation event: not counted
  r.rejected(APPT, "user", "caption", "not_in_room");
  r.rejected(APPT, "user", "tr-status", "not_in_room");
  r.rejected(APPT, "user", "caption", "Weird Code!");
  r.tokenIssued(APPT, "user"); r.tokenIssued(APPT, "doctor");
  r.tokenRefused(APPT, "user", "appointment_cap"); r.tokenRefused(APPT, "user", "rate_limited");
  advance(300000);
  tick();
  assert.equal(lines.length, 1);
  assert.equal(lines[0], `[tr-call-report] appt=${APPT} phase=periodic srv=abcdef12 ageSec=300 doctor.joins=1 doctor.status=1 doctor.tokens=1 patient.captions=9 patient.joins=2 patient.leaves=1 patient.rej.caption.not_in_room=1 patient.rej.caption.other=1 patient.rej.tr-status.not_in_room=1 patient.tok429cap=1 patient.tok429rate=1 patient.tokens=1`);
  r.roomEmpty(APPT);
  assert.match(lines[1], /phase=final/);
  assert.equal(r.size(), 0);
  tick();
  assert.equal(lines.length, 2, "nothing more for an ended call");
});

test("call report off (the default): counts nothing and logs nothing; a bad appointment id is never counted", () => {
  const off = report({ enabled: false });
  off.r.relayed(APPT, "user", "caption"); off.r.tick(); off.r.roomEmpty(APPT);
  assert.deepEqual([off.lines.length, off.r.size()], [0, 0]);
  const on = report();
  on.r.relayed("../../etc", "user", "caption");
  assert.equal(on.r.size(), 0);
});

// ------------------------------------------------------------------------------------------------------------------ speech-token 429 lines
test("every speech-token 429 is logged with its code and the count against the cap (always on, never a token)", async () => {
  const warned = [];
  const counted = [];
  const fakeAuth = (req, res, next) => { req.user = JSON.parse(req.get("x-test-user")); next(); };
  const userId = String(new mongoose.Types.ObjectId());
  let allowLimiter = true;
  const limiter = (req, res, next) => (allowLimiter ? next() : res.status(429).json({ msg: "Too many." }));
  const service = { allowForAppointment: () => false, countFor: () => 40, getToken: async () => ({ token: "SECRET-TOKEN", region: "eastus", expiresInSeconds: 600 }) };
  const reportStub = { tokenRefused: (a, role, code) => counted.push([role, code]), tokenIssued: () => counted.push(["issued"]) };
  const app = express();
  app.use("/api/speech-token", createSpeechTokenRouter({
    auth: fakeAuth, limiter, service, isEnabled: () => true, maxPerAppointment: () => 40, mode: () => "terms",
    decideAccess: async () => ({ allowed: true, kind: "appointment" }), report: reportStub, warn: (l) => warned.push(l),
  }));
  const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
  const get = async () => (await fetch(`http://127.0.0.1:${server.address().port}/api/speech-token?appointmentId=${APPT}`, { headers: { "x-test-user": JSON.stringify({ id: userId, role: "user" }) } })).status;
  try {
    assert.equal(await get(), 429);
    allowLimiter = false;
    assert.equal(await get(), 429);
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(warned, [
      `[speech-token] 429 code=appointment_cap appt=${APPT} role=patient count=40 cap=40`,
      `[speech-token] 429 code=rate_limited appt=${APPT} role=patient limit=20/10min`,
    ]);
    assert.deepEqual(counted, [["user", "appointment_cap"], ["user", "rate_limited"]]);
    assert.ok(!warned.join(" ").includes("SECRET"));
  } finally { await new Promise((r) => server.close(r)); }
});

test("the largest possible line (every number at its maximum, the longest value of every list) still fits the size limit", () => {
  const body = {};
  for (const [k, f] of Object.entries(HEALTH_FIELDS)) body[k] = k === "v" ? 1 : f.type === "int" ? MAX_INT : f.type === "bool" ? false : f.type === "enum" ? f.values.reduce((a, b) => (b.length > a.length ? b : a), "") : "0123456789abcdef0123456789abcdef01234567";
  assert.ok(Buffer.byteLength(JSON.stringify(body)) > 3072, "the old 3 KB limit would refuse it");
  const r = parseHealth(body);
  assert.equal(r.reason, undefined, `refused: ${r.reason} at ${Buffer.byteLength(JSON.stringify(body))} bytes`);
});
