// The fake microphones for the two-browser soak: one WAV per side, which Chrome plays in a loop as that browser's microphone.
//   mock (default): no voice at all, a soft synthetic hum (220-330 Hz) for 2.6 s in that side's turn of a 12 s cycle, silence otherwise.
//                   The fake recognizer "hears" the script; the hum only makes the microphone level real (the watchdog looks at it).
//   --azure:        the script's invented sentences read by Azure neural voices (en-IN for the doctor, hi-IN for the patient), one every
//                   12 s, 12 sentences per loop. Needs AZURE_SPEECH_KEY / AZURE_SPEECH_REGION in THIS terminal; the key is never written.
// node tests/soak/makeSoakWav.mjs --out <folder> [--azure]   -> <folder>/doctor.wav, <folder>/patient.wav
import fs from "node:fs";
import path from "node:path";
import { scriptLine, LINE_EVERY_MS } from "./soakCore.mjs";

const RATE = 16000;
function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write("WAVE", 8); b.write("fmt ", 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i]))), 44 + i * 2);
  return b;
}

export function mockWav(role) {
  const cycle = (2 * LINE_EVERY_MS) / 1000, offset = role === "doctor" ? 0 : LINE_EVERY_MS / 1000;
  const s = new Float64Array(Math.round(cycle * RATE));
  for (let i = 0; i < Math.round(2.6 * RATE); i++) {
    const t = i / RATE, env = Math.min(1, t / 0.05, (2.6 - t) / 0.05) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t)); // syllable-like
    s[Math.round(offset * RATE) + i] = 4000 * env * (Math.sin(2 * Math.PI * (220 + 110 * Math.sin(2 * Math.PI * 0.7 * t)) * t));
  }
  return wav(s);
}

async function azureWav(role) {
  const sdk = await import("microsoft-cognitiveservices-speech-sdk");
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION || "eastus";
  if (!key) throw new Error("AZURE_SPEECH_KEY is not set in this terminal");
  const lines = [];
  for (let n = role === "doctor" ? 0 : 1; lines.length < 12; n += 2) lines.push(scriptLine(n));
  const slot = Math.round((2 * LINE_EVERY_MS / 1000) * RATE);
  const out = new Float64Array(slot * lines.length);
  for (let k = 0; k < lines.length; k++) {
    const cfg = sdk.SpeechConfig.fromSubscription(key, region);
    cfg.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Raw16Khz16BitMonoPcm;
    cfg.speechSynthesisVoiceName = role === "doctor" ? "en-IN-NeerjaNeural" : "hi-IN-SwaraNeural";
    const synth = new sdk.SpeechSynthesizer(cfg, null);
    const audio = await new Promise((res, rej) => synth.speakTextAsync(lines[k].text.replace(/ \d+$/, ""), (r) => (r.reason === sdk.ResultReason.SynthesizingAudioCompleted ? res(r.audioData) : rej(new Error("synthesis failed"))), rej));
    synth.close();
    const pcm = new Int16Array(audio.slice(0));
    const start = k * slot + (role === "doctor" ? 0 : Math.round((LINE_EVERY_MS / 1000) * RATE));
    for (let i = 0; i < pcm.length && start + i < out.length; i++) out[start + i] = pcm[i];
  }
  return wav(out);
}

export async function makeSoakWavs(outDir, { azure = false } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const files = {};
  for (const role of ["doctor", "patient"]) {
    files[role] = path.join(outDir, `${role}.wav`);
    fs.writeFileSync(files[role], azure ? await azureWav(role) : mockWav(role));
  }
  return files;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("makeSoakWav.mjs")) {
  const i = process.argv.indexOf("--out");
  const out = i > 0 ? process.argv[i + 1] : null;
  if (!out) { console.error("give --out <folder>"); process.exit(2); }
  const files = await makeSoakWavs(out, { azure: process.argv.includes("--azure") });
  console.log(`written: ${files.doctor}, ${files.patient}`);
}
