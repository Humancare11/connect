// TRANSCRIPT_VOICE_CLARITY: what the translated voice says, and how. Only the SPOKEN copy changes: the subtitle, the transcript and the dose
// check keep the text exactly as it came.
//
//   • Doses, numbers and units are read in full: "5 mg" -> "5 milligrams" ("5 मिलीग्राम"), "10 ml" -> "10 millilitres", "BD" -> "twice a
//     day" ("दिन में दो बार"), "q8h" -> "every 8 hours", "5-10 mg" -> "5 to 10 milligrams", "1/2" -> "half". Digits are NEVER changed,
//     added or removed (a test checks every number survives in order).
//   • Slightly slower, clear speech (rate -8%), a short pause after commas and between sentences, and a short silence at the end so the
//     last word is never cut.
//   • The voice for each language can be chosen on the server (TRANSCRIPT_VOICE_EN / TRANSCRIPT_VOICE_HI), from VOICE_OPTIONS only.
import { languageBase } from "./languages.js";

// Three voices each (Azure neural voices). The first of each list is today's voice (the default when nothing is set).
export const VOICE_OPTIONS = Object.freeze({
  en: ["en-US-AvaNeural", "en-IN-NeerjaNeural", "en-IN-PrabhatNeural"],
  hi: ["hi-IN-AnanyaNeural", "hi-IN-SwaraNeural", "hi-IN-MadhurNeural"],
});
export const CLARITY_RATE = "-8%";
export const COMMA_PAUSE_MS = 120;
export const SENTENCE_PAUSE_MS = 250;
export const END_SILENCE_MS = 300;

// The voice for a language: the server's choice when it is one of VOICE_OPTIONS for that language, else the table's own voice.
export function chooseVoice(code, tableVoice, chosen = {}) {
  const base = languageBase(code);
  const want = chosen && typeof chosen === "object" ? chosen[base] : null;
  return typeof want === "string" && (VOICE_OPTIONS[base] || []).includes(want) ? want : tableVoice || null;
}
// "en-IN-NeerjaNeural" -> "en-IN"
export const voiceLocale = (voice, fallback) => { const m = /^([a-z]{2,3}-[A-Z]{2})-/.exec(String(voice || "")); return m ? m[1] : fallback; };

const UNITS = {
  en: { mg: ["milligram", "milligrams"], mcg: ["microgram", "micrograms"], "µg": ["microgram", "micrograms"], ug: ["microgram", "micrograms"], g: ["gram", "grams"], kg: ["kilogram", "kilograms"], ml: ["millilitre", "millilitres"], l: ["litre", "litres"], iu: ["international unit", "international units"], u: ["unit", "units"], tab: ["tablet", "tablets"], tabs: ["tablets", "tablets"], cap: ["capsule", "capsules"], caps: ["capsules", "capsules"], hrs: ["hour", "hours"], hr: ["hour", "hours"], h: ["hour", "hours"], mmhg: ["millimetres of mercury", "millimetres of mercury"] },
  hi: { mg: "मिलीग्राम", mcg: "माइक्रोग्राम", "µg": "माइक्रोग्राम", ug: "माइक्रोग्राम", g: "ग्राम", kg: "किलोग्राम", ml: "मिलीलीटर", l: "लीटर", iu: "इंटरनेशनल यूनिट", u: "यूनिट", tab: "गोली", tabs: "गोलियाँ", cap: "कैप्सूल", caps: "कैप्सूल", hrs: "घंटे", hr: "घंटे", h: "घंटे", mmhg: "मिलीमीटर मरकरी" },
};
const FREQ = {
  en: { od: "once a day", qd: "once a day", bd: "twice a day", bid: "twice a day", tds: "three times a day", tid: "three times a day", qds: "four times a day", qid: "four times a day", hs: "at bedtime", sos: "when needed", prn: "when needed", stat: "at once" },
  hi: { od: "दिन में एक बार", qd: "दिन में एक बार", bd: "दिन में दो बार", bid: "दिन में दो बार", tds: "दिन में तीन बार", tid: "दिन में तीन बार", qds: "दिन में चार बार", qid: "दिन में चार बार", hs: "सोते समय", sos: "ज़रूरत पड़ने पर", prn: "ज़रूरत पड़ने पर", stat: "तुरंत" },
};
const WORDS = {
  en: { to: "to", every: (n) => `every ${n} ${n === "1" ? "hour" : "hours"}`, per: "per", day: "day", half: "half", quarter: "a quarter", percent: "percent" },
  hi: { to: "से", every: (n) => `हर ${n} घंटे`, per: "प्रति", day: "दिन", half: "आधा", quarter: "चौथाई", percent: "प्रतिशत" },
};

