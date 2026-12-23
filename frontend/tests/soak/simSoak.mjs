// The simulated soak: two complete translation engines (doctor and patient) in one Node process, on a fake clock, with the fake Azure SDK,
// a fake call server (room join, relay, refusal before the re-join, like the real captionRelay) and a fake HTTP server (speech token,
// saved transcript lines, the missed-lines backfill). Nothing real: no browser, no Azure, no network, no people.
// It runs the same script and the same trouble as the two-browser soak, a 60-minute call in a few minutes of computer time.
//
//   node --expose-gc tests/soak/simSoak.mjs [--minutes 10|60] [--json out.json] [--flags-off] [--terms]
//   --terms: TRANSCRIPT_MODE=terms (each recognizer listens for the language its person picked to hear), and every 4th sentence is unsure
//            (0.55), so it waits for a second opinion that never answers (3 s), is unclear itself (kept), or disagrees (check).
//   npm run test:soak:sim:quick   (10 simulated minutes)      npm run test:soak:sim   (60 simulated minutes)
// Exit code 0 = every pass mark met on both sides, 1 = a pass mark failed.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { createTranscriptionEngine } from "../../src/features/translation/engine.js";
import { createClock, settle, networkError, httpError } from "../helpers/fakeClock.mjs";
import { createFakeSdk } from "../helpers/fakeSdk.mjs";
import { scriptLine, LINE_EVERY_MS, schedule, judgeSide } from "./soakCore.mjs";

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const APPT = "64b7f0c2a1b2c3d4e5f60718";
const ALL_ON = { reliableCaptions: true, backfill: true, tokenEarlyRefresh: true, tokenRetry: true, voiceTimeout: true, wakeLock: true, backgroundPause: true, watchdog: true, stickyLanguage: true, phraseList: true, doseSafety: true, hinglish: true, muteFlush: true, ttsKeepWarm: true, steadyRealVoice: true, desktopBackground: true, targetCheck: true, peerGoneStop: true, expectedLanguage: true, secondOpinion: true, wrongLanguageCheck: true, lineMatch: true, quietSpeech: true, voiceClarity: true };

