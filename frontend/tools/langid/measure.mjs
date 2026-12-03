// Measures what "pair listening" (the picked language + English, continuous language identification) does compared with today's
// "one fixed language", on short clips. Invented sentences only (clips.json); never real patient audio.
//
//   The Azure key lives ONLY in the terminal's environment for the session:
//     PowerShell:   $env:AZURE_SPEECH_KEY = Read-Host -MaskInput "key"     (not written anywhere);  $env:AZURE_SPEECH_REGION = "eastus"
//     then, from frontend/:   node tools/langid/measure.mjs --out ../../langid-results [--clips <folder with H01.wav ...>] [--only H01,E02] [--plan]
//   The key is never printed, logged, written to a file or put on a command line. Results (text of the invented sentences, languages,
//   timings) go to the --out folder: keep that folder OUTSIDE the repository.
//
//   Each clip is run twice (a) fixed: the picked language only (what the app does today), (b) pair: picked language + English
//   (English second; for an English speaker: English + the listener's language), at real-time speed, 600 ms sentence silence, as in the app.
//   Sources: "tts" = Azure neural voice reading the sentence (a repeatable baseline), "rec" = your own recordings (WAV 16-bit PCM) if --clips is given.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { readWav16k, speechEndMs, wordErrorRate, languageOk, summarise } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const has = (name) => process.argv.includes(name);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clips = JSON.parse(fs.readFileSync(path.join(here, "clips.json"), "utf8")).clips;
const only = (arg("--only") || "").split(",").filter(Boolean);
const wanted = clips.filter((c) => only.length === 0 || only.includes(c.id));
const clipsDir = arg("--clips");
const outDir = arg("--out");
const VOICES = { hi: "hi-IN-SwaraNeural", en: "en-IN-NeerjaNeural" };
const isDevanagari = (t) => /[\u0900-\u097F]/.test(t);

if (has("--plan") || !process.env.AZURE_SPEECH_KEY) {
  console.log(`${wanted.length} clips x (tts${clipsDir ? " + rec" : ""}) x (fixed, pair). Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in this terminal's environment${has("--plan") ? "" : " (not set: nothing was sent)"}.`);
  if (clipsDir) for (const c of wanted) console.log(`${c.id}: ${fs.existsSync(path.join(clipsDir, `${c.id}.wav`)) ? "recording found" : "NO recording (tts only)"}`);
  process.exit(has("--plan") ? 0 : 2);
}
if (!outDir) { console.error("give --out <folder outside the repository>"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION || "eastus";

async function synth(text) {
  const cfg = sdk.SpeechConfig.fromSubscription(key, region);
  cfg.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Raw16Khz16BitMonoPcm;
  cfg.speechSynthesisVoiceName = isDevanagari(text) ? VOICES.hi : VOICES.en;
  const s = new sdk.SpeechSynthesizer(cfg, null);
  const audio = await new Promise((res, rej) => s.speakTextAsync(text, (r) => (r.reason === sdk.ResultReason.SynthesizingAudioCompleted ? res(r.audioData) : rej(new Error("synthesis failed: " + r.errorDetails))), rej));
  s.close();
  const ab = Buffer.from(audio);
  return new Int16Array(ab.buffer, ab.byteOffset, Math.floor(ab.length / 2)).slice();
}

async function recognize(samples, { mode, picked, listener }) {
  const sc = sdk.SpeechTranslationConfig.fromSubscription(key, region);
  sc.outputFormat = sdk.OutputFormat.Detailed;
  sc.setProperty(sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs, "600");
  sc.addTargetLanguage("en");
  if (listener && listener.split("-")[0] !== "en") sc.addTargetLanguage(listener.split("-")[0]);
  const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
  const audio = sdk.AudioConfig.fromStreamInput(push);
  let rec;
  if (mode === "pair") {
    const second = picked.startsWith("en") ? listener : "en-IN";
    sc.setProperty(sdk.PropertyId.SpeechServiceConnection_LanguageIdMode, "Continuous");
    rec = sdk.TranslationRecognizer.FromConfig(sc, sdk.AutoDetectSourceLanguageConfig.fromLanguages([picked, second]), audio);
  } else {
    sc.speechRecognitionLanguage = picked;
    rec = new sdk.TranslationRecognizer(sc, audio);
  }
  let t0 = 0, firstPartialAt = null, lastFinalAt = null;
  const finals = [];
  rec.recognizing = (s, e) => { if (firstPartialAt === null && e.result.text) firstPartialAt = Date.now(); };
  rec.recognized = (s, e) => {
    if (e.result.reason !== sdk.ResultReason.TranslatedSpeech && e.result.reason !== sdk.ResultReason.RecognizedSpeech) return;
    if (!e.result.text) return;
    let lang = picked, conf = null, en = "";
    try { if (mode === "pair") lang = sdk.AutoDetectSourceLanguageResult.fromResult(e.result).language || picked; } catch { /* keep picked */ }
    try { conf = JSON.parse(e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult)).NBest[0].Confidence; } catch { /* none */ }
    try { en = e.result.translations.get("en") || ""; } catch { /* none */ }
    lastFinalAt = Date.now();
    finals.push({ text: e.result.text, lang, conf, en });
  };
  await new Promise((res, rej) => rec.startContinuousRecognitionAsync(res, (err) => rej(new Error(String(err)))));
  t0 = Date.now();
  const chunk = 1600; // 100 ms
  for (let i = 0; i < samples.length; i += chunk) {
    const part = samples.subarray(i, i + chunk);
    push.write(part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength));
    await sleep(Math.max(0, t0 + ((i + chunk) / 16000) * 1000 - Date.now()));
  }
  const silence = new Int16Array(32000); // 2 s of silence so the last sentence is closed
  push.write(silence.buffer);
  await sleep(2600);
  await new Promise((res) => rec.stopContinuousRecognitionAsync(res, res));
  push.close(); rec.close();
  const endMs = speechEndMs(samples);
  return { finals, firstWordMs: firstPartialAt === null ? null : firstPartialAt - t0, finalAfterSpeechMs: lastFinalAt === null ? null : lastFinalAt - t0 - endMs };
}

