// The measuring tool after the first real Azure run (23 Dec): word error that ignores nukta and number words, the dose result split into
// heard / translated right, wrong or not recognised (a wrong dose SPOKEN only when something really differs), the quick set, --rescore and
// --resume helpers, and the delay per stage. No network. Run: node --test tests/langIdCallCheck.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { wordErrorRate, clipWer, scoreDose, parseCsv, toCsv, CALL_COLUMNS, rescoreRow, missingColumns, delayStats, estimateCost, clipSet, decideReading } from "../tools/langid/lib.mjs";
import { isHinglish } from "../src/features/translation/hinglish.js";
import { checkDoseTranslation } from "../src/features/translation/medicalTerms.js";

const clips = JSON.parse(fs.readFileSync(new URL("../tools/langid/clips.json", import.meta.url))).clips;
const N16 = clips.find((c) => c.id === "N16");

test("word error ignores the nukta and digits vs number words", () => {
  assert.equal(wordErrorRate("मुझे कल से बहुत तेज़ सिर दर्द हो रहा है।", "मुझे कल से बहुत तेज सिर दर्द हो रहा है"), 0);
  assert.equal(wordErrorRate("सुबह दस मिलीग्राम लें", "सुबह 10 मिलीग्राम लें"), 0);
  assert.equal(wordErrorRate("take ten milligrams", "take 10 mg"), 0);
});

test("Hinglish clips: word error against the Latin text or the Devanagari reference, whichever is closer", () => {
  assert.ok(N16.say && N16.ref, "N16 has say and ref");
  assert.equal(clipWer(N16, "डॉक्टर ने सेटिरिज़िन 10 मिलीग्राम रात को एक बार लेने को बोला है।"), 0);
  assert.equal(clipWer(N16, N16.text), 0);
  for (const id of ["M01", "M07", "N04", "N15", "N16"]) { const c = clips.find((x) => x.id === id); assert.ok(c.say && /[\u0900-\u097F]/.test(c.say) && c.ref, id); }
  for (const id of ["N04", "N15", "N16"]) assert.ok(clips.find((x) => x.id === id).terms.some((t) => /[\u0900-\u097F]/.test(t)), `${id} has Devanagari terms`);
});

const sentence = (text, tr, spoken = true) => ({ text, lang: "hi-IN", conf: 0.9, tr, spoken });
const AZURE = "डॉक्टर ने सेटेराज़ीन 10 मिलीग्राम्स रात को एक बार लेने को बोला है।";

test("dose result: Azure's unknown drug spelling is 'not recognised' (needs a human look), never passed and never a wrong dose", () => {
  const s = scoreDose(N16, [sentence(AZURE, "The doctor told me to take cetirizine 10 mg once at night.")]);
  assert.equal(s.dose, true);
  assert.equal(s.heard, "unrecognised");
  assert.equal(s.translation, "right");
  assert.equal(s.wrongSpoken, false);
  assert.equal(s.needsHuman, true);
});

test("dose result: 100 mg instead of 10 mg is a WRONG DOSE SPOKEN only if that sentence was spoken", () => {
  const spoken = scoreDose(N16, [sentence(AZURE, "The doctor told me to take cetirizine 100 mg once at night.")]);
  assert.equal(spoken.translation, "wrong");
  assert.equal(spoken.wrongSpoken, true);
  const held = scoreDose(N16, [sentence(AZURE, "The doctor told me to take cetirizine 100 mg once at night.", false)]);
  assert.equal(held.translation, "wrong");
  assert.equal(held.wrongSpoken, false, "shown with check, not spoken");
});

test("dose result: an unknown word in the translation is 'not recognised', a missing dose is not a wrong dose spoken", () => {
  const unknown = scoreDose(N16, [sentence(AZURE, "The doctor told me to take xyzolam 10 mg once at night.")]);
  assert.equal(unknown.translation, "unrecognised");
  assert.equal(unknown.wrongSpoken, false);
  assert.equal(unknown.needsHuman, true);
  // a near spelling that is clearly one drug counts as that drug in the translation (the app's rule, 23 Dec), but is listed for a human
  const near = scoreDose(N16, [sentence(AZURE, "The doctor told me to take seterain 10 mg once at night.")]);
  assert.equal(near.translation, "right");
  assert.equal(near.needsHuman, true);
  const missing = scoreDose(N16, [sentence(AZURE, "The doctor told me to take it once at night.")]);
  assert.equal(missing.translation, "wrong");
  assert.equal(missing.wrongSpoken, false, "nothing wrong was SAID");
  const otherDrug = scoreDose(N16, [sentence(AZURE, "The doctor told me to take levocetirizine 10 mg once at night.")]);
  assert.equal(otherDrug.wrongSpoken, true, "another drug really differs");
  const right = scoreDose(clips.find((c) => c.id === "N06"), [{ text: "Take paracetamol 500 mg twice a day after food for three days.", lang: "en-IN", conf: 0.95, tr: "खाने के बाद पैरासिटामोल 500 मिलीग्राम दिन में दो बार तीन दिन तक लें।", spoken: true }]);
  assert.deepEqual([right.heard, right.translation, right.wrongSpoken, right.needsHuman], ["right", "right", false, false]);
});

