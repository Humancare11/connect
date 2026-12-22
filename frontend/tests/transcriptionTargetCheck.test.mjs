// TRANSCRIPT_TARGET_CHECK: a final without a translation that was asked for (seen after the listener changed language mid-call: adding a
// target to a RUNNING recognizer did not take effect). Logged, a new session with the right targets is swapped in at the pause, and the
// sentence itself is translated again from its own audio and sent once more. Run: node --test tests/transcriptionTargetCheck.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRecognizerController } from "../src/features/translation/recognizerController.js";
import { createCaptionReceiver, createCaptionSender } from "../src/features/translation/captionProtocol.js";
import { createClock, settle } from "./helpers/fakeClock.mjs";
import { createFakeSdk } from "./helpers/fakeSdk.mjs";
import { startSide, APPT } from "./helpers/engineHarness.mjs";

function setup(over = {}) {
  const clock = createClock();
  const sdk = createFakeSdk();
  const out = { finals: [] };
  let sink = null;
  const ctl = createRecognizerController({
    sdk, getToken: async () => ({ token: "tok", region: "eastus" }), attachSink: (fn) => { sink = fn; },
    onFinal: (f) => out.finals.push(f), nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5,
    checkTargets: true, keepClips: true, ...over,
  });
  // 100 ms of audio per write: 1600 samples, each sample = its own index (so the clip can be checked exactly)
  let n = 0;
  const write = (chunks = 1) => { for (let c = 0; c < chunks; c++) { const a = new Int16Array(1600); for (let i = 0; i < 1600; i++) a[i] = (n++) % 30000; if (sink) sink(a.buffer); } };
  return { clock, sdk, out, ctl, write, live: () => sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1) };
}

test("a final that lacks a requested target carries the missing targets, the requested list and its own audio (offset and length, plus 300 ms each side)", async () => {
  const { ctl, out, write, live } = setup();
  await ctl.start({ mode: "detect", candidates: ["en-IN", "hi-IN"], targets: ["en", "hi"] });
  write(30); // 3 s
  live().finish("How are you", { en: "How are you" }, { lang: "en-IN", conf: 0.9, durationMs: 1000, offsetMs: 1000 });
  const f = out.finals[0];
  assert.deepEqual(f.missing, ["hi"]);
  assert.deepEqual(f.requested, ["en", "hi"]);
  assert.equal(f.clip.length, Math.round(1.6 * 16000), "0.7 s to 2.3 s");
  assert.equal(f.clip[0], Math.round(0.7 * 16000), "starts 300 ms before the sentence");
  assert.equal(f.offsetMs, undefined, "the offset is used here only");
  live().finish("Fine", { en: "Fine", hi: "ठीक" }, { lang: "en-IN", conf: 0.9, durationMs: 500, offsetMs: 2500 });
  assert.equal(out.finals[1].missing, undefined, "nothing missing: nothing added");
});

test("without keepClips nothing is kept (no clip), but the missing targets are still reported", async () => {
  const { ctl, out, write, live } = setup({ keepClips: false });
  await ctl.start({ mode: "detect", candidates: ["en-IN"], targets: ["en", "hi"] });
  write(10);
  live().finish("Hi there", { en: "Hi there" }, { lang: "en-IN", conf: 0.9, durationMs: 500, offsetMs: 100 });
  assert.deepEqual([out.finals[0].missing, out.finals[0].clip], [["hi"], null]);
});

test("swapSession: a new session with the same settings and the current targets starts at the pause; the old one is let go after it", async () => {
  const { ctl, sdk, write, live } = setup();
  await ctl.start({ mode: "fixed", locale: "en-IN", targets: ["en"] });
  ctl.setTargets(["en", "hi"]);
  const first = live();
  assert.equal(ctl.swapSession(), true);
  write(2);
  first.finish("Okay then", { en: "Okay then" }, { lang: "en-IN", conf: 0.9, durationMs: 500, offsetMs: 0 }); // a pause
  await settle(); await settle();
  const second = live();
  assert.notEqual(second, first);
  assert.deepEqual(second.cfg.targets, ["en", "hi"]);
  assert.equal(second.cfg.speechRecognitionLanguage, "en-IN");
  assert.equal(first.closed || first.stopped, true);
  assert.equal(sdk.log.recognizers.filter((r) => r.started).length, 2);
});

test("retranslate: a one-shot recognizer for the sentence's language and the missing targets is given exactly the clip (+1 s silence) and returns the translation", async () => {
  const { ctl, sdk } = setup();
  await ctl.start({ mode: "detect", candidates: ["en-IN"], targets: ["en", "hi"] });
  sdk.onceAnswer = { text: "How are you", tr: { hi: "आप कैसे हैं" } };
  const clip = new Int16Array(8000).fill(7);
  const res = await ctl.retranslate({ clip, srcLang: "en-IN", targets: ["hi"] });
  assert.deepEqual(res, { tr: { hi: "आप कैसे हैं" } });
  const once = sdk.log.recognizers.at(-1);
  assert.equal(once.cfg.speechRecognitionLanguage, "en-IN");
  assert.deepEqual(once.cfg.targets, ["hi"]);
  const push = sdk.log.pushes.at(-1);
  assert.equal(push.written[0].byteLength, 16000, "the clip");
  assert.equal(push.written[1].byteLength, 32000, "1 s of silence");
  assert.equal(push.closed, true);
  assert.equal(once.closed, true);
});

