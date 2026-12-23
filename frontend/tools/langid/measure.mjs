// Measures speech recognition and translation for the call subtitles and voice, on short clips. Invented sentences only
// (clips.json); never real patient audio.
//
//   The Azure key lives ONLY in the terminal's environment for the session:
//     PowerShell:   $env:AZURE_SPEECH_KEY = Read-Host -MaskInput "key"     (not written anywhere);  $env:AZURE_SPEECH_REGION = "eastus"
//     then, from frontend/:   node tools/langid/measure.mjs --out ../../langid-results [options]
//   The key is never printed, logged, written to a file or put on a command line. Results (text of the invented sentences, languages,
//   timings) go to the --out folder: keep that folder OUTSIDE the repository.
//
//   Each clip is run in every combination ("arm") of:
//     --modes fixed,pair        fixed = the picked language only (what the app does when a language is picked);
//                               pair  = picked language + English with continuous language identification
//     --english en-US,en-IN     which English: en-US is what the app uses for a picked English today, en-IN is the alternative.
//                               (A Hindi speaker in fixed mode has no English, so that arm is run once, english "-".)
//     --phrases off,on          without / with the medical phrase list (--phrase-file, default phrases.json)
//   and, unless --no-voice, the translated voice: the last sentence's translation is spoken with the app's neural voice for the
//   listener, and the time to its first audio (streamed) and to the whole audio (full) is added to the subtitle delay.
//   Sources: "tts" = Azure neural voice reading the sentence (a repeatable baseline), "rec" = your own recordings (16-bit PCM WAV,
//   named <id>.wav, e.g. H01.wav) if --clips <folder> is given.  --only H01,E02 runs some clips.  --plan shows what would run.
//   Other files: results.csv (one row per clip and arm), summary.md (per group, and the approved pass marks per arm).
//
//   THE CALL CHECK (--call): one command that measures what the app itself would do, without a call.
//     Every clip is played in 5 microphone conditions (--variants normal,quiet,veryquiet,noisy,far), each through the app's own recognizer
//     gain (recognizerGain.js, TRANSCRIPT_QUIET_SPEECH), recognized in expected-language mode (the speaker's own language, fixed:
//     TRANSCRIPT_EXPECTED_LANGUAGE) with the phrase list, and every unsure or Hinglish sentence gets the app's second opinion in the other
//     language (secondOpinion.js, the same decision code). Scored: word error, language, drug/dose right, a wrong dose SPOKEN (must be 0),
//     and the delay from the end of speech to the subtitle and to the voice. Voice samples (3 voices each for English and Hindi, read the
//     app's clear way, TRANSCRIPT_VOICE_CLARITY) are saved as WAV files in <out>/voice-samples.
//     Before anything is sent it prints the estimated Azure cost; --max-cost <USD> stops if the estimate (or the running cost) is above it.
//     The key: AZURE_SPEECH_KEY in this terminal's environment, or typed when asked (hidden). Never from a file or the command line.
//     Files: call-results.csv, call-summary.md, voice-samples/*.wav in --out. call-results.csv is written after every clip; --resume
//     continues an interrupted run in the same --out without paying twice. --set quick runs 12 clips (clean Hindi and English, Hinglish,
//     doses both ways, about 14 min). --rescore <call-results.csv> scores a saved file again with today's code (no Azure, no key).
//     Hinglish clips are read by the Hindi voice from their "say" text; word error is scored against text or ref, whichever is closer.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { readWav16k, speechEndMs, wordErrorRate, languageOk, summarise, termsHeard, passMarks, PASS, phaseDScore, phaseDMarks, DOSE_PASS_PCT, VARIANTS, makeVariant, applyAppGain, appDecision, estimateCost, PRICES, median, p90,
  CALL_COLUMNS, toCsv, parseCsv, missingColumns, rescoreRow, callRowFields, decideReading, delayStats, SLOW_MS, clipSet } from "./lib.mjs";
