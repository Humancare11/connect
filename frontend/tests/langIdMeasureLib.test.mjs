// The pure helpers of the language-identification measurement (tools/langid/lib.mjs). Run: node --test tests/langIdMeasureLib.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readWav16k, speechEndMs, wordErrorRate, languageOk, summarise, normalizeTerms, termsHeard, passMarks, PASS } from "../tools/langid/lib.mjs";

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
  for (const l of printing) assert.equal(/\bkey\b/.test(l.replace(/\.replace\(key,/g, "")) && !/replace\(key/.test(l), false, "the key is never printed: " + l.trim());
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
