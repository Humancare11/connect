// What the translation screens show, worked out from the engine state. Pure functions, so they are tested without a browser.
import { LANGUAGE_LIST, NONE, UNSUPPORTED_SPEECH_NOTE, getLanguage, isTranscribableLocale, languageBase, searchLanguages } from "./languages.js";

export const REAL_VOICE_LABEL = "Real voice (no translation)";
export const REAL_VOICE_HELP = "You hear the other person's own voice. No subtitles, no translated voice.";
export const MACHINE_TRANSLATED = "Machine-translated, may contain errors";
export const NOTICE_LINE_1 = "This call is being transcribed.";
export const NOTICE_LINE_2 = "Please keep the call in a quiet place. Other voices nearby may be transcribed.";
export const NOTICE_LINE_3 = "If you turn translation on, it is made by a machine and may contain errors.";
// The consent question. PLACEHOLDER wording: the final text will come from our lawyer (then CONSENT_VERSION in consentController.js changes too).
export const CONSENT_QUESTION = "Turn on translation and transcript?";
export const CONSENT_DETAIL = "If you both agree, what is said in this call is written down and can be translated by a machine, which may contain errors. Nothing is recorded until you both say Yes. Either of you can turn it off at any time.";
export const CONSENT_WAITING = "Waiting for the other person to agree…";
export const CONSENT_SAVING = "Saving your answer…";
export const CONSENT_OFF = "Translation and transcript are off.";
export const RECONNECTING_TEXT = "Subtitles unavailable, reconnecting…";
// TRANSCRIPT_DOSE_SAFETY: a sentence about medicine whose translation may be wrong is shown with this mark and never spoken.
export const DOSE_CHECK_LABEL = "⚠ check";
export const DOSE_CHECK_HELP = "This translation may be wrong (a drug, a dose, how often, or Hindi heard as English). Please confirm it with the other person.";
// Translation paused (Phase B): the real voice is heard meanwhile, and it comes back by itself.
export const PAUSED_RETRYING_TEXT = "Translation paused, retrying…";
export const PAUSED_BACKGROUND_TEXT = "Translation paused (app in background)";
export function pausedText(paused) {
  if (paused === "retrying") return PAUSED_RETRYING_TEXT;
  if (paused === "background") return PAUSED_BACKGROUND_TEXT;
  return "";
}
export const LANGUAGE_HELP = "Choose the language you want to HEAR. If you also choose the language you speak, recognition is more accurate.";
// terms mode: what you speak is detected, and what you choose here is not shown to the other person
export const LANGUAGE_HELP_TERMS = "Choose the language you want to HEAR. The language you speak is detected automatically, and the other person does not see what you choose.";
export const DIDNT_CATCH_TEXT = "Didn't catch that - please ask them to repeat";
export const NOT_UNDERSTOOD_TEXT = "Not understood - please repeat";
export const WRONG_LANGUAGE_HINT = "You may be speaking a different language than selected";
export const QUIET_MIC_HINT = "Please speak closer to the mic";
export const HEADPHONES_HINT = "Your microphone is picking up sound from the call. Use headphones for clearer translation.";
export const NO_VOICE_NOTE = "Subtitles only: no translated voice in this language.";

// The rows of the LANGUAGE list: "Real voice" is ALWAYS first (also while searching), then the languages that match the search.
export function buildLanguageRows({ query = "", selected = NONE } = {}) {
  const none = { code: NONE, name: REAL_VOICE_LABEL, nativeName: "", help: REAL_VOICE_HELP, selected: selected === NONE || !getLanguage(selected), note: "", isNone: true };
  const matches = searchLanguages(query).map((l) => ({
    code: l.code,
    name: l.name,
    nativeName: l.nativeName,
    rtl: l.rtl,
    selected: selected === l.code,
    note: !l.hasVoice ? NO_VOICE_NOTE : "", // what I HEAR: only the voice matters (my own speech is recognised separately)
    isNone: false,
  }));
  return { rows: [none, ...matches], matchCount: matches.length, noResults: String(query).trim() !== "" && matches.length === 0 };
}

export const totalLanguages = () => LANGUAGE_LIST.length;

// Short text for the small badge on the LANGUAGE button ("DE", "HI", "ZH-HANS"), or "" for Real voice.
export function languageBadge(code) {
  if (!code || code === NONE) return "";
  return String(code).toUpperCase().slice(0, 7);
}

// The explanation under the list for the language that is picked right now.
export function selectedNote(code) {
  if (!code || code === NONE) return REAL_VOICE_HELP;
  const l = getLanguage(code);
  if (!l) return REAL_VOICE_HELP;
  if (!l.hasVoice) return NO_VOICE_NOTE;
  return `You will hear and read the other person in ${l.name}.`;
}

// The doctor's banner: the patient speaks a language Azure cannot transcribe.
// peerSpeechLang: the language the patient's latest sentence was DETECTED in (from the captions), never the language they picked to hear.
export function peerUnsupportedNote(role, peerSpeechLang) {
  if (role !== "doctor" || !peerSpeechLang || peerSpeechLang === NONE) return "";
  return isTranscribableLocale(peerSpeechLang) ? "" : UNSUPPORTED_SPEECH_NOTE;
}

export function formatClock(ms) {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function speakerLabel(entry) {
  if (entry.who === "me") return "You";
  return entry.from === "doctor" ? "Doctor" : "Patient";
}

// The live transcript panel lists finished sentences only. Echo of our own voice and unclear sentences are saved (for the record) but are
// not listed here.
export function visibleTranscript(entries) {
  return (Array.isArray(entries) ? entries : []).filter((e) => e && e.final && !(e.flags && e.flags.echo) && e.tier !== "unclear");
}

// The translation shown under the original: in the language this person reads if there is one, otherwise the English record, and only
// when it says something different from the original.
export function translationFor(entry, readLang) {
  const tr = (entry && entry.tr) || {};
  const pick = (code) => { const k = Object.keys(tr).find((x) => x.toLowerCase() === String(code).toLowerCase()); return k ? tr[k] : ""; };
  const mine = readLang && readLang !== NONE ? pick(readLang) : "";
  const text = mine || pick("en");
  return text && text.trim().toLowerCase() !== String(entry.text || "").trim().toLowerCase() ? text : "";
}

export const isSameLanguage = (a, b) => languageBase(a) === languageBase(b);
