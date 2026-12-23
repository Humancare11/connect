// Runs the Azure speech recognizer for THIS person's own microphone, for the whole call.
//
//   mode "detect"  continuous language detection among a list of candidate locales (the default: nobody has said what they speak)
//   mode "fixed"   listen for one locale (the person picked a language)
// Either way it also TRANSLATES: the targets are English (the record) plus the language the other person reads, and they are added and
// removed on the RUNNING recognizer, with no restart, whenever the other person changes language.
//
// Rules:
//   • It is never restarted in the middle of a sentence. A change of this person's own language, or the wrong-language safety net,
//     is queued and applied at the next pause (right after a finished sentence, or after 1.5 s of quiet). The new session starts and is
//     given the audio BEFORE the old one is stopped, so nothing is lost in between.
//   • Azure dropping the connection is not the end of the call: status becomes "reconnecting", it retries with backoff (a fresh token
//     first), and the stretch without transcription is reported as a "recognizer_down" gap.
//   • The token is refreshed by the token manager; updateToken() hands the new one to the running recognizer.
//   • Words are only ever passed to the callbacks. Nothing here logs.
import { backoffDelay } from "./backoff.js";

export const IDLE_BEFORE_RESTART_MS = 1500;

export function createRecognizerController({
  sdk,
  getToken, // async (force) => { token, region }
  attachSink, // (write | null) => void: where the microphone audio goes
  onPartial = () => {},
  onFinal = () => {},
  onNoMatch = () => {}, // ({ durationMs }) audio that Azure could not turn into words
  onStatus = () => {},
  onGap = () => {}, // ({ reason: "recognizer_down", startedPerf, durationMs })
  onSessionStarted = () => {},
  onSessionConfig = () => {}, // ({ mode, locale, candidates, targets }) every time a session starts listening: first start, a change, a reconnect
  onCanceled = () => {}, // ({ reason, errorCode, errorName, errorDetails }) Azure ended a session: why (a short technical detail, never any words)
  onSessionEnd = () => {}, // ({ mode, locale, candidates, partials, finals, noMatches, lifeMs, why }) a session ended: what it produced (counts only)
  onConnection = () => {}, // ("open" | "close") the session's connection to Azure opened or closed: diagnostics only, it changes nothing
  phrases = null, // TRANSCRIPT_PHRASE_LIST: words to recognise as written (drug names, doses, units, frequencies); null = none
  nowPerf = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  random = Math.random,
  segmentationSilenceMs = null, // how much silence ends a sentence (null = the Azure default): shorter = the finished sentence arrives sooner
  isUnavailable = () => false, // true once the token manager has been refused for good (no point retrying)
  freshTokenOnAuthError = false, // TRANSCRIPT_TOKEN_EARLY_REFRESH: Azure refused the token (auth error) -> the next try fetches a fresh one at once
  reuseTokenOnRetry = false, // TRANSCRIPT_TOKEN_RETRY: a reconnect uses the still-valid token (no fetch each time); only an auth error forces one
  // TRANSCRIPT_TARGET_CHECK: every final is checked for the translation targets that were asked for. A final that lacks one carries
  // `missing` (the targets it lacks) and `clip` (its own audio, 16 kHz PCM, from the last 30 s kept per session), so the engine can swap in
  // a new session with the right targets and have that sentence translated again (retranslate()).
  checkTargets = false,
  keepClips = false, // keep the last 30 s of audio per session so a sentence can be translated again (TRANSCRIPT_TARGET_CHECK on)
  // TRANSCRIPT_SECOND_OPINION: every final (and every not-understood result) carries `clip`, its own audio, so the engine can have it
  // recognized once more in another language (recognizeClip()). Needs keepClips.
  clipFinals = false,
} = {}) {
  let status = "idle";
  let session = null; // { rec, push }
  let config = null; // { mode, locale, candidates, targets:Set }
  let pendingConfig = null;
  let stopped = false;
  let downSince = null;
  let retryTimer = null;
  let idleTimer = null;
  let attempts = 0;
  let building = null;
  let forceNextToken = false; // the last session ended with an auth error: the next one needs a fresh token
  const targets = new Set();

  // The engine's callbacks run inside the SDK's own events: an error in one must never stop the SDK, lose the restart at the pause or the
  // next sentence. It is swallowed here (the engine reports its own trouble).
  const safely = (fn, arg) => { try { fn(arg); } catch { /* the engine's error, not the recognizer's */ } };

  function setStatus(next) {
    if (status === next) return;
    status = next;
    onStatus(next);
  }

  // ---- reading a result ------------------------------------------------------------------------------------------------------
  function extract(result, cfg) {
    const tr = {};
    try {
      for (const lang of result.translations.languages) tr[String(lang).toLowerCase()] = String(result.translations.get(lang) || "");
    } catch { /* no translations on this result */ }
    let srcLang = "";
    try {
      srcLang = cfg.mode === "detect" ? sdk.AutoDetectSourceLanguageResult.fromResult(result).language || "" : cfg.locale;
    } catch { srcLang = cfg.mode === "fixed" ? cfg.locale : ""; }
    let confidence = null;
    try {
      const c = JSON.parse(result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult)).NBest[0].Confidence;
      if (typeof c === "number" && Number.isFinite(c)) confidence = c;
    } catch { /* no confidence on this result */ }
    return { text: String(result.text || ""), tr, srcLang, confidence, durationMs: Math.round((Number(result.duration) || 0) / 10000), ...(result.offset !== undefined && Number.isFinite(Number(result.offset)) ? { offsetMs: Math.round(Number(result.offset) / 10000) } : {}) };
  }

  // ---- the audio of one sentence (TRANSCRIPT_TARGET_CHECK) ------------------------------------------------------------------------
  const RING_SAMPLES = 30 * 16000; // the last 30 s of this session's audio
  const CLIP_MARGIN_MS = 300;
  function keepAudio(s, ab) {
    const n = Math.floor((ab && ab.byteLength ? ab.byteLength : 0) / 2);
    if (!n) return;
    s.ring.push({ start: s.samples, pcm: new Int16Array(ab.slice(0)) });
    s.samples += n;
    while (s.ring.length && s.samples - (s.ring[0].start + s.ring[0].pcm.length) > RING_SAMPLES) s.ring.shift();
  }
  function clipOf(s, offsetMs, durationMs) {
    if (!s.ring || !Number.isFinite(offsetMs) || !(durationMs > 0)) return null;
    const from = Math.max(0, Math.floor(((offsetMs - CLIP_MARGIN_MS) * 16000) / 1000));
    const to = Math.ceil(((offsetMs + durationMs + CLIP_MARGIN_MS) * 16000) / 1000);
    if (!s.ring.length || s.ring[0].start > from) return null; // that audio is no longer kept
    const out = new Int16Array(Math.max(0, Math.min(to, s.samples) - from));
    for (const c of s.ring) {
      const a = Math.max(from, c.start), b = Math.min(to, c.start + c.pcm.length);
      if (b > a) out.set(c.pcm.subarray(a - c.start, b - c.start), a - from);
    }
    return out.length ? out : null;
  }
  const missingTargets = (tr) => {
    const got = new Set(Object.keys(tr || {}).map((k) => k.toLowerCase()));
    return [...targets].filter((t) => !got.has(String(t).toLowerCase()));
  };

  // ---- building a session -----------------------------------------------------------------------------------------------------
  async function buildSession(cfg, { forceToken = false } = {}) {
    const { token, region } = await getToken(forceToken);
    const sc = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
    sc.outputFormat = sdk.OutputFormat.Detailed; // needed to read the confidence
    if (Number.isInteger(segmentationSilenceMs) && segmentationSilenceMs > 0) sc.setProperty(sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs, String(segmentationSilenceMs));
    for (const t of cfg.targets) sc.addTargetLanguage(t);
    const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
    const audio = sdk.AudioConfig.fromStreamInput(push);
    let rec;
    if (cfg.mode === "detect") {
      sc.setProperty(sdk.PropertyId.SpeechServiceConnection_LanguageIdMode, "Continuous");
      rec = sdk.TranslationRecognizer.FromConfig(sc, sdk.AutoDetectSourceLanguageConfig.fromLanguages(cfg.candidates), audio);
    } else {
      sc.speechRecognitionLanguage = cfg.locale;
      rec = new sdk.TranslationRecognizer(sc, audio);
    }
    const mine = { rec, push, cfg, closed: false, reported: false, stats: { partials: 0, finals: 0, noMatches: 0, startedPerf: nowPerf() }, ring: keepClips ? [] : null, samples: 0 };
    if (Array.isArray(phrases) && phrases.length && sdk.PhraseListGrammar && typeof sdk.PhraseListGrammar.fromRecognizer === "function") {
      try { sdk.PhraseListGrammar.fromRecognizer(rec).addPhrases(phrases); } catch { /* no phrase list in this SDK: recognition works without it */ }
    }
    // Only watches the connection (the SDK opens it itself, and again with the newest token after a drop): when it opens, and when it closes.
    try {
      const conn = sdk.Connection && typeof sdk.Connection.fromRecognizer === "function" ? sdk.Connection.fromRecognizer(rec) : null;
      if (conn) {
        conn.connected = () => { try { onConnection("open"); } catch { /* diagnostics only */ } };
        conn.disconnected = () => { try { onConnection("close"); } catch { /* diagnostics only */ } };
      }
    } catch { /* no connection events in this SDK: nothing to watch */ }
    rec.recognizing = (s, e) => {
      if (session !== mine && !(building && building.target === mine)) return;
      const r = extract(e.result, cfg);
      if (r.text) mine.stats.partials += 1;
      if (r.text) { safely(onPartial, { text: r.text, tr: r.tr, srcLang: r.srcLang }); resetIdle(); }
    };
    rec.recognized = (s, e) => {
      // A session that was just swapped out is still stopping: Azure hands over the end of the sentence it was in the middle of
      // (its last final) before the stop answers. That final is real speech and must not be lost; anything else from it is ignored.
      if (session !== mine && !mine.draining) return;
      const reason = e.result && e.result.reason;
      const offsetOf = (res) => (res && res.offset !== undefined && Number.isFinite(Number(res.offset)) ? Math.round(Number(res.offset) / 10000) : NaN);
      if (reason === sdk.ResultReason.NoMatch) {
        mine.stats.noMatches += 1;
        const durationMs = Math.round((Number(e.result.duration) || 0) / 10000);
        const clip = clipFinals ? clipOf(mine, offsetOf(e.result), durationMs) : null;
        safely(onNoMatch, { durationMs, ...(clip ? { clip } : {}) });
        return;
      }
      // A recognized sentence with no translation (reason RecognizedSpeech) is still a sentence: saved and shown, never dropped silently.
      if (reason !== sdk.ResultReason.TranslatedSpeech && reason !== sdk.ResultReason.RecognizedSpeech) return;
      const r = extract(e.result, cfg);
      if (!r.text.replace(/[\s.,!?]/g, "")) { // "" or "." is not a sentence: speech that was not understood
        const clip = clipFinals ? clipOf(mine, r.offsetMs, r.durationMs) : null;
        safely(onNoMatch, { durationMs: r.durationMs, empty: true, ...(clip ? { clip } : {}) });
        return;
      }
      mine.stats.finals += 1;
      const offsetMs = r.offsetMs;
      delete r.offsetMs; // only used to find the sentence's own audio
      if (checkTargets) {
        const missing = missingTargets(r.tr);
        if (missing.length) { r.missing = missing; r.requested = [...targets]; r.clip = clipOf(mine, offsetMs, r.durationMs); }
      }
      if (clipFinals && r.clip === undefined) r.clip = clipOf(mine, offsetMs, r.durationMs);
      safely(onFinal, r);
      if (session === mine) maybeApplyPending();
    };
    rec.sessionStarted = () => { if (session === mine) { attempts = 0; onSessionStarted(); } };
    rec.canceled = (s, e) => {
      if (mine.closed) return;
      const endOfStream = sdk.CancellationReason && e && e.reason === sdk.CancellationReason.EndOfStream;
      if (endOfStream) return;
      try {
        const code = e && Number.isInteger(e.errorCode) ? e.errorCode : null;
        const names = sdk.CancellationReason ? Object.keys(sdk.CancellationReason).find((k) => sdk.CancellationReason[k] === (e && e.reason)) : "";
        const errorName = code !== null && sdk.CancellationErrorCode ? sdk.CancellationErrorCode[code] || null : null;
        if (freshTokenOnAuthError && (errorName === "AuthenticationFailure" || errorName === "Forbidden")) forceNextToken = true;
        onCanceled({ reason: names || String(e && e.reason), errorCode: code, errorName: code !== null && sdk.CancellationErrorCode ? sdk.CancellationErrorCode[code] || null : null, errorDetails: String((e && e.errorDetails) || "").slice(0, 200) });
      } catch { /* diagnostics must never break the call */ }
      handleFailure(mine);
    };
    await new Promise((resolve, reject) => rec.startContinuousRecognitionAsync(resolve, (err) => reject(new Error(String(err)))));
    return mine;
  }

  // drain: the session is being replaced while the person may be mid-sentence; its last final (handed over while it stops) is still delivered.
  function closeSession(s, { drain = false, why = "closed" } = {}) {
    if (!s || s.closed) return;
    s.closed = true;
    if (!s.reported) {
      s.reported = true;
      try { onSessionEnd({ mode: s.cfg.mode, locale: s.cfg.locale || null, candidates: [...(s.cfg.candidates || [])], partials: s.stats.partials, finals: s.stats.finals, noMatches: s.stats.noMatches, lifeMs: Math.max(0, Math.round(nowPerf() - s.stats.startedPerf)), why }); } catch { /* diagnostics must never break the call */ }
    }
    const done = () => { s.draining = false; try { s.rec.close(); } catch { /* closed */ } };
    if (drain) s.draining = true;
    try { s.rec.stopContinuousRecognitionAsync(done, done); } catch { s.draining = false; /* already stopped */ }
    try { s.push.close(); } catch { /* already closed */ }
  }

  function adoptSession(s) {
    session = s;
    try { onSessionConfig({ mode: s.cfg.mode, locale: s.cfg.locale || null, candidates: [...(s.cfg.candidates || [])], targets: [...(s.cfg.targets || [])] }); } catch { /* diagnostics must never break the call */ }
    attachSink((ab) => { if (s.ring) keepAudio(s, ab); try { s.push.write(ab); } catch { /* the stream was closed under us */ } });
  }

  // ---- failure and reconnect --------------------------------------------------------------------------------------------------
  function handleFailure(failed) {
    if (stopped || session !== failed) return;
    if (downSince === null) downSince = nowPerf();
    attachSink(null);
    session = null;
    closeSession(failed, { why: "failed" });
    setStatus("reconnecting");
    scheduleRetry();
  }

  function scheduleRetry() {
    if (stopped || retryTimer !== null) return;
    const wait = backoffDelay(attempts, { random });
    attempts += 1;
    retryTimer = setTimer(async () => {
      retryTimer = null;
      if (stopped) return;
      try {
        const force = forceNextToken || (!reuseTokenOnRetry && attempts > 1);
        forceNextToken = false;
        const s = await buildSession(config, { forceToken: force });
        if (stopped) { closeSession(s, { why: "stopped" }); return; }
        adoptSession(s);
        if (downSince !== null) {
          onGap({ reason: "recognizer_down", startedPerf: downSince, durationMs: Math.max(0, Math.round(nowPerf() - downSince)) });
          downSince = null;
        }
        setStatus("running");
      } catch {
        if (isUnavailable()) { setStatus("unavailable"); return; }
        scheduleRetry();
      }
    }, wait);
  }

  // ---- restarts only at a pause -----------------------------------------------------------------------------------------------
  function resetIdle() {
    clearTimer(idleTimer);
    idleTimer = null;
    if (pendingConfig) idleTimer = setTimer(() => { idleTimer = null; maybeApplyPending(true); }, IDLE_BEFORE_RESTART_MS);
  }

  async function maybeApplyPending() {
    if (!pendingConfig || stopped || building || status !== "running") return;
    const next = pendingConfig;
    pendingConfig = null;
    clearTimer(idleTimer);
    idleTimer = null;
    building = { target: null };
    try {
      const fresh = await buildSession({ ...next, targets: new Set(targets) });
      building.target = fresh;
      if (stopped) { closeSession(fresh, { why: "stopped" }); return; }
      const old = session;
      config = { ...next, targets: new Set(targets) };
      adoptSession(fresh); // the new session gets the audio first...
      closeSession(old, { drain: true, why: "replaced" }); // ...then the old one is let go (its last, unfinished sentence still comes through)
    } catch {
      pendingConfig = next; // try again at the next pause
    } finally {
      building = null;
    }
  }

  // One sentence of audio, recognized once (a one-shot recognizer for one locale), 1 s of silence after it. -> the raw result or null.
  async function oneShot({ clip, locale, targets: want, timeoutMs }) {
    if (stopped || !clip || !clip.length || !locale) return null;
    let rec = null;
    try {
      const { token, region } = await getToken(false);
      const sc = sdk.SpeechTranslationConfig.fromAuthorizationToken(token, region);
      sc.outputFormat = sdk.OutputFormat.Detailed;
      sc.speechRecognitionLanguage = locale;
      for (const t of want) sc.addTargetLanguage(t);
      const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
      rec = new sdk.TranslationRecognizer(sc, sdk.AudioConfig.fromStreamInput(push));
      if (Array.isArray(phrases) && phrases.length && sdk.PhraseListGrammar) { try { sdk.PhraseListGrammar.fromRecognizer(rec).addPhrases(phrases); } catch { /* without it */ } }
      push.write(clip.slice().buffer);
      push.write(new Int16Array(16000).buffer); // 1 s of silence ends the sentence
      push.close();
      return await new Promise((resolve) => {
        const timer = setTimer(() => resolve(null), timeoutMs);
        try { rec.recognizeOnceAsync((r) => { clearTimer(timer); resolve(r); }, () => { clearTimer(timer); resolve(null); }); } catch { clearTimer(timer); resolve(null); }
      });
    } catch { return null; } finally { try { if (rec) rec.close(); } catch { /* closed */ } }
  }

  return {
    async start({ mode, locale = null, candidates = [], targets: initial = ["en"] } = {}) {
      stopped = false;
      targets.clear();
      for (const t of initial) targets.add(t);
      config = { mode, locale, candidates, targets: new Set(targets) };
      setStatus("starting");
      try {
        const s = await buildSession(config);
        if (stopped) { closeSession(s, { why: "stopped" }); return; }
        adoptSession(s);
        setStatus("running");
      } catch {
        if (isUnavailable()) { setStatus("unavailable"); return; }
        setStatus("reconnecting");
        downSince = nowPerf();
        scheduleRetry();
      }
    },

    // The other person reads a different language now: add / remove translation targets on the RUNNING recognizer. No restart.
    setTargets(list) {
      const want = new Set(list);
      const rec = session && session.rec;
      for (const t of want) if (!targets.has(t)) { targets.add(t); try { if (rec) rec.addTargetLanguage(t); } catch { /* applied at the next session */ } }
      for (const t of [...targets]) if (!want.has(t)) { targets.delete(t); try { if (rec) rec.removeTargetLanguage(t); } catch { /* applied at the next session */ } }
      if (config) config.targets = new Set(targets);
      return [...targets];
    },

    // TRANSCRIPT_TARGET_CHECK: start a new session with the same settings and the current targets at the next pause (the new session
    // gets the audio before the old one is let go, so no speech is lost). Used when a final lacked a target that was asked for.
    swapSession() {
      if (stopped || !config) return false;
      pendingConfig = { mode: config.mode, locale: config.locale, candidates: config.candidates };
      resetIdle();
      return true;
    },

    // TRANSCRIPT_TARGET_CHECK: translate ONE sentence again from its own audio, into the targets it lacked. A one-shot recognizer for the
    // language it was spoken in. -> { tr } or null (no audio, no language, Azure said nothing in time). Costs one short Azure request.
    async retranslate({ clip, srcLang, targets: want, timeoutMs = 8000 } = {}) {
      if (!Array.isArray(want) || !want.length) return null;
      const result = await oneShot({ clip, locale: srcLang, targets: want, timeoutMs });
      if (!result || result.reason !== sdk.ResultReason.TranslatedSpeech) return null;
      const tr = {};
      for (const t of want) { try { const v = result.translations.get(t); if (v) tr[String(t).toLowerCase()] = String(v); } catch { /* not this one */ } }
      return Object.keys(tr).length ? { tr } : null;
    },

    // TRANSCRIPT_SECOND_OPINION: recognize ONE sentence again from its own audio, in another language (one fixed locale), translated into
    // the targets. -> { text, tr, srcLang, confidence, durationMs } or null (no audio, nothing understood, no answer in time). One short
    // Azure request.
    async recognizeClip({ clip, locale, targets: want = [], timeoutMs = 3000 } = {}) {
      const result = await oneShot({ clip, locale, targets: Array.isArray(want) ? want : [], timeoutMs });
      if (!result || (result.reason !== sdk.ResultReason.TranslatedSpeech && result.reason !== sdk.ResultReason.RecognizedSpeech)) return null;
      const r = extract(result, { mode: "fixed", locale });
      delete r.offsetMs;
      return r.text.replace(/[\s.,!?]/g, "") ? r : null;
    },

    // This person's own language changed (or the safety net fired): applied at the next pause, never mid-sentence.
    requestRestart(next) {
      pendingConfig = next;
      resetIdle();
    },

    // The watchdog: the session runs but has produced nothing while the person speaks. Ended and rebuilt like a dropped connection
    // (same settings, the gap is recorded). Returns false when there is no running session to restart.
    restartNow() {
      if (stopped || !session || status !== "running") return false;
      handleFailure(session);
      return true;
    },

    updateToken(token) {
      try { if (session) session.rec.authorizationToken = token; } catch { /* the next session picks it up */ }
    },

    stop() {
      stopped = true;
      clearTimer(retryTimer); retryTimer = null;
      clearTimer(idleTimer); idleTimer = null;
      attachSink(null);
      closeSession(session, { why: "stopped" });
      session = null;
      if (downSince !== null) { onGap({ reason: "recognizer_down", startedPerf: downSince, durationMs: Math.max(0, Math.round(nowPerf() - downSince)) }); downSince = null; }
      setStatus("stopped");
    },

    status: () => status,
    targets: () => [...targets],
    mode: () => (config ? config.mode : null),
    hasPendingRestart: () => pendingConfig !== null,
    // what it listens for now, or will after the pending change: { mode, locale, candidates }
    current: () => { const c = pendingConfig || config; return c ? { mode: c.mode, locale: c.locale || null, candidates: [...(c.candidates || [])] } : null; },
  };
}
