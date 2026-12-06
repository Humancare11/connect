// Bug c of the dad57bda test: "the transcript was not fully saved". Every final line of BOTH people must reach the server, also when the
// booking is not confirmed yet, when a send is in flight as the tab closes, and when a sentence is very long.
// Run: node --test tests/transcriptionSavedLines.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { setEnabledLanguages } from "../src/features/translation/languages.js";
import { createTranscriptUploader, MAX_TEXT } from "../src/features/translation/transcriptUploader.js";
import { createCloseTransport } from "../src/features/translation/closeTransport.js";
import { createClock, httpError } from "./helpers/fakeClock.mjs";
import { createTermsCall } from "./helpers/termsCall.mjs";

setEnabledLanguages(["en", "hi", "es"]);

const noJitter = () => 0.5;
function setup(script = []) {
  const clock = createClock();
  const steps = [...script];
  const stored = new Map(); // clientId -> item, like the server's upsert
  const attempts = [];
  let n = 0;
  const up = createTranscriptUploader({
    post: async (items, opts) => {
      attempts.push({ ids: items.map((i) => i.clientId), ...opts });
      const step = steps.length ? steps.shift() : "ok";
      if (step instanceof Error) throw step;
      if (typeof step === "function") return step(items, opts);
      for (const i of items) stored.set(i.clientId, i);
      return { data: { accepted: items.length, duplicates: 0, rejected: [] } };
    },
    nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: noJitter, makeId: () => "row-" + String(++n).padStart(4, "0"),
  });
  return { clock, up, stored, attempts };
}
const lines = (up, count) => { for (let i = 0; i < count; i++) up.addLine({ original: "line " + i, translations: { en: "en " + i }, sourceLang: "hi-IN", languageSource: "auto", confidence: 0.9, flags: {}, durationMs: 1000 }); };

test("a booking that is not confirmed yet (403 not_active) does not end the uploading: the lines wait and go out once it is", async () => {
  const { clock, up, stored } = setup([httpError(403, { code: "not_active" }), httpError(403, { code: "not_active" })]);
  lines(up, 3);
  await clock.advance(2000);
  assert.equal(stored.size, 0);
  assert.equal(up.stoppedReason(), null, "not stopped for good");
  assert.equal(up.pending(), 3, "kept");
  lines(up, 2); // more speech while it waits
  await clock.advance(5 * 60 * 1000);
  assert.equal(stored.size, 5, "everything arrived once the answer changed");
  assert.equal(up.pending(), 0);
});

test("waiting for a confirmed booking is slow (15 s or more), not a hammering retry loop", async () => {
  const errs = Array.from({ length: 40 }, () => httpError(403, { code: "not_active" }));
  const { clock, up, attempts } = setup(errs);
  lines(up, 1);
  await clock.advance(2000);
  await clock.advance(10 * 60 * 1000);
  assert.ok(attempts.length <= 14, `only ${attempts.length} attempts in 10 minutes allowed`);
  assert.ok(attempts.length >= 8, "but it keeps trying");
});

test("consent_required (consent mode, the other person has not agreed yet) is also retried", async () => {
  const { clock, up, stored } = setup([httpError(403, { code: "consent_required" })]);
  lines(up, 2);
  await clock.advance(2000);
  await clock.advance(60 * 1000);
  assert.equal(stored.size, 2);
});

test("any other 403 or 404 (no code, not a participant, feature off) still stops for good", async () => {
  for (const err of [httpError(403), httpError(403, { code: "not_participant" }), httpError(404, { code: "not_active" })]) {
    const { clock, up, stored, attempts } = setup([err, err, err]);
    lines(up, 2);
    await clock.advance(2000);
    await clock.advance(10 * 60 * 1000);
    assert.equal(attempts.length, 1);
    assert.equal(stored.size, 0);
    assert.match(up.stoppedReason(), /^status_40[34]$/);
  }
});

test("a sentence longer than the server's limit is cut to fit instead of being refused whole (original and translations)", async () => {
  const { clock, up, stored } = setup();
  const long = "x".repeat(MAX_TEXT + 500);
  up.addLine({ original: long, translations: { en: long, hi: "short" }, sourceLang: "hi-IN", languageSource: "auto", confidence: 0.9, flags: {}, durationMs: 1000 });
  await clock.advance(2000);
  const item = [...stored.values()][0];
  assert.equal(item.original.length, MAX_TEXT);
  assert.equal(item.translations.en.length, MAX_TEXT);
  assert.equal(item.translations.hi, "short");
});

