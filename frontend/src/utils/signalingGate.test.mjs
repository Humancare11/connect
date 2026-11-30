import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_QUEUED_CANDIDATES,
  REJOIN_DELAYS_MS,
  REJOIN_QUIET_MS,
  SIGNAL_TTL_MS,
  candidateIsCurrent,
  createRejoinBudget,
  createSignalingGate,
} from "./signalingGate.js";

function setup() {
  const state = { socketId: "a", now: 1000, sent: [] };
  const gate = createSignalingGate({
    emit: (event, payload) => state.sent.push([event, payload]),
    currentSocketId: () => state.socketId,
    now: () => state.now,
  });
  return { state, gate };
}
const events = (state) => state.sent.map(([event]) => event);

test("nothing is sent before the join is confirmed, then everything in order", () => {
  const { state, gate } = setup();
  assert.equal(gate.send("video-offer", 1), "queued");
  assert.equal(gate.send("ice-candidate", 2), "queued");
  assert.equal(gate.send("ice-candidate", 3), "queued");
  assert.deepEqual(state.sent, []);
  assert.equal(gate.confirm("a"), true);
  assert.deepEqual(state.sent, [["video-offer", 1], ["ice-candidate", 2], ["ice-candidate", 3]]);
  assert.equal(gate.send("video-answer", 4), "sent");
});

test("a new socket id closes the gate by itself, and an old confirmation does not open it", () => {
  const { state, gate } = setup();
  gate.confirm("a");
  state.socketId = "b";
  assert.equal(gate.isOpen(), false);
  assert.equal(gate.send("ice-candidate", 1), "queued");
  assert.equal(gate.confirm("a"), false);
  state.socketId = "";
  assert.equal(gate.confirm(""), false);
  assert.deepEqual(state.sent, []);
});

test("a confirmation of a join sent before a close is ignored", () => {
  const { gate } = setup();
  const epoch = gate.epochNow();
  gate.close();
  assert.equal(gate.confirm("a", epoch), false);
  assert.equal(gate.confirm("a", gate.epochNow()), true);
});

test("the newest offer replaces a queued one; the same offer keeps its place", () => {
  const { state, gate } = setup();
  gate.send("video-offer", "one", { id: "1" });
  gate.send("ice-candidate", "c1");
  gate.send("video-offer", "one again", { id: "1" });
  gate.confirm("a");
  assert.deepEqual(state.sent, [["video-offer", "one again"], ["ice-candidate", "c1"]]);

  state.sent.length = 0;
  gate.close();
  gate.send("video-offer", "old", { id: "2" });
  gate.send("ice-candidate", "c2");
  gate.send("video-offer", "new", { id: "3" });
  gate.confirm("a");
  assert.deepEqual(state.sent, [["ice-candidate", "c2"], ["video-offer", "new"]]);
});

test("a plain resend of a queued offer keeps the first send's callback", () => {
  const { gate } = setup();
  let sent = 0;
  gate.send("video-offer", 1, { id: "1", onSent: () => (sent += 1) });
  gate.send("video-offer", 1, { id: "1" });
  gate.confirm("a");
  assert.equal(sent, 1);
});

test("stale and expired items are dropped, and onSent runs only on a real send", () => {
  const { state, gate } = setup();
  let current = true;
  const marked = [];
  gate.send("video-offer", 1, { isCurrent: () => current, onSent: () => marked.push("offer") });
  gate.send("camera-state", 2);
  current = false;
  state.now += SIGNAL_TTL_MS + 1;
  gate.send("request-peer-rebuild", 3, { onSent: () => marked.push("rebuild") });
  assert.deepEqual(marked, []);
  gate.confirm("a");
  assert.deepEqual(events(state), ["request-peer-rebuild"]);
  assert.deepEqual(marked, ["rebuild"]);
  assert.equal(gate.send("video-offer", 4, { isCurrent: () => false }), "stale");
});

test("candidates are capped, and reset forgets everything", () => {
  const { state, gate } = setup();
  for (let i = 0; i < MAX_QUEUED_CANDIDATES + 5; i += 1) gate.send("ice-candidate", i);
  assert.equal(gate.pending().length, MAX_QUEUED_CANDIDATES);
  gate.reset();
  gate.confirm("a");
  assert.deepEqual(state.sent, []);
});

test("after a refusal, what was recently sent goes out again, in order, if still current", () => {
  const { state, gate } = setup();
  gate.confirm("a");
  gate.send("camera-state", "long ago");
  state.now += 30_000;
  let offerCurrent = true;
  const marked = [];
  gate.send("video-offer", "o", { isCurrent: () => offerCurrent, onSent: () => marked.push("offer") });
  gate.send("ice-candidate", "c1");
  gate.send("ice-candidate", "c2");
  gate.send("request-peer-rebuild", "r1");
  state.sent.length = 0;
  gate.close();
  gate.send("request-peer-rebuild", "r2");
  assert.equal(gate.requeueSince(state.now - 1000), 3);
  assert.deepEqual(state.sent, []);
  gate.confirm("a");
  assert.deepEqual(state.sent, [["video-offer", "o"], ["ice-candidate", "c1"], ["ice-candidate", "c2"], ["request-peer-rebuild", "r2"]]);
  assert.deepEqual(marked, ["offer", "offer"]);

  state.sent.length = 0;
  offerCurrent = false;
  gate.close();
  gate.requeueSince(state.now - 1000);
  gate.confirm("a");
  assert.deepEqual(events(state), ["ice-candidate", "ice-candidate", "request-peer-rebuild"]);
});

test("rejoins back off, stop, and are allowed again after a quiet minute", () => {
  let now = 1_000_000;
  const budget = createRejoinBudget({ now: () => now });
  assert.deepEqual(REJOIN_DELAYS_MS.map(() => budget.next()), REJOIN_DELAYS_MS);
  assert.equal(budget.next(), null);
  now += REJOIN_QUIET_MS - 1;
  assert.equal(budget.next(), null);
  now += 2;
  assert.equal(budget.next(), REJOIN_DELAYS_MS[0]);
});

test("a candidate is current only while its ufrag is in the local description", () => {
  const sdp = "v=0\r\na=ice-ufrag:abcd\r\na=ice-pwd:x\r\n";
  assert.equal(candidateIsCurrent({ usernameFragment: "abcd" }, sdp), true);
  assert.equal(candidateIsCurrent({ usernameFragment: "abc" }, sdp), false);
  assert.equal(candidateIsCurrent({ usernameFragment: "abcd" }, ""), false);
  assert.equal(candidateIsCurrent({}, sdp), true);
});
