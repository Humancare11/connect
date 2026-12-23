// The live translation health line a browser posts to POST /api/appointments/:id/translation-health (TRANSCRIPT_HEALTH_LOG on).
//
// It must be numbers and codes only, never words: every field is listed here and is an integer (-1..MAX_INT), true/false, the build id,
// or one of a fixed list of codes. Anything else (an unknown key, a string outside its list, a number out of range, more than 3 KB) is
// refused whole, so a caption, a name or a token can never reach the log through it. The list is the same as HEALTH_FIELDS in
// frontend/src/features/translation/healthStats.js (a test compares them).
const MAX_BYTES = 4096; // 4 KB: the line grew with the real-voice, language and microphone counters; a real line is about half of it
const MAX_INT = 1e9;
const int = { type: "int" };
const bool = { type: "bool" };
const oneOf = (...values) => ({ type: "enum", values });

const TOKEN_CODES = ["none", "appointment_cap", "not_participant", "appointment_ended", "not_confirmed", "consent_required", "invalid_appointment",
  "appointment_not_found", "server_error", "not_configured", "azure_rejected", "azure_unreachable", "other"];
const CANCEL_NAMES = ["none", "AuthenticationFailure", "BadRequestParameters", "TooManyRequests", "Forbidden", "ConnectionFailure", "ServiceTimeout",
  "ServiceError", "ServiceRedirectTemporary", "ServiceRedirectPermanent", "EmbeddedModelError", "NoError", "other"];

const HEALTH_FIELDS = {
  v: int, build: { type: "build" }, role: oneOf("doctor", "patient"), why: oneOf("tick", "leave", "stop"), callSec: int,
  vis: oneOf("visible", "hidden", "prerender", "unknown"),
  capSF: int, capSP: int, capRF: int, capRP: int, capOff: int, capPreJoin: int, capSAgo: int, capRAgo: int,
  capResent: int, capAcked: int, capGaveUp: int, capDup: int, capBack: int,
  upOk: int, upFail: int, upWait: int, upDrop: int,
  vQ: int, vDone: int, vFail: int, vDrop: int, vWait: int, vOldMs: int, vCurMs: int, vSlow: int, vTimeout: int, vC2VMed: int, vC2VMax: int,
  audio: oneOf("running", "suspended", "closed", "interrupted", "none"),
  tokAge: int, tokLeft: int, tokRef: int, tokFail: int, tokSt: int, tokCode: oneOf(...TOKEN_CODES), tokPerm: bool,
  tokWhy: oneOf(...TOKEN_CODES, "server_errors", "status_400", "status_403", "status_404", "status_429"), tokApR: int, tokApS: int,
  sock: bool, sockTr: oneOf("websocket", "polling", "webtransport", "none"), sockDisc: int,
  sockWhy: oneOf("none", "server_disconnect", "client_disconnect", "ping_timeout", "transport_close", "transport_error", "parse_error", "other"),
  sockRe: int, rejoinMs: int, room: oneOf("joined", "waiting", "unknown"),
  rejRoom: int, rejRate: int, rejBad: int, rejRole: int, rejOther: int,
  rec: oneOf("idle", "starting", "running", "reconnecting", "stopped", "unavailable", "none"), recStart: int, recEnd: int, recCan: int,
  wdRestart: int, wdResync: int,
  canAuth: int, canConn: int, canTimeout: int, canTooMany: int, canForbidden: int, canBad: int, canSvc: int, canOther: int,
  recLastCan: oneOf(...CANCEL_NAMES), recResAgo: int,
  azROpen: int, azRClose: int, azRTokAge: int, azSOpen: int, azSClose: int, azSTokAge: int, azSReopen: int,
  micAgo: int, micStall: oneOf("none", "mic_stalled", "backgrounded", "interrupted", "muted", "other"),
  peerAgo: int, peerSt: oneOf("ok", "no_match", "stalled", "backgrounded", "interrupted", "down", "other"), peerSilent: bool,
  // the other person's real voice given back while translation was expected (TRANSCRIPT_STEADY_REAL_VOICE counts it with the switch on or off)
  rvUnmute: int, rvSec: int, rvGrace: int,
  rvLast: oneOf("none", "echo_breaker", "no_voice_for_my_language", "engine_unavailable", "paused_retrying", "token_failed", "paused_background", "reconnecting",
    "audio_blocked", "voice_failed", "peer_down", "peer_stalled", "peer_backgrounded", "peer_interrupted", "peer_silent", "other"),
  rvEcho: int, rvNoVoice: int, rvEngine: int, rvToken: int, rvBg: int, rvRec: int, rvAudio: int, rvVoice: int, rvPDown: int, rvPStall: int,
  rvPBg: int, rvPInt: int, rvPSilent: int, rvOther: int,
  tabHid: int, bgPause: int,
  trMiss: int, trSwap: int, trRetrOk: int, trRetrFail: int,
  nsFinal: int, nsUnclear: int, nsDose: int, nsHinglish: int, nsNoTr: int, nsEcho: int, nsVoiceOff: int, nsOther: int,
  stEndMed: int, stEndMax: int, stRelMed: int, stRelMax: int, stWaitMed: int, stWaitMax: int, stSynMed: int, stSynMax: int,
  cfEn: int, cfHi: int, cfEs: int, cfOther: int, cnEn: int, cnHi: int, cnEs: int, cnOther: int,
  goneStop: int, goneSec: int,
  // TRANSCRIPT_EXPECTED_LANGUAGE: the language my recognizer listens for alone now ("none" = detection)
  expLang: oneOf("none", "en", "hi", "es", "other"),
  // TRANSCRIPT_SECOND_OPINION: second opinions asked, won (the other language was clearly better), too late (over 3 s); main language switches
  soTry: int, soWon: int, soLate: int, langSw: int,
  // TRANSCRIPT_WRONG_LANGUAGE_CHECK: second opinions that disagreed (shown with check); my sentences marked check for the language; the
  // other person's sentences not spoken here for that
  soDis: int, chkLang: int, nsWrongLang: int,
  // second readings in English that were Hindi in Latin letters (never used, counted as Hindi); Hindi tried again after one (no result)
  soHing: int, soRetryHi: int,
  // TRANSCRIPT_LINE_MATCH: lines saved with the translation they got again; lines already gone when it came (saved as first heard)
  lmSaved: int, lmLate: int,
  // TRANSCRIPT_QUIET_SPEECH (numbers only): my speech level and the room's noise floor (dB below full scale, median), the gain on the
  // recognizer's copy (dB, median while speaking), the share of speech at the full gain (%), times the speak-closer hint was shown
  micSpDb: int, micNzDb: int, agcDb: int, agcMaxPct: int, micHint: int,
};
const REQUIRED = ["v", "build", "role", "why", "callSec"];

