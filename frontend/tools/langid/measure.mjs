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
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import { readWav16k, speechEndMs, wordErrorRate, languageOk, summarise, termsHeard, passMarks, PASS, phaseDScore, phaseDMarks, DOSE_PASS_PCT } from "./lib.mjs";
import { medicalPhraseList } from "../../src/features/translation/medicalPhrases.js";
import { LANGUAGES } from "../../src/features/translation/languages.data.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const has = (name) => process.argv.includes(name);
const list = (name, fallback) => (arg(name) || fallback).split(",").map((x) => x.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clips = JSON.parse(fs.readFileSync(path.join(here, "clips.json"), "utf8")).clips;
const only = (arg("--only") || "").split(",").filter(Boolean);
const wanted = clips.filter((c) => only.length === 0 || only.includes(c.id));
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

if (has("--plan") || !process.env.AZURE_SPEECH_KEY) {
  console.log(`${wanted.length} clips, ${plannedRuns} runs (modes ${MODES.join("+")}, English ${ENGLISH.join("+")}, phrase list ${PHRASES.join("+")}, voice ${VOICE ? "on" : "off"}), about ${Math.ceil((plannedRuns * 9) / 60)} min.`);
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
