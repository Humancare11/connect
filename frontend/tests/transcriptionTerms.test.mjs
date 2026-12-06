// TRANSCRIPT_MODE=terms: consent is in the Terms & Agreement, so the transcript is simply on. Two real engines in one call.
// Run: node --test tests/transcriptionTerms.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTermsCall } from "./helpers/termsCall.mjs";

setEnabledLanguages(["en", "hi", "es"]);

test("both browsers start listening on their own when the call is joined, with nothing asked", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  for (const side of [patient, doctor]) {
    assert.equal(side.state().terms, true);
    assert.equal(side.state().phase, "running");
    assert.equal(side.rec().started, true, `${side.role}: the recognizer is running`);
    assert.equal(side.calls.gets.filter((g) => g.url === "/api/speech-token").length, 1, "a speech token was fetched without any consent answer");
  }
});

test("no consent traffic at all: no tr-consent event, no consent answer posted, the notice is recorded without a choice", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  await call.begin("doctor");
  await call.say("patient", "I have a headache since morning", { en: "I have a headache since morning" });
  await call.advance(2100);
  assert.equal(call.wire.filter((w) => w.event === "tr-consent").length, 0);
  assert.equal(patient.calls.notices.length, 1);
  assert.equal("consent" in patient.calls.notices[0], false, "the browser sends no consent field");
  assert.deepEqual(patient.calls.posts.map((p) => p.url.split("/").pop()).sort(), ["transcript", "transcript-notice"]);
});

test("every line of both people is saved from the first word, with no 'Yes' before it", async () => {
  const call = createTermsCall();
  const patient = await call.begin("patient");
  const doctor = await call.begin("doctor");
  await call.say("patient", "I have a headache", { en: "I have a headache" });
  await call.say("doctor", "since when", { en: "since when" });
  await call.say("patient", "since yesterday", { en: "since yesterday" });
  await call.advance(2100);
  assert.deepEqual(patient.calls.items.map((i) => i.original), ["I have a headache", "since yesterday"]);
  assert.deepEqual(doctor.calls.items.map((i) => i.original), ["since when"]);
});

test("a suspended audio context (no tap yet) is woken by the first tap or key press anywhere, and the listener is removed when the call ends", async () => {
  const handlers = new Map();
  const doc = {
    addEventListener(k, fn) { (handlers.get(k) || handlers.set(k, new Set()).get(k)).add(fn); },
    removeEventListener(k, fn) { handlers.get(k)?.delete(fn); },
  };
  const call = createTermsCall();
  const patient = call.open("patient", { doc });
  patient.audio.state = "suspended";
  call.join("patient");
  await patient.engine.start();
  const resumedBefore = patient.audio.resumed;
  assert.ok(handlers.get("pointerdown")?.size === 1 && handlers.get("keydown")?.size === 1 && handlers.get("touchend")?.size === 1);
  handlers.get("pointerdown").forEach((fn) => fn({}));
  assert.ok(patient.audio.resumed > resumedBefore, "the tap resumed the audio context");
  patient.audio.state = "running";
  const resumedRunning = patient.audio.resumed;
  handlers.get("keydown").forEach((fn) => fn({}));
  assert.equal(patient.audio.resumed, resumedRunning, "nothing to do once it is running");
  await patient.engine.stop();
  assert.ok([...handlers.values()].every((s) => s.size === 0), "listeners removed");
});

test("the old modes do not listen for taps (nothing changes for them)", async () => {
  const handlers = new Map();
  const doc = { addEventListener(k, fn) { (handlers.get(k) || handlers.set(k, new Set()).get(k)).add(fn); }, removeEventListener() {} };
  const call = createTermsCall({ config: { mode: "notice" } });
  const p = call.open("patient", { doc });
  call.join("patient");
  await p.engine.start();
  assert.equal(p.state().terms, false);
  assert.ok(["pointerdown", "keydown", "touchend"].every((k) => !handlers.has(k) || handlers.get(k).size === 0));
});
