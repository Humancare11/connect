// Live transcript / translation module switches (Azure AI Speech).
//
//   TRANSCRIPTION_ENABLED                 "true" turns the feature on. Default: off. With it off the token endpoint answers 404
//                                         exactly as if it did not exist.
//   AZURE_SPEECH_KEY                      the connect-speech key. Server only; it is never sent to a browser or written to a log.
//   AZURE_SPEECH_REGION                   default eastus.
//   TRANSCRIPT_UNCLEAR_BELOW              a saved line with recognition confidence below this is marked "unclear" (default 0.4).
//   TRANSCRIPT_LOW_BELOW                  below this (and not unclear) it is marked "low" (default 0.7). Tuned in the step 10 calibration.
//   TRANSCRIPT_LATE_UPLOAD_MINUTES        a transcript row that reaches the server more than this long after the appointment was completed or
//                                         cancelled is still saved, but marked lateUpload (default 30).
//   TRANSCRIPT_MODE                       "consent" (default) = opt-in per call: each person is asked and must say yes, and if either says
//                                         no (or turns it off) it stops for both. The server then also refuses a speech token and saved
//                                         lines until both have said yes (their answers are on the booking's notice record).
//                                         "notice" = people are only told the call is transcribed (the old behaviour).
//                                         "terms" = consent is given outside the app, in our Terms & Agreement: the transcript is always on
//                                         when the feature is enabled, the speech token and the saving of lines ask for no consent answer,
//                                         and the call screen shows only a small "Transcribing" badge.
//                                         The mode in force is stored on every notice and saved row and is sent to the app by
//                                         GET /api/transcription/config. Anything that is not exactly "notice", "consent" or "terms" is
//                                         treated as "consent", with a one-time warning.
//   TRANSCRIPT_SEGMENTATION_SILENCE_MS    how much silence (milliseconds) ends a spoken sentence for the live translation, so the finished
//                                         sentence and its translated voice come sooner. 200 to 3000, default 600. "default" (or 0) = leave
//                                         the Azure default (no setting sent). Sent to the app by GET /api/transcription/config.
//   SPEECH_TOKEN_MAX_PER_APPOINTMENT      most tokens one person can fetch for one appointment (default 40, about 6 hours of
//                                         call with a refresh every 9 minutes). A bound on cost if a call is left open.

const DEFAULT_REGION = "eastus";
const DEFAULT_MAX_PER_APPOINTMENT = 40;
const DEFAULT_UNCLEAR_BELOW = 0.4;
const DEFAULT_LOW_BELOW = 0.7;
const DEFAULT_LATE_UPLOAD_MINUTES = 30;
const MAX_LATE_UPLOAD_MINUTES = 60 * 24 * 30;
const TRANSCRIPT_MODES = ["notice", "consent", "terms"];
let warnedBadMode = false;

function isTranscriptionEnabled(env = process.env) {
  return String(env.TRANSCRIPTION_ENABLED || "").trim().toLowerCase() === "true";
}

// The region becomes part of a host name, so only a plain Azure region id is accepted.
function parseRegion(value) {
  const region = String(value || DEFAULT_REGION).trim().toLowerCase();
  return /^[a-z0-9]{3,30}$/.test(region) ? region : null;
}

function getSpeechConfig(env = process.env) {
  const key = String(env.AZURE_SPEECH_KEY || "").trim();
  const region = parseRegion(env.AZURE_SPEECH_REGION);
  if (!key) return { ok: false, reason: "missing_key" };
  if (!region) return { ok: false, reason: "bad_region" };
  return { ok: true, key, region };
}

function getMaxTokensPerAppointment(env = process.env) {
  const n = Number(env.SPEECH_TOKEN_MAX_PER_APPOINTMENT);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_MAX_PER_APPOINTMENT;
}

