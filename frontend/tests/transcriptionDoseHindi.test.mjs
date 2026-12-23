// The dose check with what Azure really writes in Hindi (first real measure run, 23 Dec): unit spellings it did not know, a drug spelled
// in a way it did not know, and a wrong translation that must never be spoken. Fail-safe: a dose line on EITHER side is checked.
import test from "node:test";
import assert from "node:assert/strict";
import { checkDoseTranslation, doseFacts, normalizeTerms, isDoseLine, nearestDrug, drugSkeleton } from "../src/features/translation/medicalTerms.js";

const AZURE_HI = "डॉक्टर ने सेटेराज़ीन 10 मिलीग्राम्स रात को एक बार लेने को बोला है।";

test("the Azure Hindi line from the measure run: a translation with 100 mg is never passed (the silent failure)", () => {
  const r = checkDoseTranslation({ source: AZURE_HI, translation: "The doctor has told to take cetirizine 100 mg once at night.", confidence: 0.9 });
  assert.equal(r.relevant, true);
  assert.equal(r.ok, false);
  assert.ok(r.reasons.includes("number_mismatch"), r.reasons.join());
});

test("the same line translated right (cetirizine 10 mg) is ok: the near spelling is confirmed by exactly that drug", () => {
  const r = checkDoseTranslation({ source: AZURE_HI, translation: "The doctor has told to take cetirizine 10 mg once at night.", confidence: 0.9 });
  assert.deepEqual(r, { relevant: true, ok: true, reasons: [] });
});

test("Hindi unit spellings Azure writes are all read as units (with and without nukta, long and short vowels)", () => {
  const cases = [
    ["10 मिलीग्राम्स", "10 mg"], ["10 मिलिग्राम्स", "10 mg"], ["10 मिलिग्राम", "10 mg"], ["10 मीलीग्राम", "10 mg"], ["10 एमजी", "10 mg"], ["10 एम जी", "10 mg"],
    ["10 मिग्रा", "10 mg"], ["10 मि.ग्रा.", "10 mg"], ["2 ग्राम्स", "2 g"], ["500 एमसीजी", "500 mcg"], ["500 माइक्रोग्राम", "500 mcg"], ["500 माइक्रोग्राम्स", "500 mcg"],
    ["5 मिलीलीटर्स", "5 ml"], ["5 मिलिलीटर", "5 ml"], ["5 मिली", "5 ml"], ["5 एमएल", "5 ml"], ["5 एम एल", "5 ml"], ["10 mgs", "10 mg"], ["5 mls", "5 ml"],
    ["दस मिलीग्राम्स", "10 mg"], ["पाँच मिलीलीटर", "5 ml"], ["पांच मिलीलीटर", "5 ml"],
  ];
  for (const [text, want] of cases) assert.equal(normalizeTerms(text).join(" "), want, text);
});

test("\"मिली\" is ml only directly after a number; as the ordinary word (\"got\") it is not a unit", () => {
  assert.deepEqual(normalizeTerms("मुझे दवा मिली है"), ["मुझे", "दवा", "मिली", "है"]);
  assert.equal(isDoseLine(doseFacts("कल मुझे रिपोर्ट मिली और सब ठीक है")), false);
  assert.equal(normalizeTerms("सिरप 5 मिली रात को").includes("ml"), true);
  assert.equal(normalizeTerms("मुझे 5 दिन बाद राहत मिली").includes("ml"), false); // a number, then a word, then मिली
});

test("fail-safe: a dose line on the TRANSLATION side makes the check relevant, and the mismatches fire", () => {
  const r = checkDoseTranslation({ source: "डॉक्टर ने रात को एक बार लेने को बोला है।", translation: "The doctor said take paracetamol 500 mg once at night.", confidence: 0.95 });
  assert.equal(r.relevant, true);
  assert.ok(r.reasons.includes("drug_not_in_source"), r.reasons.join());
  assert.ok(r.reasons.includes("number_mismatch") && r.reasons.includes("unit_mismatch"), r.reasons.join());
  const f = checkDoseTranslation({ source: "मुझे रोज़ दो बार खांसी आती है", translation: "I cough twice a day", confidence: 0.95 });
  assert.equal(f.ok, true, `daily twice = twice a day: ${f.reasons}`);
});

test("a drug named in the translation that the source does not contain is marked check", () => {
  const r = checkDoseTranslation({ source: "यह दवा 10 मिलीग्राम रात को लेनी है", translation: "Take this cetirizine 10 mg at night", confidence: 0.95 });
  assert.equal(r.ok, false);
  assert.deepEqual(r.reasons, ["drug_not_in_source"]);
});