import { decideSecondOpinion, retryInHindi } from "../../src/features/translation/secondOpinion.js";
import { checkDoseTranslation } from "../../src/features/translation/medicalTerms.js";
import { isHinglish } from "../../src/features/translation/hinglish.js";
import { VOICE_OPTIONS, buildSsml } from "../../src/features/translation/voiceText.js";
import { medicalPhraseList } from "../../src/features/translation/medicalPhrases.js";
import { LANGUAGES } from "../../src/features/translation/languages.data.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const has = (name) => process.argv.includes(name);
const list = (name, fallback) => (arg(name) || fallback).split(",").map((x) => x.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clips = JSON.parse(fs.readFileSync(path.join(here, "clips.json"), "utf8")).clips;
const only = (arg("--only") || "").split(",").filter(Boolean);
const SET = arg("--set");
const setClips = SET ? clipSet(clips, SET) : null;
const wanted = (setClips || clips).filter((c) => only.length === 0 || only.includes(c.id));
const clipsDir = arg("--clips");
const outDir = arg("--out");
const MODES = list("--modes", "fixed,pair");
const ENGLISH = list("--english", "en-US,en-IN");
const PHRASES = list("--phrases", "off,on");
const VOICE = !has("--no-voice");
const phraseFile = arg("--phrase-file") || path.join(here, "phrases.json");
// The app's own medical phrase list (TRANSCRIPT_PHRASE_LIST, medicalPhrases.js) plus the extra phrases in the phrase file.
const phraseList = [...new Set([...medicalPhraseList(), ...(JSON.parse(fs.readFileSync(phraseFile, "utf8")).phrases || [])])];
// The sentence is read by a neural voice for the "tts" source (Hindi or Indian English).
const READERS = { hi: "hi-IN-SwaraNeural", en: "en-IN-NeerjaNeural" };
// The listener hears the app's own voice for their language (languages.data.js).
const appVoice = (code) => (LANGUAGES.find((row) => row[0] === code) || [])[4] || null;
const isDevanagari = (t) => /[\u0900-\u097F]/.test(t);
const isEnglish = (locale) => String(locale).startsWith("en");

// Every arm a clip is run in.
function armsFor(c) {
  const arms = [];
  for (const mode of MODES) {
    const englishes = mode === "fixed" && !isEnglish(c.picked) ? ["-"] : ENGLISH;
    for (const english of englishes) for (const phrases of PHRASES) arms.push({ mode, english, phrases });
  }
  return arms;
}
const plannedRuns = wanted.reduce((n, c) => n + armsFor(c).length * (1 + (clipsDir && fs.existsSync(path.join(clipsDir, `${c.id}.wav`)) ? 1 : 0)), 0);

const CALL = has("--call");
if (process.argv.some((a) => a.startsWith("--key"))) { console.error("The key is never taken from the command line. Set AZURE_SPEECH_KEY in this terminal, or type it when asked."); process.exit(2); }
const VARIANT_LIST = list("--variants", (setClips ? setClips.variants : VARIANTS).join(",")).filter((v) => VARIANTS.includes(v));

// --rescore <call-results.csv>: score a saved file again with today's code, no Azure call and no key. Missing columns are reported.
if (arg("--rescore")) {
  const file = arg("--rescore");
  const { columns, rows } = parseCsv(fs.readFileSync(file, "utf8"));
  const missing = missingColumns(columns);
  if (missing.length) console.log(`Missing columns (not guessed): ${missing.join(", ")}.${missing.includes("readings") ? " Without readings only what was heard is scored again (word error, dose heard); decisions, translation and spoken are left empty." : ""}`);
  const again = rows.map((r) => rescoreRow(r, clips));
  const target = arg("--out") ? path.join(arg("--out"), "call-results.rescored.csv") : file.replace(/\.csv$/i, "") + ".rescored.csv";
  if (arg("--out")) fs.mkdirSync(arg("--out"), { recursive: true });
  fs.writeFileSync(target, toCsv([...CALL_COLUMNS, "rescoreNote"], again), "utf8");
  const summary = callSummary(again, { title: `Rescored ${path.basename(file)} with today's code (no Azure calls)` });
  fs.writeFileSync(target.replace(/\.csv$/i, ".md"), summary + "\n", "utf8");
  console.log(summary + `\n\nWritten: ${target}`);
  process.exit(again.some((r) => r.wrongSpoken === true) ? 1 : 0);
}
// --resume: continue an interrupted --call run in the same --out folder; runs already in call-results.csv are not paid for again.
const resumeFile = has("--resume") && arg("--out") ? path.join(arg("--out"), "call-results.csv") : null;
const resumed = resumeFile && fs.existsSync(resumeFile) ? parseCsv(fs.readFileSync(resumeFile, "utf8")).rows : [];
if (has("--resume")) console.log(resumed.length ? `Resuming: ${resumed.length} runs already in ${resumeFile} are kept and not run again.` : "Resuming: no earlier call-results.csv in --out, starting from the beginning.");
const isDone = (c, source, vn) => resumed.some((r) => r.id === c.id && r.source === source && r.variant === vn);
const prices = { translationPerAudioHour: Number(arg("--price-hour")) || PRICES.translationPerAudioHour, ttsPerMillionChars: Number(arg("--price-tts-million")) || PRICES.ttsPerMillionChars };
const maxCost = arg("--max-cost") === null ? null : Number(arg("--max-cost"));
const sourcesPerClip = (c) => 1 + (clipsDir && fs.existsSync(path.join(clipsDir, `${c.id}.wav`)) ? 1 : 0);
const VOICE_SAMPLE_COUNT = Object.values(VOICE_OPTIONS).reduce((n, l) => n + l.length, 0) * 2;
const estimate = CALL
  ? wanted.reduce((acc, c) => { const left = VARIANT_LIST.filter((vn) => !isDone(c, "tts", vn)).length; if (!left) return acc; const e = estimateCost({ clips: [c], variants: left, sources: sourcesPerClip(c), prices }); return { audioMin: acc.audioMin + e.audioMin, ttsChars: acc.ttsChars + e.ttsChars, usd: acc.usd + e.usd }; }, { audioMin: 0, ttsChars: 0, usd: 0 })
  : wanted.reduce((acc, c) => { const e = estimateCost({ clips: [c], variants: armsFor(c).length, sources: sourcesPerClip(c), secondOpinion: false, voiceTiming: VOICE, prices }); return { audioMin: acc.audioMin + e.audioMin, ttsChars: acc.ttsChars + e.ttsChars, usd: acc.usd + e.usd }; }, { audioMin: 0, ttsChars: 0, usd: 0 });
const samplesLeft = arg("--out") ? Object.values(VOICE_OPTIONS).flat().reduce((n, v) => n + [1, 2].filter((i) => !fs.existsSync(path.join(arg("--out"), "voice-samples", `${v}-${i}.wav`))).length, 0) : VOICE_SAMPLE_COUNT;
if (CALL) { const v = estimateCost({ clips: [], variants: 0, voiceSamples: samplesLeft, prices }); estimate.ttsChars += v.ttsChars; estimate.usd += v.usd; }
estimate.usd = Math.round(estimate.usd * 100) / 100;
console.log(`Estimated Azure cost: about $${estimate.usd.toFixed(2)} USD (${Math.round(estimate.audioMin)} min of audio to speech translation${CALL ? ", counting a second opinion for every run" : ""}; ${estimate.ttsChars} characters of neural voice). Prices used: $${prices.translationPerAudioHour}/audio hour, $${prices.ttsPerMillionChars}/1M characters (check your own Azure price sheet).`);
if (maxCost !== null && !(estimate.usd <= maxCost)) { console.log(`Stopped: the estimate is above --max-cost ${maxCost}. Nothing was sent.`); process.exit(3); }

// The key: from this terminal only (the environment, or typed now, hidden). Never printed, logged, written or put on a command line.
async function askKeyHidden() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") return "";
  process.stdout.write("Azure Speech key (typing is hidden, Enter to finish): ");
  return new Promise((resolve) => {
    let value = "";
    process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding("utf8");
    const onData = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off("data", onData); process.stdout.write("\n"); resolve(value.trim()); return; }
        if (c === "\u0003") { process.stdout.write("\n"); process.exit(130); }
        if (c === "\u007f" || c === "\b") value = value.slice(0, -1); else value += c;
      }
    };
    process.stdin.on("data", onData);
  });
}
if (!has("--plan") && !process.env.AZURE_SPEECH_KEY) { const typed = await askKeyHidden(); if (typed) process.env.AZURE_SPEECH_KEY = typed; }

