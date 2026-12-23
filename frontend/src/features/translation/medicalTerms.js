// Drug names, numbers, units and how often, in English, Hindi and Hinglish: shared by the live translation (the drug / dose safety
// check, TRANSCRIPT_DOSE_SAFETY) and the accuracy measurement (tools/langid). Pure functions, no words are ever logged by them.
import { DRUGS } from "./medicalPhrases.js";

// ---- Drug names, numbers, units and how often: "500 mg", "twice a day", "paracetamol" ----------------------------------
// Both the expected terms and what was heard go through normalizeTerms, so "five hundred milligrams", "500mg" and
// "पाँच सौ मिलीग्राम" all become "500 mg", and "twice daily", "2 times a day" and "दिन में दो बार" all become "2xday".
const EN_UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Devanagari spellings are compared without the nukta dot and with the chandrabindu as an anusvara ("तेज़" = "तेज", "पाँच" = "पांच"):
// Azure writes both. Every Devanagari key below goes through hiKey.
const hiKey = (w) => String(w).normalize("NFC").replace(/\u093C/g, "").replace(/\u0901/g, "\u0902");
const keyed = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [hiKey(k), v]));
const HI_NUMBERS = keyed({
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पाँच": 5, "पांच": 5, "छह": 6, "छः": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12,
  "तेरह": 13, "चौदह": 14, "सोलह": 16, "सत्रह": 17, "अठारह": 18, "उन्नीस": 19, "इक्कीस": 21, "अट्ठाईस": 28,
  "पंद्रह": 15, "पन्द्रह": 15, "बीस": 20, "पच्चीस": 25, "तीस": 30, "चालीस": 40, "पचास": 50, "साठ": 60, "सत्तर": 70, "अस्सी": 80, "नब्बे": 90,
  "डेढ़": 1.5, "ढाई": 2.5, dedh: 1.5, dhai: 2.5, dhaai: 2.5, pandrah: 15, das: 10, // romanised Hinglish, only words that are not also English
});
const MULTIPLIERS = keyed({ hundred: 100, "सौ": 100, thousand: 1000, "हज़ार": 1000, "हजार": 1000 });
const UNIT_WORDS = keyed({
  mg: "mg", milligram: "mg", milligrams: "mg", milligramme: "mg", milligrammes: "mg", "मिलीग्राम": "mg", "मिलिग्राम": "mg",
  ml: "ml", millilitre: "ml", millilitres: "ml", milliliter: "ml", milliliters: "ml", "मिलीलीटर": "ml", "एमएल": "ml",
  mcg: "mcg", microgram: "mcg", micrograms: "mcg", g: "g", gram: "g", grams: "g", "ग्राम": "g",
  tablet: "tablet", tablets: "tablet", tab: "tablet", "गोली": "tablet", "गोलियां": "tablet", "गोलियाँ": "tablet",
  day: "day", days: "day", "दिन": "day", "दिनों": "day", din: "day", week: "week", weeks: "week", "हफ़्ते": "week", "हफ्ते": "week", "हफ्ता": "week", "हफ्तों": "week", "सप्ताह": "week", hafte: "week", hafta: "week",
  month: "month", months: "month", "महीने": "month", "महीना": "month", "महीनों": "month", mahine: "month", mahina: "month",
  // counted things: tablets, capsules, drops, puffs, spoons, units (a count is compared with its own unit)
  hour: "hour", hours: "hour", hr: "hour", hrs: "hour", "घंटा": "hour", "घंटे": "hour", "घंटों": "hour", "घण्टा": "hour", "घण्टे": "hour", "घण्टों": "hour", ghanta: "hour", ghante: "hour", ghanton: "hour",
  minute: "minute", minutes: "minute", min: "minute", mins: "minute", "मिनट": "minute", "मिनटों": "minute",
  goli: "tablet", goliyan: "tablet", goliyaan: "tablet", capsule: "capsule", capsules: "capsule", cap: "capsule", caps: "capsule", "कैप्सूल": "capsule", "कैप्सूलें": "capsule",
  drop: "drop", drops: "drop", "बूंद": "drop", "बूंदें": "drop", "ड्रॉप": "drop", "ड्रॉप्स": "drop", boond: "drop", boonde: "drop",
  puff: "puff", puffs: "puff", "पफ": "puff", "पफ्स": "puff", spoon: "spoon", spoons: "spoon", spoonful: "spoon", spoonfuls: "spoon", teaspoon: "spoon", teaspoons: "spoon", tsp: "spoon", "चम्मच": "spoon", chammach: "spoon", chamach: "spoon",
  tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp", unit: "unit", units: "unit", "यूनिट": "unit", "यूनिट्स": "unit",
  // spellings seen from Azure (measure run, 23 Dec) and their plural / short forms
  mgs: "mg", mls: "ml", mcgs: "mcg", gm: "g", gms: "g", "एमजी": "mg", "मिग्रा": "mg", "एमसीजी": "mcg", "ग्राम्स": "g",
});
// Devanagari units with their vowel variants (मिलीग्राम / मिलिग्राम / मीलीग्राम, with or without the plural ्स), on the nukta-free form
const HI_UNIT_PATTERNS = [
  [/^म[िी]ल[िी]ग्रा?म(्स|स)?$/u, "mg"], [/^मा?इक्रोग्रा?म(्स|स)?$/u, "mcg"], [/^म[िी]ल[िी]ल[िी]टर(्स|स)?$/u, "ml"], [/^ग्राम(्स|स)$/u, "g"],
];
// written as two words (letters read one by one, or an abbreviation with dots): "एम जी", "मि.ग्रा."
const HI_UNIT_PAIRS = [[/(^| )एम जी(?= |$)/g, (_, a) => `${a}mg`], [/(^| )एम एल(?= |$)/g, (_, a) => `${a}ml`], [/(^| )एम सी जी(?= |$)/g, (_, a) => `${a}mcg`], [/(^| )मि ग्रा(?= |$)/g, (_, a) => `${a}mg`], [/(^| )मि ली(?= |$)/g, (_, a) => `${a}ml`]];
// "मिली" is also the ordinary word "got" ("दवा मिली"): ml only straight after a number
const ML_AFTER_NUMBER = new Set(["मिली", "मिलि"]);
const STRENGTH_UNIT = new Set(["mg", "ml", "mcg", "g"]);
const COUNT_UNIT = new Set(["tablet", "capsule", "drop", "puff", "spoon", "tbsp", "unit"]);
const DURATION_DAYS = { day: 1, week: 7, month: 30, hour: 1 / 24, minute: 1 / 1440 };
const tidy = (n) => String(Number(Number(n).toFixed(4))); // 24 / 5 -> "4.8": one spelling of a number, whatever the arithmetic
const isQuantityUnit = (t) => STRENGTH_UNIT.has(t) || COUNT_UNIT.has(t) || DURATION_DAYS[t] !== undefined;
// Hinglish small numbers ("do goli", "teen din", "do baar"): only straight before a unit or "baar", because "do", "ek" are English words too
const HINGLISH_NUM = { ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chah: 6, saat: 7, aath: 8, nau: 9 };
// Fractions. "½" stands for the word "half" until its place in the sentence is known ("half a tablet" = 0.5, "two and a half" = 2.5).
const HALF = "½";
const HALF_WORDS = new Set(["half", "halve", "halved", "आधा", "आधी", "आधे", "aadha", "aadhi", "aadhe", "adha", "adhi", "adhe"].map(hiKey));
// "सवा दो" = 2.25, "साढ़े तीन" = 3.5, "पौने दो" = 1.75; with no number behind them "सवा" = 1.25 and "पौना" = 0.75
const HI_PART = keyed({ "सवा": [0.25, 1.25], sava: [0.25, 1.25], sawa: [0.25, 1.25], "साढ़े": [0.5, null], sadhe: [0.5, null], saadhe: [0.5, null], "पौने": [-0.25, 0.75], paune: [-0.25, 0.75], "पौन": [null, 0.75], "पौना": [null, 0.75], "पौनी": [null, 0.75], pauna: [null, 0.75], pauni: [null, 0.75] });
const SYMBOL_FRACTIONS = { "1/2": 0.5, "½": 0.5, "1/4": 0.25, "¼": 0.25, "3/4": 0.75, "¾": 0.75, "1/3": 0.3333, "⅓": 0.3333, "2/3": 0.6667, "⅔": 0.6667 };
const FRACTION_UNIT = "(tablet|capsule|drop|puff|spoon|tbsp|unit|mg|ml|mcg|g|day|week|month|hour|minute)(?= |$)";
const plus = (add) => (_, n, rest = "") => ` ${tidy(Number(n) + add)}${typeof rest === "string" && rest ? ` ${rest}` : ""}`;
const FRACTIONS = [
  [/(?:^| )(\d+) (?:point|दशमलव|पॉइंट) (\d+(?: \d(?= |$))*)(?= |$)/g, (_, a, b) => ` ${tidy(`${a}.${b.replace(/ /g, "")}`)}`], // "one point five"
  [new RegExp(`(?:^| )(?:point|दशमलव) (\\d+) ${FRACTION_UNIT}`, "g"), (_, b, u) => ` ${tidy(`0.${b}`)} ${u}`],
  [/(^|(?:^| )(?!और |aur )\S+) ½ (रात|raat|rat)(?= |$)/g, (_, a, b) => `${a} ${b}`], // "आधी रात" is midnight; "... और आधी रात को" is "and half at night"
  [/(?:^| )½ past (\d+)(?= |$)/g, plus(0.5)], [/(?:^| )quarter past (\d+)(?= |$)/g, plus(0.25)], [/(?:^| )quarter to (\d+)(?= |$)/g, plus(-0.25)],
  [new RegExp(`(?:^| )(\\d+|an?) ${FRACTION_UNIT} (?:and|और|aur) (?:an? )?½(?! ${FRACTION_UNIT})(?= |$)`, "g"), (_, n, u) => ` ${tidy((Number(n) || 1) + 0.5)} ${u}`], // "a tablet and a half"
  [/(?:^| )(\d+) (?:and|और|aur) (?:an? )?½(?= |$)/g, plus(0.5)], [/(?:^| )(\d+) and (?:an?|1) quarter(?= |$)/g, plus(0.25)], [/(?:^| )(\d+) and 3 quarters?(?= |$)/g, plus(0.75)],
  [new RegExp(`(?:^| )3 (?:quarters?|चौथाई|chauthai) (?:of )?(?:an? |the |1 )?${FRACTION_UNIT}`, "g"), (_, a) => ` 0.75 ${a}`],
  [new RegExp(`(?:^| )(?:an? |1 |एक )?(?:quarter|चौथाई|chauthai|पाव) (?:of )?(?:an? |the |1 )?${FRACTION_UNIT}`, "g"), (_, a) => ` 0.25 ${a}`],
  [new RegExp(`(?:^| )(?:an? |1 |ek )?½ (?:of )?(?:an? |the |1 )?${FRACTION_UNIT}`, "g"), (_, a) => ` 0.5 ${a}`],
  [/(?:^| )½(?= |$)/g, " 0.5"],
];
// "every 8 hours" = 3 times a day, "every 2 days" = 0.5 times a day; "every 4 to 6 hours" = both ends
const intervalFreq = (n, unit) => (Number(n) > 0 ? `${tidy(1 / (Number(n) * DURATION_DAYS[unit]))}xday` : "");
const EVERY = "(?:every|each|हर|प्रत्येक|har)";
const everyN = (_, a, b, unit) => ` ${intervalFreq(a, unit)}${b ? ` ${intervalFreq(b, unit)}` : ""}`;
const everyOne = (_, n) => ` ${intervalFreq(n, "hour")}`;
const INTERVALS = [
  [/(?:^| )(?:every other day|(?:on )?alternate day|हर दूसरे day|(?:1|ek) day (?:छोड कर|छोडकर|chhodkar|chodkar))(?= |$)/g, " 0.5xday"],
  [new RegExp(`(?:^| )(?:1x |once )?${EVERY} (\\d+(?:\\.\\d+)?)(?: (?:(?:to|or|से|या|se|ya) )?(\\d+(?:\\.\\d+)?))? (hour|day|week)(?= |$)`, "g"), everyN],
  [new RegExp(`(?:^| )(?:${EVERY} hour|hourly)(?= |$)`, "g"), (m) => (m.trim() === "hourly" ? " hourly" : " 24xday")],
  [/(?:^| )(\d+) hourly(?= |$)/g, everyOne],
  [/(?:^| )(\d+) \1 hour(?= |$)/g, everyOne], // "आठ-आठ घंटे पर"
  [/(?:^| )(\d+) hour (?:(?:के|ke) )?(?:intervals?|apart|अंतराल|अंतर|antar|antaral)(?= |$)/g, everyOne], [/(?:^| )(?:gap|intervals?) of (\d+) hour(?= |$)/g, everyOne],
  [/(?:^| )(\d+) hour (?:में|mein|me|main) (?:1|ek) (?:बार|baar|bar)(?= |$)/g, everyOne], [/(?:^| )once in (\d+) hour(?= |$)/g, everyOne],
];
const unitOf = (t) => UNIT_WORDS[t] ?? (/\p{Script=Devanagari}/u.test(t) ? (HI_UNIT_PATTERNS.find(([re]) => re.test(t)) || [])[1] : undefined) ?? t;
const FREQ = [
  [/\b(?:once|1 times?) (?:a|per|each) day\b|\bonce daily\b/g, "1xday"],
  [/\b(?:twice|2 times?) (?:a|per|each) day\b|\btwice daily\b|\b2 times daily\b/g, "2xday"],
  [/\b(?:thrice|3 times?) (?:a|per|each) day\b|\b3 times daily\b/g, "3xday"],
  [/\b(\d+) times? (?:a|per|each) day\b/g, (_, a) => `${a}xday`],
  [/\b(?:once|1 times?) (?:a|per|each) week\b|\bonce weekly\b/g, "1xweek"], [/\b(?:twice|2 times?) (?:a|per|each) week\b/g, "2xweek"], [/\b(\d+) times? (?:a|per|each) week\b/g, (_, a) => `${a}xweek`],
  [/(?:^| )week (?:में|mein|me|main) (\d+(?:\.\d+)?) (?:बार|baar|bar)(?= |$)/g, (_, a) => ` ${a}xweek`],
  [/(?:^| )day में (\d+(?:\.\d+)?) बार(?= |$)/g, (_, a) => ` ${a}xday`],
  // "रोज़ दो बार", "रोजाना 2 बार", "प्रतिदिन दो बार", "हर day दो बार", "दो बार रोज़" = twice a day (nukta already removed)
  [/(?:^| )(?:रोज|रोजाना|रोज़ाना|प्रतिदिन|हर day) (\d+(?:\.\d+)?) बार(?= |$)/g, (_, a) => ` ${a}xday`], [/(?:^| )(\d+(?:\.\d+)?) बार (?:रोज|रोजाना|प्रतिदिन)(?= |$)/g, (_, a) => ` ${a}xday`],
  [/\b(?:din|day|roz) (?:mein|me|main) (\d+) (?:baar|bar)\b/g, (_, a) => `${a}xday`],
  // Hinglish (Hindi in Latin letters): "din mein do baar" = twice a day ("do", "ek" are not read as numbers elsewhere: they are English words too)
  [/\b(?:din|day|roz) (?:mein|me|main) (?:ek|1) (?:baar|bar)\b/g, "1xday"], [/\b(?:din|day|roz) (?:mein|me|main) (?:do|2) (?:baar|bar)\b/g, "2xday"],
  [/\b(?:din|day|roz) (?:mein|me|main) (?:teen|tin|3) (?:baar|bar)\b/g, "3xday"], [/\b(?:din|day|roz) (?:mein|me|main) (?:char|chaar|4) (?:baar|bar)\b/g, "4xday"],
  [/(?:^| )(?:od|qd)(?= |$)/g, " 1xday"], [/(?:^| )(?:bd|bid)(?= |$)/g, " 2xday"], [/(?:^| )(?:tds|tid)(?= |$)/g, " 3xday"], [/(?:^| )qid(?= |$)/g, " 4xday"],
  // how many times, with no "a day" ("twice", "दो बार", "do baar"): "2x"
  [/(?:^| )twice(?= |$)/g, " 2x"], [/(?:^| )thrice(?= |$)/g, " 3x"], [/(?:^| )once(?= |$)/g, " 1x"], [/(?:^| )(\d+(?:\.\d+)?) (?:times?|बार|baar|bar)(?= |$)/g, (_, a) => ` ${a}x`],
];

