// TRANSCRIPT_STEADY_REAL_VOICE: the other person's real voice comes back less often, and never later than it must.
//   1. MY recognizer reconnecting is not a reason (it handles my speech, not what I hear)
//   2. short trouble: the real voice comes back only if the trouble lasts 3 s (not for audio blocked / the other person in the background)
//   3. a failed voice item: the real voice until the next translated voice starts, at most 5 s (not 15 s)
//   4. safety: real trouble still gives the real voice back, with the message, after at most 3 s
//   5. [tr-health] counts every unmute by reason, and the seconds
// Run: node --test tests/transcriptionSteadyRealVoice.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createTranscriptionEngine } from "../src/features/translation/engine.js";
import { evaluateGuard, REAL_VOICE_GRACE_MS, VOICE_FAIL_REAL_MS, NO_GRACE_REASONS, REAL_VOICE_REASON_KEYS } from "../src/features/translation/realVoiceGuard.js";
import { HEALTH_FIELDS } from "../src/features/translation/healthStats.js";
import { createClock, settle, httpError } from "./helpers/fakeClock.mjs";
import { createFakeSdk } from "./helpers/fakeSdk.mjs";

const APPT = "64b7f0c2a1b2c3d4e5f60718";
const STEADY = { steadyRealVoice: true };

function fakeSocket() {
  const handlers = new Map();
  return {
    emitted: [], connected: true,
    emit(e, p) { this.emitted.push([e, p]); },
    on(e, fn) { (handlers.get(e) || handlers.set(e, new Set()).get(e)).add(fn); },
    off(e, fn) { handlers.get(e)?.delete(fn); },
    receive(e, p) { [...(handlers.get(e) || [])].forEach((fn) => fn(p)); },
  };
}
function fakeAudio() {
  const ctx = {
    sampleRate: 48000, state: "running", destination: {}, bufferSources: [],
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; },
    createScriptProcessor() { ctx.proc = { onaudioprocess: null, connect() {}, disconnect() {} }; return ctx.proc; },
    resume() { return Promise.resolve(); }, addEventListener() {}, removeEventListener() {},
    decodeAudioData: async () => ({ duration: 1 }),
    createBuffer: (c, length, rate) => ({ length, duration: length / rate, copyToChannel() {}, getChannelData: () => new Float32Array(length) }),
    createBufferSource() { const s = { onended: null, started: false, connect() {}, start() { s.started = true; }, stop() { if (s.onended) s.onended(); }, finish() { if (s.onended) s.onended(); } }; ctx.bufferSources.push(s); return s; },
  };
  return ctx;
}
const iosElement = () => { let m = false; return { get volume() { return 1; }, set volume(_) {}, get muted() { return m; }, set muted(v) { m = v; } }; };

async function translating({ features = STEADY, tokenError = null } = {}) {
  const clock = createClock(Date.parse("2026-12-22T10:00:00Z"));
  const sdk = createFakeSdk();
  const socket = fakeSocket();
  const audio = fakeAudio();
  const els = [iosElement()];
  const peer = { level: 0 };
  const logs = [];
  let tokenGets = 0;
  const http = {
    async post(url, body) { if (url.endsWith("/transcript-notice")) return { data: { recorded: true } }; return { data: { accepted: (body.items || []).length, duplicates: 0, rejected: [] } }; },
    async get() { tokenGets += 1; if (tokenError && tokenGets > 1) throw tokenError; return { data: { token: "tok-" + tokenGets, region: "eastus", expiresInSeconds: 600 } }; },
  };
  const engine = createTranscriptionEngine({
    role: "patient", appointmentId: APPT, config: { mode: "notice", noticeVersion: "v1", thresholds: { unclearBelow: 0.4, lowBelow: 0.7 }, features },
    http, socket, loadSdk: async () => sdk, createAudioContext: () => audio, getLocalStream: () => ({ getAudioTracks: () => [{ addEventListener() {}, removeEventListener() {} }] }),
    getRemoteElements: () => els, browserLanguages: ["de-DE"], profileCountry: "DE", getPeerLevel: () => peer.level,
    now: clock.now, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, doc: null,
    log: (what, data) => logs.push([what, data]),
  });
  engine.unlockAudio();
  await engine.start();
  await settle();
  engine.setReadLanguage("de");
  socket.receive("lang-changed", { appointmentId: APPT, lang: "en", from: "doctor" });
  await clock.advance(500);
  const t = {
    engine, clock, sdk, socket, audio, els, peer, logs, st: () => engine.getState(), rec: () => sdk.log.recognizers.at(-1),
    muted: () => els[0].muted,
    status: (status) => socket.receive("tr-status", { appointmentId: APPT, status, from: "doctor" }),
    caption: (extra = {}) => socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d" + Math.random().toString(36).slice(2, 8) + "-1", final: true, text: "How are you", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen" }, at: 1, ...extra }),
    tick: (ms = 500) => clock.advance(ms),
    health: async () => { await clock.advance(60000); return logs.filter(([w]) => w === "[tr-diag] health").map(([, d]) => d).at(-1); },
    diag: (what) => logs.filter(([w]) => w === `[tr-diag] ${what}`).map(([, d]) => d),
  };
  assert.equal(t.muted(), true, "translating: the real voice starts muted");
  return t;
}

