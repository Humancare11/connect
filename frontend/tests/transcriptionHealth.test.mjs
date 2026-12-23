// The live translation health line (healthStats.js) and the read-only stats() it reads from the token manager and the voice queue.
// Numbers and codes only, never any words. Run: node --test tests/transcriptionHealth.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createHealthMonitor, healthLine, HEALTH_FIELDS, MAX_INT, TRANSLATION_EVENTS } from "../src/features/translation/healthStats.js";
import { createTokenManager } from "../src/features/translation/tokenManager.js";
import { createVoiceQueue } from "../src/features/translation/voiceQueue.js";
import { createClock, settle, httpError } from "./helpers/fakeClock.mjs";

// Every field is an integer in -1..MAX_INT, a boolean, a build id, or one of its listed codes: the same rule the server applies.
export function assertHealthShape(snap) {
  assert.deepEqual(Object.keys(snap), Object.keys(HEALTH_FIELDS), "exactly the listed fields, in order");
  for (const [k, spec] of Object.entries(HEALTH_FIELDS)) {
    const v = snap[k];
    if (spec.type === "int") assert.ok(Number.isInteger(v) && v >= -1 && v <= MAX_INT, `${k}=${v}`);
    else if (spec.type === "bool") assert.equal(typeof v, "boolean", k);
    else if (spec.type === "build") assert.match(v, /^([0-9a-f]{4,40}|unknown)$/, k);
    else assert.ok(spec.values.includes(v), `${k}=${v}`);
  }
}

test("a snapshot has every listed field with a valid value, even from empty or strange parts (words and unknown codes never get through)", () => {
  const clock = createClock(1000);
  const h = createHealthMonitor({ now: clock.now });
  assertHealthShape(h.snapshot());
  const odd = h.snapshot({
    build: "Robert'); DROP", role: "admin", why: "because", callSec: -5, vis: "I have chest pain", audio: "loud",
    token: { ageMs: 1e15, expiresInMs: NaN, lastCode: "my name is Asha", permanentReason: "free text", lastStatus: 4290 },
    voice: { queued: "3" }, recStatus: "talking", micStall: "coughing", peerStatus: "sad", transport: "carrier pigeon", text: "secret words",
  });
  assertHealthShape(odd);
  assert.equal(odd.build, "unknown"); assert.equal(odd.role, "patient"); assert.equal(odd.vis, "unknown"); assert.equal(odd.tokCode, "other");
  assert.equal(odd.tokAge, MAX_INT); assert.equal(odd.tokLeft, -1); assert.equal(odd.tokSt, 999); assert.equal(odd.callSec, -1);
  const line = healthLine(odd);
  for (const word of ["Robert", "chest", "Asha", "free text", "secret", "pigeon", "talking"]) assert.ok(!line.includes(word), word);
});

test("captions: finals and partials counted both ways; one sent while the socket is down or before the room re-join is confirmed is counted apart", async () => {
  const clock = createClock(1000);
  const h = createHealthMonitor({ now: clock.now });
  h.captionSent({ final: false, connected: true });
  h.captionSent({ final: true, connected: true });
  h.captionReceived({ final: true });
  h.captionReceived({ final: false });
  assert.equal(h.socketDisconnected("transport close"), "transport_close");
  h.captionSent({ final: true, connected: false });
  await clock.advance(4000);
  assert.deepEqual(h.socketConnected(), { offlineMs: 4000 });
  h.captionSent({ final: true, connected: true }); // back on the socket, but not in the room yet: the server refuses it (not_in_room)
  await clock.advance(1500);
  assert.deepEqual(h.roomJoined(), { rejoinMs: 1500 });
  assert.equal(h.roomJoined(), null, "a join that follows no reconnect is not a re-join");
  h.captionSent({ final: true, connected: true });
  const s = h.snapshot();
  assert.deepEqual([s.capSF, s.capSP, s.capRF, s.capRP, s.capOff, s.capPreJoin], [4, 1, 1, 1, 1, 1]);
  assert.deepEqual([s.sockDisc, s.sockWhy, s.sockRe, s.rejoinMs, s.room], [1, "transport_close", 1, 1500, "joined"]);
  assert.equal(s.capSAgo, 0);
  assert.equal(s.capRAgo, 5500);
});

test("the first connect is not a reconnect; unknown disconnect reasons become 'other'", () => {
  const h = createHealthMonitor();
  assert.equal(h.socketConnected(), null);
  assert.equal(h.socketDisconnected("something new"), "other");
  assert.equal(h.snapshot().room, "waiting");
});

test("refusals: only this feature's events are counted, by code; a call-signaling refusal is left to the call", () => {
  const h = createHealthMonitor();
  assert.ok(TRANSLATION_EVENTS.has("caption"));
  assert.equal(h.rejected("caption", "not_in_room"), true);
  assert.equal(h.rejected("tr-status", "not_in_room"), true);
  assert.equal(h.rejected("caption", "rate_limited"), true);
  assert.equal(h.rejected("lang-changed", "brand_new_code"), true);
  assert.equal(h.rejected("video-offer", "not_in_room"), false);
  const s = h.snapshot();
  assert.deepEqual([s.rejRoom, s.rejRate, s.rejBad, s.rejRole, s.rejOther], [2, 1, 0, 0, 1]);
});

