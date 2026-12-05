const test = require("node:test");
const assert = require("node:assert/strict");
const { createGateWatch } = require("../utils/gateWatch");
const { sanitizePrecheck, describePrecheck } = require("../utils/precallChecks");

const wait = (ms = 25) => new Promise((r) => setTimeout(r, ms));
const setup = () => {
  const abandoned = [];
  return { abandoned, watch: createGateWatch({ onAbandon: (i) => abandoned.push(i), graceMs: 5 }) };
};

test("leaving the page at the gate is recorded once", () => {
  const { watch, abandoned } = setup();
  watch.held("k", "s1", "info");
  watch.left("k");
  watch.left("k");
  assert.deepEqual(abandoned, ["info"]);
});

test("a dropped connection counts only after the grace period", async () => {
  const { watch, abandoned } = setup();
  watch.held("k", "s1", "info");
  watch.disconnected("s1");
  assert.equal(abandoned.length, 0);
  await wait();
  assert.equal(abandoned.length, 1);
});

test("joining, or coming back to the gate on a new socket, is not abandoning", async () => {
  const { watch, abandoned } = setup();
  watch.held("a", "s1", "a");
  watch.joined("a");
  watch.left("a");
  watch.held("b", "s2", "b");
  watch.disconnected("s2");
  watch.held("b", "s3", "b");
  await wait();
  assert.equal(abandoned.length, 0);
});

test("reason codes and the choice are kept; anything else is dropped", () => {
  const clean = sanitizePrecheck({
    camera: "fail",
    cameraReason: "permission",
    microphone: "pass",
    microphoneReason: "NotAllowedError: secret",
    choice: "audio_only",
    pin: "123456",
  });
  assert.deepEqual(clean, { camera: "fail", microphone: "pass", cameraReason: "permission", choice: "audio_only" });
  assert.equal(describePrecheck(clean), "camera fail (permission blocked), microphone pass; joined with audio only");
});

test("reasons alone are not a pre-call check", () => {
  assert.equal(sanitizePrecheck({ cameraReason: "in_use", choice: "audio_only" }), null);
});
