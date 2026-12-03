// The opt-in rules, with two controllers (the doctor's and the patient's) talking through a fake call socket, fake engines and a fake server.
// Run: node --test tests/transcriptionConsent.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createConsentController, CONSENT_VERSION } from "../src/features/translation/consentController.js";

const APPT = "64b7f0c2a1b2c3d4e5f60718";
const idle = { phase: "off", readLang: "none", speakLang: "none", subtitlesEnabled: true, voiceEnabled: true, muted: false, subtitle: null, transcript: [] };
const settle = () => new Promise((resolve) => setImmediate(resolve));

function fakeEngine(log, name) {
  const listeners = new Set();
  let state = { ...idle, phase: "idle" };
  const calls = [];
  const engine = {
    name,
    calls,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    getState: () => state,
    async start() { calls.push("start"); log.push(`${name}:start`); state = { ...state, phase: "running" }; listeners.forEach((f) => f()); },
    async stop() { calls.push("stop"); log.push(`${name}:stop`); state = { ...state, phase: "stopped" }; listeners.forEach((f) => f()); },
    flushOnLeave: async () => null,
    unlockAudio() { calls.push("unlock"); },
    setReadLanguage(c) { calls.push(`read:${c}`); },
    setSpeakLanguage(c) { calls.push(`speak:${c}`); },
    setMyLanguage(c) { calls.push(`my:${c}`); },
    setSubtitlesEnabled(v) { calls.push(`subs:${v}`); },
    setVoiceEnabled(v) { calls.push(`voice:${v}`); },
    setMuted(v) { calls.push(`muted:${v}`); },
    setCallConnected(v) { calls.push(`connected:${v}`); },
    swapMicStream() { calls.push("swap"); },
    dismissHint() {},
    onPeerJoined() { calls.push("peerJoined"); },
    onSocketReconnected() {},
  };
  return engine;
}

// Two people, one socket between them. A message goes to the other person's handlers at once; `messages` is everything sent.
function call(over = {}) {
  const log = [];
  const messages = [];
  const handlers = { doctor: new Map(), patient: new Map() };
  const sock = (me, other) => ({
    emit(event, payload) { messages.push([me, event, payload]); (handlers[other].get(event) || []).slice().forEach((fn) => fn({ ...payload })); },
    on(event, fn) { (handlers[me].get(event) || handlers[me].set(event, []).get(event)).push(fn); },
    off(event, fn) { handlers[me].set(event, (handlers[me].get(event) || []).filter((f) => f !== fn)); },
    join() { (handlers[me].get("peer-joined") || []).slice().forEach((fn) => fn({})); },
  });
  const side = (me, other) => {
    const posts = [];
    const engines = [];
    const http = {
      async post(url, body) {
        posts.push({ url, body });
        if (over.failPosts && over.failPosts(me, body)) { const e = new Error("down"); e.response = { status: 500 }; throw e; }
        return { data: {} };
      },
    };
    const controller = createConsentController({
      createEngine: () => { const e = fakeEngine(log, `${me}#${engines.length + 1}`); engines.push(e); return e; },
      createAudioContext: () => ({ resume: () => Promise.resolve(), close: () => Promise.resolve() }),
      socket: sock(me, other), http, appointmentId: APPT, idleState: idle, defaultSpeakLang: over.defaultSpeakLang,
      setTimer: (fn) => { queueMicrotask(fn); return 0; }, clearTimer: () => {},
    });
    // "Your language" is required before Yes. These older tests are about the opt-in rules, so their Yes brings a language along, unless a test asks otherwise.
    const rawConsent = controller.setConsent;
    controller.setConsent = (answer) => { if (answer === "yes" && !over.noLanguage && !over.defaultSpeakLang && controller.getState().speakLang === "none") controller.setMyLanguage("hi"); return rawConsent(answer); };
    return { controller, posts, engines, status: () => controller.getState().consent.status, state: () => controller.getState() };
  };
  return { doctor: side("doctor", "patient"), patient: side("patient", "doctor"), log, messages, handlers };
}

const both = async (c) => { await c.doctor.controller.start(); await c.patient.controller.start(); await settle(); };

test("before anyone has said yes there is no engine at all: no microphone pipeline, no speech SDK, no token, no upload", async () => {
  const c = call();
  await both(c);
  assert.equal(c.doctor.status(), "ask");
  assert.equal(c.patient.status(), "ask");
  assert.equal(c.doctor.engines.length + c.patient.engines.length, 0);
  assert.equal(c.doctor.posts.length + c.patient.posts.length, 0, "nothing sent to the server either");
});

