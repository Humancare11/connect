// A whole engine for one side of a call, with the SDK, socket, HTTP, audio, page and clock faked. Shared by the newer engine tests.
import assert from "node:assert/strict";
import { createTranscriptionEngine } from "../../src/features/translation/engine.js";
import { createClock, settle } from "./fakeClock.mjs";
import { createFakeSdk } from "./fakeSdk.mjs";

export const APPT = "64b7f0c2a1b2c3d4e5f60718";
export const DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
export const ANDROID_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";

export function fakeSocket() {
  const handlers = new Map();
  return {
    emitted: [], connected: true,
    emit(e, p) { this.emitted.push([e, p]); },
    on(e, fn) { (handlers.get(e) || handlers.set(e, new Set()).get(e)).add(fn); },
    off(e, fn) { handlers.get(e)?.delete(fn); },
    receive(e, p) { [...(handlers.get(e) || [])].forEach((fn) => fn(p)); },
  };
}
export function fakeAudio() {
  const ctx = {
    sampleRate: 48000, state: "running", destination: {}, bufferSources: [],
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; },
    createScriptProcessor() { ctx.proc = { onaudioprocess: null, connect() {}, disconnect() {} }; return ctx.proc; },
    resume() { return Promise.resolve(); }, addEventListener() {}, removeEventListener() {},
    decodeAudioData: async () => ({ duration: 1 }),
    createBuffer: (c, length, rate) => ({ length, duration: length / rate, copyToChannel() {}, getChannelData: () => new Float32Array(length) }),
    createBufferSource() { const s = { onended: null, started: false, connect() {}, start() { s.started = true; }, stop() { if (s.onended) s.onended(); }, finish() { if (s.onended) s.onended(); } }; ctx.bufferSources.push(s); return s; },
  };
  return ctx;
}
export function fakeDoc() {
  const listeners = new Set();
  return { visibilityState: "visible", hidden: false, addEventListener(t, f) { if (t === "visibilitychange") listeners.add(f); }, removeEventListener(t, f) { listeners.delete(f); },
    go(state) { this.visibilityState = state; this.hidden = state === "hidden"; [...listeners].forEach((f) => f()); } };
}
export const iosElement = () => { let m = false; return { get volume() { return 1; }, set volume(_) {}, get muted() { return m; }, set muted(v) { m = v; } }; };

// over: { features, role, ua, doc, slowTimers (ms: every timer is held back at least this long, like a hidden tab), tokenGet, httpGet, sdk }
export async function startSide(over = {}) {
  const clock = createClock(Date.parse("2026-12-22T10:00:00Z"));
  const sdk = over.sdk || createFakeSdk();
  const socket = fakeSocket();
  const audio = fakeAudio();
  const els = [iosElement()];
  const peer = { level: 0 };
  const logs = [];
  const posts = [];
  const doc = over.doc || fakeDoc();
  const nav = { userAgent: over.ua || DESKTOP_UA, maxTouchPoints: 0, wakeLock: { request: async () => ({ release: async () => {}, addEventListener() {} }) } };
  let tokenGets = 0;
  const http = {
    async post(url, body) { posts.push({ url, body }); if (url.endsWith("/transcript-notice")) return { data: { recorded: true } }; return { data: { accepted: (body.items || []).length, duplicates: 0, rejected: [] } }; },
    async get(url, options) {
      if (over.httpGet) { const r = await over.httpGet(url, options); if (r !== undefined) return r; }
      tokenGets += 1; return { data: { token: "tok-" + tokenGets, region: "eastus", expiresInSeconds: 600 } };
    },
  };
  const slow = over.slowTimers || 0;
  const engine = createTranscriptionEngine({
    role: over.role || "patient", appointmentId: APPT, config: { mode: "notice", noticeVersion: "v1", thresholds: { unclearBelow: 0.4, lowBelow: 0.7 }, features: over.features || {} },
    http, socket, loadSdk: async () => sdk, createAudioContext: () => audio, getLocalStream: () => ({ getAudioTracks: () => [{ addEventListener() {}, removeEventListener() {} }] }),
    getRemoteElements: () => els, browserLanguages: over.browserLanguages || ["de-DE"], profileCountry: "DE", getPeerLevel: () => peer.level,
    now: clock.now, nowPerf: clock.perf, setTimer: slow ? (fn, ms) => clock.setTimer(fn, Math.max(ms, slow)) : clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, doc, nav,
    log: (what, data) => logs.push([what, data]),
  });
  engine.unlockAudio();
  await engine.start();
  await settle();
  const feed = () => { if (audio.proc && audio.proc.onaudioprocess) audio.proc.onaudioprocess({ inputBuffer: { getChannelData: () => Float32Array.from({ length: 4096 }, (_, k) => Math.sin(k / 10) * 0.2) } }); };
  const t = {
    engine, clock, sdk, socket, audio, els, peer, logs, posts, doc, nav, st: () => engine.getState(), rec: () => sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1),
    muted: () => els[0].muted,
    sent: (e) => socket.emitted.filter(([n]) => n === e).map(([, p]) => p),
    status: (status) => socket.receive("tr-status", { appointmentId: APPT, status, from: "doctor" }),
    caption: (extra = {}) => socket.receive("caption", { appointmentId: APPT, from: "doctor", id: "d" + Math.random().toString(36).slice(2, 10) + "-1", final: true, text: "How are you", srcLang: "en-US", conf: 0.9, tr: { de: "Wie geht es Ihnen" }, at: 1, ...extra }),
    feed,
    // time passes with the microphone delivering audio (a chunk every 100 ms), or not
    talk: async (ms) => { for (let k = 0; k < ms / 100; k++) { feed(); await clock.advance(100); } },
    tick: (ms = 500) => clock.advance(ms),
    health: async () => { await clock.advance(60000); return logs.filter(([w]) => w === "[tr-diag] health").map(([, d]) => d).at(-1); },
    lastHealth: () => logs.filter(([w]) => w === "[tr-diag] health").map(([, d]) => d).at(-1),
    diag: (what) => logs.filter(([w]) => w === `[tr-diag] ${what}`).map(([, d]) => d),
  };
  return t;
}
// The listener picked German, the other person (doctor) hears English: the real voice is muted, the translated voice speaks.
export async function translatingSide(over = {}) {
  const t = await startSide(over);
  t.engine.setReadLanguage("de");
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "en", from: "doctor" });
  await t.clock.advance(500);
  assert.equal(t.muted(), true);
  return t;
}
