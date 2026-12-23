// TRANSCRIPT_SECOND_OPINION and Hinglish (first real measure run, 23 Dec, H01 very quiet): the Hindi reading was unsure and the en-IN
// second reading "Mujhe Kal se bahut Tez Sir dard ho raha hai." WON. That is Hindi in Latin letters: evidence that the speech IS Hindi.
// It never wins, never "disagrees", never counts toward English; for "no_result" Hindi is tried again within the same 3 s.
// The app and the measuring tool use the same decision (parity test). Run: node --test tests/transcriptionSecondOpinionHinglish.test.mjs
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { decideSecondOpinion, retryInHindi } from "../src/features/translation/secondOpinion.js";
import { appDecision } from "../tools/langid/lib.mjs";
import { isHinglish } from "../src/features/translation/hinglish.js";
import { checkDoseTranslation } from "../src/features/translation/medicalTerms.js";
import { createTermsCall, feedAudio } from "./helpers/termsCall.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const ALL = ["en", "hi", "es"];
setEnabledLanguages(ALL);
afterEach(() => setEnabledLanguages(ALL));

const HINDI = "मुझे कल से बहुत तेज़ सिर दर्द हो रहा है।";
const HINGLISH = "Mujhe Kal se bahut Tez Sir dard ho raha hai.";
const T = { unclearBelow: 0.4, lowBelow: 0.7 };

test("decision: an English reading that is Hinglish never wins and never disagrees with a Hindi first reading", () => {
  for (const reason of ["unclear", "low"]) {
    const out = decideSecondOpinion({ first: { text: HINDI, confidence: reason === "low" ? 0.55 : 0.3, srcLang: "hi-IN" }, second: { text: HINGLISH, confidence: 0.93, srcLang: "en-IN", tr: { en: HINGLISH } }, reason, targets: ["en"], thresholds: T });
    assert.equal(out, "hinglish", reason);
  }
  // and for "no_result" the next step is Hindi again, never the Hinglish text
  assert.equal(decideSecondOpinion({ first: null, second: { text: HINGLISH, confidence: 0.93, srcLang: "en-IN", tr: { en: HINGLISH } }, reason: "no_result", targets: ["en"], thresholds: T }), "hinglish");
  assert.equal(retryInHindi("hinglish", "no_result"), true);
  assert.equal(retryInHindi("hinglish", "low"), false);
  // real English still wins as before
  assert.equal(decideSecondOpinion({ first: { text: "नाउ टेल मी", confidence: 0.3, srcLang: "hi-IN" }, second: { text: "Now tell me when the pain started", confidence: 0.92, srcLang: "en-IN", tr: { en: "Now tell me when the pain started", hi: "अब बताइए" } }, reason: "unclear", targets: ["en", "hi"], thresholds: T }), "won");
});

const ON = { features: { expectedLanguage: true, secondOpinion: true, hinglish: true, reliableCaptions: true, wrongLanguageCheck: true } };
const settleAll = async () => { for (let i = 0; i < 6; i++) await settle(); };
const pause = async (call) => { await call.advance(2000); await settleAll(); };
const live = (side) => side.sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1);
const listensFor = (side) => { const r = live(side); return r.auto ? { detect: r.auto.languages } : { fixed: r.cfg.speechRecognitionLanguage }; };
const captions = (call, role) => call.sent(role, "caption").map((w) => w.payload).filter((p) => p.final);
const spoken = (side) => side.sdk.log.synths.reduce((n, s) => n + s.requests.length, 0);
async function speak(side, text, tr, extra = {}) {
  feedAudio(side.audio, 40);
  const r = live(side);
  const samples = r.audio.push.written.reduce((n, b) => n + b.byteLength / 2, 0);
  r.finish(text, tr, { lang: r.cfg.speechRecognitionLanguage || "en-IN", conf: 0.9, durationMs: 2000, offsetMs: Math.round(samples / 16) - 2400, ...extra });
  await settleAll();
}
async function setup(answer) {
  const call = createTermsCall({ config: ON });
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  for (const side of [patient, doctor]) side.sdk.onceAnswer = (cfg) => answer(cfg);
  patient.engine.setMyLanguage("hi");
  doctor.engine.setMyLanguage("en");
  await pause(call);
  assert.deepEqual([listensFor(doctor), listensFor(patient)], [{ fixed: "en-IN" }, { fixed: "hi-IN" }]);
  return { call, patient, doctor };
}
const hinglishAnswer = (cfg) => (cfg.speechRecognitionLanguage === "en-IN" ? { text: HINGLISH, tr: { en: HINGLISH }, extra: { conf: 0.93 } } : null);

test("app: the patient's unsure Hindi (low) with a Hinglish second reading keeps the Hindi reading, sent as Hindi and spoken as today", async () => {
  const { call, patient, doctor } = await setup(hinglishAnswer);
  const before = spoken(doctor);
  await speak(patient, HINDI, { en: "I have had a very bad headache since yesterday." }, { conf: 0.55 });
  const sent = captions(call, "patient").at(-1);
  assert.equal(sent.srcLang, "hi-IN");
  assert.equal(sent.text, HINDI, "the Hindi reading, never the Hinglish text");
  assert.equal(sent.conf, 0.55, "its own confidence, never raised");
  assert.equal(sent.chk, undefined, "not marked: low Hindi translated to English is spoken as today");
  assert.ok(spoken(doctor) > before, "spoken to the doctor");
});

