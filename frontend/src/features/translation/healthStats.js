// The live translation "health line": numbers and codes that show why translation stopped in a call, NEVER any words.
//
//   • createHealthMonitor() counts what happens on this side of the call (captions sent / received, socket drops and re-joins, refusals by
//     code, recognizer sessions and cancellations, token applications, Azure connections). It only counts: nothing in the call reads it.
//   • snapshot() turns those counts plus the other parts' stats() into ONE flat object whose every field is listed in HEALTH_FIELDS:
//     an integer, a true/false, or one of a fixed list of codes. The same object is logged in the browser ("[tr-diag] health") and, when
//     the server has TRANSCRIPT_HEALTH_LOG on, posted to POST /api/appointments/:id/translation-health, which checks it against the same
//     list (backend/utils/speech/healthSchema.js) and refuses anything else.
//   • Times are "how long ago" in ms; -1 means never / not known.

import { REAL_VOICE_KEYS, REAL_VOICE_LAST } from "./realVoiceGuard.js";

export const HEALTH_VERSION = 1;
export const MAX_INT = 1e9; // about 11 days in ms: nothing in a call is longer
const int = { type: "int" };
const bool = { type: "bool" };
const oneOf = (...values) => ({ type: "enum", values });

export const TOKEN_CODES = ["none", "appointment_cap", "not_participant", "appointment_ended", "not_confirmed", "consent_required", "invalid_appointment",
  "appointment_not_found", "server_error", "not_configured", "azure_rejected", "azure_unreachable", "other"];
export const CANCEL_NAMES = ["none", "AuthenticationFailure", "BadRequestParameters", "TooManyRequests", "Forbidden", "ConnectionFailure", "ServiceTimeout",
  "ServiceError", "ServiceRedirectTemporary", "ServiceRedirectPermanent", "EmbeddedModelError", "NoError", "other"];
const CANCEL_KEYS = { AuthenticationFailure: "canAuth", ConnectionFailure: "canConn", ServiceTimeout: "canTimeout", TooManyRequests: "canTooMany",
  Forbidden: "canForbidden", BadRequestParameters: "canBad", ServiceError: "canSvc" };
const REJECT_KEYS = { not_in_room: "rejRoom", rate_limited: "rejRate", invalid_payload: "rejBad", not_allowed: "rejRole" };
// The socket events of this feature: a refusal of any other event belongs to the call itself, not to the translation.
export const TRANSLATION_EVENTS = new Set(["caption", "tr-status", "lang-changed", "lang-request", "tr-consent", "caption-ack"]);
const SOCKET_REASONS = { "io server disconnect": "server_disconnect", "io client disconnect": "client_disconnect", "ping timeout": "ping_timeout",
  "transport close": "transport_close", "transport error": "transport_error", "parse error": "parse_error" };