function wordsToNumbers(tokens, { joinDigits = true } = {}) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const part = HI_PART[t];
    const whole = part && part[0] !== null ? (HI_NUMBERS[tokens[i + 1]] ?? HINGLISH_NUM[tokens[i + 1]] ?? (/^\d+$/.test(tokens[i + 1] || "") ? Number(tokens[i + 1]) : undefined)) : undefined;
    if (part && whole === undefined && part[1] === null) { out.push(t); continue; }
    if (whole !== undefined) i += 1;
    const unit = part ? (whole !== undefined ? whole + part[0] : part[1]) : EN_UNITS[t] ?? HI_NUMBERS[t];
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
  if (!joinDigits) return out;
  // "4 7 2 9" (digits read one by one) -> "4729"
  const joined = [];
  for (const t of out) {
    const last = joined[joined.length - 1];
    if (/^\d$/.test(t) && last && /^\d+$/.test(last.v) && last.single) { last.v += t; last.count += 1; continue; }
    joined.push({ v: t, single: /^\d$/.test(t), count: 1 });
  }
  return joined.flatMap((x) => (x.single && x.count >= 3 ? [x.v] : x.single && x.count === 2 ? x.v.split("") : [x.v]));
}

// Words for comparing two sentences word by word (the measuring tool's word error): no nukta, number words as digits, units in one
// form; digits read one by one stay separate words and "twice a day" stays three words.
export function normalizeWords(text) {
  let s = hiKey(String(text || "")).toLowerCase();
  s = s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/(\d),(\d{3})/g, "$1$2").replace(/(\d)(?=[a-z]|\p{Script=Devanagari})/gu, "$1 ");
  s = s.replace(/[^\p{L}\p{N}\p{M}.\s]+/gu, " ").replace(/\.(?!\d)/g, " ").replace(/।/g, " ");
  const words = wordsToNumbers(s.split(/\s+/).filter(Boolean), { joinDigits: false });
  let joined = ` ${words.map((t, i) => (ML_AFTER_NUMBER.has(t) ? (i > 0 && /^\d+(\.\d+)?$/.test(words[i - 1]) ? "ml" : t) : unitOf(t))).join(" ")} `;
  for (const [re, to] of HI_UNIT_PAIRS) joined = joined.replace(re, to);
  return joined.split(/\s+/).filter(Boolean);
}

