// Phase B W4: the translated voice can never be blocked by one sentence. Run: node --test tests/transcriptionVoiceTimeout.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createVoiceQueue } from "../src/features/translation/voiceQueue.js";
import { createClock, settle } from "./helpers/fakeClock.mjs";

function queue(over = {}) {
  const clock = createClock(0);
  const spoken = [];
  const stopped = [];
  const timedOut = [];
  const pending = new Map();
  const q = createVoiceQueue({
    speak: (item) => { spoken.push(item.id); if (item.hang) return new Promise(() => {}); return new Promise((res) => pending.set(item.id, res)); },
    stop: (item) => stopped.push(item.id), onTimeout: (item) => timedOut.push(item.id),
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, ...over,
  });
  return { q, clock, spoken, stopped, timedOut, finish: async (id) => { pending.get(id)(); await settle(); } };
}

test("a sentence that never finishes is stopped and skipped after 10 s; the next one plays", async () => {
  const t = queue({ itemTimeoutMs: 10000 });
  t.q.enqueue({ id: "a", hang: true });
  t.q.enqueue({ id: "b" });
  await t.clock.advance(9999);
  assert.deepEqual(t.spoken, ["a"]);
  await t.clock.advance(2);
  assert.deepEqual(t.timedOut, ["a"]);
  assert.deepEqual(t.stopped, ["a"]);
  assert.deepEqual(t.spoken, ["a", "b"], "the next sentence plays at once");
  await t.finish("b");
  assert.deepEqual([t.q.stats().timedOut, t.q.stats().played, t.q.isSpeaking()], [1, 1, false]);
});

test("keepAlive: once the sound starts, a long sentence is allowed its length (never cut at 10 s)", async () => {
  const t = queue({ itemTimeoutMs: 10000 });
  t.q.enqueue({ id: "long" });
  await t.clock.advance(2000);
  t.q.keepAlive(15000); // 15 s of audio started at 2 s
  await t.clock.advance(14000);
  assert.deepEqual(t.timedOut, [], "still playing at 16 s: fine");
  await t.finish("long");
  assert.equal(t.q.stats().played, 1);
});

test("voice off and on frees a stuck sentence at once (with the timeout on); the old queue stayed stuck", async () => {
  const on = queue({ itemTimeoutMs: 10000 });
  on.q.enqueue({ id: "stuck", hang: true });
  on.q.setEnabled(false);
  on.q.setEnabled(true);
  on.q.enqueue({ id: "next" });
  assert.deepEqual(on.spoken, ["stuck", "next"]);
  const old = queue();
  old.q.enqueue({ id: "stuck", hang: true });
  old.q.setEnabled(false);
  old.q.setEnabled(true);
  old.q.enqueue({ id: "next" });
  await old.clock.advance(60000);
  assert.deepEqual(old.spoken, ["stuck"], "without the switch: the known W4 problem stays as it was");
});

test("a late finish of a sentence that was cleared changes nothing", async () => {
  const t = queue({ itemTimeoutMs: 10000 });
  t.q.enqueue({ id: "a" });
  t.q.clear();
  t.q.enqueue({ id: "b" });
  await t.finish("a");
  assert.equal(t.q.isSpeaking(), true, "b is still the one speaking");
  await t.finish("b");
  assert.equal(t.q.isSpeaking(), false);
});
