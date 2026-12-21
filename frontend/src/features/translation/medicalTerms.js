// Drug names, numbers, units and how often, in English, Hindi and Hinglish: shared by the live translation (the drug / dose safety
// check, TRANSCRIPT_DOSE_SAFETY) and the accuracy measurement (tools/langid). Pure functions, no words are ever logged by them.
import { DRUGS } from "./medicalPhrases.js";

// ---- Drug names, numbers, units and how often: "500 mg", "twice a day", "paracetamol" ----------------------------------
// Both the expected terms and what was heard go through normalizeTerms, so "five hundred milligrams", "500mg" and
// "पाँच सौ मिलीग्राम" all become "500 mg", and "twice daily", "2 times a day" and "दिन में दो बार" all become "2xday".
const EN_UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const HI_NUMBERS = {
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पाँच": 5, "पांच": 5, "छह": 6, "छः": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12,
  "पंद्रह": 15, "पन्द्रह": 15, "बीस": 20, "पच्चीस": 25, "तीस": 30, "चालीस": 40, "पचास": 50, "साठ": 60, "सत्तर": 70, "अस्सी": 80, "नब्बे": 90,
  "डेढ़": 1.5, "ढाई": 2.5, pandrah: 15, das: 10, // romanised Hinglish, only words that are not also English
};
const MULTIPLIERS = { hundred: 100, "सौ": 100, thousand: 1000, "हज़ार": 1000, "हजार": 1000 };
const UNIT_WORDS = {
  mg: "mg", milligram: "mg", milligrams: "mg", milligramme: "mg", milligrammes: "mg", "मिलीग्राम": "mg", "मिलिग्राम": "mg",
  ml: "ml", millilitre: "ml", millilitres: "ml", milliliter: "ml", milliliters: "ml", "मिलीलीटर": "ml", "एमएल": "ml",
  mcg: "mcg", microgram: "mcg", micrograms: "mcg", g: "g", gram: "g", grams: "g", "ग्राम": "g",
  tablet: "tablet", tablets: "tablet", tab: "tablet", "गोली": "tablet", "गोलियां": "tablet", "गोलियाँ": "tablet",
  day: "day", days: "day", "दिन": "day", week: "week", weeks: "week", "हफ़्ते": "week", "हफ्ते": "week",
};
const FREQ = [
  [/\b(?:once|1 times?) (?:a|per|each) day\b|\bonce daily\b/g, "1xday"],
  [/\b(?:twice|2 times?) (?:a|per|each) day\b|\btwice daily\b|\b2 times daily\b/g, "2xday"],
  [/\b(?:thrice|3 times?) (?:a|per|each) day\b|\b3 times daily\b/g, "3xday"],
  [/\b(\d+) times? (?:a|per|each) day\b/g, "$1xday"],
  [/(?:^| )day में (\d+(?:\.\d+)?) बार(?= |$)/g, " $1xday"],
  [/\bdin (?:mein|me|main) (\d+) (?:baar|bar)\b/g, "$1xday"],
  // Hinglish (Hindi in Latin letters): "din mein do baar" = twice a day ("do", "ek" are not read as numbers elsewhere: they are English words too)
  [/\b(?:din|roz) (?:mein|me|main) (?:ek|1) (?:baar|bar)\b/g, "1xday"], [/\b(?:din|roz) (?:mein|me|main) (?:do|2) (?:baar|bar)\b/g, "2xday"],
  [/\b(?:din|roz) (?:mein|me|main) (?:teen|tin|3) (?:baar|bar)\b/g, "3xday"], [/\b(?:din|roz) (?:mein|me|main) (?:char|chaar|4) (?:baar|bar)\b/g, "4xday"],
  [/(?:^| )(?:od|qd)(?= |$)/g, " 1xday"], [/(?:^| )(?:bd|bid)(?= |$)/g, " 2xday"], [/(?:^| )(?:tds|tid)(?= |$)/g, " 3xday"], [/(?:^| )qid(?= |$)/g, " 4xday"],
];

function wordsToNumbers(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const unit = EN_UNITS[t] ?? HI_NUMBERS[t];
    const tens = EN_TENS[t];
    if (unit === undefined && tens === undefined && !/^\d+(\.\d+)?$/.test(t)) { out.push(t); continue; }
    if (/^\d/.test(t)) { out.push(t); continue; } // a number written in digits is complete ("Dolo 650 one tablet" is 650 and 1, not 651)
    let value = unit ?? tens ?? Number(t);
    let used = false;
    for (let j = i + 1; j < tokens.length; j++) {
      const n = tokens[j];
      if (MULTIPLIERS[n]) { value *= MULTIPLIERS[n]; i = j; used = true; continue; }
      if (EN_TENS[n] !== undefined && value < 10 && !used) { value = value * 100 + EN_TENS[n]; i = j; used = true; continue; } // "one forty" = 140
      if (EN_TENS[n] !== undefined && value >= 100 && value % 100 === 0) { value += EN_TENS[n]; i = j; continue; } // "two hundred fifty"
      if (EN_UNITS[n] !== undefined && value >= 20 && value % 10 === 0 && (value % 100 !== 0 || value >= 100)) { value += EN_UNITS[n]; i = j; continue; }
      if ((HI_NUMBERS[n] !== undefined || /^\d+$/.test(n)) && value >= 100 && value % 100 === 0) { value += HI_NUMBERS[n] ?? Number(n); i = j; continue; }
      if (n === "and" && value >= 100 && j + 1 < tokens.length && (EN_UNITS[tokens[j + 1]] !== undefined || EN_TENS[tokens[j + 1]] !== undefined)) continue;
      break;
    }
    out.push(String(value));
  }
  // "4 7 2 9" (digits read one by one) -> "4729"
  const joined = [];
  for (const t of out) {
    const last = joined[joined.length - 1];
    if (/^\d$/.test(t) && last && /^\d+$/.test(last.v) && last.single) { last.v += t; last.count += 1; continue; }
    joined.push({ v: t, single: /^\d$/.test(t), count: 1 });
  }
  return joined.flatMap((x) => (x.single && x.count >= 3 ? [x.v] : x.single && x.count === 2 ? x.v.split("") : [x.v]));
}

