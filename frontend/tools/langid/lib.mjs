// Small pure helpers for the language-identification measurement (measure.mjs). No network, no key, no files except what is passed in.

// A 16-bit PCM WAV (any sample rate, mono or stereo) -> 16 kHz mono Int16Array. Anything else is refused with a plain message.
export function readWav16k(buffer) {
  const b = Buffer.from(buffer);
  if (b.length < 44 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file (convert mp3/m4a to WAV first)");
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= b.length) {
    const id = b.toString("ascii", pos, pos + 4), size = b.readUInt32LE(pos + 4), body = pos + 8;
    if (id === "fmt ") fmt = { format: b.readUInt16LE(body), channels: b.readUInt16LE(body + 2), rate: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    if (id === "data") { data = b.subarray(body, Math.min(b.length, body + size)); break; }
    pos = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("WAV without fmt/data");
  if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`WAV must be 16-bit PCM (got format ${fmt.format}, ${fmt.bits} bit)`);
  const frames = Math.floor(data.length / 2 / fmt.channels);
  const mono = new Float64Array(frames);
  for (let i = 0; i < frames; i++) { let s = 0; for (let c = 0; c < fmt.channels; c++) s += data.readInt16LE((i * fmt.channels + c) * 2); mono[i] = s / fmt.channels; }
  const outLen = Math.floor((frames * 16000) / fmt.rate);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) { // linear interpolation
    const x = (i * fmt.rate) / 16000, i0 = Math.floor(x), i1 = Math.min(frames - 1, i0 + 1), f = x - i0;
    out[i] = Math.round(mono[i0] * (1 - f) + mono[i1] * f);
  }
  return out;
}

// Where the speech ends (ms from the start): the last 20 ms window whose peak is above the floor.
export function speechEndMs(samples, floor = 600) {
  const win = 320;
  for (let end = samples.length - win; end >= 0; end -= win) {
    let peak = 0;
    for (let i = end; i < end + win; i++) peak = Math.max(peak, Math.abs(samples[i]));
    if (peak > floor) return Math.round(((end + win) / 16000) * 1000);
  }
  return 0;
}

const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s]+/gu, " ").split(/\s+/).filter(Boolean);
// Word error rate against the reference: edits / reference words (0 = exact). For Latin and Devanagari text alike.
export function wordErrorRate(reference, heard) {
  const r = norm(reference), h = norm(heard);
  if (r.length === 0) return h.length === 0 ? 0 : 1;
  const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]);
  for (let j = 1; j <= h.length; j++) d[0][j] = j;
  for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1));
  return d[r.length][h.length] / r.length;
}

// Did the recognizer hear the language it should? expect: "hi" | "en" | "mixed" (either is fine).
export function languageOk(expect, heardLocales) {
  const bases = heardLocales.map((l) => String(l || "").toLowerCase().split("-")[0]).filter(Boolean);
  if (bases.length === 0) return false;
  if (expect === "mixed") return bases.every((b) => b === "hi" || b === "en");
  return bases.every((b) => b === expect);
}

// rows -> per (source, mode[, arm], group): n, language ok %, mean word error rate, median first-word and final delay (ms),
// drug/dose terms heard % (rows that have terms only) and median voice delays.
export function summarise(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.source} | ${r.mode}${r.arm ? ` | ${r.arm}` : ""} | ${r.id[0]}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => ({
    key, n: list.length,
    languageOkPct: Math.round((100 * list.filter((r) => r.languageOk).length) / list.length),
    meanWer: Math.round((100 * list.reduce((s, r) => s + r.wer, 0)) / list.length) / 100,
    medianFirstWordMs: median(list.map((r) => r.firstWordMs)),
    medianFinalAfterSpeechMs: median(list.map((r) => r.finalAfterSpeechMs)),
    termsHeardPct: termsPct(list),
    medianVoiceStreamMs: median(list.map((r) => r.voiceStreamMs)),
    medianVoiceFullMs: median(list.map((r) => r.voiceFullMs)),
  }));
}

