// TRANSCRIPT_QUIET_SPEECH: smooth automatic gain with a limiter, applied ONLY to the recognizer's copy of this person's microphone (the
// call's own audio, what the other person hears, is never touched: the mic pipeline reads the stream separately).
//
//   • Quiet speech is raised towards TARGET_RMS (at most MAX_GAIN, +18 dB). Loud speech is never raised; it is only kept off full scale
//     by a soft limiter.
//   • Silence and steady noise are NOT raised: "speech" means clearly above the room's own noise floor, which is followed all the time
//     (down quickly, up slowly), so a fan or street noise raises the bar instead of being amplified.
//   • While the other person's voice (or our translated voice) is playing, nothing is raised: what reaches this microphone then may be
//     their echo.
//   • The gain moves smoothly: it ramps across each chunk (no step, so no click), up slowly and down quickly; after speech it holds briefly
//     (the end of a word is not cut) and then returns to 1.
//   • The speaking level (is this person "clearly speaking"?) follows the noise floor too: speechLevel().
// Numbers only: nothing here sees or keeps words.
export const TARGET_RMS = 0.08; // about -22 dBFS: a normal speaking level for the recognizer
export const MAX_GAIN = 8; // +18 dB at most
export const NOISE_RATIO = 3; // speech = at least this many times the noise floor (about +10 dB)...
export const MIN_SPEECH_RMS = 0.0015; // ...and never below this (-56 dBFS): digital near-silence is never speech
const FLOOR_START = 0.001;
const FLOOR_MIN = 0.0003;
const FLOOR_DOWN = 0.5; // the floor follows a quieter chunk quickly...
const FLOOR_UP = 0.005; // ...and a louder one slowly (speech must not pull it up)
const GAIN_UP_PER_CHUNK = 1.25; // about +2 dB per chunk at most
const GAIN_DOWN_PER_CHUNK = 0.5; // about -6 dB per chunk at most
const RELEASE_PER_CHUNK = 0.85; // after the hold, back towards 1
const HOLD_CHUNKS = 4; // about 340 ms at 4096 samples / 48 kHz
const LIMIT_KNEE = 0.85; // the soft limiter starts here...
const LIMIT_CEIL = 0.99; // ...and never goes above this
// The "speak closer" hint: of the speech in the last HINT_WINDOW_MS, this share was still far below the target with the gain at its top
export const HINT_WINDOW_MS = 10000;
const HINT_MIN_SPEECH_CHUNKS = 30; // about 2.5 s of speech before anything is said
const HINT_ON_SHARE = 0.75;
const HINT_OFF_SHARE = 0.25;
const TOO_QUIET_RMS = TARGET_RMS / 4; // after the full gain, still 12 dB below the target
const SPEECH_LEVEL_MIN = 0.03;
const SPEECH_LEVEL_MAX = 0.2;

const rmsOf = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; };
export const toDb = (x) => (x > 0 ? Math.round(-20 * Math.log10(x)) : 120); // dB BELOW full scale, as a positive whole number
export function softLimit(x) {
  const a = Math.abs(x);
  if (a <= LIMIT_KNEE) return x;
  const y = LIMIT_KNEE + (LIMIT_CEIL - LIMIT_KNEE) * Math.tanh((a - LIMIT_KNEE) / (LIMIT_CEIL - LIMIT_KNEE));
  return x < 0 ? -y : y;
}

