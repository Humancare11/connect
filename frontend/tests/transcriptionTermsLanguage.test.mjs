// TRANSCRIPT_MODE=terms: nobody says which language they speak. The recognizer identifies it continuously among the languages that are
// switched on (TRANSCRIPT_LANGUAGES: en, hi, es), Hinglish keeps working, and the sticky lock / unlock rules are the same as before.
// Run: node --test tests/transcriptionTermsLanguage.test.mjs (from frontend/)
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { termsCandidates, termsSecond } from "../src/features/translation/candidates.js";
import { createTermsCall } from "./helpers/termsCall.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const ALL = ["en", "hi", "es"];
setEnabledLanguages(ALL);
afterEach(() => setEnabledLanguages(ALL)); // a test that changes the switched-on languages never leaks into the next

// ---------------------------------------------------------------------------------------------------------------- the list
test("the list is every language switched on, one locale each: English first (en-IN for an Indian person), Hindi, Spanish", () => {
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-IN", "hi"], profileCountry: "IN" }), ["en-IN", "hi-IN", "es-ES"]);
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-GB"], profileCountry: "IN" }), ["en-IN", "hi-IN", "es-ES"]);
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-US"], profileCountry: "US" }), ["en-US", "hi-IN", "es-US"], "a US profile: the US Spanish");
  assert.deepEqual(termsCandidates({ browserLanguages: ["es-MX", "en-US"], profileCountry: "" }), ["en-US", "hi-IN", "es-MX"], "the browser's own Spanish");
  assert.deepEqual(termsCandidates({ browserLanguages: [], profileCountry: "", timeZone: "Asia/Kolkata" }), ["en-IN", "hi-IN", "es-ES"]);
});

test("the list follows TRANSCRIPT_LANGUAGES: two languages on = two candidates; a long list is cut at 5", () => {
  setEnabledLanguages(["en", "es"]);
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-US"] }), ["en-US", "es-ES"]);
  setEnabledLanguages(["hi", "en"]);
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-IN"], profileCountry: "IN" }), ["en-IN", "hi-IN"]);
  setEnabledLanguages(["en", "hi", "es", "fr", "de", "pt", "ar"]);
  const long = termsCandidates({ browserLanguages: ["en-IN"], profileCountry: "IN" });
  assert.equal(long.length, 5);
  assert.deepEqual(long.slice(0, 3), ["en-IN", "hi-IN", "es-ES"]);
  setEnabledLanguages(ALL);
});

test("a second opinion leaves a language out but never goes below two", () => {
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-IN"], profileCountry: "IN", excludeBases: ["es"] }), ["en-IN", "hi-IN"]);
  assert.deepEqual(termsCandidates({ browserLanguages: ["en-IN"], profileCountry: "IN", excludeBases: ["en"] }), ["hi-IN", "es-ES"]);
  assert.equal(termsCandidates({ browserLanguages: ["en-IN"], profileCountry: "IN", excludeBases: ["en", "hi"] }).length, 3, "excluding too much is ignored: still all three");
});

test("while locked: a non-English language is listened for with English; locked English with the language the other person speaks, else Hindi", () => {
  const base = { browserLanguages: ["en-IN"], profileCountry: "IN" };
  assert.equal(termsSecond({ lockedLocale: "hi-IN", ...base }), "en-IN");
  assert.equal(termsSecond({ lockedLocale: "es-ES", browserLanguages: ["en-US"], profileCountry: "US" }), "en-US");
  assert.equal(termsSecond({ lockedLocale: "en-IN", ...base }), "hi-IN");
  assert.equal(termsSecond({ lockedLocale: "en-IN", peerSpeechLang: "es-ES", ...base }), "es-ES");
  assert.equal(termsSecond({ lockedLocale: "en-IN", peerSpeechLang: "en-US", ...base }), "hi-IN", "the other person also speaks English: Hindi");
  setEnabledLanguages(["en", "es"]);
  assert.equal(termsSecond({ lockedLocale: "en-US", browserLanguages: ["en-US"] }), "es-ES", "Hindi is not on: the first other language");
  setEnabledLanguages(ALL);
});

// ---------------------------------------------------------------------------------------------------------------- the engine
const pause = async (call) => { await call.advance(2000); await settle(); };
const longHindi = "मुझे कल सुबह से बहुत तेज सिर दर्द हो रहा है";
const longEnglish = "I have had a bad headache since yesterday morning";

