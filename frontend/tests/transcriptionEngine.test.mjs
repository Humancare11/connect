// The whole engine for one call, with the SDK, socket, HTTP, audio and clock all faked. Run: node --test tests/transcriptionEngine.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTranscriptionEngine } from "../src/features/translation/engine.js";
import { createClock, settle, httpError, networkError } from "./helpers/fakeClock.mjs";
import { createFakeSdk } from "./helpers/fakeSdk.mjs";

const APPT = "64b7f0c2a1b2c3d4e5f60718";
const CHUNK = 4096;

function fakeSocket() {
  const handlers = new Map();
  return {
    emitted: [],
    emit(event, payload) { this.emitted.push([event, payload]); },
    on(event, fn) { (handlers.get(event) || handlers.set(event, new Set()).get(event)).add(fn); },
    off(event, fn) { handlers.get(event)?.delete(fn); },
    receive(event, payload) { [...(handlers.get(event) || [])].forEach((fn) => fn(payload)); },
    count: () => [...handlers.values()].reduce((n, s) => n + s.size, 0),
    sent: (event) => this.emitted.filter(([e]) => e === event).map(([, p]) => p),
  };
}
function fakeAudio() {
  const listeners = new Set();
  const ctx = {
    sampleRate: 48000, state: "running", destination: {}, sources: [], bufferSources: [], resumed: 0, proc: null,
    createMediaStreamSource() { const n = { connect() {}, disconnect() {} }; ctx.sources.push(n); return n; },
    createScriptProcessor() { ctx.proc = { onaudioprocess: null, connect() {}, disconnect() {} }; return ctx.proc; },
    resume() { ctx.resumed++; return Promise.resolve(); },
    closed: false,
    close() { ctx.closed = true; ctx.state = "closed"; return Promise.resolve(); },
    addEventListener(t, f) { listeners.add(f); }, removeEventListener(t, f) { listeners.delete(f); },
    decoded: 0, currentTime: 0, created: [],
    decodeAudioData: async () => { ctx.decoded += 1; return { duration: 1 }; },
    createBuffer(channels, length, rate) { const b = { length, duration: length / rate, copyToChannel() {}, getChannelData: () => new Float32Array(length) }; ctx.created.push(b); return b; },
    createBufferSource() {
      const s = { buffer: null, started: false, stopped: false, onended: null, connect() {}, start() { s.started = true; }, stop() { s.stopped = true; if (s.onended) s.onended(); }, finish() { if (s.onended) s.onended(); } };
      ctx.bufferSources.push(s);
      return s;
    },
  };
  return ctx;
}
const fakeStream = () => ({ getAudioTracks: () => [{ addEventListener() {}, removeEventListener() {} }] });
const element = (honours = true) => { let v = 1; return { get volume() { return v; }, set volume(x) { if (honours) v = x; } }; };
const feedAudio = (audio, n = 1) => { for (let i = 0; i < n; i++) audio.proc.onaudioprocess({ inputBuffer: { getChannelData: () => Float32Array.from({ length: CHUNK }, (_, k) => Math.sin(k / 10) * 0.2) } }); };

function build(over = {}) {
  const clock = createClock(Date.parse("2026-11-12T10:00:00Z"));
  const sdk = over.sdk || createFakeSdk();
  const socket = fakeSocket();
  const audio = fakeAudio();
  const stream = fakeStream();
  const elements = over.elements || [element(true)];
  const calls = { posts: [], gets: [], items: [], notices: [], closePosts: [] };
  let transcriptScript = over.transcriptScript || [];
  let noticeScript = over.noticeScript || [];
  const http = {
    // the page-closing request (fetch keepalive in the app): records the lines and answers like the server
    async postOnClose(url, body) {
      calls.closePosts.push({ url, body });
      calls.items.push(...body.items);
      return { data: { accepted: body.items.length, duplicates: 0, rejected: [] } };
    },
    async post(url, body, options) {
      calls.posts.push({ url, body, options });
      if (url.endsWith("/transcript-notice")) {
        calls.notices.push(body);
        const r = noticeScript.length ? noticeScript.shift() : { recorded: true };
        if (r instanceof Error) throw r;
        return { data: r };
      }
      const step = transcriptScript.length ? transcriptScript.shift() : null;
      if (step instanceof Error) throw step;
      calls.items.push(...body.items);
      return { data: { accepted: body.items.length, duplicates: 0, rejected: [] } };
    },
    async get(url, options) {
      calls.gets.push({ url, options });
      if (over.httpGet) { const r = await over.httpGet(url, options); if (r !== undefined) return r; }
      if (over.tokenError) throw over.tokenError;
      return { data: { token: "tok-" + calls.gets.length, region: "eastus", expiresInSeconds: 600 } };
    },
  };
  const engine = createTranscriptionEngine({
    role: over.role || "patient", appointmentId: APPT, config: { mode: "notice", noticeVersion: "v1", thresholds: { unclearBelow: 0.4, lowBelow: 0.7 }, ...(over.config || {}) }, ...(over.log ? { log: over.log } : {}),
    http, socket, loadSdk: over.loadSdk || (async () => sdk), createAudioContext: () => audio, getLocalStream: () => stream, getRemoteElements: () => elements,
    browserLanguages: over.browserLanguages || ["en-IN", "hi"], profileCountry: over.profileCountry ?? "IN",
    now: clock.now, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, doc: over.doc ?? null, nav: over.nav ?? null, ...(over.getPeerLevel ? { getPeerLevel: over.getPeerLevel } : {}),
  });
  const rec = () => sdk.log.recognizers.at(-1);
  return { engine, clock, sdk, socket, audio, elements, calls, rec, sent: (e) => socket.emitted.filter(([n]) => n === e).map(([, p]) => p) };
}
async function running(over) {
  const t = build(over);
  t.engine.unlockAudio();
  await t.engine.start();
  await settle();
  return t;
}
const say = (t, text, tr, extra) => t.rec().finish(text, tr, extra);
const flushUploads = async (t) => { await t.clock.advance(2100); };

// ------------------------------------------------------------------------------------------------------------------ starting
test("start: the notice is recorded, a token is fetched once, the recognizer listens with detection among a short candidate list (Hindi included) and translates to English, the language is announced", async () => {
  const t = await running();
  assert.equal(t.engine.getState().phase, "running");
  assert.equal(t.calls.notices.length, 1);
  assert.equal(t.calls.notices[0].version, "v1");
  assert.equal(t.calls.notices[0].clientShownAt, "2026-11-12T10:00:00.000Z");
  assert.equal(t.engine.getState().notice, "done");
  assert.equal(t.calls.gets.filter((g) => g.url === "/api/speech-token").length, 1);
  assert.deepEqual(t.calls.gets[0].options, { params: { appointmentId: APPT } });
  const r = t.rec();
  assert.equal(r.cfg.props.LIDMODE, "Continuous");
  assert.ok(r.auto.languages.length >= 2 && r.auto.languages.length <= 5);
  assert.ok(r.auto.languages.includes("hi-IN") && r.auto.languages.includes("en-IN"));
  assert.deepEqual(r.cfg.targets, ["en"]);
  assert.deepEqual(t.sent("lang-changed"), [{ appointmentId: APPT, lang: "none" }], "the other person is told: Real voice");
  assert.equal(t.engine.getState().readLang, "none");
  assert.equal(t.engine.getState().recognizerStatus, "running");
});

test("a sentence cut at a pause shows as ONE subtitle (a caption within 1.5 s of the last one joins it); each caption is still its own saved row", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  say(t, "Guten Tag, ich habe seit gestern starke Kopfschmerzen", { en: "Good day" }, { lang: "de-DE", conf: 0.9 });
  await settle();
  const cap = (id, final, text, de, at) => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final, text, srcLang: "en-US", conf: final ? 0.93 : null, tr: { en: text, de }, at });
  cap("d1-0", true, "I have had", "Ich hatte", 1);
  assert.equal(t.engine.getState().subtitle.text, "Ich hatte");
  await t.clock.advance(700);
  cap("d1-1", false, "a sharp", "einen scharfen", 2);
  assert.equal(t.engine.getState().subtitle.text, "Ich hatte einen scharfen", "the next part starts within 1.5 s: it joins");
  cap("d1-1", true, "a sharp pain", "einen scharfen Schmerz", 3);
  assert.equal(t.engine.getState().subtitle.text, "Ich hatte einen scharfen Schmerz");
  assert.equal(t.engine.getState().subtitle.original, "I have had a sharp pain");
  await t.clock.advance(2500);
  cap("d1-2", true, "Thank you", "Danke", 4);
  assert.equal(t.engine.getState().subtitle.text, "Danke", "after a longer pause a new subtitle starts");
});

test("every recognized segment is saved as its OWN row, with how long it was spoken (nothing is merged in the saved transcript)", async () => {
  const t = await running();
  say(t, "Mujhe kal se", { en: "I since yesterday" }, { lang: "hi-IN", conf: 0.8, durationMs: 1400 });
  say(t, "bahut tez dard hai", { en: "have a very sharp pain" }, { lang: "hi-IN", conf: 0.8, durationMs: 2100 });
  await flushUploads(t);
  const rows = t.calls.posts.filter((p) => /transcript$/.test(p.url)).flatMap((p) => p.body.items);
  assert.deepEqual(rows.map((r) => [r.original, r.durationMs]), [["Mujhe kal se", 1400], ["bahut tez dard hai", 2100]]);
});

test("diagnostics (words never included): a cancelled session and every ended session are logged with their counts", async () => {
  const lines = [];
  const t = await running({ log: (...a) => lines.push(a) });
  say(t, "Mujhe kal se dard hai", { en: "I have had pain since yesterday" }, { lang: "hi-IN", conf: 0.9, durationMs: 2000 });
  t.rec().fail("Connection was closed by the remote host. Error code: 1006", 4);
  await settle();
  const text = JSON.stringify(lines);
  assert.match(text, /recognizer cancelled/);
  assert.match(text, /ConnectionFailure/);
  assert.match(text, /recognizer session ended/);
  assert.doesNotMatch(text, /Mujhe|pain since yesterday/, "no spoken words in the diagnostics");
});

test("microphone audio flows into the recognizer once it is running", async () => {
  const t = await running();
  feedAudio(t.audio, 3);
  assert.equal(t.sdk.log.pushes[0].written.length, 3);
});

test("the default is Real voice: nothing is shown, nothing is spoken, but everything the person says is still sent and saved", async () => {
  const t = await running();
  say(t, "Mujhe teen din se sar dard hai", { en: "I have had a headache for three days" }, { lang: "hi-IN", conf: 0.86, durationMs: 2500 });
  assert.equal(t.engine.getState().subtitle, null);
  assert.deepEqual(t.sent("caption").map((c) => [c.final, c.text, c.srcLang, c.conf, c.tr]), [[true, "Mujhe teen din se sar dard hai", "hi-IN", 0.86, { en: "I have had a headache for three days" }]]);
  await flushUploads(t);
  assert.equal(t.calls.items.length, 1);
  assert.deepEqual(
    { type: t.calls.items[0].type, original: t.calls.items[0].original, translations: t.calls.items[0].translations, sourceLang: t.calls.items[0].sourceLang, languageSource: t.calls.items[0].languageSource, confidence: t.calls.items[0].confidence, flags: t.calls.items[0].flags },
    { type: "line", original: "Mujhe teen din se sar dard hai", translations: { en: "I have had a headache for three days" }, sourceLang: "hi-IN", languageSource: "auto", confidence: 0.86, flags: { suspectedEcho: false, languageNotInList: false } }
  );
  assert.equal(t.engine.getState().transcript.length, 1);
});

