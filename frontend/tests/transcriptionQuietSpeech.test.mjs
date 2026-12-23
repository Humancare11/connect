// TRANSCRIPT_QUIET_SPEECH: smooth automatic gain with a limiter on the RECOGNIZER's copy of my microphone only; silence, steady noise and
// the other person's echo are never raised; the "clearly speaking" level follows the room's noise; a speak-closer hint when speech stays
// too quiet. Run: node --test tests/transcriptionQuietSpeech.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRecognizerGain, softLimit, MAX_GAIN, TARGET_RMS } from "../src/features/translation/recognizerGain.js";
import { createMicPipeline } from "../src/features/translation/micPipeline.js";
import { createClock } from "./helpers/fakeClock.mjs";
import { startSide } from "./helpers/engineHarness.mjs";

const N = 4096;
const tone = (amp, k = 0) => Float32Array.from({ length: N }, (_, i) => amp * Math.sin((i + k * N) / 7));
const noise = (amp, seed = 1) => { let x = seed; return Float32Array.from({ length: N }, () => { x = (x * 1103515245 + 12345) % 2147483648; return amp * ((x / 2147483648) * 2 - 1); }); };
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
// a speech-like run: words (tone) with short pauses (near silence) between them, so the noise floor stays low as in real speech
function speak(g, amp, chunks, opts = {}) { let last = null; for (let k = 0; k < chunks; k++) { const pause = k % 6 === 5; const r = g.process(pause ? noise(0.0004, k + 3) : tone(amp, k), opts); if (!pause) last = r; } return last; }

test("quiet speech is raised smoothly towards the target, never above the full gain, and the input itself is never changed", () => {
  const g = createRecognizerGain();
  const input = tone(0.01);
  const copy = Float32Array.from(input);
  const r = g.process(input);
  assert.deepEqual(input, copy, "the microphone's own samples are untouched (the call audio)");
  assert.ok(r.gain > 1 && r.gain <= 1.25 + 1e-9, "raised slowly: +2 dB a chunk at most");
  const last = speak(g, 0.01, 60);
  assert.ok(last.gain > 6 && last.gain <= MAX_GAIN, `gain ${last.gain}`);
  assert.ok(rms(last.out) > 0.05 && rms(last.out) < TARGET_RMS * 1.3, `rms after ${rms(last.out)}`);
});

test("silence and steady noise are not raised, and loud speech is never raised", () => {
  const g = createRecognizerGain();
  for (let k = 0; k < 200; k++) g.process(noise(0.01, k + 1)); // a fan
  assert.ok(g.gain() < 1.01, `noise gain ${g.gain()}`);
  const s = createRecognizerGain();
  for (let k = 0; k < 50; k++) s.process(new Float32Array(N));
  assert.equal(s.gain(), 1);
  const loud = createRecognizerGain();
  const r = speak(loud, 0.3, 30);
  assert.equal(r.gain, 1);
});

test("the other person's voice playing (possible echo): nothing is raised", () => {
  const g = createRecognizerGain();
  for (let k = 0; k < 40; k++) g.process(tone(0.01, k), { farEnd: true });
  assert.equal(g.gain(), 1);
});

test("the soft limiter never reaches full scale and leaves normal levels alone", () => {
  assert.equal(softLimit(0.5), 0.5);
  assert.ok(softLimit(3) < 1 && softLimit(3) > 0.95);
  assert.ok(softLimit(-3) > -1);
  const g = createRecognizerGain();
  speak(g, 0.01, 60); // full gain
  const r = g.process(tone(0.4)); // a sudden loud word
  assert.ok(Math.max(...r.out.map(Math.abs)) < 0.995, "no hard clipping");
  assert.ok(Math.max(...r.out.slice(N / 10).map(Math.abs)) <= 0.86, "brought down within the first tenth of the chunk");
});

test("no clicks: the gain ramps across each chunk (no step between samples)", () => {
  const g = createRecognizerGain();
  const dc = (v) => new Float32Array(N).fill(v);
  g.process(dc(0.01));
  const r = g.process(dc(0.01));
  let maxStep = 0;
  for (let i = 1; i < N; i++) maxStep = Math.max(maxStep, Math.abs(r.out[i] - r.out[i - 1]));
  assert.ok(maxStep < 1e-5, `step ${maxStep}`);
});

