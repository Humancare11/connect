import test from "node:test";
import assert from "node:assert/strict";
import { createRetryRejoin, retryRejoinEnabled, REJOIN_PENDING_MS, REJOIN_TAP_GAP_MS } from "./retryRejoin.js";

const closed = { connected: true, gateOpen: false };

function make(enabled = true) {
  let t = 1000;
  const retry = createRetryRejoin({ enabled, now: () => t });
  return { retry, wait: (ms) => { t += ms; } };
}

test("off unless set", () => {
  for (const value of [undefined, "", "0", "false"]) assert.equal(retryRejoinEnabled(value), false);
  for (const value of ["1", "true"]) assert.equal(retryRejoinEnabled(value), true);
});

test("flag off: Retry is left as it was, and no rebuild is ever owed", () => {
  const { retry } = make(false);
  assert.equal(retry.tap(closed), "proceed");
  assert.equal(retry.confirmed(), false);
});

test("open gate or disconnected socket: Retry is left as it was", () => {
  const { retry } = make();
  assert.equal(retry.tap({ connected: true, gateOpen: true }), "proceed");
  assert.equal(retry.tap({ connected: false, gateOpen: false }), "proceed");
  assert.equal(retry.confirmed(), false);
});

test("closed gate: rejoins, then owes exactly one rebuild", () => {
  const { retry } = make();
  assert.equal(retry.tap(closed), "rejoin");
  assert.equal(retry.confirmed(), true);
  assert.equal(retry.confirmed(), false);
});

test("at most one rejoin per 10 s", () => {
  const { retry, wait } = make();
  retry.tap(closed);
  wait(REJOIN_TAP_GAP_MS - 1);
  assert.equal(retry.tap(closed), "ignore");
  wait(1);
  assert.equal(retry.tap(closed), "rejoin");
});

test("a confirmation long after the tap does not rebuild", () => {
  const { retry, wait } = make();
  retry.tap(closed);
  wait(REJOIN_PENDING_MS + 1);
  assert.equal(retry.confirmed(), false);
});