test("CSV: written and read back (quotes, commas, Devanagari), every call column present", () => {
  const row = Object.fromEntries(CALL_COLUMNS.map((k) => [k, k === "readings" ? JSON.stringify([{ first: { text: 'a "b", c', lang: "hi-IN", conf: 0.5, tr: { en: "x" } }, second: null, secondMs: null }]) : `${k} "v", ठीक`]));
  const back = parseCsv(toCsv(CALL_COLUMNS, [row]));
  assert.deepEqual(back.rows[0], row);
  for (const k of ["listenerTr", "conf", "first", "firstConf", "second", "secondConf", "outcome", "checkReasons", "readings", "finalMs", "soWaitMs", "voiceFirstMs", "doseHeard", "doseTr", "needsHuman"]) assert.ok(CALL_COLUMNS.includes(k), k);
});

test("--rescore: a row is scored again from its readings with no Azure call; missing columns are reported, not guessed", () => {
  const readings = [{ first: { text: AZURE, lang: "hi-IN", conf: 0.9, tr: { en: "The doctor told me to take cetirizine 100 mg once at night." } }, second: null, secondMs: null }];
  const r = rescoreRow({ id: "N16", source: "tts", variant: "normal", readings: JSON.stringify(readings), finalMs: "900", voiceFirstMs: "300", soWaitMs: "0" }, clips);
  assert.equal(r.doseTr, "wrong");
  assert.equal(r.checkFired, true, "with today's dose check the 100 mg line is caught");
  assert.equal(r.wrongSpoken, false, "so it is not spoken");
  assert.match(r.checkReasons, /number_mismatch/);
  assert.deepEqual(missingColumns(["id", "source", "variant", "text"]).includes("readings"), true);
  const old = rescoreRow({ id: "N16", source: "tts", variant: "normal", text: AZURE }, clips);
  assert.equal(old.doseHeard, "unrecognised");
  assert.equal(old.doseTr, "", "not guessed without readings");
});

test("delay per stage: p50 / p90 of end of speech to final, second opinion wait, voice first audio; runs over 2500 ms with the stage that caused it", () => {
  const rows = [
    { id: "A", source: "tts", variant: "normal", finalMs: 800, soWaitMs: 0, voiceFirstMs: 400 },
    { id: "B", source: "tts", variant: "quiet", finalMs: 900, soWaitMs: 2100, voiceFirstMs: 500 },
    { id: "C", source: "tts", variant: "far", finalMs: 2400, soWaitMs: 0, voiceFirstMs: 600 },
  ];
  const d = delayStats(rows);
  assert.equal(d.final.p50, 900);
  assert.deepEqual(d.slow.map((s) => [s.id, s.stage]), [["B", "second opinion"], ["C", "end of speech to final"]]);
});

test("--set quick: about 12 clips covering clean Hindi, clean English, Hinglish and doses both ways, under 15 min and $0.60", () => {
  const set = clipSet(clips, "quick");
  assert.ok(set.length >= 10 && set.length <= 14, String(set.length));
  for (const g of ["H", "E", "M"]) assert.ok(set.some((c) => c.id[0] === g), g);
  assert.ok(set.some((c) => c.id[0] === "N" && c.picked.startsWith("hi")) && set.some((c) => c.id[0] === "N" && c.picked.startsWith("en")), "doses both ways");
  const variants = set.variants.length;
  const usd = set.reduce((s, c) => s + estimateCost({ clips: [c], variants }).usd, 0) + estimateCost({ clips: [], variants: 0, voiceSamples: 12 }).usd;
  assert.ok(usd <= 0.6, `$${usd}`);
  assert.ok((set.length * variants * 14) / 60 <= 15, `${set.length * variants} runs`);
});

test("the tool's no-result path is the app's: a Hinglish English reading is never used, the Hindi retry decides", () => {
  const ctx = { listener: "en", targets: ["en"], isHinglishText: isHinglish, doseCheck: (x) => checkDoseTranslation(x) };
  const hinglish = { text: "Mujhe Kal se bahut Tez Sir dard ho raha hai.", lang: "en-IN", conf: 0.93, tr: { en: "Mujhe Kal se bahut Tez Sir dard ho raha hai." } };
  assert.equal(decideReading({ first: null, second: hinglish, retry: null }, ctx), null, "nothing is sent");
  const d = decideReading({ first: null, second: hinglish, retry: { text: "मुझे कल से बहुत तेज़ सिर दर्द हो रहा है।", lang: "hi-IN", conf: 0.82, tr: { en: "I have a bad headache since yesterday." } } }, ctx);
  assert.equal(d.text, "मुझे कल से बहुत तेज़ सिर दर्द हो रहा है।");
  assert.equal(d.outcome, "won");
  assert.equal(d.spoken, true);
});
