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

// ---- Drug names, numbers, units and how often: normalizeTerms is shared with the live translation (src/features/translation/medicalTerms.js)
import { normalizeTerms } from "../../src/features/translation/medicalTerms.js";
export { normalizeTerms };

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

// ---- Phase D: what the app does with what was heard (drug / dose safety and Hinglish), scored per clip -------------------------
import { doseFacts, isDoseLine, checkDoseTranslation } from "../../src/features/translation/medicalTerms.js";
import { isHinglish } from "../../src/features/translation/hinglish.js";
export const DOSE_PASS_PCT = 95;

// Do two sentences say the same about medicine (the same drugs, numbers other than 1, strength units and how often)?
export function sameDoseFacts(a, b) {
  const x = doseFacts(a), y = doseFacts(b);
  const nums = (f) => f.numbers.filter((n) => n !== "1").join(",");
  return x.drugs.join(",") === y.drugs.join(",") && nums(x) === nums(y) && x.units.join(",") === y.units.join(",") && x.freq.join(",") === y.freq.join(",");
}

// The language the app goes by (TRANSCRIPT_HINGLISH): Hindi in Latin letters heard as English counts as Hindi.
export function appLanguage(locale, text) {
  const base = String(locale || "").toLowerCase().split("-")[0];
  return base === "en" && isHinglish(text) ? "hi" : base;
}

// One clip, after recognition: finals = [{ text, lang, conf, tr }] (tr = the translation the listener gets).
//   dose          the clip is about medicine (its own text names a drug, a dose with a unit, or how often)
//   doseHeardOk   what was heard says the same about medicine as what was said
//   doseTrOk      ...and so does the translation the listener gets (checked against what was SAID)
//   checkFired    the app's check (TRANSCRIPT_DOSE_SAFETY) marked at least one sentence "⚠ check" (not spoken)
//   wrongSpoken   the translation was wrong about medicine, the check did NOT fire and a sentence was spoken: a wrong dose would have
//                 been spoken (f.spoken === false = the app would not speak that sentence)
//   hinglishHindi for a Hinglish clip (expect "mixed"): every sentence goes by Hindi in the app (TRANSCRIPT_HINGLISH)
export function phaseDScore(clip, finals) {
  const heard = finals.map((f) => f.text).join(" ");
  const tr = finals.map((f) => f.tr || "").join(" ");
  const dose = isDoseLine(doseFacts(clip.text));
  const checkFired = finals.some((f) => { const r = checkDoseTranslation({ source: f.text, translation: f.tr || null, confidence: f.conf }); return r.relevant && !r.ok; });
  const doseHeardOk = dose ? sameDoseFacts(clip.text, heard) : null;
  const doseTrOk = dose ? doseHeardOk && sameDoseFacts(clip.text, tr) : null;
  return {
    dose, doseHeardOk, doseTrOk, checkFired,
    // a sentence the app does not speak at all (unclear, wrong-language check: f.spoken === false) cannot speak a wrong dose
    wrongSpoken: dose ? !doseTrOk && !checkFired && finals.some((f) => f.spoken !== false) : false,
    hinglishHindi: clip.expect === "mixed" ? finals.length > 0 && finals.every((f) => appLanguage(f.lang, f.text) === "hi") : null,
  };
}

// Per arm: drug/dose right % (heard and translated), how often ⚠ fired, wrong doses that would have been spoken, Hinglish as Hindi %.
export function phaseDMarks(rows) {
  const arms = new Map();
  for (const r of rows) {
    const key = `${r.source} | ${r.mode}${r.arm ? ` | ${r.arm}` : ""}`;
    if (!arms.has(key)) arms.set(key, []);
    arms.get(key).push(r);
  }
  const pct = (part, all) => (all.length ? Math.round((100 * part.length) / all.length) : null);
  return [...arms.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => {
    const dose = list.filter((r) => r.dose);
    const mixed = list.filter((r) => r.hinglishHindi !== null && r.hinglishHindi !== undefined);
    const dosePct = pct(dose.filter((r) => r.doseTrOk), dose);
    return {
      key, doseN: dose.length, dosePct, doseHeardPct: pct(dose.filter((r) => r.doseHeardOk), dose),
      checkFiredPct: pct(dose.filter((r) => r.checkFired), dose), checkFiredAllPct: pct(list.filter((r) => r.checkFired), list),
      wrongSpoken: dose.filter((r) => r.wrongSpoken).length,
      hinglishN: mixed.length, hinglishHindiPct: pct(mixed.filter((r) => r.hinglishHindi), mixed),
      pass: { dose: dosePct === null ? null : dosePct >= DOSE_PASS_PCT, wrongSpoken: dose.length ? dose.every((r) => !r.wrongSpoken) : null },
    };
  });
}

// ---- The call check (measure.mjs --call): how the clips sound through different microphones, through the app's own code ---------------
import { createRecognizerGain } from "../../src/features/translation/recognizerGain.js";
import { confidenceTier, DEFAULT_THRESHOLDS } from "../../src/features/translation/confidence.js";
import { decideSecondOpinion, hinglishMark } from "../../src/features/translation/secondOpinion.js";

