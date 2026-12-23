// TRANSCRIPT_SECOND_OPINION: an unsure, Hinglish or not-understood sentence is recognized ONCE more, from its own audio, in the other
// language of the call; the clearly better result is kept (3 s extra at most). 2 confident sentences in a row in the other language switch
// the main language. Includes a doctor who really switches to Hindi and back. Run: node --test tests/transcriptionSecondOpinion.test.mjs
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTermsCall, feedAudio } from "./helpers/termsCall.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const ALL = ["en", "hi", "es"];
setEnabledLanguages(ALL);
afterEach(() => setEnabledLanguages(ALL));

const ON = { features: { expectedLanguage: true, secondOpinion: true, hinglish: true, reliableCaptions: true } };
const settleAll = async () => { for (let i = 0; i < 6; i++) await settle(); };
const pause = async (call) => { await call.advance(2000); await settleAll(); };
const live = (side) => side.sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1);
const listensFor = (side) => { const r = live(side); return r.auto ? { detect: r.auto.languages } : { fixed: r.cfg.speechRecognitionLanguage }; };
const diags = (side, what) => side.logs.filter(([w]) => w === `[tr-diag] ${what}`).map(([, d]) => d);
const captions = (call, role) => call.sent(role, "caption").map((w) => w.payload).filter((p) => p.final);

// The speaker says a sentence: ~3.4 s of audio reaches the recognizer, then Azure's final for the last 2 s of it.
async function speak(side, text, tr, extra = {}) {
  feedAudio(side.audio, 40);
  const r = live(side);
  const samples = r.audio.push.written.reduce((n, b) => n + b.byteLength / 2, 0);
  const durationMs = extra.durationMs || 2000;
  r.finish(text, tr, { lang: r.cfg.speechRecognitionLanguage || "en-IN", conf: 0.9, durationMs, offsetMs: Math.round(samples / 16) - durationMs - 400, ...extra });
  await settleAll();
}
async function setup(config = ON, answer = null) {
  const call = createTermsCall({ config });
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  for (const side of [patient, doctor]) side.sdk.onceAnswer = (cfg) => (answer ? answer(cfg) : null);
  patient.engine.setMyLanguage("hi");
  doctor.engine.setMyLanguage("en");
  await pause(call);
  assert.deepEqual([listensFor(doctor), listensFor(patient)], [{ fixed: "en-IN" }, { fixed: "hi-IN" }]);
  return { call, patient, doctor };
}
// What Azure gives when the audio is really this language and it listens for `locale`
const hindiSit = { text: "कृपया बैठ जाइए और थोड़ी देर आराम कीजिए", tr: { en: "Please sit down and rest for a while" } };
const hindiWater = { text: "दिन भर में खूब पानी पीते रहिए आप", tr: { en: "Keep drinking plenty of water through the day" } };
const englishBack = { text: "Now tell me when the pain started exactly", tr: { hi: "अब मुझे बताइए कि दर्द ठीक कब शुरू हुआ" } };
const englishWalk = { text: "Please try to walk a little every evening", tr: { hi: "कृपया हर शाम थोड़ा चलने की कोशिश करें" } };

