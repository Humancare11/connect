import test from "node:test";
import assert from "node:assert/strict";
import { createOfferLedger, skipOrphanRebuild, staleSignalGuardEnabled } from "./staleSignal.js";

test("flag is off unless set", () => {
  assert.equal(staleSignalGuardEnabled(undefined), false);
  assert.equal(staleSignalGuardEnabled("1"), true);
});

test("an answer for an offer of a replaced connection is retired", () => {
  const ledger = createOfferLedger();
  ledger.note("old-1", 1);
  ledger.note("new-1", 2);
  assert.equal(ledger.isRetired("old-1", 2), true);
  assert.equal(ledger.isRetired("new-1", 2), false);
});

test("unknown or missing offer ids are never retired (old clients, Android)", () => {
  const ledger = createOfferLedger();
  assert.equal(ledger.isRetired(null, 2), false);
  assert.equal(ledger.isRetired("never-sent", 2), false);
});

test("the ledger stays bounded", () => {
  const ledger = createOfferLedger({ max: 3 });
  for (let i = 0; i < 10; i++) ledger.note(`o${i}`, i);
  assert.equal(ledger.size, 3);
  assert.equal(ledger.isRetired("o0", 99), false, "forgotten ids are unknown");
  assert.equal(ledger.isRetired("o9", 1), true);
});

test("orphan recheck skips young or never-negotiated connections", () => {
  const base = { graceMs: 5000, recheckMs: 4000 };
  assert.equal(skipOrphanRebuild({ ...base, now: 10_000, pcCreatedAt: 5_000, hasRemoteDescription: true }), "young_connection");
  assert.equal(skipOrphanRebuild({ ...base, now: 20_000, pcCreatedAt: 5_000, hasRemoteDescription: false }), "never_negotiated");
  assert.equal(skipOrphanRebuild({ ...base, now: 20_000, pcCreatedAt: 5_000, hasRemoteDescription: true }), "");
});
