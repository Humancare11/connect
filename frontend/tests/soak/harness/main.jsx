/* eslint-disable */
// One side of a call for the two-browser soak: the REAL hook, engine, overlay and transcript panel; a real socket.io connection to the soak
// server (soakServer.mjs: rooms, relay, "not_in_room" until the re-join); HTTP to the soak server's API; the microphone is Chrome's fake
// device playing a WAV (makeSoakWav.mjs). Mock mode: the Azure SDK is the fake one (the runner makes it "hear" the script); --azure: the
// real SDK. window.__soak is what the runner reads and drives. Nothing here holds a key or any real person's data.
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import { useTranscription } from "../../../src/features/translation/useTranscription.js";
import TranscriptPanel from "../../../src/features/translation/TranscriptPanel.jsx";
import TranscriptionOverlay from "../../../src/features/translation/TranscriptionOverlay.jsx";
import TranscriptionBoundary from "../../../src/features/translation/TranscriptionBoundary.jsx";
import * as speechSdk from "microsoft-cognitiveservices-speech-sdk";

const params = new URLSearchParams(location.search);
const role = params.get("role") === "doctor" ? "doctor" : "patient";
const appointmentId = params.get("appt");
const readLang = params.get("read") || (role === "doctor" ? "en" : "hi");
const ALL_ON = { reliableCaptions: true, backfill: true, tokenEarlyRefresh: true, tokenRetry: true, voiceTimeout: true, wakeLock: true, backgroundPause: true, watchdog: true, stickyLanguage: true, phraseList: true, doseSafety: true, hinglish: true, muteFlush: true, ttsKeepWarm: true, steadyRealVoice: true, desktopBackground: true, targetCheck: true, peerGoneStop: true, expectedLanguage: true, secondOpinion: true, wrongLanguageCheck: true, lineMatch: true, quietSpeech: true, voiceClarity: true };

const soak = (window.__soak = { role, sentFinals: {}, gotFinals: {}, peerSeen: {}, voiceStarts: 0, health: null, errors: [], hidden: false });
window.addEventListener("error", (e) => soak.errors.push(String(e.message).slice(0, 200)));

// ---- the translated voice: count every sound that starts playing
const RealStart = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...a) { soak.voiceStarts += 1; return RealStart.apply(this, a); };

// ---- the fake SDK's voice: a real, playable sound (1.2 s, 24 kHz 16-bit mono WAV). Its default answer is 8 empty bytes, which a real browser
// refuses to decode, so every sentence would count as a failed voice.
function spokenWav(seconds = 1.2, rate = 24000) {
  const samples = Math.round(seconds * rate), v = new DataView(new ArrayBuffer(44 + samples * 2));
  const tag = (at, text) => [...text].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); v.setUint32(4, 36 + samples * 2, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) v.setInt16(44 + i * 2, Math.round(3000 * Math.sin((2 * Math.PI * 220 * i) / rate)), true);
  return v.buffer;
}
if (window.__sdk) window.__sdk.log.synthPieces = () => [spokenWav()];

// ---- page visibility (the runner hides and shows the tab)
let hiddenNow = false;
Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hiddenNow ? "hidden" : "visible") });
Object.defineProperty(document, "hidden", { configurable: true, get: () => hiddenNow });
soak.setHidden = (h) => { hiddenNow = Boolean(h); soak.hidden = hiddenNow; document.dispatchEvent(new Event("visibilitychange")); };

// ---- a stuck voice item: the next synthesis never answers (works with the fake and the real SDK)
soak.stickNextVoice = () => {
  const proto = speechSdk.SpeechSynthesizer && speechSdk.SpeechSynthesizer.prototype;
  const target = window.__sdk ? window.__sdk.log.synths.at(-1) : proto;
  if (!target) return false;
  const real = target.speakSsmlAsync;
  target.speakSsmlAsync = function () { target.speakSsmlAsync = real; soak.stuckVoice = (soak.stuckVoice || 0) + 1; /* never answers */ };
  return true;
};