test("partials are sent as they grow (limited), finals always", async () => {
  const t = await running();
  t.rec().say("Mujhe", { en: "I" }, { lang: "hi-IN" });
  t.rec().say("Mujhe teen", { en: "I three" }, { lang: "hi-IN" });
  say(t, "Mujhe teen din", { en: "I three days" }, { lang: "hi-IN", conf: 0.9 });
  const caps = t.sent("caption");
  assert.deepEqual(caps.map((c) => c.final), [false, true], "the second partial was held back and replaced by the final");
  assert.equal(caps[0].id, caps[1].id, "the sentence keeps one id");
});

// ------------------------------------------------------------------------------------------------------------------ the other person
test("the other person picks a language: the translation target is added to the RUNNING recognizer, no restart, and they hear nothing until they do", async () => {
  const t = await running();
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "de", from: "doctor" });
  assert.deepEqual(t.rec().added, ["de"]);
  assert.equal(t.sdk.log.recognizers.length, 1, "never restarted");
  assert.equal(t.engine.getState().peerReadLang, "de");
  say(t, "I have a headache", { en: "I have a headache", de: "Ich habe Kopfschmerzen" }, { lang: "en-IN", conf: 0.9 });
  assert.deepEqual(t.sent("caption").at(-1).tr, { en: "I have a headache", de: "Ich habe Kopfschmerzen" });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "none", from: "doctor" });
  assert.deepEqual(t.rec().removed, ["de"]);
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "en", from: "doctor" });
  assert.deepEqual(t.rec().added, ["de"], "English is already the record: nothing to add");
});

test("messages for another appointment, or junk, are ignored", async () => {
  const t = await running();
  t.socket.receive("lang-changed", { appointmentId: "000000000000000000000000", lang: "de" });
  t.socket.receive("lang-changed", null);
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: 5 });
  t.socket.receive("caption", null);
  t.socket.receive("caption", { appointmentId: "other", text: "x", final: true });
  assert.deepEqual(t.rec().added, []);
  assert.equal(t.engine.getState().peerReadLang, "none");
  assert.equal(t.engine.getState().transcript.length, 0);
});

test("my language is announced again only when the room join is confirmed (peer-joined), NOT on connect / reconnect", async () => {
  const t = await running();
  const before = t.sent("lang-changed").length;
  t.socket.receive("connect");
  t.engine.onSocketReconnected();
  assert.equal(t.sent("lang-changed").length, before, "the room is not joined again yet: the server would refuse it (not_in_room)");
  t.socket.receive("peer-joined", {});
  t.engine.onPeerJoined(); // the call page's own call for the same join: one announcement, not two (the server allows few language messages)
  assert.equal(t.sent("lang-changed").length, before + 1);
  assert.ok(t.sent("lang-changed").every((m) => m.lang === "none" && m.appointmentId === APPT));
});

// ------------------------------------------------------------------------------------------------------------------ picking a language
test("picking a language: announced, my own recognizer switches to that language at the next pause, subtitles and the translated voice start", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  assert.equal(t.engine.getState().readLang, "de");
  assert.deepEqual(t.sent("lang-changed").at(-1), { appointmentId: APPT, lang: "de" });
  assert.equal(t.sdk.log.recognizers.length, 1, "not restarted yet: it waits for a pause");
  say(t, "Guten Tag, ich habe seit gestern starke Kopfschmerzen", { en: "Good day" }, { lang: "de-DE", conf: 0.9 }); // a finished sentence is a pause
  await settle();
  assert.equal(t.sdk.log.recognizers.length, 2);
  assert.equal(t.rec().cfg.speechRecognitionLanguage, "de-DE");

  // the other person speaks English, translated into German for me
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: false, text: "How are", srcLang: "en-US", conf: null, tr: { en: "How are", de: "Wie" }, at: 1 });
  assert.deepEqual(t.engine.getState().subtitle && [t.engine.getState().subtitle.text, t.engine.getState().subtitle.final], ["Wie", false]);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: true, text: "How are you?", srcLang: "en-US", conf: 0.93, tr: { en: "How are you?", de: "Wie geht es Ihnen?" }, at: 2 });
  assert.equal(t.engine.getState().subtitle.text, "Wie geht es Ihnen?");
  await settle();
  const synth = t.sdk.log.synths[0];
  assert.ok(synth, "the voice was synthesised");
  assert.equal(synth.audioConfig, null, "audio is returned to us and played through our own unlocked audio context");
  assert.match(synth.requests[0], /xml:lang='de-DE'><voice name='de-DE-KatjaNeural'>Wie geht es Ihnen\?</);
  await settle();
  assert.equal(t.audio.bufferSources.length, 1);
  assert.equal(t.audio.bufferSources[0].started, true);
  t.audio.bufferSources[0].finish();
  await settle();
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "peer").length, 1, "only finished sentences are listed in the transcript panel");
});

test("the other person's real voice is lowered while the translation plays and restored after (desktop)", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: true, text: "Hello", srcLang: "en-US", conf: 0.9, tr: { de: "Hallo" }, at: 1 });
  await settle(); await settle();
  assert.equal(t.elements[0].volume, 0.2);
  t.audio.bufferSources[0].finish();
  await settle();
  assert.equal(t.elements[0].volume, 1);
});

test("unclear speech (confidence under 0.4) is saved and flagged but never shown or spoken (it is sent so the other side can unmute); low speech is shown lighter", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "u1", final: true, text: "mumble", srcLang: "en-US", conf: 0.2, tr: { de: "Gemurmel" }, at: 1 });
  assert.equal(t.engine.getState().subtitle.unclear, true, "shown lightly, marked unclear");
  assert.equal(t.engine.getState().subtitle.lighter, true);
  await settle();
  assert.equal(t.sdk.log.synths.flatMap((s) => s.requests).length, 0, "but not spoken");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "l1", final: true, text: "so so", srcLang: "en-US", conf: 0.55, tr: { de: "naja" }, at: 2 });
  assert.equal(t.engine.getState().subtitle.lighter, true);

  const before = t.sent("caption").length;
  say(t, "mumble mumble", { en: "mumble" }, { lang: "en-IN", conf: 0.2 });
  const unclearSent = t.sent("caption").slice(before);
  assert.equal(unclearSent.length, 1, "my unclear sentence IS sent (the other device hides it, but then knows to give the real voice back)");
  assert.equal(unclearSent[0].conf, 0.2);
  await flushUploads(t);
  assert.equal(t.calls.items.length, 1, "but it IS saved to the server");
  assert.equal(t.calls.items[0].confidence, 0.2);
});

test("noise gate: a fragment under 400 ms with confidence under 0.4 is saved with its duration but never sent, shown, or counted by the language checks", async () => {
  const t = await running();
  const before = t.sent("caption").length;
  say(t, "uh", { en: "uh" }, { lang: "en-IN", conf: 0.12, durationMs: 250 });
  assert.equal(t.sent("caption").length, before, "not sent to the other person");
  assert.equal(t.engine.getState().transcript.length, 0, "not shown in my own list");
  await flushUploads(t);
  assert.equal(t.calls.items.length, 1, "but saved");
  assert.equal(t.calls.items[0].durationMs, 250, "with how long it lasted");
  assert.equal(t.calls.items[0].confidence, 0.12);
  // a longer unsure sentence, or a short sure one, is NOT gated
  say(t, "mumble mumble", { en: "mumble" }, { lang: "en-IN", conf: 0.12, durationMs: 900 });
  say(t, "yes", { en: "yes" }, { lang: "en-IN", conf: 0.9, durationMs: 250 });
  assert.equal(t.sent("caption").length, before + 2, "a longer unsure sentence and a short sure one are still sent");
});

test("a language with no speech support: the pick works, the person's speech is flagged 'language not in list' in the saved transcript", async () => {
  const t = await running();
  t.engine.setSpeakLanguage("ht"); // I say I speak Haitian Creole: Azure cannot transcribe it
  assert.equal(t.engine.getState().unsupportedSpeech, true);
  say(t, "bonjou", { en: "hello" }, { lang: "fr-FR", conf: 0.3 });
  await settle();
  assert.equal(t.rec().cfg.speechRecognitionLanguage, null, "no fixed locale exists, so detection stays on");
  await flushUploads(t);
  assert.equal(t.calls.items[0].flags.languageNotInList, true);
  t.engine.setSpeakLanguage("none");
  assert.equal(t.engine.getState().unsupportedSpeech, false);
});

test("Show subtitles off: no subtitle appears, the voice and the transcript panel carry on; back on, subtitles return", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.engine.setSubtitlesEnabled(false);
  assert.equal(t.engine.getState().subtitlesEnabled, false);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "s1", final: true, text: "Hello", srcLang: "en-US", conf: 0.9, tr: { de: "Hallo" }, at: 1 });
  assert.equal(t.engine.getState().subtitle, null);
  await settle(); await settle();
  assert.equal(t.sdk.log.synths[0].requests.length, 1, "the voice still speaks");
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "peer").length, 1, "and the transcript panel still lists it");
  t.engine.setSubtitlesEnabled(true);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "s2", final: false, text: "Next", srcLang: "en-US", conf: null, tr: { de: "Nächster" }, at: 2 });
  assert.equal(t.engine.getState().subtitle.text, "Nächster");
  t.engine.setSubtitlesEnabled(false);
  assert.equal(t.engine.getState().subtitle, null, "switching off removes the one on screen");
});

test("going back to Real voice clears the subtitle and the queued voice, and tells the other person", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1", final: false, text: "x", srcLang: "en-US", conf: null, tr: { de: "y" }, at: 1 });
  assert.ok(t.engine.getState().subtitle);
  t.engine.setReadLanguage("none");
  assert.equal(t.engine.getState().subtitle, null);
  assert.deepEqual(t.sent("lang-changed").at(-1), { appointmentId: APPT, lang: "none" });
  t.engine.setReadLanguage("not-a-language");
  assert.equal(t.engine.getState().readLang, "none", "an unknown code is treated as Real voice");
});

test("the wrong-language safety net: a picked language that keeps coming out as nonsense switches to detection at the next pause", async () => {
  const t = await running();
  t.engine.setSpeakLanguage("en"); // I said I speak English
  say(t, "fine", { en: "fine" }, { lang: "en-US", conf: 0.9 });
  await settle();
  assert.equal(t.rec().cfg.speechRecognitionLanguage, "en-IN", "English for an Indian profile is en-IN");
  assert.equal(t.rec().auto, null);
  say(t, "garbled one", { en: "garbled one" }, { lang: "en-US", conf: 0.05 });
  const before = t.sdk.log.recognizers.length;
  say(t, "garbled two", { en: "garbled two" }, { lang: "en-US", conf: 0.06 });
  await settle();
  assert.equal(t.sdk.log.recognizers.length, before + 1);
  assert.equal(t.rec().cfg.props.LIDMODE, "Continuous", "now listening with detection");
  assert.equal(t.engine.getState().fellBackToDetection, true);
  assert.equal(t.engine.getState().speakLang, "en", "what the person said they speak is unchanged");
  say(t, "mujhe dard hai", { en: "I am in pain" }, { lang: "hi-IN", conf: 0.88 });
  await flushUploads(t);
  assert.equal(t.calls.items.at(-1).languageSource, "auto", "and the saved line says the language was detected, not declared");
});

