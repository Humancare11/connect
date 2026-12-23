// Live transcript / translation: is the feature on for this build and this server?
//
// Two switches, BOTH must be on:
//   • the build flag   VITE_TRANSCRIPTION_ENABLED=true   (frontend/.env.*; default unset = off)
//   • the server flag  TRANSCRIPTION_ENABLED=true         (backend env; reported by GET /api/transcription/config)
//
// With the build flag off this module makes NO network request and the call screen is exactly what it was before the feature existed.
// With it on but the server off (or the server unreachable / answering nonsense) the result is "inactive" too: this never throws and
// never lets a problem here break a call.
//
// Pure functions with the HTTP client passed in, so they can be tested without a browser.

export const CONFIG_PATH = "/api/transcription/config";
import { DEFAULT_THRESHOLDS, normalizeThresholds } from "./confidence.js";

const DEFAULT_NOTICE_VERSION = "v1";

// The reliability (Phase B) and accuracy (Phase D) switches. The server sends each as true / false (each on by default there, each can be
// turned off with its env setting); anything missing or not exactly true is OFF here, so an older server keeps the old behaviour.
export const FEATURE_KEYS = ["reliableCaptions", "backfill", "tokenEarlyRefresh", "tokenRetry", "voiceTimeout", "wakeLock", "backgroundPause", "watchdog", "stickyLanguage", "phraseList", "doseSafety", "hinglish", "muteFlush", "ttsKeepWarm", "steadyRealVoice", "desktopBackground", "targetCheck", "peerGoneStop", "expectedLanguage", "secondOpinion", "wrongLanguageCheck", "lineMatch", "quietSpeech", "voiceClarity"];
export const FEATURES_OFF = Object.freeze(Object.fromEntries(FEATURE_KEYS.map((k) => [k, false])));
export function normalizeFeatures(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return Object.freeze(Object.fromEntries(FEATURE_KEYS.map((k) => [k, src[k] === true])));
}

export const INACTIVE = Object.freeze({
  active: false,
  buildEnabled: false,
  serverEnabled: false,
  mode: "notice",
  noticeVersion: DEFAULT_NOTICE_VERSION,
  thresholds: DEFAULT_THRESHOLDS,
  segmentationSilenceMs: null,
  languages: null, // null = every language in the table
  voiceStream: false, // true = the translated voice starts from the first audio chunk (TRANSCRIPT_VOICE_STREAM on the server)
  healthLog: false, // true = the health line is also posted to the server (TRANSCRIPT_HEALTH_LOG on the server)
  features: FEATURES_OFF, // the reliability and accuracy switches (server env, see backend utils/speech/config.js FEATURE_FLAGS)
  languageId: "off", // "pair" = a picked language is heard together with English (TRANSCRIPT_LANGUAGE_ID on the server)
  voices: {}, // the voice per language the server chose (TRANSCRIPT_VOICE_EN / TRANSCRIPT_VOICE_HI); {} = each language's own voice
});

// import.meta.env only exists inside Vite; tests pass their own env.
function defaultEnv() {
  try {
    return (typeof import.meta !== "undefined" && import.meta.env) || {};
  } catch {
    return {};
  }
}

export function isTranscriptionBuildEnabled(env = defaultEnv()) {
  return String((env && env.VITE_TRANSCRIPTION_ENABLED) ?? "").trim().toLowerCase() === "true";
}

// Whatever the server said, reduced to the things we use; garbage becomes the safe default.
export function normalizeServerConfig(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const noticeVersion =
    typeof data.noticeVersion === "string" && /^[A-Za-z0-9._-]{1,20}$/.test(data.noticeVersion) ? data.noticeVersion : DEFAULT_NOTICE_VERSION;
  const silence = data.speed && data.speed.segmentationSilenceMs;
  return {
    serverEnabled: data.enabled === true,
    mode: data.mode === "consent" || data.mode === "terms" ? data.mode : "notice",
    noticeVersion,
    thresholds: normalizeThresholds(data.confidence),
    // how much silence ends a sentence (ms); null = leave the Azure default
    segmentationSilenceMs: Number.isInteger(silence) && silence >= 200 && silence <= 3000 ? silence : null,
    languageId: data.languageId === "pair" ? "pair" : "off",
    voiceStream: data.voiceStream === true,
    // { en: "en-IN-NeerjaNeural", hi: "hi-IN-SwaraNeural" }: only names that look like a voice; the engine also checks them against its list
    voices: data.voices && typeof data.voices === "object" && !Array.isArray(data.voices)
      ? Object.fromEntries(Object.entries(data.voices).filter(([k, v]) => /^[a-z]{2,3}$/.test(k) && typeof v === "string" && /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z]{2,40}Neural$/.test(v)).slice(0, 10))
      : {},
    healthLog: data.healthLog === true, // TRANSCRIPT_HEALTH_LOG on the server: also post the health line (numbers and codes only)
    features: normalizeFeatures(data.features),
    // the language codes switched on (TRANSCRIPT_LANGUAGES); anything else = null (leave all on)
    languages: Array.isArray(data.languages)
      ? data.languages.filter((c) => typeof c === "string" && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$/.test(c)).slice(0, 60)
      : null,
  };
}

// http: an axios-like client ({ get(url, options) -> { data } }). Returns the INACTIVE shape unless both switches are on.
export async function loadTranscriptionConfig({ http, buildEnabled = isTranscriptionBuildEnabled(), signal } = {}) {
  if (!buildEnabled) return INACTIVE; // flag off: not even a request
  if (!http || typeof http.get !== "function") return { ...INACTIVE, buildEnabled: true };
  try {
    const res = await http.get(CONFIG_PATH, signal ? { signal } : undefined);
    const server = normalizeServerConfig(res && res.data);
    if (!server) return { ...INACTIVE, buildEnabled: true };
    return { active: server.serverEnabled, buildEnabled: true, ...server };
  } catch {
    return { ...INACTIVE, buildEnabled: true }; // unreachable server, 401, 429...: feature stays off, the call goes on
  }
}
