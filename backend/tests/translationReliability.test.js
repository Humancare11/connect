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

// ------------------------------------------------------------------------------------------------------------------ hourly token budget (W3)
test("hourly budget: at most N tokens per person per appointment in any rolling hour; the refusal says when to try again", () => {
  const { createSpeechTokenService } = require("../utils/speech/speechTokenService");
  let t = 0;
  const s = createSpeechTokenService({ now: () => t, getConfig: () => ({ ok: true, key: "k", region: "eastus" }) });
  for (let i = 0; i < 3; i++) { assert.equal(s.allowInBudget("a", "u", 3).ok, true); t += 10 * 60 * 1000; }
  const refused = s.allowInBudget("a", "u", 3);
  assert.deepEqual(refused, { ok: false, count: 3, retryAfterSec: 30 * 60 }, "the first of the three leaves the window 30 minutes from now");
  assert.equal(s.allowInBudget("a", "other-user", 3).ok, true, "per person");
  t += 30 * 60 * 1000;
  assert.equal(s.allowInBudget("a", "u", 3).ok, true, "an hour after the first one, there is room again");
});

test("speech-token route: an hourly-budget refusal is logged with its count and the budget, and counted for the call report", async () => {
  const warned = [];
  const counted = [];
  const fakeAuth = (req, res, next) => { req.user = JSON.parse(req.get("x-test-user")); next(); };
  const { createSpeechTokenRouter } = require("../routes/speechToken");
  const service = { allowInBudget: () => ({ ok: false, count: 60, retryAfterSec: 120 }), allowForAppointment: () => true, getToken: async () => ({ token: "SECRET", region: "eastus", expiresInSeconds: 600 }) };
  const app = express();
  app.use("/api/speech-token", createSpeechTokenRouter({
    auth: fakeAuth, limiter: (q, s, n) => n(), service, isEnabled: () => true, budgetPerHour: () => 60, mode: () => "terms",
    decideAccess: async () => ({ allowed: true, kind: "appointment" }), report: { tokenRefused: (a, r, c) => counted.push(c), tokenIssued: () => {} }, warn: (l) => warned.push(l),
  }));
  const server = await new Promise((resolve) => { const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s)); });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/speech-token?appointmentId=${APPT}`, { headers: { "x-test-user": JSON.stringify({ id: String(new mongoose.Types.ObjectId()), role: "doctor" }) } });
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "120");
    assert.equal((await res.json()).code, "hourly_budget");
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(warned, [`[speech-token] 429 code=hourly_budget appt=${APPT} role=doctor count=60 budget=60/h retryAfterSec=120`]);
    assert.deepEqual(counted, ["hourly_budget"]);
  } finally { await new Promise((r) => server.close(r)); }
});

// ---------------------------------------------------------------------------------------------------------------- D: drug / dose safety
test("dose safety: the relay keeps chk only when it is exactly true; a saved line keeps flags.doseCheck and the viewer gets it back", () => {
  const { parseCaption } = require("../utils/speech/captionRelay");
  const { prepareOne, serializeSegment } = require("../utils/speech/transcriptSegments");
  const APPT_ID = "64b7f0c2a1b2c3d4e5f60718";
  const base = { appointmentId: APPT_ID, id: "pabcdefgh-1", final: true, text: "Take 500 mg", srcLang: "en-IN", conf: 0.9, tr: { hi: "50 mg लें" } };
  assert.equal(parseCaption({ ...base, chk: true }).caption.chk, true);
  assert.equal("chk" in parseCaption(base).caption, false);
  assert.equal("chk" in parseCaption({ ...base, chk: "yes" }).caption, false);
  const row = prepareOne({ type: "line", clientId: "cap-pabcdefgh-1", ageMs: 0, sourceLang: "en-IN", original: "Take 500 mg", translations: { hi: "50 mg लें" }, confidence: 0.9, flags: { doseCheck: true } }, { receivedAt: new Date(), thresholds: { unclearBelow: 0.4, lowBelow: 0.7 } });
  assert.equal(row.reason, undefined, JSON.stringify(row));
  const doc = row.doc || row.segment || row;
  assert.equal(doc.flags.doseCheck, true);
  const noFlag = prepareOne({ type: "line", clientId: "cap-pabcdefgh-2", ageMs: 0, sourceLang: "en-IN", original: "Hello", translations: {}, confidence: 0.9 }, { receivedAt: new Date(), thresholds: { unclearBelow: 0.4, lowBelow: 0.7 } });
  assert.equal((noFlag.doc || noFlag.segment || noFlag).flags.doseCheck, false);
});

// ---------------------------------------------------------------------------------------------------------------- TRANSCRIPT_TARGET_CHECK
test("target check: the relay keeps re (the first copy's caption id) on a final only, and only a valid id", () => {
  const { parseCaption } = require("../utils/speech/captionRelay");
  const base = { appointmentId: "64b7f0c2a1b2c3d4e5f60718", id: "dabcdefgh-3-r", final: true, text: "How are you", srcLang: "en-IN", conf: 0.9, tr: { hi: "आप कैसे हैं" } };
  assert.equal(parseCaption({ ...base, re: "dabcdefgh-3" }).caption.re, "dabcdefgh-3");
  assert.equal("re" in parseCaption({ ...base, re: "bad id!" }).caption, false);
  assert.equal("re" in parseCaption({ ...base, final: false, re: "dabcdefgh-3" }).caption, false);
  assert.equal("re" in parseCaption(base).caption, false);
});

// ---------------------------------------------------------------------------------------------------------------- TRANSCRIPT_WRONG_LANGUAGE_CHECK
test("wrong-language check: the relay keeps cw 'lang' only with chk, and no other value", () => {
  const { parseCaption } = require("../utils/speech/captionRelay");
  const base = { appointmentId: "64b7f0c2a1b2c3d4e5f60718", id: "dabcdefgh-4", final: true, text: "I think", srcLang: "hi-IN", conf: 0.55, tr: {} };
  assert.equal(parseCaption({ ...base, chk: true, cw: "lang" }).caption.cw, "lang");
  assert.equal("cw" in parseCaption({ ...base, cw: "lang" }).caption, false, "no chk: nothing to explain");
  assert.equal("cw" in parseCaption({ ...base, chk: true, cw: "other" }).caption, false);
});

// ---------------------------------------------------------------------------------------------------------------- TRANSCRIPT_PEER_GONE_STOP
test("peer gone: a 'peer_absent' gap is accepted and stored (the model's list matches)", () => {
  const { prepareOne, GAP_REASONS } = require("../utils/speech/transcriptSegments");
  assert.ok(GAP_REASONS.has("peer_absent"));
  assert.ok(require("../models/TranscriptSegment").GAP_REASONS.includes("peer_absent"));
  const r = prepareOne({ type: "gap", clientId: "g-peer-1", ageMs: 1000, reason: "peer_absent", durationMs: 120000 }, { receivedAt: new Date(), thresholds: { unclearBelow: 0.4, lowBelow: 0.7 } });
  assert.equal(r.doc.gapReason, "peer_absent");
});