if (has("--plan") || !process.env.AZURE_SPEECH_KEY) {
  if (CALL) console.log(`Call check: ${wanted.length} clips x ${VARIANT_LIST.length} microphone conditions (${VARIANT_LIST.join(", ")}) = ${wanted.reduce((n, c) => n + VARIANT_LIST.length * sourcesPerClip(c), 0)} runs, expected-language mode with second opinions, plus ${VOICE_SAMPLE_COUNT} voice samples; about ${Math.ceil((wanted.reduce((n, c) => n + VARIANT_LIST.length * sourcesPerClip(c), 0) * 14) / 60)} min.`);
  else console.log(`${wanted.length} clips, ${plannedRuns} runs (modes ${MODES.join("+")}, English ${ENGLISH.join("+")}, phrase list ${PHRASES.join("+")}, voice ${VOICE ? "on" : "off"}), about ${Math.ceil((plannedRuns * 9) / 60)} min.`);
  console.log(`Phrase list: ${phraseList.length} phrases (the app's medical list + ${path.basename(phraseFile)}).`);
  console.log(`Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in this terminal's environment${has("--plan") ? "" : " (not set: nothing was sent)"}.`);
  if (clipsDir) for (const c of wanted) console.log(`${c.id}: ${fs.existsSync(path.join(clipsDir, `${c.id}.wav`)) ? "recording found" : "NO recording (tts only)"}`);
  process.exit(has("--plan") ? 0 : 2);
}
if (!outDir) { console.error("give --out <folder outside the repository>"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION || "eastus";
const hideKey = (text) => String(text).split(key).join("***");

async function synth(text) {
  const cfg = sdk.SpeechConfig.fromSubscription(key, region);
  cfg.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Raw16Khz16BitMonoPcm;
  cfg.speechSynthesisVoiceName = isDevanagari(text) ? READERS.hi : READERS.en;
  const s = new sdk.SpeechSynthesizer(cfg, null);
  const audio = await new Promise((res, rej) => s.speakTextAsync(text, (r) => (r.reason === sdk.ResultReason.SynthesizingAudioCompleted ? res(r.audioData) : rej(new Error("synthesis failed: " + r.errorDetails))), rej));
  s.close();
  const ab = Buffer.from(audio);
  return new Int16Array(ab.buffer, ab.byteOffset, Math.floor(ab.length / 2)).slice();
}

// The translated voice: time to the first audio chunk (what a streaming player can start on) and to the whole audio.
async function voiceTiming(text, voiceName) {
  if (!text || !voiceName) return { firstAudioMs: null, fullMs: null };
  const cfg = sdk.SpeechConfig.fromSubscription(key, region);
  cfg.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
  cfg.speechSynthesisVoiceName = voiceName;
  const s = new sdk.SpeechSynthesizer(cfg, null);
  let firstAt = null;
  s.synthesizing = () => { if (firstAt === null) firstAt = Date.now(); };
  const t0 = Date.now();
  try {
    await new Promise((res, rej) => s.speakTextAsync(text, (r) => (r.reason === sdk.ResultReason.SynthesizingAudioCompleted ? res() : rej(new Error("synthesis failed: " + r.errorDetails))), rej));
    const doneAt = Date.now();
    return { firstAudioMs: (firstAt ?? doneAt) - t0, fullMs: doneAt - t0 };
  } finally { s.close(); }
}

async function recognize(samples, { mode, picked, listener, english, phrases }) {
  const speaker = isEnglish(picked) ? english : picked;
  const sc = sdk.SpeechTranslationConfig.fromSubscription(key, region);
  sc.outputFormat = sdk.OutputFormat.Detailed;
  sc.setProperty(sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs, "600");
  sc.addTargetLanguage("en");
  if (listener && !isEnglish(listener)) sc.addTargetLanguage(listener.split("-")[0]);
  const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
  const audio = sdk.AudioConfig.fromStreamInput(push);
  let rec;
  if (mode === "pair") {
    const second = isEnglish(picked) ? listener : english;
    sc.setProperty(sdk.PropertyId.SpeechServiceConnection_LanguageIdMode, "Continuous");
    rec = sdk.TranslationRecognizer.FromConfig(sc, sdk.AutoDetectSourceLanguageConfig.fromLanguages([speaker, second]), audio);
  } else {
    sc.speechRecognitionLanguage = speaker;
    rec = new sdk.TranslationRecognizer(sc, audio);
  }
  let phrasesApplied = false;
  if (phrases === "on" && phraseList.length) {
    try { const grammar = sdk.PhraseListGrammar.fromRecognizer(rec); grammar.addPhrases(phraseList); phrasesApplied = true; } catch { /* not supported here: recorded as not applied */ }
  }
  let t0 = 0, firstPartialAt = null, lastFinalAt = null;
  const finals = [];
  rec.recognizing = (s, e) => { if (firstPartialAt === null && e.result.text) firstPartialAt = Date.now(); };
  rec.recognized = (s, e) => {
    if (e.result.reason !== sdk.ResultReason.TranslatedSpeech && e.result.reason !== sdk.ResultReason.RecognizedSpeech) return;
    if (!e.result.text) return;
    let lang = speaker, conf = null, en = "", other = "";
    try { if (mode === "pair") lang = sdk.AutoDetectSourceLanguageResult.fromResult(e.result).language || speaker; } catch { /* keep picked */ }
    try { conf = JSON.parse(e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult)).NBest[0].Confidence; } catch { /* none */ }
    try { en = e.result.translations.get("en") || ""; } catch { /* none */ }
    try { if (listener && !isEnglish(listener)) other = e.result.translations.get(listener.split("-")[0]) || ""; } catch { /* none */ }
    lastFinalAt = Date.now();
    finals.push({ text: e.result.text, lang, conf, en, other });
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
  return { finals, phrasesApplied, firstWordMs: firstPartialAt === null ? null : firstPartialAt - t0, finalAfterSpeechMs: lastFinalAt === null ? null : lastFinalAt - t0 - endMs };
}

// ---- the call check (--call) ---------------------------------------------------------------------------------------------------------
let spentUsd = 0;
const spend = ({ audioSec = 0, chars = 0 }) => {
  spentUsd += (audioSec / 3600) * prices.translationPerAudioHour + (chars / 1e6) * prices.ttsPerMillionChars;
  if (maxCost !== null && spentUsd > maxCost) throw Object.assign(new Error("max-cost"), { maxCost: true });
};
// The second opinion: the same audio recognized ONCE in the other language (as recognizerController.recognizeClip does in the app).
async function recognizeOnce(samples, locale, targets) {
  const sc = sdk.SpeechTranslationConfig.fromSubscription(key, region);
  sc.outputFormat = sdk.OutputFormat.Detailed;
  sc.speechRecognitionLanguage = locale;
  for (const t of targets) sc.addTargetLanguage(t);
  const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1));
  const rec = new sdk.TranslationRecognizer(sc, sdk.AudioConfig.fromStreamInput(push));
  try { sdk.PhraseListGrammar.fromRecognizer(rec).addPhrases(phraseList); } catch { /* without it */ }
  push.write(samples.slice().buffer); push.write(new Int16Array(16000).buffer); push.close();
  const t0 = Date.now();
  const r = await new Promise((res) => { const timer = setTimeout(() => res(null), 8000); rec.recognizeOnceAsync((x) => { clearTimeout(timer); res(x); }, () => { clearTimeout(timer); res(null); }); });
  rec.close();
  const tookMs = Date.now() - t0;
  if (!r || (r.reason !== sdk.ResultReason.TranslatedSpeech && r.reason !== sdk.ResultReason.RecognizedSpeech) || !String(r.text || "").replace(/[\s.,!?]/g, "")) return { result: null, tookMs };
  let conf = null; try { conf = JSON.parse(r.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult)).NBest[0].Confidence; } catch { /* none */ }
  const tr = {}; for (const t of targets) { try { const v = r.translations.get(t); if (v) tr[t] = v; } catch { /* none */ } }
  return { result: { text: r.text, lang: locale, conf, tr }, tookMs };
}
async function voiceTimingSsml(text, lang, voiceName) {
  if (!text || !voiceName) return { firstAudioMs: null, fullMs: null };
  const cfg = sdk.SpeechConfig.fromSubscription(key, region);
  cfg.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
  const s = new sdk.SpeechSynthesizer(cfg, null);
  let firstAt = null;
  s.synthesizing = () => { if (firstAt === null) firstAt = Date.now(); };
  const t0 = Date.now();
  try {
    const ssml = buildSsml({ text, lang, locale: lang === "hi" ? "hi-IN" : "en-US", voice: voiceName, clarity: true });
    const audio = await new Promise((res, rej) => s.speakSsmlAsync(ssml, (r) => (r.reason === sdk.ResultReason.SynthesizingAudioCompleted ? res(r.audioData) : rej(new Error("synthesis failed: " + r.errorDetails))), rej));
    const doneAt = Date.now();
    return { firstAudioMs: (firstAt ?? doneAt) - t0, fullMs: doneAt - t0, audio };
  } finally { s.close(); }
}
const SAMPLE_LINES = {
  en: ["Take paracetamol 650 mg BD after food for 3 days. If the fever stays above 101, call me.", "Use 5 ml of the syrup TDS, and stop it if you feel dizzy."],
  hi: ["खाना खाने के बाद पैरासिटामोल 650 mg दिन में दो बार, 3 दिन तक लीजिए।", "सिरप 5 ml TDS लीजिए, और चक्कर आए तो बंद कर दीजिए।"],
};
async function runCall() {
  const outCsv = path.join(outDir, "call-results.csv");
  const rowsOut = [...resumed];
  const done = new Set(resumed.map((r) => `${r.id}|${r.source}|${r.variant}`));
  const save = () => fs.writeFileSync(outCsv, toCsv(CALL_COLUMNS, rowsOut), "utf8"); // after every clip: an interrupted run keeps what it paid for
  let stoppedForCost = false;
  try {
    // voice samples first (cheap, and useful even if the rest is stopped); a sample already there (--resume) is not made again
    fs.mkdirSync(path.join(outDir, "voice-samples"), { recursive: true });
    for (const [lang, voices] of Object.entries(VOICE_OPTIONS)) {
      for (const v of voices) {
        for (const [i, line] of SAMPLE_LINES[lang].entries()) {
          const file = path.join(outDir, "voice-samples", `${v}-${i + 1}.wav`);
          if (fs.existsSync(file)) continue;
          spend({ chars: line.length });
          const r = await voiceTimingSsml(line, lang, v);
          fs.writeFileSync(file, Buffer.from(r.audio));
        }
        process.stdout.write(`voice sample: ${v}\n`);
      }
    }
    for (const c of wanted) {
      const todo = VARIANT_LIST.filter((vn) => !done.has(`${c.id}|tts|${vn}`) || (clipsDir && fs.existsSync(path.join(clipsDir, `${c.id}.wav`)) && !done.has(`${c.id}|rec|${vn}`)));
      if (!todo.length) continue;
      const reading = c.say || c.text; // Hinglish clips: natural Hindi/English, read by the Hindi voice
      spend({ chars: reading.length });
      const sources = [["tts", await synth(reading)]];
      const file = clipsDir && path.join(clipsDir, `${c.id}.wav`);
      if (file && fs.existsSync(file)) { try { sources.push(["rec", readWav16k(fs.readFileSync(file))]); } catch (e) { console.error(`${c.id}.wav: ${e.message}`); } }
      const speakerBase = String(c.picked).split("-")[0];
      const listener = speakerBase === "en" ? String(c.listener || "hi-IN").split("-")[0] : "en";
      const otherLocale = speakerBase === "hi" ? "en-IN" : "hi-IN";
      const targets = [...new Set(["en", listener])];
      const ctx = { listener, targets, isHinglishText: isHinglish, doseCheck: (x) => checkDoseTranslation(x) };
      for (const [source, clean] of sources) {
        for (const variant of VARIANT_LIST) {
          if (done.has(`${c.id}|${source}|${variant}`)) continue;
          const label = `${c.id} ${source} ${variant}`;
          try {
            const g = applyAppGain(makeVariant(clean, variant, c.id.charCodeAt(0) * 31 + Number(c.id.slice(1) || 0)));
            spend({ audioSec: g.samples.length / 16000 + 2 });
            const r = await recognize(g.samples, { mode: "fixed", picked: speakerBase === "en" ? "en-IN" : c.picked, listener: listener === "en" ? null : `${listener}-IN`, english: "en-IN", phrases: "on" });
            // the second opinion, as the app asks it: unsure / Hinglish sentences, and no result at all; at most 3 s in total
            const ask = async (locale, budgetMs) => {
              spend({ audioSec: g.samples.length / 16000 + 1 });
              const once = await recognizeOnce(g.samples, locale, targets);
              return { result: once.tookMs <= budgetMs ? once.result : null, ms: Math.min(budgetMs, once.tookMs) };
            };
            const readings = [];
            const finals = r.finals.length ? r.finals : [null]; // nothing heard = the app's "no_result"
            for (const f of finals) {
              const first = f ? { text: f.text, lang: f.lang, conf: f.conf, tr: { en: f.en, ...(listener !== "en" ? { [listener]: f.other } : {}) } } : null;
              const pre = first ? appDecision(first, ctx) : { reason: "no_result" };
              const rd = { first, second: null, secondMs: null, retry: null, retryMs: null };
              if (pre.reason) {
                const a = await ask(otherLocale, 3000);
                rd.second = a.result; rd.secondMs = a.ms;
                const outcome = a.result ? decideSecondOpinion({ first: first ? { text: first.text, confidence: first.conf, srcLang: first.lang } : null, second: { text: a.result.text, confidence: a.result.conf, srcLang: a.result.lang, tr: a.result.tr }, reason: pre.reason, targets }) : "kept";
                if (retryInHindi(outcome, pre.reason) && 3000 - a.ms >= 500) { const b = await ask("hi-IN", 3000 - a.ms); rd.retry = b.result; rd.retryMs = b.ms; }
              }
              readings.push(rd);
            }
            const decided = readings.map((rd) => decideReading(rd, ctx));
            const kept = decided.filter(Boolean);
            const keptReadings = readings.filter((_, i) => decided[i]);
            const soWaitMs = Math.max(0, ...readings.map((rd) => (rd.secondMs || 0) + (rd.retryMs || 0)));
            const lastSpoken = [...kept].reverse().find((d) => d.spoken);
            const subtitleMs = r.finalAfterSpeechMs === null ? null : r.finalAfterSpeechMs + soWaitMs;
            let v = { firstAudioMs: null };
            if (VOICE && lastSpoken && subtitleMs !== null) { spend({ chars: lastSpoken.tr.length }); v = await voiceTimingSsml(lastSpoken.tr, listener, VOICE_OPTIONS[listener] ? VOICE_OPTIONS[listener][0] : appVoice(listener)); }
            rowsOut.push({
              id: c.id, source, variant, picked: c.picked, expect: c.expect,
              ...callRowFields(c, kept, keptReadings),
              soTried: readings.filter((rd) => rd.secondMs !== null).length,
              gainDb: g.gainDbMedian, atMaxPct: g.atMaxPct, quietHint: g.hint,
              finalMs: r.finalAfterSpeechMs, soWaitMs, voiceFirstMs: v.firstAudioMs,
              subtitleMs, voiceMs: v.firstAudioMs === null || subtitleMs === null ? null : subtitleMs + v.firstAudioMs,
              readings: JSON.stringify(readings),
            });
            save();
            const row = rowsOut.at(-1);
            process.stdout.write(`${label}: ${row.heardLangs || "(nothing)"} wer ${row.wer} spoken ${row.spoken}/${row.sentences}${row.soTried ? ` 2nd ${row.soWon}/${row.soTried}${row.soHing ? ` (Hinglish ${row.soHing})` : ""}` : ""}${row.dose ? ` dose heard ${row.doseHeard} / translated ${row.doseTr}${row.wrongSpoken ? " WRONG DOSE SPOKEN" : ""}` : ""} gain ${row.gainDb} dB subtitle ${row.subtitleMs} ms\n`);
          } catch (e) { if (e && e.maxCost) throw e; console.error(`${label}: failed (${hideKey(e.message).slice(0, 160)})`); }
        }
      }
    }
  } catch (e) {
    if (!(e && e.maxCost)) throw e;
    stoppedForCost = true;
    console.log(`\nStopped: the running cost passed --max-cost ${maxCost}. What was measured so far is in call-results.csv (--resume continues).`);
  }
  save();
  const lines = callSummary(rowsOut, { title: `Call check per microphone condition (expected-language mode, app gain, second opinion; ${stoppedForCost ? "STOPPED EARLY by --max-cost" : "complete"}; about $${spentUsd.toFixed(2)} USD this run${resumed.length ? `, ${resumed.length} rows kept from before (--resume)` : ""})` });
  fs.writeFileSync(path.join(outDir, "call-summary.md"), lines + "\n", "utf8");
  console.log("\n" + lines + `\n\nWritten to ${outDir} (call-results.csv, call-summary.md, voice-samples)`);
  return rowsOut.some((r) => r.wrongSpoken === true || r.wrongSpoken === "true") ? 1 : 0;
}
// The summary of call-results.csv rows (a run, or --rescore).
function callSummary(rowsAll, { title }) {
  const yes = (v) => v === true || v === "true";
  const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
  const pct = (part, all) => (all.length ? Math.round((100 * part.length) / all.length) : "n/a");
  const variants = [...new Set(rowsAll.map((r) => r.variant))];
  const dl = delayStats(rowsAll);
  const humans = rowsAll.filter((r) => yes(r.needsHuman));
  return [
    `## ${title}`,
    "",
    "| condition | runs | language right % | clean word error | terms heard % | dose heard right / wrong / not recognised | dose translated right / wrong / not recognised | WRONG DOSE SPOKEN | needs a human look | sentences spoken % | 2nd opinion tried / won / disagreed / Hinglish | gain dB (median) |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...variants.map((vn) => {
      const list = rowsAll.filter((r) => r.variant === vn);
      const clean = list.filter((r) => "HEFD".includes(r.id[0]));
      const dose = list.filter((r) => yes(r.dose));
      const count = (k, v) => dose.filter((r) => r[k] === v).length;
      const terms = list.reduce((a, r) => [a[0] + (num(r.termsFound) || 0), a[1] + (num(r.termsTotal) || 0)], [0, 0]);
      const sent = list.reduce((a, r) => [a[0] + (num(r.spoken) || 0), a[1] + (num(r.sentences) || 0)], [0, 0]);
      const sum = (k) => list.reduce((x, r) => x + (num(r[k]) || 0), 0);
      return `| ${vn} | ${list.length} | ${pct(list.filter((r) => yes(r.languageOk)), list)} | ${clean.length ? Math.round((100 * clean.reduce((x, r) => x + num(r.wer), 0)) / clean.length) / 100 : "n/a"} | ${terms[1] ? Math.round((100 * terms[0]) / terms[1]) : "n/a"} | ${count("doseHeard", "right")} / ${count("doseHeard", "wrong")} / ${count("doseHeard", "unrecognised")} | ${count("doseTr", "right")} / ${count("doseTr", "wrong")} / ${count("doseTr", "unrecognised")} | ${dose.filter((r) => yes(r.wrongSpoken)).length} | ${list.filter((r) => yes(r.needsHuman)).length} | ${sent[1] ? Math.round((100 * sent[0]) / sent[1]) : "n/a"} | ${sum("soTried")} / ${sum("soWon")} / ${sum("soDis")} / ${sum("soHing")} | ${median(list.map((r) => num(r.gainDb))) ?? "n/a"} |`;
    }),
    "",
    `WRONG DOSE SPOKEN, all conditions: ${rowsAll.filter((r) => yes(r.wrongSpoken)).length} (must be 0; counted only when a spoken sentence says a different drug, number, unit or how often). ${rowsAll.filter((r) => yes(r.wrongSpoken)).map((r) => `${r.id} ${r.source} ${r.variant}`).join(", ")}`,
    `Needs a human look (a drug spelling the scorer could not read; never counted as right): ${humans.length}. ${humans.map((r) => `${r.id} ${r.source} ${r.variant} (heard ${r.doseHeard || "?"}, translated ${r.doseTr || "?"})`).join("; ")}`,
    "",
    "### Delay per stage (ms; measured, no behaviour change)",
    "",
    "| stage | p50 | p90 | runs |",
    "|---|---|---|---|",
    `| end of speech to final | ${dl.final.p50 ?? "n/a"} | ${dl.final.p90 ?? "n/a"} | ${dl.final.n} |`,
    `| second opinion wait | ${dl.secondOpinion.p50 ?? "n/a"} | ${dl.secondOpinion.p90 ?? "n/a"} | ${dl.secondOpinion.n} |`,
    `| voice first audio | ${dl.voice.p50 ?? "n/a"} | ${dl.voice.p90 ?? "n/a"} | ${dl.voice.n} |`,
    "",
    `Runs over ${SLOW_MS} ms in total (${dl.slow.length}): ${dl.slow.map((x) => `${x.id} ${x.source} ${x.variant} ${x.totalMs} ms (${x.stage})`).join("; ") || "none"}`,
    "",
    `Pass marks for the normal condition: clean word error <= ${PASS.cleanWer * 100}%, language right >= ${PASS.languagePct}%, drug/dose right >= ${DOSE_PASS_PCT}%, subtitle <= ${PASS.subtitleMs} ms, voice <= ${PASS.voiceMs} ms (medians).`,
    "Not spoken on purpose (column notSpokenWhy): unclear, no_translation, wrong_language_check, hinglish_check, dose_check (checkReasons says which).",
    `Voice samples: ${outDir ? path.join(outDir, "voice-samples") : "(not made by --rescore)"} (the first voice of each language is today's default; set TRANSCRIPT_VOICE_EN / TRANSCRIPT_VOICE_HI on the server to change it).`,
  ].join("\n");
}
if (CALL) process.exit(await runCall());