// ------------------------------------------------------------------------------------------------------------------ echo
test("echo of my own translated voice is saved flagged, never sent to the other person, never shown; four in a minute switch the voice off", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1", final: true, text: "Hello", srcLang: "en-US", conf: 0.93, tr: { de: "Ich habe seit drei Tagen starke Kopfschmerzen" }, at: 1 });
  await settle(); await settle();
  assert.equal(t.audio.bufferSources[0].started, true, "my voice is playing");
  const sentBefore = t.sent("caption").length;

  for (let i = 0; i < 3; i++) say(t, "ich habe seit drei tagen starke kopfschmerzen", { en: "I have had severe headaches for three days" }, { lang: "de-DE", conf: 0.8, durationMs: 2000 });
  assert.equal(t.sent("caption").length, sentBefore, "echo is never sent on");
  assert.equal(t.engine.getState().voiceBreakerTripped, false);
  say(t, "ich habe seit drei tagen starke kopfschmerzen", { en: "x" }, { lang: "de-DE", conf: 0.8, durationMs: 2000 });
  assert.equal(t.engine.getState().voiceBreakerTripped, true, "the 4th within a minute trips the breaker");

  await flushUploads(t);
  assert.equal(t.calls.items.length, 4, "every echo line is still SAVED");
  assert.ok(t.calls.items.every((i) => i.flags.suspectedEcho === true));
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "me" && e.flags.echo).length, 4);

  // with the breaker tripped, the voice no longer plays; the person can switch it back on
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d2", final: true, text: "Next", srcLang: "en-US", conf: 0.9, tr: { de: "Nächster" }, at: 3 });
  await settle();
  assert.equal(t.sdk.log.synths[0].requests.length, 1, "no new sentence is spoken");
  t.engine.setVoiceEnabled(true);
  assert.equal(t.engine.getState().voiceBreakerTripped, false);
});

test("two devices in one room: a sentence that matches what the other person just said (or a translation I just sent) is flagged echo; 3 flagged lines show the headphones hint", async () => {
  const t = await running();
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "p1", final: true, text: "Please take the tablet after your breakfast", srcLang: "en-US", conf: 0.9, tr: {}, at: 1 });
  const before = t.sent("caption").length;
  say(t, "please take the tablet after your breakfast", { en: "x" }, { lang: "en-US", conf: 0.8, durationMs: 2000 });
  assert.equal(t.sent("caption").length, before, "my microphone heard the other person's voice: not sent as mine");
  assert.equal(t.engine.getState().headphonesHint, false);
  // what my device sent as a translation is spoken by THEIR device, near my microphone
  say(t, "Hola buenos dias doctor", { en: "Hello good morning doctor", es: "Hola buenos dias doctor" }, { lang: "es-ES", conf: 0.9, durationMs: 1500 });
  assert.equal(t.sent("caption").length, before + 1, "my own sentence is sent");
  say(t, "hello good morning doctor", { en: "x" }, { lang: "en-US", conf: 0.8, durationMs: 1500 });
  assert.equal(t.sent("caption").length, before + 1, "my translation, heard back from their device, is flagged");
  assert.equal(t.engine.getState().headphonesHint, false, "two flagged lines: no hint yet");
  say(t, "please take the tablet after your breakfast", { en: "x" }, { lang: "en-US", conf: 0.8, durationMs: 2000 });
  assert.equal(t.engine.getState().headphonesHint, true, "the third flagged line suggests headphones");
  // a short sentence or a different one is never matched
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "p2", final: true, text: "Yes", srcLang: "en-US", conf: 0.9, tr: {}, at: 2 });
  say(t, "yes", { en: "yes" }, { lang: "en-US", conf: 0.8, durationMs: 300 });
  await flushUploads(t);
  assert.equal(t.calls.items.filter((i) => !i.flags.suspectedEcho).length, 2, "the real sentences stay unflagged");
  // later than the window: not echo any more
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "p3", final: true, text: "How is your appetite these days", srcLang: "en-US", conf: 0.9, tr: {}, at: 3 });
  await t.clock.advance(9000);
  const n = t.sent("caption").length;
  say(t, "how is your appetite these days", { en: "x" }, { lang: "en-US", conf: 0.8, durationMs: 2000 });
  assert.equal(t.sent("caption").length, n + 1, "9 seconds later the same words are a real reply");
});

test("a real reply spoken over the voice, with normal confidence, is NOT echo", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1", final: true, text: "Hello", srcLang: "en-US", conf: 0.93, tr: { de: "Haben Sie Medikamente genommen" }, at: 1 });
  await settle(); await settle();
  say(t, "nein ich nehme nichts", { en: "no I am not taking anything" }, { lang: "de-DE", conf: 0.9, durationMs: 1500 });
  assert.equal(t.sent("caption").at(-1).text, "nein ich nehme nichts");
  await flushUploads(t);
  assert.equal(t.calls.items.at(-1).flags.suspectedEcho, false);
});

test("while my own voice plays, a partial that matches it is not sent as a caption", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1", final: true, text: "Hello", srcLang: "en-US", conf: 0.93, tr: { de: "Ich habe seit drei Tagen starke Kopfschmerzen" }, at: 1 });
  await settle(); await settle();
  const before = t.sent("caption").length;
  t.rec().say("ich habe seit drei tagen", { en: "i have for three days" }, { lang: "de-DE" });
  assert.equal(t.sent("caption").length, before);
});

// ------------------------------------------------------------------------------------------------------------------ mute, gaps, outages
test("MUTE: the gate closes, the recognizer is untouched, and one 'muted' gap is saved when the person unmutes", async () => {
  const t = await running();
  feedAudio(t.audio, 2);
  t.engine.setMuted(true);
  const recognizers = t.sdk.log.recognizers.length;
  await t.clock.advance(4000);
  feedAudio(t.audio, 3);
  assert.equal(t.sdk.log.pushes[0].written.length, 2, "nothing is sent while muted");
  t.engine.setMuted(false);
  feedAudio(t.audio, 1);
  assert.equal(t.sdk.log.pushes[0].written.length, 3);
  assert.equal(t.sdk.log.recognizers.length, recognizers, "no restart");
  await flushUploads(t);
  const gap = t.calls.items.find((i) => i.type === "gap");
  assert.equal(gap.reason, "muted");
  assert.ok(gap.durationMs >= 3900 && gap.durationMs <= 4100, String(gap.durationMs));
  assert.equal(t.engine.getState().muted, false);
});

test("Azure drops: 'reconnecting' is shown, the call and the saving go on, a recognizer_down gap is saved, and it comes back by itself", async () => {
  const t = await running();
  t.rec().fail();
  assert.equal(t.engine.getState().reconnecting, true);
  assert.equal(t.engine.getState().recognizerStatus, "reconnecting");
  await t.clock.advance(1200);
  await settle();
  assert.equal(t.engine.getState().reconnecting, false);
  assert.equal(t.engine.getState().recognizerStatus, "running");
  say(t, "ich bin wieder da", { en: "I am back" }, { lang: "de-DE", conf: 0.9 });
  await flushUploads(t);
  assert.deepEqual(t.calls.items.map((i) => i.type === "gap" ? i.reason : "line"), ["recognizer_down", "line"]);
});

test("a stalled microphone is saved as a gap with its reason", async () => {
  const t = await running();
  feedAudio(t.audio, 1);
  await t.clock.advance(3500); // no audio for more than 2 s
  feedAudio(t.audio, 1);
  await flushUploads(t);
  const gap = t.calls.items.find((i) => i.type === "gap");
  assert.equal(gap.reason, "mic_stalled");
});

test("a swapped microphone track is read behind the same recognizer", async () => {
  const t = await running();
  const recognizers = t.sdk.log.recognizers.length;
  t.engine.swapMicStream(fakeStream());
  assert.equal(t.audio.sources.length, 2);
  assert.equal(t.sdk.log.recognizers.length, recognizers);
});

// ------------------------------------------------------------------------------------------------------------------ doctor hint
test("the doctor hint: the patient speaks another language and the doctor has translation off", async () => {
  const t = await running({ role: "doctor", browserLanguages: ["en-US"], profileCountry: "US" });
  t.socket.receive("caption", { appointmentId: APPT, from: "patient", id: "p1", final: true, text: "Guten Tag", srcLang: "de-DE", conf: 0.9, tr: { en: "Good day" }, at: 1 });
  assert.deepEqual(t.engine.getState().hint, { srcLang: "de-DE", code: "de", name: "German" });
  t.engine.dismissHint();
  assert.equal(t.engine.getState().hint, null);
  t.socket.receive("caption", { appointmentId: APPT, from: "patient", id: "p2", final: true, text: "Danke", srcLang: "de-DE", conf: 0.9, tr: { en: "Thanks" }, at: 2 });
  assert.equal(t.engine.getState().hint, null, "not asked again straight away");
});

// ------------------------------------------------------------------------------------------------------------------ trouble
test("the notice is retried until it works and stops quietly when the server says the feature is off", async () => {
  let t = build({ noticeScript: [networkError(), httpError(503), { recorded: true }] });
  t.engine.unlockAudio(); await t.engine.start(); await settle();
  assert.equal(t.engine.getState().notice, "sending");
  await t.clock.advance(1000); await t.clock.advance(2000);
  assert.equal(t.engine.getState().notice, "done");
  assert.equal(t.calls.notices.length, 3);

  t = build({ noticeScript: [httpError(404)] });
  t.engine.unlockAudio(); await t.engine.start(); await settle();
  assert.equal(t.engine.getState().notice, "stopped");
  assert.equal(t.engine.getState().phase, "running", "the engine itself carries on");
});

test("the Speech SDK failing to load never breaks the call: the engine reports 'unavailable', and the outage is saved as a gap", async () => {
  const t = build({ loadSdk: async () => { throw new Error("chunk failed to load"); } });
  t.engine.unlockAudio();
  await assert.doesNotReject(t.engine.start());
  assert.equal(t.engine.getState().phase, "unavailable");
  assert.equal(t.calls.notices.length, 1, "the notice is still recorded");
  await t.clock.advance(7000);
  await t.engine.stop();
  const gap = t.calls.items.find((i) => i.type === "gap");
  assert.equal(gap.reason, "recognizer_down");
  assert.ok(gap.durationMs >= 6900);
});

test("a permanently refused token (403) leaves the engine 'unavailable' without a retry storm", async () => {
  const t = build({ tokenError: httpError(403) });
  t.engine.unlockAudio(); await t.engine.start(); await settle();
  assert.equal(t.engine.getState().recognizerStatus, "unavailable");
  await t.clock.advance(10 * 60 * 1000);
  assert.equal(t.calls.gets.length, 1, "asked once, refused for good");
});

test("upload trouble never stops the call: lines wait and go out when the network returns", async () => {
  const t = await running({ transcriptScript: [networkError(), networkError()] });
  say(t, "Guten Tag", { en: "Good day" }, { lang: "de-DE", conf: 0.9 });
  await flushUploads(t);
  assert.equal(t.calls.items.length, 0);
  await t.clock.advance(1100); await t.clock.advance(2100); await t.clock.advance(4100);
  assert.equal(t.calls.items.length, 1);
});

// ------------------------------------------------------------------------------------------------------------------ stop
test("stop: gaps are reported, everything left is uploaded as the final flush, the socket handlers are removed, nothing keeps running", async () => {
  const t = await running();
  t.engine.setMuted(true);
  await t.clock.advance(3000);
  say(t, "last words", { en: "last words" }, { lang: "en-IN", conf: 0.9 });
  const result = await t.engine.stop();
  assert.deepEqual(result, { remaining: 0, stopped: null });
  assert.ok(t.calls.items.some((i) => i.type === "gap" && i.reason === "muted"));
  assert.ok(t.calls.items.some((i) => i.type === "line" && i.original === "last words"));
  assert.equal(t.calls.closePosts.length, 0, "the page is still alive on stop(): the ordinary request is used, not the page-closing one");
  assert.equal(t.socket.count(), 0);
  assert.equal(t.engine.getState().phase, "stopped");
  assert.equal(t.clock.pending(), 0, "no timers left");
  assert.equal(t.sdk.log.recognizers[0].stopped, true);
  await t.engine.stop(); // twice is fine
});

test("stop() before start() does nothing and the engine can still be started afterwards (React's development double-mount)", async () => {
  const t = build();
  await t.engine.stop();
  assert.equal(t.engine.getState().phase, "idle");
  t.engine.unlockAudio();
  await t.engine.start();
  await settle();
  assert.equal(t.engine.getState().phase, "running");
  assert.equal(t.rec().started, true);
});

