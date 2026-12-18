const test = require("node:test");
const assert = require("node:assert/strict");
const { createPeerResumeTracker, firstJoinFixEnabled } = require("../utils/directPeerResume");

const START = 1_000_000;
const ask = (tracker, over = {}) =>
  tracker.peerResumed({ roomId: "r", joinerResumed: false, firstJoinedAt: null, enabled: true, ...over });

test("the first meeting is not a resume; meeting again is", () => {
  const tracker = createPeerResumeTracker({ startedAt: START });
  assert.equal(ask(tracker), false);
  assert.equal(ask(tracker), true);
  tracker.forget("r");
  assert.equal(ask(tracker), false);
});

test("a returning session, or a room from before a restart, is a resume", () => {
  assert.equal(ask(createPeerResumeTracker({ startedAt: START }), { joinerResumed: true }), true);
  assert.equal(ask(createPeerResumeTracker({ startedAt: START }), { firstJoinedAt: new Date(START - 1) }), true);
  assert.equal(ask(createPeerResumeTracker({ startedAt: START }), { firstJoinedAt: new Date(START + 1) }), false);
});

test("off unless set: always a resume, as before", () => {
  assert.equal(firstJoinFixEnabled(undefined), false);
  assert.equal(ask(createPeerResumeTracker(), { enabled: false }), true);
});