// ------------------------------------------------------------------------------------------------------------------ the rule
const base = { readLang: "de", voiceEnabled: true, breakerTripped: false, phase: "running", recognizerStatus: "running", reconnecting: false, tokenFailed: false, audioState: "running", voiceFailed: false, peerStatus: "ok", peerSilent: false };

test("1 (rule): with ignoreOwnRecognizer, MY recognizer reconnecting or unavailable keeps the real voice muted; every real reason still unmutes", () => {
  for (const patch of [{ reconnecting: true }, { recognizerStatus: "reconnecting" }, { recognizerStatus: "unavailable" }]) {
    assert.equal(evaluateGuard({ ...base, ...patch }).reason, "reconnecting", "old behaviour");
    assert.deepEqual(evaluateGuard({ ...base, ...patch, ignoreOwnRecognizer: true }), { expected: true, mute: true, reason: null, showMessage: false }, JSON.stringify(patch));
  }
  const real = { token_failed: { tokenFailed: true }, paused_retrying: { paused: "retrying" }, audio_blocked: { audioState: "suspended" }, peer_down: { peerStatus: "down" },
    peer_silent: { peerSilent: true }, peer_backgrounded: { peerStatus: "backgrounded" }, voice_failed: { voiceFailed: true }, engine_unavailable: { phase: "unavailable" } };
  for (const [reason, patch] of Object.entries(real)) assert.equal(evaluateGuard({ ...base, ...patch, ignoreOwnRecognizer: true }).reason, reason);
  assert.equal(REAL_VOICE_GRACE_MS, 3000);
  assert.equal(VOICE_FAIL_REAL_MS, 5000);
  assert.deepEqual([...NO_GRACE_REASONS].sort(), ["audio_blocked", "peer_backgrounded", "voice_failed"]);
});

// ------------------------------------------------------------------------------------------------------------------ 1. my own recognizer
test("1: my OWN recognizer reconnecting does not unmute the other person's real voice (switch on); it did before (switch off)", async () => {
  const t = await translating();
  t.rec().fail("connection lost", 4); // ConnectionFailure: my recognizer reconnects
  await settle();
  for (let i = 0; i < 8; i++) { await t.tick(); assert.equal(t.muted(), true, `still muted after ${(i + 1) * 0.5} s`); }
  assert.equal(t.st().fallbackReason, null);
  const off = await translating({ features: {} });
  off.rec().fail("connection lost", 4);
  await settle();
  await off.tick();
  assert.equal(off.muted(), false, "old behaviour: unmuted at once");
  assert.equal(off.st().fallbackReason, "reconnecting");
});

// ------------------------------------------------------------------------------------------------------------------ 2. short trouble
test("2: a blip under 3 s (the other side down for 1.5 s) is not heard: the real voice stays muted, counted as held back", async () => {
  const t = await translating();
  t.peer.level = 0.2; // the other person is speaking
  t.status("down");
  for (let i = 0; i < 3; i++) { await t.tick(); assert.equal(t.muted(), true); assert.equal(t.st().translationStatus === "unavailable", false, "no message during the wait"); }
  t.status("ok");
  await t.tick();
  assert.equal(t.muted(), true);
  const h = await t.health();
  assert.deepEqual([h.rvGrace, h.rvUnmute, h.rvPDown, h.rvSec], [1, 0, 0, 0]);
  assert.equal(t.diag("real voice kept muted: the trouble was over within 3 s")[0].why, "peer_down");
});

test("2 + 4: trouble that lasts gives the real voice back at 3 s, with the message, never later (the other person speaking is never left in silence longer)", async () => {
  const t = await translating();
  t.peer.level = 0.2;
  t.status("stalled");
  await t.tick(2500);
  assert.equal(t.muted(), true, "2.5 s: still waiting");
  await t.tick(1000);
  assert.equal(t.muted(), false, "by 3.5 s the real voice is back");
  assert.equal(t.st().fallbackReason, "peer_stalled");
  assert.equal(t.st().translationStatus, "unavailable", "with the message");
  t.status("ok");
  await t.tick();
  assert.equal(t.muted(), true, "muted again the moment it is over");
  const h = await t.health();
  assert.deepEqual([h.rvUnmute, h.rvPStall, h.rvLast, h.rvGrace], [1, 1, "peer_stalled", 0]);
  assert.ok(h.rvSec >= 0 && h.rvSec <= 1, `seconds back: ${h.rvSec}`);
});

test("2: no wait for audio blocked or the other person in the background: the real voice comes back at the next check", async () => {
  const t = await translating();
  t.status("backgrounded");
  await t.tick();
  assert.equal(t.muted(), false);
  assert.equal(t.st().fallbackReason, "peer_backgrounded");
  t.status("ok");
  await t.tick();
  assert.equal(t.muted(), true);
  t.audio.state = "suspended";
  await t.tick();
  assert.equal(t.muted(), false);
  assert.equal(t.st().fallbackReason, "audio_blocked");
  t.audio.state = "running";
  await t.tick();
  const h = await t.health();
  assert.deepEqual([h.rvPBg, h.rvAudio, h.rvUnmute], [1, 1, 2]);
});