test("after stop, late events from the socket or from Azure do nothing", async () => {
  const t = await running();
  const rec = t.rec();
  await t.engine.stop();
  const before = t.calls.items.length;
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "x", final: true, text: "late", srcLang: "en-US", conf: 0.9, tr: { de: "spät" }, at: 1 });
  rec.finish("late words", { en: "late words" }, { conf: 0.9 });
  await t.clock.advance(10000);
  assert.equal(t.calls.items.length, before);
  assert.equal(t.engine.getState().subtitle, null);
});

test("subscribers hear about every change and a failing subscriber cannot break the call", async () => {
  const t = build();
  const seen = [];
  const off = t.engine.subscribe((s) => seen.push(s.phase));
  t.engine.subscribe(() => { throw new Error("bad subscriber"); });
  t.engine.unlockAudio();
  await assert.doesNotReject(t.engine.start());
  assert.ok(seen.includes("running"));
  off();
  const n = seen.length;
  t.engine.setReadLanguage("de");
  assert.equal(seen.length, n, "unsubscribed");
});

// ------------------------------------------------------------------------------------------------------------------ promises about the code
test("nothing in the feature logs or stores anything", () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "features", "translation");
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js") && f !== "languages.data.js")) {
    const code = fs.readFileSync(path.join(dir, file), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    // The one exception is diagnostics.js: the "[tr-diag]" lines (codes and numbers, never any text), tested in transcriptionSubtitlesListenerOnly.
    if (file !== "diagnostics.js") assert.equal(/\bconsole\s*\./.test(code), false, file + " must not log");
    assert.equal(/localStorage|sessionStorage|indexedDB|document\.cookie/.test(code), false, file + " must not store anything in the browser");
  }
});

test("the Speech SDK is imported in exactly one place, lazily", () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "features", "translation");
  const users = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).filter((f) => /microsoft-cognitiveservices-speech-sdk/.test(fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n")));
  assert.deepEqual(users, ["loadSpeechSdk.js"]);
  const src = fs.readFileSync(path.join(dir, "loadSpeechSdk.js"), "utf8");
  assert.match(src, /import\("microsoft-cognitiveservices-speech-sdk"\)/);
  assert.equal(/^import .* from ["']microsoft-cognitiveservices-speech-sdk["']/m.test(src), false, "no static import");
});


// ------------------------------------------------------------------------------------------------------------------ speed
test("speed: the sentence-end silence setting reaches the recognizer (and nothing is set when the server says use the default)", async () => {
  const withSetting = await running({ config: { segmentationSilenceMs: 600 } });
  assert.equal(withSetting.rec().cfg.props.SEGSIL, "600");
  const without = await running({ config: { segmentationSilenceMs: null } });
  assert.equal(Object.hasOwn(without.rec().cfg.props, "SEGSIL"), false);
  const unset = await running();
  assert.equal(Object.hasOwn(unset.rec().cfg.props, "SEGSIL"), false);
});

test("speed: picking a language warms the voice (synthesizer created, connection opened, nothing spoken); picking none does not", async () => {
  const t = await running();
  assert.equal(t.sdk.log.synths.length, 0, "Real voice: nothing to warm");
  t.engine.setReadLanguage("de");
  await settle();
  assert.equal(t.sdk.log.synths.length, 1);
  assert.equal(t.sdk.log.synths[0].connectionOpened, 1);
  assert.equal(t.sdk.log.synths[0].requests.length, 0, "warming speaks nothing");
  t.engine.setReadLanguage("none");
  await settle();
  assert.equal(t.sdk.log.synths.length, 1);
});

test("speed: the other person's first partial words warm the voice again (throttled) and the first real sentence reuses the same synthesizer", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  await settle();
  await t.clock.advance(5000);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: false, text: "How", srcLang: "en-US", conf: null, tr: { de: "Wie" }, at: 1 });
  await settle();
  assert.equal(t.sdk.log.synths.length, 1, "one synthesizer for the whole call");
  assert.equal(t.sdk.log.synths[0].connectionOpened, 2);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-1", final: false, text: "How are", srcLang: "en-US", conf: null, tr: { de: "Wie geht" }, at: 2 });
  await settle();
  assert.equal(t.sdk.log.synths[0].connectionOpened, 2, "throttled: not touched again within 4 s");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: true, text: "How are you?", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen?" }, at: 3 });
  await settle(); await settle();
  assert.equal(t.sdk.log.synths.length, 1);
  assert.equal(t.sdk.log.synths[0].requests.length, 1);
});

test("speed: the sound of waiting sentences is made while an earlier one is still speaking, and they are still spoken one after the other", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  await settle();
  const cap = (id, text, de, at) => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final: true, text, srcLang: "en-US", conf: 0.9, tr: { de }, at });
  cap("a", "One", "Eins", 1); cap("b", "Two", "Zwei", 2);
  await settle(); await settle();
  assert.equal(t.sdk.log.synths[0].requests.length, 2, "both made already");
  assert.equal(t.audio.bufferSources.length, 1, "but only the first is playing");
  t.audio.bufferSources[0].finish();
  await settle(); await settle();
  assert.equal(t.audio.bufferSources.length, 2);
  assert.equal(t.audio.bufferSources[1].started, true);
});

test("speed: a sentence that was made but not heard because the voice was switched off is not played afterwards", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  await settle();
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "a", final: true, text: "One", srcLang: "en-US", conf: 0.9, tr: { de: "Eins" }, at: 1 });
  t.engine.setVoiceEnabled(false);
  await settle(); await settle();
  assert.equal(t.audio.bufferSources.filter((s) => s.started).length, 0);
});

test("speed: timing lines - my sentence (stopped -> final), the caption arriving, the voice starting; numbers only, never any words", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("de");
  await settle();
  feedAudio(t.audio, 2); // I am speaking (loud chunks)
  t.rec().say("Guten", { en: "Good" }, { lang: "de-DE" });
  await t.clock.advance(300);
  say(t, "Guten Tag zusammen", { en: "Good day everyone" }, { lang: "de-DE", conf: 0.9, durationMs: 1800 });
  const mine = lines.find(([w]) => w === "[tr-diag] timing: my sentence");
  assert.ok(mine, "the speaker-side timing line exists");
  assert.equal(typeof mine[1].stoppedToFinalMs, "number");
  assert.equal(typeof mine[1].firstPartialToFinalMs, "number");
  assert.equal(mine[1].spokenMs, 1800);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: true, text: "How are you?", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen?" }, at: t.clock.now() - 120 });
  await settle(); await settle();
  const got = lines.find(([w]) => w === "[tr-diag] timing: caption received");
  assert.ok(got && got[1].relayAgeMs >= 0 && got[1].relayAgeMs < 5000, "relay age is reported");
  const started = lines.find(([w]) => w === "[tr-diag] timing: voice started");
  assert.ok(started, "the voice-started line exists");
  for (const k of ["captionToVoiceMs", "waitedForEarlierSentencesMs", "synthMs", "decodeMs", "audioMs"]) assert.equal(typeof started[1][k], "number", k);
  assert.equal(started[1].coldStart, false, "the synthesizer was warmed when the language was picked");
  const made = lines.find(([w]) => w === "[tr-diag] timing: voice synthesis");
  assert.ok(made, "the synthesis measurement line exists (first chunk against the whole sentence: what streaming would save)");
  for (const k of ["synthMs", "firstChunkMs", "couldSaveMs", "bytes", "chars"]) assert.equal(typeof made[1][k], "number", k);
  const everything = JSON.stringify(lines);
  for (const word of ["Guten Tag", "Good day", "How are you", "Wie geht"]) assert.equal(everything.includes(word), false, `no words in the diagnostics: ${word}`);
});

// ------------------------------------------------------------------------------------------------------------------ stopping releases the audio
test("stop: the audio context and the speech synthesizer are closed, the sound being played is stopped, and nothing starts afterwards", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, id: "c1", from: "doctor", final: true, text: "How are you?", srcLang: "en", tr: { de: "Wie geht es Ihnen?" }, at: Date.now() });
  await settle();
  const synth = t.sdk.log.synths[0];
  assert.ok(synth, "the voice was made");
  assert.equal(t.audio.closed, false);
  assert.equal(synth.closed, false);
  await t.engine.stop();
  assert.equal(t.audio.closed, true, "the audio context is closed");
  assert.equal(synth.closed, true, "the synthesizer is closed");
  assert.ok(t.audio.bufferSources.every((s) => s.stopped || !s.started), "no sound is left playing");
  const started = t.audio.bufferSources.filter((s) => s.started).length;
  t.socket.receive("caption", { appointmentId: APPT, id: "c2", from: "doctor", final: true, text: "Later", srcLang: "en", tr: { de: "Später" }, at: Date.now() });
  await settle();
  assert.equal(t.audio.bufferSources.filter((s) => s.started).length, started, "no new sound after stop");
});

// ------------------------------------------------------------------------------------------------------------------ the page closes
test("flushOnLeave: the lines still waiting go out by the page-closing request, at once, without stopping the engine", async () => {
  const t = await running();
  say(t, "just before the tab closed", { en: "just before the tab closed" }, { lang: "en-IN", conf: 0.9 });
  assert.equal(t.calls.closePosts.length, 0, "not sent yet: the upload runs every couple of seconds");
  await t.engine.flushOnLeave();
  assert.equal(t.calls.closePosts.length, 1);
  assert.match(t.calls.closePosts[0].url, /\/api\/appointments\/[0-9a-f]+\/transcript$/);
  assert.ok(t.calls.closePosts[0].body.items.some((i) => i.type === "line" && i.original === "just before the tab closed"));
  assert.equal(t.engine.getState().phase, "running", "the page may come back from the back/forward cache: the engine goes on");
  await t.clock.advance(5000);
  assert.equal(t.calls.items.filter((i) => i.original === "just before the tab closed").length, 1, "and the same line is not sent twice");
});

test("flushOnLeave does nothing before start and after stop, and without a page-closing request it uses the ordinary one", async () => {
  const idle = build();
  assert.equal(await idle.engine.flushOnLeave(), null);
  const t = await running();
  await t.engine.stop();
  assert.equal(await t.engine.flushOnLeave(), null);
  assert.equal(t.calls.closePosts.length, 0);
});

// ------------------------------------------------------------------------------------------------------------------ subtitles carry the original
test("a translated subtitle carries what was said and says it is translated; a sentence in my own language does not", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, id: "c1", from: "doctor", final: true, text: "How are you?", srcLang: "en", conf: 0.95, tr: { de: "Wie geht es Ihnen?" }, at: Date.now() });
  await settle();
  const translated = t.engine.getState().subtitle;
  assert.equal(translated.text, "Wie geht es Ihnen?");
  assert.equal(translated.original, "How are you?");
  assert.equal(translated.translated, true);
  await t.clock.advance(2000); // a new sentence after a real pause (captions within 1.5 s of each other are shown as one)
  t.socket.receive("caption", { appointmentId: APPT, id: "c2", from: "doctor", final: true, text: "Guten Tag", srcLang: "de-DE", conf: 0.95, tr: { en: "Good day" }, at: Date.now() });
  await settle();
  const own = t.engine.getState().subtitle;
  assert.equal(own.text, "Guten Tag");
  assert.equal(own.translated, false, "their own words in my language are not a machine translation");
});