export function normalizeTerms(text) {
  let s = hiKey(String(text || "")).toLowerCase();
  s = s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))); // Devanagari digits
  // "1/2", "1 1/2", "1½" are fractions ("120/80" is not)
  s = s.replace(/(?:(\d+)\s*(?:and\s+)?)?((?<![\d/.])(?:1\/2|1\/4|3\/4|1\/3|2\/3)(?![\d/])|[½¼¾⅓⅔])/g, (_, n, f) => ` ${tidy(Number(n || 0) + SYMBOL_FRACTIONS[f])} `);
  s = s.replace(/(^|[^\d])\.(\d)/g, "$10.$2").replace(/\bq(\d+)\s?h(?:rs?)?\b/g, "every $1 hours");
  s = s.replace(/(\d),(\d{3})/g, "$1$2").replace(/(\d)\s*\/\s*(\d)/g, "$1 over $2").replace(/(\d)(?=[a-z]|\p{Script=Devanagari})/gu, "$1 ");
  s = s.replace(/[^\p{L}\p{N}\p{M}.\s]+/gu, " ").replace(/\.(?!\d)/g, " ").replace(/।/g, " ");
  const words = wordsToNumbers(s.split(/\s+/).filter(Boolean)).map((t) => (HALF_WORDS.has(t) ? HALF : t));
  let tokens = words.map((t, i) => (ML_AFTER_NUMBER.has(t) ? (i > 0 && /^\d+(\.\d+)?$/.test(words[i - 1]) ? "ml" : t) : unitOf(t)));
  // "do goli" = 2 tablets
  tokens = tokens.map((t, i) => (HINGLISH_NUM[t] !== undefined && (isQuantityUnit(tokens[i + 1]) || (tokens[i + 1] === t && tokens[i + 2] === "hour") || tokens[i + 1] === "baar" || tokens[i + 1] === "bar") ? String(HINGLISH_NUM[t]) : t));
  let joined = ` ${tokens.join(" ")} `;
  for (const [re, to] of HI_UNIT_PAIRS) joined = joined.replace(re, to);
  for (const [re, to] of FRACTIONS) joined = joined.replace(re, to);
  for (const [re, to] of INTERVALS) joined = joined.replace(re, to);
  for (const [re, to] of FREQ) joined = joined.replace(re, to);
  // "a week" = 1 week, "a tablet" = 1 tablet (after "twice a day" has become "2xday")
  joined = joined.replace(/(?:^| )an? (?=(?:tablet|capsule|drop|puff|spoon|tbsp|unit|day|week|month|hour)(?: |$))/g, " 1 ");
  return joined.split(/\s+/).filter(Boolean);
}


