// Phase D: drug / dose safety (TRANSCRIPT_DOSE_SAFETY). Run: node --test tests/transcriptionDoseSafety.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { checkDoseTranslation, doseFacts, normalizeTerms, isDoseLine } from "../src/features/translation/medicalTerms.js";
import { createCaptionReceiver } from "../src/features/translation/captionProtocol.js";
import { lineMarks } from "../src/features/translation/transcriptViewModel.js";

test("doseFacts finds drugs (generic, brand, Hindi spelling), numbers, units and how often", () => {
  const f = doseFacts("Take Dolo 650 mg twice a day after food");
  assert.ok(f.drugs.includes("paracetamol"), "Dolo is paracetamol");
  assert.ok(f.numbers.includes("650"));
  assert.ok(f.units.includes("mg"));
  assert.deepEqual(f.freq, ["2xday"]);
  assert.equal(isDoseLine(f), true);
  const hi = doseFacts("पैरासिटामोल ५०० मिलीग्राम दिन में दो बार");
  assert.ok(hi.drugs.includes("paracetamol"));
  assert.ok(hi.numbers.includes("500"), "Devanagari digits are read");
  assert.equal(isDoseLine(doseFacts("How are you feeling today?")), false);
});

test("normalizeTerms maps OD/BD/TDS/QID to how often per day", () => {
  assert.ok(normalizeTerms("metformin 500 BD").includes("2xday"));
  assert.ok(normalizeTerms("one tablet TDS").includes("3xday"));
  assert.ok(normalizeTerms("OD at night").includes("1xday"));
});

test("checkDoseTranslation: a correct translation is ok; a wrong number, a missing drug, a wrong unit and a low confidence are not", () => {
  const src = "Take paracetamol 500 mg twice a day";
  assert.deepEqual(checkDoseTranslation({ source: src, translation: "पैरासिटामोल 500 mg दिन में दो बार लें", confidence: 0.92 }), { relevant: true, ok: true, reasons: [] });
  assert.deepEqual(checkDoseTranslation({ source: src, translation: "पैरासिटामोल 50 mg दिन में दो बार लें", confidence: 0.92 }).reasons, ["number_mismatch"]);
  assert.ok(checkDoseTranslation({ source: src, translation: "500 mg दिन में दो बार लें", confidence: 0.92 }).reasons.includes("drug_mismatch"));
  assert.ok(checkDoseTranslation({ source: src, translation: "पैरासिटामोल 500 ml दिन में दो बार लें", confidence: 0.92 }).reasons.includes("unit_mismatch"));
  assert.ok(checkDoseTranslation({ source: src, translation: "पैरासिटामोल 500 mg दिन में तीन बार लें", confidence: 0.92 }).reasons.includes("frequency_mismatch"));
  assert.deepEqual(checkDoseTranslation({ source: src, confidence: 0.6 }).reasons, ["low_confidence"]);
  assert.equal(checkDoseTranslation({ source: "I slept well", translation: "मैं अच्छी तरह सोया", confidence: 0.3 }).relevant, false, "not about medicine: never marked");
});

function receiver(over = {}) {
  const out = { subtitles: [], spoken: [], unspoken: [], transcript: [], traces: [] };
  const rx = createCaptionReceiver({
    appointmentId: "a1", getMyLang: () => over.myLang || "hi", getMyBaseLanguage: () => "hi", role: "patient",
    onSubtitle: (s) => out.subtitles.push(s), onVoice: (s) => out.spoken.push(s), onUnspoken: (e) => out.unspoken.push(e), onTranscript: (e) => out.transcript.push(e), onTrace: (t) => out.traces.push(t.outcome),
    ...(over.checkLine ? { checkLine: over.checkLine } : {}), now: () => 1000,
  });
  return { rx, out };
}
const cap = (extra = {}) => ({ appointmentId: "a1", from: "doctor", id: "d-1", final: true, text: "Take paracetamol 500 mg twice a day", srcLang: "en-IN", conf: 0.93, tr: { hi: "पैरासिटामोल 500 mg दिन में दो बार लें" }, ...extra });

test("receiver: a caption the speaker's side marked chk is shown with check, never spoken, and the transcript entry carries the check", () => {
  const { rx, out } = receiver();
  rx.handle(cap({ chk: true }));
  assert.equal(out.spoken.length, 0);
  assert.equal(out.subtitles.at(-1).check, true);
  assert.equal(out.transcript.at(-1).check, true);
  assert.equal(out.unspoken.length, 1);
  assert.equal(out.traces.at(-1), "check_shown_not_spoken");
});

test("receiver: my own check of the sentence I would hear also stops the voice (a wrong number in MY translation)", () => {
  const { rx, out } = receiver({ checkLine: (entry, textForMe) => !checkDoseTranslation({ source: entry.text, translation: textForMe, confidence: entry.conf }).ok });
  rx.handle(cap({ tr: { hi: "पैरासिटामोल 50 mg दिन में दो बार लें" } }));
  assert.equal(out.spoken.length, 0);
  assert.equal(out.subtitles.at(-1).check, true);
  rx.handle(cap({ id: "d-2" }));
  assert.equal(out.spoken.length, 1, "a correct translation is spoken");
  assert.notEqual(out.subtitles.at(-1).check, true);
});

test("receiver: without the flag (default checkLine) and no chk, nothing changes; a crashing check is treated as doubtful (safe side)", () => {
  const { rx, out } = receiver();
  rx.handle(cap({ tr: { hi: "पैरासिटामोल 50 mg" } }));
  assert.equal(out.spoken.length, 1, "old behaviour: spoken");
  const b = receiver({ checkLine: () => { throw new Error("x"); } });
  b.rx.handle(cap());
  assert.equal(b.out.spoken.length, 0);
});

test("the doctor's transcript view marks a doseCheck line with ⚠ check", () => {
  const marks = lineMarks({ kind: "line", flags: { doseCheck: true } });
  assert.ok(marks.some((m) => m.key === "check" && /⚠ check/.test(m.label)));
});

// ---------------------------------------------------------------------------------------------------------------- D: Hinglish
import { isHinglish, hinglishScore } from "../src/features/translation/hinglish.js";
test("Hinglish: Hindi in Latin letters and mixed sentences are recognised; ordinary English, even with 'main', 'to', 'pet', is not", () => {
  for (const s of ["main achha hoon", "mujhe bukhar hai", "mujhe kal raat se bukhar hai", "Doctor sahab mera pet dard kar raha hai", "Main paracetamol 500 mg din mein do baar leta hoon", "kya main yeh dawai khane ke baad le sakta hoon"]) assert.equal(isHinglish(s), true, s);
  for (const s of ["I have a fever since yesterday", "Take paracetamol twice a day after food", "Please come back to me in two days", "My pet has a pair of shoes", "The main thing is to rest", "I am fine ji", "मुझे बुखार है"]) assert.equal(isHinglish(s), false, s);
  assert.deepEqual(hinglishScore("mujhe bukhar hai"), { words: 3, markers: 3, hinglish: true });
});
test("the doctor's view marks a Hinglish line", () => {
  assert.ok(lineMarks({ kind: "line", flags: { hinglish: true } }).some((m) => m.key === "hinglish"));
});
