import test from "node:test";
import assert from "node:assert/strict";
import { createRemoteVideoWatch, decodedFrames, presentedFrames, startRemoteVideoMonitor } from "./remoteVideoWatch.js";

// One check a second; returns [second, action] for every action that is not "ok"/"stalled".
const actions = (frames, seconds = 25, eligible = () => true) => {
  const watch = createRemoteVideoWatch();
  const out = [];
  for (let s = 0; s <= seconds; s += 1) {
    const result = watch.update(s * 1000, { eligible: eligible(s), frames: frames(s) });
    if (result === "reattach" || result === "restart") out.push([s, result]);
  }
  return out;
};

test("advancing frames need nothing", () => {
  assert.deepEqual(actions((s) => s * 5), []);
});

test("a frozen picture is re-attached after 5s and restarted once after 5 more", () => {
  assert.deepEqual(actions(() => 100), [[5, "reattach"], [10, "restart"]]);
});

test("a picture that never appears is treated the same", () => {
  assert.deepEqual(actions(() => 0), [[5, "reattach"], [10, "restart"]]);
});

test("a counter restarted by the re-attach is not mistaken for progress", () => {
  assert.deepEqual(actions((s) => (s < 6 ? 100 : 0)), [[5, "reattach"], [10, "restart"]]);
});

test("frames coming back start a new episode", () => {
  const frames = (s) => (s < 12 ? 100 : s < 14 ? 100 + s : 200);
  assert.deepEqual(actions(frames, 25), [[5, "reattach"], [10, "restart"], [19, "reattach"], [24, "restart"]]);
});

test("nothing happens while not eligible (camera off, hidden tab, not connected)", () => {
  assert.deepEqual(actions(() => 100, 25, () => false), []);
  assert.deepEqual(actions(() => null), []);
});

test("presentedFrames is null where the browser cannot say", () => {
  assert.equal(presentedFrames(null), null);
  assert.equal(presentedFrames({}), null);
  assert.equal(presentedFrames({ getVideoPlaybackQuality: () => ({ totalVideoFrames: 7 }) }), 7);
});

const statsPc = (frames, extra = {}) => ({
  connectionState: "connected",
  getStats: async () => new Map(frames() === null ? [] : [["v", { type: "inbound-rtp", kind: "video", framesDecoded: frames() }]]),
  ...extra,
});

async function monitorStates({ frames, hidden = () => false, muted = () => false, seconds }) {
  let second = 0;
  const states = [];
  const pc = statsPc(() => frames(second));
  const monitor = startRemoteVideoMonitor({
    getPc: () => pc,
    getStream: () => ({ getVideoTracks: () => [{ get muted() { return muted(second); } }] }),
    isCamHidden: () => hidden(second),
    onState: (s) => states.push(s),
    onReattach: () => {},
    onRestart: () => {},
    isVisible: () => true,
    now: () => second * 1000,
  });
  for (; second < seconds; second += 1) await monitor.tick();
  monitor.stop();
  return states;
}

test("monitor: waiting before the first frame, never 'paused' for a picture that was not there", async () => {
  const states = await monitorStates({ frames: () => 0, seconds: 20 });
  assert.deepEqual([...new Set(states)], ["waiting"]);
});

test("monitor: paused only while frames stop, cleared as soon as they return", async () => {
  const states = await monitorStates({ frames: (s) => (s < 3 ? s + 1 : s < 12 ? 3 : s), seconds: 15 });
  assert.equal(states[2], null);
  assert.equal(states[10], "paused");
  assert.equal(states[12], null);
});

test("monitor: a camera that is off or blocked is never waiting or paused", async () => {
  const states = await monitorStates({ frames: () => 5, hidden: () => true, seconds: 15 });
  assert.deepEqual([...new Set(states)], [null]);
});

test("monitor: without a video count the track's mute state decides", async () => {
  const states = await monitorStates({ frames: () => null, muted: (s) => s >= 3 && s < 12, seconds: 14 });
  assert.equal(states[10], "paused");
  assert.equal(states[13], null);
  assert.equal(await decodedFrames(statsPc(() => null)), null);
});