const finite = (a) => a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
export function median(values) { const s = finite(values); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; }
export function p90(values) { const s = finite(values); return s.length ? s[Math.min(s.length - 1, Math.ceil(0.9 * s.length) - 1)] : null; }
function termsPct(list) {
  const total = list.reduce((s, r) => s + (r.termsTotal || 0), 0);
  return total ? Math.round((100 * list.reduce((s, r) => s + (r.termsFound || 0), 0)) / total) : null;
}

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
];

function wordsToNumbers(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const unit = EN_UNITS[t] ?? HI_NUMBERS[t];
    const tens = EN_TENS[t];
    if (unit === undefined && tens === undefined && !/^\d+(\.\d+)?$/.test(t)) { out.push(t); continue; }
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
  s = s.replace(/(\d),(\d{3})/g, "$1$2").replace(/(\d)\s*\/\s*(\d)/g, "$1 over $2").replace(/(\d)([a-z\u0900-\u097f])/g, "$1 $2");
  s = s.replace(/[^\p{L}\p{N}\p{M}.\s]+/gu, " ").replace(/\.(?!\d)/g, " ").replace(/।/g, " ");
  let tokens = wordsToNumbers(s.split(/\s+/).filter(Boolean)).map((t) => UNIT_WORDS[t] ?? t);
  let joined = ` ${tokens.join(" ")} `;
  for (const [re, to] of FREQ) joined = joined.replace(re, to);
  return joined.split(/\s+/).filter(Boolean);
}

// terms: ["500 mg", "twice a day", "metformin|मेटफॉर्मिन"] (a | gives spellings that all count). -> { found, total, missed }
export function termsHeard(terms, heard) {
  const h = normalizeTerms(heard);
  const has = (needle) => needle.length > 0 && h.some((_, i) => needle.every((w, k) => h[i + k] === w));
  const missed = [];
  for (const term of terms || []) if (!String(term).split("|").some((alt) => has(normalizeTerms(alt)))) missed.push(term);
  return { found: (terms || []).length - missed.length, total: (terms || []).length, missed };
}

// ---- Pass marks (approved 18 Dec 2026) ------------------------------------------------------------------------------------
export const PASS = Object.freeze({ cleanWer: 0.15, languagePct: 95, termsPct: 95, subtitleMs: 2000, voiceMs: 2500 });
const CLEAN_GROUPS = new Set(["H", "E", "F", "D"]); // clean Hindi / English sentences (M = Hinglish, N = numbers are scored elsewhere)

// Per arm (source | mode | arm): the approved pass marks. Subtitle and voice delays are judged on the median, p90 shown beside.
export function passMarks(rows) {
  const arms = new Map();
  for (const r of rows) {
    const key = `${r.source} | ${r.mode}${r.arm ? ` | ${r.arm}` : ""}`;
    if (!arms.has(key)) arms.set(key, []);
    arms.get(key).push(r);
  }
  return [...arms.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => {
    const clean = list.filter((r) => CLEAN_GROUPS.has(r.id[0]));
    const cleanWer = clean.length ? Math.round((100 * clean.reduce((s, r) => s + r.wer, 0)) / clean.length) / 100 : null;
    const languagePct = Math.round((100 * list.filter((r) => r.languageOk).length) / list.length);
    const terms = termsPct(list);
    const subtitle = { median: median(list.map((r) => r.finalAfterSpeechMs)), p90: p90(list.map((r) => r.finalAfterSpeechMs)) };
    const voice = { median: median(list.map((r) => r.voiceStreamMs)), p90: p90(list.map((r) => r.voiceStreamMs)) };
    const ok = (v, test) => (v === null ? null : test(v));
    return {
      key, n: list.length, cleanWer, languagePct, termsPct: terms, subtitle, voice,
      pass: {
        cleanWer: ok(cleanWer, (v) => v <= PASS.cleanWer),
        language: ok(languagePct, (v) => v >= PASS.languagePct),
        terms: ok(terms, (v) => v >= PASS.termsPct),
        subtitle: ok(subtitle.median, (v) => v <= PASS.subtitleMs),
        voice: ok(voice.median, (v) => v <= PASS.voiceMs),
      },
    };
  });
}