test("2 (switch off): the old behaviour, the real voice comes back at once for a blip", async () => {
  const t = await translating({ features: {} });
  t.status("down");
  await t.tick();
  assert.equal(t.muted(), false);
  t.status("ok");
  await t.tick();
  const h = await t.health();
  assert.deepEqual([h.rvPDown, h.rvUnmute, h.rvGrace], [1, 1, 0], "counted with the switch off too");
});

// ------------------------------------------------------------------------------------------------------------------ 3. a failed voice item
test("3: after a failed voice item the real voice is back at once, and muted again when the next translated voice starts", async () => {
  const t = await translating();
  t.sdk.log.synths.at(-1).fail = true;
  t.caption();
  await settle(); await settle(); await t.tick(100);
  assert.equal(t.muted(), false, "the sentence was lost: hear what follows");
  assert.equal(t.st().fallbackReason, "voice_failed");
  t.sdk.log.synths.at(-1).fail = false;
  t.caption({ text: "Take a seat", tr: { de: "Nehmen Sie Platz" } });
  await settle(); await settle(); await settle();
  assert.ok(t.audio.bufferSources.some((s) => s.started), "the next translated voice started");
  assert.equal(t.muted(), true, "muted again as soon as it started (well before 5 s)");
  const h = await t.health();
  assert.equal(h.rvVoice, 1);
});

test("3: with no next voice, the real voice stays back for 5 s at most (not 15 s); switch off: 15 s", async () => {
  const t = await translating();
  t.sdk.log.synths.at(-1).fail = true;
  t.caption();
  await settle(); await settle(); await t.tick(100);
  assert.equal(t.muted(), false);
  await t.tick(4400);
  assert.equal(t.muted(), false, "4.5 s");
  await t.tick(1000);
  assert.equal(t.muted(), true, "muted again by 5.5 s");
  const off = await translating({ features: {} });
  off.sdk.log.synths.at(-1).fail = true;
  off.caption();
  await settle(); await settle(); await off.tick(100);
  await off.tick(10000);
  assert.equal(off.muted(), false, "old: still back after 10 s");
  await off.tick(5500);
  assert.equal(off.muted(), true, "old: 15 s");
});

// ------------------------------------------------------------------------------------------------------------------ 4. safety
test("4: translation really down (the token is refused for good) gives the real voice back with the message within 3 s of the refusal", async () => {
  const t = await translating({ tokenError: httpError(403, { code: "not_participant" }) });
  // the token is refreshed before it runs out (600 s): that refresh is refused for good
  let refusedAt = null, backAt = null;
  for (let i = 0; i < 1300 && backAt === null; i++) {
    await t.tick();
    if (refusedAt === null && t.diag("speech token refused").length) refusedAt = t.clock.now();
    if (refusedAt !== null && !t.muted()) backAt = t.clock.now();
  }
  assert.ok(refusedAt !== null, "the refresh was refused");
  assert.ok(backAt !== null && backAt - refusedAt <= REAL_VOICE_GRACE_MS + 500, `back ${backAt === null ? "never" : backAt - refusedAt + " ms"} after the refusal`);
  assert.equal(t.st().fallbackReason, "token_failed");
  assert.equal(t.st().translationStatus, "unavailable");
  const h = await t.health();
  assert.deepEqual([h.rvToken, h.rvLast], [1, "token_failed"]);
});

test("4: the other side silent (no heartbeat, no caption, no status) while the call is connected: the real voice is back within 3 s of the trouble", async () => {
  const t = await translating();
  t.engine.setCallConnected(true);
  t.peer.level = 0.2;
  let firstSilentAt = null, backAt = null;
  for (let i = 0; i < 40 && backAt === null; i++) {
    await t.tick();
    if (firstSilentAt === null && t.diag("no sign of life from the other side").length) firstSilentAt = t.clock.now();
    if (!t.muted()) backAt = t.clock.now();
  }
  assert.ok(firstSilentAt !== null && backAt !== null);
  assert.ok(backAt - firstSilentAt <= REAL_VOICE_GRACE_MS + 500, `${backAt - firstSilentAt} ms`);
  assert.equal(t.st().fallbackReason, "peer_silent");
  assert.equal(t.st().translationStatus, "unavailable");
});

// ------------------------------------------------------------------------------------------------------------------ 5. the health line
test("5: every reason has its counter in the health line (and the server's list matches)", async () => {
  for (const key of ["rvUnmute", "rvSec", "rvGrace", "rvLast", ...new Set(Object.values(REAL_VOICE_REASON_KEYS)), "rvOther"]) assert.ok(key in HEALTH_FIELDS, key);
  const t = await translating();
  const h = await t.health();
  for (const key of Object.keys(HEALTH_FIELDS).filter((k) => k.startsWith("rv"))) assert.ok(key in h, key);
  assert.equal(h.rvLast, "none");
});