test("app: an UNCLEAR Hindi reading with a Hinglish second reading stays not spoken (never promoted)", async () => {
  const { call, patient, doctor } = await setup(hinglishAnswer);
  const before = spoken(doctor);
  await speak(patient, HINDI, { en: "I have had a very bad headache since yesterday." }, { conf: 0.3 });
  const sent = captions(call, "patient").at(-1);
  assert.equal(sent.text, HINDI);
  assert.equal(sent.conf, 0.3);
  assert.equal(spoken(doctor), before, "unclear is never spoken");
});

test("app: Hinglish second readings never count toward switching the main language to English", async () => {
  const { call, patient } = await setup(hinglishAnswer);
  for (let i = 0; i < 3; i++) await speak(patient, HINDI, { en: "I have had a very bad headache since yesterday." }, { conf: 0.5 });
  await pause(call);
  assert.deepEqual(listensFor(patient), { fixed: "hi-IN" }, "still Hindi after 3 Hinglish second readings");
  assert.equal(patient.logs.filter(([w]) => w === "[tr-diag] main language switched").length, 0);
});

test("app: no result in Hindi, the English one-shot gives Hinglish: Hindi is tried again within the same 3 s and its result is sent", async () => {
  const { call, patient } = await setup((cfg) => (cfg.speechRecognitionLanguage === "en-IN" ? { text: HINGLISH, tr: { en: HINGLISH }, extra: { conf: 0.93 } } : { text: HINDI, tr: { en: "I have had a very bad headache since yesterday." }, extra: { conf: 0.82 } }));
  feedAudio(patient.audio, 40);
  const r = live(patient);
  const samples = r.audio.push.written.reduce((n, b) => n + b.byteLength / 2, 0);
  r.finish("", {}, { reason: patient.sdk.ResultReason.NoMatch, durationMs: 2000, offsetMs: Math.round(samples / 16) - 2400 });
  await settleAll();
  assert.deepEqual(patient.sdk.log.onceLocales.slice(-2), ["en-IN", "hi-IN"], "English first, then Hindi again");
  const sent = captions(call, "patient").at(-1);
  assert.equal(sent && sent.text, HINDI);
  assert.equal(sent.srcLang, "hi-IN");
});

test("app: no result, Hinglish, and the Hindi retry gives nothing in time: nothing is sent (never the Hinglish text)", async () => {
  const { call, patient } = await setup(hinglishAnswer); // hi-IN one-shot never answers
  const n = captions(call, "patient").length;
  feedAudio(patient.audio, 40);
  const r = live(patient);
  const samples = r.audio.push.written.reduce((n2, b) => n2 + b.byteLength / 2, 0);
  r.finish("", {}, { reason: patient.sdk.ResultReason.NoMatch, durationMs: 2000, offsetMs: Math.round(samples / 16) - 2400 });
  await settleAll();
  await call.advance(3100); await settleAll();
  assert.equal(captions(call, "patient").filter((c) => c.text === HINGLISH).length, 0);
  assert.equal(captions(call, "patient").length, n);
});

test("parity: the measuring tool decides exactly what the app does (spoken or not, which reading, outcome)", async () => {
  const dc = (x) => { const k = checkDoseTranslation(x); return k.relevant && !k.ok; };
  const first = (conf) => ({ text: HINDI, lang: "hi-IN", conf, tr: { en: "I have had a very bad headache since yesterday." } });
  const second = { text: HINGLISH, lang: "en-IN", conf: 0.93, tr: { en: HINGLISH } };
  const low = appDecision(first(0.55), { second, listener: "en", targets: ["en"], isHinglishText: isHinglish, doseCheck: dc });
  assert.equal(low.outcome, "hinglish"); assert.equal(low.text, HINDI); assert.equal(low.conf, 0.55); assert.equal(low.spoken, true);
  const unclear = appDecision(first(0.3), { second, listener: "en", targets: ["en"], isHinglishText: isHinglish, doseCheck: dc });
  assert.equal(unclear.text, HINDI); assert.equal(unclear.spoken, false); assert.equal(unclear.why, "unclear");
  // a Hinglish reading that wins in the tool would be spoken there but marked in the app: it can no longer win anywhere
  const { call, patient, doctor } = await setup(hinglishAnswer);
  const before = spoken(doctor);
  await speak(patient, HINDI, { en: "I have had a very bad headache since yesterday." }, { conf: 0.55 });
  assert.equal(spoken(doctor) > before, low.spoken);
  assert.equal(captions(call, "patient").at(-1).text, low.text);
  // and a confident English reading that WINS is marked the same way in both (spoken: English to an English listener's translation)
  const won = appDecision(first(0.3), { second: { text: "Now tell me when the pain started", lang: "en-IN", conf: 0.92, tr: { en: "Now tell me when the pain started" } }, listener: "en", targets: ["en"], isHinglishText: isHinglish, doseCheck: dc });
  assert.equal(won.outcome, "won");
});

test("parity: a Hinglish line is marked the same way by the app and the tool (3+ words check, 2 words not)", async () => {
  const dc = () => false;
  const { call, doctor, patient } = await setup(() => null); // the Hindi one-shot never answers in time: the first reading is kept
  for (const [text, words] of [["mujhe kal se bukhar hai aur sir dard bhi hai", 10], ["haan theek hai", 3]]) {
    const tool = appDecision({ text, lang: "en-IN", conf: 0.9, tr: { hi: "मुझे" } }, { second: null, listener: "hi", targets: ["hi"], isHinglishText: isHinglish, doseCheck: dc });
    const before = spoken(patient);
    await speak(doctor, text, { en: text, hi: "मुझे" }, { conf: 0.9 });
    await call.advance(3100); await settleAll();
    const sent = captions(call, "doctor").at(-1);
    assert.equal(sent.chk === true, tool.why === "hinglish_check", `${text} (${words} words)`);
    assert.equal(spoken(patient) > before, tool.spoken, text);
  }
});
