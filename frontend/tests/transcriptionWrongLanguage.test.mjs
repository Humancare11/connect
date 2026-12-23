// TRANSCRIPT_WRONG_LANGUAGE_CHECK: never read out the wrong language. Seen in a real call on 88dc57d8: the English doctor's sentences
// detected as Hindi (low confidence) were read out untranslated to the Hindi patient. A sentence heard as the listener's own language but
// unsure, or one the second opinion disagrees on, is shown with "check" and never spoken. Run: node --test tests/transcriptionWrongLanguage.test.mjs
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createCaptionReceiver } from "../src/features/translation/captionProtocol.js";
import { createTermsCall, feedAudio, APPT } from "./helpers/termsCall.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const ALL = ["en", "hi", "es"];
setEnabledLanguages(ALL);
afterEach(() => setEnabledLanguages(ALL));

const settleAll = async () => { for (let i = 0; i < 6; i++) await settle(); };
const pause = async (call) => { await call.advance(2000); await settleAll(); };
const live = (side) => side.sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1);
const diags = (side, what) => side.logs.filter(([w]) => w === `[tr-diag] ${what}`).map(([, d]) => d);
const captions = (call, role) => call.sent(role, "caption").map((w) => w.payload).filter((p) => p.final);
const spoken = (side) => side.sdk.log.synths.reduce((n, s) => n + s.requests.length, 0);
async function speak(side, text, tr, extra = {}) {
  feedAudio(side.audio, 40);
  const r = live(side);
  const samples = r.audio.push.written.reduce((n, b) => n + b.byteLength / 2, 0);
  r.finish(text, tr, { lang: r.cfg.speechRecognitionLanguage || "en-IN", conf: 0.9, durationMs: 2000, offsetMs: Math.round(samples / 16) - 2400, ...extra });
  await settleAll();
}
// detection (nothing picked by the doctor), the patient hears Hindi
async function setup(features) {
  const call = createTermsCall({ config: { features } });
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  patient.engine.setMyLanguage("hi");
  await pause(call);
  return { call, patient, doctor };
}
const ON = { wrongLanguageCheck: true };

test("the doctor's English heard as Hindi (the patient's language) with low confidence: sent with check (language), shown with check, NOT read out", async () => {
  const { call, patient, doctor } = await setup(ON);
  const before = spoken(patient);
  await speak(doctor, "आई थिंक यू शुड रेस्ट", { en: "I think you should rest", hi: "आई थिंक यू शुड रेस्ट" }, { lang: "hi-IN", conf: 0.55 });
  const sent = captions(call, "doctor").at(-1);
  assert.deepEqual([sent.chk, sent.cw], [true, "lang"]);
  await call.advance(500); await settleAll();
  assert.equal(patient.state().subtitle.check, true);
  assert.equal(spoken(patient), before, "never spoken");
  await call.advance(61000);
  assert.equal(diags(doctor, "health").at(-1).chkLang, 1);
  assert.equal(diags(patient, "health").at(-1).nsWrongLang, 1);
});

test("heard as the patient's language with NORMAL confidence: spoken as before (real Hindi from the doctor)", async () => {
  const { call, patient, doctor } = await setup(ON);
  const before = spoken(patient);
  await speak(doctor, "आपको आराम करना चाहिए", { en: "You should rest", hi: "आपको आराम करना चाहिए" }, { lang: "hi-IN", conf: 0.88 });
  assert.equal(captions(call, "doctor").at(-1).chk, undefined);
  await call.advance(500); await settleAll();
  assert.ok(spoken(patient) > before);
});

test("an unsure sentence in ANOTHER language than the listener's is not touched (it is translated, not read out as it is)", async () => {
  const { call, doctor } = await setup(ON);
  await speak(doctor, "I think you should rest", { en: "I think you should rest", hi: "मुझे लगता है कि आपको आराम करना चाहिए" }, { lang: "en-IN", conf: 0.55 });
  assert.equal(captions(call, "doctor").at(-1).chk, undefined);
});

test("the second opinion disagrees (both readings plausible): shown with check, not spoken", async () => {
  const call = createTermsCall({ config: { features: { ...ON, expectedLanguage: true, secondOpinion: true } } });
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  doctor.sdk.onceAnswer = () => ({ text: "कुछ और", tr: { en: "something else" }, extra: { conf: 0.6 } });
  patient.engine.setMyLanguage("hi");
  doctor.engine.setMyLanguage("en");
  await pause(call);
  await speak(doctor, "I think the plan is fine", { en: "I think the plan is fine", hi: "मुझे लगता है योजना ठीक है" }, { conf: 0.55 });
  const sent = captions(call, "doctor").at(-1);
  assert.deepEqual([sent.srcLang, sent.chk, sent.cw], ["en-IN", true, "lang"]);
  await call.advance(61000);
  const h = diags(doctor, "health").at(-1);
  assert.deepEqual([h.soDis, h.chkLang], [1, 1]);
});

test("the listener's own rule (a caption from a speaker without this switch): same language + low = check, not spoken", () => {
  const out = { subs: [], voice: [], ns: [] };
  const rec = (on) => createCaptionReceiver({ role: "patient", getMyLang: () => "hi", checkSameLanguageLow: on, onSubtitle: (s) => out.subs.push(s), onVoice: (v) => out.voice.push(v), onNotSpoken: (w) => out.ns.push(w) });
  const cap = { id: "dabcdefgh-1", from: "doctor", final: true, text: "आई थिंक", srcLang: "hi-IN", conf: 0.55, tr: {} };
  rec(true).handle(cap);
  assert.deepEqual([out.subs.at(-1).check, out.voice.length, out.ns.at(-1)], [true, 0, "wrong_language"]);
  rec(false).handle({ ...cap, id: "dabcdefgh-2" });
  assert.equal(out.voice.length, 1, "switch off: read out as before");
  rec(true).handle({ ...cap, id: "dabcdefgh-3", conf: 0.85 });
  assert.equal(out.voice.length, 2, "normal confidence: read out");
});

test("the switch off: an unsure sentence in the listener's language is read out as before", async () => {
  const { call, patient, doctor } = await setup({});
  const before = spoken(patient);
  await speak(doctor, "आई थिंक यू शुड रेस्ट", { en: "I think you should rest", hi: "आई थिंक यू शुड रेस्ट" }, { lang: "hi-IN", conf: 0.55 });
  assert.equal(captions(call, "doctor").at(-1).chk, undefined);
  await call.advance(500); await settleAll();
  assert.ok(spoken(patient) > before);
  assert.equal(APPT.length, 24);
});