// Confidence thresholds for the saved transcript. Invalid or inconsistent values fall back to the defaults.
function getConfidenceThresholds(env = process.env) {
  const unclear = Number(env.TRANSCRIPT_UNCLEAR_BELOW);
  const low = Number(env.TRANSCRIPT_LOW_BELOW);
  const valid = env.TRANSCRIPT_UNCLEAR_BELOW !== undefined && env.TRANSCRIPT_LOW_BELOW !== undefined &&
    String(env.TRANSCRIPT_UNCLEAR_BELOW).trim() !== "" && String(env.TRANSCRIPT_LOW_BELOW).trim() !== "" &&
    Number.isFinite(unclear) && Number.isFinite(low) && unclear > 0 && unclear < low && low <= 1;
  return valid ? { unclearBelow: unclear, lowBelow: low } : { unclearBelow: DEFAULT_UNCLEAR_BELOW, lowBelow: DEFAULT_LOW_BELOW };
}

// Minutes after an appointment ended beyond which an uploaded transcript row is marked lateUpload. A positive whole number; anything
// else falls back to 30.
function getLateUploadMinutes(env = process.env) {
  const raw = String(env.TRANSCRIPT_LATE_UPLOAD_MINUTES ?? "").trim();
  if (!/^[0-9]+$/.test(raw)) return DEFAULT_LATE_UPLOAD_MINUTES;
  const n = Number(raw);
  return n >= 1 && n <= MAX_LATE_UPLOAD_MINUTES ? n : DEFAULT_LATE_UPLOAD_MINUTES;
}

const DEFAULT_SEGMENTATION_SILENCE_MS = 600;
const MIN_SEGMENTATION_SILENCE_MS = 200;
const MAX_SEGMENTATION_SILENCE_MS = 3000;

// Milliseconds of silence that end a sentence, or null = "do not send a setting, use the Azure default". Unset or invalid = 600.
function getSegmentationSilenceMs(env = process.env) {
  const raw = String(env.TRANSCRIPT_SEGMENTATION_SILENCE_MS ?? "").trim().toLowerCase();
  if (raw === "") return DEFAULT_SEGMENTATION_SILENCE_MS;
  if (raw === "default" || raw === "0") return null;
  if (!/^[0-9]+$/.test(raw)) return DEFAULT_SEGMENTATION_SILENCE_MS;
  const n = Number(raw);
  return n >= MIN_SEGMENTATION_SILENCE_MS && n <= MAX_SEGMENTATION_SILENCE_MS ? n : DEFAULT_SEGMENTATION_SILENCE_MS;
}

// How a person who PICKED a language is listened to. "off" (the default): only that language, as before. "pair": that language and English
// together, with continuous language identification, so a whole sentence in English is heard as English. Anything else = "off".
// The translated voice starts playing from the first audio chunk instead of after the whole sentence is made (TRANSCRIPT_VOICE_STREAM=on).
// Off unless the setting is exactly "on" / "true" / "1": anything else (or nothing) keeps the full-sentence voice.
// The translated voice per language (TRANSCRIPT_VOICE_EN / TRANSCRIPT_VOICE_HI): one of three Azure neural voices each (the first is the
// default, today's voice). Anything else, or nothing set, = the default. The browser checks the name against the same list.
const VOICE_OPTIONS = Object.freeze({
  en: ["en-US-AvaNeural", "en-IN-NeerjaNeural", "en-IN-PrabhatNeural"],
  hi: ["hi-IN-AnanyaNeural", "hi-IN-SwaraNeural", "hi-IN-MadhurNeural"],
});
function getVoices(env = process.env) {
  const out = {};
  for (const [lang, list] of Object.entries(VOICE_OPTIONS)) {
    const want = String(env[`TRANSCRIPT_VOICE_${lang.toUpperCase()}`] ?? "").trim();
    const hit = list.find((v) => v.toLowerCase() === want.toLowerCase());
    if (hit) out[lang] = hit;
  }
  return out;
}

function getVoiceStreamMode(env = process.env) {
  return ["on", "true", "1"].includes(String(env.TRANSCRIPT_VOICE_STREAM ?? "").trim().toLowerCase());
}