test("a doctor who really switches to Hindi: each Hindi sentence is recognized again in Hindi and sent as Hindi; 2 in a row make Hindi the main language; 2 English sentences switch back", async () => {
  // the one-shot answers what the audio "really" is: Hindi while the doctor speaks Hindi, English after
  let really = hindiSit;
  const { call, patient, doctor } = await setup(ON, (cfg) => (cfg.speechRecognitionLanguage === "hi-IN" && really.text.match(/[\u0900-\u097F]/)
    ? { text: really.text, tr: really.tr, extra: { conf: 0.91 } }
    : cfg.speechRecognitionLanguage === "en-IN" && !really.text.match(/[\u0900-\u097F]/) ? { text: really.text, tr: really.tr, extra: { conf: 0.92 } } : { text: "x y z", tr: {}, extra: { conf: 0.2 } }));
  // 1st Hindi sentence: the English model makes unsure English of it
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi", hi: "क्रिप" }, { conf: 0.45 });
  let sent = captions(call, "doctor").at(-1);
  assert.equal(sent.srcLang, "hi-IN");
  assert.equal(sent.text, hindiSit.text);
  assert.equal(sent.tr.en, hindiSit.tr.en);
  assert.deepEqual(listensFor(doctor), { fixed: "en-IN" }, "one sentence does not switch");
  // the patient (hears Hindi) gets the doctor's own Hindi words and they are spoken
  assert.equal(patient.state().subtitle && patient.state().subtitle.text, hindiSit.text);
  // 2nd Hindi sentence in a row: Hindi becomes the doctor's main language at the next pause
  really = hindiWater;
  await speak(doctor, "din bhar mein khoob paani", { en: "din bhar mein khoob paani", hi: "दिन" }, { conf: 0.5 });
  assert.equal(captions(call, "doctor").at(-1).srcLang, "hi-IN");
  assert.equal(diags(doctor, "main language switched").length, 1);
  await pause(call);
  assert.deepEqual(listensFor(doctor), { fixed: "hi-IN" });
  // now the doctor speaks English again: the Hindi model is unsure, English wins twice, back to en-IN
  really = englishBack;
  await speak(doctor, "नाउ टेल मी", { en: "now tell me", hi: "नाउ टेल मी" }, { conf: 0.4 });
  assert.equal(captions(call, "doctor").at(-1).srcLang, "en-IN");
  assert.equal(captions(call, "doctor").at(-1).tr.hi, englishBack.tr.hi);
  really = englishWalk;
  await speak(doctor, "प्लीज़ ट्राई टू वॉक", { en: "please try to walk", hi: "प्लीज़" }, { conf: 0.42 });
  await pause(call);
  assert.deepEqual(listensFor(doctor), { fixed: "en-IN" }, "back to the expected language");
  assert.equal(diags(doctor, "main language switched").length, 2);
  // the saved transcript has what was really said, in the language it was said in
  await call.advance(2500); await settleAll();
  assert.deepEqual(doctor.calls.items.filter((i) => i.type === "line").map((i) => i.sourceLang), ["hi-IN", "hi-IN", "en-IN", "en-IN"]);
  assert.deepEqual(doctor.calls.items.filter((i) => i.type === "line").map((i) => i.original), [hindiSit.text, hindiWater.text, englishBack.text, englishWalk.text]);
});

test("a confident sentence in the main language between two Hindi ones: no switch (2 IN A ROW are needed)", async () => {
  const { call, doctor } = await setup(ON, (cfg) => (cfg.speechRecognitionLanguage === "hi-IN" ? { text: hindiSit.text, tr: hindiSit.tr, extra: { conf: 0.9 } } : null));
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi" }, { conf: 0.45 });
  await speak(doctor, "How long have you had this pain in your back", { en: "How long have you had this pain in your back", hi: "आपको यह दर्द कब से है" }, { conf: 0.93 });
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi" }, { conf: 0.45 });
  await pause(call);
  assert.equal(diags(doctor, "main language switched").length, 0);
  assert.deepEqual(listensFor(doctor), { fixed: "en-IN" });
});

test("the second opinion is not clearly better: the first result is kept (and the main language stays)", async () => {
  const { call, doctor } = await setup(ON, () => ({ text: "कुछ और", tr: { en: "something else" }, extra: { conf: 0.6 } }));
  await speak(doctor, "I think the dose is fine for now", { en: "I think the dose is fine for now", hi: "मुझे लगता है" }, { conf: 0.55 });
  const sent = captions(call, "doctor").at(-1);
  assert.equal(sent.srcLang, "en-IN");
  assert.equal(sent.text, "I think the dose is fine for now");
  assert.equal(diags(doctor, "second opinion").at(-1).outcome, "disagrees");
});

test("a second opinion needs every requested translation: one without the listener's language does not win", async () => {
  const { call, doctor } = await setup(ON, () => ({ text: "कृपया बैठ जाइए", tr: {}, extra: { conf: 0.95 } }));
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi", hi: "क्रिप" }, { conf: 0.45 });
  assert.equal(captions(call, "doctor").at(-1).srcLang, "en-IN");
});