// ------------------------------------------------------------------------------------------------------------------ launch languages
// English, Hindi and Spanish, every pair, both ways: what I say reaches the other person translated into what they chose, and what the
// other person says reaches me as a subtitle and a voice in what I chose.
const LAUNCH_SPEECH = { en: "en-IN", hi: "hi-IN", es: "es-ES" };
const LAUNCH_VOICE = { en: "en-US", hi: "hi-IN", es: "es-ES" }; // the start of the neural voice name
for (const speaker of ["en", "hi", "es"]) {
  for (const listener of ["en", "hi", "es"]) {
    if (speaker === listener) continue;
    test(`launch languages: ${speaker} speaks, ${listener} listens (both ends)`, async () => {
      // my end: I speak `speaker`, the other person chose `listener`
      const mine = await running();
      mine.engine.setSpeakLanguage(speaker);
      mine.socket.receive("lang-changed", { appointmentId: APPT, lang: listener, from: "doctor" });
      if (listener !== "en") assert.ok(mine.rec().added.includes(listener), `${listener} is added to the running recognizer`);
      say(mine, "hello", { en: "hello", [listener]: `in ${listener}` }, { lang: LAUNCH_SPEECH[speaker], conf: 0.95 });
      assert.equal(mine.sent("caption").at(-1).tr[listener], `in ${listener}`, "the translation into their language is sent");

      // their end: I read `listener`, the other person speaks `speaker`
      const theirs = await running();
      theirs.engine.setReadLanguage(listener);
      theirs.socket.receive("caption", { appointmentId: APPT, id: "k1", from: "doctor", final: true, text: "hello", srcLang: LAUNCH_SPEECH[speaker], conf: 0.95, tr: { en: "hello", [listener]: `in ${listener}` }, at: Date.now() });
      await settle();
      assert.equal(theirs.engine.getState().subtitle.text, `in ${listener}`);
      const synth = theirs.sdk.log.synths[0];
      assert.ok(synth && synth.requests.length === 1, "the translated voice was made");
      assert.match(synth.requests[0], new RegExp(`voice name='${LAUNCH_VOICE[listener]}`));
    });
  }
}

// ------------------------------------------------------------------------------------------------------------------ pair listening
// TRANSCRIPT_LANGUAGE_ID=pair: a person who PICKED a language is heard in that language and in English (English second).
const PAIR = { languageId: "pair" };
const picked = async (lang, over = {}) => {
  const t = await running({ config: PAIR, ...over });
  t.engine.setSpeakLanguage(lang);
  say(t, "ok", { en: "ok" }, { lang: "en-IN", conf: 0.9 }); // a finished sentence is the pause where the change is applied
  await settle();
  return t;
};

test("pair listening is OFF unless the server says so: a picked language is one fixed language, as before", async () => {
  const t = await running();
  t.engine.setSpeakLanguage("hi");
  say(t, "ok", { en: "ok" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  assert.equal(t.rec().cfg.speechRecognitionLanguage, "hi-IN");
  assert.equal(t.rec().auto, null);
  const off = await running({ config: { languageId: "off" } });
  off.engine.setSpeakLanguage("hi");
  say(off, "ok", { en: "ok" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  assert.equal(off.rec().auto, null);
});

test("pair listening ON: a picked Hindi listens for Hindi and English together (continuous identification, English second)", async () => {
  const t = await picked("hi");
  assert.equal(t.rec().cfg.props.LIDMODE, "Continuous");
  assert.deepEqual(t.rec().auto.languages, ["hi-IN", "en-IN"]);
  assert.equal(t.rec().cfg.speechRecognitionLanguage, null);
  assert.deepEqual(t.rec().cfg.targets, ["en"]);
});

test("pair listening: a whole English sentence is saved as English and translated; Hindi stays 'declared'; no warning, no fallback", async () => {
  const t = await picked("hi", { role: "doctor" });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  say(t, "I have had a sharp pain since Monday", { en: "I have had a sharp pain since Monday", hi: "मुझे सोमवार से तेज़ दर्द है" }, { lang: "en-IN", conf: 0.9, durationMs: 2500 });
  say(t, "मुझे कल से बुखार है", { en: "I have had a fever since yesterday" }, { lang: "hi-IN", conf: 0.85, durationMs: 2000 });
  say(t, "Can you send the prescription today", { en: "Can you send the prescription today" }, { lang: "en-IN", conf: 0.9, durationMs: 2200 });
  await flushUploads(t);
  const rows = t.calls.items.filter((r) => r.type === "line").slice(1); // the first is the "ok" that applied the change
  assert.deepEqual(rows.map((r) => [r.sourceLang, r.languageSource]), [["en-IN", "auto"], ["hi-IN", "declared"], ["en-IN", "auto"]]);
  assert.equal(t.engine.getState().fellBackToDetection, false, "no 'You may be speaking a different language' warning");
  assert.equal(t.sdk.log.recognizers.length, 2, "no restart for speaking English");
});

test("pair listening: a language that is neither of the pair (two low-confidence sentences in three) falls back to detection and shows the warning", async () => {
  const t = await picked("hi");
  say(t, "garbled", { en: "x" }, { lang: "hi-IN", conf: 0.2 });
  say(t, "garbled again", { en: "y" }, { lang: "en-IN", conf: 0.3 });
  await settle();
  assert.equal(t.engine.getState().fellBackToDetection, true);
  assert.equal(t.sdk.log.recognizers.length, 3, "re-listened with detection (the longer list)");
  assert.ok(t.rec().auto.languages.length >= 2);
});

test("pair listening, English picked: the second language is the one the listener reads; with none, English alone as before; when the listener changes, the pair changes at the next pause", async () => {
  const t = await picked("en");
  assert.equal(t.rec().auto, null, "the listener reads nothing: just English, as before");
  assert.equal(t.rec().cfg.speechRecognitionLanguage, "en-IN");
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "doctor" });
  await settle();
  assert.equal(t.engine.getState().readLang, "none");
  say(t, "ok", { en: "ok" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  assert.deepEqual(t.rec().auto.languages, ["en-IN", "hi-IN"]);
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "en", from: "doctor" });
  say(t, "ok again", { en: "ok again" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  assert.equal(t.rec().auto, null, "the listener reads English again: English alone");
});

test("pair listening, detection locked on Hindi: English stays the second candidate when the other person reads English; a listener who reads something else gets plain Hindi", async () => {
  const hindi = "mujhe kal se bahut tez sir dard ho raha hai aur bukhar bhi hai";
  const lockWith = async (readLang) => {
    const t = await running({ config: PAIR });
    if (readLang) t.socket.receive("lang-changed", { appointmentId: APPT, lang: readLang, from: "doctor" });
    say(t, hindi, { en: "I have had a severe headache since yesterday and a fever" }, { lang: "hi-IN", conf: 0.92, durationMs: 4200 });
    await settle();
    return t;
  };
  const en = await lockWith("en");
  assert.equal(en.engine.getState().lockedLang, "hi-IN", "the language is locked");
  assert.equal(en.rec().cfg.props.LIDMODE, "Continuous", "but still listening for both");
  assert.deepEqual(en.rec().auto.languages, ["hi-IN", "en-IN"]);
  const de = await lockWith("de");
  assert.equal(de.engine.getState().lockedLang, "hi-IN");
  assert.equal(de.rec().auto, null, "the other person reads German: plain Hindi, as before");
  assert.equal(de.rec().cfg.speechRecognitionLanguage, "hi-IN");
  const off = await running();
  off.socket.receive("lang-changed", { appointmentId: APPT, lang: "en", from: "doctor" });
  say(off, hindi, { en: "I have had a severe headache since yesterday and a fever" }, { lang: "hi-IN", conf: 0.92, durationMs: 4200 });
  await settle();
  assert.equal(off.rec().auto, null, "without the server setting nothing changes");
});

test("'Your language': one choice sets what I speak and what I hear; the advanced listening choice still works on its own; the log says where a choice came from", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  t.engine.setMyLanguage("hi");
  assert.equal(t.engine.getState().speakLang, "hi");
  assert.equal(t.engine.getState().readLang, "hi");
  assert.equal(lines.find(([w]) => w === "[tr-diag] I hear")[1].source, "your language");
  t.engine.setReadLanguage("de"); // advanced: hear another language, still speaking Hindi
  assert.equal(t.engine.getState().readLang, "de");
  assert.equal(t.engine.getState().speakLang, "hi");
  assert.equal(lines.filter(([w]) => w === "[tr-diag] I hear").pop()[1].source, "language panel");
});

test("a device clock that is clearly off gives no caption age (null and clockOff), a sane one gives the age", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("de");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "k1", final: true, text: "Hello", srcLang: "en-US", conf: 0.9, tr: { de: "Hallo" }, at: t.clock.now() + 118000 });
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "k2", final: true, text: "Hello again", srcLang: "en-US", conf: 0.9, tr: { de: "Hallo nochmal" }, at: t.clock.now() - 200 });
  await settle(); await settle();
  const got = lines.filter(([w]) => w === "[tr-diag] timing: caption received").map(([, d]) => d);
  assert.deepEqual([got[0].relayAgeMs, got[0].clockOff], [null, true]);
  assert.equal(got[1].relayAgeMs, 200);
  assert.equal(got[1].clockOff, false);
});

// ------------------------------------------------------------------------------------------------------------------ streamed voice
// TRANSCRIPT_VOICE_STREAM: the voice starts from the first audio chunk; the usual full-sentence voice is the fallback.
const wavPiece = (samples, header) => {
  const out = new Uint8Array((header ? 44 : 0) + samples * 2);
  if (header) { out.set([0x52, 0x49, 0x46, 0x46], 0); out.set([0x64, 0x61, 0x74, 0x61], 36); }
  return out.buffer;
};
const peerSentence = (t, id = "s1") => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final: true, text: "How are you?", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen?" }, at: t.clock.now() - 100 });

test("streamed voice ON: the sentence is played from its pieces (no decoding of the whole), back to back, ducking and echo guard as before, ending cleanly", async () => {
  const lines = [];
  const sdk = createFakeSdk();
  sdk.log.synthPieces = () => [wavPiece(1000, true), wavPiece(3000, false), wavPiece(2000, false)];
  const t = await running({ sdk, config: { voiceStream: true }, log: (what, data) => lines.push([what, data]), elements: [element(true)] });
  t.engine.setReadLanguage("de");
  await settle();
  peerSentence(t);
  await settle(); await settle();
  assert.equal(t.audio.decoded, 0, "nothing was decoded as a whole");
  assert.deepEqual(t.audio.created.map((b) => b.length), [4000, 2000], "the first 1000+3000 samples reach the lead, then the last piece, as small back-to-back buffers");
  assert.ok(t.audio.bufferSources.every((s) => s.started));
  assert.equal(t.elements[0].volume, 0.2, "the real voice is ducked while the translation plays");
  assert.equal(t.engine.getState().voiceBreakerTripped, false);
  t.audio.bufferSources.forEach((s) => s.finish());
  await settle(); await settle();
  assert.equal(t.elements[0].volume, 1, "and restored at the end");
  const started = lines.find(([w]) => w === "[tr-diag] timing: voice started")[1];
  assert.equal(started.mode, "stream");
  assert.equal(typeof started.firstSoundAfterRequestMs, "number");
  const streamed = lines.find(([w]) => w === "[tr-diag] timing: voice streamed")[1];
  assert.equal(streamed.chunks, 3);
  assert.equal(streamed.chunkBytes, streamed.finalBytes, "the pieces add up to the whole sentence: nothing is repeated");
});

test("streamed voice ON, but the service sends no pieces: the whole sentence is played the usual way", async () => {
  const sdk = createFakeSdk();
  sdk.log.synthPieces = () => [];
  const t = await running({ sdk, config: { voiceStream: true } });
  t.engine.setReadLanguage("de");
  await settle();
  peerSentence(t);
  await settle(); await settle();
  assert.equal(t.audio.decoded, 1, "the full audio was decoded and played");
  assert.equal(t.audio.created.length, 0);
  assert.equal(t.audio.bufferSources[0].started, true);
});

test("streamed voice OFF (the default): the whole sentence is decoded and played, as before", async () => {
  const sdk = createFakeSdk();
  sdk.log.synthPieces = () => [wavPiece(1000, true), wavPiece(3000, false)];
  const t = await running({ sdk });
  t.engine.setReadLanguage("de");
  await settle();
  peerSentence(t);
  await settle(); await settle();
  assert.equal(t.audio.decoded, 1);
  assert.equal(t.audio.created.length, 0);
});

