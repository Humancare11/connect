// TRANSCRIPT_EXPECTED_LANGUAGE (terms mode): the language a person picked to HEAR is the language their own recognizer listens for, alone
// (fixed, no detection). Seen in a real call on 88dc57d8: an English doctor detected as Hindi 7 of 15 times, a Hindi patient detected as
// English 9 and Spanish 1 of 15 times. Nothing picked: detection as before, but only among English and the languages picked in this call.
// Run: node --test tests/transcriptionExpectedLanguage.test.mjs (from frontend/)
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTermsCall } from "./helpers/termsCall.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const ALL = ["en", "hi", "es"];
setEnabledLanguages(ALL);
afterEach(() => setEnabledLanguages(ALL));

const ON = { features: { expectedLanguage: true } };
const pause = async (call) => { await call.advance(2000); await settle(); await settle(); };
const live = (side) => side.sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1);
const listensFor = (side) => { const r = live(side); return r.auto ? { detect: r.auto.languages } : { fixed: r.cfg.speechRecognitionLanguage }; };
const diags = (side, what) => side.logs.filter(([w]) => w === `[tr-diag] ${what}`).map(([, d]) => d);
async function call2(config = ON) {
  const call = createTermsCall({ config });
  const logs = { doctor: [], patient: [] };
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  return { call, patient, doctor, logs };
}

test("nothing picked: detection among English and Hindi only (never Spanish, which nobody picked)", async () => {
  const { patient, doctor } = await call2();
  assert.deepEqual(listensFor(patient), { detect: ["en-IN", "hi-IN"] });
  assert.deepEqual(listensFor(doctor), { detect: ["en-IN", "hi-IN"] });
});

test("the switch off: today's behaviour (all three languages, and picking a language to hear leaves my recognizer alone)", async () => {
  const { call, patient } = await call2({});
  assert.deepEqual(listensFor(patient), { detect: ["en-IN", "hi-IN", "es-ES"] });
  const before = patient.sdk.log.recognizers.length;
  patient.engine.setMyLanguage("hi");
  await pause(call);
  assert.equal(patient.sdk.log.recognizers.length, before, "no restart");
  assert.deepEqual(listensFor(patient), { detect: ["en-IN", "hi-IN", "es-ES"] });
});

test("the patient picks Hindi and the doctor English: each recognizer listens for that one language (hi-IN, English as en-IN), at the next pause", async () => {
  const { call, patient, doctor } = await call2();
  patient.engine.setMyLanguage("hi");
  doctor.engine.setMyLanguage("en");
  await pause(call);
  assert.deepEqual(listensFor(patient), { fixed: "hi-IN" });
  assert.deepEqual(listensFor(doctor), { fixed: "en-IN" });
  assert.equal(live(doctor).auto, null, "no language detection at all");
  // the translation targets are unchanged: English (the record) and what the other person hears
  assert.deepEqual([...live(doctor).targetLanguages].sort(), ["en", "hi"]);
  assert.deepEqual([...live(patient).targetLanguages].sort(), ["en"]);
});

test("a low-confidence or not-understood stretch does NOT give up the expected language (no fall-back to detection, no unlock)", async () => {
  const { call, doctor } = await call2();
  doctor.engine.setMyLanguage("en");
  await pause(call);
  const r = live(doctor);
  r.finish("one two three four five", { en: "one two three four five" }, { lang: "en-IN", conf: 0.3, durationMs: 2000 });
  r.finish("six seven eight nine ten", { en: "six seven eight nine ten" }, { lang: "en-IN", conf: 0.3, durationMs: 2000 });
  for (let i = 0; i < 4; i++) r.nothing();
  await pause(call);
  assert.equal(live(doctor), r, "the same session: nothing restarted");
  assert.deepEqual(listensFor(doctor), { fixed: "en-IN" });
  assert.equal(doctor.state().lockedLang, "");
});

test("the doctor picks nothing, the patient picks Spanish: the doctor's detection is English and Spanish (a language of this call)", async () => {
  const { call, patient, doctor } = await call2();
  patient.engine.setMyLanguage("es");
  await pause(call);
  assert.deepEqual(listensFor(doctor), { detect: ["en-IN", "es-ES"] });
  assert.deepEqual(listensFor(patient), { fixed: "es-ES" });
});

test("back to Real voice (nothing picked): detection again, among the languages picked in this call", async () => {
  const { call, patient } = await call2();
  patient.engine.setMyLanguage("hi");
  await pause(call);
  assert.deepEqual(listensFor(patient), { fixed: "hi-IN" });
  patient.engine.setReadLanguage("none");
  await pause(call);
  assert.deepEqual(listensFor(patient), { detect: ["en-IN", "hi-IN"] });
});

test("Hindi not switched on and nothing picked: English alone (fixed), never another language nobody picked", async () => {
  setEnabledLanguages(["en", "es"]);
  const { patient } = await call2();
  assert.deepEqual(listensFor(patient), { fixed: "en-IN" });
});

test("[tr-health] expLang says what the recognizer listens for alone ('none' = detection)", async () => {
  const { call, patient, doctor } = await call2();
  doctor.engine.setMyLanguage("en");
  await pause(call);
  await call.advance(61000);
  const line = (side) => diags(side, "health").at(-1);
  assert.equal(line(doctor).expLang, "en");
  assert.equal(line(patient).expLang, "none");
});