test("tab closed while a normal send is in flight: the leaving send still carries every row, and the late answer does not drop unsent rows", async () => {
  let releaseFirst;
  const gate = new Promise((r) => { releaseFirst = r; });
  const stepFirst = (items) => gate.then(() => ({ data: { accepted: items.length, duplicates: 0, rejected: [] } }));
  const { up: up2, attempts: att2, stored: st2, clock: clock2 } = setup([stepFirst]);
  lines(up2, 30);
  await clock2.advance(2000); // the normal send of the first 25 starts and hangs
  assert.equal(att2.length, 1);
  assert.equal(att2[0].leaving, false);
  const leaving = up2.flush({ leaving: true }); // the page is going away right now
  await leaving;
  assert.equal(st2.size, 30, "all 30 rows were sent by the leaving requests (the first 25 again, harmless on the server)");
  assert.ok(att2.slice(1).every((a) => a.leaving === true && a.final === true));
  releaseFirst(); // the old request answers late (the page was only switched away from)
  await clock2.advance(50);
  assert.equal(up2.pending(), 0);
  assert.equal(st2.size, 30);
});

test("the late answer of an overlapping send never removes rows that were not in it", async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const { clock, up, stored } = setup([(items) => gate.then(() => ({ data: { accepted: items.length, duplicates: 0, rejected: [] } }))]);
  lines(up, 3);
  await clock.advance(2000); // in flight: rows 1-3
  lines(up, 2); // rows 4-5 arrive while it hangs
  const leaving = up.flush({ leaving: true });
  await leaving;
  assert.equal(stored.size, 5);
  release();
  await clock.advance(10);
  lines(up, 1);
  await up.flush();
  assert.equal(stored.size, 6, "nothing lost, nothing stuck");
});

test("the page-leaving transport hands the server's refusal code to the uploader", async () => {
  const res = { ok: false, status: 403, headers: { get: () => null }, json: async () => ({ code: "not_active" }) };
  const post = createCloseTransport({ baseUrl: "http://x", fetchImpl: async () => res, beacon: null });
  await assert.rejects(() => post("/api/appointments/a/transcript", { items: [] }), (error) => error.response.status === 403 && error.response.data.code === "not_active");
});

// ---------------------------------------------------------------- the whole call: two real engines
async function twoPeople(over = {}) {
  const call = createTermsCall({});
  await call.begin("doctor", over.doctor);
  await call.begin("patient", over.patient);
  return call;
}

test("every final sentence of both people reaches the server, in a long back-and-forth", async () => {
  const call = await twoPeople();
  const said = { doctor: [], patient: [] };
  for (let i = 0; i < 40; i++) {
    const who = i % 2 ? "patient" : "doctor";
    const text = `${who} sentence number ${i}`;
    said[who].push(text);
    await call.say(who, text, { en: `en ${text}` });
    await call.advance(1500);
  }
  await call.advance(10000);
  for (const who of ["doctor", "patient"]) {
    const got = call.sides[who].calls.items.filter((i) => i.type === "line").map((i) => i.original);
    assert.deepEqual(got, said[who], `${who}: every line saved, once, in order`);
  }
});

test("the booking becomes confirmed halfway: lines said before that are saved too (nothing lost for both people)", async () => {
  const notYet = () => Object.assign(new Error("403"), { response: { status: 403, data: { code: "not_active" }, headers: {} } });
  const call = await twoPeople({ doctor: { transcriptScript: [notYet(), notYet()] }, patient: { transcriptScript: [notYet()] } });
  for (let i = 0; i < 6; i++) { await call.say(i % 2 ? "patient" : "doctor", `early ${i}`, { en: `e ${i}` }); await call.advance(2500); }
  await call.advance(2 * 60 * 1000);
  const count = (who) => call.sides[who].calls.items.filter((i) => i.type === "line").length;
  assert.equal(count("doctor"), 3);
  assert.equal(count("patient"), 3);
});

test("a tab closed in the middle of the call: the sentences still waiting go out through the page-leaving request", async () => {
  const call = await twoPeople();
  await call.say("doctor", "last words before closing", { en: "last words before closing" });
  await call.say("doctor", "and one more", { en: "and one more" });
  // no time passes: nothing was sent by the timer yet
  assert.equal(call.sides.doctor.calls.items.length, 0);
  await call.sides.doctor.engine.flushOnLeave();
  assert.deepEqual(call.sides.doctor.calls.items.map((i) => i.original), ["last words before closing", "and one more"]);
  assert.equal(call.sides.doctor.calls.closePosts.length, 1, "sent through postOnClose, the request that survives the page");
});

test("leaving the call normally (stop) saves what is left as well", async () => {
  const call = await twoPeople();
  await call.say("patient", "goodbye doctor", { en: "goodbye doctor" });
  await call.sides.patient.engine.stop();
  assert.deepEqual(call.sides.patient.calls.items.map((i) => i.original), ["goodbye doctor"]);
});
