// Characterization: one side's SIGNALING is lost for longer than the server's leave grace while the peer-to-peer media keeps
// working. Today the other side is told "participant-left (grace_expired)" and HOLDS the call (utils/keepLiveCall.js): same
// connection, no rebuild; when signaling returns the cut side joins the room again and the call carries on.
// Run from frontend/:  node --test tests/e2e/videoCall/heldCall.e2e.test.mjs
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startCallStack, snapshot, waitConnected, waitMediaFlowing, skipReason } from "./callStack.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CUT_MS = 14000; // longer than both leave graces of the test stack (appointment 1.5 s, direct 5 s)

const liveConnection = (page) => page.evaluate(() => window.__pcs.findLastIndex((pc) => pc.connectionState === "connected"));
const stateOf = (page, index) => page.evaluate((i) => ({ connection: window.__pcs[i].connectionState, signaling: window.__pcs[i].signalingState }), index);
const toldGraceExpired = (page, event) => page.waitForFunction((name) => window.__received.some((r) => r.event === name && r.reason === "grace_expired"), event, { timeout: 15000 });

async function heldThenBack(stays, cut, leftEvent) {
  await sleep(2000);
  const before = { stays: await snapshot(stays), cut: await snapshot(cut) };
  const index = { stays: await liveConnection(stays), cut: await liveConnection(cut) };

  await cut.evaluate((ms) => window.__cutSignaling(ms), CUT_MS);
  await toldGraceExpired(stays, leftEvent);
  await sleep(3000); // longer than the held call's own 2 s check
  await Promise.all([waitMediaFlowing(stays), waitMediaFlowing(cut)]);
  assert.deepEqual(await stateOf(stays, index.stays), { connection: "connected", signaling: "stable" }, "held, not closed");
  assert.equal((await snapshot(stays)).peerConnections, before.stays.peerConnections, "no rebuild while held");

  await cut.waitForFunction(([name, n]) => window.__emits.filter((e) => e === name).length > n, [leftEvent === "participant-left" ? "join-appointment-room" : "join-direct-room", before.cut.joins], { timeout: 30000 });
  await sleep(15000); // past the 12 s "rebuild if the restart did not help" timer
  const now = { stays: await snapshot(stays), cut: await snapshot(cut) };
  // TODAY the appointment page often sends its join twice after a reconnect (about 2 runs in 3: 3 joins in all, not 2); the
  // server copes, nothing is rebuilt. Pinned as "once or twice", not fixed in Phase 1 (recorded as an observation, not a bug).
  assert.ok([1, 2].includes(now.cut.joins - before.cut.joins), `the cut side joins again, once or twice (joins: ${before.cut.joins} -> ${now.cut.joins})`);
  assert.equal(now.stays.leaves + now.cut.leaves, 0, "nobody left the room");
  for (const side of ["stays", "cut"]) {
    assert.equal(now[side].peerConnections, before[side].peerConnections, `${side}: same peer connection throughout`);
    assert.equal((await stateOf(side === "stays" ? stays : cut, index[side])).connection, "connected");
  }
  await Promise.all([waitMediaFlowing(stays), waitMediaFlowing(cut)]);
}

describe("held call, appointment", { skip: skipReason || false }, () => {
  let s;
  before(async () => { s = await startCallStack(); });
  after(async () => { await s?.stop(); });

  test("patient's signaling gone past the grace: the doctor holds the call, then it carries on", async () => {
    const id = s.stack.ids.appointmentId;
    const patient = await s.open("patient", `/video-call/${id}`, "?role=user");
    const doctor = await s.open("doctor", `/video-call/${id}`, "?role=doctor");
    await Promise.all([waitConnected(patient), waitConnected(doctor)]);
    await heldThenBack(doctor, patient, "participant-left");
  });
});

describe("held call, direct", { skip: skipReason || false }, () => {
  let s;
  before(async () => { s = await startCallStack(); });
  after(async () => { await s?.stop(); });

  test("guest's signaling gone past the grace: the host holds the call, then it carries on", async () => {
    const join = async (name) => {
      const page = await s.open(`guest-${name}`, `/direct-video-call/${s.stack.ids.directRoomId}`);
      await page.getByLabel("Your name").fill(name);
      await page.getByRole("button", { name: "Join now" }).click();
      return page;
    };
    const host = await join("Host");
    const guest = await join("Guest");
    await Promise.all([waitConnected(host), waitConnected(guest)]);
    await heldThenBack(host, guest, "direct-participant-left");
  });
});
