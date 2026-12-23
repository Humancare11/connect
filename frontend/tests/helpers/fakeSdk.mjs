// A stand-in for the Azure Speech SDK, just big enough for the engine's tests: it records what the code asked for and lets the test
// "make Azure say" something (a partial, a final, an error).
export function createFakeSdk() {
  const log = { recognizers: [], pushes: [], synths: [] };
  const sdk = { failStart: false, failNextStarts: 0, log };

  sdk.ResultReason = { TranslatedSpeech: 7, RecognizedSpeech: 3, NoMatch: 0, SynthesizingAudioCompleted: 9 };
  sdk.CancellationReason = { Error: 1, EndOfStream: 2 };
  sdk.CancellationErrorCode = { 0: "NoError", 1: "AuthenticationFailure", 2: "BadRequestParameters", 3: "TooManyRequests", 4: "ConnectionFailure", 5: "ServiceTimeout", 6: "ServiceError", 7: "RuntimeError", 8: "Forbidden" };
  sdk.OutputFormat = { Detailed: "Detailed" };
  sdk.PropertyId = { SpeechServiceConnection_LanguageIdMode: "LIDMODE", SpeechServiceResponse_JsonResult: "JSONRESULT", Speech_SegmentationSilenceTimeoutMs: "SEGSIL" };
  sdk.AudioStreamFormat = { getWaveFormatPCM: (rate, bits, channels) => ({ rate, bits, channels }) };
  sdk.AudioConfig = { fromStreamInput: (push) => ({ push }) };
  sdk.AutoDetectSourceLanguageConfig = { fromLanguages: (languages) => ({ languages: [...languages] }) };
  sdk.AutoDetectSourceLanguageResult = { fromResult: (r) => ({ language: r.__lang }) };
  sdk.AudioInputStream = {
    createPushStream() {
      const p = { written: [], closed: false, write(ab) { if (p.closed) throw new Error("push stream is closed"); p.written.push(ab); }, close() { p.closed = true; } };
      log.pushes.push(p);
      return p;
    },
  };
  sdk.SpeechTranslationConfig = {
    fromAuthorizationToken(token, region) {
      return { token, region, targets: [], props: {}, speechRecognitionLanguage: null, outputFormat: null, addTargetLanguage(t) { this.targets.push(t); }, setProperty(k, v) { this.props[k] = v; } };
    },
  };

  const resultOf = (text, tr, { lang = "", conf = null, durationMs = 0, offsetMs, reason = sdk.ResultReason.TranslatedSpeech } = {}) => ({
    text, reason, duration: durationMs * 10000, ...(Number.isFinite(offsetMs) ? { offset: offsetMs * 10000 } : {}), __lang: lang,
    translations: { languages: Object.keys(tr || {}), get: (l) => tr[l] },
    properties: { getProperty: () => (conf === null ? "" : JSON.stringify({ NBest: [{ Confidence: conf }] })) },
  });

  class FakeRecognizer {
    constructor(cfg, audio, auto) {
      this.cfg = cfg; this.audio = audio; this.auto = auto;
      this.targetLanguages = [...cfg.targets];
      this.started = false; this.stopped = false; this.closed = false; this.authorizationToken = cfg.token;
      this.added = []; this.removed = [];
      log.recognizers.push(this);
    }
    startContinuousRecognitionAsync(ok, fail) {
      if (sdk.failStart || sdk.failNextStarts > 0) { if (sdk.failNextStarts > 0) sdk.failNextStarts -= 1; fail("could not start"); return; }
      this.started = true; ok();
    }
    // Like Azure: stopping hands over what was still being recognized (a last final) BEFORE the stop call answers.
    // A test sets `flushOnStop = { text, tr, extra }` to make that happen.
    stopContinuousRecognitionAsync(ok) {
      this.stopped = true;
      if (this.flushOnStop) { const f = this.flushOnStop; this.flushOnStop = null; this.finish(f.text, f.tr, f.extra); }
      if (ok) ok();
    }
    close() { this.closed = true; }
    // one sentence (TRANSCRIPT_TARGET_CHECK's retranslation): the test answers it with answerOnce(text, tr) or failOnce()
    // sdk.onceAnswer: { text, tr, extra } for every one-shot, or (cfg) => { text, tr, extra } | null (null = no answer: it hangs)
    recognizeOnceAsync(ok, fail) {
      this.once = { ok, fail }; log.onceAsked = (log.onceAsked || 0) + 1;
      (log.onceLocales ||= []).push(this.cfg.speechRecognitionLanguage);
      const a = typeof sdk.onceAnswer === "function" ? sdk.onceAnswer(this.cfg) : sdk.onceAnswer;
      if (a) queueMicrotask(() => this.answerOnce(a.text, a.tr, a.extra));
    }
    answerOnce(text, tr, extra = {}) { if (this.once) { const o = this.once; this.once = null; o.ok(resultOf(text, tr, { lang: this.cfg.speechRecognitionLanguage || "", ...extra })); } }
    failOnce() { if (this.once) { const o = this.once; this.once = null; o.fail("failed"); } }
    addTargetLanguage(l) { this.added.push(l); this.targetLanguages.push(l); }
    removeTargetLanguage(l) { this.removed.push(l); this.targetLanguages = this.targetLanguages.filter((x) => x !== l); }
    // ---- what the test can make Azure do ----
    say(text, tr, extra) { this.recognizing && this.recognizing(null, { result: resultOf(text, tr, extra) }); }
    finish(text, tr, extra) { this.recognized && this.recognized(null, { result: resultOf(text, tr, extra) }); }
    nothing() { this.recognized && this.recognized(null, { result: resultOf("", {}, { reason: sdk.ResultReason.NoMatch }) }); }
    fail(errorDetails = "x", errorCode = 4) { this.canceled && this.canceled(null, { reason: sdk.CancellationReason.Error, errorDetails, errorCode }); }
    endOfStream() { this.canceled && this.canceled(null, { reason: sdk.CancellationReason.EndOfStream }); }
    begin() { this.sessionStarted && this.sessionStarted(); }
  }
  sdk.TranslationRecognizer = class {
    static FromConfig(cfg, auto, audio) { return new FakeRecognizer(cfg, audio, auto); }
    constructor(cfg, audio) { return new FakeRecognizer(cfg, audio, null); }
  };

  // ---- speech synthesis (the translated voice) ----
  const concat = (list) => { const out = new Uint8Array(list.reduce((n, b) => n + b.byteLength, 0)); let o = 0; for (const b of list) { out.set(new Uint8Array(b), o); o += b.byteLength; } return out.buffer; };
  sdk.SpeechConfig = { fromAuthorizationToken: (token, region) => ({ token, region, speechSynthesisOutputFormat: null }) };
  sdk.SpeechSynthesisOutputFormat = { Riff24Khz16BitMonoPcm: "Riff24Khz16BitMonoPcm" };
  sdk.SpeechSynthesizer = class {
    constructor(cfg, audioConfig) { this.cfg = cfg; this.audioConfig = audioConfig; this.requests = []; this.fail = false; this.closed = false; log.synths.push(this); }
    speakSsmlAsync(ssml, ok, fail) {
      this.requests.push(ssml);
      if (this.hang) return; // never answers (a stuck synthesis)
      // log.synthPieces() = the pieces of audio the service "streams" for one sentence (default: one tiny piece)
      const pieces = log.synthPieces ? log.synthPieces() : [new ArrayBuffer(4)];
      if (this.synthesizing && !this.fail) for (const piece of pieces) this.synthesizing(this, { result: { audioData: piece } });
      if (this.fail) { ok({ reason: 1, errorDetails: this.failDetails || "synthesis failed" }); return; }
      ok({ reason: sdk.ResultReason.SynthesizingAudioCompleted, audioData: log.synthPieces ? concat(pieces) : new ArrayBuffer(8) });
    }
    close() { this.closed = true; }
  };
  sdk.PhraseListGrammar = { fromRecognizer: (rec) => ({ addPhrases(list) { rec.phrases = [...(rec.phrases || []), ...list]; } }) };
  // One connection object per synthesizer (like the real SDK), with the connected / disconnected events the engine listens to.
  sdk.Connection = { fromSynthesizer: (synth) => (synth.conn ||= {
    openConnection() { synth.connectionOpened = (synth.connectionOpened || 0) + 1; synth.connOpen = true; if (this.connected) this.connected({}); },
  }) };
  // test helper: the service closed the idle connection
  sdk.simulateVoiceClose = (synth) => { synth.connOpen = false; if (synth.conn && synth.conn.disconnected) synth.conn.disconnected({}); };
  return sdk;
}
