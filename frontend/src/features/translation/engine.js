// The live transcript / translation engine for ONE call. Plain JavaScript (the React hook is a thin wrapper), so it can be tested end to end.
//
// What it does for this person, for the whole call:
//   • shows the "this call is being transcribed" notice record to the server (retrying until it is recorded);
//   • listens to THEIR OWN microphone with Azure, translating into English (the record) and into the language the other person reads;
//   • sends each sentence to the other person as a caption, and saves it (with its English record) to the server, always;
//   • receives the other person's captions: subtitles and the translated voice, only if this person picked a language;
//   • records every stretch where nothing was transcribed (mute, stalled mic, Azure down) as a gap.
//
// Safe by construction: nothing here ever throws into the call, nothing is logged, nothing is kept in browser storage, and when the
// feature is off the engine is simply never created.
import { buildCandidateLocales, englishChoice, pairCandidates, profileCountryCode, termsCandidates, termsSecond } from "./candidates.js";
import { createCaptionReceiver, createCaptionSender, createLangAnnouncer, createStatusAnnouncer } from "./captionProtocol.js";
import { confidenceTier, normalizeThresholds, safetyNetTriggered } from "./confidence.js";
import { defaultLog } from "./diagnostics.js";
import { createDucker } from "./ducker.js";
import { createEchoBreaker, createEchoFilter } from "./echoFilter.js";
import { NONE, canTranscribeLanguage, getLanguage, isTranscribableLocale, languageBase, localeForLanguage, voiceForLanguage } from "./languages.js";
import { createMicPipeline } from "./micPipeline.js";
import { createPcmStreamPlayer } from "./pcmStream.js";
import { createNoticeSender } from "./noticeSender.js";
import { createRecognizerController } from "./recognizerController.js";
import { HEARTBEAT_MS, NO_GRACE_REASONS, PEER_SILENCE_MS, QUIET_GAP_MS, REAL_VOICE_GRACE_MS, REAL_VOICE_REASON_KEYS, SPEECH_LEVEL, STALL_MS, TICK_MS, UNCLEAR_HOLD_MS, VOICE_FAIL_HOLD_MS, VOICE_FAIL_REAL_MS, WAITING_HOLD_MS, createElementMuter, createLevelMeter, evaluateGuard } from "./realVoiceGuard.js";
import { createTokenManager } from "./tokenManager.js";
import { createTranscriptUploader } from "./transcriptUploader.js";
import { createVoiceQueue } from "./voiceQueue.js";
import { createHealthMonitor } from "./healthStats.js";
import { createCaptionOutbox, createSeenIds } from "./captionOutbox.js";
import { medicalPhraseList } from "./medicalPhrases.js";
import { checkDoseTranslation } from "./medicalTerms.js";
import { isMobileDevice } from "./deviceKind.js";
import { createPulsedTimers } from "./pulsedTimers.js";
import { createRecognizerGain } from "./recognizerGain.js";
import { buildSsml, chooseVoice, fadeEdges } from "./voiceText.js";
import { decideSecondOpinion as soDecision, retryInHindi, HINDI_RETRY_LOCALE, hinglishMark } from "./secondOpinion.js";
import { hinglishScore, isHinglish } from "./hinglish.js";