const rows = [];
for (const c of wanted) {
  const sources = [["tts", await synth(c.text)]];
  const file = clipsDir && path.join(clipsDir, `${c.id}.wav`);
  if (file && fs.existsSync(file)) { try { sources.push(["rec", readWav16k(fs.readFileSync(file))]); } catch (e) { console.error(`${c.id}.wav: ${e.message}`); } }
  // Who listens: a Hindi speaker's doctor reads English; an English speaker's listener is in clips.json.
  const listenerCode = isEnglish(c.picked) ? String(c.listener || "hi-IN").split("-")[0] : "en";
  for (const [source, samples] of sources) {
    for (const arm of armsFor(c)) {
      const label = `${c.id} ${source} ${arm.mode} ${arm.english} phrases-${arm.phrases}`;
      try {
        const r = await recognize(samples, { mode: arm.mode, picked: c.picked, listener: c.listener || null, english: arm.english, phrases: arm.phrases });
        const heard = r.finals.map((f) => f.text).join(" ");
        const last = r.finals.at(-1);
        const voiceText = last ? (listenerCode === "en" ? last.en : last.other) : "";
        const v = VOICE && r.finalAfterSpeechMs !== null ? await voiceTiming(voiceText, appVoice(listenerCode)) : { firstAudioMs: null, fullMs: null };
        const t = termsHeard(c.terms || [], heard);
        // Phase D: what the app would do (drug / dose check against the translation the listener gets, Hinglish counted as Hindi)
        const d = phaseDScore(c, r.finals.map((f) => ({ text: f.text, lang: f.lang, conf: f.conf, tr: listenerCode === "en" ? f.en : f.other })));
        rows.push({
          id: c.id, source, mode: arm.mode, english: arm.english, phrases: arm.phrases, phrasesApplied: r.phrasesApplied,
          arm: `${arm.english} | phrases ${arm.phrases}`, picked: c.picked, expect: c.expect,
          heardLangs: [...new Set(r.finals.map((f) => f.lang))].join("+"), text: heard, en: r.finals.map((f) => f.en).join(" "),
          conf: r.finals.length ? Math.round((100 * r.finals.reduce((s, f) => s + (f.conf ?? 0), 0)) / r.finals.length) / 100 : null, segments: r.finals.length,
          languageOk: languageOk(c.expect, r.finals.map((f) => f.lang)), wer: Math.round(1000 * wordErrorRate(c.text, heard)) / 1000,
          termsFound: t.found, termsTotal: t.total, termsMissed: t.missed.join(" ; "),
          firstWordMs: r.firstWordMs, finalAfterSpeechMs: r.finalAfterSpeechMs,
          ttsFirstAudioMs: v.firstAudioMs, ttsFullMs: v.fullMs,
          dose: d.dose, doseHeardOk: d.doseHeardOk, doseTrOk: d.doseTrOk, checkFired: d.checkFired, wrongSpoken: d.wrongSpoken, hinglishHindi: d.hinglishHindi,
          voiceStreamMs: v.firstAudioMs === null ? null : r.finalAfterSpeechMs + v.firstAudioMs,
          voiceFullMs: v.fullMs === null ? null : r.finalAfterSpeechMs + v.fullMs,
        });
        const row = rows.at(-1);
        process.stdout.write(`${label}: ${row.heardLangs || "(nothing)"} wer ${row.wer}${row.termsTotal ? ` terms ${row.termsFound}/${row.termsTotal}` : ""}${row.dose ? ` dose ${row.doseTrOk ? "ok" : "WRONG"}${row.checkFired ? " (check)" : ""}` : ""} subtitle ${row.finalAfterSpeechMs} ms voice ${row.voiceStreamMs} ms\n`);
      } catch (e) { console.error(`${label}: failed (${hideKey(e.message).slice(0, 160)})`); }
    }
  }
}