// ---- Phase B / D switches -----------------------------------------------------------------------------------------------------------
// Each one can be turned off on a server without a new build (restart with the env changed); the browser reads them from
// GET /api/transcription/config ("features"). Default ON (the fixes); only "off" / "false" / "0" turns one off.
const FEATURE_FLAGS = {
  reliableCaptions: "TRANSCRIPT_RELIABLE_CAPTIONS", // finished captions are acknowledged and re-sent; held while the room is re-joined
  backfill: "TRANSCRIPT_BACKFILL", // after a reconnect, the other person's missed lines come from the saved transcript (text only)
  tokenEarlyRefresh: "TRANSCRIPT_TOKEN_EARLY_REFRESH", // the browser refreshes the token 2 min before it runs out; auth errors restart with a fresh one
  tokenRetry: "TRANSCRIPT_TOKEN_RETRY", // a refused token (429 / 5xx) is retried with backoff and shown as "Translation paused, retrying"
  voiceTimeout: "TRANSCRIPT_VOICE_TIMEOUT", // a translated sentence still playing after 10 s is skipped; a suspended audio output is resumed
  wakeLock: "TRANSCRIPT_WAKE_LOCK", // keep the screen on during the call (where the browser supports it)
  backgroundPause: "TRANSCRIPT_BACKGROUND_PAUSE", // app in background: say so on both sides, the other side hears the real voice
  watchdog: "TRANSCRIPT_WATCHDOG", // recognizer silent 30 s while I speak -> restart; peer speaking with no captions -> resync
  stickyLanguage: "TRANSCRIPT_STICKY_LANGUAGE", // lock my language after confident sentences; short sentences keep it
  phraseList: "TRANSCRIPT_PHRASE_LIST", // medical phrase list (drugs, doses, units, frequencies) sent to the recognizer
  doseSafety: "TRANSCRIPT_DOSE_SAFETY", // a doubtful drug / dose line is not spoken: shown with a check mark and flagged in the transcript
  hinglish: "TRANSCRIPT_HINGLISH", // Hindi in Latin letters is not taken as English
  muteFlush: "TRANSCRIPT_MUTE_FLUSH", // MUTE: the last words are handed over, then 1.5 s of digital silence ends the sentence (no real audio after the press)
  ttsKeepWarm: "TRANSCRIPT_TTS_KEEPWARM", // the translated voice's connection is re-opened as soon as it closes, so the next sentence is not cold (no text is synthesized)
  steadyRealVoice: "TRANSCRIPT_STEADY_REAL_VOICE", // the real voice comes back less often: not for my own recognizer, not for a blip under 3 s, 5 s at most after a failed voice item
  desktopBackground: "TRANSCRIPT_DESKTOP_BACKGROUND", // a hidden desktop TAB keeps translating while its audio flows (phones unchanged); timers driven by the audio
  targetCheck: "TRANSCRIPT_TARGET_CHECK", // a final without a requested translation: a new recognizer session with the right targets, and that sentence translated again
  peerGoneStop: "TRANSCRIPT_PEER_GONE_STOP", // the other person gone 2 min: my recognizer and voice connection are stopped; started again when they return
  expectedLanguage: "TRANSCRIPT_EXPECTED_LANGUAGE", // terms mode: the language a person picked to hear is the one their recognizer listens for (fixed); nothing picked: detection among this call's languages only
  secondOpinion: "TRANSCRIPT_SECOND_OPINION", // an unsure, Hinglish or not-understood sentence is recognized once more in the other language of the call; the clearly better result is kept (3 s at most)
  wrongLanguageCheck: "TRANSCRIPT_WRONG_LANGUAGE_CHECK", // a sentence in the listener's own language but unsure, or one the second opinion disagrees on, is shown with check and never spoken
  lineMatch: "TRANSCRIPT_LINE_MATCH", // a sentence translated again: the saved line waits for it (8 s at most) and is saved with it, so subtitle, voice and transcript match
  quietSpeech: "TRANSCRIPT_QUIET_SPEECH", // smooth gain with a limiter on the recognizer's copy of my mic only (never the call audio); speaking level follows the room noise; speak-closer hint
  voiceClarity: "TRANSCRIPT_VOICE_CLARITY", // the translated voice: slightly slower, natural pauses, doses / numbers / units read in full (en, hi), no click at the start or end
};
function featureOn(name, env = process.env) {
  const raw = String(env[name] ?? "").trim().toLowerCase();
  return !["off", "false", "0", "no"].includes(raw);
}
function getFeatureFlags(env = process.env) {
  const out = {};
  for (const [key, name] of Object.entries(FEATURE_FLAGS)) out[key] = featureOn(name, env);
  return out;
}

