import test from "node:test";
import assert from "node:assert/strict";
import { gateChecks, gateChoice, gateReasons, isPhoneUserAgent, precallBlockEnabled } from "./mediaGate.js";

const camera = { device: "camera", reason: "permission" };
const microphone = { device: "microphone", reason: "in_use" };

test("the gate is OFF when the build flag is unset", () => {
  for (const unset of [undefined, null, "", " ", "0", "false"]) assert.equal(precallBlockEnabled(unset), false);
  for (const on of ["1", "true", "on"]) assert.equal(precallBlockEnabled(on), true);
});

test("camera failed: audio only is offered", () => {
  assert.equal(gateChoice([camera]).choice, "audio_only");
  assert.equal(gateChoice([camera]).label, "Join with audio only");
});

test("a failed microphone never blocks either", () => {
  assert.equal(gateChoice([microphone]).choice, "no_mic");
  assert.equal(gateChoice([camera, microphone]).choice, "no_devices");
});

test("reason codes per device", () => {
  assert.deepEqual(gateReasons([camera, microphone]), { cameraReason: "permission", microphoneReason: "in_use" });
  assert.deepEqual(gateReasons([]), {});
});

test("the abandonment report names pass or fail and the reason", () => {
  assert.deepEqual(gateChecks([camera]), { camera: "fail", microphone: "pass", cameraReason: "permission" });
});

test("phones get no QR code", () => {
  assert.equal(isPhoneUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile/15E148"), true);
  assert.equal(isPhoneUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130"), false);
});
