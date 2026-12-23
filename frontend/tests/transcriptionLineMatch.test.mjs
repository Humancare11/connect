// TRANSCRIPT_LINE_MATCH: a sentence recognized or translated again is SAVED with the corrected text and translation, so the subtitle, the
// voice and the saved transcript say the same thing. Rows are never edited on the server: the line waits (8 s at most) before it is sent.
// Run: node --test tests/transcriptionLineMatch.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createTranscriptUploader } from "../src/features/translation/transcriptUploader.js";
import { createClock, settle } from "./helpers/fakeClock.mjs";
import { startSide, APPT } from "./helpers/engineHarness.mjs";

function uploaderSetup() {
  const clock = createClock();
  const sent = [];
  const up = createTranscriptUploader({ post: async (items) => { sent.push(...items); return { data: { accepted: items.length, duplicates: 0, rejected: [] } }; }, nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5 });
  return { clock, sent, up };
}

test("uploader: a held line waits while others go; update() puts the new translation in; release() sends it", async () => {
  const { clock, sent, up } = uploaderSetup();
  const a = up.addLine({ original: "How are you", translations: { en: "How are you" }, sourceLang: "en-IN", confidence: 0.9, flags: {} });
  up.addLine({ original: "Fine", translations: { en: "Fine" }, sourceLang: "en-IN", confidence: 0.9, flags: {} });
  assert.equal(up.hold(a, 9000), true);
  await clock.advance(2500);
  assert.deepEqual(sent.map((i) => i.original), ["Fine"], "the held line waits");
  assert.equal(up.update(a, { translations: { en: "How are you", hi: "आप कैसे हैं" }, flags: { doseCheck: false } }), true);
  up.release(a);
  await clock.advance(10); await settle();
  assert.deepEqual(sent.at(-1).translations, { en: "How are you", hi: "आप कैसे हैं" });
});

test("uploader: a hold runs out by itself, and leaving sends a held line as it is (nothing is lost)", async () => {
  const one = uploaderSetup();
  const a = one.up.addLine({ original: "A", translations: {}, sourceLang: "en-IN", confidence: 0.9, flags: {} });
  one.up.hold(a, 5000);
  await one.clock.advance(4000);
  assert.equal(one.sent.length, 0);
  await one.clock.advance(3000);
  assert.equal(one.sent.length, 1, "sent once the hold ran out");
  const two = uploaderSetup();
  const b = two.up.addLine({ original: "B", translations: {}, sourceLang: "en-IN", confidence: 0.9, flags: {} });
  two.up.hold(b, 60000);
  await two.up.flush({ leaving: true });
  assert.deepEqual(two.sent.map((i) => i.original), ["B"]);
  assert.equal(two.up.update(b, { translations: { hi: "x" } }), false, "already sent: never changed");
});

const ON = { targetCheck: true, reliableCaptions: true, lineMatch: true };
const lines = (t) => t.posts.filter((p) => String(p.url).endsWith("/transcript")).flatMap((p) => p.body.items).filter((i) => i.type === "line");

test("engine: a sentence translated again is SAVED with the new translation (one row), and my own transcript panel shows it too", async () => {
  const t = await startSide({ role: "doctor", features: ON, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(3000);
  t.sdk.onceAnswer = { text: "How are you feeling", tr: { hi: "आप कैसा महसूस कर रहे हैं" } };
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 1000 });
  await t.talk(4000);
  const saved = lines(t);
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0].translations, { en: "How are you feeling", hi: "आप कैसा महसूस कर रहे हैं" });
  const mine = t.st().transcript.filter((e) => e.who === "me");
  assert.equal(mine.length, 1);
  assert.equal(mine[0].tr.hi, "आप कैसा महसूस कर रहे हैं");
  const sentAgain = t.sent("caption").filter((c) => c.final).at(-1);
  assert.equal(sentAgain.tr.hi, saved[0].translations.hi, "what the listener got = what is saved");
  const h = await t.health();
  assert.deepEqual([h.lmSaved, h.lmLate], [1, 0]);
});

test("engine: no new translation (Azure gave nothing): the line is saved as it was, once its wait is over", async () => {
  const t = await startSide({ role: "doctor", features: ON, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(3000);
  t.sdk.onceAnswer = null; // no answer: the one-shot times out after 8 s
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 1000 });
  await t.talk(4000);
  assert.equal(lines(t).length, 0, "still waiting");
  await t.talk(8000);
  assert.deepEqual(lines(t).map((i) => i.translations), [{ en: "How are you feeling" }]);
});

test("the switch off: the line is saved at once, without the translation that came later (the old behaviour)", async () => {
  const t = await startSide({ role: "doctor", features: { targetCheck: true, reliableCaptions: true }, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(3000);
  t.sdk.onceAnswer = { text: "How are you feeling", tr: { hi: "आप कैसा महसूस कर रहे हैं" } };
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 1000 });
  await t.talk(4000);
  assert.deepEqual(lines(t).map((i) => i.translations), [{ en: "How are you feeling" }]);
});

test("engine: leaving while a line waits saves it (as it was)", async () => {
  const t = await startSide({ role: "doctor", features: ON, browserLanguages: ["en-IN"] });
  t.socket.receive("lang-changed", { appointmentId: APPT, lang: "hi", from: "patient" });
  await t.talk(3000);
  t.sdk.onceAnswer = null;
  t.rec().finish("How are you feeling", { en: "How are you feeling" }, { lang: "en-IN", conf: 0.9, durationMs: 1200, offsetMs: 1000 });
  await t.talk(200);
  await t.engine.stop();
  assert.deepEqual(lines(t).map((i) => i.original), ["How are you feeling"]);
});
