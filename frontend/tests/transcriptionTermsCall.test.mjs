// Two real engines (doctor + patient) in one call through a fake server that, like the real one, remembers nothing and refuses events from
// someone who has not joined the room. What the LISTENER picks must always reach the SPEAKER's browser, however the two joined:
// the bug of the dad57bda test ("Patient: not chosen yet", the doctor's speech never reached the patient).
// Run: node --test tests/transcriptionTermsCall.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTermsCall } from "./helpers/termsCall.mjs";

setEnabledLanguages(["en", "hi", "es"]);

const HI = "आपको कैसा लग रहा है?";
const EN = "How are you feeling?";
const SPOKEN = "How are you feeling today";

const lastLang = (call, role) => call.sent(role, "lang-changed").at(-1)?.payload.lang;
const spoken = (side) => side.sdk.log.synths.flatMap((s) => s.requests).join("\n");

async function doctorSpeaksAndPatientHears(call) {
  await call.say("doctor", SPOKEN, { en: EN, hi: HI });
  await call.advance(3000);
  const patient = call.sides.patient;
  const sub = patient.state().subtitle;
  return { sub, voice: spoken(patient) };
}

test("a language picked BEFORE the engine starts is not wiped by start()", async () => {
  const call = createTermsCall();
  const p = call.open("patient");
  p.engine.setReadLanguage("hi"); // the person picked before the engine was up (consent flow, or a quick tap)
  call.join("patient");
  p.engine.unlockAudio();
  await p.engine.start();
  assert.equal(lastLang(call, "patient"), "hi", "the last thing announced must still be Hindi");
  assert.equal(p.state().readLang, "hi");
});

test("listener picks Hindi first, the speaker joins LATE: the speaker learns it and the listener gets subtitle + voice", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  patient.engine.setReadLanguage("hi");
  await call.advance(100);
  const doctor = await call.begin("doctor"); // joins after the pick; its engine starts after the room's peer-joined was sent
  await call.advance(100);
  assert.equal(doctor.state().peerReadLang, "hi", "the doctor's browser must know what the patient hears");
  assert.ok(doctor.rec().targetLanguages.includes("hi"), "and translate into it");
  const { sub, voice } = await doctorSpeaksAndPatientHears(call);
  assert.ok(sub && sub.text === HI, "the patient sees the Hindi subtitle");
  assert.ok(voice.includes(HI), "and hears the Hindi translation spoken");
});

test("the speaker RELOADS the page in the middle of the call: it asks again and learns the listener's language", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor1 = await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  await call.advance(100);
  assert.equal(doctor1.state().peerReadLang, "hi");
  const doctor2 = await call.reload("doctor"); // a brand-new page: knows nothing
  await call.advance(100);
  assert.equal(doctor2.state().peerReadLang, "hi", "asked the patient and was answered");
  assert.ok(doctor2.rec().targetLanguages.includes("hi"));
  const { sub, voice } = await doctorSpeaksAndPatientHears(call);
  assert.ok(sub && sub.text === HI);
  assert.ok(voice.includes(HI));
});

test("the LISTENER reloads: what it picked is gone (a new page), and the speaker is told so instead of keeping the old pick", async () => {
  const call = createTermsCall();
  const patient1 = await call.begin("patient");
  const doctor = await call.begin("doctor");
  patient1.engine.setReadLanguage("hi");
  await call.advance(100);
  assert.equal(doctor.state().peerReadLang, "hi");
  const patient2 = await call.reload("patient");
  await call.advance(100);
  assert.equal(patient2.state().readLang, "none");
  assert.equal(doctor.state().peerReadLang, "none", "the doctor no longer translates for a pick that no longer exists");
  assert.deepEqual(doctor.rec().targetLanguages, ["en"]);
});

test("the speaker's connection drops and comes back: a pick made meanwhile reaches it", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  await call.advance(5000);
  call.leave("doctor"); // the doctor's socket dropped
  patient.engine.setReadLanguage("es"); // lost: nobody is there
  await call.advance(5000);
  assert.equal(doctor.state().peerReadLang, "hi");
  call.join("doctor"); // reconnected: the room join is confirmed again
  doctor.engine.onSocketReconnected();
  await call.advance(100);
  assert.equal(doctor.state().peerReadLang, "es");
  assert.ok(doctor.rec().targetLanguages.includes("es") && !doctor.rec().targetLanguages.includes("hi"));
});

test("peer-joined arriving twice at once (the engine's own listener and the call page's) is ONE sync: the server allows few language messages", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  await call.advance(5000);
  const before = call.wire.filter((w) => w.from === "patient" && (w.event === "lang-changed" || w.event === "lang-request")).length;
  patient.socket.receive("peer-joined", {}); // the socket's event, then the call page's own call, in the same instant
  patient.engine.onPeerJoined();
  await call.advance(50);
  const after = call.wire.filter((w) => w.from === "patient" && (w.event === "lang-changed" || w.event === "lang-request")).length;
  assert.equal(after - before, 2, "one lang-changed + one lang-request, not four of each");
});

test("one rejoin of the other person costs a person at most 2 language messages (the server allows 8 per 5 seconds): its own sync and the answer to their request", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  await call.advance(5000);
  for (let i = 0; i < 3; i += 1) {
    const before = call.sent("patient", "lang-changed").length;
    call.leave("doctor"); call.join("doctor");
    await call.advance(1000);
    assert.ok(call.sent("patient", "lang-changed").length - before <= 2, `rejoin ${i + 1}`);
  }
  assert.equal(call.sides.doctor.state().peerReadLang, "hi");
});

test("both pick before either speaks: each gets only their own language, the other never sees it in the interface state", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  patient.engine.setReadLanguage("hi");
  doctor.engine.setReadLanguage("es");
  await call.advance(100);
  assert.equal(doctor.state().readLang, "es");
  assert.equal(patient.state().readLang, "hi");
  assert.ok(doctor.rec().targetLanguages.includes("hi"));
  assert.ok(patient.rec().targetLanguages.includes("es"));
});