// The simulated call itself, shared with tests/transcriptionCallScenarios.test.mjs: a clock, the server's saved lines and two sides.
export function createSimCall({ flagsOff = false, terms = false } = {}) {
  const clock = createClock(Date.parse("2026-12-21T17:00:00Z"));
  const other = (r) => (r === "doctor" ? "patient" : "doctor");
  const store = []; // the server's saved lines: { role, clientId, original, spokeAt, flags }
  const sides = {};
  const relayLatencyMs = 80;

  // makeSide(role) again = a new page for that person (page refresh). nav: the browser (none = an unknown device, treated as a phone).
  function makeSide(role, { nav = null, browserLanguages = null } = {}) {
    const side = { role, connected: true, inRoom: true, online: true, hidden: false, refuseTokens: false, spoken: [], elements: [{ volume: 1, muted: false }], handlers: new Map(), logs: [], tokenGets: 0, peerSeen: new Map(), downUntil: -1 };
    // ---- the socket (the fake call server relays to the other side only while both are connected and in the room)
    side.socket = {
      get connected() { return side.connected; },
      emit(event, payload) {
        if (!side.connected) return; // lost (the engine is told by the disconnect event)
        if (!side.inRoom) { if (["caption", "caption-ack", "lang-changed", "tr-status", "lang-request"].includes(event)) clock.setTimer(() => side.receive("signaling-error", { reason: "not_in_room", event }), 20); return; }
        const to = sides[other(role)];
        clock.setTimer(() => { if (to.connected && to.inRoom) to.receive(event, { ...payload, from: role }); }, relayLatencyMs);
      },
      on(event, fn) { (side.handlers.get(event) || side.handlers.set(event, new Set()).get(event)).add(fn); },
      off(event, fn) { side.handlers.get(event)?.delete(fn); },
    };
    side.receive = (event, payload) => { [...(side.handlers.get(event) || [])].forEach((fn) => fn(payload)); };
    // ---- HTTP (the fake server)
    side.http = {
      async get(url, options) {
        if (!side.online) throw networkError();
        if (url === "/api/speech-token") { if (side.refuseTokens) { side.tokensRefused = (side.tokensRefused || 0) + 1; throw httpError(429, { reason: "appointment_cap" }, { "retry-after": "20" }); } side.tokenGets += 1; return { data: { token: `tok-${role}-${side.tokenGets}`, region: "eastus", expiresInSeconds: 600 } }; }
        if (url.endsWith("/transcript/missed")) {
          const since = Number(options.params.since);
          // like the server: the other speaker only, never an echo line
          const lines = store.filter((l) => l.role === other(role) && l.spokeAt >= since && !(l.flags && l.flags.suspectedEcho)).slice(0, 50)
            .map((l) => ({ clientId: l.clientId, spokeAt: new Date(l.spokeAt).toISOString(), sourceLang: l.sourceLang, original: l.original, translations: l.translations, confidenceTier: "high", check: false }));
          return { data: { lines } };
        }
        return { data: {} };
      },
      async post(url, body) {
        if (!side.online) throw networkError();
        if (url.endsWith("/transcript-notice")) return { data: { recorded: true } };
        if (url.endsWith("/transcript")) {
          let accepted = 0, duplicates = 0;
          for (const it of body.items) {
            if (it.type !== "line") { accepted += 1; continue; }
            if (store.some((l) => l.role === role && l.clientId === it.clientId)) { duplicates += 1; continue; }
            store.push({ role, clientId: it.clientId, original: it.original, translations: it.translations, sourceLang: it.sourceLang, spokeAt: clock.now() - (it.ageMs || 0), flags: it.flags || {} });
            accepted += 1;
          }
          return { data: { accepted, duplicates, rejected: [] } };
        }
        return { data: {} };
      },
    };
    // ---- Azure (fake): the push stream keeps nothing, so memory only measures the engine
    side.sdk = createFakeSdk();
    side.sdk.AudioInputStream.createPushStream = () => ({ samples: 0, write(ab) { this.samples += (ab && ab.byteLength ? ab.byteLength : 0) / 2; }, close() {} });
    // --terms: the one-shot second opinion, in turn: no answer (3 s), an unclear answer (kept), an unsure other reading (check)
    let onceN = 0;
    side.sdk.onceAnswer = (cfg) => {
      const k = onceN++ % 3;
      if (k === 0) return null;
      return k === 1 ? { text: "zz", tr: { en: "zz", hi: "zz" }, extra: { conf: 0.2 } } : { text: "zz", tr: { en: "zz", hi: "zz" }, extra: { conf: 0.6, lang: cfg.speechRecognitionLanguage } };
    };
    side.stuckNext = false;
    const RealSynth = side.sdk.SpeechSynthesizer;
    side.sdk.SpeechSynthesizer = class extends RealSynth {
      speakSsmlAsync(ssml, ok, fail) { this.fail = Boolean(side.voiceFails); if (!this.fail) side.spoken.push(ssml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()); if (side.stuckNext) { side.stuckNext = false; side.stuck += 1; return; } this.requests.length = 0; return super.speakSsmlAsync(ssml, ok, fail); }
    };
    side.stuck = 0;
    // ---- audio: every translated voice item "plays" for 1.2 s
    side.played = 0;
    side.audio = {
      sampleRate: 48000, state: "running", destination: {}, currentTime: 0,
      createMediaStreamSource: () => ({ connect() {}, disconnect() {} }),
      createScriptProcessor() { side.proc = { onaudioprocess: null, connect() {}, disconnect() {} }; return side.proc; },
      resume: () => Promise.resolve(), close: () => Promise.resolve(), addEventListener() {}, removeEventListener() {},
      decodeAudioData: async () => ({ duration: 1.2 }),
      createBuffer: (c, length, rate) => ({ length, duration: length / rate, copyToChannel() {}, getChannelData: () => new Float32Array(length) }),
      createBufferSource() {
        const s = { buffer: null, onended: null, connect() {}, start() { side.played += 1; clock.setTimer(() => s.onended && s.onended(), 1200); }, stop() { if (s.onended) s.onended(); } };
        return s;
      },
    };
    // ---- the page (visibility)
    const docHandlers = new Set();
    side.doc = { get visibilityState() { return side.hidden ? "hidden" : "visible"; }, get hidden() { return side.hidden; }, addEventListener: (t, f) => { if (t === "visibilitychange") docHandlers.add(f); }, removeEventListener: (t, f) => docHandlers.delete(f) };
    side.setHidden = (h) => { side.hidden = h; docHandlers.forEach((f) => f()); };
    side.nav = nav || { wakeLock: { request: async () => ({ release: async () => {}, addEventListener() {} }) } };
    side.engine = createTranscriptionEngine({
      role, appointmentId: APPT, config: { mode: terms ? "terms" : "notice", noticeVersion: "v1", thresholds: { unclearBelow: 0.4, lowBelow: 0.7 }, features: flagsOff ? {} : ALL_ON },
      http: side.http, socket: side.socket, loadSdk: async () => side.sdk, createAudioContext: () => side.audio,
      getLocalStream: () => ({ getAudioTracks: () => [{ addEventListener() {}, removeEventListener() {} }] }), getRemoteElements: () => side.elements,
      browserLanguages: browserLanguages || (role === "doctor" ? ["en-IN"] : ["hi-IN", "hi"]), profileCountry: "IN",
      now: clock.now, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: Math.random, doc: side.doc, nav: side.nav,
      log: (what, data) => { if (what === "[tr-diag] health") side.lastHealth = data; },
    });
    // every line of the other person this side got, the first time (live or backfilled), with when
    side.engine.subscribe((st) => {
      for (const e of st.transcript) if (e.who === "peer" && !side.peerSeen.has(e.id)) side.peerSeen.set(e.id, { at: clock.now(), backfilled: Boolean(e.backfilled), text: e.text, check: Boolean(e.check), hidden: side.hidden });
    });
    return side;
  }
  const liveRec = (side) => side.sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1);
  return { clock, store, sides, other, makeSide, liveRec };
}