test("no answer within 3 s: the first result is sent then (counted late), and a sentence said meanwhile waits its turn (order kept)", async () => {
  const { call, doctor } = await setup(ON, () => null);
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi", hi: "क्रिप" }, { conf: 0.45 });
  await speak(doctor, "How long have you had this pain in your back", { en: "How long have you had this pain in your back", hi: "आपको यह दर्द कब से है" }, { conf: 0.93 });
  const before = captions(call, "doctor").length;
  await call.advance(2900); await settleAll();
  assert.equal(captions(call, "doctor").length, before, "nothing yet: both wait");
  await call.advance(200); await settleAll();
  const two = captions(call, "doctor").slice(-2);
  assert.deepEqual(two.map((c) => c.text), ["crip a bait jayee or thodi", "How long have you had this pain in your back"]);
  assert.ok(two[0].id !== two[1].id);
  await call.advance(61000);
  const h = diags(doctor, "health").at(-1);
  assert.deepEqual([h.soTry, h.soWon, h.soLate], [1, 0, 1]);
});

test("HINGLISH heard as confident English: recognized again in Hindi (a confident Hindi result wins without a margin)", async () => {
  const { call, doctor } = await setup(ON, (cfg) => (cfg.speechRecognitionLanguage === "hi-IN" ? { text: "मुझे कल से बुखार है और सिर दर्द भी है", tr: { en: "I have had a fever since yesterday and a headache too" }, extra: { conf: 0.88 } } : null));
  await speak(doctor, "mujhe kal se bukhar hai aur sir dard bhi hai", { en: "mujhe kal se bukhar hai aur sir dard bhi hai", hi: "मुझे" }, { conf: 0.9 });
  const sent = captions(call, "doctor").at(-1);
  assert.equal(sent.srcLang, "hi-IN");
  assert.equal(sent.chk, undefined, "no Hinglish check: it is Hindi now");
});

test("loud speech with NO result in the expected language (Hindi patient speaks English): tried in English, sent when confident", async () => {
  const { call, patient } = await setup(ON, (cfg) => (cfg.speechRecognitionLanguage === "en-IN" ? { text: englishBack.text, tr: { en: englishBack.text }, extra: { conf: 0.9 } } : null));
  feedAudio(patient.audio, 40);
  const r = live(patient);
  const samples = r.audio.push.written.reduce((n, b) => n + b.byteLength / 2, 0);
  r.finish("", {}, { reason: patient.sdk.ResultReason.NoMatch, durationMs: 2000, offsetMs: Math.round(samples / 16) - 2400 });
  await settleAll();
  const sent = captions(call, "patient").at(-1);
  assert.equal(sent && sent.srcLang, "en-IN");
  assert.equal(sent.text, englishBack.text);
});

test("the switch off: no second opinion at all (no one-shot recognizer, the first result goes out at once)", async () => {
  const { call, doctor } = await setup({ features: { expectedLanguage: true, hinglish: true } }, () => ({ text: hindiSit.text, tr: hindiSit.tr, extra: { conf: 0.95 } }));
  await speak(doctor, "crip a bait jayee or thodi", { en: "crip a bait jayee or thodi", hi: "क्रिप" }, { conf: 0.45 });
  assert.equal(doctor.sdk.log.onceAsked || 0, 0);
  assert.equal(captions(call, "doctor").at(-1).srcLang, "en-IN");
});

test("[tr-health]: second opinions tried and won, and the main language switches", async () => {
  const { call, doctor } = await setup(ON, (cfg) => (cfg.speechRecognitionLanguage === "hi-IN" ? { text: hindiSit.text, tr: hindiSit.tr, extra: { conf: 0.9 } } : null));
  await speak(doctor, "crip a bait jayee or thodi", { en: "x" }, { conf: 0.45 });
  await speak(doctor, "crip a bait jayee or thodi", { en: "x" }, { conf: 0.45 });
  await pause(call);
  await call.advance(61000);
  const h = diags(doctor, "health").at(-1);
  assert.deepEqual([h.soTry, h.soWon, h.soLate, h.langSw, h.expLang], [2, 2, 0, 1, "hi"]);
});