test("the end of a word keeps its gain a moment, then the gain returns to 1 in silence", () => {
  const g = createRecognizerGain();
  speak(g, 0.01, 60);
  const high = g.gain();
  g.process(new Float32Array(N));
  assert.equal(g.gain(), high, "held right after the word");
  for (let k = 0; k < 40; k++) g.process(new Float32Array(N));
  assert.ok(g.gain() < 1.05);
});

test("the speaking level follows the room: quiet room low, noisy room higher", () => {
  const quiet = createRecognizerGain();
  for (let k = 0; k < 100; k++) quiet.process(noise(0.0005, k + 1));
  const noisy = createRecognizerGain();
  for (let k = 0; k < 400; k++) noisy.process(noise(0.02, k + 1));
  assert.equal(quiet.speechLevel(), 0.03);
  assert.ok(noisy.speechLevel() > 0.08 && noisy.speechLevel() > quiet.speechLevel() * 2.5, `noisy ${noisy.speechLevel()}`);
});

test("speak-closer hint: shown when speech stays far too quiet even at the full gain, gone when it is loud enough again", () => {
  let t = 0;
  const g = createRecognizerGain({ nowPerf: () => t });
  const run = (amp, chunks) => { for (let k = 0; k < chunks; k++) { g.process(k % 6 === 5 ? new Float32Array(N) : tone(amp, k)); t += 85; } };
  run(0.003, 100); // speech (above the room), but even x8 it stays 12 dB below the target
  assert.equal(g.quietHint(), true);
  assert.equal(g.stats().hints, 1);
  run(0.02, 150); // closer to the mic
  assert.equal(g.quietHint(), false);
});

test("pipeline: the recognizer gets the raised copy; recentPeak sees it; without a gain nothing changes", () => {
  const clock = createClock();
  const ctx = { sampleRate: 48000, state: "running", createMediaStreamSource() { return { connect() {}, disconnect() {} }; }, createScriptProcessor() { ctx.proc = { connect() {}, disconnect() {} }; return ctx.proc; }, destination: {} };
  const sent = [];
  const p = createMicPipeline({ ctx, stream: { getAudioTracks: () => [] }, sink: (ab) => sent.push(new Int16Array(ab)), nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, doc: null, gain: createRecognizerGain({ nowPerf: clock.perf }) });
  p.start();
  for (let k = 0; k < 60; k++) ctx.proc.onaudioprocess({ inputBuffer: { getChannelData: () => (k % 6 === 5 ? new Float32Array(N) : tone(0.01, k)) } });
  const lastRms = rms(Array.from(sent.at(-2), (v) => v / 32768));
  assert.ok(lastRms > 0.04, `raised ${lastRms}`);
  assert.ok(p.recentPeak(2000) > 0.05, "the loudness check sees the raised audio (the microphone itself peaks at 0.01)");
  assert.equal(typeof p.speechLevel(), "number");
  const plain = createMicPipeline({ ctx, stream: { getAudioTracks: () => [] }, sink: () => {}, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, doc: null });
  assert.equal(plain.speechLevel(), null);
  assert.equal(plain.quietHint(), false);
});

test("engine: the switch on raises my recognizer's audio, shows the hint for too-quiet speech and logs numbers in [tr-health]; off: nothing", async () => {
  const quietFeed = (t, k) => t.audio.proc.onaudioprocess({ inputBuffer: { getChannelData: () => (k % 6 === 5 ? new Float32Array(N) : tone(0.003, k)) } });
  const on = await startSide({ features: { quietSpeech: true } });
  for (let k = 0; k < 120; k++) { quietFeed(on, k); await on.clock.advance(100); }
  assert.equal(on.st().quietMicHint, true);
  assert.equal(on.diag("quiet speech: speak-closer hint shown").length, 1);
  const h = await on.health();
  assert.ok(h.agcDb >= 17 && h.agcMaxPct > 50 && h.micHint === 1 && h.micSpDb > 40, JSON.stringify([h.agcDb, h.agcMaxPct, h.micHint, h.micSpDb]));
  const off = await startSide({ features: {} });
  for (let k = 0; k < 120; k++) { quietFeed(off, k); await off.clock.advance(100); }
  assert.equal(off.st().quietMicHint, false);
  assert.equal((await off.health()).agcDb, 0);
});