// ---- drug spellings Azure invents: a near match, never a correction ------------------------------------------------------------
// Azure wrote cetirizine as "सेटेराज़ीन", "सेटेराइन" and "सेटिरिज़िन". Each spelling is reduced to a rough sound in Latin letters (the same
// for Devanagari and Latin), then compared with every known drug spelling. A near match NEVER changes what is shown, saved or spoken: it
// only makes the sentence a medicine sentence that the translation has to confirm by naming exactly that drug (else "check").
const DEV_CONS = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "ch", "ज": "j", "झ": "j", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ळ": "l",
};
const DEV_NUKTA = { "क": "k", "ख": "kh", "ग": "g", "ज": "z", "फ": "f", "ड": "r", "ढ": "r" };
const DEV_MATRA = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "e", "ो": "o", "ौ": "o", "ॉ": "o", "ॅ": "e" };
const DEV_VOWEL = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri", "ए": "e", "ऐ": "e", "ओ": "o", "औ": "o", "ऑ": "o", "ऍ": "e" };
function romanizeDevanagari(word) {
  const c = [...String(word).normalize("NFC")];
  let out = "";
  for (let i = 0; i < c.length; i++) {
    const ch = c[i];
    if (DEV_CONS[ch]) {
      let lat = DEV_CONS[ch];
      if (c[i + 1] === "\u093C") { lat = DEV_NUKTA[ch] || lat; i += 1; }
      const next = c[i + 1];
      out += lat;
      if (next === "\u094D") { i += 1; continue; } // halant: no vowel
      if (DEV_MATRA[next]) { out += DEV_MATRA[next]; i += 1; continue; }
      if (next !== undefined && next !== "\u0902" && next !== "\u0901" && next !== "\u0903") out += "a"; // the inherent vowel (not at the end)
      continue;
    }
    if (DEV_VOWEL[ch]) { out += DEV_VOWEL[ch]; continue; }
    if (ch === "\u0902" || ch === "\u0901") { out += "n"; continue; }
  }
  return out;
}
// one sound per letter group: "ph" = "f" = "फ", "c" before e/i = "s", "z" = "j", "w" = "v", doubled letters once, no "h"
function soundOf(word) {
  let s = /\p{Script=Devanagari}/u.test(word) ? romanizeDevanagari(word) : String(word).toLowerCase().replace(/[^a-z]/g, "");
  s = s.replace(/ph/g, "f").replace(/ch/g, "C").replace(/sh/g, "s").replace(/ck/g, "k").replace(/q/g, "k").replace(/x/g, "ks")
    .replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/z/g, "j").replace(/w/g, "v").replace(/y/g, "i").replace(/h/g, "")
    .replace(/ee/g, "i").replace(/oo/g, "u").replace(/(.)\1+/g, "$1").replace(/(?<=.{4})[ea]$/, "");
  return s;
}
export const drugSkeleton = (word) => soundOf(word).replace(/[aeiou]/g, "");
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const similarity = (a, b) => (Math.max(a.length, b.length) ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 0);
const NEAR_SKELETON = 0.75; // consonants: at most 1 in 4 different
const NEAR_SOUND = 0.6; // and the whole sound (vowels too) at least this close
const NEAR_TIE = 0.08; // two drugs within this of each other: equally near, never a guess
const NEAR_MIN_CONSONANTS = 4; // short words ("iron", "dolo") are never near-matched: too many ordinary words look like them
const prepared = new WeakMap();
function prepare(drugs) {
  if (!prepared.has(drugs)) {
    prepared.set(drugs, drugs.map((d) => ({ name: d.name, forms: [d.name, ...(d.also || [])].filter((f) => !/\s/.test(f)).map((f) => ({ sound: soundOf(f), sk: drugSkeleton(f), exact: normalizeTerms(f).join(" ") })).filter((f) => f.sk.length >= NEAR_MIN_CONSONANTS) })));
  }
  return prepared.get(drugs);
}
// The known drug a word that is NOT a known spelling sounds like: { drug, ambiguous, also? } or null. Pure: the word is never logged.
export function nearestDrug(word, { drugs = DRUGS } = {}) {
  const w = String(word || "");
  const sk = drugSkeleton(w);
  if (sk.length < NEAR_MIN_CONSONANTS) return null;
  const list = prepare(drugs);
  const exact = normalizeTerms(w).join(" ");
  if (list.some((d) => d.forms.some((f) => f.exact === exact))) return null; // a known spelling is an exact match, not a near one
  const sound = soundOf(w);
  const scored = [];
  for (const d of list) {
    let best = 0;
    for (const f of d.forms) {
      const a = similarity(sk, f.sk), b = similarity(sound, f.sound);
      if (a >= NEAR_SKELETON && b >= NEAR_SOUND) best = Math.max(best, (a + b) / 2);
    }
    if (best > 0) scored.push({ drug: d.name, score: best });
  }
  if (!scored.length) return null;
  scored.sort((x, y) => y.score - x.score);
  const [top, second] = scored;
  return second && top.score - second.score < NEAR_TIE ? { drug: top.drug, ambiguous: true, also: second.drug } : { drug: top.drug, ambiguous: false };
}
// Everyday clinical words that sound like a drug's brand name ("monitor" ~ Montair): never a drug. Units, numbers and dose words are never
// compared either.
const NOT_DRUG = new Set(["monitor", "monitors", "monitoring", "मॉनिटर", "मोनिटर", "tablet", "tablets", "capsule", "capsules", "syrup", "injection", "medicine", "medicines", "medication", "prescription", "pharmacy", "pharmacist", "antibiotic", "antibiotics", "एंटीबायोटिक", "एंटीबायोटिक्स"].map(hiKey));
// Near matches are looked for only in a sentence about medicine: a dose word, a number with a unit, how often, or a drug named on the
// other side. This keeps ordinary sentences ("look at the monitor") free of false alarms.
const CONTEXT_WORDS = new Set(["दवा", "दवाई", "दवाइयां", "दवाएं", "गोली", "गोलियां", "कैप्सूल", "सिरप", "खुराक", "डोज", "इंजेक्शन", "टैबलेट", "लें", "लेना", "लेने", "लेनी", "लेता", "लेती", "लेते", "लीजिए", "लिया", "लिखी", "खाएं",
  "antibiotic", "antibiotics", "एंटीबायोटिक", "एंटीबायोटिक्स", "tablet", "tablets", "capsule", "capsules", "syrup", "dose", "doses", "dosage", "medicine", "medicines", "medication", "drug", "drugs", "injection", "pill", "pills", "prescribe", "prescribed", "take", "taking", "takes", "took", "start", "continue", "stop",
  "dawa", "dawai", "davai", "goli", "lena", "lene", "leni", "lijiye", "leta", "leti", "lete", "khao"].map(hiKey));

