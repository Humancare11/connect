import test from "node:test";
import assert from "node:assert/strict";
import {
  DOWN_AFTER_MS,
  UP_AFTER_MS,
  VIDEO_LEVELS,
  applyVideoLevel,
  createAdaptiveVideo,
  isAdaptiveVideoEnabled,
  sendingStats,
} from "./adaptiveVideo.js";

const BAD = { loss: 0.1, rttMs: 100 };
const SLOW = { loss: 0, rttMs: 600 };
const GOOD = { loss: 0, rttMs: 80 };
const MIDDLE = { loss: 0.03, rttMs: 80 };

// Feeds one sample every 2 s for `ms`, returns the last result and the clock.
function feed(controller, clock, sample, ms) {
  let result;
  for (let spent = 0; spent <= ms; spent += 2000) {
    result = controller.update(clock.now, sample);
    clock.now += 2000;
  }
  return result;
}

test("off unless the flag is exactly true", () => {
  assert.equal(isAdaptiveVideoEnabled("true"), true);
  assert.equal(isAdaptiveVideoEnabled("1"), true);
  for (const value of [undefined, "", "false", "0", "TRUE"]) assert.equal(isAdaptiveVideoEnabled(value), false);
});

test("sending stats come from what the other side reports", () => {
  const report = new Map([
    ["a", { type: "remote-inbound-rtp", kind: "audio", fractionLost: 0.02, roundTripTime: 0.1 }],
    ["v", { type: "remote-inbound-rtp", kind: "video", fractionLost: 0.2, roundTripTime: 0.45 }],
    ["in", { type: "inbound-rtp", fractionLost: 0.9 }],
  ]);
  assert.deepEqual(sendingStats(report), { loss: 0.2, rttMs: 450 });
  assert.deepEqual(sendingStats(new Map()), { loss: null, rttMs: null });
});

test("steps down after about 10 s of loss or delay, one level at a time", () => {
  for (const sample of [BAD, SLOW]) {
    const c = createAdaptiveVideo();
    const clock = { now: 0 };
    assert.equal(feed(c, clock, sample, DOWN_AFTER_MS - 2000).level, 0);
    assert.equal(c.update(clock.now, sample).level, 1);
  }
});

test("a short spike changes nothing", () => {
  const c = createAdaptiveVideo();
  const clock = { now: 0 };
  feed(c, clock, BAD, 4000);
  feed(c, clock, GOOD, 2000);
  assert.equal(feed(c, clock, BAD, 6000).level, 0);
});

test("audio-only is offered only when the lowest level is still bad", () => {
  const c = createAdaptiveVideo();
  const clock = { now: 0 };
  const lowest = feed(c, clock, BAD, DOWN_AFTER_MS * 3);
  assert.deepEqual(lowest, { level: 3, offerAudioOnly: false });
  assert.deepEqual(feed(c, clock, BAD, DOWN_AFTER_MS), { level: 3, offerAudioOnly: true });
  assert.deepEqual(feed(c, clock, GOOD, UP_AFTER_MS), { level: 2, offerAudioOnly: false });
});

test("steps up one level per 30 s of a good network; in-between numbers hold", () => {
  const c = createAdaptiveVideo();
  const clock = { now: 0 };
  feed(c, clock, BAD, DOWN_AFTER_MS * 2);
  assert.equal(feed(c, clock, MIDDLE, UP_AFTER_MS * 3).level, 2);
  assert.equal(feed(c, clock, GOOD, UP_AFTER_MS - 2000).level, 2);
  assert.equal(c.update(clock.now, GOOD).level, 1);
  clock.now += 2000;
  assert.equal(feed(c, clock, GOOD, UP_AFTER_MS).level, 0);
});

test("flapping makes it wait longer before the next step up", () => {
  const c = createAdaptiveVideo();
  const clock = { now: 0 };
  feed(c, clock, BAD, DOWN_AFTER_MS); // 1
  feed(c, clock, GOOD, UP_AFTER_MS); // 0
  assert.equal(feed(c, clock, BAD, DOWN_AFTER_MS).level, 1); // straight back
  assert.equal(feed(c, clock, GOOD, UP_AFTER_MS + 10_000).level, 1);
  assert.equal(feed(c, clock, GOOD, UP_AFTER_MS).level, 0);
});

test("a gap in the samples restarts the timers", () => {
  const c = createAdaptiveVideo();
  c.update(0, BAD);
  assert.equal(c.update(60_000, BAD).level, 0);
});

function fakeSender(encoding = {}) {
  let params = { encodings: [encoding] };
  const sender = {
    track: { kind: "video" },
    calls: 0,
    getParameters: () => structuredClone(params),
    setParameters: async (next) => {
      sender.calls += 1;
      params = structuredClone(next);
    },
  };
  return sender;
}

test("a level is applied once, re-applied after a reset, and fully undone", async () => {
  const full = { maxBitrate: 1_200_000, maxFramerate: 30, degradationPreference: "maintain-resolution" };
  const sender = fakeSender({ maxBitrate: 1_200_000, maxFramerate: 30, scaleResolutionDownBy: 1 });
  assert.equal(await applyVideoLevel(sender, 0, full), false); // never lowered: left alone
  assert.equal(await applyVideoLevel(sender, 2, full), true);
  const { scale, maxBitrate, maxFramerate } = VIDEO_LEVELS[2];
  assert.deepEqual(sender.getParameters(), {
    encodings: [{ maxBitrate, maxFramerate, scaleResolutionDownBy: scale }],
    degradationPreference: "balanced",
  });
  assert.equal(await applyVideoLevel(sender, 2, full), false);

  await sender.setParameters({ encodings: [{ maxBitrate: 1_200_000, maxFramerate: 30, scaleResolutionDownBy: 1 }] });
  assert.equal(await applyVideoLevel(sender, 2, full), true);

  assert.equal(await applyVideoLevel(sender, 0, full), true);
  assert.deepEqual(sender.getParameters(), {
    encodings: [{ maxBitrate: 1_200_000, maxFramerate: 30, scaleResolutionDownBy: 1 }],
    degradationPreference: "maintain-resolution",
  });
});

test("a page with no tuning of its own gets its defaults back", async () => {
  const sender = fakeSender({});
  await applyVideoLevel(sender, 3, {});
  await applyVideoLevel(sender, 0, {});
  assert.deepEqual(sender.getParameters(), { encodings: [{ scaleResolutionDownBy: 1 }] });
});

test("a lower configured bitrate is never raised, and no sender is no error", async () => {
  const sender = fakeSender({});
  await applyVideoLevel(sender, 1, { maxBitrate: 400_000 });
  assert.equal(sender.getParameters().encodings[0].maxBitrate, 400_000);
  assert.equal(await applyVideoLevel(undefined, 1), false);
  assert.equal(await applyVideoLevel({ track: null }, 1), false);
});
