import test from "node:test";
import assert from "node:assert/strict";
import { glareFixEnabled, makeLocalOffer } from "./offerGlare.js";

const fakePc = (log) => ({
  signalingState: "stable",
  async createOffer() {
    log.push("create");
    return { type: "offer" };
  },
  async setLocalDescription() {
    log.push("setLocal");
    this.signalingState = "have-local-offer";
  },
});
// Returns each value once, in order.
const stashes = (...values) => () => values.shift() ?? null;
const run = (over = {}) => {
  const log = [];
  const pc = fakePc(log);
  const restashed = [];
  return makeLocalOffer({
    pc,
    takeStash: stashes(),
    rollback: async () => (log.push("rollback"), true),
    restash: (o) => restashed.push(o),
    ...over,
  }).then((result) => ({ result, log, restashed }));
};

test("the flag is off unless set", () => {
  for (const v of [undefined, "", "0", "false"]) assert.equal(glareFixEnabled(v), false);
  for (const v of ["1", "true", "ON"]) assert.equal(glareFixEnabled(v), true);
});

test("no waiting offer: ours is sent", async () => {
  const { result, log } = await run();
  assert.equal(result.outcome, "send");
  assert.deepEqual(log, ["create", "setLocal"]);
});

test("their offer arrived during createOffer: ours is never applied", async () => {
  const { result, log } = await run({ takeStash: stashes("theirs") });
  assert.deepEqual(result, { outcome: "yield", stashed: "theirs" });
  assert.deepEqual(log, ["create"]);
});

test("their offer arrived during setLocalDescription: ours is rolled back", async () => {
  const { result, log } = await run({ takeStash: stashes(null, "theirs") });
  assert.deepEqual(result, { outcome: "yield", stashed: "theirs" });
  assert.deepEqual(log, ["create", "setLocal", "rollback"]);
});

test("a browser that cannot roll back keeps the old behaviour", async () => {
  const { result, restashed } = await run({ takeStash: stashes(null, "theirs"), rollback: async () => false });
  assert.equal(result.outcome, "send");
  assert.deepEqual(restashed, ["theirs"]);
});