const DOSE_WORDS = new Set(["dose", "doses", "dosage", "खुराक", "डोज", "khurak", "khuraak"].map(hiKey));

// ---- the drug / dose check -----------------------------------------------------------------------------------------------------
const DRUG_FORMS = DRUGS.map((d) => ({ name: d.name, forms: [d.name, ...d.also].map((x) => normalizeTerms(x)).filter((f) => f.length) }));

// When to take it, when the sentence says it: before / after food or on an empty stomach, and morning / night. "without food" and
// "बिना खाए" are an empty stomach, never a "not".
const SPAN = "(?:\\d+(?:\\.\\d+)? (?:hour|minute) )?"; // "खाने से 0.5 hour पहले" (half an hour before food)
const TIMING = [
  ["empty", /(?:^| )(?:on )?(?:an |a )?empty stomach(?= |$)|(?:^| )without (?:food|eating|a meal|meals?|having food)(?= |$)|(?:^| )खाली पेट(?= |$)|(?:^| )बिना (?:कुछ )?(?:खाना )?(?:खाए|खाये)(?= |$)|(?:^| )khali (?:pet|pait)(?= |$)|(?:^| )bina (?:kuch )?(?:khana )?(?:khaye|khaaye)(?= |$)/g],
  ["before", new RegExp(`(?:^| )before (?:food|meals?|eating|breakfast|lunch|dinner)(?= |$)|(?:^| )(?:खाने|खाना खाने|भोजन|नाश्ते|नाश्ता करने) (?:से|के) ${SPAN}पहले(?= |$)|(?:^| )(?:khane|khana khane|nashte|bhojan) (?:se|ke) ${SPAN}(?:pehle|pahle)(?= |$)`, "g")],
  ["after", new RegExp(`(?:^| )after (?:food|meals?|eating|breakfast|lunch|dinner)(?= |$)|(?:^| )(?:खाने|खाना खाने|भोजन|नाश्ते|नाश्ता करने) के ${SPAN}बाद(?= |$)|(?:^| )(?:khane|khana khane|nashte|bhojan) ke ${SPAN}(?:baad|bad)(?= |$)`, "g")],
];
const DAYTIME = [
  ["night", /(?:^| )(?:night|nights|bedtime|tonight|रात|रातों|raat)(?= |$)|(?:^| )before (?:bed|sleep|sleeping|going to bed)(?= |$)|(?:^| )(?:सोने से पहले|सोते समय)(?= |$)|(?:^| )sone se (?:pehle|pahle)(?= |$)/],
  ["morning", /(?:^| )(?:morning|mornings|सुबह|सवेरे|subah|subha)(?= |$)/],
];
// "not": counted, and only whether the count is odd matters ("do not stop" = "बंद न करें" = carry on; "stop" = "बंद करें")
const NEGATORS = new Set(["not", "no", "nothing", "never", "refrain", "refrains", "refrained", "refraining", "discontinue", "discontinued", "stop", "stops", "stopped", "stopping", "avoid", "avoids", "avoided", "avoiding", "without", "dont", "doesnt", "cannot",
  "बचें", "बचिए", "बचना", "बचने", "मत", "न", "ना", "नहीं", "नही", "बंद", "बिना", "परहेज", "mat", "nahi", "nahin", "nhi", "band", "bina"].map(hiKey));