// Seconds a minted Azure token is shared before a new one is fetched (SPEECH_TOKEN_CACHE_SECONDS, default 60, 0..240). Azure tokens live
// 10 minutes, so with 60 every caller gets at least 9 minutes; the old 240 could hand out a token with only 6 left.
function getTokenCacheSeconds(env = process.env) {
  const raw = String(env.SPEECH_TOKEN_CACHE_SECONDS ?? "").trim();
  const n = Number(raw);
  return raw !== "" && Number.isInteger(n) && n >= 0 && n <= 240 ? n : 60;
}

// Speech tokens per person per appointment in any rolling hour (SPEECH_TOKEN_BUDGET_PER_HOUR, default 60). 0 = the old fixed cap for the
// whole appointment (SPEECH_TOKEN_MAX_PER_APPOINTMENT). A 90-minute call refreshes about every 8 minutes plus some reconnects (which
// reuse a valid token), so 60 an hour is far above real use and still bounds a script.
function getTokenBudgetPerHour(env = process.env) {
  const raw = String(env.SPEECH_TOKEN_BUDGET_PER_HOUR ?? "").trim();
  const n = Number(raw);
  return raw !== "" && Number.isInteger(n) && n >= 0 && n <= 1000 ? n : 60;
}

// TRANSCRIPT_HEALTH_LOG: the live translation health lines ([tr-health], [tr-call-report]) for finding why translation stops in a call.
// Off unless exactly "on" / "true" / "1". Numbers and codes only; nothing is stored.
function isHealthLogEnabled(env = process.env) {
  return ["on", "true", "1"].includes(String(env.TRANSCRIPT_HEALTH_LOG ?? "").trim().toLowerCase());
}

function getLanguageIdMode(env = process.env) {
  return String(env.TRANSCRIPT_LANGUAGE_ID ?? "").trim().toLowerCase() === "pair" ? "pair" : "off";
}

// "consent" (the default: opt-in per call, both people must say yes, nothing is transcribed or sent to Azure before), "notice" (people
// are only told; kept for old setups) or "terms" (consent is in the Terms & Agreement, outside the app: always on). Unset or empty = consent. A value that is neither is treated as consent (the safe side) and
// reported once in the log (the value is a setting, not a secret).
function getTranscriptMode(env = process.env) {
  const raw = String(env.TRANSCRIPT_MODE ?? "").trim().toLowerCase();
  if (raw === "") return "consent";
  if (TRANSCRIPT_MODES.includes(raw)) return raw;
  if (!warnedBadMode) {
    warnedBadMode = true;
    console.warn(`[transcription] TRANSCRIPT_MODE="${String(env.TRANSCRIPT_MODE).slice(0, 30)}" is not "notice", "consent" or "terms"; using "consent".`);
  }
  return "consent";
}

module.exports = {
  DEFAULT_REGION,
  DEFAULT_MAX_PER_APPOINTMENT,
  isTranscriptionEnabled,
  parseRegion,
  getSpeechConfig,
  getMaxTokensPerAppointment,
  getConfidenceThresholds,
  getLateUploadMinutes,
  getSegmentationSilenceMs,
  getLanguageIdMode,
  getVoiceStreamMode,
  getVoices,
  VOICE_OPTIONS,
  isHealthLogEnabled,
  FEATURE_FLAGS,
  featureOn,
  getFeatureFlags,
  getTokenCacheSeconds,
  getTokenBudgetPerHour,
  DEFAULT_SEGMENTATION_SILENCE_MS,
  TRANSCRIPT_MODES,
  getTranscriptMode,
};