test("both people start with continuous language identification among en, hi, es: nobody is asked, nothing is picked", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  for (const side of [patient, doctor]) {
    const r = side.rec();
    assert.equal(r.cfg.props.LIDMODE, "Continuous");
    assert.deepEqual(r.auto.languages, ["en-IN", "hi-IN", "es-ES"], side.role);
    assert.equal(side.state().speakLang, "none");
  }
});

test("setSpeakLanguage / setMyLanguage cannot pin the speaking language in terms mode (only what is heard changes)", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const recorders = patient.sdk.log.recognizers.length;
  patient.engine.setSpeakLanguage("hi");
  await pause(call);
  assert.equal(patient.state().speakLang, "none");
  assert.equal(patient.sdk.log.recognizers.length, recorders, "no restart");
  assert.deepEqual(patient.rec().auto.languages, ["en-IN", "hi-IN", "es-ES"]);
});

test("HINGLISH: a Hindi speaker locks on hi-IN but keeps English as the second candidate; a whole English sentence is heard as English, nothing unlocks", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.say("patient", longHindi, { en: longEnglish }, { lang: "hi-IN", conf: 0.9, durationMs: 4000 });
  assert.equal(patient.state().lockedLang, "hi-IN");
  await pause(call);
  assert.deepEqual(patient.rec().auto.languages, ["hi-IN", "en-IN"], "the locked language and English, not Hindi alone");
  assert.equal(patient.rec().cfg.props.LIDMODE, "Continuous");
  // a mixed sentence (Hindi with English words) and a whole English sentence, both well recognised
  await call.say("patient", "मुझे fever है और headache भी", { en: "I have fever and a headache" }, { lang: "hi-IN", conf: 0.85, durationMs: 3000 });
  await call.say("patient", longEnglish, { en: longEnglish }, { lang: "en-IN", conf: 0.92, durationMs: 4000 });
  assert.equal(patient.state().lockedLang, "hi-IN", "still locked on Hindi");
  await call.advance(2100);
  assert.deepEqual(patient.calls.items.map((i) => [i.sourceLang, i.original === longEnglish]), [["hi-IN", false], ["hi-IN", false], ["en-IN", true]]);
  assert.ok(patient.calls.items.every((i) => i.languageSource === "auto"), "never 'declared': nobody picked it");
});

test("an English speaker locks on English with the language the other person speaks (or Hindi) as second", async () => {
  const call = createTermsCall();
  const doctor = await call.begin("doctor");
  await call.say("doctor", longEnglish, { en: longEnglish }, { lang: "en-IN", conf: 0.93, durationMs: 4000 });
  assert.equal(doctor.state().lockedLang, "en-IN");
  await pause(call);
  assert.deepEqual(doctor.rec().auto.languages, ["en-IN", "hi-IN"]);
});

test("UNLOCK is unchanged: 2 sentences in a row unclear go back to detection among all three", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.say("patient", longHindi, { en: longEnglish }, { lang: "hi-IN", conf: 0.9, durationMs: 4000 });
  await pause(call);
  assert.equal(patient.state().lockedLang, "hi-IN");
  patient.rec().finish("a", { en: "a" }, { lang: "hi-IN", conf: 0.2, durationMs: 1500 });
  patient.rec().finish("b", { en: "b" }, { lang: "hi-IN", conf: 0.2, durationMs: 1500 });
  assert.equal(patient.state().lockedLang, "");
  await pause(call);
  assert.deepEqual(patient.rec().auto.languages, ["en-IN", "hi-IN", "es-ES"]);
});

test("a Spanish speaker is found among the three (no picker needed) and locks with English second", async () => {
  const call = createTermsCall({ browserLanguages: { patient: ["es-MX", "en-US"] }, profileCountry: { patient: "MX" } });
  const patient = await call.begin("patient");
  assert.deepEqual(patient.rec().auto.languages, ["en-US", "hi-IN", "es-MX"]);
  await call.say("patient", "Me duele la cabeza desde ayer por la mañana", { en: "My head hurts since yesterday morning" }, { lang: "es-MX", conf: 0.9, durationMs: 4000 });
  assert.equal(patient.state().lockedLang, "es-MX");
  await pause(call);
  assert.deepEqual(patient.rec().auto.languages, ["es-MX", "en-US"]);
});

test("the old modes are unchanged: the notice mode still builds its short list from the browser and the profile, and still accepts a picked language", async () => {
  const call = createTermsCall({ config: { mode: "notice" } });
  const patient = await call.begin("patient");
  assert.deepEqual(patient.rec().auto.languages, ["en-IN", "hi-IN"]);
  patient.engine.setSpeakLanguage("hi");
  await pause(call);
  assert.equal(patient.state().speakLang, "hi");
});