// "Don't worry", "no need to worry", "चिंता की कोई बात नहीं", "कोई बात नहीं": said to calm, never about the medicine: left out on both sides.
// Any other "no need to X" / "X की ज़रूरत नहीं" is a real "not" on both sides ("no need to take aspirin" is not "take aspirin").
const CALMING = [
  /(?:^| )(?:do not|don t|dont|no need to|not to|nothing to|need not|no reason to|don t need to|do not need to)(?: be)? (?:worry|worried|panic)(?= |$)/g,
  /^ no (?:problem|worries|issue)(?! with)(?= |$)/g,
  /(?:^| )(?:चिंता|फिक्र|घबराने|डरने|परेशान होने)(?: करने)?(?: (?:की|वाली))?(?: कोई)? (?:बात|जरूरत|आवश्यकता) (?:नहीं|नही)(?= |$)/g,
  /(?:^| )(?:चिंता|फिक्र) (?:मत|न|ना|नहीं) (?:करें|करो|कीजिए|कीजिये|करिए|करना)(?= |$)/g, /(?:^| )(?:(?:मत|न|ना) घबराएं|घबराएं नहीं|घबराइए (?:नहीं|मत))(?= |$)/g, /(?:^| )कोई बात (?:नहीं|नही)(?= |$)/g,
  /(?:^| )(?:chinta|fikar|fikr)(?: karne)? ki(?: koi)? (?:baat|zaroorat|zarurat|jarurat) (?:nahi|nahin|nhi)(?= |$)/g, /(?:^| )(?:chinta|fikar|fikr) (?:mat|na) (?:karo|karein|karen|kijiye|karna)(?= |$)/g, /(?:^| )koi (?:baat|bat) (?:nahi|nahin|nhi)(?= |$)/g,
];
// "रोक दें" = stop; "सांस रोकें" (hold your breath) is not
const STOP_ROK = /(?:^| )(?<!(?:सांस|सांसें|saans) )(?:रोक (?:दें|दे|दो|दीजिए|दीजिये|देना|देनी|दिया|दी)|रोकें|रोकिए|rok (?:dein|den|de|do|dijiye|dena|diya|di))(?= |$)/g;
function negations(joined) {
  let s = joined;
  for (const re of CALMING) s = s.replace(re, " ");
  s = s.replace(/(?:^| )नाक बंद(?= |$)/g, " ").replace(/(?:^| )no longer(?= |$)/g, " not ").replace(STOP_ROK, " stop");
  const t = s.split(/\s+/).filter(Boolean);
  let n = 0;
  t.forEach((w, i) => { if (NEGATORS.has(w) || (w === "t" && i > 0 && /n$/.test(t[i - 1]))) n += 1; }); // "don't" -> "don t"
  return n;
}
// "जब तक आप ठीक न हो जाएं (तब तक ...)" is "until you feel better": Hindi says "not" there and English does not. How many such "not"s the
// sentence has. "जब तक दवा चल रही है, शराब न पिएं" (as long as ...) has a REAL "not": so the "not" must stand in the "जब तक" part itself, with
// no finite verb before it, and that part must end at "तब तक" or a comma, or the verb must be one of becoming / being told ("न हो", "न कहें").
const UNTIL_VERB = /^(?:हो|हों|होता|होती|होते|हुआ|जाए|जाएं|कह|बोल|बता|आ|मिल|चल|उतर|ho|hon|hota|hoti|hote|jaye|jaaye|kah|keh|bol|bata|aa|mil|utar)/;
function untilNots(raw) {
  const t = hiKey(raw).toLowerCase().replace(/(?:तब तक|tab tak)/g, " | ").replace(/[,;:.!?।|]+/g, " | ").split(/\s+/).filter(Boolean);
  let n = 0;
  for (let i = 0; i + 1 < t.length; i++) {
    if (!((t[i] === "जब" && t[i + 1] === "तक") || (t[i] === "jab" && t[i + 1] === "tak"))) continue;
    for (let j = i + 2; j < t.length && t[j] !== "|" && !/^(?:है|हैं|हूं|रहें|hai|hain|hoon)$/.test(t[j]); j++) {
      if (!/^(?:न|ना|नहीं|नही|nahi|nahin|nhi)$/.test(t[j])) continue; // "na" is not counted as a "not" in Hinglish, so it is not taken off either
      const end = t.indexOf("|", j);
      if (UNTIL_VERB.test(t[j + 1] || "") || (end > 0 && end < t.length - 1)) n += 1;
      break;
    }
  }
  return n;
}
const QUESTION_START = new Set(["क्या", "kya"]);

