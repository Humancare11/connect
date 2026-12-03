// Small pure helpers for the language-identification measurement (measure.mjs). No network, no key, no files except what is passed in.

// A 16-bit PCM WAV (any sample rate, mono or stereo) -> 16 kHz mono Int16Array. Anything else is refused with a plain message.
export function readWav16k(buffer) {
  const b = Buffer.from(buffer);
  if (b.length < 44 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file (convert mp3/m4a to WAV first)");
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= b.length) {
    const id = b.toString("ascii", pos, pos + 4), size = b.readUInt32LE(pos + 4), body = pos + 8;
    if (id === "fmt ") fmt = { format: b.readUInt16LE(body), channels: b.readUInt16LE(body + 2), rate: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    if (id === "data") { data = b.subarray(body, Math.min(b.length, body + size)); break; }
    pos = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("WAV without fmt/data");
  if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`WAV must be 16-bit PCM (got format ${fmt.format}, ${fmt.bits} bit)`);
  const frames = Math.floor(data.length / 2 / fmt.channels);
  const mono = new Float64Array(frames);
  for (let i = 0; i < frames; i++) { let s = 0; for (let c = 0; c < fmt.channels; c++) s += data.readInt16LE((i * fmt.channels + c) * 2); mono[i] = s / fmt.channels; }
  const outLen = Math.floor((frames * 16000) / fmt.rate);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) { // linear interpolation
    const x = (i * fmt.rate) / 16000, i0 = Math.floor(x), i1 = Math.min(frames - 1, i0 + 1), f = x - i0;
    out[i] = Math.round(mono[i0] * (1 - f) + mono[i1] * f);
  }
  return out;
}

// Where the speech ends (ms from the start): the last 20 ms window whose peak is above the floor.
export function speechEndMs(samples, floor = 600) {
  const win = 320;
  for (let end = samples.length - win; end >= 0; end -= win) {
    let peak = 0;
    for (let i = end; i < end + win; i++) peak = Math.max(peak, Math.abs(samples[i]));
    if (peak > floor) return Math.round(((end + win) / 16000) * 1000);
  }
  return 0;
}

const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s]+/gu, " ").split(/\s+/).filter(Boolean);
// Word error rate against the reference: edits / reference words (0 = exact). For Latin and Devanagari text alike.
export function wordErrorRate(reference, heard) {
  const r = norm(reference), h = norm(heard);
  if (r.length === 0) return h.length === 0 ? 0 : 1;
  const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]);
  for (let j = 1; j <= h.length; j++) d[0][j] = j;
  for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1));
  return d[r.length][h.length] / r.length;
}

// Did the recognizer hear the language it should? expect: "hi" | "en" | "mixed" (either is fine).
export function languageOk(expect, heardLocales) {
  const bases = heardLocales.map((l) => String(l || "").toLowerCase().split("-")[0]).filter(Boolean);
  if (bases.length === 0) return false;
  if (expect === "mixed") return bases.every((b) => b === "hi" || b === "en");
  return bases.every((b) => b === expect);
}

// rows -> per (source, mode, group): n, language ok %, mean word error rate, median first-word and final delay (ms).
export function summarise(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.source} | ${r.mode} | ${r.id[0]}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => ({
    key, n: list.length,
    languageOkPct: Math.round((100 * list.filter((r) => r.languageOk).length) / list.length),
    meanWer: Math.round((100 * list.reduce((s, r) => s + r.wer, 0)) / list.length) / 100,
    medianFirstWordMs: med(list.map((r) => r.firstWordMs)),
    medianFinalAfterSpeechMs: med(list.map((r) => r.finalAfterSpeechMs)),
  }));
}