const MAX_TRANSCRIPT_ROWS = 500;
const SUBTITLE_HOLD_MS = 6000;
const SUBTITLE_JOIN_MS = 1500; // a caption starting within this long after the last finished one of the same speaker is shown as part of it
const MIC_SPEECH_PEAK = 0.1; // my microphone is "clearly speaking" above this
const NO_MATCH_TRIGGER = 3; // this many loud no-match results...
const NO_MATCH_WINDOW_MS = 30000; // ...within this time switch to automatic language detection
const SILENT_RESULT_MS = 6000; // my microphone is loud but the recognizer has said nothing at all (not even "no match") for this long
const LOCK_SINGLE_CONF = 0.8; // one LONG sentence this sure locks the speaker's language
const LOCK_MIN_WORDS = 4; // a sentence counts towards locking only with at least this many words...
const LOCK_MIN_MS = 1500; // ...or at least this much speech (a greeting alone never counts, however it is spoken)
const LOCK_LONG_WORDS = 8; // "long" sentence: 8 words or 3 s of speech
const LOCK_LONG_MS = 3000;
const UNLOCK_BAD_RUN = 2; // while locked: this many no-match / unclear / empty results in a row unlock at once
const LOCKED_SILENT_RESULT_MS = 5000; // while locked: a loud microphone with no result at all for this long unlocks at once
// Short greetings and fillers never decide the language ("Hello" is heard as Hindi, "haan" as English...). Compared lower-cased, without punctuation.
const GREETINGS = new Set(["hello", "hallo", "hi", "hey", "hii", "ok", "okay", "k", "yes", "yeah", "yep", "no", "nope", "thanks", "thank", "you", "bye", "good", "morning", "evening", "afternoon", "please", "sorry", "namaste", "namaskar", "haan", "han", "ha", "haa", "ji", "nahi", "nahin", "theek", "thik", "accha", "achha", "hmm", "hm", "um", "uh", "ah", "oh", "हैलो", "हेलो", "हैलो।", "हाय", "हां", "हाँ", "हा", "जी", "नहीं", "नही", "ठीक", "अच्छा", "नमस्ते", "नमस्कार", "ओके", "धन्यवाद", "शुक्रिया"]);
const wordsOf = (text) => String(text || "").toLowerCase().replace(/[.,!?;:।"'()-]/g, " ").split(/\s+/).filter(Boolean);
function lockWeight(text, durationMs) {
  const words = wordsOf(text);
  const chars = String(text || "").replace(/\s+/g, "").length;
  const unspaced = words.length === 1 && chars >= 8; // scripts written without spaces
  const count = unspaced ? Math.floor(chars / 2) : words.length;
  if (!unspaced && words.length > 0 && words.every((w) => GREETINGS.has(w))) return { qualifies: false, long: false };
  const ms = typeof durationMs === "number" ? durationMs : 0;
  return { qualifies: count >= LOCK_MIN_WORDS || ms >= LOCK_MIN_MS, long: count >= LOCK_LONG_WORDS || ms >= LOCK_LONG_MS };
}
const HINGLISH_LOCALE = "hi-IN"; // TRANSCRIPT_HINGLISH: Hindi heard as English (Latin letters) counts as Hindi
const HINGLISH_RELOCK = 2; // while locked on English: this many Hinglish sentences in a row (4+ words) relock to Hindi
const SUSPECT_TRIGGER = 2; // this many of my last 3 sentences heard as the LISTENER's language with low confidence: ask again without that language
const GARBAGE_TRIGGER = 2; // ...and give that language back after this many unclear sentences in a row of the second opinion
const NO_MATCH_STRETCH_END_MS = 5000; // a run of no-match results ends after this much without another
const SPEAK_NOTE_MS = 5000;
// A fragment this short that the recognizer is also unsure about is a click, a breath or a cough, not a sentence: it is saved (with its
// duration, as proof) and counted, but never sent to the other person, shown, spoken or used by the language checks.
const NOISE_MAX_MS = 400;
const ECHO_HINT_AFTER = 3;
const STREAM_LEAD_MS = 120; // the streamed voice starts when about this much sound is ready
// TRANSCRIPT_TTS_KEEPWARM: the voice service closes an idle connection, and the next sentence then pays for a new one (first sound 2-3 s late).
// The connection is re-opened as soon as it closes (a short wait that grows if it keeps closing at once) and checked every KEEPWARM_CHECK_MS.
// Only the connection is opened: no text is synthesized, so nothing billable is sent.
const KEEPWARM_DELAYS_MS = [250, 1000, 4000, 15000];
const KEEPWARM_MAX_QUICK_CLOSES = 6; // closes within KEEPWARM_QUICK_MS of opening, in a row: stop re-opening until the next sentence warms it
const KEEPWARM_QUICK_MS = 10000;
const KEEPWARM_CHECK_MS = 15000;
const WARM_VOICE_EVERY_MS = 4000; // the connection to the voice service is touched at most this often (while the other person speaks)
const MAX_TIMING_IDS = 50;
// The health line (healthStats.js): logged every minute, on leaving and at the end; posted to the server only with TRANSCRIPT_HEALTH_LOG on.
const HEALTH_EVERY_MS = 60 * 1000;
const HEALTH_SEND_GAP_MS = 20 * 1000; // at most one post per 20 s (the server allows 3 a minute)
const VOICE_SLOW_MS = 10 * 1000;
const VOICE_ITEM_TIMEOUT_MS = 10 * 1000; // TRANSCRIPT_VOICE_TIMEOUT: a sentence with no sound by then is skipped
const VOICE_STREAM_ALLOW_MS = 30 * 1000; // ...once a streamed sentence sounds, it may run this long (its length is not known yet)
const AUDIO_RESUME_WAIT_MS = 1500; // a resume() of the audio output that does not answer is not waited for longer
const AUDIO_RESUME_EVERY_MS = 5000; // a suspended audio output (visible page) is asked to resume at most this often
// TRANSCRIPT_WATCHDOG
const WATCHDOG_WINDOW_MS = 30 * 1000; // recognizer silent this long while I speak -> restart; the other person speaks this long with no caption -> resync
const WATCHDOG_MIN_LOUD_MS = 10 * 1000; // ...and someone was really speaking for at least this much of that window
const WATCHDOG_EVERY_MS = 60 * 1000; // each watchdog acts at most once a minute
const BACKFILL_LOOKBACK_MS = 30 * 1000; // missed lines are fetched from 30 s before the socket dropped (device clocks differ; duplicates are dropped by id)
const BACKFILL_AGAIN_MS = 10 * 1000; // ...and once more a little later, for lines the other side had not saved yet // a voice sentence still going after this long is logged at once
// The build (short commit) this page came from, set by vite.config.js; "unknown" in tests.
/* global __TR_BUILD__ */
const BUILD = typeof __TR_BUILD__ === "string" ? __TR_BUILD__ : "unknown";
// TRANSCRIPT_TARGET_CHECK
const TARGET_SWAP_WINDOW_MS = 60 * 1000; // at most TARGET_SWAP_MAX session swaps for a missing target per minute (no restart loop)
const TARGET_SWAP_MAX = 2;
const RETRANSLATE_MAX_MS = 8000; // a sentence translated again later than this is not sent (it would be spoken too late)
// TRANSCRIPT_PEER_GONE_STOP
const PEER_GONE_STOP_MS = 2 * 60 * 1000; // the other person has been gone this long: my recognizer (and the voice connection) is stopped
// TRANSCRIPT_EXPECTED_LANGUAGE (terms mode): the language a person picked to HEAR is the language their own recognizer listens for (one fixed
// locale, no detection). Seen in a real call on 88dc57d8: an English doctor detected as Hindi 7 of 15 times (median confidence 0.39), a Hindi
// patient detected as English 9 and Spanish 1 of 15 times.
const LANG_SYNC_MIN_MS = 400;
// TRANSCRIPT_SECOND_OPINION
const SO_RETRY_MIN_MS = 500; // Hindi is tried again only with at least this much of the 3 s left
const SO_WAIT_MS = 3000; // a sentence waits at most this long for its second opinion (then the first result is kept)
const SO_SWITCH_RUN = 2; // this many confident second opinions in a row in the other language switch the main language
const SO_MAX_PER_MIN = 12; // at most this many second opinions a minute (each is one short Azure request) // two "peer-joined" in a row (the engine's own and the call page's) are one sync: the server allows few language messages

export function createTranscriptionEngine({
  role, // "doctor" | "patient"
  appointmentId,
  config = {}, // { mode, noticeVersion, thresholds } from GET /api/transcription/config
  http, // axios-like { get, post }
  socket, // Socket.IO client { emit, on, off }
  loadSdk,
  createAudioContext, // () => AudioContext (unlocked by a tap)
  getLocalStream, // () => the call's local MediaStream
  getRemoteElements = () => [], // the <audio>/<video> elements playing the other person
  browserLanguages = [],
  profileCountry = "",
  timeZone = "",
  allowGainDucking = false,
  now = () => Date.now(),
  nowPerf = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  random = Math.random,
  doc = typeof document !== "undefined" ? document : null,
  nav = typeof navigator !== "undefined" ? navigator : null, // for the screen wake lock (TRANSCRIPT_WAKE_LOCK)
  log = defaultLog, // diagnostics: numbers and codes, NEVER any text
  getPeerLevel = null, // () => 0..1 | null: how loud the other person is (default: measured from the remote audio element's stream)
} = {}) {
  const thresholds = normalizeThresholds(config.thresholds);
  // TRANSCRIPT_MODE=terms: consent is in the Terms & Agreement, outside the app. The transcript is always on, nothing is asked, nobody picks
  // a speaking language, and the call screen shows only a small "Transcribing" badge.
  const terms = config.mode === "terms";
  // Phase B / D switches from the server (each can be turned off there); missing = off, the old behaviour.
  const features = config.features && typeof config.features === "object" ? config.features : {};
  const reliable = features.reliableCaptions === true;
  // TRANSCRIPT_DESKTOP_BACKGROUND: on a desktop browser a hidden TAB keeps its microphone, recognizer and sound, so it is not paused (and
  // the other person is not told "backgrounded") unless the audio really stops. Phones and tablets keep today's behaviour. Every timer is
  // also driven by the arriving audio, so a hidden tab's slowed-down timers (heartbeat, acks, keep-warm, checks) keep their time.
  const desktopTab = features.desktopBackground === true && !isMobileDevice(nav);
  const pulsed = features.desktopBackground === true ? createPulsedTimers({ setTimer, clearTimer, now: nowPerf }) : null;
  if (pulsed) { setTimer = pulsed.setTimer; clearTimer = pulsed.clearTimer; }
  // TRANSCRIPT_PEER_GONE_STOP: nobody to talk to: Azure is not kept busy (and paid) for minutes after the other person left
  let goneSince = null; // the call is not connected (the other person left, or has not come yet) since
  let goneStoppedPerf = null; // my recognizer was stopped for that at
  let goneMs = 0;
  // TRANSCRIPT_EXPECTED_LANGUAGE: the languages picked in this call (mine and the other person's, to HEAR), and the main language when it
  // was switched away from the expected one (2 confident second opinions in a row in the other language, TRANSCRIPT_SECOND_OPINION).
  const expectedOn = terms && features.expectedLanguage === true;
  const pickedBases = new Set();
  let mainOverride = ""; // a locale, or "" = the expected language itself
  let pausedByStall = false; // desktop: the hidden tab was paused because its audio really stopped
  const diag = (what, data) => { try { log(`[tr-diag] ${what}`, data); } catch { /* never into the call */ } };
  // Counts for the health line. It only counts and logs: nothing in the call reads it.
  const health = createHealthMonitor({ now });
  let healthTimer = null;
  let healthStartedAt = null;
  let healthSentAt = -Infinity;
  let voiceSlowLogged = false;
  const myLoudTicks = []; // perf times of guard ticks where MY microphone was loud (watchdog)
  const peerLoudTicks = []; // times of guard ticks where the OTHER person's audio was loud (watchdog)
  let lastRecWatchdogAt = -Infinity;
  let lastRecognizerEventPerf = -Infinity;
  let recognizerRunningSince = -Infinity; // the watchdog counts silence from the later of this and the last recognizer event // the recognizer itself said something (partial, final or its own no-match); never the silence rule
  let lastPeerWatchdogAt = -Infinity;
  // How old a caption was when it arrived, by the server's clock against this device's. A device clock that is clearly off (a negative age,
  // or over a minute) gives nothing: null, and the line says clockOff instead of a number nobody can use.
  const relayAge = (at) => { if (typeof at !== "number") return null; const age = now() - at; return age < 0 || age > 60000 ? null : age; };
  let lastReannounceAt = -Infinity;
  const seenPartial = new Set(); // sentence ids whose first partial was already logged
  const listeners = new Set();
  // The language to highlight in Which-language-will-you-speak: from the browser (Hindi or English), else nothing.
  const firstBrowserBase = languageBase((Array.isArray(browserLanguages) && browserLanguages[0]) || "");
  const speakSuggestion = ["hi", "en"].includes(firstBrowserBase) ? firstBrowserBase : "";
  let state = {
    phase: "idle", // idle | running | stopped | unavailable
    terms, // true = TRANSCRIPT_MODE=terms (the call screen shows only the badge)
    recognizerStatus: "idle",
    reconnecting: false, // true = show "Subtitles unavailable, reconnecting…"
    readLang: NONE, // the language I want to HEAR ("none" = Real voice)
    speakLang: NONE, // the language I SPEAK, when I said so ("none" = detected automatically)
    speakAsked: false, // the one-tap "Which language will you speak?" was answered or skipped
    speakSuggestion, // the language to highlight in that question, from the browser
    lockedLang: "", // the language detection locked on (a locale), or ""
    subtitlesEnabled: true,
    voiceEnabled: true,
    voiceBreakerTripped: false,
    headphonesHint: false, // 3 lines were flagged as echo: suggest headphones
    quietMicHint: false, // TRANSCRIPT_QUIET_SPEECH: my speech stays too quiet even with the full gain: "Please speak closer to the mic"
    peerReadLang: NONE,
    peerSpeechLang: "", // the language the other person's latest sentence was detected in (the real voice is muted per sentence from this)
    muted: false,
    subtitle: null,
    hint: null,
    transcript: [],
    unsupportedSpeech: false,
    fellBackToDetection: false,
    notice: "idle",
    // Only one voice is heard: the other person's real voice is muted while the translated voice does the talking (see realVoiceGuard.js).
    realVoiceMuted: false,
    translationStatus: "off", // off | ready | waiting | speaking | unavailable
    fallbackReason: null,
    listenNote: null, // "didnt_catch": a sentence of the other person was too unclear to translate
    speakNote: null, // "not_understood": my own speech was not understood
    translationPaused: null, // "retrying" (no token for now, trying again) | "background" (this app is in the background) | null
  };

  const emit = () => { for (const fn of [...listeners]) { try { fn(state); } catch { /* a bad subscriber must not break the call */ } } };
  const set = (patch) => { state = { ...state, ...patch }; emit(); refreshGuard(); };

  // ---- parts, created in start() ----
  let sdk = null;
  let ctx = null;
  let tokens = null;
  let pipeline = null;
  let recognizer = null;
  let synth = null;
  let voiceWarmAt = -Infinity;
  let synthConnOpen = false; // the voice connection is open right now (from its connected / disconnected events)
  let synthOpenedPerf = 0; let quickCloses = 0; let keepWarmTimer = null; let keepWarmCheck = null;
  let sentenceFirstPartialPerf = null; // my current sentence: when its first partial words arrived
  const finalRecvPerf = new Map(); // caption id -> when the finished sentence reached this device (for the timing lines)
  let currentSource = null;
  let sinkFn = null;
  let started = false;
  let stopped = false;
  let downSince = null; // when the engine could not run at all (SDK failed to load)
  let subtitleTimer = null;
  const recentConfidences = [];
  const offSocket = [];

  const echo = createEchoFilter({ now });
  const breaker = createEchoBreaker({ now, onTrip: () => { voiceQueue.setEnabled(false); set({ voiceBreakerTripped: true }); } });
  const muter = createElementMuter({ getElements: getRemoteElements });
  const meter = createLevelMeter({ getContext: () => ctx, getElements: getRemoteElements });
  const readPeerLevel = () => (getPeerLevel ? getPeerLevel() : meter.level());
  // "Am I clearly speaking?": a fixed level, or (TRANSCRIPT_QUIET_SPEECH) one that follows the room's noise, on the raised audio
  const speakingLevel = () => { const l = pipeline && features.quietSpeech === true ? pipeline.speechLevel() : null; return typeof l === "number" ? l : MIC_SPEECH_PEAK; };
  // the other person's voice (or our translated voice) is playing: what reaches my microphone may be their echo, never raised
  const farEndNow = () => currentSource !== null || (() => { const l = readPeerLevel(); return typeof l === "number" && l >= SPEECH_LEVEL; })();
  let guardTimer = null;
  let lastCaptionAt = -Infinity; // any caption from the other person: proof their recognizer is alive
  let speechStart = null; // the other person has been speaking since (null = quiet)
  let lastLoudAt = -Infinity;
  let waitingUntil = 0;
  let voiceFailedUntil = 0;
  // TRANSCRIPT_STEADY_REAL_VOICE: the real voice comes back less often (see realVoiceGuard.js)
  const steadyRealVoice = features.steadyRealVoice === true;
  const voiceFailHoldMs = () => (steadyRealVoice ? VOICE_FAIL_REAL_MS : VOICE_FAIL_HOLD_MS);
  let troubleSince = null; // when the current trouble began (the real voice is still muted, waiting REAL_VOICE_GRACE_MS)
  let troubleReason = null;
  let troubleReleased = false; // the 3 s passed and the real voice was given back for this trouble
  // [tr-health] rv...: how often the real voice came back, why, and for how long (counted with the switch on or off)
  const rv = { counts: {}, total: 0, grace: 0, last: "none", ms: 0, unmutedAt: null };
  // [tr-health] measurements (numbers only): how long each stage of a sentence takes (the last 200 of each), and the confidence per
  // detected language of MY sentences
  const stage = { end: [], wait: [], syn: [] };
  const confBy = { en: [], hi: [], es: [], other: [] };
  const keep = (list, v) => { if (Number.isFinite(v) && v >= 0) { list.push(v); if (list.length > 200) list.shift(); } };
  const medianOf = (list) => { if (!list.length) return -1; const s = [...list].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
  const maxOf = (list) => (list.length ? Math.max(...list) : -1);
  let lastLevelAvailable = false;
  let peerStatus = "ok"; // the other person's recognizer health, as they reported it
  let callConnected = false; // the call itself is connected (the other person's media is flowing), told by the call screen
  let lastPeerSignalAt = -Infinity; // the last heartbeat / caption / status from the other person
  let silenceBase = null; // when I started waiting for a sign of life from the other person
  let peerSilent = false;
  let lastHeartbeatAt = -Infinity;
  let didntCatchUntil = 0;
  let speakNoteUntil = 0;
  let detectExcluded = []; // languages (base codes) left out of the detection list while asking for a second opinion
  const recentSuspect = []; // my last 3 finals in detection mode: heard as the listener's language with low confidence?
  let garbageRun = 0;
  let lastResultPerf = -Infinity; // the last time the recognizer said anything at all (partial, final or no-match)
  let loudSince = null; // my microphone has been loud since (perf time; null = quiet)
  let lastMicLoudPerf = -Infinity;
  const noMatchTimes = []; // loud no-match results of mine, for the wrong-language safety net
  let noMatchStretch = null; // { start, last } perf times of a run of no-match results, saved as ONE gap
  let myStall = null; // why my microphone stopped delivering sound (mic_stalled | backgrounded | interrupted)
  let statusReady = false;
  let noMatchStatusUntil = 0;
  const ducker = createDucker({ getElements: getRemoteElements, allowGain: allowGainDucking });

  const noticeSender = createNoticeSender({
    version: config.noticeVersion || "v1",
    post: (body) => http.post(`/api/appointments/${appointmentId}/transcript-notice`, body),
    now: () => new Date(now()), setTimer, clearTimer, random,
    onRecorded: () => set({ notice: "done" }),
    onStopped: () => set({ notice: "stopped" }),
  });

  const uploader = createTranscriptUploader({
    // leaving = the page is going away: only a request that survives it is any use (http.postOnClose; see closeTransport.js)
    post: (items, { leaving }) => (leaving && typeof http.postOnClose === "function"
      ? http.postOnClose(`/api/appointments/${appointmentId}/transcript`, { items })
      : http.post(`/api/appointments/${appointmentId}/transcript`, { items })),
    nowPerf, setTimer, clearTimer, random,
  });

  // Reliable captions: finals wait for the other browser's ack (re-sent if none), and nothing is sent between a socket drop and the
  // confirmed room re-join (the server would refuse it); the latest status and language go out again right after the re-join.
  const outbox = createCaptionOutbox({ emit: (m) => socket.emit("caption", m), isConnected: () => socket.connected, now, setTimer, clearTimer });
  const seenFinals = createSeenIds();
  const gateOpen = () => !reliable || outbox.canSend();
  let lastDownAt = null;
  const statusAnnouncer = createStatusAnnouncer({ send: (m) => { if (gateOpen()) socket.emit("tr-status", { appointmentId, status: m.status }); } });
  const announcer = createLangAnnouncer({ send: (m) => { if (gateOpen()) socket.emit("lang-changed", { appointmentId, lang: m.lang }); } });
  const sendCaption = (m) => {
    try { health.captionSent({ final: m.final === true, connected: socket.connected }); } catch { /* counting only */ }
    if (!reliable) { socket.emit("caption", { appointmentId, ...m }); return; }
    if (m.final) outbox.send({ appointmentId, ...m });
    else if (outbox.canSend()) socket.emit("caption", { appointmentId, ...m }); // a partial is never held: the next one replaces it
  };
  // reliable mode: a longer random part, because the caption id is also the saved line's id (the receiver matches backfilled lines by it)
  const captionPrefix = `${role === "doctor" ? "d" : "p"}${reliable ? Math.floor(random() * 36 ** 8).toString(36).padStart(8, "0") : Math.floor(random() * 1e6).toString(36)}`;
  const captionSender = createCaptionSender({ send: sendCaption, nowPerf, setTimer, clearTimer, prefix: captionPrefix });

  const voiceQueue = createVoiceQueue({
    speak: (item) => playVoice(item),
    stop: () => { try { if (currentSource) currentSource.stop(); } catch { /* already stopped */ } },
    onStart: () => { voiceSlowLogged = false; waitingUntil = 0; refreshGuard(); },
    onEnd: () => { ducker.restore(); refreshGuard(); },
    onError: () => { ducker.restore(); voiceFailedUntil = now() + voiceFailHoldMs(); refreshGuard(); }, // the real voice comes back
    // TRANSCRIPT_VOICE_TIMEOUT: a sentence still not finished after 10 s (plus its length once it sounds) is stopped and skipped
    onTimeout: () => {
      ducker.restore(); voiceFailedUntil = now() + voiceFailHoldMs(); refreshGuard();
      diag("voice item timed out, skipped", { audio: ctx ? ctx.state : "none", visibility: doc ? doc.visibilityState : "unknown", waiting: voiceQueue.waitingCount() });
    },
    itemTimeoutMs: features.voiceTimeout === true ? VOICE_ITEM_TIMEOUT_MS : 0,
    now, setTimer, clearTimer,
  });

  const receiver = createCaptionReceiver({
    role,
    getMyLang: () => state.readLang,
    getMyBaseLanguage: () => languageBase((Array.isArray(browserLanguages) && browserLanguages[0]) || ""),
    getThresholds: () => thresholds,
    checkSameLanguageLow: features.wrongLanguageCheck === true,
    isVoiceOn: () => state.voiceEnabled && !state.voiceBreakerTripped,
    now,
    onTranscript: (e) => addTranscript({ who: "peer", ...e }),
    // TRANSCRIPT_DOSE_SAFETY: my own check of the sentence I would hear (the speaker's side checks too and marks it chk)
    checkLine: (entry, textForMe) => {
      if (features.doseSafety !== true) return false;
      const r = checkDoseTranslation({ source: entry.text, translation: textForMe && textForMe !== entry.text ? textForMe : null, confidence: entry.conf });
      if (r.relevant && !r.ok) diag("dose check: shown with check, not spoken", { side: "listener", reasons: r.reasons });
      return r.relevant && !r.ok;
    },
    onTrace: (t) => {
      // Logged: every finished sentence, and the first partial of each sentence. The subtitle outcome says why one did or did not appear.
      if (!t.final && seenPartial.has(t.id)) return;
      if (!t.final) seenPartial.add(t.id); else seenPartial.delete(t.id);
      if (t.final) {
        finalRecvPerf.set(t.id, nowPerf());
        while (finalRecvPerf.size > MAX_TIMING_IDS) finalRecvPerf.delete(finalRecvPerf.keys().next().value);
        diag("timing: caption received", { id: t.id, relayAgeMs: relayAge(t.at), clockOff: relayAge(t.at) === null && typeof t.at === "number", note: "relayAgeMs uses the server clock, so it is approximate" });
      } else if (t.outcome === "subtitle") warmVoice("the other person is speaking");
      diag("caption received", { id: t.id, final: t.final, from: t.from, srcLang: t.srcLang, tier: t.tier, iHear: t.myLang, translationsInCaption: t.targets, subtitlesOn: state.subtitlesEnabled, outcome: t.outcome });
      // The speaker's caption has no translation in my language: it never learned my language (a lost lang-changed). Say it again, at most every 5 s.
      if (t.outcome === "no_translation_for_my_language" && t.final && now() - lastReannounceAt > 5000) {
        lastReannounceAt = now();
        announcer.announce(state.readLang);
        diag("language announced again (the caption had no translation for it)", { iHear: state.readLang });
      }
    },
    onSubtitle: (s) => showSubtitle(s),
    onVoice: (v) => {
      // The sound is made at once, while earlier sentences are still speaking, so it is ready the moment its turn comes.
      const item = { ...v, enqueuedPerf: nowPerf(), captionPerf: finalRecvPerf.has(v.id) ? finalRecvPerf.get(v.id) : nowPerf(), pending: null };
      if (voiceQueue.isEnabled()) { item.pending = synthesize(item); item.pending.catch(() => {}); }
      voiceQueue.enqueue(item);
    },
    onHint: (h) => set({ hint: h }),
    // A finished sentence that will not be spoken (unclear, or no translation): only the message, the real voice is NOT given back.
    onUnspoken: () => { didntCatchUntil = now() + UNCLEAR_HOLD_MS; refreshGuard(); },
    // why a finished sentence of the other person was not spoken here ([tr-health] ns...)
    onNotSpoken: (why, entry) => {
      const key = why === "wrong_language" ? "nsWrongLang" : why === "unclear" ? "nsUnclear" : why === "no_translation" ? "nsNoTr" : why === "check" ? (isHinglish(entry && entry.text) ? "nsHinglish" : "nsDose")
        : why === "voice_off" ? (state.voiceBreakerTripped ? "nsEcho" : "nsVoiceOff") : "nsOther";
      health.bump(key);
    },
  });

  // ---- one voice at a time -----------------------------------------------------------------------------------------------
  function guardInputs() {
    return {
      readLang: state.readLang, voiceEnabled: state.voiceEnabled, breakerTripped: state.voiceBreakerTripped,
      phase: state.phase, recognizerStatus: state.recognizerStatus, reconnecting: state.reconnecting,
      tokenFailed: Boolean(tokens && tokens.isPermanentlyFailed()),
      paused: state.translationPaused,
      audioState: ctx ? ctx.state : "none",
      peerStatus, peerSilent, voiceFailed: now() < voiceFailedUntil,
      ignoreOwnRecognizer: steadyRealVoice,
    };
  }

  let guarding = false;
  function refreshGuard() {
    if (guarding) return;
    guarding = true;
    try {
      let verdict = stopped ? { expected: false, mute: false, reason: null, showMessage: false } : evaluateGuard(guardInputs());
      if (steadyRealVoice && !stopped) verdict = holdShortTrouble(verdict);
      countRealVoice(verdict);
      muter.apply(verdict.mute); // element.muted, every time: a re-created element or a new stream is covered too
      let status = "off";
      if (verdict.showMessage) status = "unavailable";
      else if (verdict.mute) status = voiceQueue.isSpeaking() ? "speaking" : now() < waitingUntil || voiceQueue.waitingCount() > 0 ? "waiting" : "ready";
      const listenNote = !stopped && now() < didntCatchUntil && state.readLang !== NONE ? "didnt_catch" : null;
      const speakNote = !stopped && now() < speakNoteUntil ? "not_understood" : null;
      if (state.realVoiceMuted !== verdict.mute && (verdict.mute || state.realVoiceMuted || verdict.expected)) diag(verdict.mute ? "real voice muted" : "real voice unmuted", { why: verdict.mute ? "translation is working" : verdict.reason || "no translation expected", iHear: state.readLang });
      else if (state.fallbackReason !== verdict.reason && verdict.reason) diag("real voice stays on", { why: verdict.reason, iHear: state.readLang });
      if (state.realVoiceMuted !== verdict.mute || state.translationStatus !== status || state.fallbackReason !== verdict.reason || state.listenNote !== listenNote || state.speakNote !== speakNote) {
        state = { ...state, realVoiceMuted: verdict.mute, translationStatus: status, fallbackReason: verdict.reason, listenNote, speakNote };
        emit();
      }
    } catch { /* never into the call */ } finally { guarding = false; }
  }

  // TRANSCRIPT_STEADY_REAL_VOICE: short trouble is not heard. While the real voice is muted, a reason to give it back must last
  // REAL_VOICE_GRACE_MS before it is given back (a blip of a second or two passes unnoticed). Never longer: the listener is never left in
  // silence for more than 3 s of trouble. Not for the reasons in NO_GRACE_REASONS (audio blocked, the other person in the background, a
  // failed voice item): those give the real voice back at once.
  function holdShortTrouble(v) {
    const t = now();
    if (!(v.expected && !v.mute)) {
      if (troubleSince !== null && !troubleReleased && v.mute) {
        rv.grace += 1;
        diag("real voice kept muted: the trouble was over within 3 s", { why: troubleReason, ms: Math.round(t - troubleSince) });
      }
      troubleSince = null; troubleReason = null; troubleReleased = false;
      return v;
    }
    if (NO_GRACE_REASONS.has(v.reason)) { troubleSince = null; troubleReason = null; troubleReleased = true; return v; }
    if (troubleSince === null) {
      if (!state.realVoiceMuted) return v; // the real voice is not muted now: nothing to hold back
      troubleSince = t; troubleReason = v.reason; troubleReleased = false;
    }
    if (troubleReleased) return v;
    if (t - troubleSince < REAL_VOICE_GRACE_MS) return { expected: true, mute: true, reason: null, showMessage: false };
    troubleReleased = true;
    return v;
  }
  // Counts every time the real voice comes back while translation was expected (by reason) and how long it stays back.
  function countRealVoice(v) {
    const t = now();
    if (state.realVoiceMuted && !v.mute && v.expected) {
      const key = REAL_VOICE_REASON_KEYS[v.reason] || "rvOther";
      rv.counts[key] = (rv.counts[key] || 0) + 1;
      rv.total += 1;
      rv.last = REAL_VOICE_REASON_KEYS[v.reason] ? v.reason : "other";
      rv.unmutedAt = t;
    } else if (rv.unmutedAt !== null && (v.mute || !v.expected)) {
      rv.ms += t - rv.unmutedAt;
      rv.unmutedAt = null;
    }
  }
  // the numbers handed to the health line (rounded ms; confidence as a percentage, -1 = none yet)
  const langCode = (locale) => { const b = locale ? languageBase(locale) : "none"; return ["none", "en", "hi", "es"].includes(b) ? b : "other"; };
  function measurements() {
    const v = voiceQueue.stats();
    const acks = outbox.ackTimes().map((ms) => ms / 2);
    const pct = (list) => (list.length ? Math.round(medianOf(list) * 100) : -1);
    return {
      nsOther: (v.failed || 0) + (v.dropped || 0) + (v.timedOut || 0),
      stEndMed: medianOf(stage.end), stEndMax: maxOf(stage.end), stRelMed: Math.round(medianOf(acks)), stRelMax: Math.round(maxOf(acks)),
      stWaitMed: Math.round(medianOf(stage.wait)), stWaitMax: Math.round(maxOf(stage.wait)), stSynMed: Math.round(medianOf(stage.syn)), stSynMax: Math.round(maxOf(stage.syn)),
      cfEn: pct(confBy.en), cfHi: pct(confBy.hi), cfEs: pct(confBy.es), cfOther: pct(confBy.other),
      cnEn: confBy.en.length, cnHi: confBy.hi.length, cnEs: confBy.es.length, cnOther: confBy.other.length,
      expLang: langCode(mainLocale()),
      ...(() => { const g = pipeline && pipeline.gainStats(); return g ? { micSpDb: g.speechDb, micNzDb: g.noiseDb, agcDb: g.gainDb, agcMaxPct: g.atMaxPct, micHint: g.hints } : {}; })(),
      goneSec: Math.round((goneMs + (goneStoppedPerf === null ? 0 : nowPerf() - goneStoppedPerf)) / 1000),
    };
  }
  const realVoiceStats = () => ({ counts: { ...rv.counts }, total: rv.total, grace: rv.grace, last: rv.last, ms: rv.ms + (rv.unmutedAt === null ? 0 : now() - rv.unmutedAt) });
  // The next translated voice started: a failed item no longer keeps the real voice on (TRANSCRIPT_STEADY_REAL_VOICE).
  function voiceStartedAgain() {
    if (steadyRealVoice && voiceFailedUntil) { voiceFailedUntil = 0; refreshGuard(); }
  }

  // ---- telling the other person how MY recognizer is doing -----------------------------------------------------------------
  function refreshMyStatus() {
    if (!statusReady || stopped) return;
    let status = "ok";
    if (state.translationPaused === "background") status = "backgrounded";
    else if (myStall) status = myStall === "mic_stalled" ? "stalled" : myStall;
    else if (state.translationPaused === "retrying" || state.phase === "unavailable" || state.reconnecting || state.recognizerStatus === "unavailable") status = "down";
    else if (now() < noMatchStatusUntil) status = "no_match";
    statusAnnouncer.set(status);
  }

  function closeNoMatchStretch() {
    if (!noMatchStretch) return;
    const { start, last } = noMatchStretch;
    noMatchStretch = null;
    addGap({ reason: "not_recognised", startedPerf: start, durationMs: Math.max(1, last - start) }); // the proof never looks empty
  }

  // Speech that Azure could not turn into words. Only counted when this person is clearly speaking (the microphone is loud).
  function onNoMatch(r) {
    if (!(r && r.silent)) lastRecognizerEventPerf = nowPerf();
    if (state.muted || !pipeline || pipeline.recentPeak(2000) < speakingLevel()) return;
    const t = nowPerf();
    if (!noMatchStretch) noMatchStretch = { start: t - (r && r.durationMs ? r.durationMs : 0), last: t };
    else noMatchStretch.last = t;
    speakNoteUntil = now() + SPEAK_NOTE_MS;
    noMatchStatusUntil = now() + UNCLEAR_HOLD_MS;
    statusAnnouncer.set("no_match", { force: true }); // each one is an event for the listener
    noMatchTimes.push(t);
    while (noMatchTimes.length && t - noMatchTimes[0] > NO_MATCH_WINDOW_MS) noMatchTimes.shift();
    lastResultPerf = t;
    // Locked on a language but nothing is understood: the lock is probably wrong, so go back to detection at once.
    // (TRANSCRIPT_EXPECTED_LANGUAGE: listening for the expected language is not a guess, so it is not given up here.)
    if (mainLocale()) { noMatchTimes.length = 0; }
    else if (recognizer && state.lockedLang) {
      badRun += 1;
      if (r && r.silent) {
        // TRANSCRIPT_STICKY_LANGUAGE: one silent stretch is not strong evidence: two within a minute are
        const t = nowPerf();
        silentUnlockTimes.push(t);
        while (silentUnlockTimes.length && t - silentUnlockTimes[0] > 60000) silentUnlockTimes.shift();
        if (features.stickyLanguage !== true || silentUnlockTimes.length >= 2) unlockLanguage("the microphone was loud but the locked language gave no result");
      }
      else if (badRun >= UNLOCK_BAD_RUN) unlockLanguage("2 results in a row not understood");
    }
    if (recognizer && !mainLocale() && noMatchTimes.length >= NO_MATCH_TRIGGER) {
      noMatchTimes.length = 0;
      if (state.lockedLang) unlockLanguage("nothing understood");
      else if (recognizer.mode() === "fixed" || pairInUse) fallBackToDetection();
      else rotateDetection("nothing understood", languageBase((Array.isArray(browserLanguages) && browserLanguages[0]) || "") || "en");
    }
    diag("speech not recognised", { empty: Boolean(r && r.empty), silent: Boolean(r && r.silent), mode: recognizer ? recognizer.mode() : null });
    // TRANSCRIPT_SECOND_OPINION: loud speech that gave no result in the one language listened for: tried once in the other language
    if (features.secondOpinion === true && r && r.clip) {
      const so = secondOpinionFor({ clip: r.clip, durationMs: r.durationMs || 0 }, null, { noMatch: true });
      if (so) { const item = { f: { clip: r.clip, durationMs: r.durationMs || 0 }, noMatch: true, id: captionSender.reserve(), done: false }; held.push(item); askSecondOpinion(item, so); }
    }
    refreshGuard();
  }

  // The picked language does not match what is spoken: listen with detection instead, at the next pause (and tell the person).
  function fallBackToDetection() {
    recentConfidences.length = 0;
    pairInUse = false;
    set({ fellBackToDetection: true });
    recognizer.requestRestart({ mode: "detect", locale: null, candidates: candidatesNow() });
  }

  const candidatesNow = () => (terms
    ? (expectedOn ? callCandidates(detectExcluded) : termsCandidates({ browserLanguages, profileCountry, timeZone, excludeBases: detectExcluded })) // every language that is switched on
    : buildCandidateLocales({ browserLanguages, profileCountry, timeZone, excludeBases: detectExcluded }));

  // Detection keeps hearing the wrong language (Hindi heard as English at low confidence, or nothing understood at all): ask again.
  // First without the language it keeps picking; if that gives nonsense too, with the normal list again.
  function rotateDetection(reason, heardBase) {
    if (!recognizer || recognizer.mode() !== "detect") return;
    if (detectExcluded.length) detectExcluded = [];
    else if (heardBase) detectExcluded = [heardBase];
    else return;
    recentSuspect.length = 0; recentConfidences.length = 0; noMatchTimes.length = 0; garbageRun = 0;
    diag("detection asked again", { why: reason, leftOut: [...detectExcluded] });
    recognizer.requestRestart({ mode: "detect", locale: null, candidates: candidatesNow() });
  }

  // The language(s) the listener hears / I myself would be assumed to speak: a low-confidence sentence heard as one of these is suspect.
  function ownBases() {
    const set = new Set();
    if (state.peerReadLang && state.peerReadLang !== NONE) set.add(languageBase(state.peerReadLang));
    const mine = languageBase((Array.isArray(browserLanguages) && browserLanguages[0]) || "");
    if (mine) set.add(mine);
    return set;
  }

  // Twice a second: is the other person speaking, and is anything arriving? (the 8-second rule)
  function guardTick() {
    guardTimer = null;
    if (stopped) return;
    if (pipeline && features.quietSpeech === true) {
      const q = !state.muted && pipeline.quietHint();
      if (q !== state.quietMicHint) { set({ quietMicHint: q }); const g = pipeline.gainStats() || {}; diag(q ? "quiet speech: speak-closer hint shown" : "quiet speech: hint hidden", { speechDb: g.speechDb, gainDb: g.gainDb, noiseDb: g.noiseDb }); }
    }
    try {
      const level = readPeerLevel();
      lastLevelAvailable = typeof level === "number";
      const t = now();
      if (lastLevelAvailable && level > SPEECH_LEVEL) {
        lastLoudAt = t;
        if (speechStart === null) speechStart = t;
        waitingUntil = t + WAITING_HOLD_MS;
      } else if (speechStart !== null && t - lastLoudAt > QUIET_GAP_MS) {
        speechStart = null;
      }
      if (noMatchStretch && nowPerf() - noMatchStretch.last > NO_MATCH_STRETCH_END_MS) closeNoMatchStretch();
      // My microphone is loud but the recognizer has said nothing at all (no sentence, no "no match"): count it as speech not recognised.
      if (pipeline && !state.muted && recognizer && recognizer.status() === "running") {
        const p = nowPerf();
        if (pipeline.recentPeak(1000) >= speakingLevel()) { lastMicLoudPerf = p; if (loudSince === null) loudSince = p; }
        else if (p - lastMicLoudPerf > QUIET_GAP_MS) loudSince = null;
        if (loudSince !== null && p - Math.max(loudSince, lastResultPerf) > (state.lockedLang ? LOCKED_SILENT_RESULT_MS : SILENT_RESULT_MS)) { loudSince = p; onNoMatch({ durationMs: SILENT_RESULT_MS, silent: true }); }
      } else loudSince = null;
    } catch { /* ignore */ }
    // SPEAKER side: "I am alive" every few seconds while my recognizer runs and the call is connected (the current status, nothing else).
    try {
      if (statusReady && callConnected && state.phase === "running" && now() - lastHeartbeatAt >= HEARTBEAT_MS) { lastHeartbeatAt = now(); statusAnnouncer.heartbeat(); }
      // LISTENER side: translation is expected and the call is connected, but nothing at all came from the other person: it is NOT working.
      const watching = callConnected && state.readLang !== NONE && state.voiceEnabled;
      if (!watching) { silenceBase = null; if (peerSilent) { peerSilent = false; diag("the other side is heard again (or no longer watched)", {}); } }
      else {
        if (silenceBase === null) silenceBase = now();
        const silent = now() - Math.max(lastPeerSignalAt, silenceBase) > PEER_SILENCE_MS;
        if (silent !== peerSilent) { peerSilent = silent; diag(silent ? "no sign of life from the other side" : "the other side is heard again", { silentForMs: silent ? now() - Math.max(lastPeerSignalAt, silenceBase) : 0 }); }
      }
    } catch { /* never into the call */ }
    checkSlowVoice();
    keepAudioRunning();
    runWatchdog();
    checkPeerGone();
    refreshMyStatus();
    refreshGuard();
    guardTimer = setTimer(guardTick, TICK_MS);
  }

  // ---- backfill: the other person's lines I missed while my socket was down (text only, never spoken) ------------------------
  async function backfill(since, why) {
    try {
      const res = await http.get(`/api/appointments/${appointmentId}/transcript/missed`, { params: { since: Math.max(0, Math.round(since)) } });
      const lines = res && res.data && Array.isArray(res.data.lines) ? res.data.lines : [];
      let added = 0;
      for (const l of lines) {
        if (!l || typeof l.clientId !== "string" || typeof l.original !== "string") continue;
        const id = l.clientId.startsWith("cap-") ? l.clientId.slice(4) : l.clientId;
        if (seenFinals.has(id)) continue;
        seenFinals.add(id);
        added += 1;
        addTranscript({ who: "peer", from: role === "doctor" ? "patient" : "doctor", id, final: true, text: l.original, tr: l.translations || {}, srcLang: l.sourceLang || "", conf: null, tier: l.confidenceTier || "unknown", at: Date.parse(l.spokeAt) || now(), backfilled: true, check: l.check === true });
      }
      if (added) health.backfilled(added);
      diag("backfill", { why, fetched: lines.length, added });
    } catch (error) {
      diag("backfill failed", { why, status: error && error.response ? error.response.status : 0 });
    }
  }

  // ---- the health line (counts and codes only, never any words) -----------------------------------------------------------
  function checkSlowVoice() {
    try {
      const v = voiceQueue.stats();
      if (voiceSlowLogged || v.currentMs < VOICE_SLOW_MS) return;
      voiceSlowLogged = true;
      health.voiceSlow();
      diag("voice item slow", { ageMs: v.currentMs, waiting: v.waiting, audio: ctx ? ctx.state : "none", visibility: doc ? doc.visibilityState : "unknown" });
    } catch { /* never into the call */ }
  }
  function watchAzureConnection(kind, getConnection, onChange = null) {
    try {
      const conn = getConnection();
      if (!conn) return;
      const report = (open) => {
        try {
          const t = tokens ? tokens.stats() : null;
          health.azureConnection(kind, open, t ? t.ageMs : -1);
          diag(`azure connection ${open ? "opened" : "closed"}`, { kind, tokenAgeMs: t ? t.ageMs : -1, tokenLeftMs: t ? t.expiresInMs : -1, tokenRefreshes: t ? t.refreshes : 0 });
        } catch { /* diagnostics only */ }
        if (onChange) { try { onChange(open); } catch { /* never into the call */ } }
      };
      conn.connected = () => report(true);
      conn.disconnected = () => report(false);
    } catch { /* no connection events in this SDK */ }
  }
  function healthSnapshot(why) {
    const finite = (x) => Number.isFinite(x);
    let transport = "none";
    try { transport = socket.io && socket.io.engine && socket.io.engine.transport ? socket.io.engine.transport.name : "none"; } catch { /* unknown */ }
    return health.snapshot({
      build: BUILD, role, why,
      callSec: healthStartedAt === null ? 0 : (now() - healthStartedAt) / 1000,
      vis: doc ? doc.visibilityState : "unknown",
      audio: ctx ? ctx.state : "none",
      token: tokens ? tokens.stats() : null,
      voice: voiceQueue.stats(),
      uploader: uploader.stats(),
      outbox: outbox.stats(),
      realVoice: realVoiceStats(),
      extra: measurements(),
      socketConnected: socket.connected === true, transport,
      recStatus: recognizer ? recognizer.status() : state.recognizerStatus,
      resultAgoMs: finite(lastResultPerf) ? nowPerf() - lastResultPerf : -1,
      micLoudAgoMs: finite(lastMicLoudPerf) ? nowPerf() - lastMicLoudPerf : -1,
      micStall: state.muted ? "muted" : myStall,
      peerAgoMs: finite(lastPeerSignalAt) ? now() - lastPeerSignalAt : -1,
      peerStatus, peerSilent,
    });
  }
  // Logged here; posted to the server too when it asked for it (TRANSCRIPT_HEALTH_LOG). Never retried, never in the way of the call.
  function emitHealth(why) {
    try {
      const snap = healthSnapshot(why);
      diag("health", snap);
      if (config.healthLog !== true || now() - healthSentAt < HEALTH_SEND_GAP_MS) return;
      healthSentAt = now();
      const url = `/api/appointments/${appointmentId}/translation-health`;
      const sent = why === "leave" && typeof http.postOnClose === "function" ? http.postOnClose(url, snap) : http.post(url, snap);
      Promise.resolve(sent).catch(() => {});
    } catch { /* never into the call */ }
  }
  function healthTick() {
    healthTimer = null;
    if (stopped) return;
    emitHealth("tick");
    healthTimer = setTimer(healthTick, HEALTH_EVERY_MS);
  }

  // ---- helpers ----------------------------------------------------------------------------------------------------------
  function addTranscript(entry) {
    if (!entry.final) return; // the transcript panel lists finished sentences; partials live in the subtitle
    if (entry.re) { // TRANSCRIPT_TARGET_CHECK: the same sentence again, now translated: it takes the first copy's place
      const at = state.transcript.findIndex((e) => e.id === entry.re && e.who === entry.who);
      if (at >= 0) { const next = [...state.transcript]; next[at] = { ...entry, at: state.transcript[at].at, retranslated: true }; set({ transcript: next }); return; }
    }
    const next = [...state.transcript, entry];
    if (entry.backfilled) next.sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0)); // a missed line goes where it was said
    set({ transcript: next.length > MAX_TRANSCRIPT_ROWS ? next.slice(next.length - MAX_TRANSCRIPT_ROWS) : next });
  }

  // A sentence that Azure cut at a pause arrives as several captions. The subtitle shows them as one: a caption from the same speaker that
  // starts within SUBTITLE_JOIN_MS of the last finished one is added to it, instead of replacing it. Only the subtitle: the saved
  // transcript keeps each caption as its own row, and each caption is still spoken on its own.
  let subtitleBase = null; // { from, text, original, translated, at }: the last finished caption shown
  function joinWithLast(s) {
    const b = subtitleBase;
    if (!b || s.unclear || s.check || !s.from || b.from !== s.from || now() - b.at > SUBTITLE_JOIN_MS) return s;
    return { ...s, text: `${b.text} ${s.text}`, original: s.original && b.original ? `${b.original} ${s.original}` : s.original, translated: Boolean(s.translated || b.translated) };
  }
  function showSubtitle(raw) {
    if (!state.subtitlesEnabled) { diag("subtitle not shown", { id: raw.id, why: "subtitles_switched_off" }); return; } // the person switched subtitles off (the transcript panel is unaffected)
    const s = joinWithLast(raw);
    subtitleBase = raw.final && !raw.unclear && !raw.check && raw.from ? { from: raw.from, text: s.text, original: s.original, translated: s.translated, at: now() } : (raw.final ? null : subtitleBase);
    clearTimer(subtitleTimer);
    set({ subtitle: s });
    // A finished sentence stays on screen while its translated voice is still being spoken or is waiting its turn (up to 20 s more).
    let extensions = 0;
    const arm = (ms) => {
      subtitleTimer = setTimer(() => {
        if (!state.subtitle || state.subtitle.id !== s.id) return;
        if (s.final && extensions < 13 && (voiceQueue.isSpeaking() || voiceQueue.waitingCount() > 0)) { extensions += 1; arm(1500); return; }
        set({ subtitle: null });
      }, ms);
    };
    arm(SUBTITLE_HOLD_MS);
  }

  // Neither of us may depend on a message that was lost (the server remembers nothing and refuses events from someone who has not joined
  // the room yet): on start, whenever the other person (re)joins, and whenever they ask, I say which language I hear, and I ask which one they
  // hear. A request only ever gets a lang-changed back, never another request, so this cannot loop.
  let lastLangSyncAt = -Infinity;
  function syncLanguages(why, { atStart = false } = {}) {
    if (!started || stopped) return;
    if (!atStart) {
      // only repeated "peer joined" signals are merged; the start-up request never swallows the first one (it confirms the room join)
      const t = now();
      if (t - lastLangSyncAt < LANG_SYNC_MIN_MS) return;
      lastLangSyncAt = t;
      announcer.resend();
      statusAnnouncer.resend();
    }
    try { socket.emit("lang-request", { appointmentId }); } catch { /* the socket is down: the next join asks again */ }
    diag("languages synced", { why, iHear: state.readLang });
  }

  // The translation targets: English (the record) and the language the other person reads. Never more than two.
  function targetsFor(peerLang) {
    const list = ["en"];
    if (peerLang && peerLang !== NONE && languageBase(peerLang) !== "en") list.push(peerLang);
    return list;
  }

  // The locale to listen for when the person SAID what they speak (the English choice for an Indian profile is en-IN).
  function speakLocale(code) {
    return languageBase(code) === "en" ? englishChoice({ browserLanguages, profileCountry, timeZone }).locale : localeForLanguage(code);
  }

  // TRANSCRIPT_EXPECTED_LANGUAGE ---------------------------------------------------------------------------------------------------
  // The expected language: the one I picked to HEAR (English as englishChoice gives it, Hindi as hi-IN), in terms mode. null = nothing picked
  // (or the switch is off): detection, but only among the languages of this call.
  const expectedLocale = () => (expectedOn && state.readLang !== NONE && canTranscribeLanguage(state.readLang) ? speakLocale(state.readLang) : null);
  // What my recognizer listens for alone now: the expected language, or the one it was switched to (TRANSCRIPT_SECOND_OPINION).
  const mainLocale = () => (expectedLocale() ? mainOverride || expectedLocale() : null);
  // Nothing picked by me: detection among English and the languages picked in this call (mine earlier, the other person's), never one that
  // nobody picked (Spanish). Only English known: Hindi is added (detection needs two); Hindi not switched on: English alone (fixed).
  function callCandidates(excludeBases = []) {
    const seen = new Set();
    const one = (l) => { if (!l || !isTranscribableLocale(l) || seen.has(languageBase(l))) return false; seen.add(languageBase(l)); return true; };
    const english = englishChoice({ browserLanguages, profileCountry, timeZone }).locale;
    const list = [english, ...[...pickedBases].filter((b) => canTranscribeLanguage(b)).map((b) => speakLocale(b))].filter(one);
    if (list.length < 2 && canTranscribeLanguage(languageBase(HINGLISH_LOCALE)) && one(HINGLISH_LOCALE)) list.push(HINGLISH_LOCALE);
    const excluded = new Set((excludeBases || []).map((b) => String(b).toLowerCase()));
    const kept = list.filter((l) => !excluded.has(languageBase(l)));
    return kept.length >= 2 ? kept : list;
  }
  // Listen again with the current settings (applied at the next pause), only when they changed.
  function relisten(why) {
    if (!recognizer || stopped || goneStoppedPerf !== null) return;
    const next = recognitionConfig(), cur = recognizer.current();
    if (cur && JSON.stringify([next.mode, next.locale, next.candidates]) === JSON.stringify([cur.mode, cur.locale, cur.candidates])) return;
    recognizer.requestRestart(next);
    diag("recognizer listens for", { mode: next.mode, locale: next.locale, candidates: next.candidates, why });
  }

  // What my own recognizer listens for: the language I said I speak; else the language detection locked on; else automatic detection.
  let pairInUse = false; // listening for the picked language + English together (not plain detection, not one fixed language)
  const listenerLocale = () => (state.peerReadLang !== NONE && canTranscribeLanguage(state.peerReadLang) ? localeForLanguage(state.peerReadLang) : null);
  function recognitionConfig() {
    const lang = state.speakLang;
    const targets = targetsFor(state.peerReadLang);
    if (terms) {
      // Nobody picks a speaking language: continuous language identification among the languages that are switched on. Once one language is
      // locked (see maybeLockLanguage) it is still listened for TOGETHER with one more, so the other language is never forced into it.
      pairInUse = false;
      // TRANSCRIPT_EXPECTED_LANGUAGE: the language I picked to hear is the language I am expected to speak: listened for alone (fixed)
      const main = mainLocale();
      if (main) return { mode: "fixed", locale: main, candidates: [], targets };
      if (state.lockedLang) {
        const second = expectedOn
          ? (callCandidates().find((l) => languageBase(l) !== languageBase(state.lockedLang)) || null) // only a language of this call
          : termsSecond({ lockedLocale: state.lockedLang, peerSpeechLang: state.peerSpeechLang, browserLanguages, profileCountry, timeZone });
        if (second) { pairInUse = true; return { mode: "detect", locale: null, candidates: [state.lockedLang, second], targets }; }
        return { mode: "fixed", locale: state.lockedLang, candidates: [], targets };
      }
      const list = candidatesNow();
      if (expectedOn && list.length < 2) return { mode: "fixed", locale: list[0], candidates: [], targets };
      return { mode: "detect", locale: null, candidates: list, targets };
    }
    if (lang !== NONE && canTranscribeLanguage(lang) && !state.fellBackToDetection) {
      // TRANSCRIPT_LANGUAGE_ID=pair: the picked language AND English (English second), so a whole English sentence is heard as English.
      const pair = config.languageId === "pair" ? pairCandidates({ pickedLocale: speakLocale(lang), listenerLocale: listenerLocale(), browserLanguages, profileCountry, timeZone }) : null;
      pairInUse = Boolean(pair);
      return pair ? { mode: "detect", locale: null, candidates: pair, targets } : { mode: "fixed", locale: speakLocale(lang), candidates: [], targets };
    }
    pairInUse = false;
    if (state.lockedLang) {
      // Detection locked a language: with pair listening on, English stays the second candidate when the other person listens to or
      // speaks English (so an English sentence is not forced into the locked language).
      if (config.languageId === "pair") {
        const peerEnglish = languageBase(state.peerReadLang) === "en" || languageBase(state.peerSpeechLang) === "en";
        const pair = languageBase(state.lockedLang) === "en" || peerEnglish ? pairCandidates({ pickedLocale: state.lockedLang, listenerLocale: listenerLocale(), browserLanguages, profileCountry, timeZone }) : null;
        if (pair) { pairInUse = true; return { mode: "detect", locale: null, candidates: pair, targets }; }
      }
      return { mode: "fixed", locale: state.lockedLang, candidates: [], targets };
    }
    const candidates = candidatesNow();
    return { mode: "detect", locale: null, candidates, targets };
  }

  // ---- sticky speaker language ------------------------------------------------------------------------------------------------
  // Detection among several candidates wobbles (Hindi heard as te, en, gu...). Once a language was heard with normal confidence in 2 of
  // the first 3 sentences, or once in a sentence of 0.8 or more, listen for THAT language only (applied at the next pause).
  const lockHistory = []; // the first 3 sentences while detecting: { lang, conf }
  const lockMisses = []; // while locked: was each of my last 3 sentences low or unclear?
  let badRun = 0; // while locked: no-match / unclear / empty results in a row
  let hinglishRun = 0; // TRANSCRIPT_HINGLISH: while locked on English, Hinglish sentences in a row
  const silentUnlockTimes = []; // while locked (sticky): loud microphone with no result at all
  function maybeLockLanguage(f) {
    if (mainLocale()) return false;
    if (state.lockedLang || (state.speakLang !== NONE && !state.fellBackToDetection) || typeof f.confidence !== "number" || !f.srcLang) return false;
    if (!isTranscribableLocale(f.srcLang)) return false;
    // Short utterances and greetings never decide the language (staging: "Hello" x3 locked the speaker to Hindi).
    const w = lockWeight(f.text, f.durationMs);
    if (!w.qualifies) return false;
    let why = null;
    // TRANSCRIPT_STICKY_LANGUAGE: only 2 confident sentences lock (one sentence, however long, is not enough evidence)
    if (features.stickyLanguage !== true && f.confidence >= LOCK_SINGLE_CONF && w.long) why = "one confident long sentence";
    else if (lockHistory.length < 3) {
      lockHistory.push({ lang: f.srcLang, conf: f.confidence });
      if (lockHistory.filter((h) => h.lang === f.srcLang && h.conf >= thresholds.lowBelow).length >= 2) why = "2 of the first 3 sentences";
    }
    if (!why) return false;
    lockLanguage(f.srcLang, why);
    return true;
  }
  function lockLanguage(locale, why) {
    lockHistory.length = 0; lockMisses.length = 0; recentSuspect.length = 0; noMatchTimes.length = 0; badRun = 0; hinglishRun = 0; silentUnlockTimes.length = 0;
    set({ lockedLang: locale });
    diag("language locked", { locale, why });
    if (recognizer) recognizer.requestRestart(recognitionConfig());
  }
  function unlockLanguage(why) {
    if (!state.lockedLang) return;
    const was = state.lockedLang;
    lockHistory.length = 0; lockMisses.length = 0; noMatchTimes.length = 0; badRun = 0; silentUnlockTimes.length = 0;
    set({ lockedLang: "" });
    diag("language unlocked", { was, why });
    if (recognizer) recognizer.requestRestart(recognitionConfig());
  }

  const addGap = ({ reason, startedPerf, durationMs }) => { uploader.addGap({ reason, startedPerf, durationMs }); };

  // ---- TRANSCRIPT_TARGET_CHECK: a final without a translation that was asked for ----------------------------------------------------
  // Seen in a real call: after the listener changed language, finals came without it (adding a target to a RUNNING recognizer did not take
  // effect). The final is logged (requested vs received codes), a new session with the right targets is swapped in at this pause (no speech
  // lost), and the sentence itself is translated again from its own audio and sent once more, so the listener still gets it.
  const swapTimes = [];
  function handleMissingTargets(f, captionId, { chk = false, cw = null, lineId = null, lineFlags = {}, entryId = null } = {}) {
    health.bump("trMiss");
    diag("translation target missing", { requested: f.requested || [], received: Object.keys(f.tr || {}), missing: f.missing });
    if (features.targetCheck !== true || !recognizer || stopped) return;
    const t = now();
    while (swapTimes.length && t - swapTimes[0] > TARGET_SWAP_WINDOW_MS) swapTimes.shift();
    if (swapTimes.length < TARGET_SWAP_MAX && recognizer.swapSession()) { swapTimes.push(t); health.bump("trSwap"); diag("recognizer session swapped for the missing target", { missing: f.missing }); }
    else diag("recognizer session not swapped again (swapped twice in the last minute)", { missing: f.missing });
    const srcLang = f.srcLang || (recognizer.current() && recognizer.current().locale) || "";
    if (!f.clip || !captionId || !srcLang) { health.bump("trRetrFail"); diag("sentence not translated again", { why: !f.clip ? "no_audio" : !srcLang ? "no_language" : "not_sent" }); return; }
    const startedPerf = nowPerf();
    // TRANSCRIPT_LINE_MATCH: the saved line waits for the new translation (it is saved as it is if none comes), so the transcript has what
    // was shown and spoken
    const match = features.lineMatch === true && lineId ? uploader.hold(lineId, RETRANSLATE_MAX_MS + 1000) : false;
    recognizer.retranslate({ clip: f.clip, srcLang, targets: f.missing }).then((res) => {
      if (stopped) { if (match) uploader.release(lineId); return; }
      const tookMs = Math.round(nowPerf() - startedPerf);
      if (!res || tookMs > RETRANSLATE_MAX_MS) { if (match) uploader.release(lineId); health.bump("trRetrFail"); diag("sentence not translated again", { why: res ? "too_late" : "no_result", tookMs }); return; }
      const tr = { ...(f.tr || {}), ...res.tr };
      let check = chk;
      if (features.doseSafety === true && !check) {
        for (const [lang, v] of Object.entries(res.tr)) { if (languageBase(lang) === languageBase(srcLang)) continue; const r = checkDoseTranslation({ source: f.text, translation: v, confidence: f.confidence }); if (r.relevant && !r.ok) check = true; }
      }
      const newDose = check && !chk; // the dose check found something in the NEW translation
      captionSender.retranslated({ text: f.text, tr, srcLang: f.srcLang, confidence: f.confidence, chk: check, ...(cw && !newDose ? { cw } : {}) }, captionId);
      if (match) {
        const updated = uploader.update(lineId, { translations: tr, flags: { ...lineFlags, ...(newDose ? { doseCheck: true } : {}) } });
        uploader.release(lineId);
        health.bump(updated ? "lmSaved" : "lmLate");
      }
      if (features.lineMatch === true && entryId) addTranscript({ ...(state.transcript.find((e) => e.id === entryId && e.who === "me") || {}), tr, re: entryId, id: entryId, who: "me", final: true, check });
      health.bump("trRetrOk");
      diag("sentence translated again and sent", { added: Object.keys(res.tr), tookMs });
    }).catch(() => { if (match) uploader.release(lineId); }); // never left on hold by an error here
  }

  // ---- the translated voice ---------------------------------------------------------------------------------------------
  // The speech synthesizer is created once per call and its connection is opened ahead of time (see warmVoice), so a sentence does not
  // pay for a cold start.
  async function ensureSynth() {
    const { token, region } = await tokens.getToken();
    if (stopped) throw new Error("stopped"); // the call is over: do not create a synthesizer that nobody will close
    if (!synth) {
      const sc = sdk.SpeechConfig.fromAuthorizationToken(token, region);
      sc.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
      synth = new sdk.SpeechSynthesizer(sc, null); // audio is returned to us and played through OUR unlocked audio context
      const mine = synth;
      synthConnOpen = false;
      watchAzureConnection("synth", () => (sdk.Connection && typeof sdk.Connection.fromSynthesizer === "function" ? sdk.Connection.fromSynthesizer(synth) : null), (open) => { if (synth === mine) onVoiceConnection(open); });
      // Measurement only (nothing is played from it): when did the FIRST chunk of the sentence's audio arrive, against the whole of it?
      // The difference is what streaming the voice would save. Requests run one after another, so a chunk belongs to the oldest unfinished one.
      synth.synthesizing = (_s, e) => {
        const head = synthFlight[0];
        if (!head) return;
        if (head.firstChunkMs === null) head.firstChunkMs = Math.round(nowPerf() - head.t0);
        // with the streamed voice on, the pieces are kept for playing (straight into the player once it is attached)
        const piece = config.voiceStream && e && e.result ? e.result.audioData : null;
        if (piece && piece.byteLength) { head.chunkBytes += piece.byteLength; head.chunkCount += 1; if (head.sink) head.sink.push(piece.slice(0)); else head.chunks.push(piece.slice(0)); }
      };
    }
    synth.authorizationToken = token;
    return synth;
  }

  // ---- watchdog (TRANSCRIPT_WATCHDOG) -----------------------------------------------------------------------------------------
  // 1. My recognizer has produced nothing for 30 s while my microphone had speech for at least 10 s of it: restart it (once a minute).
  // 2. The other person's audio had speech for at least 10 of the last 30 s, their status says ok, I want translation, and no caption came
  //    for 30 s: log it and resync (my language again, and ask for theirs) once a minute.
  function runWatchdog() {
    if (features.watchdog !== true || stopped) return;
    try {
      const p = nowPerf();
      const t = now();
      const keep = (list, at) => { while (list.length && at - list[0] > WATCHDOG_WINDOW_MS) list.shift(); };
      if (pipeline && !state.muted && pipeline.recentPeak(TICK_MS) >= speakingLevel()) myLoudTicks.push(p);
      keep(myLoudTicks, p);
      if (lastLevelAvailable && readPeerLevel() > SPEECH_LEVEL) peerLoudTicks.push(t);
      keep(peerLoudTicks, t);
      const loudMs = (list) => list.length * TICK_MS;
      if (recognizer && recognizer.status() === "running" && !state.muted && p - Math.max(lastRecognizerEventPerf, recognizerRunningSince) >= WATCHDOG_WINDOW_MS && loudMs(myLoudTicks) >= WATCHDOG_MIN_LOUD_MS && p - lastRecWatchdogAt >= WATCHDOG_EVERY_MS) {
        lastRecWatchdogAt = p;
        if (recognizer.restartNow()) {
          health.watchdog("restart");
          diag("watchdog: recognizer silent while I speak, restarted", { silentMs: Math.round(p - Math.max(lastRecognizerEventPerf, recognizerRunningSince)), loudMs: loudMs(myLoudTicks) });
          myLoudTicks.length = 0;
        }
      }
      const lastCaption = Number.isFinite(lastCaptionAt) ? lastCaptionAt : (silenceBase ?? t);
      if (callConnected && state.readLang !== NONE && peerStatus === "ok" && t - lastCaption >= WATCHDOG_WINDOW_MS && loudMs(peerLoudTicks) >= WATCHDOG_MIN_LOUD_MS && t - lastPeerWatchdogAt >= WATCHDOG_EVERY_MS) {
        lastPeerWatchdogAt = t;
        health.watchdog("resync");
        diag("watchdog: the other person speaks but no caption arrives, resync", { noCaptionMs: Math.round(t - lastCaption), loudMs: loudMs(peerLoudTicks) });
        announcer.resend();
        if (gateOpen()) socket.emit("lang-request", { appointmentId });
        peerLoudTicks.length = 0;
      }
    } catch { /* never into the call */ }
  }

  // "Translation paused": shown to this person, the real voice stays on (realVoiceGuard), it ends by itself.
  // Desktop hidden tab (TRANSCRIPT_DESKTOP_BACKGROUND): paused only when the audio really stopped while hidden, resumed when it flows again.
  function checkPeerGone() {
    if (features.peerGoneStop !== true || stopped || !recognizer || goneStoppedPerf !== null) return;
    if (callConnected || goneSince === null || now() - goneSince < PEER_GONE_STOP_MS) return;
    const st = recognizer.status();
    if (st !== "running" && st !== "reconnecting" && st !== "starting") return;
    goneStoppedPerf = nowPerf();
    health.bump("goneStop");
    diag("recognizer stopped: the other person has been gone 2 minutes", { goneMs: Math.round(now() - goneSince) });
    recognizer.stop();
    clearTimer(keepWarmTimer); keepWarmTimer = null;
    dropSynth("the other person is gone"); // the voice connection is closed too; the next sentence opens it again
  }
  function restartAfterPeerGone() {
    if (goneStoppedPerf === null || stopped || !recognizer) return;
    const startedPerf = goneStoppedPerf;
    goneStoppedPerf = null;
    goneMs += nowPerf() - startedPerf;
    addGap({ reason: "peer_absent", startedPerf, durationMs: Math.max(1, Math.round(nowPerf() - startedPerf)) });
    diag("recognizer started again: the other person is back", { stoppedMs: Math.round(nowPerf() - startedPerf) });
    recognizer.start(recognitionConfig()).catch(() => {});
    warmVoice("the other person is back");
  }

  function onMicStall(reason) {
    if (!desktopTab || features.backgroundPause !== true || reason !== "backgrounded") return;
    pausedByStall = true;
    health.bump("bgPause");
    voiceQueue.clear();
    setPaused("background", "hidden tab: the audio stopped");
  }
  function onMicFlowing() {
    if (!pausedByStall) return;
    pausedByStall = false;
    if (state.translationPaused === "background") setPaused(null, "the audio flows again");
  }

  function setPaused(paused, why) {
    if (state.translationPaused === paused) return;
    diag(paused ? "translation paused" : "translation resumed", { why, paused: paused || state.translationPaused });
    set({ translationPaused: paused });
    refreshMyStatus();
  }

  // The audio output must run before a sentence plays. With TRANSCRIPT_VOICE_TIMEOUT a resume() that never answers (a phone that has not
  // given the page its audio back) is not waited for: the sentence's own timeout then skips it.
  let lastResumeAskAt = -Infinity;
  function resumeAudio() {
    if (!ctx || ctx.state === "running" || !ctx.resume) return Promise.resolve();
    const asked = Promise.resolve().then(() => ctx.resume()).catch(() => {});
    if (features.voiceTimeout !== true) return asked;
    return Promise.race([asked, new Promise((resolve) => { setTimer(resolve, AUDIO_RESUME_WAIT_MS); })]);
  }
  function keepAudioRunning() {
    if (features.voiceTimeout !== true || !ctx || ctx.state !== "suspended" || (doc && doc.visibilityState === "hidden")) return;
    if (now() - lastResumeAskAt < AUDIO_RESUME_EVERY_MS) return;
    lastResumeAskAt = now();
    diag("audio output suspended: asked to resume", {});
    resumeAudio();
  }

  // ---- W5: the screen stays on during the call; the app going to the background is said at once, on both sides -------------
  let wakeLock = null;
  let wakeLockAsking = false;
  async function holdWakeLock(why) {
    if (features.wakeLock !== true || stopped || wakeLock || wakeLockAsking) return;
    if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== "function") return; // not supported (e.g. older iPhone): nothing to do
    if (doc && doc.visibilityState === "hidden") return; // only a visible page may hold it
    wakeLockAsking = true;
    try {
      const lock = await nav.wakeLock.request("screen");
      if (stopped) { try { await lock.release(); } catch { /* released */ } return; }
      wakeLock = lock;
      try { lock.addEventListener("release", () => { if (wakeLock === lock) wakeLock = null; }); } catch { /* no events */ }
      diag("screen wake lock held", { why });
    } catch (error) {
      diag("screen wake lock refused", { why, error: error && error.name ? String(error.name).slice(0, 40) : "error" });
    } finally {
      wakeLockAsking = false;
    }
  }
  function releaseWakeLock() {
    const lock = wakeLock;
    wakeLock = null;
    if (lock) { try { Promise.resolve(lock.release()).catch(() => {}); } catch { /* released */ } }
  }
  function onVisibilityChange() {
    if (stopped || !doc) return;
    const hidden = doc.visibilityState === "hidden";
    if (hidden) health.bump("tabHid");
    if (features.backgroundPause === true && desktopTab) {
      // desktop: hiding the tab changes nothing while the audio flows; the microphone pipeline reports a real stop (onStall)
      diag(hidden ? "tab hidden (desktop): translation goes on while the audio flows" : "tab visible again (desktop)", {});
    } else if (features.backgroundPause === true) {
      if (hidden) {
        voiceQueue.clear(); // a sentence must not be spoken minutes late when the app comes back
        health.bump("bgPause");
        setPaused("background", "app in background");
      } else if (state.translationPaused === "background") {
        setPaused(null, "app visible again");
      }
    }
    if (!hidden) {
      resumeAudio();
      holdWakeLock("visible again");
      if (statusReady) statusAnnouncer.heartbeat(); // "I am back", at once (it waits for the room like everything else)
    }
  }

  function dropSynth(why) {
    const old = synth;
    synth = null;
    try { if (old) old.close(); } catch { /* already closed */ }
    diag("voice synthesizer replaced", { why });
  }

  // ---- keep the voice connection warm (TRANSCRIPT_TTS_KEEPWARM) -----------------------------------------------------------------
  function wantVoiceWarm() {
    return features.ttsKeepWarm === true && !stopped && Boolean(sdk && tokens) && state.readLang !== NONE && state.voiceEnabled && !state.voiceBreakerTripped
      && Boolean(voiceForLanguage(state.readLang)) && state.translationPaused !== "background" && goneStoppedPerf === null;
  }
  function onVoiceConnection(open) {
    if (open) { synthConnOpen = true; synthOpenedPerf = nowPerf(); return; }
    const was = synthConnOpen; synthConnOpen = false;
    if (!was || !wantVoiceWarm()) return;
    quickCloses = nowPerf() - synthOpenedPerf < KEEPWARM_QUICK_MS ? quickCloses + 1 : 0;
    if (quickCloses >= KEEPWARM_MAX_QUICK_CLOSES) { diag("voice keep-warm paused: the connection keeps closing at once", { closes: quickCloses }); return; } // the next sentence's warm-up starts it again
    scheduleVoiceReopen("closed", KEEPWARM_DELAYS_MS[Math.min(Math.max(0, quickCloses - 1), KEEPWARM_DELAYS_MS.length - 1)]);
  }
  function scheduleVoiceReopen(why, delayMs) {
    if (keepWarmTimer !== null || stopped) return;
    keepWarmTimer = setTimer(() => { keepWarmTimer = null; reopenVoice(why); }, delayMs);
  }
  function reopenVoice(why) {
    try {
      if (!wantVoiceWarm()) return;
      if (synthFlight.length) { scheduleVoiceReopen(why, 500); return; } // a sentence is being made: the SDK is using the connection
      ensureSynth().then((s) => {
        if (stopped) return;
        const connection = sdk.Connection && sdk.Connection.fromSynthesizer ? sdk.Connection.fromSynthesizer(s) : null;
        if (!connection || !connection.openConnection) return;
        if (!synthConnOpen) { connection.openConnection(); health.voiceReopened(); diag("voice connection re-opened (keep-warm)", { why }); }
      }).catch(() => {});
    } catch { /* keeping warm is only an optimisation */ }
  }
  function startVoiceKeepWarm() {
    if (features.ttsKeepWarm !== true || keepWarmCheck !== null || stopped) return;
    const tick = () => { keepWarmCheck = null; if (stopped) return; if (!synthConnOpen) { quickCloses = Math.min(quickCloses, KEEPWARM_MAX_QUICK_CLOSES - 1); reopenVoice("check"); } keepWarmCheck = setTimer(tick, KEEPWARM_CHECK_MS); };
    keepWarmCheck = setTimer(tick, KEEPWARM_CHECK_MS);
  }

  // Opens the connection to the voice service in advance: when I pick a language, and again whenever the other person starts a sentence.
  // Throttled, never throws, and costs nothing when the connection is already open.
  function warmVoice(why) {
    try {
      if (!sdk || !tokens || stopped || state.readLang === NONE || !state.voiceEnabled || state.voiceBreakerTripped) return;
      if (!voiceForLanguage(state.readLang)) return;
      const t = nowPerf();
      if (t - voiceWarmAt < WARM_VOICE_EVERY_MS) return;
      voiceWarmAt = t;
      if (ctx && ctx.state !== "running" && ctx.resume) Promise.resolve(ctx.resume()).catch(() => {});
      ensureSynth().then((s) => {
        const connection = sdk.Connection && sdk.Connection.fromSynthesizer ? sdk.Connection.fromSynthesizer(s) : null;
        if (connection && connection.openConnection) connection.openConnection();
        diag("voice warmed", { why });
        startVoiceKeepWarm();
      }).catch(() => {});
    } catch { /* warming is only an optimisation */ }
  }

  // Makes the sound for one sentence: { audioData, synthMs, cold } or null when this language has no voice (the subtitle alone is shown).
  const synthFlight = []; // requests handed to the synthesizer and not yet finished: { t0, firstChunkMs }
  function synthesize(item) {
    const language = getLanguage(item.lang);
    // the server may choose another voice for the language (TRANSCRIPT_VOICE_EN / TRANSCRIPT_VOICE_HI), from a fixed list only
    const voice = chooseVoice(item.lang, voiceForLanguage(item.lang), config.voices);
    if (!language || !voice || !ctx || !sdk) return Promise.resolve(null);
    const t0 = nowPerf();
    const cold = !synth;
    const connOpen = synthConnOpen; // was the voice connection already open when this sentence was asked for?
    // TRANSCRIPT_VOICE_CLARITY: slightly slower, natural pauses, doses / numbers / units read in full, a short silence at the end
    const ssml = buildSsml({ text: item.text, lang: item.lang, locale: language.locale, voice, clarity: features.voiceClarity === true });
    // the flight exists at once (the streamed voice attaches to it), and joins the queue of requests when it is really handed over
    const flight = { t0: nowPerf(), firstChunkMs: null, chunks: [], chunkBytes: 0, chunkCount: 0, sink: null, complete: false };
    flight.completion = new Promise((res, rej) => { flight.settleOk = res; flight.settleFail = rej; });
    flight.completion.catch(() => {});
    if (config.voiceStream) item.flight = flight;
    return ensureSynth().then((s) => new Promise((resolve, reject) => {
      flight.t0 = nowPerf();
      synthFlight.push(flight);
      const done = () => { const i = synthFlight.indexOf(flight); if (i >= 0) synthFlight.splice(i, 1); };
      s.speakSsmlAsync(ssml, (r) => {
        done();
        if (r && r.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
          const synthMs = Math.round(nowPerf() - t0);
          diag("timing: voice synthesis", { id: item.id, synthMs, firstChunkMs: flight.firstChunkMs, couldSaveMs: flight.firstChunkMs === null ? null : Math.max(0, Math.round(nowPerf() - flight.t0) - flight.firstChunkMs), bytes: r.audioData ? r.audioData.byteLength : 0, chunkBytes: flight.chunkBytes, chunks: flight.chunkCount, chars: String(item.text).length, coldStart: cold, connOpen });
          flight.complete = true;
          flight.settleOk({ finalBytes: r.audioData ? r.audioData.byteLength : 0, synthMs });
          resolve({ audioData: r.audioData, synthMs, cold });
        } else {
          // TRANSCRIPT_TOKEN_EARLY_REFRESH: the voice service refused the token: the next sentence gets a new synthesizer with the current one
          if (features.tokenEarlyRefresh === true && /401|auth/i.test(String((r && r.errorDetails) || ""))) dropSynth("auth_error");
          flight.settleFail(new Error("synthesis failed")); reject(new Error("synthesis failed"));
        }
      }, (e) => { done(); flight.settleFail(e); reject(e); });
    }));
  }

  // The voice for one sentence. With TRANSCRIPT_VOICE_STREAM on it plays from the first audio chunk; if that cannot be used (no chunks came,
  // or it failed before any sound) the sentence is played the usual way, from the whole audio.
  async function playVoice(item) {
    if (config.voiceStream) {
      if (!item.pending) { item.pending = synthesize(item); item.pending.catch(() => {}); }
      if (item.flight) {
        let how = "full";
        try { how = await playVoiceStream(item); } catch { diag("voice stream failed", { id: item.id }); how = "retry"; }
        if (how === true) return;
        if (how === "retry") { item.pending = null; item.flight = null; }
        diag("voice stream not used: the whole sentence is played instead", { id: item.id, why: how });
      }
    }
    return playVoiceFull(item);
  }

  // Returns true when the sentence was handled (played, or dropped because the call or voice stopped), "full" to play the whole audio that
  // was made, or "retry" to make the sentence again (the synthesis failed before any sound).
  async function playVoiceStream(item) {
    const turnPerf = nowPerf();
    const flight = item.flight;
    if (stopped || !voiceQueue.isEnabled()) return true;
    await resumeAudio();
    if (stopped) return true;
    let handle = null;
    let firstSoundPerf = null;
    const handleOut = { stop: () => player.stop() };
    const player = createPcmStreamPlayer({
      ctx,
      leadMs: STREAM_LEAD_MS,
      fadeInMs: features.voiceClarity === true ? 8 : 0,
      onFirstSound: () => {
        firstSoundPerf = nowPerf();
        voiceQueue.keepAlive(VOICE_STREAM_ALLOW_MS);
        currentSource = handleOut;
        handle = echo.voiceStarted(item.text);
        ducker.duck();
        voiceStartedAgain();
        try { health.voiceLatency(firstSoundPerf - item.captionPerf); } catch { /* counting only */ }
        keep(stage.wait, turnPerf - item.enqueuedPerf); keep(stage.syn, firstSoundPerf - turnPerf);
        diag("timing: voice started", {
          id: item.id, mode: "stream",
          captionToVoiceMs: Math.round(firstSoundPerf - item.captionPerf),
          waitedForEarlierSentencesMs: Math.round(turnPerf - item.enqueuedPerf),
          firstChunkMs: flight.firstChunkMs, firstSoundAfterRequestMs: Math.round(firstSoundPerf - flight.t0),
        });
      },
      onEnd: () => { voiceFailedUntil = 0; if (handle) echo.voiceEnded(handle); if (currentSource === handleOut) currentSource = null; },
    });
    for (const piece of flight.chunks) player.push(piece);
    flight.chunks = [];
    flight.sink = player;
    currentSource = handleOut; // a stop() from now on reaches the player even before the first sound
    let result;
    try { result = await flight.completion; } catch {
      flight.sink = null;
      if (!player.started) { player.stop(); if (currentSource === handleOut) currentSource = null; return "retry"; }
      player.finish(); await player.done; return true; // some of the sentence was heard: do not repeat it
    }
    flight.sink = null;
    if (stopped) { player.stop(); return true; }
    if (flight.chunkBytes === 0) { player.stop(); if (currentSource === handleOut) currentSource = null; return "full"; } // this synthesizer sent no pieces
    player.finish();
    await player.done;
    diag("timing: voice streamed", {
      id: item.id, synthMs: result.synthMs, firstChunkMs: flight.firstChunkMs,
      firstSoundAfterRequestMs: firstSoundPerf === null ? null : Math.round(firstSoundPerf - flight.t0),
      chunks: flight.chunkCount, chunkBytes: flight.chunkBytes, finalBytes: result.finalBytes, // chunkBytes close to finalBytes = the pieces are not repeated
    });
    return true;
  }

  async function playVoiceFull(item) {
    const turnPerf = nowPerf();
    const made = await (item.pending || synthesize(item));
    if (!made) return;
    if (stopped || !voiceQueue.isEnabled()) return;
    await resumeAudio();
    if (stopped) return;
    const decodeStart = nowPerf();
    const buffer = await ctx.decodeAudioData(made.audioData.slice(0));
    if (stopped) return; // the call ended while the sentence was being prepared: never start a sound after stop()
    if (features.voiceClarity === true) fadeEdges(buffer); // no click at the start or the end
    const decodeMs = Math.round(nowPerf() - decodeStart);
    voiceQueue.keepAlive(Math.round((Number(buffer.duration) || 0) * 1000) + 3000); // the sentence may play its whole length
    await new Promise((resolve) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      currentSource = source;
      const handle = echo.voiceStarted(item.text);
      ducker.duck();
      source.onended = () => { voiceFailedUntil = 0; echo.voiceEnded(handle); if (currentSource === source) currentSource = null; resolve(); };
      source.start();
      voiceStartedAgain();
      try { health.voiceLatency(nowPerf() - item.captionPerf); } catch { /* counting only */ }
      keep(stage.wait, turnPerf - item.enqueuedPerf); keep(stage.syn, nowPerf() - turnPerf);
      diag("timing: voice started", {
        id: item.id, mode: "full",
        captionToVoiceMs: Math.round(nowPerf() - item.captionPerf), // the finished sentence reached this device -> the voice began
        waitedForEarlierSentencesMs: Math.round(turnPerf - item.enqueuedPerf), // part of that spent behind an earlier sentence
        synthMs: made.synthMs,
        decodeMs,
        audioMs: Math.round(buffer.duration * 1000),
        coldStart: made.cold,
      });
    });
  }

  // ---- what my own recognizer produces ----------------------------------------------------------------------------------
  function onPartial(p) {
    lastResultPerf = nowPerf();
    lastRecognizerEventPerf = lastResultPerf;
    if (sentenceFirstPartialPerf === null) sentenceFirstPartialPerf = lastResultPerf;
    if (state.muted) return;
    if (echo.check({ text: p.text, confidence: null, durationMs: 0 }).echo) return; // our own voice, not a caption
    captionSender.partial({ text: p.text, tr: p.tr, srcLang: p.srcLang });
  }

  let noiseGated = 0;
  // After 3 lines flagged as echo, say once what fixes it: headphones.
  let echoLines = 0;
  const noteEchoLine = (verdict) => {
    echoLines += 1;
    diag("echo flagged", { reason: verdict.reason, similarity: Math.round(verdict.similarity * 100) / 100, total: echoLines });
    if (echoLines >= ECHO_HINT_AFTER && !state.headphonesHint) set({ headphonesHint: true });
  };
  function onFinal(f) {
    lastResultPerf = nowPerf();
    lastRecognizerEventPerf = lastResultPerf;
    const firstPartialAgo = sentenceFirstPartialPerf === null ? null : Math.round(lastResultPerf - sentenceFirstPartialPerf);
    sentenceFirstPartialPerf = null;
    const tier = confidenceTier(f.confidence, thresholds);
    if (typeof f.confidence === "number") { const b = languageBase(f.srcLang); keep(confBy[b === "en" || b === "hi" || b === "es" ? b : "other"], f.confidence); }
    if (tier === "unclear" && f.durationMs > 0 && f.durationMs < NOISE_MAX_MS) {
      noiseGated += 1;
      uploader.addLine({ original: f.text, translations: f.tr, sourceLang: f.srcLang, languageSource: "auto", confidence: f.confidence, flags: { suspectedEcho: false, languageNotInList: state.unsupportedSpeech }, durationMs: f.durationMs });
      diag("noise gate: short unsure fragment saved, not sent or shown", { spokenMs: f.durationMs, confidence: f.confidence, chars: String(f.text || "").length, total: noiseGated });
      return;
    }
    if (features.secondOpinion !== true) { deliverFinal(f, { firstPartialAgo }); return; }
    // TRANSCRIPT_SECOND_OPINION: an unsure or Hinglish sentence waits (at most SO_WAIT_MS) for the same audio recognized in the other language
    // of the call; a sentence behind it waits its turn, so the order never changes.
    closeNoMatchStretch();
    const so = secondOpinionFor(f, tier);
    if (!so && tier === "normal" && lockWeight(f.text, f.durationMs).qualifies) soRun = { locale: "", n: 0 }; // a confident sentence in the main language
    if (!so && !held.length) { deliverFinal(f, { firstPartialAgo }); return; }
    const item = { f, id: captionSender.reserve(), firstPartialAgo, done: !so };
    held.push(item);
    if (so) askSecondOpinion(item, so);
    else releaseHeld();
  }

  // ---- TRANSCRIPT_SECOND_OPINION ------------------------------------------------------------------------------------------------------
  // The sentence's own audio (kept 30 s) recognized ONCE more, in the other language of this call: an English doctor's Hindi sentence that
  // the English model heard as unsure English (or Hinglish), a Hindi patient's English sentence, or loud speech that gave no result at all.
  // The clearly better result is kept (at most SO_WAIT_MS extra); 2 confident sentences in a row in the other language switch the main one.
  const held = []; // finished sentences waiting, in order: { f, id, firstPartialAgo, done, noMatch?, extraCheck? }
  const soTimes = [];
  let soRun = { locale: "", n: 0 }; // confident second opinions in a row, in this language
  // The other language of this call (never one nobody picked): what I hear, what the other person hears, the languages picked in this
  // call, English, the first that is not the one heard.
  function otherCallLocale(heardLocale) {
    const heard = languageBase(heardLocale);
    const bases = [];
    const add = (b) => { if (b && b !== NONE && !bases.includes(b) && canTranscribeLanguage(b)) bases.push(b); };
    if (state.readLang !== NONE) add(languageBase(state.readLang));
    if (state.peerReadLang && state.peerReadLang !== NONE) add(languageBase(state.peerReadLang));
    for (const b of pickedBases) add(b);
    add("en");
    const b = bases.find((x) => x !== heard);
    const locale = b ? speakLocale(b) : null;
    return locale && isTranscribableLocale(locale) ? locale : null;
  }
  // -> { reason, locale } when this finished sentence (or this not-understood speech) should get a second opinion; null otherwise.
  function secondOpinionFor(f, tier, { noMatch = false } = {}) {
    if (stopped || !recognizer || !f.clip || !f.clip.length) return null;
    let reason = null;
    if (noMatch) reason = recognizer.mode() === "fixed" ? "no_result" : null; // (detection already listens for every language of the call)
    else if (tier === "unclear" || tier === "low") reason = tier;
    else if (features.hinglish === true && languageBase(f.srcLang) === "en" && hinglishScore(f.text).hinglish) reason = "hinglish";
    if (!reason) return null;
    if (!noMatch && echo.check({ text: f.text, confidence: f.confidence, durationMs: f.durationMs }).echo) return null; // our own voice
    const heard = noMatch ? (recognizer.current() || {}).locale : f.srcLang;
    const locale = otherCallLocale(heard);
    if (!locale) return null;
    const t = nowPerf();
    while (soTimes.length && t - soTimes[0] > 60000) soTimes.shift();
    if (soTimes.length >= SO_MAX_PER_MIN) { diag("second opinion skipped (too many this minute)", { reason }); return null; }
    soTimes.push(t);
    return { reason, locale };
  }
  function askSecondOpinion(item, so) {
    health.bump("soTry");
    const startedPerf = nowPerf();
    let finished = false;
    let attempt = 0; // 1 = the other language, 2 = Hindi again (no result, and the English reading was Hinglish)
    const finish = (res, late, n, locale) => {
      if (finished || (!late && n !== attempt)) return;
      let next = null;
      try { next = decideSecondOpinion(item, { ...so, locale, retry: n === 2 }, res, late, Math.round(nowPerf() - startedPerf)); } catch { /* the first result stands */ }
      if (next === "retry_hindi") {
        const left = SO_WAIT_MS - (nowPerf() - startedPerf);
        if (left >= SO_RETRY_MIN_MS && isTranscribableLocale(HINDI_RETRY_LOCALE)) { health.bump("soRetryHi"); ask(HINDI_RETRY_LOCALE, Math.round(left)); return; } // the same 3 s in total
        if (item.noMatch) item.drop = true;
      }
      finished = true;
      clearTimer(timer);
      item.done = true;
      releaseHeld();
    };
    const ask = (locale, ms) => {
      const n = ++attempt;
      Promise.resolve(recognizer.recognizeClip({ clip: item.f.clip, locale, targets: recognizer.targets(), timeoutMs: ms }))
        .then((res) => finish(res, false, n, locale), () => finish(null, false, n, locale));
    };
    const timer = setTimer(() => finish(null, true, attempt, so.locale), SO_WAIT_MS);
    ask(so.locale, SO_WAIT_MS);
  }
  // -> "retry_hindi" when Hindi should be tried once more (else nothing: the item is decided)
  function decideSecondOpinion(item, so, res, late, tookMs) {
    const o = item.f;
    if (late) { health.bump("soLate"); diag("second opinion too late: the first result is kept", { reason: so.reason, tryLocale: so.locale, tookMs }); if (item.noMatch) item.drop = true; return; }
    // the decision itself is shared with the measuring tool (secondOpinion.js): the 0.15 margin, every translation present, confident
    const outcome = soDecision({ first: item.noMatch ? null : o, second: res, reason: item.noMatch ? "no_result" : so.reason, targets: recognizer.targets(), thresholds });
    diag("second opinion", { reason: so.reason, heard: item.noMatch ? null : o.srcLang, heardConf: item.noMatch ? null : o.confidence, tryLocale: so.locale, tryConf: res ? res.confidence : null, outcome, tookMs, retry: so.retry === true });
    if (outcome === "hinglish") {
      // Hindi in Latin letters from the English model: the speech IS Hindi. Never used, never toward English; the first reading stands.
      health.bump("soHing");
      if (soRun.locale && languageBase(soRun.locale) === "en") soRun = { locale: "", n: 0 };
      if (retryInHindi(outcome, item.noMatch ? "no_result" : so.reason) && !so.retry) return "retry_hindi";
      if (item.noMatch) item.drop = true;
      return null;
    }
    if (outcome === "won") {
      health.bump("soWon");
      item.f = { text: res.text, tr: res.tr, srcLang: res.srcLang, confidence: res.confidence, durationMs: o.durationMs || res.durationMs };
      item.secondOpinion = true;
      if (!so.retry && lockWeight(res.text, item.f.durationMs).qualifies) { // (Hindi again after no result: the main language, nothing to count)
        soRun = soRun.locale === res.srcLang ? { locale: res.srcLang, n: soRun.n + 1 } : { locale: res.srcLang, n: 1 };
        if (soRun.n >= SO_SWITCH_RUN) switchMainLanguage(res.srcLang);
      }
      return;
    }
    if (item.noMatch) { item.drop = true; return; }
    if (outcome === "disagrees") { item.disagrees = true; health.bump("soDis"); } // both readings are plausible: TRANSCRIPT_WRONG_LANGUAGE_CHECK shows it with "check"
  }
  // 2 confident sentences in a row in the other language: that is the language this person speaks now.
  function switchMainLanguage(locale) {
    soRun = { locale: "", n: 0 };
    health.bump("langSw");
    const from = recognizer ? (recognizer.current() || {}).locale || null : null;
    diag("main language switched", { from, to: locale, why: "2 confident sentences in a row in the other language" });
    if (expectedLocale()) {
      mainOverride = languageBase(locale) === languageBase(expectedLocale()) ? "" : locale;
      relisten("2 confident sentences in the other language");
    } else if (!(state.speakLang !== NONE && !state.fellBackToDetection)) lockLanguage(locale, "2 confident second opinions in this language");
  }
  // The sentences at the front that are decided go out, in order.
  function releaseHeld() {
    while (held.length && held[0].done) {
      const it = held.shift();
      if (it.drop) continue;
      // one sentence that fails here must never hold back the ones behind it
      try {
        if (it.noMatch) deliverFinal(it.f, { id: it.id, firstPartialAgo: null });
        else deliverFinal(it.f, { id: it.id, firstPartialAgo: it.firstPartialAgo, disagrees: it.disagrees === true });
      } catch { diag("a held sentence could not be delivered", { noMatch: Boolean(it.noMatch) }); }
    }
  }
  // Leaving: whatever still waits is delivered as it is (the first result), so nothing is lost.
  function releaseAllHeld() {
    for (const it of held) { if (!it.done && it.noMatch) it.drop = true; it.done = true; }
    releaseHeld();
  }

  // A finished sentence of mine, decided: saved, shown, sent.
  function deliverFinal(f, { id = null, firstPartialAgo = null, disagrees = false } = {}) {
    const tier = confidenceTier(f.confidence, thresholds);
    closeNoMatchStretch(); // words came out again
    noMatchStatusUntil = 0;
    if (tier === "unclear") speakNoteUntil = now() + SPEAK_NOTE_MS; // "Not understood - please repeat"
    const verdict = echo.check({ text: f.text, confidence: f.confidence, durationMs: f.durationMs });
    const unsupported = state.unsupportedSpeech;
    // declared = the language the person picked; in pair mode a sentence heard as the OTHER language of the pair was found by the recognizer: auto
    const picked = state.speakLang !== NONE && canTranscribeLanguage(state.speakLang) && !state.fellBackToDetection;
    const languageSource = picked && !(pairInUse && languageBase(f.srcLang) !== languageBase(speakLocale(state.speakLang))) ? "declared" : "auto";

    // TRANSCRIPT_DOSE_SAFETY: a sentence about medicine whose translation may be wrong (low confidence, a drug, number, unit or frequency
    // that differs) is marked: the other side shows it with "check" and never speaks it, and the saved line carries the flag.
    let doseCheck = false;
    // TRANSCRIPT_HINGLISH: Hindi in Latin letters (or mixed) heard by the English model is not English: its translation is unreliable, so
    // it is shown with "check" (never spoken), saved with flags.hinglish, and it counts as Hindi for the language lock.
    // (the same mark as the measuring tool's: secondOpinion.js hinglishMark, a Hinglish sentence of 3+ words is shown with check)
    const hinglish = features.hinglish === true && isTranscribableLocale(HINGLISH_LOCALE) ? hinglishMark(f.text, f.srcLang) : null;
    const hinglishLine = Boolean(hinglish && hinglish.line);
    const hinglishCheck = Boolean(hinglish && hinglish.check);
    if (hinglishLine) diag("hinglish: Hindi heard as English", { words: hinglish.words, markers: hinglish.markers, shownWithCheck: hinglishCheck });
    if (features.doseSafety === true) {
      const reasons = new Set();
      const others = Object.entries(f.tr || {}).filter(([lang, v]) => languageBase(lang) !== languageBase(f.srcLang) && typeof v === "string" && v.trim());
      const results = others.length ? others.map(([, v]) => checkDoseTranslation({ source: f.text, translation: v, confidence: f.confidence })) : [checkDoseTranslation({ source: f.text, confidence: f.confidence })];
      for (const r of results) if (r.relevant && !r.ok) { doseCheck = true; r.reasons.forEach((x) => reasons.add(x)); }
      if (doseCheck) diag("dose check: marked, not spoken on the other side", { side: "speaker", reasons: [...reasons] });
    }
    // TRANSCRIPT_WRONG_LANGUAGE_CHECK: never read out the wrong language. Heard as the LISTENER's own language but unsure (low): probably my
    // other language forced into theirs, which their device would read out untranslated. Or the second opinion found a plausible reading in
    // the other language too. Either way: shown with "check" on the other side, never spoken.
    const sameAsListener = state.peerReadLang !== NONE && Boolean(f.srcLang) && languageBase(f.srcLang) === languageBase(state.peerReadLang);
    const langCheck = features.wrongLanguageCheck === true && ((sameAsListener && tier === "low") || disagrees);
    if (langCheck) { health.bump("chkLang"); diag("wrong-language check: marked, not spoken on the other side", { why: disagrees ? "second_opinion_disagrees" : "listener_language_low", srcLang: f.srcLang, confidence: f.confidence }); }
    // Always saved, flags and all (the transcript is our proof). Echo and unclear lines are saved but never shown live or sent on.
    const lineFlags = { suspectedEcho: verdict.echo, languageNotInList: unsupported, ...(doseCheck ? { doseCheck: true } : {}), ...(hinglishCheck ? { hinglish: true } : {}) };
    const lineId = uploader.addLine({
      // reliable mode: the saved line carries the caption's id, so the other side can tell a backfilled line it already has
      ...(reliable && !verdict.echo ? { clientId: `cap-${id || captionSender.nextId()}` } : {}),
      original: f.text,
      translations: f.tr,
      sourceLang: f.srcLang,
      languageSource,
      confidence: f.confidence,
      flags: lineFlags,
      durationMs: f.durationMs,
    });
    const entryId = `me-${nowPerf()}`;
    addTranscript({ who: "me", from: role === "doctor" ? "doctor" : "patient", id: entryId, final: true, text: f.text, tr: f.tr, srcLang: f.srcLang, conf: f.confidence, tier, at: now(), flags: { echo: verdict.echo }, check: doseCheck || hinglishCheck || langCheck });

    if (verdict.echo) { breaker.record(); noteEchoLine(verdict); return; }
    // Always sent (echo excepted). An unclear sentence is not shown or spoken on the other side, but its arrival tells that device that a
    // sentence was not translated, so the real voice is not left muted.
    const captionId = captionSender.final({ text: f.text, tr: f.tr, srcLang: f.srcLang, confidence: f.confidence, chk: doseCheck || hinglishCheck || langCheck, ...(langCheck && !doseCheck && !hinglishCheck ? { cw: "lang" } : {}) }, id);
    if (Array.isArray(f.missing) && f.missing.length) handleMissingTargets(f, captionId, { chk: doseCheck || hinglishCheck || langCheck, cw: langCheck && !doseCheck && !hinglishCheck ? "lang" : null, lineId, lineFlags, entryId });
    // the other device speaks my translations (never the entry in the language I spoke: that is just my own words)
    if (f.tr && typeof f.tr === "object") for (const [lang, v] of Object.entries(f.tr)) if (languageBase(lang) !== languageBase(f.srcLang)) echo.noteReference(v);
    if (pipeline) { const ms = pipeline.msSinceLoud(speakingLevel()); if (ms !== null) keep(stage.end, ms); } // I stopped speaking -> the final
    diag("timing: my sentence", {
      stoppedToFinalMs: pipeline ? pipeline.msSinceLoud(speakingLevel()) : null, // I stopped speaking -> the finished sentence was sent (null = more than 5 s)
      firstPartialToFinalMs: firstPartialAgo,
      spokenMs: f.durationMs,
      silenceSettingMs: Number.isInteger(config.segmentationSilenceMs) ? config.segmentationSilenceMs : null,
    });
    diag("caption sent", { srcLang: f.srcLang, confidence: f.confidence, translationsSent: Object.keys(f.tr || {}), recognizerTargets: recognizer ? recognizer.targets() : [] });

    // The wrong-language safety net (only when a language was picked): nonsense with low confidence means the pick does not match
    // what is spoken, so listen with detection instead, at the next pause.
    let relocked = false;
    // TRANSCRIPT_EXPECTED_LANGUAGE: listening for the expected language by choice: no lock, unlock or fall-back to detection here (a
    // sentence in the other language is found by the second opinion, which also switches the main language)
    const expectedListening = Boolean(mainLocale());
    if (expectedListening) {
      // nothing here
    } else if (features.hinglish === true && state.lockedLang && languageBase(state.lockedLang) === "en" && lockWeight(f.text, f.durationMs).qualifies) {
      // TRANSCRIPT_HINGLISH: locked on English but the person speaks Hindi: 2 Hinglish sentences in a row relock to Hindi
      hinglishRun = hinglishLine ? hinglishRun + 1 : 0;
      if (hinglishRun >= HINGLISH_RELOCK) { hinglishRun = 0; lockLanguage(HINGLISH_LOCALE, "2 Hinglish sentences heard as English"); relocked = true; }
    }
    if (relocked || expectedListening) {
      // locked on Hindi now, or listening for the expected language: nothing else to check
    } else if (state.lockedLang && features.stickyLanguage === true) {
      // TRANSCRIPT_STICKY_LANGUAGE: short sentences (fewer than 4 words: "haan", "ok", "theek hai") keep the locked language and never count;
      // only 2 qualifying sentences IN A ROW that are low, unclear or empty unlock it (strong evidence, not 2 of 3).
      if (lockWeight(f.text, f.durationMs).qualifies) {
        const bad = !String(f.text || "").trim() || tier === "unclear" || (typeof f.confidence === "number" && f.confidence < thresholds.lowBelow);
        badRun = bad ? badRun + 1 : 0;
        if (badRun >= UNLOCK_BAD_RUN) unlockLanguage("2 sentences in a row low, unclear or empty");
      }
    } else if (state.lockedLang) {
      // Locked: unlock when 2 of my last 3 sentences are low or unclear.
      lockMisses.push(typeof f.confidence === "number" && f.confidence < thresholds.lowBelow);
      while (lockMisses.length > 3) lockMisses.shift();
      const bad = !String(f.text || "").trim() || tier === "unclear";
      badRun = bad ? badRun + 1 : 0;
      if (badRun >= UNLOCK_BAD_RUN) unlockLanguage("2 sentences in a row unclear or empty");
      else if (lockMisses.filter(Boolean).length >= 2) unlockLanguage("low confidence in 2 of 3 sentences");
    } else if (recognizer.mode() === "fixed" || pairInUse) {
      // one fixed language, or the picked language + English: two low-confidence sentences in the last three = neither fits: detect (and say so)
      recentConfidences.push(f.confidence);
      if (safetyNetTriggered(recentConfidences)) fallBackToDetection();
    } else if (maybeLockLanguage(hinglishLine ? { ...f, srcLang: HINGLISH_LOCALE } : f)) {
      // locked on a language: nothing else to check
    } else if (typeof f.confidence === "number") {
      // Detection: a low-confidence sentence "heard" as the listener's own language (or mine) is probably another language forced into it.
      if (detectExcluded.length === 0) {
        recentSuspect.push(f.confidence < thresholds.lowBelow && ownBases().has(languageBase(f.srcLang)));
        while (recentSuspect.length > 3) recentSuspect.shift();
        if (recentSuspect.filter(Boolean).length >= SUSPECT_TRIGGER) rotateDetection("low confidence in the listener's language", languageBase(f.srcLang));
      } else {
        garbageRun = f.confidence < thresholds.unclearBelow ? garbageRun + 1 : 0;
        if (garbageRun >= GARBAGE_TRIGGER) rotateDetection("the second opinion was unclear too");
      }
    }
  }

  // ---- the socket -------------------------------------------------------------------------------------------------------
  function listen(event, handler) {
    socket.on(event, handler);
    offSocket.push(() => socket.off(event, handler));
  }
  function handleIncomingStatus(msg) {
    if (!mine(msg) || stopped || typeof msg.status !== "string") return;
    lastPeerSignalAt = now(); // any status, a heartbeat included, is a sign of life
    if (msg.status === "no_match") { // the other person is clearly speaking but nothing was understood: that sentence is lost
      didntCatchUntil = now() + UNCLEAR_HOLD_MS; // only the message: the real voice is NOT given back
    } else {
      peerStatus = msg.status;
    }
    refreshGuard();
  }
  const mine = (msg) => msg && typeof msg === "object" && String(msg.appointmentId) === String(appointmentId);

  function handleIncomingLang(msg) {
    if (!mine(msg) || typeof msg.lang !== "string") return;
    set({ peerReadLang: msg.lang });
    if (msg.lang !== NONE && canTranscribeLanguage(msg.lang) && !pickedBases.has(languageBase(msg.lang))) {
      pickedBases.add(languageBase(msg.lang)); // a language of this call: detection (nothing picked by me) may now listen for it
      if (expectedOn && !mainLocale()) relisten("the other person picked a language");
    }
    // an English speaker's second language is the one the listener reads: when that changes, listen for the new pair (at the next pause)
    if (recognizer && config.languageId === "pair" && state.speakLang !== NONE && languageBase(state.speakLang) === "en" && !state.fellBackToDetection) {
      const next = recognitionConfig(), cur = recognizer.current();
      if (cur && JSON.stringify([next.mode, next.locale, next.candidates]) !== JSON.stringify([cur.mode, cur.locale, cur.candidates])) recognizer.requestRestart(next);
    }
    if (recognizer) {
      const before = recognizer.targets();
      const targetsNow = recognizer.setTargets(targetsFor(msg.lang)); // on the RUNNING recognizer: no restart
      diag("listener language received", { listenerHears: msg.lang, targetsNow });
      // TRANSCRIPT_TARGET_CHECK: a target added to a running session may not take effect: a new session with it starts at the next pause
      if (features.targetCheck === true && targetsNow.some((x) => !before.includes(x)) && recognizer.swapSession()) diag("recognizer session swapped for the new target", { targetsNow });
    }
    else diag("listener language received before the recognizer was up", { listenerHears: msg.lang });
  }
  function handleIncomingCaption(msg) {
    if (!mine(msg) || stopped) return;
    if (reliable && typeof msg.id === "string") {
      if (msg.final === true) {
        try { socket.emit("caption-ack", { appointmentId, ids: [msg.id] }); } catch { /* the sender will send it again */ }
        if (seenFinals.has(msg.id)) { health.duplicateDropped(); return; } // a resend of a sentence already shown and spoken
        seenFinals.add(msg.id);
      } else if (seenFinals.has(msg.id)) return; // a late partial of a sentence that is already finished
    }
    try { health.captionReceived({ final: msg.final === true }); } catch { /* counting only */ }
    if (msg.final === true && !msg.re && state.readLang !== NONE) health.bump("nsFinal"); // finished sentences meant to be spoken here
    lastCaptionAt = now();
    lastPeerSignalAt = lastCaptionAt;
    // Per sentence: what language did they just speak? Same as mine = real voice, different = muted and translated (see realVoiceGuard).
    if (typeof msg.srcLang === "string" && msg.srcLang && msg.srcLang !== state.peerSpeechLang) set({ peerSpeechLang: msg.srcLang }); // for the doctor's banner
    // what the other person said (and what their device may be speaking) can also reach my microphone: remember it for the echo check
    if (msg.text) echo.noteReference(msg.text);
    if (msg.tr && typeof msg.tr === "object") for (const v of Object.values(msg.tr)) echo.noteReference(v);
    receiver.handle(msg);
  }

  // ---- public ----------------------------------------------------------------------------------------------------------
  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    getState: () => state,

    // Creates the audio context. Must be called from a tap (the LANGUAGE button, START...) so the browser lets sound play later.
    unlockAudio() {
      try {
        if (!ctx) ctx = createAudioContext();
        if (ctx && ctx.resume) Promise.resolve(ctx.resume()).catch(() => {});
      } catch { /* no audio available: subtitles still work */ }
    },

    async start() {
      if (started || stopped) return;
      started = true;
      healthStartedAt = now();
      healthTimer = setTimer(healthTick, HEALTH_EVERY_MS);
      try {
        noticeSender.start();
        set({ phase: "running", notice: "sending" });
        listen("lang-changed", handleIncomingLang);
        listen("caption", handleIncomingCaption);
        listen("tr-status", handleIncomingStatus);
        listen("peer-joined", () => syncLanguages("peer joined"));
        // Watched for the health line only (counts and codes): the socket dropping and coming back, and this feature's refused events.
        listen("connect", () => { const r = health.socketConnected(); if (r) diag("socket reconnected", { offlineMs: r.offlineMs }); });
        listen("disconnect", (reason) => {
          diag("socket disconnected", { reason: health.socketDisconnected(reason) });
          lastDownAt = now();
          if (reliable) outbox.pause();
        });
        if (reliable) listen("caption-ack", (msg) => { if (mine(msg) && Array.isArray(msg.ids)) outbox.ack(msg.ids); });
        listen("signaling-error", (info) => {
          const event = info && typeof info.event === "string" ? info.event : "";
          const code = info && typeof info.code === "string" && /^[a-z_]{1,40}$/.test(info.code) ? info.code : "other";
          if (health.rejected(event, code)) diag("translation event refused by the server", { event, code, room: health.roomState() });
        });
        if (doc && typeof doc.addEventListener === "function" && (features.backgroundPause === true || features.wakeLock === true)) {
          doc.addEventListener("visibilitychange", onVisibilityChange);
          offSocket.push(() => doc.removeEventListener("visibilitychange", onVisibilityChange));
        }
        holdWakeLock("call started");
        listen("lang-request", (msg) => { if (mine(msg) && !stopped) { announcer.resend(); diag("language asked for: sent again", { iHear: state.readLang }); } });
        // NOT on "connect" / the socket's "reconnect": the server refuses these until the room is joined again (not_in_room).
        // The server answers a confirmed join with "peer-joined" whenever the other person is there, and that resends them.
        // What I hear NOW (a language picked before the engine started is kept): announcing "none" here wiped a pick made earlier, and the other
        // person's browser then translated for nobody ("Patient: not chosen yet", the doctor's speech never reached the patient).
        announcer.announce(state.readLang);
        syncLanguages("started", { atStart: true }); // the language was just announced: only the request is new
        // Always on: the engine starts without any tap, so the browser may keep the audio context suspended (iPhone always, others until the
        // page has been used). The first tap or key press anywhere on the page lets it run; until then the stall check records the gap.
        if (terms && doc && typeof doc.addEventListener === "function") {
          const unlock = () => { if (!ctx || ctx.state !== "running") api.unlockAudio(); };
          const kinds = ["pointerdown", "keydown", "touchend"];
          kinds.forEach((k) => doc.addEventListener(k, unlock, { passive: true }));
          offSocket.push(() => kinds.forEach((k) => doc.removeEventListener(k, unlock)));
        }

        try {
          sdk = await loadSdk();
        } catch {
          downSince = nowPerf();
          set({ phase: "unavailable", recognizerStatus: "unavailable" });
          return; // the call goes on without live captions; the notice and the gap are still recorded
        }
        if (stopped) return;
        if (!ctx) api.unlockAudio();

        tokens = createTokenManager({
          fetchToken: async () => (await http.get("/api/speech-token", { params: { appointmentId } })).data,
          onToken: ({ token }) => {
            if (state.translationPaused === "retrying") setPaused(null, "a token came");
            if (recognizer) recognizer.updateToken(token);
            if (synth) synth.authorizationToken = token;
            try {
              health.tokenApplied({ recognizer: Boolean(recognizer), synth: Boolean(synth) });
              diag("token applied", { recognizer: Boolean(recognizer), synth: Boolean(synth), expiresInMs: tokens ? tokens.stats().expiresInMs : -1 });
            } catch { /* diagnostics only */ }
          },
          onRefreshError: ({ status, code }) => {
            if (status === 403 || status === 429) diag("speech token refused", { status, code: code || "none" });
            // TRANSCRIPT_TOKEN_RETRY: no usable token and the server said "not now": say so, keep the real voice, try again by itself
            if (features.tokenRetry === true && (status === 429 || status >= 500 || status === 0) && tokens && !tokens.hasUsableToken()) setPaused("retrying", `token ${status || "offline"}`);
          },
          retryRefusals: features.tokenRetry === true,
          ...(features.tokenEarlyRefresh === true ? { refreshBeforeMs: 2 * 60 * 1000 } : {}),
          now, setTimer, clearTimer, random,
        });

        pipeline = createMicPipeline({ ctx, stream: getLocalStream(), sink: (ab) => { if (sinkFn) sinkFn(ab); }, nowPerf, setTimer, clearTimer, doc, flushOnMute: features.muteFlush === true, onGap: (g) => { addGap(g); if (g.reason !== "muted") { myStall = null; onMicFlowing(); refreshMyStatus(); } }, onStall: ({ reason }) => { myStall = reason; onMicStall(reason); refreshMyStatus(); }, onAudio: () => { if (pulsed) pulsed.pulse(); }, gain: features.quietSpeech === true ? createRecognizerGain({ nowPerf }) : null, farEnd: farEndNow });
        recognizer = createRecognizerController({
          sdk,
          getToken: async (force) => { if (force) await tokens.refresh().catch(() => {}); return tokens.getToken(); },
          attachSink: (fn) => { sinkFn = fn; },
          onPartial, onFinal, onNoMatch,
          onCanceled: (c) => { diag("recognizer cancelled", c); try { health.recognizerCanceled(c); } catch { /* counting only */ } }, // why Azure ended a session (reason, error code, a short technical detail: no words)
          onSessionEnd: (e) => { diag("recognizer session ended", e); try { health.recognizerEnded(); } catch { /* counting only */ } },
          onSessionStarted: () => { try { health.recognizerStarted(); } catch { /* counting only */ } },
          onConnection: (what) => {
            try {
              const t = tokens ? tokens.stats() : null;
              health.azureConnection("recognizer", what === "open", t ? t.ageMs : -1);
              diag(`azure connection ${what === "open" ? "opened" : "closed"}`, { kind: "recognizer", tokenAgeMs: t ? t.ageMs : -1, tokenLeftMs: t ? t.expiresInMs : -1, tokenRefreshes: t ? t.refreshes : 0 });
            } catch { /* diagnostics only */ }
          }, // what a session produced before it ended: partials / finals / no-match counts, how long it lived, why it ended
          onSessionConfig: (c) => { const en = englishChoice({ browserLanguages, profileCountry, timeZone }); diag("recognizer listening", { mode: c.mode, locale: c.locale, candidates: c.candidates, targets: c.targets, english: en.locale, englishWhy: en.why, profileCountry: profileCountryCode(profileCountry) }); },
          onStatus: (status) => { if (status === "running") recognizerRunningSince = nowPerf(); set({ recognizerStatus: status, reconnecting: status === "reconnecting" }); refreshMyStatus(); },
          onGap: addGap,
          nowPerf, setTimer, clearTimer, random,
          isUnavailable: () => tokens.isPermanentlyFailed(),
          freshTokenOnAuthError: features.tokenEarlyRefresh === true,
          phrases: features.phraseList === true ? medicalPhraseList() : null,
          reuseTokenOnRetry: features.tokenRetry === true,
          checkTargets: true, // always checked and logged; the swap and the second translation only with TRANSCRIPT_TARGET_CHECK
          keepClips: features.targetCheck === true || features.secondOpinion === true,
          clipFinals: features.secondOpinion === true, // TRANSCRIPT_SECOND_OPINION: every final carries its own audio
          segmentationSilenceMs: Number.isInteger(config.segmentationSilenceMs) ? config.segmentationSilenceMs : null,
        });

        statusReady = true;
        if (!callConnected && goneSince === null) goneSince = now(); // the other person has not come yet
        if (guardTimer === null) guardTimer = setTimer(guardTick, TICK_MS);
        pipeline.start();
        pipeline.setMuted(state.muted);
        await recognizer.start(recognitionConfig());
        if (stopped) return;
      } catch {
        set({ phase: "unavailable" });
      }
    },

    // The LANGUAGE button. "none" = Real voice (no translation): the default.
    // "Your language": one choice for both what I speak and what I hear. The advanced setReadLanguage() can still hear another language.
    setMyLanguage(code) {
      if (terms) { api.setReadLanguage(code, "language panel"); return; } // terms: only what I HEAR; what I speak is detected
      api.setSpeakLanguage(code);
      api.setReadLanguage(code, "your language");
    },
    setReadLanguage(code, source = "language panel") {
      const lang = code === NONE || getLanguage(code) ? code : NONE;
      if (lang === state.readLang) return;
      set({ readLang: lang, subtitle: lang === NONE ? null : state.subtitle });
      if (lang === NONE) voiceQueue.clear();
      announcer.announce(lang);
      diag("I hear", { language: lang, source });
      if (lang !== NONE) warmVoice("language picked");
      if (lang !== NONE && tokens && tokens.resetServerFailures()) { tokens.refresh().catch(() => {}); set({}); } // picking a language again = try once more
      if (lang !== NONE) pickedBases.add(languageBase(lang)); // a language of this call
      if (expectedOn) {
        // TRANSCRIPT_EXPECTED_LANGUAGE: what I hear is what I am expected to speak: my recognizer listens for it (at the next pause)
        mainOverride = "";
        diag("expected language", { locale: expectedLocale(), why: "language picked to hear" });
        relisten("my language picked");
      }
      // (without TRANSCRIPT_EXPECTED_LANGUAGE what I HEAR does not change what I speak: my own recognizer is left alone)
    },

    // The one-tap question at the start ("Which language will you speak?") or the panel: what I SPEAK. "none" = not said (detected automatically).
    setSpeakLanguage(code) {
      if (terms) return; // nobody picks a speaking language in terms mode: it is always detected
      const lang = code === NONE || getLanguage(code) ? code : NONE;
      const unsupported = lang !== NONE && !canTranscribeLanguage(lang);
      recentConfidences.length = 0;
      set({ speakLang: lang, speakAsked: true, unsupportedSpeech: unsupported, fellBackToDetection: false, lockedLang: "" });
      lockHistory.length = 0; lockMisses.length = 0;
      diag(lang === NONE ? "speaking language not given (detected automatically)" : "language locked", { locale: lang === NONE ? null : speakLocale(lang), why: "the person said so" });
      if (recognizer) recognizer.requestRestart(recognitionConfig()); // applied at the next pause, never mid-sentence
    },

    setSubtitlesEnabled(on) {
      const value = Boolean(on);
      clearTimer(subtitleTimer);
      set({ subtitlesEnabled: value, subtitle: value ? state.subtitle : null });
    },

    setVoiceEnabled(on) {
      const value = Boolean(on);
      if (value && state.voiceBreakerTripped) breaker.reset();
      voiceQueue.setEnabled(value);
      set({ voiceEnabled: value, voiceBreakerTripped: value ? false : state.voiceBreakerTripped });
    },

    // The call's own MUTE state, passed on as it is. This engine never mutes or unmutes anyone.
    setMuted(on) {
      set({ muted: Boolean(on) });
      if (pipeline) pipeline.setMuted(on);
    },

    // Called from the middle of the call's own media setup, so it never throws.
    swapMicStream(stream) { try { if (pipeline) pipeline.swapStream(stream); } catch { /* the call goes on; the stall detector reports it */ } },
    // The call screen tells whether the call itself is connected: the heartbeat and the "nothing is arriving" check only run then.
    setCallConnected(on) {
      const value = Boolean(on);
      if (value === callConnected) return;
      callConnected = value;
      goneSince = value ? null : now();
      if (value) restartAfterPeerGone();
      silenceBase = null; peerSilent = false; lastHeartbeatAt = -Infinity;
      refreshGuard();
    },
    dismissHint() { set({ hint: null }); },
    onPeerJoined() { syncLanguages("peer joined (call page)"); },
    onSocketReconnected() { /* nothing to send yet: the room join is not confirmed; the "peer-joined" that follows it resends */ },
    // The call page's room join was confirmed by the server: logged with how long it took after the socket came back (health line only).
    onRoomJoined() {
      let rejoined = null;
      try { rejoined = health.roomJoined(); if (rejoined) diag("socket: room re-join confirmed", { rejoinMs: rejoined.rejoinMs }); } catch { /* diagnostics only */ }
      if (!reliable || stopped) return;
      const held = outbox.stats().pending;
      outbox.resume(); // the captions that waited go out now, in order
      if (rejoined || held) { announcer.resend(); if (statusReady) statusAnnouncer.heartbeat(); }
      if (rejoined && lastDownAt !== null && features.backfill === true) {
        const since = lastDownAt - BACKFILL_LOOKBACK_MS;
        backfill(since, "after re-join");
        setTimer(() => { if (!stopped) backfill(since, "after re-join, second look"); }, BACKFILL_AGAIN_MS);
      }
    },
    handleIncomingCaption,
    handleIncomingLang,

    // Numbers for testing on a real device (never any text).
    diagnostics: () => ({ pipeline: pipeline ? pipeline.stats() : null, uploader: uploader.stats(), recognizerStatus: recognizer ? recognizer.status() : state.recognizerStatus, targets: recognizer ? recognizer.targets() : [], ducker: ducker.status(), noticeAttempts: noticeSender.attempts() }),

    // The page is going away (tab closing, or the app switched away): send the lines that are still waiting, in a way that survives it.
    // The engine keeps running (the page may come back from the back/forward cache).
    flushOnLeave() {
      if (!started || stopped) return Promise.resolve(null);
      emitHealth("leave"); // one last health line from a phone that is going to the background
      releaseAllHeld();
      return uploader.flush({ leaving: true }).catch(() => null);
    },

    async stop() {
      if (!started || stopped) return; // never started (React's development double-mount): nothing to stop, and it can still be started
      releaseAllHeld(); // a sentence still waiting for its second opinion is saved as it was first heard
      emitHealth("stop");
      clearTimer(healthTimer); healthTimer = null;
      stopped = true;
      clearTimer(keepWarmTimer); keepWarmTimer = null; clearTimer(keepWarmCheck); keepWarmCheck = null;
      releaseWakeLock();
      clearTimer(subtitleTimer);
      clearTimer(guardTimer); guardTimer = null;
      closeNoMatchStretch();
      captionSender.stop();
      outbox.stop();
      voiceQueue.clear();
      ducker.restore();
      if (pipeline) pipeline.stop(); // reports an open mute / stall gap
      if (recognizer) recognizer.stop(); // reports an open outage
      if (downSince !== null) addGap({ reason: "recognizer_down", startedPerf: downSince, durationMs: nowPerf() - downSince });
      noticeSender.stop();
      if (tokens) tokens.stop();
      offSocket.forEach((off) => off());
      set({ phase: "stopped", subtitle: null });
      muter.apply(false); meter.release(); // the real voice is never left muted
      // Release what the translated voice used: the sound being played, the synthesizer and the audio context (a browser allows only a few).
      try { if (currentSource) currentSource.stop(); } catch { /* already stopped */ }
      currentSource = null;
      if (synth) { try { synth.close(); } catch { /* already closed */ } }
      if (ctx && typeof ctx.close === "function") { try { Promise.resolve(ctx.close()).catch(() => {}); } catch { /* already closed */ } }
      const result = await uploader.flush(); // everything that is left, now
      uploader.close();
      return result;
    },
  };
  return api;
}