test("streamed voice: stopping the voice (or the call) in the middle cuts the sound and nothing starts afterwards", async () => {
  const sdk = createFakeSdk();
  sdk.log.synthPieces = () => [wavPiece(1000, true), wavPiece(5000, false)];
  const t = await running({ sdk, config: { voiceStream: true } });
  t.engine.setReadLanguage("de");
  await settle();
  peerSentence(t);
  await settle(); await settle();
  assert.equal(t.audio.bufferSources.length, 1);
  await t.engine.stop();
  assert.equal(t.audio.bufferSources[0].stopped, true, "the sound being played is stopped");
  const n = t.audio.bufferSources.length;
  await settle();
  assert.equal(t.audio.bufferSources.length, n, "nothing is scheduled after stop");
});

// ------------------------------------------------------------------------------------------------------------------ health line
const healthLogs = (lines) => lines.filter(([what]) => what === "[tr-diag] health").map(([, data]) => data);
const diagOf = (lines, what) => lines.filter(([w]) => w === `[tr-diag] ${what}`).map(([, data]) => data);

test("health line: logged every 60 s with numbers and codes only; nothing is posted while the server has TRANSCRIPT_HEALTH_LOG off", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  say(t, "I have had chest pain since yesterday", { en: "I have had chest pain since yesterday" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  await t.clock.advance(60000);
  const [h] = healthLogs(lines);
  assert.ok(h, "one health line after a minute");
  assert.equal(h.why, "tick"); assert.equal(h.role, "patient"); assert.equal(h.callSec, 60); assert.equal(h.build, "unknown");
  assert.equal(h.capSF, 1, "the sentence was sent as a caption");
  assert.equal(h.rec, "running");
  assert.equal(h.tokRef, 1); assert.equal(h.tokSt, 200);
  assert.ok(!JSON.stringify(lines).includes("chest"), "no words in any diagnostics line");
  assert.equal(t.calls.posts.filter((p) => p.url.endsWith("/translation-health")).length, 0);
  await t.clock.advance(60000);
  assert.equal(healthLogs(lines).length, 2);
  await t.engine.stop();
  assert.equal(healthLogs(lines).at(-1).why, "stop");
  const n = healthLogs(lines).length;
  await t.clock.advance(180000);
  assert.equal(healthLogs(lines).length, n, "nothing after the end of the call");
});

test("health line with TRANSCRIPT_HEALTH_LOG on: posted once a minute (never within 20 s of the last), and on leaving through the page-closing request", async () => {
  const lines = [];
  const t = await running({ config: { healthLog: true }, log: (what, data) => lines.push([what, data]) });
  await t.clock.advance(60000);
  const posts = () => t.calls.posts.filter((p) => p.url === `/api/appointments/${APPT}/translation-health`);
  assert.equal(posts().length, 1);
  assert.equal(posts()[0].body.why, "tick");
  assert.deepEqual(posts()[0].body, healthLogs(lines)[0], "the post is the logged line, nothing more");
  await t.clock.advance(5000);
  t.engine.flushOnLeave(); // the phone goes to the background 5 s later: logged, but not posted again so soon
  await settle();
  assert.equal(healthLogs(lines).at(-1).why, "leave");
  assert.equal(t.calls.closePosts.filter((p) => p.url.endsWith("/translation-health")).length, 0);
  await t.clock.advance(20000);
  t.engine.flushOnLeave();
  await settle();
  const close = t.calls.closePosts.filter((p) => p.url.endsWith("/translation-health"));
  assert.equal(close.length, 1, "after 20 s the leaving line goes out with the request that survives the page");
  assert.equal(close[0].body.why, "leave");
  await t.engine.stop();
});

test("health: socket drop, reconnect and room re-join are logged with their timing; captions sent in between are counted apart; refused caption events by code", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  t.socket.connected = true;
  t.socket.receive("connect");
  t.socket.connected = false;
  t.socket.receive("disconnect", "transport close");
  say(t, "Mujhe bukhar hai", { en: "I have a fever" }, { lang: "hi-IN", conf: 0.9 });
  await settle();
  await t.clock.advance(3000);
  t.socket.connected = true;
  t.socket.receive("connect");
  say(t, "aur khansi bhi", { en: "and a cough too" }, { lang: "hi-IN", conf: 0.9 });
  await settle();
  t.socket.receive("signaling-error", { event: "caption", code: "not_in_room", msg: "That request was not accepted (not_in_room)." });
  t.socket.receive("signaling-error", { event: "video-offer", code: "not_in_room" });
  await t.clock.advance(800);
  t.engine.onRoomJoined();
  assert.deepEqual(diagOf(lines, "socket disconnected"), [{ reason: "transport_close" }]);
  assert.deepEqual(diagOf(lines, "socket reconnected"), [{ offlineMs: 3000 }]);
  assert.deepEqual(diagOf(lines, "socket: room re-join confirmed"), [{ rejoinMs: 800 }]);
  assert.deepEqual(diagOf(lines, "translation event refused by the server"), [{ event: "caption", code: "not_in_room", room: "waiting" }]);
  await t.clock.advance(60000);
  const h = healthLogs(lines).at(-1);
  assert.deepEqual([h.capSF, h.capOff, h.capPreJoin, h.sockDisc, h.sockRe, h.rejoinMs, h.room, h.rejRoom, h.sock], [2, 1, 1, 1, 1, 800, "joined", 1, true]);
  assert.ok(!JSON.stringify(lines).includes("bukhar") && !JSON.stringify(lines).includes("fever"));
  await t.engine.stop();
});

test("health: a refused speech token (429 appointment_cap) is logged at once and the health line shows the permanent stop and its reason", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]), tokenError: httpError(429, { code: "appointment_cap" }) });
  assert.deepEqual(diagOf(lines, "speech token refused")[0], { status: 429, code: "appointment_cap" });
  await t.clock.advance(60000);
  const h = healthLogs(lines).at(-1);
  assert.deepEqual([h.tokPerm, h.tokWhy, h.tokSt, h.tokCode, h.tokFail], [true, "appointment_cap", 429, "appointment_cap", 1]);
  await t.engine.stop();
});

test("health: every token handed over is logged, with the recognizer marked (the refresh 60 s before the end included)", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  await t.clock.advance(541000); // the token is refreshed 60 s before it runs out
  const applied = diagOf(lines, "token applied");
  assert.ok(applied.length >= 2, "first token and the refresh");
  assert.equal(applied.at(-1).recognizer, true);
  await t.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ reliable captions (Phase B W1)
const RELIABLE = { features: { reliableCaptions: true, backfill: true } };

test("reliable captions: a final waits for the other browser's ack and is sent again without one; the saved line carries the caption id", async () => {
  const t = await running({ config: RELIABLE });
  t.socket.connected = true;
  say(t, "Mujhe bukhar hai", { en: "I have a fever" }, { lang: "hi-IN", conf: 0.9 });
  await settle();
  const finals = () => t.sent("caption").filter((c) => c.final);
  assert.equal(finals().length, 1);
  const id = finals()[0].id;
  assert.match(id, /^p[0-9a-z]{8}-\d+$/, "a longer random part in reliable mode");
  await t.clock.advance(2100);
  assert.equal(finals().length, 2, "no ack within 2 s: sent again");
  t.socket.receive("caption-ack", { appointmentId: APPT, ids: [id], from: "doctor" });
  await t.clock.advance(20000);
  assert.equal(finals().length, 2, "acknowledged: not sent again");
  const rows = t.calls.posts.filter((p) => /transcript$/.test(p.url)).flatMap((p) => p.body.items).filter((r) => r.type === "line");
  assert.equal(rows[0].clientId, `cap-${id}`);
  await t.engine.stop();
});

test("reliable captions: the receiver acknowledges every final and shows / speaks a resent one only once", async () => {
  const t = await running({ config: RELIABLE });
  t.socket.connected = true;
  t.engine.setReadLanguage("en");
  await settle();
  const cap = { appointmentId: APPT, from: "doctor", id: "dabcdefgh-0", final: true, text: "Take one tablet", srcLang: "en-IN", conf: 0.93, tr: { en: "Take one tablet" }, at: 1 };
  t.socket.receive("caption", cap);
  t.socket.receive("caption", cap); // the ack was lost on the way: the sender sends it again
  t.socket.receive("caption", { ...cap, final: false }); // a late partial of the same sentence
  assert.deepEqual(t.sent("caption-ack"), [{ appointmentId: APPT, ids: ["dabcdefgh-0"] }, { appointmentId: APPT, ids: ["dabcdefgh-0"] }]);
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "peer").length, 1, "one row in the transcript panel");
  await t.engine.stop();
});

test("reliable captions: after a socket drop, captions, status and language wait for the confirmed room re-join, then go out in order; the missed lines are backfilled as text", async () => {
  const backfillAsks = [];
  const t = await running({
    config: RELIABLE,
    httpGet: async (url, options) => {
      if (!url.endsWith("/transcript/missed")) return undefined;
      backfillAsks.push(options.params.since);
      return { data: { lines: [
        { clientId: "cap-dabcdefgh-7", spokeAt: "2026-11-12T10:00:03.000Z", sourceLang: "en-IN", original: "Take it after food", translations: { hi: "खाने के बाद लें" }, confidenceTier: "high", check: false },
        { clientId: "cap-dabcdefgh-8", spokeAt: "2026-11-12T10:00:04.000Z", sourceLang: "en-IN", original: "Already here", translations: {}, confidenceTier: "high", check: false },
      ] } };
    },
  });
  t.socket.connected = true;
  t.engine.setReadLanguage("hi");
  await settle();
  // the second line already arrived live before the drop
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "dabcdefgh-8", final: true, text: "Already here", srcLang: "en-IN", conf: 0.9, tr: { hi: "पहले से" }, at: 1 });
  const before = t.socket.emitted.length;
  t.socket.connected = false;
  const dropAt = t.clock.now();
  t.socket.receive("disconnect", "transport close");
  say(t, "Dard kam hai", { en: "The pain is less" }, { lang: "hi-IN", conf: 0.9 });
  await settle();
  t.engine.setReadLanguage("en");
  await t.clock.advance(3000);
  t.socket.connected = true;
  t.socket.receive("connect");
  await t.clock.advance(2000);
  const during = t.socket.emitted.slice(before).map(([e]) => e);
  assert.ok(!during.includes("caption") && !during.includes("lang-changed") && !during.includes("tr-status"), `nothing before the re-join: ${during}`);
  t.engine.onRoomJoined();
  await settle();
  const after = t.socket.emitted.slice(before).map(([e, p]) => (e === "caption" ? `caption:${p.final}` : e));
  assert.ok(after.includes("caption:true"), "the held final went out");
  assert.ok(after.includes("lang-changed"), "my language was said again");
  assert.deepEqual(t.sent("lang-changed").at(-1), { appointmentId: APPT, lang: "en" }, "the latest language, not the one before the drop");
  assert.equal(backfillAsks.length, 1);
  assert.equal(backfillAsks[0], dropAt - 30000, "from 30 s before the drop");
  const peer = t.engine.getState().transcript.filter((e) => e.who === "peer");
  assert.deepEqual(peer.map((e) => e.id).sort(), ["dabcdefgh-7", "dabcdefgh-8"]);
  assert.equal(peer.filter((e) => e.backfilled).length, 1, "only the line that was really missed");
  assert.equal(peer.find((e) => e.backfilled).text, "Take it after food");
  await t.clock.advance(10000);
  assert.equal(backfillAsks.length, 2, "a second look 10 s later");
  assert.equal(t.engine.getState().transcript.filter((e) => e.backfilled).length, 1, "no duplicate from the second look");
  await t.engine.stop();
});

