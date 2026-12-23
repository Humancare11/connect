// Two people in one call, for tests: a doctor and a patient, each with a REAL engine (fake Azure SDK, fake audio, one shared fake clock)
// talking through a fake call server that behaves like the real one where it matters here:
//   • an event from someone who has not joined the room yet is refused (not_in_room), nothing is delivered
//   • joining the room sends "peer-joined" to the other person (if there) and to the joiner (if the other is there), at once, even if the
//     joiner's engine has not started yet and so is not listening
//   • lang-changed / caption / tr-status / tr-consent / lang-request go to the OTHER person only, with `from` added
//   • nothing is remembered: a message to a person who is not there is gone
import { createTranscriptionEngine } from "../../src/features/translation/engine.js";
import { createClock, settle } from "./fakeClock.mjs";
import { createFakeSdk } from "./fakeSdk.mjs";

export const APPT = "64b7f0c2a1b2c3d4e5f60718";
const CHUNK = 4096;
const RELAYED = ["lang-changed", "caption", "tr-status", "tr-consent", "lang-request"];

export const fakeAudio = () => {
  const ctx = {
    sampleRate: 48000, state: "running", destination: {}, sources: [], bufferSources: [], resumed: 0, proc: null, closed: false, decoded: 0, currentTime: 0, created: [],
    createMediaStreamSource() { const n = { connect() {}, disconnect() {} }; ctx.sources.push(n); return n; },
    createScriptProcessor() { ctx.proc = { onaudioprocess: null, connect() {}, disconnect() {} }; return ctx.proc; },
    resume() { ctx.resumed++; return Promise.resolve(); },
    close() { ctx.closed = true; ctx.state = "closed"; return Promise.resolve(); },
    addEventListener() {}, removeEventListener() {},
    decodeAudioData: async () => { ctx.decoded += 1; return { duration: 1 }; },
    createBuffer(channels, length, rate) { const b = { length, duration: length / rate, copyToChannel() {}, getChannelData: () => new Float32Array(length) }; ctx.created.push(b); return b; },
    createBufferSource() {
      const s = { buffer: null, started: false, stopped: false, onended: null, connect() {}, start() { s.started = true; }, stop() { s.stopped = true; if (s.onended) s.onended(); } };
      ctx.bufferSources.push(s);
      return s;
    },
  };
  return ctx;
};
const fakeStream = () => ({ getAudioTracks: () => [{ addEventListener() {}, removeEventListener() {} }] });
const element = () => { let v = 1; return { get volume() { return v; }, set volume(x) { v = x; }, muted: false }; };
export const feedAudio = (audio, n = 1) => { for (let i = 0; i < n; i++) audio.proc.onaudioprocess({ inputBuffer: { getChannelData: () => Float32Array.from({ length: CHUNK }, (_, k) => Math.sin(k / 10) * 0.2) } }); };

export function createTermsCall({ config = {}, browserLanguages = {}, profileCountry = {} } = {}) {
  const clock = createClock(Date.parse("2026-12-06T10:00:00Z"));
  const inRoom = { doctor: false, patient: false };
  const wire = []; // everything a person sent: { from, event, payload, delivered, refused }
  const sides = {};
  const other = (role) => (role === "doctor" ? "patient" : "doctor");

  function makeSocket(role) {
    const handlers = new Map();
    return {
      emit(event, payload) {
        const rec = { from: role, event, payload, delivered: false, refused: null };
        wire.push(rec);
        if (!RELAYED.includes(event)) return;
        if (!inRoom[role]) { rec.refused = "not_in_room"; return; }
        const peer = sides[other(role)];
        if (!peer || !inRoom[other(role)]) return; // nobody there: the message is gone
        rec.delivered = true;
        peer.socket.receive(event, { ...payload, from: role });
      },
      on(event, fn) { (handlers.get(event) || handlers.set(event, new Set()).get(event)).add(fn); },
      off(event, fn) { handlers.get(event)?.delete(fn); },
      receive(event, payload) { [...(handlers.get(event) || [])].forEach((fn) => fn(payload)); },
      listening: (event) => (handlers.get(event) || new Set()).size,
    };
  }

  // A new browser page for this person (a fresh engine, nothing remembered), not yet in the room and not started.
  function open(role, over = {}) {
    const sdk = createFakeSdk();
    const socket = makeSocket(role);
    const audio = fakeAudio();
    const calls = { posts: [], gets: [], items: [], notices: [], closePosts: [] };
    const script = over.transcriptScript || [];
    const http = {
      async postOnClose(url, body) {
        calls.closePosts.push({ url, body });
        calls.items.push(...body.items);
        return { data: { accepted: body.items.length, duplicates: 0, rejected: [] } };
      },
      async post(url, body) {
        calls.posts.push({ url, body });
        if (url.endsWith("/transcript-notice")) { calls.notices.push(body); return { data: { recorded: true } }; }
        const step = script.length ? script.shift() : null;
        if (step instanceof Error) throw step;
        calls.items.push(...body.items);
        return { data: { accepted: body.items.length, duplicates: 0, rejected: [] } };
      },
      async get(url, options) {
        calls.gets.push({ url, options });
        return { data: { token: `tok-${role}-${calls.gets.length}`, region: "eastus", expiresInSeconds: 600 } };
      },
    };
    const elements = [element()];
    const logs = []; // [tr-diag] lines (codes and numbers only)
    const engine = createTranscriptionEngine({
      role, appointmentId: APPT,
      config: { mode: "terms", noticeVersion: "v1", thresholds: { unclearBelow: 0.4, lowBelow: 0.7 }, ...config, ...(over.config || {}) },
      http, socket, loadSdk: async () => sdk, createAudioContext: () => audio, getLocalStream: () => fakeStream(), getRemoteElements: () => elements,
      browserLanguages: browserLanguages[role] || ["en-IN", "hi"], profileCountry: profileCountry[role] ?? "IN",
      now: clock.now, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, doc: over.doc || null,
      log: (what, data) => logs.push([what, data]),
    });
    const side = { role, engine, sdk, socket, audio, calls, elements, logs, rec: () => sdk.log.recognizers.at(-1), state: () => engine.getState() };
    sides[role] = side;
    return side;
  }

  // The server side of a person joining the room (what "peer-joined" does is the point of this fake).
  function join(role) {
    inRoom[role] = true;
    const peer = sides[other(role)];
    if (peer && inRoom[other(role)]) {
      peer.socket.receive("peer-joined", { name: role });
      sides[role].socket.receive("peer-joined", { name: other(role) });
    }
  }
  function leave(role) { inRoom[role] = false; }

  async function begin(role, over) { // open + join + start, like the call screen does once the call is connected
    const side = open(role, over);
    join(role);
    side.engine.unlockAudio();
    await side.engine.start();
    await settle();
    return side;
  }
  // The page is reloaded: the old engine just disappears (its socket is gone), a new page joins and starts.
  async function reload(role, over) {
    const old = sides[role];
    leave(role);
    if (old) { try { await old.engine.stop(); } catch { /* gone */ } }
    return begin(role, over);
  }
  // A speaker's final sentence. tr = { en: "...", hi: "..." } (what Azure would translate to).
  async function say(role, text, tr, extra = {}) {
    const side = sides[role];
    feedAudio(side.audio, 2);
    side.rec().finish(text, tr, { lang: "en-IN", conf: 0.9, durationMs: 2000, ...extra });
    await settle();
  }

  return { clock, sides, wire, open, join, leave, begin, reload, say, advance: (ms) => clock.advance(ms), sent: (role, event) => wire.filter((w) => w.from === role && w.event === event) };
}