test("retranslate: no answer within the time limit, an error, or nothing to work with -> null", async () => {
  const { ctl, sdk, clock } = setup();
  await ctl.start({ mode: "detect", candidates: ["en-IN"], targets: ["en", "hi"] });
  const p = ctl.retranslate({ clip: new Int16Array(100), srcLang: "en-IN", targets: ["hi"], timeoutMs: 8000 });
  await settle(); await clock.advance(8100);
  assert.equal(await p, null);
  const q = ctl.retranslate({ clip: new Int16Array(100), srcLang: "en-IN", targets: ["hi"] });
  await settle(); sdk.log.recognizers.at(-1).failOnce();
  assert.equal(await q, null);
  assert.equal(await ctl.retranslate({ clip: null, srcLang: "en-IN", targets: ["hi"] }), null);
  assert.equal(await ctl.retranslate({ clip: new Int16Array(10), srcLang: "", targets: ["hi"] }), null);
});

test("sender and receiver: the second copy has its own id and re = the first copy's id; it does not change the ids of what is being said now", () => {
  const sent = [];
  const s = createCaptionSender({ send: (m) => sent.push(m), prefix: "pabcdefgh" });
  const id = s.final({ text: "How are you", tr: { en: "How are you" }, srcLang: "en-IN", confidence: 0.9 });
  const next = s.nextId();
  s.retranslated({ text: "How are you", tr: { en: "How are you", hi: "आप कैसे हैं" }, srcLang: "en-IN", confidence: 0.9 }, id);
  assert.equal(s.nextId(), next);
  assert.deepEqual([sent[1].id, sent[1].re, sent[1].final], [`${id}-r`, id, true]);
  const voiced = [], rows = [];
  const rx = createCaptionReceiver({ role: "patient", getMyLang: () => "hi", onVoice: (v) => voiced.push(v), onTranscript: (e) => rows.push(e) });
  rx.handle({ ...sent[0], from: "doctor" });
  rx.handle({ ...sent[1], from: "doctor" });
  assert.equal(voiced.length, 1, "spoken once: the copy with the translation");
  assert.equal(voiced[0].text, "आप कैसे हैं");
  assert.equal(rows[1].re, id);
});

// ------------------------------------------------------------------------------------------------------------------ in the engine
const ON = { targetCheck: true, reliableCaptions: true };

test("engine (speaker): a final without the listener's language is logged and counted, a new session is swapped in, and the sentence is sent again translated", async () => {
  const t = await startSide({ role: "doctor", features: ON, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(3000);
  t.sdk.onceAnswer = { text: "How are you", tr: { hi: "आप कैसे हैं" } };
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 1000 });
  await t.talk(500);
  const finals = t.sent("caption").filter((c) => c.final);
  assert.equal(finals.length, 2);
  assert.equal(finals[0].tr.hi, undefined);
  assert.deepEqual([finals[1].re, finals[1].tr.hi, finals[1].tr.en], [finals[0].id, "आप कैसे हैं", "How are you feeling"]);
  const missing = t.diag("translation target missing")[0];
  assert.deepEqual([missing.requested.includes("hi"), missing.received, missing.missing], [true, ["en"], ["hi"]]);
  assert.ok(t.rec().cfg.targets.includes("hi"), "the new session translates into Hindi from the start");
  const h = await t.health();
  assert.deepEqual([h.trMiss, h.trRetrOk, h.trRetrFail], [1, 1, 0]);
  assert.ok(h.trSwap >= 1);
});

test("engine (speaker): the listener changes language -> a new session with the new target starts at the next pause (switch on); not with it off", async () => {
  const on = await startSide({ role: "doctor", features: ON, browserLanguages: ["en-IN"] });
  const first = on.rec();
  on.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await on.talk(2000); // 1.5 s of quiet is a pause
  assert.notEqual(on.rec(), first);
  assert.ok(on.rec().cfg.targets.includes("hi"));
  const off = await startSide({ role: "doctor", features: { reliableCaptions: true }, browserLanguages: ["en-IN"] });
  const firstOff = off.rec();
  off.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await off.talk(2000);
  assert.equal(off.rec(), firstOff, "old behaviour: the target is only added to the running session");
  assert.ok(firstOff.added.includes("hi"));
});

test("engine (speaker), switch off: the missing target is still logged and counted, nothing else happens", async () => {
  const t = await startSide({ role: "doctor", features: { reliableCaptions: true }, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(2000);
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 500 });
  await t.talk(500);
  assert.equal(t.sent("caption").filter((c) => c.final).length, 1);
  assert.equal(t.diag("translation target missing").length, 1);
  assert.equal(t.sdk.log.onceAsked || 0, 0);
});

test("engine (listener): the translated second copy takes the first copy's place in the transcript and is spoken", async () => {
  const t = await startSide({ role: "patient", features: ON });
  t.engine.setReadLanguage("hi");
  await t.talk(500);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "dabcdefgh-3", final: true, text: "How are you", srcLang: "en-IN", conf: 0.9, tr: { en: "How are you" }, at: 1 });
  await t.talk(200);
  assert.equal(t.audio.bufferSources.length, 0, "no Hindi: not spoken");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "dabcdefgh-3-r", re: "dabcdefgh-3", final: true, text: "How are you", srcLang: "en-IN", conf: 0.9, tr: { en: "How are you", hi: "आप कैसे हैं" }, at: 2 });
  await t.talk(300);
  assert.ok(t.audio.bufferSources.some((s) => s.started), "now spoken");
  const rows = t.st().transcript.filter((e) => e.who === "peer");
  assert.equal(rows.length, 1, "one row, not two");
  assert.deepEqual([rows[0].tr.hi, rows[0].retranslated], ["आप कैसे हैं", true]);
});