test("the question appears only when the other side has answered the handshake (an app that does not know consent never gets one)", async () => {
  const c = call();
  await c.doctor.controller.start();
  await settle();
  assert.equal(c.doctor.status(), "hidden", "the patient's browser has not answered");
  assert.equal(c.doctor.state().consent.status === "hidden", true);
  await c.patient.controller.start();
  await settle();
  assert.equal(c.doctor.status(), "ask", "now it has");
  assert.equal(c.patient.status(), "ask");
});

test("one yes is not enough; both yes starts both engines, and the yes is saved on the booking first, with the wording version", async () => {
  const c = call();
  await both(c);
  await c.patient.controller.setConsent("yes");
  assert.equal(c.patient.posts[0].url, `/api/appointments/${APPT}/transcript-notice`);
  assert.equal(c.patient.posts[0].body.consent, "accepted");
  assert.equal(c.patient.posts[0].body.version, CONSENT_VERSION);
  assert.ok(c.messages.findIndex(([, , p]) => p.answer === "yes") > -1, "told to the other person");
  assert.equal(c.patient.status(), "waiting");
  assert.equal(c.doctor.status(), "ask", "the doctor is still asked: nobody can turn it on for them");
  assert.equal(c.doctor.engines.length + c.patient.engines.length, 0);
  await c.doctor.controller.setConsent("yes");
  await settle();
  assert.equal(c.doctor.engines.length, 1);
  assert.equal(c.patient.engines.length, 1);
  assert.equal(c.doctor.status(), "on");
  assert.equal(c.patient.status(), "on");
  assert.ok(c.doctor.engines[0].calls.includes("start") && c.patient.engines[0].calls.includes("start"), "both engines were started");
});

test("the answer is saved BEFORE it is told to the other person; if it cannot be saved nothing starts and the person can try again", async () => {
  let failing = true;
  const c = call({ failPosts: (me) => me === "patient" && failing });
  await both(c);
  await c.patient.controller.setConsent("yes");
  assert.equal(c.patient.status(), "ask");
  assert.match(c.patient.state().consent.note, /Could not save/);
  assert.equal(c.messages.some(([, , p]) => p.answer === "yes"), false, "no yes was announced");
  assert.equal(c.patient.posts.length, 3, "tried 3 times");
  failing = false;
  await c.patient.controller.setConsent("yes");
  assert.equal(c.patient.status(), "waiting");
});

test("either person saying No (or turning it off) stops it for both at once, the audio and recognizer are released, and the No is saved", async () => {
  const c = call();
  await both(c);
  await c.doctor.controller.setConsent("yes");
  await c.patient.controller.setConsent("yes");
  await settle();
  assert.equal(c.doctor.status(), "on");
  await c.patient.controller.setConsent("no");
  await settle();
  assert.equal(c.patient.status(), "off");
  assert.equal(c.doctor.status(), "off", "stopped for the doctor too");
  assert.match(c.doctor.state().consent.note, /turned off/);
  assert.deepEqual(c.doctor.engines[0].calls.includes("stop"), true);
  assert.deepEqual(c.patient.engines[0].calls.includes("stop"), true);
  assert.equal(c.patient.posts.at(-1).body.consent, "declined");
  assert.equal(c.doctor.state().phase, "idle", "no engine is running any more");
});

test("it can be turned on again, but only with a fresh yes from each person (a new engine each time)", async () => {
  const c = call();
  await both(c);
  await c.doctor.controller.setConsent("yes");
  await c.patient.controller.setConsent("yes");
  await settle();
  await c.patient.controller.setConsent("no");
  await settle();
  assert.equal(c.doctor.status(), "off");
  await c.doctor.controller.setConsent("yes"); // the doctor asks again
  await settle();
  assert.equal(c.doctor.status(), "waiting");
  assert.equal(c.patient.status(), "ask", "the patient is asked again, not switched on");
  assert.equal(c.doctor.engines.length, 1, "nothing restarted yet");
  await c.patient.controller.setConsent("yes");
  await settle();
  assert.equal(c.doctor.engines.length, 2);
  assert.equal(c.patient.engines.length, 2);
  assert.equal(c.doctor.status(), "on");
});

