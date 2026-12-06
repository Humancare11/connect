// The list of languages the recognizer may hear a person speak, when they have not picked one ("Real voice" default).
//
// Azure's continuous language detection takes up to 10 candidates and refuses two locales of the same language (en-US with en-GB).
// A language that is NOT in the list is force-fitted to the nearest candidate and comes out as nonsense with a low confidence
// (measured: Hindi heard as English at 0.12 to 0.19 until Hindi was a candidate), so the list is always filled to 10 and built from
// what we know about the person:
//
//   1. the language they picked (if any; the engine then listens for that one language directly and this list is not used)
//   2. their browser languages, with the exact locale (en-IN stays en-IN, "hi" becomes hi-IN)
//   3. English (their country's English if it has one), so an English speaker is always understood
//   4. HINDI, always (many of our patients are Indian: an English browser must never push it out, measured on staging: Hindi heard as
//      English at low confidence), a few more browser languages, then the main Indian languages (Bengali, Tamil, Telugu, Marathi)
//   5. the languages of their profile country, then common languages (Spanish, Arabic, French...), then the rest of the Indian ones, until
//      there are 10
//
// Only locales Azure can really listen for (STT_LOCALES) are ever returned.
import { STT_LOCALES, LANGUAGE_LIST, languageBase } from "./languages.js";

export const MAX_CANDIDATES = 5;

// A base language with no region ("hi", "en") or an unsupported region becomes this locale.
const DEFAULT_LOCALE = {
  en: "en-US", es: "es-ES", pt: "pt-BR", zh: "zh-CN", ar: "ar-SA", fr: "fr-FR", de: "de-DE", hi: "hi-IN", bn: "bn-IN", ta: "ta-IN", te: "te-IN",
  mr: "mr-IN", gu: "gu-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN", ur: "ur-IN", it: "it-IT", ja: "ja-JP", ko: "ko-KR", ru: "ru-RU", tr: "tr-TR",
  nl: "nl-NL", pl: "pl-PL", vi: "vi-VN", id: "id-ID", th: "th-TH", uk: "uk-UA", fil: "fil-PH", sw: "sw-KE", ne: "ne-NP", si: "si-LK",
};

// Locales to expect from a profile country (ISO code). Unsupported ones are filtered out when the list is built.
export const COUNTRY_LOCALES = {
  IN: ["en-IN", "hi-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN", "kn-IN", "ml-IN", "pa-IN", "ur-IN"], // after Hindi: the two most distinct from it
  PK: ["ur-PK", "en-IN", "pa-IN"], BD: ["bn-BD", "en-IN"], LK: ["si-LK", "ta-LK", "en-IN"], NP: ["ne-NP", "hi-IN", "en-IN"],
  US: ["en-US", "es-US"], CA: ["en-CA", "fr-CA"], GB: ["en-GB"], IE: ["en-IE"], AU: ["en-AU"], NZ: ["en-NZ"], ZA: ["en-ZA", "af-ZA", "zu-ZA"],
  NG: ["en-NG"], KE: ["en-KE", "sw-KE"], GH: ["en-GH"], SG: ["en-SG", "zh-CN", "ta-IN"], PH: ["fil-PH", "en-PH"], MY: ["ms-MY", "en-IN", "zh-CN"],
  DE: ["de-DE"], AT: ["de-AT"], CH: ["de-CH", "fr-CH", "it-CH"], FR: ["fr-FR"], BE: ["nl-BE", "fr-BE"], NL: ["nl-NL"], ES: ["es-ES"], MX: ["es-MX"],
  AR: ["es-AR"], CO: ["es-CO"], CL: ["es-CL"], PE: ["es-PE"], PT: ["pt-PT"], BR: ["pt-BR"], IT: ["it-IT"], PL: ["pl-PL"], RU: ["ru-RU"], UA: ["uk-UA"],
  TR: ["tr-TR"], SA: ["ar-SA"], AE: ["ar-AE", "en-IN", "hi-IN"], EG: ["ar-EG"], QA: ["ar-QA"], KW: ["ar-KW"], JO: ["ar-JO"], MA: ["ar-MA"],
  CN: ["zh-CN"], HK: ["zh-HK", "en-HK"], TW: ["zh-TW"], JP: ["ja-JP"], KR: ["ko-KR"], VN: ["vi-VN"], TH: ["th-TH"], ID: ["id-ID"],
};

