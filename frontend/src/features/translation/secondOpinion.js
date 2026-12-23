// TRANSCRIPT_SECOND_OPINION: which reading of a sentence to keep. Shared by the engine and the measuring tool (tools/langid/measure.mjs),
// so the tool measures exactly what the app decides.
//
//   first   { text, confidence, srcLang }         what the main recognizer heard (for "no_result": nothing)
//   second  { text, confidence, srcLang, tr }     the same audio recognized once more in the other language (null = no answer)
//   reason  "low" | "unclear" | "hinglish" | "no_result"
//   targets the translations that were asked for (a second reading must carry every one that is not its own language)
// -> "won" (use the second), "disagrees" (both readings plausible: shown with check, never spoken), "kept" (the first stands)
import { confidenceTier } from "./confidence.js";
import { languageBase } from "./languages.js";

export const SO_MARGIN = 0.15; // the second reading wins only when it is confident (normal) AND this much surer than the first

export const coversTargets = (r, targets = []) => targets.every((t) => languageBase(t) === languageBase(r.srcLang) || (r.tr && typeof r.tr[String(t).toLowerCase()] === "string" && r.tr[String(t).toLowerCase()].trim()));

export function decideSecondOpinion({ first = null, second = null, reason, targets = [], thresholds }) {
  const complete = Boolean(second && second.text && coversTargets(second, targets));
  if (!complete) return "kept";
  const tier = confidenceTier(second.confidence, thresholds);
  const noFirst = reason === "no_result" || !first;
  const better = tier === "normal" && (noFirst || reason === "hinglish" || typeof first.confidence !== "number" || second.confidence >= first.confidence + SO_MARGIN);
  if (better) return "won";
  return !noFirst && tier !== "unclear" ? "disagrees" : "kept";
}