// What a sentence says about medicine. drugs (generic names), near (near spellings: { drug, ambiguous }), strengths ("500 mg"), counts
// ("2 tablet", every count but 1: "a tablet" = "एक गोली"; half = "0.5 tablet"), durations (in days: "one week" = "7 days"), numbers (the numbers that
// stand alone, without 1), freq ("2xday"; "every 8 hours" = "3xday"), times ("2x": twice, without "a day"), meal (before / after / empty), daytime (morning /
// night), negated (an odd number of "not"s), question. context: true looks for near spellings even without a dose word.
export function doseFacts(text, { context = false } = {}) {
  const raw = String(text || "");
  const tokens = normalizeTerms(raw);
  const at = (form, i) => form.every((w, k) => tokens[i + k] === w);
  const drugs = new Set();
  const used = new Set();
  for (const d of DRUG_FORMS) for (const form of d.forms) tokens.forEach((_, i) => { if (at(form, i)) { drugs.add(d.name); for (let k = 0; k < form.length; k++) used.add(i + k); } });
  const isNum = (t) => /^\d+(\.\d+)?$/.test(t);
  const strengths = [], counts = [], durations = [], free = [], consumed = new Set();
  let days = false; // a duration of days, weeks or months: with medicine words it makes a dose line ("5 minutes" alone does not)
  tokens.forEach((t, i) => {
    if (!isNum(t) || t === tokens[i + 1]) return; // "दो दो गोली" (two each) is one number
    const u = tokens[i + 1];
    if (STRENGTH_UNIT.has(u)) { strengths.push(`${Number(t)} ${u}`); consumed.add(i); }
    else if (COUNT_UNIT.has(u)) { if (Number(t) !== 1) counts.push(`${Number(t)} ${u}`); consumed.add(i); }
    else if (DURATION_DAYS[u] !== undefined) { durations.push(tidy(Number(t) * DURATION_DAYS[u])); if (DURATION_DAYS[u] >= 1) days = true; consumed.add(i); }
    else if (Number(t) !== 1) free.push(String(Number(t)));
  });
  // "half a tablet in the morning and half at night": the second half is of the same thing
  const things = new Set(tokens.filter((t, i) => COUNT_UNIT.has(t) && i > 0 && consumed.has(i - 1)));
  if (things.size === 1) for (let i = free.length - 1; i >= 0; i--) if (Number(free[i]) > 0 && Number(free[i]) < 1) counts.push(`${free.splice(i, 1)[0]} ${[...things][0]}`);
  const numbers = tokens.filter(isNum);
  const units = [...new Set(tokens.filter((t, i) => STRENGTH_UNIT.has(t) && i > 0 && consumed.has(i - 1)))].sort();
  const freq = [...new Set(tokens.filter((t) => /^\d+(\.\d+)?x(day|week)$/.test(t)))].sort();
  const times = tokens.filter((t) => /^\d+(\.\d+)?x$/.test(t) && t !== "1x").sort();
  let joined = ` ${tokens.join(" ")} `;
  const meal = new Set();
  for (const [name, re] of TIMING) { if (re.test(joined)) meal.add(name); re.lastIndex = 0; joined = joined.replace(re, " "); }
  const daytime = new Set(DAYTIME.filter(([, re]) => re.test(joined)).map(([name]) => name));
  const negated = Math.abs(negations(joined) - untilNots(raw)) % 2 === 1;
  const question = /[?？]/.test(raw) || QUESTION_START.has(tokens[0]);
  const near = [];
  const quantity = strengths.length > 0 || counts.length > 0 || things.size > 0
    || (free.some((n) => !Number.isInteger(Number(n))) && tokens.some((t) => DOSE_WORDS.has(t))); // "halve the dose"
  const medicine = drugs.size > 0 || freq.length > 0 || quantity || tokens.some((t) => CONTEXT_WORDS.has(t) || COUNT_UNIT.has(t));
  const aboutMedicine = context || medicine;
  if (aboutMedicine) {
    tokens.forEach((t, i) => {
      if (used.has(i) || NOT_DRUG.has(t) || UNIT_WORDS[t] || /\d/.test(t)) return;
      const n = nearestDrug(t);
      if (n && !near.some((x) => x.drug === n.drug && x.ambiguous === n.ambiguous)) near.push(n);
    });
  }
  return {
    drugs: [...drugs].sort(), near, numbers: numbers.sort(), units, freq, times,
    strengths: strengths.sort(), counts: counts.sort(), durations: durations.sort(), free: free.sort(),
    meal: [...meal].sort(), daytime: [...daytime].sort(), negated, question,
    quantity, days, aboutMedicine: medicine,
  };
}

