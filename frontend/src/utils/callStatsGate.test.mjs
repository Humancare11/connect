import test from "node:test";
import assert from "node:assert/strict";
import { canSendCallStats, statsGateEnabled } from "./callStatsGate.js";

test("with the flag on, stats wait for the confirmed join", () => {
  assert.equal(canSendCallStats({ enabled: true, connected: true, gateOpen: false }), false);
  assert.equal(canSendCallStats({ enabled: true, connected: true, gateOpen: true }), true);
  assert.equal(canSendCallStats({ enabled: true, connected: false, gateOpen: true }), false);
});

test("with the flag off, as before", () => {
  assert.equal(statsGateEnabled(undefined), false);
  assert.equal(canSendCallStats({ enabled: false, connected: true, gateOpen: false }), true);
});
