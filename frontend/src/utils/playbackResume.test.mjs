import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyPlayError,
  playAll,
  playOutcome,
  playbackBlockedFrom,
  playbackFixEnabled,
  playbackReport,
} from "./playbackResume.js";

const err = (name) => Object.assign(new Error(name), { name });
const el = (play) => ({ play, calls: 0 });

test("the flag is off unless set to a yes value", () => {
  assert.equal(playbackFixEnabled(undefined), false);
  assert.equal(playbackFixEnabled(""), false);
  assert.equal(playbackFixEnabled("false"), false);
  assert.equal(playbackFixEnabled("1"), true);
  assert.equal(playbackFixEnabled(" true "), true);
});

test("only NotAllowedError counts as blocked; AbortError is a swapped stream", () => {
  assert.equal(classifyPlayError(err("NotAllowedError")).result, "blocked");
  assert.equal(classifyPlayError(err("AbortError")).result, "aborted");
  assert.deepEqual(classifyPlayError(err("NotSupportedError")), { result: "error", errorName: "NotSupportedError" });
  assert.deepEqual(classifyPlayError({ name: "<script>" }), { result: "error", errorName: "unknown" });
  assert.deepEqual(classifyPlayError(undefined), { result: "error", errorName: "unknown" });
});

test("playOutcome: ok, rejected, thrown, no promise, no element", async () => {
  assert.deepEqual(await playOutcome(el(() => Promise.resolve())), { result: "ok" });
  assert.equal((await playOutcome(el(() => Promise.reject(err("NotAllowedError"))))).result, "blocked");
  assert.equal((await playOutcome(el(() => { throw err("NotAllowedError"); }))).result, "blocked");
  assert.deepEqual(await playOutcome(el(() => undefined)), { result: "ok" });
  assert.deepEqual(await playOutcome(null), { result: "none" });
});

test("playOutcome: a play() that never settles times out instead of hanging", async () => {
  const res = await playOutcome(el(() => new Promise(() => {})), { timeoutMs: 20 });
  assert.deepEqual(res, { result: "timeout" });
});

test("playAll calls every play() before the first await (all inside the tap)", async () => {
  const order = [];
  const make = (name, promise) => ({ play: () => { order.push(name); return promise; } });
  const pending = playAll(
    {
      main: make("main", new Promise(() => {})),
      pip: make("pip", Promise.resolve()),
      audio: make("audio", Promise.reject(err("NotAllowedError"))),
    },
    { timeoutMs: 20 },
  );
  // Synchronously, before anything awaited: all three already started.
  assert.deepEqual(order, ["main", "pip", "audio"]);
  const res = await pending;
  assert.equal(res.main.result, "timeout");
  assert.equal(res.pip.result, "ok");
  assert.equal(res.audio.result, "blocked");
});

test("the button shows only for a real refusal of the other person's media", () => {
  const ok = { result: "ok" };
  const blocked = { result: "blocked" };
  const aborted = { result: "aborted" };
  const timeout = { result: "timeout" };
  const base = { remoteHasMedia: true, remoteVideoHasSource: true, remoteVideo: ok, remoteAudio: ok };
  assert.equal(playbackBlockedFrom(base), false);
  assert.equal(playbackBlockedFrom({ ...base, remoteAudio: blocked }), true);
  assert.equal(playbackBlockedFrom({ ...base, remoteVideo: blocked }), true);
  assert.equal(playbackBlockedFrom({ ...base, remoteVideo: blocked, remoteVideoHasSource: false }), false);
  assert.equal(playbackBlockedFrom({ ...base, remoteVideo: aborted, remoteAudio: aborted }), false);
  assert.equal(playbackBlockedFrom({ ...base, remoteVideo: timeout }), false);
  assert.equal(playbackBlockedFrom({ ...base, remoteHasMedia: false, remoteAudio: blocked }), false);
});

test("the report carries results, an error name and a frame count only", () => {
  assert.deepEqual(
    playbackReport({ trigger: "tap", remoteVideo: { result: "blocked", errorName: "NotAllowedError" }, remoteAudio: { result: "ok" }, frames: 42.7 }),
    { trigger: "tap", video: "blocked", audio: "ok", errorName: "NotAllowedError", frames: 42 },
  );
  assert.deepEqual(playbackReport({ trigger: "auto", remoteVideo: undefined, remoteAudio: { result: "ok" }, frames: null }), {
    trigger: "auto",
    video: "none",
    audio: "ok",
  });
});
