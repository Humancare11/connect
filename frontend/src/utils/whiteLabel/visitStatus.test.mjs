import test from "node:test";
import assert from "node:assert/strict";
import { homeCardState, joinOpen, JOIN_OPENS_MIN } from "./visitStatus.js";

const MIN = 60 * 1000;
const start = Date.parse("2026-12-20T10:00:00Z");
const confirmed = { id: "a1", stage: "confirmed", step: 2, doctorName: "Anjali Sharma", specialty: "General Physician", consultationType: "video", startsAt: new Date(start).toISOString() };

test("the Join button opens 10 minutes before the visit, not earlier", () => {
  assert.equal(JOIN_OPENS_MIN, 10);
  assert.equal(joinOpen(confirmed, start - 11 * MIN), false);
  assert.equal(joinOpen(confirmed, start - 10 * MIN), true);
  assert.equal(joinOpen(confirmed, start + 30 * MIN), true);
  assert.equal(joinOpen({ ...confirmed, startsAt: "" }, start - 600 * MIN), true);
});

test("confirmed video visit: Confirmed with a locked button, then Doctor ready with Join", () => {
  const early = homeCardState(confirmed, [confirmed], start - 60 * MIN);
  assert.deepEqual([early.key, early.label, early.join], ["confirmed", "Confirmed", "locked"]);
  const ready = homeCardState(confirmed, [confirmed], start - 5 * MIN);
  assert.deepEqual([ready.key, ready.label, ready.join], ["ready", "Doctor ready", "open"]);
  assert.equal(ready.title, "Dr. Anjali Sharma");
  assert.equal(ready.sub, "General Physician · Virtual visit");
});

test("a confirmed house call or clinic visit has no Join button", () => {
  const house = { ...confirmed, consultationType: "house-call" };
  const state = homeCardState(house, [house], start - 5 * MIN);
  assert.equal(state.join, null);
  assert.equal(state.label, "Confirmed");
});

test("a request with no doctor yet says Request sent", () => {
  const pending = { id: "p1", stage: "pending", step: 0, doctorName: "", consultationType: "video" };
  const state = homeCardState(pending, [pending]);
  assert.deepEqual([state.key, state.label, state.join], ["requested", "Request sent", null]);
});

test("after a completed visit: Need care again?; a new visitor gets no card", () => {
  const done = { id: "d1", stage: "completed" };
  const none = homeCardState(null, [done]);
  assert.deepEqual([none.key, none.label, none.title], ["none", "No upcoming visit", "Need care again?"]);
  assert.equal(homeCardState(null, []), null);
  assert.equal(homeCardState(null, undefined), null);
});