// Every field of the health line, in the order it is logged. The server keeps the same list (a test compares them).
export const HEALTH_FIELDS = {
  v: int, build: { type: "build" }, role: oneOf("doctor", "patient"), why: oneOf("tick", "leave", "stop"), callSec: int,
  vis: oneOf("visible", "hidden", "prerender", "unknown"),
  // captions: finals / partials sent and received, sent while the socket was down or before the room re-join was confirmed, ages
  capSF: int, capSP: int, capRF: int, capRP: int, capOff: int, capPreJoin: int, capSAgo: int, capRAgo: int,
  // reliable captions: re-sent, acknowledged, given up, duplicates dropped here, missed lines backfilled here
  capResent: int, capAcked: int, capGaveUp: int, capDup: int, capBack: int,
  // saved transcript lines (HTTP): accepted, failed attempts, waiting, dropped (refused or overflow)
  upOk: int, upFail: int, upWait: int, upDrop: int,
  // translated voice: queued, finished, failed, dropped, waiting now, age of the oldest waiting and of the current item, items over 10 s
  vQ: int, vDone: int, vFail: int, vDrop: int, vWait: int, vOldMs: int, vCurMs: int, vSlow: int, vTimeout: int, vC2VMed: int, vC2VMax: int,
  audio: oneOf("running", "suspended", "closed", "interrupted", "none"),
  // Azure token: since received, left, refreshes, failures, last HTTP status and code, stopped for good (and why), applied to recognizer / voice
  tokAge: int, tokLeft: int, tokRef: int, tokFail: int, tokSt: int, tokCode: oneOf(...TOKEN_CODES), tokPerm: bool,
  tokWhy: oneOf(...TOKEN_CODES, "server_errors", "status_400", "status_403", "status_404", "status_429"), tokApR: int, tokApS: int,
  // socket: connected, transport, drops, last drop reason, reconnects, last reconnect -> room re-join confirmed (ms), room state
  sock: bool, sockTr: oneOf("websocket", "polling", "webtransport", "none"), sockDisc: int,
  sockWhy: oneOf("none", ...Object.values(SOCKET_REASONS), "other"), sockRe: int, rejoinMs: int, room: oneOf("joined", "waiting", "unknown"),
  // translation events the server refused, by code
  rejRoom: int, rejRate: int, rejBad: int, rejRole: int, rejOther: int,
  // recognizer: status, sessions started / ended, cancellations (total and by Azure error code), last code, last result
  rec: oneOf("idle", "starting", "running", "reconnecting", "stopped", "unavailable", "none"), recStart: int, recEnd: int, recCan: int,
  // watchdog: my recognizer restarted (silent while I speak), resync asked (the other person speaks, no captions)
  wdRestart: int, wdResync: int,
  canAuth: int, canConn: int, canTimeout: int, canTooMany: int, canForbidden: int, canBad: int, canSvc: int, canOther: int,
  recLastCan: oneOf(...CANCEL_NAMES), recResAgo: int,
  // Azure connections (recognizer / voice): opened, closed, token age when the last one opened
  azROpen: int, azRClose: int, azRTokAge: int, azSOpen: int, azSClose: int, azSTokAge: int, azSReopen: int,
  // my microphone and the other person
  micAgo: int, micStall: oneOf("none", "mic_stalled", "backgrounded", "interrupted", "muted", "other"),
  peerAgo: int, peerSt: oneOf("ok", "no_match", "stalled", "backgrounded", "interrupted", "down", "other"), peerSilent: bool,
  // the other person's REAL voice given back while translation was expected: how often (total and by reason), total seconds, short trouble
  // that was held back (TRANSCRIPT_STEADY_REAL_VOICE), the last reason
  rvUnmute: int, rvSec: int, rvGrace: int, rvLast: oneOf(...REAL_VOICE_LAST),
  ...Object.fromEntries(REAL_VOICE_KEYS.map((k) => [k, int])),
  // TRANSCRIPT_DESKTOP_BACKGROUND: times this page was hidden; pauses because the audio really stopped while hidden
  tabHid: int, bgPause: int,
  // TRANSCRIPT_TARGET_CHECK: my finals that lacked a requested translation, session swaps, sentences translated again (sent / not)
  trMiss: int, trSwap: int, trRetrOk: int, trRetrFail: int,
  // finished sentences of the other person meant to be spoken here, and the ones NOT spoken by reason (other = queued but failed, dropped
  // or timed out)
  nsFinal: int, nsUnclear: int, nsDose: int, nsHinglish: int, nsNoTr: int, nsEcho: int, nsVoiceOff: int, nsOther: int,
  // time per stage, median and worst of the last 200 (ms): my speech end -> my final; my final -> the other side has it (half the ack
  // round trip); waiting behind earlier sentences here; my voice turn -> first sound (synthesis, decoding)
  stEndMed: int, stEndMax: int, stRelMed: int, stRelMax: int, stWaitMed: int, stWaitMax: int, stSynMed: int, stSynMax: int,
  // median confidence (%) of MY sentences per detected language, and how many
  cfEn: int, cfHi: int, cfEs: int, cfOther: int, cnEn: int, cnHi: int, cnEs: int, cnOther: int,
  // TRANSCRIPT_PEER_GONE_STOP: times my recognizer was stopped because the other person was gone 2 min, and the seconds it was stopped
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

export const clampInt = (value) => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return -1;
  return Math.min(n, MAX_INT);
};
const pick = (value, list, fallback = "other") => (list.includes(value) ? value : fallback);
const ago = (at, t) => (at === null || at === undefined || !Number.isFinite(at) ? -1 : Math.max(0, t - at));
export const socketReasonCode = (reason) => SOCKET_REASONS[String(reason || "")] || (reason ? "other" : "none");

