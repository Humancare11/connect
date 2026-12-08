import test from "node:test";
import assert from "node:assert/strict";
import {
  applyVideoLevel,
  applyVideoPause,
  createAdaptiveVideo,
  isVideoPauseEnabled,
  sendingStats,
  videoStateMessage,
  DOWN_AFTER_MS,
  NO_PAUSE_AFTER_MANUAL_MS,
  PAUSE_AFTER_MS,
  UP_AFTER_MS,
} from "./adaptiveVideo.js";
import { createRemoteVideoWatch } from "./remoteVideoWatch.js";

const BAD = { loss: 0.2, rttMs: 100 };
const GOOD = { loss: 0, rttMs: 50 };

// Feeds the controller every 2 s for `ms`; returns the last state.
function clock(controller) {
  let t = 0;
  return {
    get now() { return t; },
    run(stats, ms) {
      let state;
      for (const end = t + ms; t < end; ) {
        t += 2000;
        state = controller.update(t, stats);
      }
      return state;
    },
  };
}
const toBottom = (time) => time.run(BAD, 3 * DOWN_AFTER_MS + 2000);

function sender(kind) {
  const calls = [];
  let params = { encodings: [{}] };
  const track = { kind, enabled: true };
  return {
    track,
    calls,
    getParameters: () => (calls.push("get"), structuredClone(params)),
    setParameters: async (next) => { calls.push("set"); params = next; },
    replaceTrack: async () => calls.push("replace"),
    encoding: () => params.encodings[0],
  };
}

test("off unless set", () => {
  assert.equal(isVideoPauseEnabled(undefined), false);
  assert.equal(isVideoPauseEnabled("1"), true);
});

test("flag off: never pauses, and the result is shaped as before", () => {
  const controller = createAdaptiveVideo();
  const state = clock(controller).run(BAD, 120_000);
  controller.audioOnly();
  assert.deepEqual(Object.keys(state), ["level", "offerAudioOnly"]);
});

test("pauses after 15 s still bad at the lowest picture, not before", () => {
  const time = clock(createAdaptiveVideo({ videoPause: true }));
  assert.equal(toBottom(time).level, 3);
  assert.equal(time.run(BAD, PAUSE_AFTER_MS - 4000).paused, false);
  assert.equal(time.run(BAD, 6000).paused, true);
});

test("resumes by itself once the network has been good, still at the lowest picture", () => {
  const time = clock(createAdaptiveVideo({ videoPause: true }));
  toBottom(time);
  assert.equal(time.run(BAD, PAUSE_AFTER_MS + 2000).paused, true);
  assert.equal(time.run(GOOD, UP_AFTER_MS - 2000).paused, true);
  const state = time.run(GOOD, 4000);
  assert.equal(state.paused, false);
  assert.equal(state.level, 3);
});

test("audio only stays until turned back on; then no auto-pause for a minute", () => {
  const controller = createAdaptiveVideo({ videoPause: true });
  const time = clock(controller);
  toBottom(time);
  controller.audioOnly();
  assert.equal(time.run(GOOD, 600_000).paused, true);
  controller.videoOn(time.now);
  assert.equal(time.run(BAD, NO_PAUSE_AFTER_MANUAL_MS - 4000).paused, false);
  assert.equal(time.run(BAD, PAUSE_AFTER_MS + 10_000).paused, true);
});

test("only the video sender is stopped and restarted", async () => {
  const video = sender("video");
  assert.equal(await applyVideoPause(video, true), true);
  assert.equal(video.encoding().active, false);
  assert.equal(await applyVideoPause(video, true), false);
  assert.equal(await applyVideoPause(video, false), true);
  assert.equal(video.encoding().active, true);
  assert.equal(video.track.enabled, true);
});

test("audio is NEVER touched: every step, pause, resume and button", async () => {
  const audio = sender("audio");
  const video = sender("video");
  const controller = createAdaptiveVideo({ videoPause: true });
  let t = 0;
  const step = async (stats, ms) => {
    for (const end = t + ms; t < end; ) {
      t += 2000;
      const { level, paused } = controller.update(t, stats);
      for (const s of [audio, video]) {
        await applyVideoPause(s, paused);
        if (s === video) await applyVideoLevel(s, level, {});
      }
    }
  };
  await step(BAD, 90_000);
  assert.equal(video.encoding().active, false);
  await step(GOOD, 300_000);
  controller.audioOnly();
  await step(GOOD, 4000);
  controller.videoOn(t);
  await step(GOOD, 4000);
  // Even handed straight to either function, an audio sender gets no calls.
  await applyVideoPause(audio, true);
  await applyVideoPause(audio, false);
  assert.deepEqual(audio.calls, []);
  assert.deepEqual(audio.encoding(), {});
  assert.deepEqual(audio.track, { kind: "audio", enabled: true });
});

test("a screen share or a rebuild holds the timers without pausing", () => {
  const controller = createAdaptiveVideo({ videoPause: true });
  const time = clock(controller);
  toBottom(time);
  time.run(BAD, PAUSE_AFTER_MS - 4000);
  controller.pause();
  assert.equal(time.run(BAD, 4000).paused, false);
});

test("while paused only the audio report is judged", () => {
  const report = [
    { type: "remote-inbound-rtp", kind: "video", fractionLost: 0.5, roundTripTime: 1 },
    { type: "remote-inbound-rtp", kind: "audio", fractionLost: 0, roundTripTime: 0.05 },
  ];
  assert.deepEqual(sendingStats(report, "audio"), { loss: 0, rttMs: 50 });
  assert.equal(sendingStats(report).loss, 0.5);
});

test("the other side's watchdog ignores a paused peer", () => {
  const message = videoStateMessage({ paused: true });
  assert.deepEqual(message, { isCamOff: true, videoPaused: true });
  assert.deepEqual(videoStateMessage({}), { isCamOff: false });
  const watch = createRemoteVideoWatch();
  for (let t = 0; t < 60_000; t += 1000) {
    assert.equal(watch.update(t, { eligible: !message.isCamOff, frames: 10 }), "ok");
  }
});
