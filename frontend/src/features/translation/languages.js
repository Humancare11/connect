// Helpers over the generated language table (languages.data.js).
import { LANGUAGES, STT_LOCALES, NONE } from "./languages.data.js";

export { NONE, STT_LOCALES };

export const UNSUPPORTED_SPEECH_NOTE = "Patient's speech in this language cannot be transcribed.";

const RTL = new Set(["ar", "he", "fa", "ur", "ps", "prs", "ku"]);

// Everything Azure supports, with its speech locale and voice (the table). Which of them are SWITCHED ON is a server setting
// (TRANSCRIPT_LANGUAGES, sent in /api/transcription/config): see setEnabledLanguages().
export const ALL_LANGUAGES = Object.freeze(
  LANGUAGES.map(([code, name, nativeName, locale, voice]) =>
    Object.freeze({ code, name, nativeName, locale, voice, canTranscribe: Boolean(locale), hasVoice: Boolean(voice), rtl: RTL.has(code) })
  )
);

// The languages that are switched on: what the LANGUAGE panel lists and what the engine accepts. Until the server says otherwise it is
// everything in the table (so an old server, or a test, behaves as before).
export let LANGUAGE_LIST = ALL_LANGUAGES;
let BY_CODE = new Map(LANGUAGE_LIST.map((l) => [l.code.toLowerCase(), l]));

// codes: the server's list (any case). null / undefined / not a usable list = everything. Codes the table does not know are ignored; if
// none are known, everything stays on (a typo in the setting must not switch the feature's languages off).
export function setEnabledLanguages(codes) {
  const wanted = Array.isArray(codes) ? new Set(codes.filter((c) => typeof c === "string").map((c) => c.trim().toLowerCase())) : null;
  const list = wanted ? ALL_LANGUAGES.filter((l) => wanted.has(l.code.toLowerCase())) : [];
  LANGUAGE_LIST = list.length ? Object.freeze(list) : ALL_LANGUAGES;
  BY_CODE = new Map(LANGUAGE_LIST.map((l) => [l.code.toLowerCase(), l]));
  return LANGUAGE_LIST;
}

export function getLanguage(code) {
  return typeof code === "string" ? BY_CODE.get(code.toLowerCase()) || null : null;
}

// "zh-Hans" -> "zh", "en-IN" -> "en", "fr-ca" -> "fr". Two codes with the same base are the same language for the detection list.
export function languageBase(codeOrLocale) {
  return String(codeOrLocale || "").toLowerCase().split("-")[0];
}

export const isKnownLanguage = (code) => getLanguage(code) !== null;
export const localeForLanguage = (code) => getLanguage(code)?.locale || null;
export const voiceForLanguage = (code) => getLanguage(code)?.voice || null;
export const canTranscribeLanguage = (code) => Boolean(getLanguage(code)?.canTranscribe);
// A speech locale ("hi-IN") Azure can really transcribe. An empty or unknown locale is not "cannot be transcribed": nothing is known about it.
export const isTranscribableLocale = (locale) => typeof locale === "string" && [...STT_LOCALES].some((l) => l.toLowerCase() === locale.toLowerCase());
export const languageName = (code) => getLanguage(code)?.name || String(code || "");

// Search for the LANGUAGE panel: English name, native name, or the code. Empty query = everything, in the table's (A to Z) order.
export function searchLanguages(query, list = LANGUAGE_LIST) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return list;
  return list.filter((l) => l.name.toLowerCase().includes(q) || l.nativeName.toLowerCase().includes(q) || l.code.toLowerCase().startsWith(q));
}

// The language that goes with a speech locale ("de-DE" -> German). Exact locale first, then the same base language; null if unknown.
export function languageForLocale(locale) {
  if (typeof locale !== "string" || !locale) return null;
  const exact = LANGUAGE_LIST.find((l) => l.locale && l.locale.toLowerCase() === locale.toLowerCase());
  if (exact) return exact;
  const base = languageBase(locale);
  return LANGUAGE_LIST.find((l) => languageBase(l.code) === base) || null;
}
