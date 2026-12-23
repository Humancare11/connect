// TRANSCRIPT_SECOND_OPINION: which reading of a sentence to keep. Shared by the engine and the measuring tool (tools/langid/measure.mjs),
// so the tool measures exactly what the app decides.
//
//   first   { text, confidence, srcLang }         what the main recognizer heard (for "no_result": nothing)
//   second  { text, confidence, srcLang, tr }     the same audio recognized once more in the other language (null = no answer)
//   reason  "low" | "unclear" | "hinglish" | "no_result"
//   targets the translations that were asked for (a second reading must carry every one that is not its own language)
// -> "won" (use the second), "disagrees" (both readings plausible: shown with check, never spoken), "kept" (the first stands),
//    "hinglish" (the second reading is English that is really Hindi in Latin letters: evidence the speech IS Hindi; the first reading
//    stands with its own confidence, it never counts toward English, and for "no_result" Hindi is tried again: retryInHindi)
import { confidenceTier } from "./confidence.js";
import { languageBase } from "./languages.js";
import { isHinglish, hinglishScore } from "./hinglish.js";

// TRANSCRIPT_HINGLISH, shared with the measuring tool: a sentence heard as English that is Hindi in Latin letters; with at least this many
// words it is shown with "check" and never spoken (its translation is unreliable)
export const HINGLISH_CHECK_MIN_WORDS = 3;
export function hinglishMark(text, srcLang) {
  if (languageBase(srcLang) !== "en") return { line: false, check: false, words: 0, markers: 0 };
  const h = hinglishScore(text);
  return { line: h.hinglish, check: h.hinglish && h.words >= HINGLISH_CHECK_MIN_WORDS, words: h.words, markers: h.markers };
}

export const SO_MARGIN = 0.15; // the second reading wins only when it is confident (normal) AND this much surer than the first

export const coversTargets = (r, targets = []) => targets.every((t) => languageBase(t) === languageBase(r.srcLang) || (r.tr && typeof r.tr[String(t).toLowerCase()] === "string" && r.tr[String(t).toLowerCase()].trim()));

export const HINDI_RETRY_LOCALE = "hi-IN";
// "no_result" and the English reading was Hinglish: try Hindi once more (within the same wait) instead of keeping the Hinglish text
export const retryInHindi = (outcome, reason) => outcome === "hinglish" && reason === "no_result";

export function decideSecondOpinion({ first = null, second = null, reason, targets = [], thresholds }) {
  // Hindi in Latin letters from the English model is never a better reading (the "hinglish" reason is the other way round: a Hinglish
  // FIRST reading tried again in Hindi)
  if (reason !== "hinglish" && second && second.text && languageBase(second.srcLang) === "en" && isHinglish(second.text)) return "hinglish";
  const complete = Boolean(second && second.text && coversTargets(second, targets));
  if (!complete) return "kept";
  const tier = confidenceTier(second.confidence, thresholds);
  const noFirst = reason === "no_result" || !first;
  const better = tier === "normal" && (noFirst || reason === "hinglish" || typeof first.confidence !== "number" || second.confidence >= first.confidence + SO_MARGIN);
  if (better) return "won";
  return !noFirst && tier !== "unclear" ? "disagrees" : "kept";
}
