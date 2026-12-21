import test from "node:test";
import assert from "node:assert/strict";
import { createRecoveryCap, reconnectCapEnabled, CAP_MAX_TROUBLE_MS } from "./recoveryCap.js";

const sendTimes = (cap, from, to, step = 500) => {
  const times = [];
  for (let t = from; t <= to; t += step) if (cap.tryAcquire(t)) times.push(t - from);
  return times;
};

test("flag is off unless set", () => {
  assert.equal(reconnectCapEnabled(""), false);
  assert.equal(reconnectCapEnabled("1"), true);
});

test("requests at 0, 5, 15, 35, 75 s, then every 60 s, and never more than 8", () => {
  const cap = createRecoveryCap();
  const times = sendTimes(cap, 1_000_000, 1_000_000 + 30 * 60_000);
  assert.deepEqual(times.slice(0, 5), [0, 5000, 15000, 35000, 75000]);
  assert.equal(times.length, 8);
  assert.equal(cap.exhausted(1_000_000 + 30 * 60_000), true);
});

test("5 minutes of continuous trouble stops the loop even with requests left", () => {
  const cap = createRecoveryCap({ maxRequests: 100 });
  cap.begin(0);
  assert.equal(cap.exhausted(CAP_MAX_TROUBLE_MS - 1), false);
  assert.equal(cap.exhausted(CAP_MAX_TROUBLE_MS), true);
});

test("reset gives a later problem the full budget again", () => {
  const cap = createRecoveryCap();
  sendTimes(cap, 0, 30 * 60_000);
  assert.equal(cap.exhausted(30 * 60_000), true);
  cap.reset();
  assert.equal(cap.exhausted(30 * 60_000), false);
  assert.equal(cap.tryAcquire(30 * 60_000), true);
  assert.equal(cap.sent, 1);
});

test("not exhausted before any trouble", () => {
  assert.equal(createRecoveryCap().exhausted(123), false);
});