// The Indian languages that always get a slot (after English and Hindi), and the rest that fill what is left.
export const INDIAN_PRIORITY = ["bn-IN", "ta-IN", "te-IN", "mr-IN"];
export const INDIAN_REST = ["gu-IN", "kn-IN", "ml-IN", "pa-IN", "ur-IN"];
export const ALWAYS_LOCALE = "hi-IN";
const MAX_BROWSER_EXTRA = 2; // the browser's languages beyond English and Hindi
const MAX_COUNTRY_EXTRA = 2; // languages of the profile country beyond English and Hindi

// Common languages used to fill the list, most useful first.
export const FILLERS = [
  "en-US", "es-ES", "hi-IN", "ar-SA", "fr-FR", "de-DE", "pt-BR", "zh-CN", "ru-RU", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN", "kn-IN",
  "ml-IN", "pa-IN", "ur-IN", "it-IT", "ja-JP", "ko-KR", "tr-TR", "vi-VN", "pl-PL", "id-ID", "fil-PH",
];

// A locale is listened for only if Azure can recognise it AND its language is switched on (TRANSCRIPT_LANGUAGES): with only a few
// languages on, the detection list is just those, which also makes the detection more certain.
const enabledBases = () => new Set(LANGUAGE_LIST.map((l) => languageBase(l.code)));
const supported = (locale) => STT_LOCALES.has(locale) && enabledBases().has(languageBase(locale));

function defaultLocaleForBase(base) {
  if (DEFAULT_LOCALE[base] && supported(DEFAULT_LOCALE[base])) return DEFAULT_LOCALE[base];
  const own = `${base}-${base.toUpperCase()}`;
  if (supported(own)) return own;
  for (const l of [...STT_LOCALES].sort()) if (languageBase(l) === base) return l;
  return null;
}

// A browser language tag ("en-IN", "hi", "zh-Hans-CN", "pt") -> a locale Azure can listen for, or null.
export function normalizeBrowserLanguage(tag) {
  if (typeof tag !== "string") return null;
  const cleaned = tag.trim().replace(/_/g, "-");
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/.test(cleaned)) return null;
  const parts = cleaned.split("-");
  const base = parts[0].toLowerCase();
  const region = parts.slice(1).find((p) => /^[A-Za-z]{2}$/.test(p)); // "Hans" (script) and "419" (area) are not regions
  if (region) {
    const exact = `${base}-${region.toUpperCase()}`;
    if (supported(exact)) return exact;
  }
  return defaultLocaleForBase(base);
}

// A list of locales with at most one per language, keeping the first of each.
function dedupeByLanguage(locales) {
  const seen = new Set();
  return locales.filter((l) => {
    if (!l || !supported(l)) return false;
    const base = languageBase(l);
    if (seen.has(base)) return false;
    seen.add(base);
    return true;
  });
}

// The profile country as stored on the account ("IN") -> a two-letter ISO code, or "" when there is none (then nothing changes).
export function profileCountryCode(value) {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (/^[A-Za-z]{2}$/.test(v)) return v.toUpperCase();
  return v.toLowerCase() === "india" ? "IN" : "";
}

