// This person's own microphone -> the recognizer (as 16 kHz mono audio), with the safety and book-keeping a long call needs.
//
//   • We read the call's own mic stream ourselves (Web Audio) and hand the audio to a "sink" (the recognizer's push stream). Because we
//     own the audio, MUTE is just a gate: while muted nothing is sent and the recognizer stays connected (no restart), and a swapped mic
//     track (the person unplugged a headset, or retried the camera) is just a new source behind the same sink.
//   • A gap is recorded for every stretch where nothing was transcribed: the person muted ("muted"), the browser stopped delivering audio
//     ("mic_stalled", "backgrounded", "interrupted"). Each gap is reported once, when it ends (or when the pipeline stops).
//   • Stall detector: no audio arrived for 2 seconds while not muted (8 seconds before the very first chunk: FIRST_AUDIO_GRACE_MS). The reason is read from what we can see (page hidden, audio context
//     "interrupted", mic track muted or ended) and recovery is tried: resume the audio context.
//   • We never override the user's own MUTE: setMuted() is only ever called from the call's own mute state.
//   • Clipping telemetry: how many chunks touched full scale (the iPhone mic was seen peaking at 1.0).
export const TARGET_RATE = 16000;
export const CHUNK_SAMPLES = 4096;
export const STALL_MS = 2000;
// Before the FIRST chunk arrives the audio clock may be slow to start (seen: about 4 s in headless Chromium, and on a cold device), so the
// pipeline waits this long before calling a silent start a stalled microphone. After the first chunk the 2 s rule applies as before.
export const FIRST_AUDIO_GRACE_MS = 8000;
export const CLIP_LEVEL = 0.99;
// TRANSCRIPT_MUTE_FLUSH: after MUTE the recognizer is given this much digital silence (zeros), so it can close the sentence the person just
// finished. Azure ends a sentence after ~400 ms of silence in the AUDIO it receives; a muted pipeline that sends nothing never gets there.
export const MUTE_SILENCE_MS = 1500;
const MUTE_TAIL_EXPIRES_MS = 5000; // a chunk that arrives this long after the press (a stalled device) no longer carries the tail
const TAIL_TIMER_MS = 100;
const TAIL_STALE_MS = 250; // no chunk for this long while the tail is owed: the timer sends the silence itself
const WATCHDOG_MS = 1000;

// AudioWorklet processor (runs on the audio thread): public/mic-capture-worklet.js, collects the 128-frame blocks into CHUNK_SAMPLES and
// posts each chunk to the page. It is a real file served from our own origin because the page's Content-Security-Policy
// (script-src 'self') refuses blob: scripts. If the browser or the server refuses it we fall back to ScriptProcessor.
export const WORKLET_NAME = "hc-mic-capture";
export const WORKLET_URL = "/mic-capture-worklet.js";
function workletSupported(ctx) {
  return Boolean(ctx && ctx.audioWorklet && typeof ctx.audioWorklet.addModule === "function" && typeof AudioWorkletNode !== "undefined");
}

// Averages groups of input samples down to the target rate and converts to 16-bit integers.
export function downsampleToInt16(input, ratio) {
  const n = Math.floor(input.length / ratio);
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio);
    const b = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = a; j < b; j++) { sum += input[j]; count += 1; }
    const v = Math.max(-1, Math.min(1, count ? sum / count : 0));
    out[i] = v < 0 ? v * 32768 : v * 32767;
  }
  return out;
}