// A sentence about medicine: it names a drug (or a near spelling of one), gives a strength or a count of tablets / capsules / drops /
// puffs / spoons / units, says how often, or gives a duration in a sentence about medicine.
export function isDoseLine(facts) {
  return facts.drugs.length > 0 || (facts.near || []).length > 0 || facts.freq.length > 0 || Boolean(facts.quantity)
    || (facts.numbers.length > 0 && facts.units.length > 0) || (Boolean(facts.days) && Boolean(facts.aboutMedicine));
}

export const DOSE_MIN_CONFIDENCE = 0.8; // a sentence about medicine heard less surely than this is not spoken

// Where two sentences about medicine differ, apart from the drugs (shared with the measuring tool). Each number is compared with its own
// unit. Timing is compared only when both say it; "not" only when neither is a question.
const same = (a, b) => a.join(",") === b.join(",");
export function doseDifferences(a, b) {
  const reasons = [];
  const strengthNums = (f) => f.strengths.map((x) => x.split(" ")[0]).sort();
  const strengthUnits = (f) => [...new Set(f.strengths.map((x) => x.split(" ")[1]))].sort();
  if (!same(a.free, b.free) || !same(strengthNums(a), strengthNums(b))) reasons.push("number_mismatch");
  if (!same(strengthUnits(a), strengthUnits(b))) reasons.push("unit_mismatch");
  if (!same(a.counts, b.counts)) reasons.push("count_mismatch");
  if (!same(a.durations, b.durations)) reasons.push("duration_mismatch");
  if (!same(a.freq, b.freq) || !same(a.times, b.times)) reasons.push("frequency_mismatch");
  if (!a.question && !b.question && a.negated !== b.negated) reasons.push("negation_mismatch");
  if ((a.meal.length && b.meal.length && !same(a.meal, b.meal)) || (a.daytime.length && b.daytime.length && !same(a.daytime, b.daytime))) reasons.push("timing_mismatch");
  return reasons;
}
// The drugs a TRANSLATION names: its known spellings, and a near spelling that is clearly one drug ("एम्लोडिपाइन" = amlodipine)
export const translationDrugs = (b) => [...new Set([...b.drugs, ...b.near.filter((n) => !n.ambiguous).map((n) => n.drug)])].sort();

// Is the translation of a sentence about medicine safe to SPEAK? -> { relevant, ok, reasons }
//   relevant  the sentence OR its translation is about medicine (fail-safe: an unknown spelling on one side cannot switch the check off)
//   reasons   low_confidence (heard less surely than 0.8), drug_mismatch (a drug of the sentence is not in the translation),
//             drug_not_in_source (the translation names a drug the sentence does not clearly contain),
//             drug_unsure (the sentence has a near spelling of a drug that the translation does not confirm as exactly that one drug, or
//             that is equally near two drugs, or there is no translation to confirm it),
//             number_mismatch, unit_mismatch (mg / ml / mcg / g), count_mismatch (tablets, capsules, drops, puffs, spoons, units),
//             duration_mismatch (days, weeks, months; "one week" = "7 days"), frequency_mismatch (how often),
//             negation_mismatch (a "not" lost or added), timing_mismatch (before / after food, empty stomach, morning / night)
// A doubtful line is shown with "check" and saved with a flag, never spoken (the safe side: a missing sentence can be asked again).
// Nothing is ever corrected: the sentence and its translation stay as Azure wrote them.
export function checkDoseTranslation({ source, translation = null, confidence = null, minConfidence = DOSE_MIN_CONFIDENCE } = {}) {
  const hasTranslation = typeof translation === "string" && Boolean(translation.trim());
  const b = hasTranslation ? doseFacts(translation, { context: true }) : null;
  const tDrugs = b ? translationDrugs(b) : [];
  const a = doseFacts(source, { context: tDrugs.length > 0 });
  // a sentence about medicine (a dose word, "tablets", "दवा") with no dose in it still has its "not" and its timing checked
  const plainMedicine = b && (a.aboutMedicine || b.aboutMedicine) && doseDifferences(a, b).some((r) => r === "negation_mismatch" || r === "timing_mismatch");
  if (!isDoseLine(a) && !(b && isDoseLine(b)) && !plainMedicine) return { relevant: false, ok: true, reasons: [] };
  const reasons = [];
  if (typeof confidence === "number" && confidence < minConfidence) reasons.push("low_confidence");
  if (b) {
    if (!a.drugs.every((d) => tDrugs.includes(d))) reasons.push("drug_mismatch");
    if (tDrugs.some((d) => !a.drugs.includes(d) && !a.near.some((n) => n.drug === d || n.also === d))) reasons.push("drug_not_in_source");
    // a translation's near spelling equally near two drugs confirms neither
    if (b.near.some((n) => n.ambiguous && (a.drugs.includes(n.drug) || a.drugs.includes(n.also)))) reasons.push("drug_unsure");
  }
  // a near spelling in the sentence is confirmed only by the translation's KNOWN spelling of exactly that drug (near on both sides = nobody
  // confirmed it)
  const unsure = a.near.some((n) => n.ambiguous || !b || !b.drugs.includes(n.drug) || tDrugs.some((d) => d !== n.drug && !a.drugs.includes(d)));
  if (unsure && !reasons.includes("drug_unsure")) reasons.push("drug_unsure");
  if (b) reasons.push(...doseDifferences(a, b));
  return { relevant: true, ok: reasons.length === 0, reasons };
}