const rows = [];
for (const c of wanted) {
  const sources = [["tts", await synth(c.text)]];
  const file = clipsDir && path.join(clipsDir, `${c.id}.wav`);
  if (file && fs.existsSync(file)) { try { sources.push(["rec", readWav16k(fs.readFileSync(file))]); } catch (e) { console.error(`${c.id}.wav: ${e.message}`); } }
  for (const [source, samples] of sources) {
    for (const mode of ["fixed", "pair"]) {
      try {
        const r = await recognize(samples, { mode, picked: c.picked, listener: c.listener || null });
        const heard = r.finals.map((f) => f.text).join(" ");
        rows.push({ id: c.id, source, mode, picked: c.picked, expect: c.expect, heardLangs: [...new Set(r.finals.map((f) => f.lang))].join("+"), text: heard, en: r.finals.map((f) => f.en).join(" "),
          conf: r.finals.length ? Math.round((100 * r.finals.reduce((s, f) => s + (f.conf ?? 0), 0)) / r.finals.length) / 100 : null, segments: r.finals.length,
          languageOk: languageOk(c.expect, r.finals.map((f) => f.lang)), wer: Math.round(1000 * wordErrorRate(c.text, heard)) / 1000, firstWordMs: r.firstWordMs, finalAfterSpeechMs: r.finalAfterSpeechMs });
        process.stdout.write(`${c.id} ${source} ${mode}: ${rows.at(-1).heardLangs || "(nothing)"} wer ${rows.at(-1).wer}\n`);
      } catch (e) { console.error(`${c.id} ${source} ${mode}: failed (${String(e.message).replace(key, "***").slice(0, 120)})`); }
    }
  }
}
const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const cols = ["id", "source", "mode", "picked", "expect", "heardLangs", "languageOk", "wer", "conf", "segments", "firstWordMs", "finalAfterSpeechMs", "text", "en"];
fs.writeFileSync(path.join(outDir, "results.csv"), [cols.join(","), ...rows.map((r) => cols.map((k) => cell(r[k])).join(","))].join("\n"), "utf8");
const sum = summarise(rows);
const md = ["| source | mode | group | n | language right % | mean word error | median first word ms | median final after speech ms |", "|---|---|---|---|---|---|---|---|",
  ...sum.map((s) => { const [src, mode, g] = s.key.split(" | "); return `| ${src} | ${mode} | ${g} | ${s.n} | ${s.languageOkPct} | ${s.meanWer} | ${s.medianFirstWordMs} | ${s.medianFinalAfterSpeechMs} |`; })].join("\n");
fs.writeFileSync(path.join(outDir, "summary.md"), md + "\n", "utf8");
console.log("\n" + md + `\n\nWritten to ${outDir} (results.csv, summary.md)`);