export function createHealthMonitor({ now = () => Date.now() } = {}) {
  const c = {
    capSF: 0, capSP: 0, capRF: 0, capRP: 0, capOff: 0, capPreJoin: 0, lastSentAt: null, lastRecvAt: null,
    tokApR: 0, tokApS: 0, sockDisc: 0, sockWhy: "none", sockRe: 0, rejoinMs: -1,
    rej: { rejRoom: 0, rejRate: 0, rejBad: 0, rejRole: 0, rejOther: 0 },
    recStart: 0, recEnd: 0, recCan: 0, can: { canAuth: 0, canConn: 0, canTimeout: 0, canTooMany: 0, canForbidden: 0, canBad: 0, canSvc: 0, canOther: 0 },
    capDup: 0, capBack: 0, wdRestart: 0, wdResync: 0,
    extra: {}, // counters bumped by name (bump()), and numbers handed over in snapshot(parts.extra), for the newer int fields
    recLastCan: "none", az: { azROpen: 0, azRClose: 0, azRTokAge: -1, azSOpen: 0, azSClose: 0, azSTokAge: -1, azSReopen: 0 }, vSlow: 0, c2v: [],
  };
  let room = "unknown"; // joined | waiting (the socket dropped, the re-join is not confirmed yet) | unknown (not seen yet)
  let socketUp = null; // last known socket state (null = not seen)
  let downAt = null; // when the socket dropped
  let reconnectAt = null; // when it came back (waiting for the room re-join)

  return {
    // A caption handed to the socket. Counted apart when the socket is down or the room re-join is not confirmed: the server drops those.
    captionSent({ final, connected }) {
      if (final) c.capSF += 1; else c.capSP += 1;
      c.lastSentAt = now();
      if (connected === false) c.capOff += 1;
      else if (room === "waiting") c.capPreJoin += 1;
    },
    captionReceived({ final }) { if (final) c.capRF += 1; else c.capRP += 1; c.lastRecvAt = now(); },
    // -> { offlineMs } when this is a reconnect (the socket had dropped), else null
    socketConnected() {
      const wasDown = socketUp === false;
      socketUp = true;
      if (!wasDown) return null;
      c.sockRe += 1;
      reconnectAt = now();
      return { offlineMs: downAt === null ? -1 : reconnectAt - downAt };
    },
    // -> the reason as a fixed code
    socketDisconnected(reason) {
      socketUp = false;
      c.sockDisc += 1;
      c.sockWhy = socketReasonCode(reason);
      downAt = now();
      reconnectAt = null;
      room = "waiting";
      return c.sockWhy;
    },
    // The call page's room join was confirmed by the server. -> { rejoinMs } after a reconnect, else null
    roomJoined() {
      const wasWaiting = room === "waiting";
      room = "joined";
      if (!wasWaiting || reconnectAt === null) return null;
      c.rejoinMs = Math.max(0, now() - reconnectAt);
      reconnectAt = null;
      return { rejoinMs: c.rejoinMs };
    },
    // A "signaling-error" from the server. Only this feature's events are counted. -> true when counted
    rejected(event, code) {
      if (!TRANSLATION_EVENTS.has(String(event))) return false;
      c.rej[REJECT_KEYS[code] || "rejOther"] += 1;
      return true;
    },
    tokenApplied({ recognizer, synth }) { if (recognizer) c.tokApR += 1; if (synth) c.tokApS += 1; },
    recognizerStarted() { c.recStart += 1; },
    recognizerEnded() { c.recEnd += 1; },
    // -> the Azure error name as a fixed code
    recognizerCanceled({ errorName } = {}) {
      c.recCan += 1;
      const name = pick(errorName || "none", CANCEL_NAMES);
      c.can[CANCEL_KEYS[name] || "canOther"] += 1;
      c.recLastCan = name;
      return name;
    },
    azureConnection(kind, open, tokenAgeMs) {
      const p = kind === "synth" ? "azS" : "azR";
      if (open) { c.az[`${p}Open`] += 1; c.az[`${p}TokAge`] = clampInt(tokenAgeMs); } else c.az[`${p}Close`] += 1;
    },
    voiceSlow() { c.vSlow += 1; },
    // The finished sentence reached this device -> the translated voice began (ms). Median and worst of the last 200 go in the health line.
    voiceLatency(ms) { const n = Math.round(Number(ms)); if (Number.isFinite(n) && n >= 0) { c.c2v.push(Math.min(n, MAX_INT)); if (c.c2v.length > 200) c.c2v.shift(); } },
    voiceReopened() { c.az.azSReopen += 1; },
    duplicateDropped() { c.capDup += 1; },
    watchdog(kind) { if (kind === "restart") c.wdRestart += 1; else if (kind === "resync") c.wdResync += 1; },
    bump(key, n = 1) { if (HEALTH_FIELDS[key] && HEALTH_FIELDS[key].type === "int") c.extra[key] = (c.extra[key] || 0) + n; },
    backfilled(n) { c.capBack += Math.max(0, Math.round(Number(n) || 0)); },
    roomState: () => room,

    // One flat object, every field from HEALTH_FIELDS. `parts` holds the other parts' stats and the call's state at this moment.
    snapshot(parts = {}) {
      const t = now();
      const tok = parts.token || {};
      const v = parts.voice || {};
      const up = parts.uploader || {};
      const out = {
        v: HEALTH_VERSION, build: /^[0-9a-f]{4,40}$/.test(String(parts.build || "")) ? String(parts.build) : "unknown",
        role: parts.role === "doctor" ? "doctor" : "patient", why: pick(parts.why, ["tick", "leave", "stop"], "tick"),
        callSec: clampInt(parts.callSec), vis: pick(parts.vis, ["visible", "hidden", "prerender"], "unknown"),
        capSF: c.capSF, capSP: c.capSP, capRF: c.capRF, capRP: c.capRP, capOff: c.capOff, capPreJoin: c.capPreJoin,
        capSAgo: ago(c.lastSentAt, t), capRAgo: ago(c.lastRecvAt, t),
        capResent: clampInt((parts.outbox || {}).resent ?? 0), capAcked: clampInt((parts.outbox || {}).acked ?? 0), capGaveUp: clampInt((parts.outbox || {}).gaveUp ?? 0),
        capDup: c.capDup, capBack: c.capBack,
        upOk: clampInt(up.accepted ?? 0), upFail: clampInt(up.failedAttempts ?? 0), upWait: clampInt(up.queued ?? 0),
        upDrop: clampInt((up.rejected ?? 0) + (up.overflowDropped ?? 0)),
        vQ: clampInt(v.queued ?? 0), vDone: clampInt(v.played ?? 0), vFail: clampInt(v.failed ?? 0), vDrop: clampInt(v.dropped ?? 0),
        vWait: clampInt(v.waiting ?? 0), vOldMs: clampInt(v.oldestWaitingMs ?? -1), vCurMs: clampInt(v.currentMs ?? -1), vSlow: c.vSlow, vTimeout: clampInt(v.timedOut ?? 0),
        vC2VMed: c.c2v.length ? [...c.c2v].sort((a, b) => a - b)[Math.floor((c.c2v.length - 1) / 2)] : -1, vC2VMax: c.c2v.length ? Math.max(...c.c2v) : -1,
        audio: pick(parts.audio, ["running", "suspended", "closed", "interrupted"], "none"),
        tokAge: clampInt(tok.ageMs ?? -1), tokLeft: clampInt(tok.expiresInMs ?? -1), tokRef: clampInt(tok.refreshes ?? 0), tokFail: clampInt(tok.failures ?? 0),
        tokSt: Math.min(999, Math.max(0, clampInt(tok.lastStatus ?? 0))), tokCode: tok.lastCode ? pick(tok.lastCode, TOKEN_CODES) : "none",
        tokPerm: Boolean(tok.permanentlyFailed),
        tokWhy: tok.permanentReason ? pick(tok.permanentReason, HEALTH_FIELDS.tokWhy.values) : "none",
        tokApR: c.tokApR, tokApS: c.tokApS,
        sock: Boolean(parts.socketConnected), sockTr: pick(parts.transport, ["websocket", "polling", "webtransport"], "none"),
        sockDisc: c.sockDisc, sockWhy: c.sockWhy, sockRe: c.sockRe, rejoinMs: c.rejoinMs, room,
        ...c.rej,
        rec: pick(parts.recStatus, ["idle", "starting", "running", "reconnecting", "stopped", "unavailable"], "none"),
        recStart: c.recStart, recEnd: c.recEnd, recCan: c.recCan, wdRestart: c.wdRestart, wdResync: c.wdResync, ...c.can, recLastCan: c.recLastCan, recResAgo: clampInt(parts.resultAgoMs ?? -1),
        ...c.az,
        micAgo: clampInt(parts.micLoudAgoMs ?? -1), micStall: parts.micStall ? pick(parts.micStall, ["mic_stalled", "backgrounded", "interrupted", "muted"]) : "none",
        peerAgo: clampInt(parts.peerAgoMs ?? -1), peerSt: pick(parts.peerStatus, ["ok", "no_match", "stalled", "backgrounded", "interrupted", "down"]),
        peerSilent: Boolean(parts.peerSilent),
        rvUnmute: clampInt((parts.realVoice || {}).total ?? 0), rvSec: clampInt(((parts.realVoice || {}).ms ?? 0) / 1000), rvGrace: clampInt((parts.realVoice || {}).grace ?? 0),
        rvLast: pick((parts.realVoice || {}).last, REAL_VOICE_LAST, "other"),
        ...Object.fromEntries(REAL_VOICE_KEYS.map((k) => [k, clampInt(((parts.realVoice || {}).counts || {})[k] ?? 0)])),
      };
      // the newer int fields: from snapshot(parts.extra) or bump(), 0 when never counted
      for (const k of Object.keys(HEALTH_FIELDS)) if (!(k in out) && HEALTH_FIELDS[k].type === "int") out[k] = clampInt((parts.extra || {})[k] ?? c.extra[k] ?? 0);
      // ...and the newer enum fields: from snapshot(parts.extra), else the first value ("none")
      for (const k of Object.keys(HEALTH_FIELDS)) if (!(k in out) && HEALTH_FIELDS[k].type === "enum") out[k] = pick((parts.extra || {})[k], HEALTH_FIELDS[k].values, HEALTH_FIELDS[k].values[0]);
      const ordered = {};
      for (const k of Object.keys(HEALTH_FIELDS)) ordered[k] = out[k];
      return ordered;
    },
  };
}

// key=value, in field order: the same text the server prints after "[tr-health] appt=<id>".
export function healthLine(snapshot) {
  return Object.keys(HEALTH_FIELDS).filter((k) => k in snapshot).map((k) => `${k}=${snapshot[k]}`).join(" ");
}
