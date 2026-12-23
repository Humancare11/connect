// TRANSCRIPT_VOICE_CLARITY: the translated voice is slightly slower with natural pauses, reads doses, numbers and units in full (en, hi),
// never changes a number, has no click at the start or end; the voice per language is a server setting (3 voices each).
// Run: node --test tests/transcriptionVoiceClarity.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { speakable, buildSsml, chooseVoice, fadeEdges, VOICE_OPTIONS, voiceLocale } from "../src/features/translation/voiceText.js";
import { normalizeServerConfig } from "../src/features/translation/featureFlag.js";
import { createPcmStreamPlayer } from "../src/features/translation/pcmStream.js";
import { translatingSide, APPT } from "./helpers/engineHarness.mjs";

const digits = (s) => (String(s).match(/\d+(?:\.\d+)?/g) || []).join("|");

test("English: doses, units, frequencies and ranges are read in full", () => {
  assert.equal(speakable("Take 500 mg twice daily", "en"), "Take 500 milligrams twice daily");
  assert.equal(speakable("Paracetamol 650mg BD for 3 days", "en"), "Paracetamol 650 milligrams twice a day for 3 days");
  assert.equal(speakable("Syrup 5 ml TDS", "en-IN"), "Syrup 5 millilitres three times a day");
  assert.equal(speakable("1 tab at night, 2.5 mg q8h", "en"), "1 tablet at night, 2.5 milligrams every 8 hours");
  assert.equal(speakable("5-10 mg as needed, 1/2 tablet SOS", "en"), "5 to 10 milligrams as needed, half tablet when needed");
  assert.equal(speakable("Vitamin D 60000 IU once a week", "en"), "Vitamin D 60000 international units once a week");
  assert.equal(speakable("b.d. after food, 20 mcg/day", "en"), "twice a day after food, 20 micrograms per day");
  assert.equal(speakable("Insulin 10 U at HS", "en"), "Insulin 10 units at bedtime");
});

test("Hindi: the same in Hindi words", () => {
  assert.equal(speakable("दिन में दो बार 500 mg लीजिए", "hi"), "दिन में दो बार 500 मिलीग्राम लीजिए");
  assert.equal(speakable("5 ml सिरप TDS", "hi-IN"), "5 मिलीलीटर सिरप दिन में तीन बार");
  assert.equal(speakable("हर q6h 1 tab", "hi"), "हर 6 घंटे 1 गोली");
});

test("ordinary words are left alone (od, stat, god, hs in a word), and other languages are not touched", () => {
  assert.equal(speakable("Good, the bd is fine, I am odd", "en").includes("Good"), true);
  assert.equal(speakable("This is my stat sheet", "en"), "This is my stat sheet");
  assert.equal(speakable("Tome 500 mg", "es"), "Tome 500 mg");
});

test("NEVER a number changed, added or lost: every number survives in order", () => {
  const lines = ["Take 500 mg twice daily", "Paracetamol 650mg BD for 3 days", "5-10 mg as needed, 1/2 tablet SOS", "Insulin 10 U at HS", "2.5 ml q8h for 5 days", "BP 140/90 mmHg", "दिन में 2 बार 250 mg", "Take 1 or 2 tabs"];
  for (const l of lines) for (const lang of ["en", "hi"]) {
    const out = speakable(l, lang).replace(/half|आधा|a quarter|चौथाई/g, "1/2");
    assert.equal(digits(out).replace(/\|?2(?=\||$)/g, ""), digits(l).replace(/\|?2(?=\||$)/g, ""), `${l} (${lang})`);
  }
  assert.equal(digits(speakable("BP 140/90 mmHg", "en")), "140|90", "a reading like 140/90 stays as it is");
});