test("recognizer sessions, cancellations by Azure error code, token applications and Azure connections", () => {
  const h = createHealthMonitor();
  h.recognizerStarted(); h.recognizerStarted(); h.recognizerEnded();
  assert.equal(h.recognizerCanceled({ errorName: "ConnectionFailure" }), "ConnectionFailure");
  assert.equal(h.recognizerCanceled({ errorName: "AuthenticationFailure" }), "AuthenticationFailure");
  assert.equal(h.recognizerCanceled({ errorName: "Mystery" }), "other");
  h.tokenApplied({ recognizer: true, synth: false });
  h.tokenApplied({ recognizer: true, synth: true });
  h.azureConnection("recognizer", true, 61000);
  h.azureConnection("recognizer", false);
  h.azureConnection("synth", true, 5000);
  h.voiceSlow();
  const s = h.snapshot();
  assert.deepEqual([s.recStart, s.recEnd, s.recCan, s.canConn, s.canAuth, s.canOther, s.recLastCan], [2, 1, 3, 1, 1, 1, "other"]);
  assert.deepEqual([s.tokApR, s.tokApS], [2, 1]);
  assert.deepEqual([s.azROpen, s.azRClose, s.azRTokAge, s.azSOpen, s.azSClose, s.azSTokAge], [1, 1, 61000, 1, 0, 5000]);
  assert.equal(s.vSlow, 1);
});

test("the health line fits the server's 4 KB limit even with every number at its largest (raised from 3 KB on 23 Dec, server and client together)", () => {
  const h = createHealthMonitor();
  const big = h.snapshot({ callSec: 1e12, token: { ageMs: 1e12, expiresInMs: 1e12, refreshes: 1e12, failures: 1e12 }, voice: { queued: 1e12, played: 1e12, failed: 1e12, dropped: 1e12, waiting: 1e12, oldestWaitingMs: 1e12, currentMs: 1e12 }, uploader: { accepted: 1e12, failedAttempts: 1e12, queued: 1e12, rejected: 1e12 }, resultAgoMs: 1e12, micLoudAgoMs: 1e12, peerAgoMs: 1e12, build: "0123456789abcdef0123456789abcdef01234567" });
  for (const [k, spec] of Object.entries(HEALTH_FIELDS)) if (spec.type === "int" && !["v"].includes(k)) big[k] = MAX_INT;
  assert.ok(Buffer.byteLength(JSON.stringify(big)) < 4096, String(Buffer.byteLength(JSON.stringify(big))));
});

test("token manager stats(): refreshes, failures with status and code, the permanent stop's reason; never the token itself", async () => {
  const clock = createClock(0);
  const answers = [{ token: "tok-A", region: "eastus", expiresInSeconds: 600 }, httpError(429, { code: "appointment_cap" })];
  const errors = [];
  const tm = createTokenManager({
    fetchToken: async () => { const a = answers.shift(); if (a instanceof Error) throw a; return a; },
    onRefreshError: (e) => errors.push(e),
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5,
  });
  assert.deepEqual(tm.stats(), { ageMs: -1, expiresInMs: -1, refreshes: 0, failures: 0, lastStatus: 0, lastCode: "", permanentlyFailed: false, permanentReason: "" });
  await tm.getToken();
  await clock.advance(30000);
  let s = tm.stats();
  assert.deepEqual([s.ageMs, s.expiresInMs, s.refreshes, s.lastStatus], [30000, 570000, 1, 200]);
  await clock.advance(540000); // the refresh 60 s before it runs out is refused: the per-appointment cap
  await settle();
  s = tm.stats();
  assert.deepEqual([s.failures, s.lastStatus, s.lastCode, s.permanentlyFailed, s.permanentReason], [1, 429, "appointment_cap", true, "appointment_cap"]);
  assert.deepEqual(errors, [{ status: 429, code: "appointment_cap" }]);
  assert.ok(!JSON.stringify(s).includes("tok-A"), "the token is never in the stats");
  tm.stop();
});

test("voice queue stats(): queued, finished, failed, dropped, waiting, and how long the current and the oldest waiting item have been there", async () => {
  const clock = createClock(0);
  const pending = [];
  const q = createVoiceQueue({ speak: (item) => new Promise((res, rej) => pending.push({ item, res, rej })), now: clock.now });
  assert.deepEqual(q.stats(), { queued: 0, played: 0, failed: 0, dropped: 0, timedOut: 0, waiting: 0, oldestWaitingMs: -1, currentMs: -1 });
  q.enqueue({ id: 1 });
  await clock.advance(1000);
  q.enqueue({ id: 2 });
  await clock.advance(11000);
  let s = q.stats();
  assert.deepEqual([s.queued, s.waiting, s.currentMs, s.oldestWaitingMs], [2, 1, 12000, 11000], "item 1 has been speaking for 12 s: stuck");
  pending.shift().res();
  await settle();
  pending.shift().rej(new Error("synthesis failed"));
  await settle();
  q.enqueue({ id: 3 }); q.enqueue({ id: 4 }); q.enqueue({ id: 5 }); q.enqueue({ id: 6 }); q.enqueue({ id: 7 }); // 3 speaks, 4-7 wait, the oldest of them is dropped
  s = q.stats();
  assert.deepEqual([s.played, s.failed, s.dropped, s.waiting], [1, 1, 1, 3]);
  q.clear();
  assert.equal(q.stats().dropped, 4, "clear() drops what was waiting");
});