// Which English to listen for. Indian English is recognised best as en-IN (step 0 tests: en-IN 0.94 against en-US 0.66-0.88), so an Indian
// person gets en-IN: profile country India, any Indian locale among the browser / UI languages (a region of IN, or a bare Indic language
// such as "hi"), or the device's time zone is India (Asia/Kolkata): a doctor has no country on the profile, and a browser set to en-US on a
// laptop in India is common. Everyone else keeps their browser's English, then their country's, then en-US.
const INDIC_BARE = new Set(["hi", "ta", "te", "mr", "gu", "kn", "ml", "pa"]);
// The language to preselect in "Your language": only one the person's PROFILE states (a patient's language), never a guess from the
// browser (an English browser on a Hindi speaker's laptop is common) and never English by default. No profile language: nothing is
// preselected and the person must tap a language before Yes.
export function profileSpeakLanguage(profileLanguage = "", canTranscribe = () => true) {
  const base = String(profileLanguage || "").toLowerCase().split(/[-_]/)[0];
  return base && canTranscribe(base) ? base : "";
}
export const isIndiaTimeZone = (tz) => /^Asia\/(Kolkata|Calcutta)$/.test(String(tz || ""));
export function englishChoice({ browserLanguages = [], profileCountry = "", timeZone = "" } = {}) {
  const raw = Array.isArray(browserLanguages) ? browserLanguages.slice(0, 20).filter((t) => typeof t === "string") : [];
  const countryList = COUNTRY_LOCALES[String(profileCountry || "").toUpperCase()] || [];
  if (String(profileCountry || "").toUpperCase() === "IN" && supported("en-IN")) return { locale: "en-IN", why: "profile country IN" };
  if (isIndiaTimeZone(timeZone) && supported("en-IN")) return { locale: "en-IN", why: "time zone India" };
  const indian = raw.some((t) => { const parts = t.trim().replace(/_/g, "-").split("-"); return parts.slice(1).some((x) => x.toUpperCase() === "IN") || (parts.length === 1 && INDIC_BARE.has(parts[0].toLowerCase())); });
  if (indian && supported("en-IN")) return { locale: "en-IN", why: "Indian locale in the browser" };
  const own = raw.map(normalizeBrowserLanguage).find((l) => l && languageBase(l) === "en");
  if (own) return { locale: own, why: "browser" };
  return { locale: countryList.find((l) => languageBase(l) === "en" && supported(l)) || "en-US", why: "default" };
}

// The two languages to listen for when a person PICKED a language and the server allows pair listening (TRANSCRIPT_LANGUAGE_ID=pair):
// the picked language and English, English always second, so a whole sentence in English is heard as English. When the picked language
// IS English, the second is the language the listener reads. null = no pair (an English speaker whose listener also reads English or
// nothing): the picked language alone, as before.
export function pairCandidates({ pickedLocale = null, listenerLocale = null, browserLanguages = [], profileCountry = "", timeZone = "" } = {}) {
  if (!pickedLocale) return null;
  if (languageBase(pickedLocale) !== "en") return [pickedLocale, englishChoice({ browserLanguages, profileCountry, timeZone }).locale];
  if (listenerLocale && languageBase(listenerLocale) !== "en") return [pickedLocale, listenerLocale];
  return null;
}

// -> a SHORT list (Azure confuses similar languages when the list is long: Hindi heard as Telugu / Gujarati on staging), no two of the same
// language: the picked language, ONE English, Hindi, up to 2 of the browser's other languages and up to 2 more from the profile country.
//   excludeBases: languages (base codes, "en") left OUT, to ask the recognizer for a second opinion when it keeps hearing a language with
//   low confidence (the wrong-language safety net). The picked language is never excluded.
export function buildCandidateLocales({ pickedLocale = null, browserLanguages = [], profileCountry = "", timeZone = "", max = MAX_CANDIDATES, excludeBases = [] } = {}) {
  const countryList = COUNTRY_LOCALES[String(profileCountry || "").toUpperCase()] || [];
  const browser = Array.isArray(browserLanguages) ? browserLanguages.slice(0, 20).map(normalizeBrowserLanguage) : [];
  const excluded = new Set((excludeBases || []).map((b) => String(b).toLowerCase()));
  const keep = (l) => l && (l === pickedLocale || !excluded.has(languageBase(l)));
  const english = englishChoice({ browserLanguages, profileCountry, timeZone }).locale;
  const other = (l) => l && languageBase(l) !== "en" && languageBase(l) !== "hi";
  const browserExtras = dedupeByLanguage(browser.filter(other)).slice(0, MAX_BROWSER_EXTRA);
  const countryExtras = dedupeByLanguage(countryList.filter(other)).slice(0, MAX_COUNTRY_EXTRA);
  const list = dedupeByLanguage([pickedLocale, english, ALWAYS_LOCALE, ...browserExtras, ...countryExtras].filter(keep)).slice(0, max);
  // Language detection wants at least two candidates: after leaving a language out, one more common language fills the gap.
  return list.length >= 2 || max < 2 ? list : dedupeByLanguage([...list, ...FILLERS.filter(keep)]).slice(0, 2);
}

