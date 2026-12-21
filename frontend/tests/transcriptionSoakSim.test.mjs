// The simulated soak, 10 simulated minutes (about 1 s of computer time): two engines, the fake call server and the fake HTTP server,
// with a socket drop, 20 s offline, a token that runs out, a stuck voice item and a background tab. Run: node --test tests/transcriptionSoakSim.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { runSimSoak } from "./soak/simSoak.mjs";

test("soak (simulated, 10 min, all Phase B/D switches on): every saved line reaches the other side, no stall over 10 s, every line spoken or skipped on purpose, memory flat", async () => {
  const r = await runSimSoak({ minutes: 10, quiet: true });
  assert.deepEqual(r.events, { drop: 1, offline: 1, token: 1, stuckTts: 1, background: 1 });
  for (const side of r.results) {
    assert.ok(side.saved > 40, `${side.role}: lines were said`);
    assert.deepEqual(side.pass, { deliveredEqualsSaved: true, noStall: true, voice: true, memory: true }, JSON.stringify(side));
  }
  assert.equal(r.stuckTtsHit.patient, 1, "the stuck voice item happened");
  assert.equal(r.results.find((x) => x.role === "patient").voiceSkippedOnPurpose, 1, "...and was skipped, the queue went on");
  assert.ok(r.ok);
});

test("soak (simulated, 10 min) with every switch OFF (the old behaviour): lines are lost in the drops and the stuck voice item blocks the queue", async () => {
  const r = await runSimSoak({ minutes: 10, quiet: true, flagsOff: true });
  assert.equal(r.ok, false);
  assert.ok(r.results.some((side) => side.missing > 0), "lines lost");
  assert.ok(r.results.find((x) => x.role === "patient").voicePlayed < r.results.find((x) => x.role === "patient").voiceExpected - 5, "voice stuck");
});
