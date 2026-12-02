// The languages the live translation is switched on for. THE one place it is configured (the app reads it from
// GET /api/transcription/config, and the caption relay refuses anything else).
//
//   TRANSCRIPT_LANGUAGES   comma separated language codes, default "en,hi,es" (English, Hindi, Spanish: the launch set, fully tested).
//                          To add a language: put its code in the list (the codes are Azure's translation codes: "de", "fr", "ta",
//                          "zh-Hans"...; the app already knows every language Azure supports, with its speech locale and voice) and
//                          make one real test call in that language. Nothing else changes.
//
// "none" ("Real voice", no translation) is always allowed and is not part of the list.

const DEFAULT_LANGUAGES = ["en", "hi", "es"];
const LANGUAGE_CODE = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$/;
const MAX_LANGUAGES = 40;
let warned = false;

function getEnabledLanguages(env = process.env) {
  const raw = env.TRANSCRIPT_LANGUAGES;
  if (raw === undefined || String(raw).trim() === "") return [...DEFAULT_LANGUAGES];
  const seen = new Set();
  const list = [];
  for (const part of String(raw).split(",")) {
    const code = part.trim();
    if (!LANGUAGE_CODE.test(code) || seen.has(code.toLowerCase())) continue;
    seen.add(code.toLowerCase());
    list.push(code);
    if (list.length >= MAX_LANGUAGES) break;
  }
  if (list.length === 0) {
    if (!warned) {
      warned = true;
      console.warn("[transcription] TRANSCRIPT_LANGUAGES has no valid language code: using the default list.");
    }
    return [...DEFAULT_LANGUAGES];
  }
  return list;
}

// A Set of lower-case codes, for the caption relay.
function getEnabledLanguageSet(env = process.env) {
  return new Set(getEnabledLanguages(env).map((c) => c.toLowerCase()));
}

module.exports = { DEFAULT_LANGUAGES, getEnabledLanguages, getEnabledLanguageSet };