// TRANSCRIPT_MODE=terms: nobody says which language they speak, so the recognizer listens for ALL the languages the server switched on
// (TRANSCRIPT_LANGUAGES, default en, hi, es), one locale each: English first (en-IN for an Indian person), Hindi, Spanish, then the rest in the
// table's order, at most `max`. Each locale keeps the person's own region where known (a browser es-MX stays es-MX, a US profile gets es-US).
// excludeBases: languages left OUT for a second opinion (the wrong-language safety net); at least two always remain.
export function termsCandidates({ browserLanguages = [], profileCountry = "", timeZone = "", max = MAX_CANDIDATES, excludeBases = [] } = {}) {
  const countryList = COUNTRY_LOCALES[String(profileCountry || "").toUpperCase()] || [];
  const browser = Array.isArray(browserLanguages) ? browserLanguages.slice(0, 20).map(normalizeBrowserLanguage) : [];
  const excluded = new Set((excludeBases || []).map((b) => String(b).toLowerCase()));
  const localeOf = (base) => (base === "en" ? englishChoice({ browserLanguages, profileCountry, timeZone }).locale
    : browser.find((l) => l && languageBase(l) === base) || countryList.find((l) => languageBase(l) === base && supported(l)) || defaultLocaleForBase(base));
  const bases = [...new Set(LANGUAGE_LIST.filter((l) => l.canTranscribe).map((l) => languageBase(l.code)))];
  const LAUNCH = ["en", "hi", "es"]; // the launch languages come first, whatever else is switched on
  const order = [...LAUNCH.filter((b) => bases.includes(b)), ...bases.filter((b) => !LAUNCH.includes(b))];
  const all = dedupeByLanguage(order.map(localeOf));
  const kept = all.filter((l) => !excluded.has(languageBase(l)));
  const list = (kept.length >= 2 ? kept : all).slice(0, Math.max(2, max));
  return list.length >= 2 ? list : dedupeByLanguage([...list, ...FILLERS]).slice(0, 2);
}

// While the speaker's language is locked (terms mode) the recognizer still listens for ONE more language, so a whole sentence in the other
// language (Hinglish, a doctor who switches to Hindi, an English sentence from a Hindi speaker) is heard as itself instead of being forced into
// the locked one. For a locked non-English language the second is English; for locked English it is the language the other person speaks (when
// known from their captions), else Hindi, else the first other language that is switched on.
export function termsSecond({ lockedLocale, peerSpeechLang = "", browserLanguages = [], profileCountry = "", timeZone = "" } = {}) {
  const lockedBase = languageBase(lockedLocale);
  if (lockedBase !== "en") return englishChoice({ browserLanguages, profileCountry, timeZone }).locale;
  const all = termsCandidates({ browserLanguages, profileCountry, timeZone, max: 10 });
  const peer = languageBase(peerSpeechLang);
  return all.find((l) => peer && peer !== "en" && languageBase(l) === peer) || all.find((l) => languageBase(l) === "hi") || all.find((l) => languageBase(l) !== "en") || null;
}
