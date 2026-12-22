// [tr-health] measurements (numbers only, never words): finished sentences not spoken, by reason; time per stage; confidence per detected
// language. Run: node --test tests/transcriptionMeasure.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { HEALTH_FIELDS } from "../src/features/translation/healthStats.js";
import { createCaptionOutbox } from "../src/features/translation/captionOutbox.js";
import { createClock } from "./helpers/fakeClock.mjs";
import { startSide, APPT } from "./helpers/engineHarness.mjs";

const NS = ["nsFinal", "nsUnclear", "nsDose", "nsHinglish", "nsNoTr", "nsEcho", "nsVoiceOff", "nsOther"];
const ST = ["stEndMed", "stEndMax", "stRelMed", "stRelMax", "stWaitMed", "stWaitMax", "stSynMed", "stSynMax"];
const CF = ["cfEn", "cfHi", "cfEs", "cfOther", "cnEn", "cnHi", "cnEs", "cnOther"];

test("every new field is in the health line, and nothing is counted before anything happens", async () => {
  for (const k of [...NS, ...ST, ...CF]) assert.ok(k in HEALTH_FIELDS, k);
  const t = await startSide({});
  const h = await t.health();
  for (const k of NS) assert.equal(h[k], 0, k);
  for (const k of [...ST, "cfEn", "cfHi", "cfEs", "cfOther"]) assert.equal(h[k], -1, k);
});

test("not spoken, by reason: unclear, no translation, dose check, Hinglish, voice off, a failed voice item (other); what is spoken is not counted", async () => {
  const t = await startSide({ features: { doseSafety: true } });
  t.engine.setReadLanguage("de");
  await t.talk(300);
  const cap = (id, extra) => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final: true, text: "How are you", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen" }, at: 1, ...extra });
  cap("d1", {}); await t.talk(1500); // spoken
  t.audio.bufferSources.forEach((s) => s.finish()); await t.talk(200);
  cap("d2", { conf: 0.2 }); // unclear
  cap("d3", { tr: { en: "How are you" } }); // no German
  cap("d4", { text: "Take metformin 500 mg twice a day", tr: { de: "Nehmen Sie Metformin 50 mg zweimal täglich" } }); // number changed: dose check
  cap("d5", { text: "mujhe kal raat se bukhar hai", chk: true, tr: { de: "x" } }); // Hinglish (marked by the speaker)
  await t.talk(500);
  t.engine.setVoiceEnabled(false);
  cap("d6", {}); // voice off
  t.engine.setVoiceEnabled(true);
  await t.talk(500);
  t.sdk.log.synths.at(-1).fail = true;
  cap("d7", {}); // queued, the voice fails: other
  await t.talk(1000);
  const h = await t.health();
  assert.deepEqual(Object.fromEntries(NS.map((k) => [k, h[k]])), { nsFinal: 7, nsUnclear: 1, nsDose: 1, nsHinglish: 1, nsNoTr: 1, nsEcho: 0, nsVoiceOff: 1, nsOther: 1 });
});

test("time per stage: the wait behind an earlier sentence and the time to the first sound are measured on the listener", async () => {
  const t = await startSide({});
  t.engine.setReadLanguage("de");
  await t.talk(300);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1", final: true, text: "One", srcLang: "en-US", conf: 0.9, tr: { de: "Eins" }, at: 1 });
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d2", final: true, text: "Two", srcLang: "en-US", conf: 0.9, tr: { de: "Zwei" }, at: 2 });
  await t.talk(1000);
  t.audio.bufferSources[0].finish(); // the first sentence ends after 1 s: the second waited behind it
  await t.talk(500);
  const h = await t.health();
  assert.ok(h.stWaitMax >= 900, `waited ${h.stWaitMax}`);
  assert.equal(h.stWaitMed, 0, "median of [0, ~1000] with two samples is the lower one");
  assert.ok(h.stSynMed >= 0 && h.stSynMax >= 0);
});

test("time per stage on the speaker: speech end -> final (the microphone went quiet), final -> the other side (half the ack round trip)", async () => {
  const t = await startSide({ role: "doctor", features: { reliableCaptions: true }, browserLanguages: ["en-IN"] });
  await t.talk(1000); // loud
  await t.tick(700); // quiet for 0.7 s, then the final
  t.rec().finish("How are you today", { en: "How are you today", de: "x" }, { lang: "en-IN", conf: 0.9, durationMs: 1200 });
  await t.tick(300);
  const id = t.sent("caption").filter((c) => c.final)[0].id;
  t.socket.receive("caption-ack", { appointmentId: APPT, ids: [id], from: "patient" });
  const h = await t.health();
  assert.ok(h.stEndMed >= 600 && h.stEndMed <= 900, `speech end -> final ${h.stEndMed}`);
  assert.equal(h.stRelMed, 150, "acked 300 ms after it was sent: about 150 ms one way");
});

test("the ack round trip ignores a resent caption (its time says little)", async () => {
  const clock = createClock(0);
  const out = createCaptionOutbox({ emit: () => {}, now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  out.send({ id: "a" }); await clock.advance(400); out.ack(["a"]);
  out.send({ id: "b" }); await clock.advance(2500); out.ack(["b"]); // resent at 2 s
  assert.deepEqual(out.ackTimes(), [400]);
});

test("confidence per detected language of my sentences: median %, and how many", async () => {
  const t = await startSide({ role: "doctor", browserLanguages: ["en-IN"] });
  const say = (text, lang, conf) => t.rec().finish(text, { en: text }, { lang, conf, durationMs: 1500 });
  say("How are you today", "en-IN", 0.9); say("Please sit down there", "en-IN", 0.8); say("Thank you very much doctor", "en-IN", 0.95);
  say("मुझे बुखार है", "hi-IN", 0.6); say("Hola como estas hoy", "es-ES", 0.7); say("Bonjour tout le monde", "fr-FR", 0.5);
  await t.tick(100);
  const h = await t.health();
  assert.deepEqual([h.cfEn, h.cnEn, h.cfHi, h.cnHi, h.cfEs, h.cnEs, h.cfOther, h.cnOther], [90, 3, 60, 1, 70, 1, 50, 1]);
});