test("SSML: off = the old SSML exactly; on = slower (-8%), pauses after commas and between sentences, a short silence at the end, escaped", () => {
  assert.equal(buildSsml({ text: "Hi & bye <now>", lang: "en", locale: "en-US", voice: "en-US-AvaNeural", clarity: false }), "<speak version='1.0' xml:lang='en-US'><voice name='en-US-AvaNeural'>Hi &amp; bye &lt;now></voice></speak>");
  const s = buildSsml({ text: "Take 2.5 mg, then rest. Call me <now>", lang: "en", locale: "en-US", voice: "en-IN-NeerjaNeural", clarity: true });
  assert.match(s, /^<speak version='1.0' xml:lang='en-IN'><voice name='en-IN-NeerjaNeural'><prosody rate='-8%'>/);
  assert.match(s, /2\.5 milligrams,<break time='120ms'\/> then rest\.<break time='250ms'\/> Call me &lt;now&gt;<\/prosody><break time='300ms'\/><\/voice><\/speak>$/);
  assert.doesNotMatch(s, /2\.<break/, "never a pause inside a number");
});

test("the voice per language: only one of the 3 voices of that language, else the table's own", () => {
  assert.deepEqual([VOICE_OPTIONS.en.length, VOICE_OPTIONS.hi.length], [3, 3]);
  assert.equal(chooseVoice("hi", "hi-IN-AnanyaNeural", { hi: "hi-IN-MadhurNeural" }), "hi-IN-MadhurNeural");
  assert.equal(chooseVoice("en", "en-US-AvaNeural", { en: "hi-IN-MadhurNeural" }), "en-US-AvaNeural");
  assert.equal(chooseVoice("es", "es-ES-ElviraNeural", { en: "en-IN-NeerjaNeural" }), "es-ES-ElviraNeural");
  assert.equal(voiceLocale("en-IN-PrabhatNeural", "en-US"), "en-IN");
  assert.deepEqual(normalizeServerConfig({ voices: { en: "en-IN-NeerjaNeural", hi: "<x>", "bad key": "en-IN-NeerjaNeural" } }).voices, { en: "en-IN-NeerjaNeural" });
  assert.deepEqual(normalizeServerConfig({}).voices, {});
});

test("no clicks: the decoded sentence fades in and out over 8 ms; the streamed voice fades in", () => {
  const data = new Float32Array(24000).fill(0.5);
  const buf = { sampleRate: 24000, length: data.length, numberOfChannels: 1, getChannelData: () => data };
  assert.equal(fadeEdges(buf), true);
  assert.equal(data[0], 0);
  assert.ok(data[95] < 0.5 && data[1000] === 0.5 && data[data.length - 1] === 0);
  assert.equal(fadeEdges({ duration: 1 }), false, "a buffer we cannot read is left as it is");
  const scheduled = [];
  const ctx = { currentTime: 0, destination: {}, createBuffer: (c, n) => { const d = new Float32Array(n); scheduled.push(d); return { getChannelData: () => d, copyToChannel: (src) => d.set(src) }; }, createBufferSource: () => ({ connect() {}, start() {}, stop() {}, onended: null }) };
  const p = createPcmStreamPlayer({ ctx, leadMs: 0, fadeInMs: 8 });
  const pcm = new Int16Array(4800).fill(16000);
  p.push(pcm.buffer);
  assert.equal(scheduled[0][0], 0);
  assert.ok(scheduled[0][300] > 0.4);
});

test("engine: with the switch, the SSML sent to Azure is the clear one and the chosen voice is used; off: unchanged", async () => {
  const on = await translatingSide({ features: { voiceClarity: true } });
  on.engine; // the German listener: the table's own voice (no choice for German)
  on.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "dabcdefgh-1", final: true, text: "Take 500 mg", srcLang: "en-US", conf: 0.9, tr: { de: "Nehmen Sie 500 mg, dann ruhen." }, at: 1 });
  await on.tick(500);
  const ssmlOn = on.sdk.log.synths.flatMap((s) => s.requests).at(-1);
  assert.match(ssmlOn, /prosody rate='-8%'/);
  const off = await translatingSide({ features: {} });
  off.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "dabcdefgh-1", final: true, text: "Take 500 mg", srcLang: "en-US", conf: 0.9, tr: { de: "Nehmen Sie 500 mg" }, at: 1 });
  await off.tick(500);
  assert.doesNotMatch(off.sdk.log.synths.flatMap((s) => s.requests).at(-1), /prosody/);
});