// The text the voice reads. lang: the language of the text (its base decides the words used); anything but en / hi is left as it is.
export function speakable(text, lang) {
  const base = languageBase(lang);
  let s = String(text || "");
  if (base !== "en" && base !== "hi") return s;
  const units = UNITS[base], freq = FREQ[base], w = WORDS[base];
  const unitWord = (u, n) => { const e = units[u.toLowerCase()]; if (!e) return null; return Array.isArray(e) ? e[n === "1" ? 0 : 1] : e; };
  // q8h / q 8 h / q8hrly -> every 8 hours
  s = s.replace(/(?:\b(?:every|at)\s+|हर\s+)?\bq\s?(\d{1,2})\s?(?:h|hr|hrs|hrly|hourly)\b/gi, (_, n) => w.every(n)); // ("every q8h" is read once)
  s = s.replace(/\b(?:at|on)\s+(?=H\.?S\.?(?=$|[\s,;:!?)]))/g, ""); // "at HS" -> "at bedtime", not "at at bedtime"
  // 5-10 mg / 5–10mg -> 5 to 10 milligrams (the unit is read once, after the range)
  s = s.replace(/(\d+(?:\.\d+)?)\s?[-–]\s?(\d+(?:\.\d+)?)\s?(mg|mcg|µg|ug|kg|g|ml|l|iu|u|mmhg)\b/gi, (m, a, b, u) => { const word = unitWord(u, b); return word ? `${a} ${w.to} ${b} ${word}` : m; });
  // a number followed by a unit: 5mg / 2.5 ml / 1 tab
  s = s.replace(/(\d+(?:\.\d+)?)\s?(mg|mcg|µg|ug|kg|g|ml|l|iu|u|tabs?|caps?|hrs?|h|mmhg)\b/gi, (m, n, u) => { const word = unitWord(u, n); return word ? `${n} ${word}` : m; });
  // per day: /day, /d
  s = s.replace(/\s?\/\s?(day|d)\b/gi, () => ` ${w.per} ${w.day}`);
  // half and quarter (only these two plain fractions; anything else is read as written)
  s = s.replace(/(^|[^\d/])1\/2(?![\d/])/g, (_, p) => `${p}${w.half}`).replace(/(^|[^\d/])1\/4(?![\d/])/g, (_, p) => `${p}${w.quarter}`);
  // frequency abbreviations, as whole words (also b.d. / t.d.s.), in capitals or not
  s = s.replace(/\b(o\.?d|q\.?d|b\.?d|b\.?i\.?d|t\.?d\.?s|t\.?i\.?d|q\.?d\.?s|q\.?i\.?d|h\.?s|s\.?o\.?s|p\.?r\.?n|stat)\.?(?=$|[\s,;:!?)])/gi, (m, abbr) => {
    const key = abbr.replace(/\./g, "").toLowerCase();
    // "OD"/"HS"/"stat" are also ordinary words or names: only read in full when written in capitals or with dots
    if (["od", "hs", "stat", "qd"].includes(key) && !/^[A-Z.]+$/.test(m)) return m;
    return freq[key] || m;
  });
  s = s.replace(/(\d)\s?%/g, (_, d) => `${d} ${w.percent}`);
  return s;
}

const escapeXml = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

// The SSML for one sentence. clarity = TRANSCRIPT_VOICE_CLARITY (off: exactly the old SSML).
export function buildSsml({ text, lang, locale, voice, clarity = false }) {
  if (!clarity) {
    const plain = String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<speak version='1.0' xml:lang='${locale}'><voice name='${voice}'>${plain}</voice></speak>`;
  }
  let body = escapeXml(speakable(text, lang));
  // natural pauses: after a comma / semicolon, and between sentences (never inside a number such as 2.5 or 1,000)
  body = body.replace(/([,;،])(\s+)(?=\D)/g, `$1<break time='${COMMA_PAUSE_MS}ms'/>$2`);
  body = body.replace(/([.!?।])(\s+)(?=\S)/g, `$1<break time='${SENTENCE_PAUSE_MS}ms'/>$2`);
  return `<speak version='1.0' xml:lang='${voiceLocale(voice, locale)}'><voice name='${voice}'><prosody rate='${CLARITY_RATE}'>${body}</prosody><break time='${END_SILENCE_MS}ms'/></voice></speak>`;
}

// Fades the first and last few milliseconds of a decoded sentence (no click at the start or the end). Works on the buffer in place.
export function fadeEdges(buffer, ms = 8) {
  try {
    if (!buffer || typeof buffer.getChannelData !== "function") return false;
    const rate = Number(buffer.sampleRate) || 24000;
    const n = Math.min(Math.floor((rate * ms) / 1000), Math.floor((buffer.length || 0) / 2));
    if (n < 1) return false;
    const channels = Number(buffer.numberOfChannels) || 1;
    for (let c = 0; c < channels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) { const k = i / n; d[i] *= k; d[d.length - 1 - i] *= k; }
    }
    return true;
  } catch { return false; }
}