export function normalizeTerms(text) {
  let s = String(text || "").normalize("NFC").toLowerCase();
  s = s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))); // Devanagari digits
  s = s.replace(/(\d),(\d{3})/g, "$1$2").replace(/(\d)\s*\/\s*(\d)/g, "$1 over $2").replace(/(\d)(?=[a-z]|\p{Script=Devanagari})/gu, "$1 ");
  s = s.replace(/[^\p{L}\p{N}\p{M}.\s]+/gu, " ").replace(/\.(?!\d)/g, " ").replace(/।/g, " ");
  let tokens = wordsToNumbers(s.split(/\s+/).filter(Boolean)).map((t) => UNIT_WORDS[t] ?? t);
  let joined = ` ${tokens.join(" ")} `;
  for (const [re, to] of FREQ) joined = joined.replace(re, to);
  return joined.split(/\s+/).filter(Boolean);
}


// ---- the drug / dose check -----------------------------------------------------------------------------------------------------
const STRENGTH_UNITS = new Set(["mg", "ml", "mcg", "g"]);
const DRUG_FORMS = DRUGS.map((d) => ({ name: d.name, forms: [d.name, ...d.also].map((x) => normalizeTerms(x)).filter((f) => f.length) }));

// What a sentence says about medicine: the drugs (by their generic name), the numbers, the strength units and how often.
export function doseFacts(text) {
  const tokens = normalizeTerms(text);
  const at = (form, i) => form.every((w, k) => tokens[i + k] === w);
  const drugs = new Set();
  for (const d of DRUG_FORMS) if (d.forms.some((form) => tokens.some((_, i) => at(form, i)))) drugs.add(d.name);
  const numbers = tokens.filter((t) => /^\d+(\.\d+)?$/.test(t));
  const units = tokens.filter((t) => STRENGTH_UNITS.has(t));
  const freq = tokens.filter((t) => /^\d+(\.\d+)?xday$/.test(t));
  return { drugs: [...drugs].sort(), numbers: numbers.sort(), units: [...new Set(units)].sort(), freq: [...new Set(freq)].sort() };
}

// A sentence about medicine: it names a drug, or gives a number with a strength unit, or says how often.
export function isDoseLine(facts) {
  return facts.drugs.length > 0 || facts.freq.length > 0 || (facts.numbers.length > 0 && facts.units.length > 0);
}

export const DOSE_MIN_CONFIDENCE = 0.8; // a sentence about medicine heard less surely than this is not spoken

// Is the translation of a sentence about medicine safe to SPEAK? -> { relevant, ok, reasons }
//   relevant  the sentence is about medicine (else always ok)
//   reasons   low_confidence (heard less surely than 0.8), drug_mismatch (a drug of the sentence is not in the translation),
//             number_mismatch (the numbers differ; "1" is left out, because "a tablet" / "एक गोली" says it either way),
//             unit_mismatch (mg / ml / mcg / g differ), frequency_mismatch (how often differs)
// A doubtful line is shown with "check" and saved with a flag, never spoken (the safe side: a missing sentence can be asked again).
export function checkDoseTranslation({ source, translation = null, confidence = null, minConfidence = DOSE_MIN_CONFIDENCE } = {}) {
  const a = doseFacts(source);
  if (!isDoseLine(a)) return { relevant: false, ok: true, reasons: [] };
  const reasons = [];
  if (typeof confidence === "number" && confidence < minConfidence) reasons.push("low_confidence");
  if (typeof translation === "string" && translation.trim()) {
    const b = doseFacts(translation);
    if (!a.drugs.every((d) => b.drugs.includes(d))) reasons.push("drug_mismatch");
    const nums = (f) => f.numbers.filter((n) => n !== "1").join(",");
    if (nums(a) !== nums(b)) reasons.push("number_mismatch");
    if (a.units.join(",") !== b.units.join(",")) reasons.push("unit_mismatch");
    if (a.freq.join(",") !== b.freq.join(",")) reasons.push("frequency_mismatch");
  }
  return { relevant: true, ok: reasons.length === 0, reasons };
}
