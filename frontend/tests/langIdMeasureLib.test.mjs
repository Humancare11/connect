// The pure helpers of the language-identification measurement (tools/langid/lib.mjs). Run: node --test tests/langIdMeasureLib.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readWav16k, speechEndMs, wordErrorRate, languageOk, summarise, normalizeTerms, termsHeard, passMarks, PASS } from "../tools/langid/lib.mjs";
import { phaseDScore, phaseDMarks, appLanguage, sameDoseFacts } from "../tools/langid/lib.mjs";

function wav({ rate = 16000, channels = 1, samples }) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(s, i * 2));
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(channels, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * channels * 2, 28); h.writeUInt16LE(channels * 2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

test("a 16 kHz mono WAV is read as it is; 48 kHz stereo is mixed down and resampled to 16 kHz mono", () => {
  assert.deepEqual([...readWav16k(wav({ samples: [1, 2, 3, 4] }))], [1, 2, 3, 4]);
  const stereo48 = wav({ rate: 48000, channels: 2, samples: Array.from({ length: 480 * 2 }, (_, i) => (i % 2 ? 1000 : 3000)) }); // 10 ms
  const out = readWav16k(stereo48);
  assert.equal(out.length, 160);
  assert.ok([...out].every((v) => v === 2000), "left 3000 and right 1000 average to 2000");
});

test("anything that is not a 16-bit PCM WAV is refused with a plain message (no crash)", () => {
  assert.throws(() => readWav16k(Buffer.from("not a wav file at all, just text........................")), /not a WAV/);
  const f32 = wav({ samples: [1, 2] }); f32.writeUInt16LE(3, 20);
  assert.throws(() => readWav16k(f32), /16-bit PCM/);
});

test("where speech ends: the last loud 20 ms window; silence only = 0", () => {
  const s = new Int16Array(16000 * 2); // 2 s
  for (let i = 8000; i < 16000; i++) s[i] = 5000; // loud from 0.5 s to 1.0 s
  const end = speechEndMs(s);
  assert.ok(end >= 990 && end <= 1020, String(end));
  assert.equal(speechEndMs(new Int16Array(16000)), 0);
});

test("word error rate: 0 for the same words (case and punctuation ignored), counts edits, works for Devanagari", () => {
  assert.equal(wordErrorRate("I have a pain.", "i HAVE a pain"), 0);
  assert.equal(wordErrorRate("one two three four", "one two four"), 0.25);
  assert.equal(wordErrorRate("मुझे कल से दर्द है", "मुझे कल से दर्द है।"), 0);
  assert.equal(wordErrorRate("a b", ""), 1);
  assert.equal(wordErrorRate("", ""), 0);
});

test("language ok: en / hi must all be that language; mixed accepts hi or en; nothing heard is never ok", () => {
  assert.equal(languageOk("en", ["en-IN", "en-US"]), true);
  assert.equal(languageOk("en", ["hi-IN"]), false);
  assert.equal(languageOk("hi", ["hi-IN", "en-IN"]), false);
  assert.equal(languageOk("mixed", ["hi-IN", "en-IN"]), true);
  assert.equal(languageOk("mixed", ["te-IN"]), false);
  assert.equal(languageOk("en", []), false);
});

test("summary: per source, mode and group: language right %, mean word error, medians", () => {
  const rows = [
    { id: "E01", source: "tts", mode: "fixed", languageOk: false, wer: 1, firstWordMs: 900, finalAfterSpeechMs: 1200 },
    { id: "E02", source: "tts", mode: "fixed", languageOk: false, wer: 0.5, firstWordMs: 1100, finalAfterSpeechMs: 1400 },
    { id: "E01", source: "tts", mode: "pair", languageOk: true, wer: 0, firstWordMs: 1000, finalAfterSpeechMs: 1300 },
    { id: "E02", source: "tts", mode: "pair", languageOk: true, wer: 0.1, firstWordMs: null, finalAfterSpeechMs: 1500 },
  ];
  const s = summarise(rows);
  assert.deepEqual(s.map((x) => [x.key, x.n, x.languageOkPct, x.meanWer, x.medianFirstWordMs]), [["tts | fixed | E", 2, 0, 0.75, 900], ["tts | pair | E", 2, 100, 0.05, 1000]]);
});

test("the clip list is complete (unique ids, picked + expected language + text, an English speaker has a listener) and the tool never prints the key", () => {
  const list = JSON.parse(fs.readFileSync(new URL("../tools/langid/clips.json", import.meta.url), "utf8")).clips;
  assert.equal(new Set(list.map((c) => c.id)).size, list.length);
  for (const c of list) { assert.ok(c.picked && c.expect && c.text, c.id); if (c.picked.startsWith("en")) assert.ok(c.listener, c.id + " needs a listener"); }
  const src = fs.readFileSync(new URL("../tools/langid/measure.mjs", import.meta.url), "utf8");
  const printing = src.split("\n").filter((l) => /console\.(log|error)|stdout\.write/.test(l));
  assert.ok(printing.length > 0);
  // the code of each printing line, with its plain text taken out (words in quotes may say "key"; the key itself may never be printed):
  // "..." and '...' strings removed, a template string reduced to its \${...} parts
  const codeOnly = (l) => l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""').replace(/`(?:[^`\\]|\\.)*`/g, (t) => (t.match(/\$\{[^}]*\}/g) || []).join(" "));
  for (const l of printing) assert.equal(/\bkey\b/.test(codeOnly(l)), false, "the key is never printed: " + l.trim());
  assert.equal(codeOnly('console.log(`x ${key} y`)').includes("key"), true, "the check itself works");
});

test("drug names and doses: number words, units and how often are normalised before an exact match (English, Hindi, Hinglish)", () => {
  assert.deepEqual(normalizeTerms("Take one tablet of 250 milligrams three times a day for seven days."), ["take", "1", "tablet", "of", "250", "mg", "3xday", "for", "7", "day"]);
  assert.equal(normalizeTerms("500mg twice a day").join(" "), "500 mg 2xday");
  assert.equal(normalizeTerms("दिन में दो बार पाँच सौ मिलीग्राम").join(" "), "2xday 500 mg");
  assert.equal(normalizeTerms("din mein 2 baar").join(" "), "2xday");
  assert.equal(normalizeTerms("BP is 140/90").join(" "), "bp is 140 over 90");
  assert.deepEqual(termsHeard(["500 mg", "twice a day|2xday"], "Take five hundred milligram twice a day."), { found: 2, total: 2, missed: [] });
  assert.deepEqual(termsHeard(["metformin|मेटफॉर्मिन", "250 mg"], "I take met forming 25 mg"), { found: 0, total: 2, missed: ["metformin|मेटफॉर्मिन", "250 mg"] });
  assert.deepEqual(termsHeard([], "anything"), { found: 0, total: 0, missed: [] });
});

test("pass marks per arm: clean word error on H/E/F/D only, terms on rows with terms, delays on the median", () => {
  const row = (id, extra) => ({ id, source: "tts", mode: "pair", arm: "en-IN | phrases on", languageOk: true, wer: 0.1, termsFound: 0, termsTotal: 0, finalAfterSpeechMs: 1500, voiceStreamMs: 2000, ...extra });
  const [m] = passMarks([row("H01"), row("E01"), row("M01", { wer: 0.9 }), row("N01", { termsFound: 2, termsTotal: 2 })]);
  assert.equal(m.key, "tts | pair | en-IN | phrases on");
  assert.equal(m.cleanWer, 0.1, "the Hinglish word error is not part of the clean mark");
  assert.equal(m.termsPct, 100);
  assert.deepEqual(m.pass, { cleanWer: true, language: true, terms: true, subtitle: true, voice: true });
  const [slow] = passMarks([row("H01", { finalAfterSpeechMs: PASS.subtitleMs + 1, voiceStreamMs: null })]);
  assert.equal(slow.pass.subtitle, false);
  assert.equal(slow.pass.voice, null, "no voice measured is n/a, not a pass");
  assert.equal(slow.pass.terms, null);
});

test("every clip's terms and the phrase list are well formed, and every term can be heard in its own sentence", () => {
  const list = JSON.parse(fs.readFileSync(new URL("../tools/langid/clips.json", import.meta.url), "utf8")).clips;
  for (const c of list.filter((x) => x.terms)) {
    assert.ok(Array.isArray(c.terms) && c.terms.length > 0, c.id);
    assert.deepEqual(termsHeard(c.terms, c.text).missed, [], c.id + ": a term the sentence itself does not contain can never be heard");
  }
  const phrases = JSON.parse(fs.readFileSync(new URL("../tools/langid/phrases.json", import.meta.url), "utf8")).phrases;
  assert.ok(Array.isArray(phrases) && phrases.length > 0 && phrases.every((p) => typeof p === "string" && p.trim() === p && p.length > 0));
  assert.equal(new Set(phrases).size, phrases.length, "no repeated phrases");
});

// ---- Phase D scoring (drug / dose safety and Hinglish, what the app would do with what was heard)
test("Phase D: a dose heard and translated right is right; a wrong translation is caught by ⚠; a misheard number with high confidence is a wrong dose spoken", () => {
  const clip = { id: "N90", expect: "en", text: "Take paracetamol 500 mg twice a day" };
  const right = phaseDScore(clip, [{ text: clip.text, lang: "en-IN", conf: 0.92, tr: "पैरासिटामोल 500 mg दिन में दो बार लें" }]);
  assert.deepEqual([right.dose, right.doseTrOk, right.checkFired, right.wrongSpoken], [true, true, false, false]);
  const badTr = phaseDScore(clip, [{ text: clip.text, lang: "en-IN", conf: 0.92, tr: "पैरासिटामोल 50 mg दिन में दो बार लें" }]);
  assert.deepEqual([badTr.doseTrOk, badTr.checkFired, badTr.wrongSpoken], [false, true, false], "caught: shown with check, not spoken");
  const misheard = phaseDScore(clip, [{ text: "Take paracetamol 50 mg twice a day", lang: "en-IN", conf: 0.92, tr: "पैरासिटामोल 50 mg दिन में दो बार लें" }]);
  assert.deepEqual([misheard.doseHeardOk, misheard.checkFired, misheard.wrongSpoken], [false, false, true]);
  const lowConf = phaseDScore(clip, [{ text: "Take paracetamol 50 mg twice a day", lang: "en-IN", conf: 0.6, tr: "x" }]);
  assert.equal(lowConf.wrongSpoken, false, "low confidence: the check fires");
  assert.equal(sameDoseFacts("one tablet of Dolo 650", "एक गोली डोलो 650"), true);
});
test("Phase D: Hinglish heard as English goes by Hindi in the app; the marks per arm count clips about medicine and Hinglish clips", () => {
  assert.equal(appLanguage("en-IN", "mujhe kal se bukhar hai"), "hi");
  assert.equal(appLanguage("en-IN", "I have a fever"), "en");
  assert.equal(appLanguage("hi-IN", "मुझे बुखार है"), "hi");
  const rows = [
    { source: "tts", mode: "pair", arm: "en-IN | phrases on", ...phaseDScore({ expect: "en", text: "Take metformin 500 mg once daily" }, [{ text: "Take metformin 500 mg once daily", lang: "en-IN", conf: 0.9, tr: "मेटफॉर्मिन 500 mg दिन में एक बार लें" }]) },
    { source: "tts", mode: "pair", arm: "en-IN | phrases on", ...phaseDScore({ expect: "en", text: "Take metformin 500 mg once daily" }, [{ text: "Take metformin 50 mg once daily", lang: "en-IN", conf: 0.95, tr: "मेटफॉर्मिन 50 mg दिन में एक बार लें" }]) },
    { source: "tts", mode: "pair", arm: "en-IN | phrases on", ...phaseDScore({ expect: "mixed", text: "mujhe bukhar hai" }, [{ text: "mujhe bukhar hai", lang: "en-IN", conf: 0.9, tr: "" }]) },
  ];
  const [m] = phaseDMarks(rows);
  assert.deepEqual([m.doseN, m.dosePct, m.wrongSpoken, m.hinglishN, m.hinglishHindiPct, m.pass.dose, m.pass.wrongSpoken], [2, 50, 1, 1, 100, false, false]);
});
test("the clip list has 30+ Phase D sentences: Hindi, English, Hinglish and drug / dose", () => {
  const list = JSON.parse(fs.readFileSync(new URL("../tools/langid/clips.json", import.meta.url), "utf8")).clips;
  assert.ok(list.length >= 59);
  assert.ok(list.filter((c) => c.id[0] === "M").length >= 13 && list.filter((c) => c.id[0] === "N").length >= 16);
});

// ---- the call check (measure.mjs --call) -----------------------------------------------------------------------------------------------
import { VARIANTS, makeVariant, applyAppGain, appDecision, estimateCost, phaseDScore as phaseD } from "../tools/langid/lib.mjs";
import { checkDoseTranslation } from "../src/features/translation/medicalTerms.js";
import { isHinglish } from "../src/features/translation/hinglish.js";
const speechLike = () => Int16Array.from({ length: 32000 }, (_, i) => (Math.floor(i / 1365) % 6 === 5 ? 0 : Math.round(6000 * Math.sin(i / 5))));
const rms16 = (a) => Math.sqrt(a.reduce((s, v) => s + (v / 32768) ** 2, 0) / a.length);

test("call check: the five microphone conditions are what they say (quiet -20 dB, very quiet -32 dB, noisy, far = quieter and muffled)", () => {
  assert.deepEqual([...VARIANTS], ["normal", "quiet", "veryquiet", "noisy", "far"]);
  const x = speechLike();
  const db = (a) => Math.round(20 * Math.log10(rms16(a) / rms16(x)));
  assert.equal(db(makeVariant(x, "normal")), 0);
  assert.equal(db(makeVariant(x, "quiet")), -20);
  assert.equal(db(makeVariant(x, "veryquiet")), -32);
  assert.ok(db(makeVariant(x, "far")) <= -10);
  const n = makeVariant(x, "noisy", 3);
  assert.ok(Math.abs(n[1365 * 5 + 10]) > 0, "noise in the pauses");
  assert.deepEqual(makeVariant(x, "noisy", 3), n, "the same seed, the same noise (repeatable)");
});

test("call check: the app's own gain raises the quiet versions and leaves the normal one", () => {
  const x = speechLike();
  assert.equal(applyAppGain(makeVariant(x, "normal")).gainDbMedian, 0);
  const q = applyAppGain(makeVariant(x, "quiet"));
  assert.ok(q.gainDbMedian >= 10, `quiet gain ${q.gainDbMedian}`);
  assert.ok(rms16(q.samples) > rms16(makeVariant(x, "quiet")) * 2.5);
});

const dc = (x) => { const r = checkDoseTranslation(x); return r.relevant && !r.ok; };
const opts = (second) => ({ second, listener: "hi", targets: ["en", "hi"], isHinglishText: isHinglish, doseCheck: dc });
test("call check: the app's decision on one sentence (second opinion won / disagreed / kept, and whether it is spoken, and why not)", () => {
  // confident: no second opinion, spoken
  assert.deepEqual(appDecision({ text: "How are you feeling today", lang: "en-IN", conf: 0.92, tr: { en: "How are you feeling today", hi: "आज आप कैसा महसूस कर रहे हैं" } }, opts(null)).spoken, true);
  // unsure English, confident Hindi second opinion: won, spoken in Hindi
  const won = appDecision({ text: "crip a bait jayee", lang: "en-IN", conf: 0.45, tr: { en: "crip a bait jayee", hi: "क्रिप" } }, opts({ text: "कृपया बैठ जाइए", lang: "hi-IN", conf: 0.9, tr: { en: "Please sit down" } }));
  assert.deepEqual([won.outcome, won.lang, won.spoken, won.tr], ["won", "hi-IN", true, "कृपया बैठ जाइए"]);
  // both plausible: disagrees, not spoken
  const dis = appDecision({ text: "I think the plan is fine", lang: "en-IN", conf: 0.55, tr: { en: "I think the plan is fine", hi: "मुझे लगता है" } }, opts({ text: "कुछ और", lang: "hi-IN", conf: 0.6, tr: { en: "something else" } }));
  assert.deepEqual([dis.outcome, dis.spoken, dis.why], ["disagrees", false, "wrong_language_check"]);
  // heard as the listener's language with low confidence, no better reading: not spoken
  const same = appDecision({ text: "आई थिंक", lang: "hi-IN", conf: 0.55, tr: { en: "I think" } }, opts(null));
  assert.deepEqual([same.spoken, same.why], [false, "wrong_language_check"]);
  // unclear: not spoken
  assert.equal(appDecision({ text: "uh", lang: "en-IN", conf: 0.2, tr: { en: "uh", hi: "उह" } }, opts(null)).why, "unclear");
});

test("call check: a wrong dose that is NOT spoken does not count as spoken; the cost estimate counts audio, second opinions and voice", () => {
  const clip = { id: "N01", expect: "en", text: "Take 500 mg twice a day" };
  const wrongTr = [{ text: "Take 500 mg twice a day", lang: "en-IN", conf: 0.95, tr: "दिन में तीन बार 50 मिलीग्राम लें" }];
  assert.equal(phaseD(clip, wrongTr).dose, true);
  assert.equal(phaseD(clip, wrongTr.map((f) => ({ ...f, spoken: false }))).wrongSpoken, false);
  const one = estimateCost({ clips: [{ text: "x".repeat(130) }], variants: 5, secondOpinion: true, voiceTiming: false });
  const noSo = estimateCost({ clips: [{ text: "x".repeat(130) }], variants: 5, secondOpinion: false, voiceTiming: false });
  assert.equal(one.audioMin, Math.round(((5 * (10 + 2) * 2) / 60) * 10) / 10);
  assert.ok(one.usd > noSo.usd);
});

test("the call check measures through the app's own code (gain, second-opinion decision, clear voice) and refuses a key on the command line", () => {
  const src = fs.readFileSync(new URL("../tools/langid/measure.mjs", import.meta.url), "utf8");
  for (const s of ["applyAppGain(", "appDecision(", "buildSsml(", "--max-cost", "Estimated Azure cost", "askKeyHidden", 'a.startsWith("--key")']) assert.ok(src.includes(s), s);
  const lib = fs.readFileSync(new URL("../tools/langid/lib.mjs", import.meta.url), "utf8");
  for (const s of ['from "../../src/features/translation/recognizerGain.js"', 'from "../../src/features/translation/secondOpinion.js"']) assert.ok(lib.includes(s), s);
});