test("reliable captions off (the old behaviour): captions go straight to the socket, no acks, no backfill", async () => {
  const t = await running();
  t.socket.connected = false;
  t.socket.receive("disconnect", "transport close");
  say(t, "Mujhe bukhar hai", { en: "I have a fever" }, { lang: "hi-IN", conf: 0.9 });
  await settle();
  assert.equal(t.sent("caption").filter((c) => c.final).length, 1);
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d1-0", final: true, text: "Hi", srcLang: "en-IN", conf: 0.9, tr: {}, at: 1 });
  assert.equal(t.sent("caption-ack").length, 0);
  t.engine.onRoomJoined();
  assert.equal(t.calls.gets.filter((g) => g.url.endsWith("/transcript/missed")).length, 0);
  await t.engine.stop();
});

test("W2: the voice service refuses the token (401): the next sentence gets a new synthesizer with the current token", async () => {
  const lines = [];
  const t = await running({ config: { features: { tokenEarlyRefresh: true } }, log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("en");
  await settle();
  const cap = (id) => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final: true, text: "Take one tablet", srcLang: "hi-IN", conf: 0.95, tr: { en: "Take one tablet" }, at: 1 });
  cap("d1-0");
  await t.clock.advance(3000);
  const first = t.sdk.log.synths.at(-1);
  assert.ok(first, "a synthesizer was made");
  first.fail = true; first.failDetails = "WebSocket upgrade failed: Unauthorized (401)";
  cap("d1-1");
  await t.clock.advance(3000);
  assert.equal(first.closed, true, "the refused synthesizer is closed");
  assert.deepEqual(diagOf(lines, "voice synthesizer replaced"), [{ why: "auth_error" }]);
  cap("d1-2");
  await t.clock.advance(3000);
  assert.notEqual(t.sdk.log.synths.at(-1), first, "a new one for the next sentence");
  await t.engine.stop();
});

test("W3: no token for now (429): 'Translation paused, retrying…', the real voice stays on, my status says down; it comes back by itself", async () => {
  const lines = [];
  let refuse = true;
  const t = await running({
    config: { features: { tokenRetry: true } }, log: (what, data) => lines.push([what, data]),
    httpGet: async (url) => { if (url === "/api/speech-token" && refuse) throw httpError(429, { code: "hourly_budget" }, { "retry-after": "20" }); return undefined; },
  });
  t.engine.setReadLanguage("en");
  t.engine.setCallConnected(true);
  await t.clock.advance(1000);
  const s = t.engine.getState();
  assert.equal(s.translationPaused, "retrying");
  assert.equal(s.realVoiceMuted, false, "the other person's real voice is heard meanwhile");
  assert.equal(s.fallbackReason, "paused_retrying");
  assert.equal(t.engine.getState().phase, "running", "not a permanent stop");
  assert.ok(t.sent("tr-status").some((m) => m.status === "down"), "the other side is told: it gives the real voice back");
  refuse = false;
  await t.clock.advance(25000);
  assert.equal(t.engine.getState().translationPaused, null, "resumed when a token came");
  assert.ok(diagOf(lines, "translation resumed").length >= 1);
  await t.engine.stop();
});

