// Phase B on the server: caption acknowledgements relayed between the two browsers, and the backfill of missed lines after a reconnect.
// Run: node --test tests/translationReliability.test.js (from backend/)
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { createCaptionHandlers, parseCaptionAck, MAX_ACK_IDS } = require("../utils/speech/captionRelay");
const { createAppointmentTranscriptRouter } = require("../routes/appointmentTranscript");
const { encryptPHI } = require("../utils/phiCrypto");

const APPT = String(new mongoose.Types.ObjectId());

// ------------------------------------------------------------------------------------------------------------------ caption-ack
test("caption-ack: ids only (1..20 valid caption ids), relayed to the other person with who sent it; anything else refused", () => {
  assert.deepEqual(parseCaptionAck({ appointmentId: APPT, ids: ["pabc12345-0", "pabc12345-0", "pabc12345-1"] }), { ok: true, appointmentId: APPT, ids: ["pabc12345-0", "pabc12345-1"] });
  for (const bad of [null, {}, { appointmentId: APPT }, { appointmentId: APPT, ids: [] }, { appointmentId: APPT, ids: ["bad id!"] }, { appointmentId: APPT, ids: [1] }, { appointmentId: APPT, ids: Array.from({ length: MAX_ACK_IDS + 1 }, (_, i) => `p-${i}`) }]) {
    assert.equal(parseCaptionAck(bad).ok, false, JSON.stringify(bad));
  }
  const relayed = [];
  const rejected = [];
  let inRoom = true;
  let allowed = true;
  const h = createCaptionHandlers({
    isEnabled: () => true, isInRoom: () => inRoom, getSenderRole: () => "doctor", allowLang: () => true, allowCaption: () => true, allowAck: () => allowed,
    relay: (s, appointmentId, event, payload) => relayed.push([event, payload]), reject: (s, event, code, appointmentId) => rejected.push([event, code, appointmentId]),
  });
  const socket = { id: "s1" };
  h.onCaptionAck(socket, { appointmentId: APPT, ids: ["pabc12345-0"] });
  assert.deepEqual(relayed, [["caption-ack", { appointmentId: APPT, ids: ["pabc12345-0"], from: "doctor" }]]);
  inRoom = false;
  h.onCaptionAck(socket, { appointmentId: APPT, ids: ["pabc12345-1"] });
  inRoom = true; allowed = false;
  h.onCaptionAck(socket, { appointmentId: APPT, ids: ["pabc12345-2"] });
  h.onCaptionAck(socket, { appointmentId: APPT, ids: "x" });
  assert.deepEqual(rejected, [["caption-ack", "not_in_room", APPT], ["caption-ack", "rate_limited", APPT], ["caption-ack", "invalid_payload", undefined]]);
});

test("server.js wires caption-ack with its own limiter (cleaned up on disconnect) and counts it as a translation event", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "server.js"), "utf8");
  assert.ok(src.includes('socket.on("caption-ack", (payload) => captionHandlers.onCaptionAck(socket, payload));'));
  assert.ok(src.includes("allowAck: (socketId) => captionAckLimiter.allow(socketId),"));
  const list = src.slice(src.indexOf("const SOCKET_LIMITERS = ["), src.indexOf("];", src.indexOf("const SOCKET_LIMITERS = [")));
  assert.ok(list.includes("captionAckLimiter"));
  assert.ok(/TRANSCRIPTION_EVENTS = new Set\(\[[^\]]*"caption-ack"/.test(src));
});

// ------------------------------------------------------------------------------------------------------------------ backfill
const T0 = new Date("2026-12-21T12:00:00Z");
function row(over = {}) {
  return { _id: new mongoose.Types.ObjectId(), kind: "line", clientId: "cap-dabcdefgh-3", speakerRole: "doctor", recordedBy: new mongoose.Types.ObjectId(), spokeAt: new Date(T0.getTime() - 60000), receivedAt: T0, sourceLang: "en-IN", confidenceTier: "high", flags: { suspectedEcho: false }, enc: encryptPHI({ original: "Take the tablet twice a day", translations: { hi: "गोली दिन में दो बार लें" } }), ...over };
}

