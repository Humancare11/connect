// Plays a sentence of 24 kHz, 16-bit, mono PCM (the speech service's "Riff24Khz16BitMonoPcm") while it is still being made, chunk by chunk,
// through the call's own audio context. Used only when the server's TRANSCRIPT_VOICE_STREAM setting is on; the engine falls back to the
// full-sentence voice when nothing has been played yet and this fails.
//
//   player.push(arrayBuffer)  one more piece of the sentence (the first piece starts with a WAV header, which is skipped)
//   player.finish()           no more pieces will come
//   player.stop()             cut the sound now (the call ended, the voice was switched off)
//   player.done               a promise that settles when everything that was started has finished playing (or was stopped)
//
// Pieces are turned into small audio buffers and scheduled back to back on the context's clock, so there is no gap between them. Playing
// starts once about `leadMs` of sound is ready (a first piece is often only a few milliseconds long), or at the end if the sentence is shorter.
const HEADER_SEARCH_BYTES = 200;

// fadeInMs (TRANSCRIPT_VOICE_CLARITY): the first few milliseconds fade in (no click when the sound starts); the end of the sentence is
// silence the voice itself adds, so it needs no fade.
export function createPcmStreamPlayer({ ctx, sampleRate = 24000, leadMs = 120, fadeInMs = 0, onFirstSound = () => {}, onEnd = () => {} } = {}) {
  let headerDone = false;
  let head = new Uint8Array(0); // bytes seen before the header is resolved
  let carry = null; // a single odd byte left over from the last piece (16-bit samples are 2 bytes)
  let waiting = []; // Float32Array pieces not yet scheduled (before the lead is reached)
  let waitingSamples = 0;
  let nextTime = 0;
  let started = false;
  let finished = false;
  let stopped = false;
  let active = 0;
  const sources = new Set();
  let resolveDone;
  const done = new Promise((resolve) => { resolveDone = resolve; });
  let ended = false;

  const settle = () => {
    if (ended) return;
    if ((finished || stopped) && active === 0 && (waitingSamples === 0 || stopped)) { ended = true; try { onEnd(); } catch { /* never into the call */ } resolveDone(); }
  };

  const toFloats = (bytes) => {
    let b = bytes;
    if (carry !== null) { const m = new Uint8Array(b.length + 1); m[0] = carry; m.set(b, 1); b = m; carry = null; }
    if (b.length % 2 === 1) { carry = b[b.length - 1]; b = b.subarray(0, b.length - 1); }
    const n = b.length / 2;
    const out = new Float32Array(n);
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < n; i++) out[i] = view.getInt16(i * 2, true) / 32768;
    return out;
  };

  const schedule = (floats) => {
    if (!floats.length || stopped) return;
    if (!started && fadeInMs > 0) { const n = Math.min(floats.length, Math.floor((sampleRate * fadeInMs) / 1000)); for (let i = 0; i < n; i++) floats[i] *= i / n; }
    const buffer = ctx.createBuffer(1, floats.length, sampleRate);
    if (buffer.copyToChannel) buffer.copyToChannel(floats, 0); else buffer.getChannelData(0).set(floats);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const at = Math.max(nextTime, (ctx.currentTime || 0) + 0.02);
    sources.add(source);
    active += 1;
    source.onended = () => { sources.delete(source); active -= 1; settle(); };
    source.start(at);
    nextTime = at + floats.length / sampleRate;
    if (!started) { started = true; try { onFirstSound(); } catch { /* never into the call */ } }
  };

  const flushWaiting = () => {
    if (!waiting.length) return;
    const all = new Float32Array(waitingSamples);
    let o = 0;
    for (const w of waiting) { all.set(w, o); o += w.length; }
    waiting = []; waitingSamples = 0;
    schedule(all);
  };

  const accept = (floats) => {
    if (!floats.length || stopped) return;
    if (started) { schedule(floats); return; }
    waiting.push(floats); waitingSamples += floats.length;
    if (waitingSamples >= (leadMs / 1000) * sampleRate) flushWaiting();
  };

  // Finds where the sound begins: after the "data" chunk header of a WAV, or at byte 0 when the piece is not a WAV at all.
  const resolveHeader = (bytes, final) => {
    const all = new Uint8Array(head.length + bytes.length);
    all.set(head, 0); all.set(bytes, head.length);
    const isRiff = all.length >= 4 && all[0] === 0x52 && all[1] === 0x49 && all[2] === 0x46 && all[3] === 0x46;
    if (!isRiff && all.length >= 4) { headerDone = true; head = new Uint8Array(0); return all; }
    for (let i = 12; i + 8 <= Math.min(all.length, HEADER_SEARCH_BYTES); i++) {
      if (all[i] === 0x64 && all[i + 1] === 0x61 && all[i + 2] === 0x74 && all[i + 3] === 0x61) { headerDone = true; head = new Uint8Array(0); return all.subarray(i + 8); }
    }
    if (all.length >= HEADER_SEARCH_BYTES || final) { headerDone = true; head = new Uint8Array(0); return all.subarray(Math.min(44, all.length)); } // the usual 44-byte header
    head = all;
    return null;
  };

  return {
    push(piece) {
      if (stopped || finished || !piece) return;
      let bytes = piece instanceof Uint8Array ? piece : new Uint8Array(piece);
      if (!headerDone) { bytes = resolveHeader(bytes, false); if (!bytes) return; }
      accept(toFloats(bytes));
    },
    finish() {
      if (finished) return;
      finished = true;
      if (!headerDone && head.length) { const rest = resolveHeader(new Uint8Array(0), true); if (rest) accept(toFloats(rest)); }
      flushWaiting();
      settle();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      waiting = []; waitingSamples = 0;
      for (const s of [...sources]) { try { s.stop(); } catch { /* already stopped */ } }
      sources.clear(); active = 0;
      settle();
    },
    get started() { return started; },
    done,
  };
}