export function createRecognizerGain({ nowPerf = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) } = {}) {
  let gain = 1;
  let floor = FLOOR_START;
  let hold = 0;
  let hint = false;
  const recent = []; // [time, tooQuiet] for each speech chunk of the last HINT_WINDOW_MS
  const stats = { chunks: 0, speech: 0, atMax: 0, hints: 0, speechDb: [], gainDb: [] };
  const keep = (list, v) => { list.push(v); if (list.length > 300) list.shift(); };

  return {
    // input: one chunk of the microphone (Float32, -1..1), never changed. farEnd: the other person's voice or ours is playing now.
    // -> { out: a new Float32Array for the recognizer, gain, rms, speech }
    process(input, { farEnd = false } = {}) {
      const rms = rmsOf(input);
      stats.chunks += 1;
      // the room's noise floor: down quickly, up slowly
      floor = rms < floor ? floor + (rms - floor) * FLOOR_DOWN : floor + (rms - floor) * FLOOR_UP;
      if (floor < FLOOR_MIN) floor = FLOOR_MIN;
      const speech = rms >= MIN_SPEECH_RMS && rms >= floor * NOISE_RATIO;
      let target;
      if (speech && !farEnd) { target = Math.max(1, Math.min(MAX_GAIN, TARGET_RMS / Math.max(rms, 1e-6))); hold = HOLD_CHUNKS; }
      else if (hold > 0 && !farEnd) { hold -= 1; target = gain; } // the end of a word: keep the gain a moment
      else target = 1;
      let next = target > gain ? Math.min(target, gain * GAIN_UP_PER_CHUNK) : Math.max(target, gain * (target === 1 && !speech ? RELEASE_PER_CHUNK : GAIN_DOWN_PER_CHUNK));
      if (farEnd && next > gain) next = gain; // never raised while the other side plays (their echo)
      next = Math.max(1, Math.min(MAX_GAIN, next));
      // a sudden loud sound while the gain is up: brought down within the first tenth of the chunk (about 8 ms: fast, still no step)
      let peak = 0;
      for (let i = 0; i < input.length; i++) { const a = Math.abs(input[i]); if (a > peak) peak = a; }
      let rampLen = input.length || 1;
      if (peak * gain > LIMIT_KNEE && gain > 1) { next = Math.max(1, Math.min(next, LIMIT_KNEE / peak)); rampLen = Math.max(1, Math.floor(input.length / 10)); }
      // ramp from the old gain to the new one (no step = no click), then the soft limiter
      const out = new Float32Array(input.length);
      for (let i = 0; i < input.length; i++) out[i] = softLimit(input[i] * (i < rampLen ? gain + ((next - gain) * (i + 1)) / rampLen : next));
      gain = next;
      if (speech) {
        stats.speech += 1;
        const after = rms * gain;
        const atMax = gain >= MAX_GAIN * 0.99;
        if (atMax) stats.atMax += 1;
        keep(stats.speechDb, toDb(rms));
        keep(stats.gainDb, Math.round(20 * Math.log10(gain)));
        const t = nowPerf();
        recent.push([t, atMax && after < TOO_QUIET_RMS]);
        while (recent.length && t - recent[0][0] > HINT_WINDOW_MS) recent.shift();
        if (recent.length >= HINT_MIN_SPEECH_CHUNKS) {
          const share = recent.filter(([, q]) => q).length / recent.length;
          if (!hint && share >= HINT_ON_SHARE) { hint = true; stats.hints += 1; } else if (hint && share <= HINT_OFF_SHARE) hint = false;
        }
      }
      return { out, gain, rms, speech };
    },
    // "Is this person clearly speaking?" for a peak after the gain: follows the room (a quiet room: 0.03, a noisy one: up to 0.2)
    speechLevel: () => Math.max(SPEECH_LEVEL_MIN, Math.min(SPEECH_LEVEL_MAX, floor * NOISE_RATIO * 3)),
    quietHint: () => hint,
    gain: () => gain,
    noiseFloor: () => floor,
    stats() {
      const med = (list) => { if (!list.length) return -1; const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
      return { speechDb: med(stats.speechDb), noiseDb: toDb(floor), gainDb: med(stats.gainDb), atMaxPct: stats.speech ? Math.round((stats.atMax / stats.speech) * 100) : 0, hints: stats.hints, speechChunks: stats.speech };
    },
  };
}