test("the other person's page restarting stops it until they say yes again", async () => {
  const c = call();
  await both(c);
  await c.doctor.controller.setConsent("yes");
  await c.patient.controller.setConsent("yes");
  await settle();
  // the patient reloads: a new controller starts at "not answered"
  const fresh = call();
  void fresh;
  c.handlers.doctor.get("tr-consent").slice().forEach((fn) => fn({ appointmentId: APPT, answer: "pending" }));
  await settle();
  assert.equal(c.doctor.status(), "waiting");
  assert.equal(c.doctor.engines[0].calls.includes("stop"), true);
  c.handlers.doctor.get("tr-consent").slice().forEach((fn) => fn({ appointmentId: APPT, answer: "yes" }));
  await settle();
  assert.equal(c.doctor.status(), "on");
  assert.equal(c.doctor.engines.length, 2);
});

test("an app that never answers (the Android app) leaves it off: no question, no engine", async () => {
  const c = call();
  await c.doctor.controller.start();
  c.doctor.controller.getState();
  await settle();
  await c.doctor.controller.setConsent("yes").catch(() => {});
  assert.equal(c.doctor.engines.length, 0);
  assert.notEqual(c.doctor.status(), "on");
});

test("two people who have not answered never start a message loop", async () => {
  const c = call();
  await both(c);
  await settle();
  assert.ok(c.messages.length <= 4, `${c.messages.length} messages`);
});

test("what the person chose before (language, subtitles, mute, connected) goes into each new engine; the call end stops everything", async () => {
  const c = call();
  await both(c);
  c.patient.controller.setSpeakLanguage("es"); // speaking and hearing differ (the advanced option): both are passed on as they are
  c.patient.controller.setReadLanguage("hi");
  c.patient.controller.setMuted(true);
  c.patient.controller.setCallConnected(true);
  assert.equal(c.patient.state().readLang, "hi", "shown even while there is no engine");
  await c.doctor.controller.setConsent("yes");
  await c.patient.controller.setConsent("yes");
  await settle();
  const calls = c.patient.engines[0].calls;
  for (const expected of ["read:hi", "speak:es", "muted:true", "connected:true", "subs:true", "voice:true"]) assert.ok(calls.includes(expected), expected);
  await c.patient.controller.stop();
  assert.equal(calls.includes("stop"), true);
  assert.equal(c.patient.status(), "hidden");
});

test("the consent question carries 'Your language': preselected only from the profile; a yes without a tap uses it, a tap on another one wins; one choice is both speaking and hearing", async () => {
  const c = call({ defaultSpeakLang: "hi" });
  await both(c);
  assert.equal(c.patient.state().consent.speakDefault, "hi", "the screen preselects it");
  assert.equal(c.doctor.state().consent.speakDefault, "hi");
  await c.patient.controller.setConsent("yes"); // one tap: the preselected language
  await c.doctor.controller.setMyLanguage("en"); // the doctor picks English instead, then says yes
  assert.equal(c.doctor.state().speakLang, "en", "shown as chosen before any engine exists");
  assert.equal(c.doctor.state().readLang, "en", "the same choice is what they hear");
  await c.doctor.controller.setConsent("yes");
  await settle();
  assert.ok(c.patient.engines[0].calls.includes("my:hi"), "the engine starts with the preselected language, for speaking and hearing");
  assert.ok(c.doctor.engines[0].calls.includes("my:en"), "and with the tapped one");
  assert.ok(!c.doctor.engines[0].calls.includes("my:hi"));
});

test("saying No does not need a language", async () => {
  const c = call({ defaultSpeakLang: "hi" });
  await both(c);
  await c.patient.controller.setConsent("no");
  assert.equal(c.patient.status(), "off");
  assert.equal(c.patient.engines.length, 0);
});

test("no language is guessed: without a profile language nothing is preselected and Yes is refused until a language is chosen", async () => {
  const c = call({ noLanguage: true });
  await both(c);
  assert.equal(c.patient.state().consent.speakDefault, "", "nothing preselected");
  await c.patient.controller.setConsent("yes");
  assert.equal(c.patient.status(), "ask", "still asking");
  assert.match(c.patient.state().consent.note, /Choose your language/);
  assert.equal(c.patient.posts.length, 0, "nothing was saved or sent");
  c.patient.controller.setMyLanguage("hi");
  await c.patient.controller.setConsent("yes");
  assert.equal(c.patient.status(), "waiting");
  assert.equal(c.patient.state().consent.note, "");
});