function validField(spec, value) {
  if (spec.type === "int") return Number.isInteger(value) && value >= -1 && value <= MAX_INT;
  if (spec.type === "bool") return typeof value === "boolean";
  if (spec.type === "build") return typeof value === "string" && /^([0-9a-f]{4,40}|unknown)$/.test(value);
  return typeof value === "string" && spec.values.includes(value);
}

// -> { ok: true, health } (the fields in their listed order) | { ok: false, reason } with reason a fixed code (never the bad value).
function parseHealth(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, reason: "not_an_object" };
  let size;
  try { size = Buffer.byteLength(JSON.stringify(body), "utf8"); } catch { return { ok: false, reason: "not_an_object" }; }
  if (size > MAX_BYTES) return { ok: false, reason: "too_big" };
  for (const key of Object.keys(body)) if (!Object.prototype.hasOwnProperty.call(HEALTH_FIELDS, key)) return { ok: false, reason: "unknown_field" };
  for (const key of REQUIRED) if (!(key in body)) return { ok: false, reason: "missing_field" };
  const health = {};
  for (const [key, spec] of Object.entries(HEALTH_FIELDS)) {
    if (!(key in body)) continue;
    if (!validField(spec, body[key])) return { ok: false, reason: "bad_value" };
    health[key] = body[key];
  }
  if (health.v !== 1) return { ok: false, reason: "bad_version" };
  return { ok: true, health };
}

// One log line: "[tr-health] appt=<id> srv=<server build> build=… role=… callSec=… key=value …" (the browser's build and callSec first).
function formatHealthLine({ appointmentId, health, serverBuild = "unknown" }) {
  const id = /^[0-9a-f]{24}$/i.test(String(appointmentId)) ? String(appointmentId) : "invalid";
  const pairs = Object.keys(HEALTH_FIELDS).filter((k) => k in health && k !== "v").map((k) => `${k}=${health[k]}`);
  return `[tr-health] appt=${id} srv=${serverBuild} ${pairs.join(" ")}`;
}

module.exports = { HEALTH_FIELDS, MAX_BYTES, MAX_INT, parseHealth, formatHealthLine };
