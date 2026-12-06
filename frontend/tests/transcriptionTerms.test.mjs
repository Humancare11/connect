// TRANSCRIPT_MODE=terms: consent is in the Terms & Agreement, so the transcript is simply on. Two real engines in one call.
// Run: node --test tests/transcriptionTerms.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTermsCall } from "./helpers/termsCall.mjs";

setEnabledLanguages(["en", "hi", "es"]);

test("both browsers start listening on their own when the call is joined, with nothing asked", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  for (const side of [patient, doctor]) {
    assert.equal(side.state().terms, true);
    assert.equal(side.state().phase, "running");
    assert.equal(side.rec().started, true, `${side.role}: the recognizer is running`);
    assert.equal(side.calls.gets.filter((g) => g.url === "/api/speech-token").length, 1, "a speech token was fetched without any consent answer");
  }
});

test("no consent traffic at all: no tr-consent event, no consent answer posted, the notice is recorded without a choice", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.begin("doctor");
  await call.say("patient", "I have a headache since morning", { en: "I have a headache since morning" });
  await call.advance(2100);
  assert.equal(call.wire.filter((w) => w.event === "tr-consent").length, 0);
  assert.equal(patient.calls.notices.length, 1);
  assert.equal("consent" in patient.calls.notices[0], false, "the browser sends no consent field");
  assert.deepEqual(patient.calls.posts.map((p) => p.url.split("/").pop()).sort(), ["transcript", "transcript-notice"]);
});

test("every line of both people is saved from the first word, with no 'Yes' before it", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  await call.say("patient", "I have a headache", { en: "I have a headache" });
  await call.say("doctor", "since when", { en: "since when" });
  await call.say("patient", "since yesterday", { en: "since yesterday" });
  await call.advance(2100);
  assert.deepEqual(patient.calls.items.map((i) => i.original), ["I have a headache", "since yesterday"]);
  assert.deepEqual(doctor.calls.items.map((i) => i.original), ["since when"]);
});

test("a suspended audio context (no tap yet) is woken by the first tap or key press anywhere, and the listener is removed when the call ends", async () => {
  const handlers = new Map();
  const doc = {
    addEventListener(k, fn) { (handlers.get(k) || handlers.set(k, new Set()).get(k)).add(fn); },
    removeEventListener(k, fn) { handlers.get(k)?.delete(fn); },
  };
  const call = createTermsCall();
  const patient = call.open("patient", { doc });
  patient.audio.state = "suspended";
  call.join("patient");
  await patient.engine.start();
  const resumedBefore = patient.audio.resumed;
  assert.ok(handlers.get("pointerdown")?.size === 1 && handlers.get("keydown")?.size === 1 && handlers.get("touchend")?.size === 1);
  handlers.get("pointerdown").forEach((fn) => fn({}));
  assert.ok(patient.audio.resumed > resumedBefore, "the tap resumed the audio context");
  patient.audio.state = "running";
  const resumedRunning = patient.audio.resumed;
  handlers.get("keydown").forEach((fn) => fn({}));
  assert.equal(patient.audio.resumed, resumedRunning, "nothing to do once it is running");
  await patient.engine.stop();
  assert.ok([...handlers.values()].every((s) => s.size === 0), "listeners removed");
});

test("the old modes do not listen for taps (nothing changes for them)", async () => {
  const handlers = new Map();
  const doc = { addEventListener(k, fn) { (handlers.get(k) || handlers.set(k, new Set()).get(k)).add(fn); }, removeEventListener() {} };
  const call = createTermsCall({ config: { mode: "notice" } });
  const p = call.open("patient", { doc });
  call.join("patient");
  await p.engine.start();
  assert.equal(p.state().terms, false);
  assert.ok(["pointerdown", "keydown", "touchend"].every((k) => !handlers.has(k) || handlers.get(k).size === 0));
});

// ---------------------------------------------------------------------------------------------------------------- the saved line and the voice
const HINDI = "मुझे कल सुबह से बहुत तेज सिर दर्द हो रहा है";
const SPANISH = "Tengo un dolor de cabeza fuerte desde ayer por la mañana";
const ENGLISH = "I have had a bad headache since yesterday morning";
const spokenText = (side) => side.sdk.log.synths.flatMap((s) => s.requests).join("\n");

test("saved line = original + English + the listener's pick; the voice reads EXACTLY the saved translation; no pick = only original + English and no voice", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  // nobody picked anything yet: the patient's Hindi sentence is saved with its English record only; the doctor hears the real voice
  await call.say("patient", HINDI, { en: ENGLISH }, { lang: "hi-IN", conf: 0.9, durationMs: 4000 });
  await call.advance(2100);
  assert.deepEqual(Object.keys(patient.calls.items.at(-1).translations), ["en"]);
  assert.equal(doctor.state().subtitle, null);
  assert.equal(spokenText(doctor), "");
  // the doctor picks Spanish: the patient's next sentence is saved with English AND Spanish, and the doctor hears exactly the saved Spanish
  doctor.engine.setReadLanguage("es");
  await call.advance(1000);
  assert.ok(patient.rec().targetLanguages.includes("es") && patient.rec().targetLanguages.includes("en"));
  await call.say("patient", HINDI, { en: ENGLISH, es: SPANISH }, { lang: "hi-IN", conf: 0.9, durationMs: 4000 });
  await call.advance(3000);
  const saved = patient.calls.items.at(-1);
  assert.equal(saved.original, HINDI);
  assert.deepEqual(saved.translations, { en: ENGLISH, es: SPANISH });
  assert.equal(doctor.state().subtitle.text, saved.translations.es, "the subtitle is the saved Spanish");
  assert.ok(spokenText(doctor).includes(`>${saved.translations.es}</voice>`), "the voice reads the saved Spanish, word for word");
  assert.ok(!spokenText(doctor).includes(ENGLISH), "not the English record");
});

test("the speaker's own language picked by the listener: the voice reads the speaker's own words, which are the saved original", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  await call.advance(1000);
  await call.say("doctor", "कृपया बैठिए", { en: "Please sit down" }, { lang: "hi-IN", conf: 0.9, durationMs: 2000 });
  await call.advance(3000);
  assert.equal(doctor.calls.items.at(-1).original, "कृपया बैठिए");
  assert.ok(spokenText(patient).includes(">कृपया बैठिए</voice>"));
});
