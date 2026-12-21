// Phase B W1: reliable finished captions (ack, resend, hold while the room is re-joined, dedupe) and the backfill of missed lines.
// Run: node --test tests/transcriptionReliable.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createCaptionOutbox, createSeenIds, MAX_TRIES, PAUSE_LIMIT_MS } from "../src/features/translation/captionOutbox.js";
import { createClock } from "./helpers/fakeClock.mjs";

function box(over = {}) {
  const clock = createClock(0);
  const sent = [];
  let connected = true;
  const o = createCaptionOutbox({ emit: (m) => sent.push([clock.now(), m.id]), isConnected: () => connected, now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, ...over });
  return { o, clock, sent, setConnected: (v) => { connected = v; } };
}

test("a final is sent at once and again after 2, 4, 8 and 8 s without an ack; then given up (5 tries in all)", async () => {
  const { o, clock, sent } = box();
  o.send({ id: "p1-0", final: true });
  await clock.advance(40000);
  assert.deepEqual(sent.map(([t]) => t), [0, 2000, 6000, 14000, 22000]);
  assert.equal(sent.length, MAX_TRIES);
  assert.deepEqual(o.stats(), { sent: 1, resent: 4, acked: 0, gaveUp: 1, overflow: 0, pending: 0 });
});

test("an ack stops the resending; an unknown or repeated ack is harmless", async () => {
  const { o, clock, sent } = box();
  o.send({ id: "p1-0", final: true });
  o.send({ id: "p1-1", final: true });
  await clock.advance(1000);
  o.ack(["p1-0", "nope"]);
  await clock.advance(1500);
  o.ack(["p1-1", "p1-1"]);
  await clock.advance(30000);
  assert.deepEqual(sent.map(([, id]) => id), ["p1-0", "p1-1", "p1-1"]);
  assert.equal(o.stats().acked, 2);
  assert.equal(clock.pending(), 0, "nothing left to do");
});

test("held while paused (socket dropped / room not re-joined), then sent at once, in the order spoken, when the room is confirmed", async () => {
  const { o, clock, sent, setConnected } = box();
  setConnected(false);
  o.pause();
  o.send({ id: "p1-0", final: true });
  o.send({ id: "p1-1", final: true });
  await clock.advance(5000);
  assert.equal(sent.length, 0, "nothing goes to a socket that is down");
  setConnected(true);
  await clock.advance(3000);
  assert.equal(sent.length, 0, "socket back, room not confirmed yet: still held (the server would refuse it)");
  assert.equal(o.stats().resent + o.stats().sent, 0);
  o.resume();
  assert.deepEqual(sent.map(([t, id]) => [t, id]), [[8000, "p1-0"], [8000, "p1-1"]]);
});

test("a room confirmation that never comes cannot hold the captions forever: after 15 s they go anyway", async () => {
  const { o, clock, sent } = box();
  o.pause();
  o.send({ id: "p1-0", final: true });
  await clock.advance(PAUSE_LIMIT_MS - 1000);
  assert.equal(sent.length, 0);
  await clock.advance(2000);
  assert.equal(sent.length, 1);
});

test("never more than 60 waiting: the oldest is dropped (and counted)", () => {
  const { o, setConnected } = box();
  setConnected(false);
  for (let i = 0; i < 65; i++) o.send({ id: `p1-${i}`, final: true });
  assert.equal(o.stats().pending, 60);
  assert.equal(o.stats().overflow, 5);
  o.stop();
});

test("seen ids: remembered up to the limit, oldest forgotten first", () => {
  const seen = createSeenIds(3);
  for (const id of ["a", "b", "c", "d"]) seen.add(id);
  assert.deepEqual(["a", "b", "c", "d"].map((id) => seen.has(id)), [false, true, true, true]);
});