async function start({ enabled = true, backfill = true, participant = true, status = "confirmed", rows = [row()], auditFails = false } = {}) {
  const calls = { find: [], audit: [] };
  const app = express();
  const fakeAuth = (req, res, next) => { const raw = req.get("x-test-user"); if (!raw) return res.status(401).json({}); req.user = JSON.parse(raw); next(); };
  const pass = (req, res, next) => next();
  app.use("/api/appointments/:id", createAppointmentTranscriptRouter({
    auth: fakeAuth, noticeLimiter: pass, writeLimiter: pass, readLimiter: pass, healthLimiter: pass, backfillLimiter: pass,
    isEnabled: () => enabled, backfillEnabled: () => backfill, now: () => T0,
    lookupParticipant: async () => ({ appointment: { _id: APPT, status }, allowed: participant }),
    findMissedLines: async (appointmentId, speakerRole, from, limit) => { calls.find.push({ appointmentId, speakerRole, from, limit }); return rows; },
    writeAudit: async (r) => { if (auditFails) throw new Error("db down"); calls.audit.push(r); },
  }));
  const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
  const get = async (since, user = { id: String(new mongoose.Types.ObjectId()), role: "user" }) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/appointments/${APPT}/transcript/missed?since=${since}`, { headers: user ? { "x-test-user": JSON.stringify(user) } : {} });
    let body = null; try { body = await res.json(); } catch { /* empty */ }
    return { status: res.status, body };
  };
  return { get, calls, close: () => new Promise((r) => server.close(r)) };
}

test("backfill: a patient gets the doctor's lines since the time asked (never older than 10 minutes), text and translations, audited", async () => {
  const t = await start();
  try {
    const r = await t.get(T0.getTime() - 30 * 60 * 1000);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.lines, [{ clientId: "cap-dabcdefgh-3", spokeAt: new Date(T0.getTime() - 60000).toISOString(), sourceLang: "en-IN", original: "Take the tablet twice a day", translations: { hi: "गोली दिन में दो बार लें" }, confidenceTier: "high", check: false }]);
    assert.equal(t.calls.find[0].speakerRole, "doctor", "only the OTHER person's lines");
    assert.equal(t.calls.find[0].from.getTime(), T0.getTime() - 10 * 60 * 1000, "never further back than 10 minutes");
    assert.equal(t.calls.find[0].limit, 50);
    assert.equal(t.calls.audit[0].action, "backfill");
    assert.equal(t.calls.audit[0].count, 1);
    const d = await t.get(T0.getTime() - 20000, { id: String(new mongoose.Types.ObjectId()), role: "doctor" });
    assert.equal(d.status, 200);
    assert.equal(t.calls.find[1].speakerRole, "patient");
    assert.equal(t.calls.find[1].from.getTime(), T0.getTime() - 20000);
  } finally { await t.close(); }
});

test("backfill: echo and unclear lines are never returned", async () => {
  const t = await start({ rows: [row({ flags: { suspectedEcho: true } }), row({ confidenceTier: "unclear" }), row({ clientId: "cap-dabcdefgh-4" })] });
  try {
    const r = await t.get(T0.getTime() - 60000);
    assert.deepEqual(r.body.lines.map((l) => [l.clientId, l.check]), [["cap-dabcdefgh-4", false]]);
  } finally { await t.close(); }
});

test("backfill refused: switch or live feature off (404), no login (401), not a participant (403), an ended booking (403), a bad time (400), no audit row (503)", async () => {
  for (const opts of [{ backfill: false }, { enabled: false }]) {
    const t = await start(opts);
    try { assert.equal((await t.get(0)).status, 404); } finally { await t.close(); }
  }
  const t = await start({ participant: false });
  try {
    assert.equal((await t.get(0, null)).status, 401);
    assert.equal((await t.get(0)).status, 403);
    assert.equal((await t.get(0, { id: String(new mongoose.Types.ObjectId()), role: "admin" })).status, 403);
    assert.equal((await t.get("soon")).status, 400);
    assert.equal(t.calls.find.length, 0);
  } finally { await t.close(); }
  const pending = await start({ status: "pending" });
  try { assert.equal((await pending.get(0)).status, 403); } finally { await pending.close(); }
  const noAudit = await start({ auditFails: true });
  try { const r = await noAudit.get(0); assert.equal(r.status, 503); assert.equal(r.body.lines, undefined); } finally { await noAudit.close(); }
});