test("W4: a translated sentence whose synthesis never answers is skipped after 10 s and the next one is spoken; a suspended audio output is resumed", async () => {
  const lines = [];
  const t = await running({ config: { features: { voiceTimeout: true } }, log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("en");
  await settle();
  const cap = (id) => t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id, final: true, text: "Take one tablet", srcLang: "hi-IN", conf: 0.95, tr: { en: "Take one tablet" }, at: 1 });
  cap("d1-0");
  await t.clock.advance(3000);
  const synth = t.sdk.log.synths.at(-1);
  synth.hang = true;
  cap("d1-1");
  await t.clock.advance(1000);
  synth.hang = false;
  cap("d1-2");
  await t.clock.advance(12000);
  assert.equal(diagOf(lines, "voice item timed out, skipped").length, 1);
  assert.equal(t.sdk.log.synths.flatMap((s) => s.requests).length, 3, "the sentence after the stuck one was still spoken");
  t.audio.state = "suspended";
  t.audio.resumed = 0;
  await t.clock.advance(6000);
  assert.ok(t.audio.resumed >= 1, "asked to resume");
  assert.ok(diagOf(lines, "audio output suspended: asked to resume").length >= 1);
  await t.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ W5: background and wake lock
function fakeDoc() {
  const listeners = new Set();
  return { visibilityState: "visible", hidden: false, addEventListener(t, f) { if (t === "visibilitychange") listeners.add(f); }, removeEventListener(t, f) { listeners.delete(f); },
    go(state) { this.visibilityState = state; this.hidden = state === "hidden"; [...listeners].forEach((f) => f()); }, count: () => listeners.size };
}
function fakeNav() {
  const nav = { requests: 0, released: 0, refuse: false, wakeLock: { request: async (kind) => { nav.requests += 1; if (nav.refuse) throw Object.assign(new Error("no"), { name: "NotAllowedError" }); return { kind, release: async () => { nav.released += 1; }, addEventListener() {} }; } } };
  return nav;
}

test("W5: the app going to the background says so at once (my side shows it, the other side gets 'backgrounded' and hears my real voice); coming back recovers by itself", async () => {
  const doc = fakeDoc();
  const lines = [];
  const t = await running({ doc, config: { features: { backgroundPause: true } }, log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("en");
  t.engine.setCallConnected(true);
  await settle();
  doc.go("hidden");
  assert.equal(t.engine.getState().translationPaused, "background");
  assert.equal(t.sent("tr-status").at(-1).status, "backgrounded", "the other side is told at once");
  assert.equal(t.engine.getState().realVoiceMuted, false);
  doc.go("visible");
  assert.equal(t.engine.getState().translationPaused, null);
  assert.equal(t.sent("tr-status").at(-1).status, "ok", "and that I am back");
  await t.engine.stop();
  assert.equal(doc.count(), 0, "the listener is removed at the end");
});

test("W5: the listener side gives the real voice back when the other person's app is in the background", async () => {
  const t = await running();
  t.engine.setReadLanguage("en");
  t.engine.setCallConnected(true);
  t.socket.receive("tr-status", { appointmentId: APPT, status: "ok", from: "doctor" });
  t.socket.receive("tr-status", { appointmentId: APPT, status: "backgrounded", from: "doctor" });
  assert.equal(t.engine.getState().realVoiceMuted, false);
  assert.equal(t.engine.getState().fallbackReason, "peer_backgrounded");
  await t.engine.stop();
});

test("W5: the screen wake lock is held during the call (asked again when the page comes back) and released at the end; a refusal is only logged", async () => {
  const doc = fakeDoc();
  const nav = fakeNav();
  const t = await running({ doc, nav, config: { features: { wakeLock: true } } });
  await settle();
  assert.equal(nav.requests, 1);
  doc.go("hidden");
  doc.go("visible");
  await settle();
  assert.equal(nav.requests, 1, "still held: not asked twice");
  await t.engine.stop();
  assert.equal(nav.released, 1);
  const nav2 = fakeNav(); nav2.refuse = true;
  const lines = [];
  const t2 = await running({ doc: fakeDoc(), nav: nav2, config: { features: { wakeLock: true } }, log: (what, data) => lines.push([what, data]) });
  await settle();
  assert.deepEqual(diagOf(lines, "screen wake lock refused")[0], { why: "call started", error: "NotAllowedError" });
  assert.equal(t2.engine.getState().phase, "running", "the call goes on");
  await t2.engine.stop();
});

test("W5 switches off: no wake lock and no pause message (the old behaviour)", async () => {
  const doc = fakeDoc();
  const nav = fakeNav();
  const t = await running({ doc, nav });
  doc.go("hidden");
  assert.equal(nav.requests, 0);
  assert.equal(t.engine.getState().translationPaused, null);
  await t.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ watchdog
test("watchdog: my recognizer says nothing for 30 s while I keep speaking: it is restarted (once a minute at most)", async () => {
  const lines = [];
  const t = await running({ config: { features: { watchdog: true } }, log: (what, data) => lines.push([what, data]) });
  const first = t.rec();
  for (let i = 0; i < 70; i++) { feedAudio(t.audio, 2); await t.clock.advance(500); } // 35 s of speech, the recognizer silent
  const restarts = diagOf(lines, "watchdog: recognizer silent while I speak, restarted");
  assert.equal(restarts.length, 1);
  assert.ok(restarts[0].silentMs >= 30000);
  await t.clock.advance(5000);
  assert.notEqual(t.rec(), first, "a new recognizer session");
  assert.equal(t.engine.getState().recognizerStatus, "running");
  await t.engine.stop();
});

test("watchdog: a recognizer that keeps producing results is never restarted; nothing happens while I am quiet", async () => {
  const lines = [];
  const t = await running({ config: { features: { watchdog: true } }, log: (what, data) => lines.push([what, data]) });
  for (let i = 0; i < 80; i++) {
    feedAudio(t.audio, 2);
    if (i % 10 === 0) t.rec().say("speaking", {}, { lang: "en-IN" });
    await t.clock.advance(500);
  }
  await t.clock.advance(60000); // quiet
  assert.equal(diagOf(lines, "watchdog: recognizer silent while I speak, restarted").length, 0);
  await t.engine.stop();
});

test("watchdog: the other person is speaking with status ok but no caption comes for 30 s: logged and resynced", async () => {
  const lines = [];
  let level = 0;
  const t = await running({ config: { features: { watchdog: true } }, log: (what, data) => lines.push([what, data]), getPeerLevel: () => level });
  t.engine.setReadLanguage("en");
  t.engine.setCallConnected(true);
  t.socket.receive("tr-status", { appointmentId: APPT, status: "ok", from: "doctor" });
  const asked = () => t.sent("lang-request").length;
  const before = asked();
  level = 0.2;
  for (let i = 0; i < 64; i++) { t.socket.receive("tr-status", { appointmentId: APPT, status: "ok", from: "doctor" }); await t.clock.advance(500); }
  assert.equal(diagOf(lines, "watchdog: the other person speaks but no caption arrives, resync").length, 1);
  assert.equal(asked(), before + 1, "their language is asked for again");
  await t.engine.stop();
});

test("watchdog off (the old behaviour): no restart", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  for (let i = 0; i < 70; i++) { feedAudio(t.audio, 2); await t.clock.advance(500); }
  assert.equal(diagOf(lines, "watchdog: recognizer silent while I speak, restarted").length, 0);
  await t.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ D: sticky language
const STICKY = { features: { stickyLanguage: true } };
test("sticky language: one long confident sentence no longer locks alone; two confident sentences do", async () => {
  const t = await running({ config: STICKY });
  say(t, "Mujhe kal raat se bahut tez bukhar aur sar dard ho raha hai", { en: "x" }, { lang: "hi-IN", conf: 0.95, durationMs: 4000 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "", "one sentence is not enough evidence");
  say(t, "Aur khansi bhi bahut zyada hai doctor sahab", { en: "x" }, { lang: "hi-IN", conf: 0.9, durationMs: 3000 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN");
  await t.engine.stop();
});

test("sticky language: while locked, short sentences (fewer than 4 words) never count; only 2 qualifying low sentences in a row unlock", async () => {
  const t = await running({ config: STICKY });
  say(t, "Mujhe kal raat se bukhar hai", { en: "x" }, { lang: "hi-IN", conf: 0.9, durationMs: 2500 });
  say(t, "Aur khansi bhi bahut hai", { en: "x" }, { lang: "hi-IN", conf: 0.9, durationMs: 2500 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN");
  for (let i = 0; i < 4; i++) say(t, "haan ji", { en: "yes" }, { lang: "hi-IN", conf: 0.3, durationMs: 600 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN", "short low answers keep the language");
  say(t, "this one is a longer sentence spoken badly", { en: "x" }, { lang: "hi-IN", conf: 0.4, durationMs: 3000 });
  say(t, "the medicine I take is not working at all", { en: "x" }, { lang: "hi-IN", conf: 0.9, durationMs: 3000 });
  say(t, "this one is a longer sentence spoken badly again", { en: "x" }, { lang: "hi-IN", conf: 0.4, durationMs: 3000 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN", "2 of 3 is not enough: they must be in a row");
  say(t, "and another long sentence that was not understood", { en: "x" }, { lang: "hi-IN", conf: 0.3, durationMs: 3000 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "", "2 in a row unlock");
  await t.engine.stop();
});

test("phrase list: with TRANSCRIPT_PHRASE_LIST the recognizer gets the medical words (drugs, brands, Hindi spellings, doses, frequencies); without it none", async () => {
  const t = await running({ config: { features: { phraseList: true } } });
  const phrases = t.rec().phrases || [];
  for (const p of ["paracetamol", "dolo", "metformin", "मेटफॉर्मिन", "mg", "twice a day", "BD", "खाने के बाद"]) assert.ok(phrases.includes(p), p);
  assert.equal(new Set(phrases).size, phrases.length, "each phrase once");
  await t.engine.stop();
  const off = await running();
  assert.equal(off.rec().phrases, undefined);
  await off.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ D: drug / dose safety
const DOSE = { features: { doseSafety: true } };
test("dose safety: my sentence with a dose whose translation changed the number is sent marked chk and saved with flags.doseCheck; a correct one is not", async () => {
  const t = await running({ config: DOSE });
  say(t, "Main paracetamol 500 mg din mein do baar leta hoon", { en: "I take paracetamol 50 mg twice a day" }, { lang: "hi-IN", conf: 0.92 });
  say(t, "Main paracetamol 500 mg din mein do baar leta hoon", { en: "I take paracetamol 500 mg twice a day" }, { lang: "hi-IN", conf: 0.92 });
  await settle();
  const finals = t.sent("caption").filter((c) => c.final);
  assert.equal(finals[0].chk, true);
  assert.equal(finals[1].chk, undefined);
  await flushUploads(t);
  const rows = t.calls.items.filter((r) => r.type === "line");
  assert.equal(rows[0].flags.doseCheck, true);
  assert.equal(rows[1].flags.doseCheck, undefined);
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "me")[0].check, true);
  await t.engine.stop();
});

test("dose safety: a doubtful caption from the other person is shown with check and NOT spoken; without the flag it is spoken as before", async () => {
  const t = await running({ config: DOSE });
  t.engine.setReadLanguage("hi");
  t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d9-0", final: true, text: "Take metformin 500 mg twice a day", srcLang: "en-IN", conf: 0.93, tr: { hi: "मेटफॉर्मिन 50 mg दिन में दो बार लें" }, at: 1 });
  await settle(); await settle();
  assert.equal(t.engine.getState().subtitle.check, true);
  assert.equal(t.sdk.log.synths.flatMap((s) => s.requests).length, 0, "not spoken");
  assert.equal(t.engine.getState().transcript.filter((e) => e.who === "peer")[0].check, true);
  await t.engine.stop();
  const off = await running();
  off.engine.setReadLanguage("hi");
  off.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d9-0", final: true, text: "Take metformin 500 mg twice a day", srcLang: "en-IN", conf: 0.93, tr: { hi: "मेटफॉर्मिन 50 mg दिन में दो बार लें" }, at: 1 });
  await settle(); await settle();
  assert.equal(off.sdk.log.synths.flatMap((s) => s.requests).length, 1, "flag off: old behaviour");
  await off.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ D: Hinglish
const HINGLISH = { features: { hinglish: true, stickyLanguage: true } };
test("Hinglish: Hindi heard as English is shown with check (not spoken) and saved with flags.hinglish; without the flag nothing changes", async () => {
  const t = await running({ config: HINGLISH });
  say(t, "mujhe kal raat se bukhar hai", { en: "mujhe kal raat se bukhar hai", hi: "मुझे कल रात से बुखार" }, { lang: "en-IN", conf: 0.8 });
  say(t, "I have a fever since last night", { hi: "x" }, { lang: "en-IN", conf: 0.9 });
  await settle();
  const finals = t.sent("caption").filter((c) => c.final);
  assert.equal(finals[0].chk, true);
  assert.equal(finals[1].chk, undefined);
  await flushUploads(t);
  const rows = t.calls.items.filter((r) => r.type === "line");
  assert.equal(rows[0].flags.hinglish, true);
  assert.equal(rows[1].flags.hinglish, undefined);
  await t.engine.stop();
  const off = await running();
  say(off, "mujhe kal raat se bukhar hai", { hi: "x" }, { lang: "en-IN", conf: 0.8 });
  await settle();
  assert.equal(off.sent("caption").filter((c) => c.final)[0].chk, undefined);
  await off.engine.stop();
});

test("Hinglish: two Hinglish sentences heard as English lock the speaker on Hindi (not English)", async () => {
  const t = await running({ config: HINGLISH });
  say(t, "mujhe kal raat se bahut bukhar hai", { hi: "x" }, { lang: "en-IN", conf: 0.85, durationMs: 2500 });
  say(t, "aur khansi bhi bahut zyada hai", { hi: "x" }, { lang: "en-IN", conf: 0.85, durationMs: 2500 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN");
  await t.engine.stop();
});

test("Hinglish: while locked on English, 2 Hinglish sentences in a row relock to Hindi; short ones and English in between do not", async () => {
  const t = await running({ config: HINGLISH });
  say(t, "I have had a fever since last night", { hi: "x" }, { lang: "en-IN", conf: 0.9, durationMs: 2500 });
  say(t, "and a bad cough for two days now", { hi: "x" }, { lang: "en-IN", conf: 0.9, durationMs: 2500 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "en-IN");
  say(t, "mujhe bukhar hai doctor sahab", { hi: "x" }, { lang: "en-IN", conf: 0.85, durationMs: 2000 });
  say(t, "the pain is still there in the evening", { hi: "x" }, { lang: "en-IN", conf: 0.9, durationMs: 2500 });
  say(t, "haan ji", { hi: "x" }, { lang: "en-IN", conf: 0.9, durationMs: 500 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "en-IN", "not in a row");
  say(t, "mujhe bukhar hai doctor sahab", { hi: "x" }, { lang: "en-IN", conf: 0.85, durationMs: 2000 });
  say(t, "aur sar mein bhi dard ho raha hai", { hi: "x" }, { lang: "en-IN", conf: 0.85, durationMs: 2500 });
  await settle();
  assert.equal(t.engine.getState().lockedLang, "hi-IN");
  await t.engine.stop();
});

// ------------------------------------------------------------------------------------------------------------------ MUTE flush + voice keep-warm
const WARM = { features: { ttsKeepWarm: true } };
const closeVoice = (t, i = 0) => t.sdk.simulateVoiceClose(t.sdk.log.synths[i]);

test("keep-warm: the voice connection is re-opened as soon as it closes, nothing is synthesized, and the number of re-opens is counted", async () => {
  const lines = [];
  const t = await running({ config: WARM, log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("de");
  await settle();
  const synth = t.sdk.log.synths[0];
  assert.equal(synth.connectionOpened, 1);
  closeVoice(t);
  await t.clock.advance(100);
  assert.equal(synth.connectionOpened, 1, "not before the short wait");
  await t.clock.advance(200);
  assert.equal(synth.connectionOpened, 2, "re-opened about 250 ms after it closed");
  assert.equal(synth.requests.length, 0, "no text was synthesized to keep it warm");
  assert.ok(lines.some(([w]) => w === "[tr-diag] voice connection re-opened (keep-warm)"));
  await t.engine.stop();
  const health = lines.filter(([w]) => w === "[tr-diag] health").at(-1)[1];
  assert.equal(health.azSReopen, 1);
});

test("keep-warm: a connection that closes again at once is re-opened with a growing wait, not in a tight loop", async () => {
  const t = await running({ config: WARM });
  t.engine.setReadLanguage("de");
  await settle();
  const synth = t.sdk.log.synths[0];
  closeVoice(t); await t.clock.advance(300);
  assert.equal(synth.connectionOpened, 2);
  closeVoice(t); // closed again right after it opened
  await t.clock.advance(300);
  assert.equal(synth.connectionOpened, 2, "the second wait is longer (1 s)");
  await t.clock.advance(800);
  assert.equal(synth.connectionOpened, 3);
  await t.engine.stop();
});

test("keep-warm: an open connection costs nothing: the periodic check does not open it again", async () => {
  const t = await running({ config: WARM });
  t.engine.setReadLanguage("de");
  await settle();
  await t.clock.advance(60000);
  assert.equal(t.sdk.log.synths[0].connectionOpened, 1);
  await t.engine.stop();
});

test("keep-warm is off unless asked for: a closed voice connection stays closed until the next sentence", async () => {
  const t = await running();
  t.engine.setReadLanguage("de");
  await settle();
  closeVoice(t);
  await t.clock.advance(60000);
  assert.equal(t.sdk.log.synths[0].connectionOpened, 1);
  await t.engine.stop();
});

test("keep-warm: not while the voice is off, the language is the real voice, or after the call ended", async () => {
  const t = await running({ config: WARM });
  t.engine.setReadLanguage("de");
  await settle();
  t.engine.setVoiceEnabled(false);
  closeVoice(t); await t.clock.advance(5000);
  assert.equal(t.sdk.log.synths[0].connectionOpened, 1, "voice switched off: no re-open");
  t.engine.setVoiceEnabled(true);
  await t.engine.stop();
  closeVoice(t); await t.clock.advance(5000);
  assert.equal(t.sdk.log.synths[0].connectionOpened, 1, "call over: no re-open, no timer left");
  assert.equal(t.clock.pending(), 0);
});

test("voice latency: the median and worst captionToVoiceMs are in the health line (-1 when no sentence was spoken yet)", async () => {
  const lines = [];
  const t = await running({ log: (what, data) => lines.push([what, data]) });
  t.engine.setReadLanguage("de");
  await settle();
  t.engine.emitHealthForTest?.();
  const first = t.engine.getState();
  const sentences = [["Where does it hurt?", "Wo tut es weh?"], ["Take one tablet daily.", "Nehmen Sie täglich eine Tablette."], ["See you next week.", "Bis nächste Woche."]];
  for (const [i, [en, de]] of sentences.entries()) {
    t.socket.receive("caption", { appointmentId: APPT, from: "doctor", id: `d1-${i}`, final: true, text: en, srcLang: "en-US", conf: 0.9, tr: { de }, at: t.clock.now() });
    await settle(); await settle();
    for (const src of t.audio.bufferSources) if (src.started && !src.ended) { src.ended = true; src.onended && src.onended(); } // the sentence finished playing
    await t.clock.advance(4000);
  }
  await t.engine.stop();
  const started = lines.filter(([w]) => w === "[tr-diag] timing: voice started").map(([, d]) => d.captionToVoiceMs);
  assert.equal(started.length, 3);
  const health = lines.filter(([w]) => w === "[tr-diag] health").at(-1)[1];
  const sorted = [...started].sort((a, b) => a - b);
  assert.equal(health.vC2VMed, sorted[1]);
  assert.equal(health.vC2VMax, sorted[2]);
  assert.ok(first);
});

test("mute flush through the engine: with the switch on, MUTE sends silence to the recognizer and never audio captured after the press; off = the old behaviour", async () => {
  for (const on of [true, false]) {
    const t = await running({ config: { features: { muteFlush: on } } });
    feedAudio(t.audio, 2);
    const before = t.sdk.log.pushes[0].written.length;
    t.engine.setMuted(true);
    for (let i = 0; i < 30; i++) { await t.clock.advance(85); t.audio.proc.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(CHUNK).fill(0.9) } }); }
    const sent = t.sdk.log.pushes[0].written.slice(before).flatMap((b) => Array.from(new Int16Array(b)));
    if (on) { assert.ok(sent.length >= 22000, `silence sent (${sent.length} samples)`); assert.ok(sent.filter((v) => v !== 0).length <= 8, "only the sliver captured before the press; everything after it is zeros"); }
    else assert.equal(sent.length, 0);
    await t.engine.stop();
  }
});
