import test from "node:test";
import assert from "node:assert/strict";
import {
  aloneTimings,
  createAloneTimer,
  endedCopy,
  mayAutoEnd,
  peerAwayText,
  peerLeftStatesEnabled,
  ALONE_END_MS,
  ALONE_PROMPT_MS,
} from "./peerLeftState.js";

// A fake clock driving setTimeout / setInterval by hand.
function fakeClock() {
  let t = 0;
  let id = 0;
  const jobs = new Map();
  const timers = {
    setTimeout: (fn, ms) => (jobs.set(++id, { fn, at: t + ms }), id),
    clearTimeout: (i) => jobs.delete(i),
    setInterval: (fn, ms) => (jobs.set(++id, { fn, at: t + ms, every: ms }), id),
    clearInterval: (i) => jobs.delete(i),
  };
  const advance = (ms) => {
    const end = t + ms;
    for (;;) {
      const due = [...jobs.entries()].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [i, job] = due;
      t = job.at;
      if (job.every) job.at += job.every;
      else jobs.delete(i);
      job.fn();
    }
    t = end;
  };
  return { timers, now: () => t, advance };
}

test("flag is off unless set", () => {
  assert.equal(peerLeftStatesEnabled(undefined), false);
  assert.equal(peerLeftStatesEnabled(""), false);
  assert.equal(peerLeftStatesEnabled("0"), false);
  assert.equal(peerLeftStatesEnabled("1"), true);
  assert.equal(peerLeftStatesEnabled("true"), true);
});

test("wording names who dropped or left", () => {
  assert.equal(peerAwayText({ peerRole: "doctor", how: "dropped" }), "The doctor's connection dropped. Waiting for them to reconnect…");
  assert.equal(peerAwayText({ peerRole: "doctor", how: "left" }), "The doctor left the call. Waiting for the doctor to rejoin.");
  assert.equal(peerAwayText({ peerRole: "patient", how: "left" }), "The patient left the call. Waiting for the patient to rejoin.");
  assert.equal(endedCopy("alone").title, "Consultation ended");
  assert.match(endedCopy("admin").body, /admin/);
  assert.match(endedCopy("completed").body, /complete/);
});

test("only the patient is ended automatically, and only after the doctor had joined", () => {
  assert.equal(mayAutoEnd({ role: "patient", peerHadJoined: true }), true);
  assert.equal(mayAutoEnd({ role: "patient", peerHadJoined: false }), false);
  assert.equal(mayAutoEnd({ role: "doctor", peerHadJoined: true }), false);
});

test("5 min alone opens the prompt, 60 s later the call ends", () => {
  const clock = fakeClock();
  const prompts = [];
  let ended = 0;
  const timer = createAloneTimer({ onPrompt: (s) => prompts.push(s), onEnd: () => (ended += 1), ...clock });
  timer.start();
  clock.advance(ALONE_END_MS - 1);
  assert.deepEqual(prompts, []);
  clock.advance(1);
  assert.deepEqual(prompts, [60]);
  assert.equal(timer.prompting, true);
  clock.advance(ALONE_PROMPT_MS - 1000);
  assert.equal(ended, 0);
  clock.advance(1000);
  assert.equal(ended, 1);
  assert.equal(timer.running, false);
  clock.advance(ALONE_END_MS * 2);
  assert.equal(ended, 1, "ends once");
});

test("the doctor coming back cancels the countdown, even mid-prompt", () => {
  const clock = fakeClock();
  let ended = 0;
  const timer = createAloneTimer({ onEnd: () => (ended += 1), ...clock });
  timer.start();
  clock.advance(ALONE_END_MS + 10_000);
  assert.equal(timer.prompting, true);
  timer.cancel();
  clock.advance(ALONE_END_MS * 3);
  assert.equal(ended, 0);
});

test("Stay starts the 5 minutes again; start() while running does not reset it", () => {
  const clock = fakeClock();
  let ended = 0;
  const timer = createAloneTimer({ onEnd: () => (ended += 1), ...clock });
  timer.start();
  clock.advance(ALONE_END_MS - 1000);
  timer.start(); // a second "left" event
  clock.advance(1000);
  assert.equal(timer.prompting, true);
  timer.stillHere();
  assert.equal(timer.prompting, false);
  clock.advance(ALONE_END_MS + ALONE_PROMPT_MS - 1);
  assert.equal(ended, 0);
  clock.advance(1);
  assert.equal(ended, 1);
});

test("stillHere() does nothing when no countdown runs", () => {
  const clock = fakeClock();
  const timer = createAloneTimer({ ...clock });
  timer.stillHere();
  assert.equal(timer.running, false);
});

test("timing override only in a dev build", () => {
  const storage = { getItem: () => "3000,2000" };
  assert.deepEqual(aloneTimings({ storage, dev: true }), { aloneMs: 3000, promptMs: 2000 });
  assert.deepEqual(aloneTimings({ storage, dev: false }), { aloneMs: ALONE_END_MS, promptMs: ALONE_PROMPT_MS });
  assert.deepEqual(aloneTimings({ storage: { getItem: () => "abc" }, dev: true }), { aloneMs: ALONE_END_MS, promptMs: ALONE_PROMPT_MS });
});

test("default timers are called as plain functions (no 'Illegal invocation' in browsers)", async () => {
  const realSetTimeout = globalThis.setTimeout;
  let calls = 0;
  globalThis.setTimeout = function (fn, ms) {
    if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
    calls += 1;
    return realSetTimeout(fn, ms);
  };
  try {
    const timer = createAloneTimer({ aloneMs: 50, promptMs: 50 });
    timer.start();
    assert.equal(calls, 1);
    timer.cancel();
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
});