const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const cols = ["id", "source", "mode", "english", "phrases", "phrasesApplied", "picked", "expect", "heardLangs", "languageOk", "wer", "termsFound", "termsTotal", "termsMissed", "conf", "segments",
  "firstWordMs", "finalAfterSpeechMs", "ttsFirstAudioMs", "ttsFullMs", "voiceStreamMs", "voiceFullMs", "dose", "doseHeardOk", "doseTrOk", "checkFired", "wrongSpoken", "hinglishHindi", "text", "en"];
fs.writeFileSync(path.join(outDir, "results.csv"), [cols.join(","), ...rows.map((r) => cols.map((k) => cell(r[k])).join(","))].join("\n"), "utf8");

const mark = (ok) => (ok === null ? "n/a" : ok ? "pass" : "FAIL");
const marks = passMarks(rows);
const md = [
  `## Pass marks per arm (clean word error <= ${PASS.cleanWer * 100}%, language right >= ${PASS.languagePct}%, drug/dose terms >= ${PASS.termsPct}%, speech stop to subtitle <= ${PASS.subtitleMs} ms, to voice (streamed) <= ${PASS.voiceMs} ms; delays judged on the median)`,
  "",
  "| source | mode | English | phrase list | n | clean word error | language right % | terms heard % | subtitle ms median / p90 | voice ms median / p90 | result |",
  "|---|---|---|---|---|---|---|---|---|---|---|",
  ...marks.map((m) => {
    const [src, mode, english, phrases] = m.key.split(" | ");
    const p = m.pass;
    return `| ${src} | ${mode} | ${english} | ${String(phrases).replace("phrases ", "")} | ${m.n} | ${m.cleanWer ?? "n/a"} (${mark(p.cleanWer)}) | ${m.languagePct} (${mark(p.language)}) | ${m.termsPct ?? "n/a"} (${mark(p.terms)}) | ${m.subtitle.median ?? "n/a"} / ${m.subtitle.p90 ?? "n/a"} (${mark(p.subtitle)}) | ${m.voice.median ?? "n/a"} / ${m.voice.p90 ?? "n/a"} (${mark(p.voice)}) | ${Object.values(p).every((x) => x !== false) ? "pass" : "FAIL"} |`;
  }),
  "",
  `Phrase list applied: ${rows.filter((r) => r.phrases === "on").every((r) => r.phrasesApplied) ? "yes, in every run that asked for it" : "NOT in every run that asked for it (see phrasesApplied in results.csv)"}.`,
  "Transcript completeness is measured in the two-browser call test, not here.",
  "",
  `## Phase D per arm (drug/dose right >= ${DOSE_PASS_PCT}% of clips about medicine, heard AND translated; a wrong dose must never be spoken)`,
  "",
  "| source | mode | English | phrase list | clips about medicine | dose right % (heard / translated) | ⚠ fired % (medicine / all) | wrong dose spoken | Hinglish as Hindi % (n) | result |",
  "|---|---|---|---|---|---|---|---|---|---|",
  ...phaseDMarks(rows).map((m) => {
    const [src, mode, english, phrases] = m.key.split(" | ");
    return `| ${src} | ${mode} | ${english} | ${String(phrases).replace("phrases ", "")} | ${m.doseN} | ${m.doseHeardPct ?? "n/a"} / ${m.dosePct ?? "n/a"} (${mark(m.pass.dose)}) | ${m.checkFiredPct ?? "n/a"} / ${m.checkFiredAllPct ?? "n/a"} | ${m.wrongSpoken} (${mark(m.pass.wrongSpoken)}) | ${m.hinglishHindiPct ?? "n/a"} (${m.hinglishN}) | ${Object.values(m.pass).every((x) => x !== false) ? "pass" : "FAIL"} |`;
  }),
  "",
  "A sentence counts as wrong when what was heard, or the translation the listener gets, differs from what was said in a drug, a number (other than 1), a unit or how often. The check can only catch a translation that differs from what was HEARD, or a low confidence; a number misheard with high confidence is not caught (shown here as a wrong dose spoken).",
  "",
  "## Per group (H/E/F/D clean, M Hinglish, N numbers and doses)",
  "",
  "| source | mode | English | phrase list | group | n | language right % | mean word error | terms heard % | median first word ms | median subtitle ms | median voice ms streamed / full |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|",
  ...summarise(rows).map((s) => {
    const [src, mode, english, phrases, g] = s.key.split(" | ");
    return `| ${src} | ${mode} | ${english} | ${String(phrases).replace("phrases ", "")} | ${g} | ${s.n} | ${s.languageOkPct} | ${s.meanWer} | ${s.termsHeardPct ?? "n/a"} | ${s.medianFirstWordMs} | ${s.medianFinalAfterSpeechMs} | ${s.medianVoiceStreamMs} / ${s.medianVoiceFullMs} |`;
  }),
].join("\n");
fs.writeFileSync(path.join(outDir, "summary.md"), md + "\n", "utf8");
console.log("\n" + md + `\n\nWritten to ${outDir} (results.csv, summary.md)`);