// ---- the call socket (socket.io to the soak server)
const socket = io(params.get("io"), { query: { role }, transports: ["websocket"], reconnectionDelay: 300, reconnectionDelayMax: 1000 });
const realEmit = socket.emit.bind(socket);
socket.emit = (event, payload, ...rest) => {
  if (event === "caption" && payload && payload.final && payload.id && !soak.sentFinals[payload.id]) soak.sentFinals[payload.id] = { at: Date.now(), text: String(payload.text || "") };
  return realEmit(event, payload, ...rest);
};
socket.on("caption", (m) => { if (m && m.final && m.id && !soak.gotFinals[m.id]) soak.gotFinals[m.id] = Date.now(); });
let actionsRef = null;
socket.on("connect", () => realEmit("soak-join"));
socket.on("soak-room-joined", () => { soak.joinedAt = Date.now(); if (actionsRef) actionsRef.onRoomJoined(); });
// the runner drops the socket for ms (socket.io reconnects by itself when we connect again)
soak.socketDown = (ms) => { socket.disconnect(); setTimeout(() => socket.connect(), ms); };

// ---- HTTP to the soak server's API
const http = {
  async get(url, options = {}) {
    const q = new URLSearchParams({ ...(options.params || {}), role });
    const res = await fetch(`/soak-api${url.replace(/^\/api/, "")}?${q}`);
    if (!res.ok) throw Object.assign(new Error("HTTP " + res.status), { response: { status: res.status, data: await res.json().catch(() => ({})), headers: { "retry-after": res.headers.get("retry-after") } } });
    return { data: await res.json() };
  },
  async post(url, body) {
    const res = await fetch(`/soak-api${url.replace(/^\/api/, "")}?role=${role}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw Object.assign(new Error("HTTP " + res.status), { response: { status: res.status, data: {} } });
    return { data: await res.json() };
  },
};
http.postOnClose = http.post;

// the engine's health line (numbers only) is logged with console.info("[tr-diag] health", {...}): keep the latest
const realInfo = console.info.bind(console);
console.info = (what, data, ...rest) => { if (what === "[tr-diag] health" && data && typeof data === "object") soak.health = { ...data }; return realInfo(what, data, ...rest); };

function App() {
  const localRef = useRef(null);
  const [ready, setReady] = useState(false);
  const config = useMemo(() => ({ mode: "notice", noticeVersion: "v1", features: params.get("flags") === "off" ? {} : ALL_ON }), []);
  const tr = useTranscription({
    active: true, role, appointmentId, config, http, socket,
    getLocalStream: () => localRef.current, getRemoteElements: () => [],
    browserLanguages: role === "doctor" ? ["en-IN"] : ["hi-IN", "hi"], profileCountry: "IN",
  });
  actionsRef = tr.actions;
  soak.state = () => tr.state;
  // every line of the other person this side has, the first time (live or backfilled)
  for (const e of tr.state.transcript || []) if (e.who === "peer" && !soak.peerSeen[e.id]) soak.peerSeen[e.id] = { at: Date.now(), backfilled: Boolean(e.backfilled), text: e.text, check: Boolean(e.check), hidden: hiddenNow };
  useEffect(() => { navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { localRef.current = s; setReady(true); }).catch((e) => soak.errors.push("mic: " + e.message)); }, []);
  useEffect(() => {
    if (!(tr.active && ready)) return;
    tr.actions.unlockAudio && tr.actions.unlockAudio();
    tr.actions.start();
    tr.actions.setCallConnected && tr.actions.setCallConnected(true); // both are in the call
    setTimeout(() => { tr.actions.setReadLanguage && tr.actions.setReadLanguage(readLang); soak.started = true; }, 300);
  }, [tr.active, ready]);
  return (
    <div className="stage">
      <div id="role" style={{ position: "absolute", right: 8, top: 8 }}>{role}</div>
      <TranscriptionBoundary phase={tr.state.phase}>
        <TranscriptionOverlay state={tr.state} actions={tr.actions} role={role} ownLanguageCode={readLang} />
      </TranscriptionBoundary>
      <TranscriptPanel open onClose={() => {}} state={tr.state} />
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
