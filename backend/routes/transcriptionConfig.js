const express = require("express");
const { verifyToken } = require("../middleware/verifyToken");
const { transcriptionConfigLimiter } = require("../middleware/rateLimiters");
const { isTranscriptionEnabled, getTranscriptMode, getConfidenceThresholds, getSegmentationSilenceMs, getLanguageIdMode, getVoiceStreamMode, getVoices, isHealthLogEnabled, getFeatureFlags } = require("../utils/speech/config");
const { TRANSCRIPT_NOTICE_VERSION } = require("../utils/speech/transcriptNotice");
const { getEnabledLanguages } = require("../utils/speech/languages");

// GET /api/transcription/config
//
// What the call screen needs to know before it starts the live transcript feature, for any signed-in person:
//   { enabled, mode, noticeVersion, confidence, speed, languages }
//     enabled        the server switch TRANSCRIPTION_ENABLED (default off). When false the screen must behave exactly as before.
//     mode           "notice" (people are told), "consent" (opt-in per call) or "terms" (consent is in the Terms & Agreement, outside the app:
//                    the transcript is always on and nothing asks for an answer).
//     noticeVersion  the wording version of the "this call is being transcribed" notice the app should show.
//     confidence     { unclearBelow, lowBelow }: the same thresholds the server uses when it saves a line, so what the app shows live
//                    (lighter, or hidden) and what is stored always agree.
//     speed          { segmentationSilenceMs }: milliseconds of silence that end a sentence (null = Azure default). A tuning knob for how
//                    soon a finished sentence and its translated voice arrive (TRANSCRIPT_SEGMENTATION_SILENCE_MS).
//     languages      the language codes the translation is switched on for (TRANSCRIPT_LANGUAGES, default en, hi, es): the app shows
//                    exactly these, and the caption relay refuses any other.
//     features       the reliability and accuracy switches (utils/speech/config.js FEATURE_FLAGS): each true / false.
//     healthLog      TRANSCRIPT_HEALTH_LOG: the app also posts its health line (numbers and codes) once a minute. Default off.
// It answers 200 even when the feature is off, so asking is always safe. It never returns the Azure key, a token, or any setting that
// is not listed above.
function createTranscriptionConfigRouter({
  auth = verifyToken,
  limiter = transcriptionConfigLimiter,
  isEnabled = isTranscriptionEnabled,
  getMode = getTranscriptMode,
  getThresholds = getConfidenceThresholds,
  getSegmentation = getSegmentationSilenceMs,
  getLanguages = getEnabledLanguages,
  getLanguageId = getLanguageIdMode,
  getVoiceStream = getVoiceStreamMode,
  getVoiceChoice = getVoices,
  getHealthLog = isHealthLogEnabled,
  getFeatures = getFeatureFlags,
} = {}) {
  const router = express.Router();
  router.get("/", auth, limiter, (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ enabled: isEnabled(), mode: getMode(), noticeVersion: TRANSCRIPT_NOTICE_VERSION, confidence: getThresholds(), speed: { segmentationSilenceMs: getSegmentation() }, languages: getLanguages(), languageId: getLanguageId(), voiceStream: getVoiceStream(), voices: getVoiceChoice(), healthLog: isEnabled() && getHealthLog(), features: getFeatures() });
  });
  return router;
}

module.exports = createTranscriptionConfigRouter();
module.exports.createTranscriptionConfigRouter = createTranscriptionConfigRouter;