export async function runSimSoak({ minutes = 10, flagsOff = false, quiet = false, debug = false, terms = false } = {}) {
  const { clock, store, sides, other, makeSide, liveRec } = createSimCall({ flagsOff, terms });
  sides.doctor = makeSide("doctor");
  sides.patient = makeSide("patient");

  for (const side of Object.values(sides)) { side.engine.unlockAudio(); await side.engine.start(); side.engine.setCallConnected(true); } // both are in the call (media connected)
  await settle();
  sides.doctor.engine.setReadLanguage("en");
  sides.patient.engine.setReadLanguage("hi");
  await clock.advance(1000);

  // trouble
  const troubled = []; // [from, to) windows when a side was not fully up (for the "clean" latencies)
  const markDown = (role, from, to) => troubled.push({ role, from, to });
  function socketDown(side, ms, { offline = false } = {}) {
    const start = clock.now();
    side.connected = false; side.inRoom = false; if (offline) side.online = false;
    side.receive("disconnect", offline ? "transport error" : "transport close");
    clock.setTimer(() => {
      side.connected = true; if (offline) side.online = true;
      side.receive("connect");
      clock.setTimer(() => {
        side.inRoom = true;
        side.engine.onRoomJoined();
        sides[other(side.role)].receive("peer-joined", {});
      }, 600);
    }, ms);
    markDown(side.role, start, start + ms + 3000);
  }
  const events = schedule(minutes);
  const counts = { drop: 0, offline: 0, token: 0, stuckTts: 0, background: 0 };
  for (const ev of events) {
    clock.setTimer(() => {
      const side = sides[ev.role];
      counts[ev.kind] += 1;
      if (ev.kind === "drop") socketDown(side, ev.ms);
      else if (ev.kind === "offline") socketDown(side, ev.ms, { offline: true });
      else if (ev.kind === "token") { const r = liveRec(side); if (r) r.fail("WebSocket upgrade failed: Authentication error (401). Please check subscription information and region name.", 1); }
      else if (ev.kind === "stuckTts") { side.stuckNext = true; }
      else if (ev.kind === "background") {
        side.setHidden(true); markDown(side.role, clock.now(), clock.now() + ev.ms + 3000);
        clock.setTimer(() => side.setHidden(false), ev.ms);
      }
    }, ev.at);
  }

  // the script: one sentence every 6 s, and the microphone is loud while it is said (the watchdog must NOT fire on a healthy call)
  const said = new Map(); // text -> { at, speaker }
  const total = Math.floor((minutes * 60000) / LINE_EVERY_MS);
  const memStart = [];
  const gc = () => { if (typeof global.gc === "function") global.gc(); };
  for (let n = 0; n < total; n++) {
    const line = scriptLine(n);
    const side = sides[line.speaker];
    const t0 = clock.now();
    // loud microphone while speaking (4096-sample chunks, every 100 ms)
    for (let k = 0; k < Math.round(line.durationMs / 100); k++) {
      if (side.proc && side.proc.onaudioprocess) side.proc.onaudioprocess({ inputBuffer: { getChannelData: () => Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 10) * 0.2) } });
      await clock.advance(100);
    }
    const rec = liveRec(side);
    // a background tab is paused: nothing is recognized while hidden (the real voice is heard instead)
    const unsure = terms && Math.floor(n / 2) % 4 === 3; // --terms: every 4th sentence of each person is unsure
    const offsetMs = rec ? Math.round(rec.audio.push.samples / 16) - line.durationMs - 200 : 0;
    if (rec && !side.hidden) { rec.finish(line.text, line.tr, { lang: line.lang, conf: unsure ? 0.55 : line.conf, durationMs: line.durationMs, ...(terms ? { offsetMs } : {}) }); said.set(line.text, { at: clock.now(), speaker: line.speaker }); }
    await clock.advance(Math.max(0, LINE_EVERY_MS - (clock.now() - t0)));
    if (n === Math.floor(total / 6)) { gc(); memStart.push(process.memoryUsage().heapUsed); }
    if (!quiet && n % 100 === 0 && n) process.stdout.write(`  ${Math.round((clock.now() - Date.parse("2026-12-21T17:00:00Z")) / 60000)} min simulated, ${n} lines\n`);
  }
  await clock.advance(70000); // let resends, backfills, uploads and the voice queue finish; one more health line
  gc();
  const memEnd = process.memoryUsage().heapUsed;
  const growthMb = memStart.length ? Math.round(((memEnd - memStart[0]) / 1048576) * 10) / 10 : null;

  const results = [];
  for (const role of ["doctor", "patient"]) {
    const side = sides[role], speaker = sides[other(role)];
    // compared by the sentence itself (every script sentence is unique), so the old behaviour (no caption ids) can be judged too
    const saved = store.filter((l) => l.role === other(role) && !(l.flags && l.flags.suspectedEcho)).map((l) => l.original);
    const delivered = [...new Set([...side.peerSeen.values()].map((v) => v.text))];
    const clean = [];
    for (const [, seen] of side.peerSeen) {
      if (seen.backfilled) continue;
      const s = said.get(seen.text);
      if (!s) continue;
      const bad = troubled.some((w) => (w.role === role || w.role === s.speaker) && s.at >= w.from - 2000 && s.at <= w.to);
      if (!bad) clean.push(seen.at - s.at);
    }
    const h = side.lastHealth || {};
    // expected voice items: every live line shown here while the tab was visible (backfilled lines are text only)
    // every live line is spoken, also one that arrives while this tab is in the background (if the browser lets it play; the 10 s
    // per-item timeout covers a browser that does not). Backfilled lines are text only.
    const liveShown = [...side.peerSeen.values()].filter((v) => !v.backfilled && !v.check).length;
    const skipped = Number(h.vTimeout || 0) + Number(h.vDrop || 0);
    const voice = { expected: liveShown, played: side.played, skippedOnPurpose: skipped };
    const r = judgeSide({ role, saved, delivered, cleanLatencies: clean, voice, memory: growthMb === null ? null : { growthMb } });
    r.voiceDetail = { queued: Number(h.vQ || 0), done: Number(h.vDone || 0), failed: Number(h.vFail || 0), waitingAtEnd: Number(h.vWait || 0), timedOut: Number(h.vTimeout || 0), dropped: Number(h.vDrop || 0), arrivedWhileHidden: [...side.peerSeen.values()].filter((v) => !v.backfilled && v.hidden).length };
    r.health = { capResent: h.capResent, capAcked: h.capAcked, capGaveUp: h.capGaveUp, capDup: h.capDup, capBack: h.capBack, vTimeout: h.vTimeout, vDrop: h.vDrop, wdRestart: h.wdRestart, wdResync: h.wdResync, tokGets: side.tokenGets };
    r.speakerTokenGets = speaker.tokenGets;
    results.push(r);
  }
  for (const side of Object.values(sides)) await side.engine.stop();
  const so = Object.fromEntries(Object.entries(sides).map(([k, sd]) => [k, { soTry: (sd.lastHealth || {}).soTry, soLate: (sd.lastHealth || {}).soLate, soDis: (sd.lastHealth || {}).soDis, chkLang: (sd.lastHealth || {}).chkLang, expLang: (sd.lastHealth || {}).expLang }]));
  return { terms, secondOpinions: so, ...(debug ? { store, peerSeen: Object.fromEntries(Object.entries(sides).map(([k, s]) => [k, [...s.peerSeen.entries()]])) } : {}), minutes, flagsOff, lines: total, events: counts, stuckTtsHit: { doctor: sides.doctor.stuck, patient: sides.patient.stuck }, savedLines: store.length, results, ok: results.every((r) => r.ok) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { // (`file://${path}` never matches on Windows)
  const minutes = Number(arg("--minutes", "10"));
  const started = Date.now();
  const report = await runSimSoak({ minutes, flagsOff: process.argv.includes("--flags-off"), terms: process.argv.includes("--terms") });
  report.computerSeconds = Math.round((Date.now() - started) / 1000);
  const out = arg("--json", null);
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log(report.ok ? "SOAK (simulated) PASS" : "SOAK (simulated) FAIL");
  process.exit(report.ok ? 0 : 1);
}