test("near spellings of cetirizine (Devanagari and Latin) are found, never corrected, and confirmed only by exactly that drug", () => {
  for (const w of ["सेटेराज़ीन", "सेटेराइन", "सेटेरिजीन", "cetrizine", "setirizine"]) {
    const n = nearestDrug(w);
    assert.ok(n && n.drug === "cetirizine" && !n.ambiguous, `${w} -> ${JSON.stringify(n)}`);
    const src = `${w} 10 मिलीग्राम रात को लें`;
    assert.equal(checkDoseTranslation({ source: src, translation: "Take cetirizine 10 mg at night", confidence: 0.95 }).ok, true, w);
    const other = checkDoseTranslation({ source: src, translation: "Take levocetirizine 10 mg at night", confidence: 0.95 });
    assert.ok(!other.ok && other.reasons.includes("drug_unsure"), `${w}: another drug must be check (${other.reasons})`);
    const unknown = checkDoseTranslation({ source: src, translation: "Take seterain 10 mg at night", confidence: 0.95 });
    assert.ok(!unknown.ok && unknown.reasons.includes("drug_unsure"), `${w}: an unknown word must be check (${unknown.reasons})`);
    const none = checkDoseTranslation({ source: src, confidence: 0.95 });
    assert.ok(!none.ok && none.reasons.includes("drug_unsure"), `${w}: no translation to confirm: check (${none.reasons})`);
  }
  // the text itself is never changed: the facts name the drug, the sentence keeps Azure's spelling
  assert.ok(!normalizeTerms(AZURE_HI).includes("cetirizine"));
});

test("two drugs equally near: check, never a guess", () => {
  const pair = [{ name: "cetirizine", also: [] }, { name: "setirizane", also: [] }];
  const n = nearestDrug("setirizene", { drugs: pair });
  assert.ok(n && n.ambiguous, JSON.stringify(n));
  // cetirizine and levocetirizine: an exact name is never a near match of the other
  assert.equal(nearestDrug("levocetirizine"), null);
  assert.deepEqual(doseFacts("levocetirizine 5 mg").drugs, ["levocetirizine"]);
  assert.deepEqual(doseFacts("levocetirizine 5 mg").near, []);
});

test("look-alike drug pairs stay apart (exact names never near-match another drug)", () => {
  for (const [a, b] of [["ciprofloxacin", "cefixime"], ["metformin", "metoprolol"], ["losartan", "telmisartan"], ["omeprazole", "pantoprazole"], ["cetirizine", "levocetirizine"], ["atorvastatin", "rosuvastatin"]]) {
    assert.deepEqual(doseFacts(`${a} 10 mg`).drugs.includes(b), false, `${a} is not ${b}`);
    const r = checkDoseTranslation({ source: `${a} 10 mg daily`, translation: `${b} 10 mg daily`, confidence: 0.95 });
    assert.equal(r.ok, false, `${a} -> ${b} must be check`);
  }
});

test("no false alarms: ordinary Hindi, English and Hinglish sentences (also with medicine words) find no near drug", async () => {
  const { readFileSync } = await import("node:fs");
  const clips = JSON.parse(readFileSync(new URL("../tools/langid/clips.json", import.meta.url))).clips;
  const ordinary = [
    ...clips.filter((c) => !(c.terms || []).length).map((c) => c.text),
    "Please look at the monitor and take a seat.", "Take the stairs, not the lift, and drink water.", "I take a walk every morning.",
    "Take this tablet after food and rest well.", "Can you take my blood pressure reading again?", "The medicine was costly, the pharmacist said so.",
    "मैं हर सुबह सैर करने जाता हूँ।", "यह दवाई खाने के बाद लेनी है।", "सिस्टर ने कहा कि रिपोर्ट कल मिलेगी।", "मेरी सास को सीढ़ियाँ चढ़ने में तकलीफ़ होती है।",
    "कृपया मेरी पर्ची सेंटर पर भेज दीजिए।", "मुझे सीरियस सिरदर्द है, गोली लूँ?", "सेटिंग्स में जाकर देखिए, दवा का समय लिखा है।", "बच्चे को सिरप देने के बाद नींद आई।",
    "dawai lene ke baad sir dard kam hua", "goli roz subah lena hai", "monitor pe reading dekh lijiye",
  ];
  for (const s of ordinary) {
    const f = doseFacts(s, { context: true }); // the strictest case: near matches looked for even without dose words
    assert.deepEqual(f.near, [], `${s} -> ${JSON.stringify(f.near)}`);
  }
});

test("the drug skeleton is shared by Devanagari and Latin spellings", () => {
  assert.equal(drugSkeleton("सेटिरिज़िन"), drugSkeleton("cetirizine"));
  assert.equal(drugSkeleton("सेटेराज़ीन"), drugSkeleton("cetirizine"));
  assert.equal(drugSkeleton("पैरासिटामोल"), drugSkeleton("paracetamol"));
});

test("thresholds are unchanged", async () => {
  const m = await import("../src/features/translation/medicalTerms.js");
  assert.equal(m.DOSE_MIN_CONFIDENCE, 0.8);
});