// The microphone conditions each clip is played in (16 kHz, 16-bit samples).
//   normal     as recorded
//   quiet      20 dB quieter (speaking softly, or a laptop mic at arm's length)
//   veryquiet  32 dB quieter (whispering, or a phone on the table)
//   noisy      steady noise 10 dB below the speech (a fan, a street, a busy clinic)
//   far        12 dB quieter, muffled (high sounds lost) and with room echo (a mic across the room)
export const VARIANTS = Object.freeze(["normal", "quiet", "veryquiet", "noisy", "far"]);
const rand = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const rmsOf = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; };
export function makeVariant(samples, name, seed = 7) {
  const x = Float32Array.from(samples, (v) => v / 32768);
  let y;
  if (name === "normal") y = x;
  else if (name === "quiet") y = x.map((v) => v * 0.1);
  else if (name === "veryquiet") y = x.map((v) => v * 0.0251);
  else if (name === "noisy") {
    const r = rand(seed);
    const speech = rmsOf(x.filter((v) => Math.abs(v) > 0.003)) || 0.05;
    const amp = (speech * 0.316) * Math.sqrt(3); // -10 dB, white noise (uniform: rms = amp / sqrt 3)
    let lp = 0; // gently coloured (more low than high, like a fan)
    y = x.map((v) => { lp = lp * 0.6 + (r() * 2 - 1) * amp * 0.8; return v + lp; });
  } else if (name === "far") {
    const muffled = new Float32Array(x.length);
    let lp = 0;
    for (let i = 0; i < x.length; i++) { lp += (x[i] - lp) * 0.55; muffled[i] = lp; } // about 3 kHz one-pole low-pass at 16 kHz
    y = new Float32Array(x.length);
    const d1 = Math.round(0.03 * 16000), d2 = Math.round(0.07 * 16000);
    for (let i = 0; i < x.length; i++) y[i] = 0.25 * (muffled[i] + (i >= d1 ? 0.4 * muffled[i - d1] : 0) + (i >= d2 ? 0.25 * muffled[i - d2] : 0));
  } else throw new Error(`unknown variant ${name}`);
  return Int16Array.from(y, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32768))));
}

// The app's own recognizer gain (TRANSCRIPT_QUIET_SPEECH, recognizerGain.js), run the way the app runs it: chunk by chunk (about 85 ms).
// -> { samples, gainDbMedian, atMaxPct, hint }
export function applyAppGain(samples, { chunk = 1365 } = {}) {
  const g = createRecognizerGain({ nowPerf: (() => { let t = 0; return () => (t += 85); })() });
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += chunk) {
    const part = Float32Array.from(samples.subarray(i, i + chunk), (v) => v / 32768);
    const r = g.process(part);
    for (let k = 0; k < r.out.length; k++) out[i + k] = Math.max(-32768, Math.min(32767, Math.round(r.out[k] * 32768)));
  }
  const st = g.stats();
  return { samples: out, gainDbMedian: st.gainDb, atMaxPct: st.atMaxPct, hint: g.quietHint() };
}

// What the app does with one final it heard (expected-language mode with a second opinion): which reading is kept, and is it spoken?
//   final   { text, lang, conf, tr: { en, hi } }   second: the same audio in the other language, or null (not asked / no answer)
//   listener the language the other person hears ("en" / "hi")
// -> { text, lang, conf, tr, outcome, spoken, why }  (why: the reason it is not spoken)
export function appDecision(final, { second = null, listener, targets, isHinglishText, doseCheck, thresholds = DEFAULT_THRESHOLDS }) {
  const tier = confidenceTier(final.conf, thresholds);
  const hinglish = String(final.lang).startsWith("en") && isHinglishText(final.text); // (asks for a second opinion, as in the app)
  const reason = tier === "unclear" || tier === "low" ? tier : hinglish ? "hinglish" : null;
  let kept = final, outcome = reason ? "kept" : "not_asked";
  if (reason && second) outcome = decideSecondOpinion({ first: { text: final.text, confidence: final.conf, srcLang: final.lang }, second: { text: second.text, confidence: second.conf, srcLang: second.lang, tr: second.tr }, reason, targets, thresholds });
  if (outcome === "won") kept = second;
  const keptTier = confidenceTier(kept.conf, thresholds);
  const base = String(kept.lang).split("-")[0];
  const trForListener = base === listener ? kept.text : (kept.tr || {})[listener] || "";
  let why = null;
  if (keptTier === "unclear") why = "unclear";
  else if (!trForListener) why = "no_translation";
  else if (outcome === "disagrees" || (base === listener && keptTier === "low")) why = "wrong_language_check";
  else if (hinglishMark(kept.text, kept.lang).check) why = "hinglish_check"; // the reading that is kept, exactly as the app marks it
  else if (doseCheck({ source: kept.text, translation: base === listener ? null : trForListener, confidence: kept.conf })) why = "dose_check";
  return { text: kept.text, lang: kept.lang, conf: kept.conf, tr: trForListener, outcome, reason, spoken: why === null, why };
}

// Azure prices (USD, pay-as-you-go, December 2026 list; check your own price sheet: --price-hour / --price-tts-million change them)
export const PRICES = Object.freeze({ translationPerAudioHour: 2.5, ttsPerMillionChars: 15 });
// What a run would cost, before anything is sent. audio = seconds sent to speech translation (the clip, plus 2 s of closing silence,
// for every variant; plus the second opinions, counted as if every run needed one), tts = characters synthesized.
export function estimateCost({ clips, variants, sources = 1, secondOpinion = true, voiceTiming = true, voiceSamples = 0, sampleChars = 160, prices = PRICES }) {
  let audioSec = 0, ttsChars = 0;
  for (const c of clips) {
    const secs = Math.max(1.5, String(c.text).length / 13); // about 13 characters a second when read
    ttsChars += String(c.text).length; // the clip is read once by a neural voice
    audioSec += variants * sources * (secs + 2) * (secondOpinion ? 2 : 1);
    if (voiceTiming) ttsChars += variants * sources * String(c.text).length;
  }
  ttsChars += voiceSamples * sampleChars;
  const usd = (audioSec / 3600) * prices.translationPerAudioHour + (ttsChars / 1e6) * prices.ttsPerMillionChars;
  return { audioMin: Math.round(audioSec / 6) / 10, ttsChars, usd: Math.round(usd * 100) / 100 };
}