export function createMicPipeline({
  ctx, // an AudioContext (created inside a tap, so it can run)
  stream, // the call's local MediaStream
  sink, // (ArrayBuffer) => void, the recognizer's push stream write
  nowPerf = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  doc = typeof document !== "undefined" ? document : null,
  onGap = () => {}, // ({ reason, startedPerf, durationMs }) when a gap ends
  onStall = () => {}, // ({ reason }) when a stall starts (so the UI / engine can react)
  onAudio = null, // () => void: every chunk that arrives, muted or not (TRANSCRIPT_DESKTOP_BACKGROUND drives the engine's timers with it)
  flushOnMute = false, // TRANSCRIPT_MUTE_FLUSH: hand over the last words and end the sentence with digital silence when MUTE is pressed
  // TRANSCRIPT_QUIET_SPEECH: a createRecognizerGain() for the recognizer's copy (null = the audio goes as it is), and whether the other
  // person's voice or ours is playing now (then nothing is raised: it may be their echo)
  gain = null,
  farEnd = () => false,
} = {}) {
  let src = null;
  let proc = null;
  let started = false;
  let muted = false;
  let lastChunkAt = 0;
  let heardAudio = false; // the first chunk has arrived (until then FIRST_AUDIO_GRACE_MS applies instead of STALL_MS)
  let gap = null; // { reason, startedPerf }
  let watchdog = null;
  let currentStream = stream;
  let offTrack = [];
  let offCtx = null;
  let offDoc = null;
  const peaks = []; // [time, peak] of the last few seconds: how loud this person has been just now
  const stats = { chunks: 0, gated: 0, peak: 0, clippedChunks: 0, stalls: 0, resumes: 0, silenceMs: 0, leadMs: 0 };
  // MUTE tail: how much digital silence is still owed to the recognizer (samples at 16 kHz), when MUTE was pressed, and whether the first
  // chunk delivered after the press (which still holds audio captured BEFORE it) has been handled.
  let tailLeft = 0;
  let pressAt = 0;
  let tailExpires = 0;
  let leadPending = false;
  let tailTimer = null;

  const ratio = () => (ctx.sampleRate || TARGET_RATE) / TARGET_RATE;

  // startedPerf: when the gap really began (a stall began when the audio last arrived, not when the watchdog noticed).
  function beginGap(reason, startedPerf = nowPerf()) {
    if (gap) return;
    gap = { reason, startedPerf };
    if (reason !== "muted") onStall({ reason }); // the engine tells the other person at once
  }
  function endGap() {
    if (!gap) return;
    const done = { reason: gap.reason, startedPerf: gap.startedPerf, durationMs: Math.max(0, Math.round(nowPerf() - gap.startedPerf)) };
    gap = null;
    onGap(done);
  }

  function stallReason() {
    if (doc && doc.hidden) return "backgrounded";
    if (ctx.state === "interrupted") return "interrupted";
    return "mic_stalled";
  }

  function recover() {
    if (ctx.state !== "running" && typeof ctx.resume === "function") {
      stats.resumes += 1;
      Promise.resolve(ctx.resume()).catch(() => {});
    }
  }

  // While muted: send the last real words (only the part of this chunk captured before the press), then zeros until the tail is used up.
  // Nothing captured after the press ever leaves this function. Chunks keep arriving in real time while muted, so the silence is paced by them.
  function muteTail(input) {
    if (tailLeft <= 0 || nowPerf() > tailExpires) { tailLeft = 0; leadPending = false; return; }
    const total = Math.floor(input.length / ratio());
    let real = new Int16Array(0);
    if (leadPending) {
      leadPending = false;
      const chunkMs = (input.length / (ctx.sampleRate || TARGET_RATE)) * 1000;
      const frac = Math.max(0, Math.min(1, (pressAt - (nowPerf() - chunkMs)) / chunkMs)); // the share of this chunk captured before the press
      if (frac > 0) { real = downsampleToInt16(input.subarray(0, Math.floor(input.length * frac)), ratio()); stats.leadMs += Math.round(frac * chunkMs); }
    }
    const zeros = Math.min(tailLeft, Math.max(0, total - real.length));
    const out = new Int16Array(real.length + zeros); // zeros after the real part: the rest of the array is digital silence
    out.set(real, 0);
    tailLeft -= zeros; stats.silenceMs += Math.round((zeros / TARGET_RATE) * 1000);
    if (out.length) sink(out.buffer);
  }
  // Fallback: the browser stopped delivering chunks while muted (the track was switched off): the timer sends the silence itself.
  function tailTick() {
    tailTimer = null;
    if (!muted || !started || tailLeft <= 0 || nowPerf() > tailExpires) return;
    if (nowPerf() - lastChunkAt >= TAIL_STALE_MS) {
      leadPending = false; // no chunk will bring the pre-press audio any more
      const n = Math.min(tailLeft, Math.round((TARGET_RATE * TAIL_TIMER_MS) / 1000) * 2);
      tailLeft -= n; stats.silenceMs += Math.round((n / TARGET_RATE) * 1000);
      sink(new Int16Array(n).buffer);
    }
    tailTimer = setTimer(tailTick, TAIL_TIMER_MS);
  }
  function cancelTail() { tailLeft = 0; leadPending = false; clearTimer(tailTimer); tailTimer = null; }

  function onChunk(event) {
    lastChunkAt = nowPerf();
    heardAudio = true;
    if (onAudio) { try { onAudio(); } catch { /* the timers must never stop the audio */ } }
    const input = event.inputBuffer.getChannelData(0);
    if (muted) { stats.gated += 1; if (flushOnMute) muteTail(input); return; }
    if (gap && gap.reason !== "muted") endGap(); // audio is flowing again: the stall is over
    let rawPeak = 0;
    for (let k = 0; k < input.length; k += 64) { const a = Math.abs(input[k]); if (a > rawPeak) rawPeak = a; }
    if (rawPeak >= CLIP_LEVEL) stats.clippedChunks += 1; // the microphone itself clipped
    // TRANSCRIPT_QUIET_SPEECH: the recognizer gets the raised copy; the loudness checks look at what the recognizer gets
    let signal = input;
    if (gain) { let far = false; try { far = Boolean(farEnd()); } catch { /* not known: as if quiet */ } signal = gain.process(input, { farEnd: far }).out; }
    let peak = 0;
    if (signal === input) peak = rawPeak;
    else for (let k = 0; k < signal.length; k += 64) { const a = Math.abs(signal[k]); if (a > peak) peak = a; }
    stats.chunks += 1;
    peaks.push([nowPerf(), peak]);
    while (peaks.length && nowPerf() - peaks[0][0] > 5000) peaks.shift();
    if (rawPeak > stats.peak) stats.peak = rawPeak;
    const pcm = downsampleToInt16(signal, ratio());
    sink(pcm.buffer);
  }

  function tick() {
    watchdog = null;
    if (!started) return;
    if (!muted && lastChunkAt && nowPerf() - lastChunkAt > (heardAudio ? STALL_MS : FIRST_AUDIO_GRACE_MS)) {
      if (!gap) { stats.stalls += 1; beginGap(stallReason(), lastChunkAt); }
      recover(); // keeps trying every second while stalled
    }
    watchdog = setTimer(tick, WATCHDOG_MS);
  }

  function watchTrack(mediaStream) {
    offTrack.forEach((off) => off());
    offTrack = [];
    const track = mediaStream && mediaStream.getAudioTracks && mediaStream.getAudioTracks()[0];
    if (!track || !track.addEventListener) return;
    const note = () => { if (!muted && started && !gap) beginGap(stallReason()); };
    track.addEventListener("mute", note);
    track.addEventListener("ended", note);
    offTrack.push(() => track.removeEventListener("mute", note), () => track.removeEventListener("ended", note));
  }

  function connectSource(mediaStream) {
    if (src) { try { src.disconnect(); } catch { /* already gone */ } }
    if (!proc) return; // the worklet is still loading: it connects the current stream when ready
    src = null;
    // A stream with no microphone (camera only, or none) makes the browser throw here. Nothing to read then: the stall detector records
    // the gap, and the next swapped-in microphone is connected as usual. It must never reach the call's own code.
    try {
      src = ctx.createMediaStreamSource(mediaStream);
      src.connect(proc);
    } catch { /* no audio to read */ }
  }

  // Old way (also the fallback): a ScriptProcessorNode on the page's main thread.
  function startScriptProcessor() {
    proc = ctx.createScriptProcessor(CHUNK_SAMPLES, 1, 1);
    proc.onaudioprocess = onChunk;
    connectSource(currentStream);
    proc.connect(ctx.destination); // it writes silence to the output; it must be connected for the browser to run it
  }

  // Preferred way: an AudioWorklet (audio thread, not deprecated). Falls back to the old way if anything about it fails.
  async function startWorklet() {
    try {
      await ctx.audioWorklet.addModule(WORKLET_URL);
      if (!started) return; // stopped while loading
      const node = new AudioWorkletNode(ctx, WORKLET_NAME, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { chunk: CHUNK_SAMPLES } });
      node.port.onmessage = (e) => { if (e.data && e.data.length) onChunk({ inputBuffer: { getChannelData: () => e.data } }); };
      node.onprocessorerror = () => { if (proc === node) switchToScriptProcessor(); };
      proc = node;
      connectSource(currentStream);
      node.connect(ctx.destination); // silent output; some browsers only run a connected node
      stats.worklet = true;
    } catch {
      if (started) switchToScriptProcessor();
    }
  }
  function switchToScriptProcessor() {
    releaseProc();
    stats.worklet = false;
    try { startScriptProcessor(); } catch { /* no audio processing available: the stall detector reports it */ }
  }
  function releaseProc() {
    try { if (proc) { if (proc.port) { proc.port.onmessage = null; } proc.onaudioprocess = null; proc.disconnect(); } if (src) src.disconnect(); } catch { /* already gone */ }
    proc = null; src = null;
  }

  return {
    start() {
      if (started) return;
      started = true;
      heardAudio = false;
      if (workletSupported(ctx)) startWorklet(); else startScriptProcessor();
      lastChunkAt = nowPerf();
      watchTrack(currentStream);
      if (ctx.addEventListener) {
        const onState = () => { if (!muted && ctx.state !== "running" && !gap) beginGap(stallReason()); if (ctx.state !== "running") recover(); };
        ctx.addEventListener("statechange", onState);
        offCtx = () => ctx.removeEventListener("statechange", onState);
      }
      if (doc && doc.addEventListener) {
        const onVisible = () => { if (!doc.hidden) recover(); };
        doc.addEventListener("visibilitychange", onVisible);
        offDoc = () => doc.removeEventListener("visibilitychange", onVisible);
      }
      watchdog = setTimer(tick, WATCHDOG_MS);
    },
    // The call's own MUTE state. Muted = gate closed, recognizer untouched, a "muted" gap recorded.
    setMuted(value) {
      const next = Boolean(value);
      if (next === muted) return;
      muted = next;
      if (muted) {
        endGap(); beginGap("muted");
        if (flushOnMute && started) {
          pressAt = nowPerf(); tailExpires = pressAt + MUTE_TAIL_EXPIRES_MS; tailLeft = Math.round((TARGET_RATE * MUTE_SILENCE_MS) / 1000); leadPending = true;
          clearTimer(tailTimer); tailTimer = setTimer(tailTick, TAIL_TIMER_MS);
        }
      } else { cancelTail(); endGap(); lastChunkAt = nowPerf(); } // a quick unmute stops the silence at once; the next chunk is real audio
    },
    // The person's mic track was replaced: read the new one behind the same sink. No restart.
    swapStream(newStream) {
      currentStream = newStream;
      if (!started) return;
      connectSource(newStream);
      watchTrack(newStream);
      lastChunkAt = nowPerf();
    },
    stop() {
      if (!started) return;
      started = false;
      clearTimer(watchdog); watchdog = null;
      cancelTail();
      offTrack.forEach((off) => off()); offTrack = [];
      if (offCtx) offCtx(); if (offDoc) offDoc();
      endGap();
      releaseProc();
    },
    // The loudest sample of the last `windowMs` (0 when nothing arrived): "is this person clearly speaking?"
    recentPeak(windowMs = 2000) { const from = nowPerf() - windowMs; let m = 0; for (const [t, p] of peaks) if (t >= from && p > m) m = p; return m; },
    // How long ago the most recent chunk at least this loud arrived (null = none in the last 5 s): "when did they stop speaking?"
    msSinceLoud(threshold) { for (let i = peaks.length - 1; i >= 0; i--) if (peaks[i][1] >= threshold) return Math.max(0, Math.round(nowPerf() - peaks[i][0])); return null; },
    // TRANSCRIPT_QUIET_SPEECH: the "clearly speaking" level for recentPeak / msSinceLoud, following the room's noise (null = no gain: the
    // caller's fixed level applies); the "speak closer to the mic" hint; the gain's numbers for the health line
    speechLevel: () => (gain ? gain.speechLevel() : null),
    quietHint: () => Boolean(gain && gain.quietHint()),
    gainStats: () => (gain ? gain.stats() : null),
    isMuted: () => muted,
    isStalled: () => Boolean(gap && gap.reason !== "muted"),
    stats: () => ({ ...stats, clipRate: stats.chunks ? stats.clippedChunks / stats.chunks : 0 }),
  };
}
