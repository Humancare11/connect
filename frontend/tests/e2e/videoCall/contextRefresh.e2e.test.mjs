// Characterization: what happens to a live call when the signed-in user / doctor object (and with it the appointment object) is
// replaced mid-call. These tests pin TODAY's behaviour; they do not say it is right.
//
// KNOWN BUG, pinned here, not fixed: on the appointment call, replacing the user or doctor object - even with identical content -
// reloads the appointment (VideoCall.jsx, effect on [appointmentId, doctor, user, ...]), and the new appointment object tears the
// whole call down and sets it up again (main call effect depends on `appt`). The media stops for a few seconds on both sides.
// When it is fixed, the appointment tests below must be changed to "nothing happens", like the direct call one.
//
// Run from frontend/:  node --test tests/e2e/videoCall/contextRefresh.e2e.test.mjs
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startCallStack, snapshot, waitConnected, waitMediaFlowing, skipReason } from "./callStack.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const liveConnection = (page) => page.evaluate(() => window.__pcs.findLastIndex((pc) => pc.connectionState === "connected"));
const isClosed = (page, index) => page.evaluate((i) => window.__pcs[i].signalingState === "closed", index);

for (const side of ["patient", "doctor"]) {
  describe(`appointment call: the ${side}'s signed-in object is replaced mid-call`, { skip: skipReason || false }, () => {
    let s;
    let pages;
    before(async () => {
      s = await startCallStack();
      const id = s.stack.ids.appointmentId;
      pages = { patient: await s.open("patient", `/video-call/${id}`, "?role=user") };
      pages.doctor = await s.open("doctor", `/video-call/${id}`, "?role=doctor");
      await Promise.all([waitConnected(pages.patient), waitConnected(pages.doctor)]);
      await sleep(2000);
    });
    after(async () => { await s?.stop(); });

    test("TODAY (bug): the call is torn down and set up again, then recovers", async () => {
      const mine = pages[side];
      const peer = pages[side === "patient" ? "doctor" : "patient"];
      const before = { mine: await snapshot(mine), peer: await snapshot(peer) };
      const myConnection = await liveConnection(mine);
      const peerConnection = await liveConnection(peer);

      await mine.evaluate((who) => (who === "patient" ? window.__app.replaceUser() : window.__app.replaceDoctor()), side);
      await mine.waitForFunction((i) => window.__pcs[i].signalingState === "closed", myConnection, { timeout: 10000 });
      await Promise.all([waitConnected(mine), waitConnected(peer)]);
      await sleep(3000);

      const now = { mine: await snapshot(mine), peer: await snapshot(peer) };
      assert.ok(now.mine.leaves > before.mine.leaves, "this side left the room");
      assert.ok(now.mine.joins > before.mine.joins, "and joined it again");
      assert.ok(now.mine.peerConnections > before.mine.peerConnections, "with a new peer connection");
      assert.equal(await isClosed(peer, peerConnection), true, "the other side had to replace its connection too");
      assert.equal(now.mine.path, before.mine.path, "the page stays on the call");
      assert.equal(now.mine.openPeerConnections >= 1, true);
      await Promise.all([waitMediaFlowing(mine), waitMediaFlowing(peer)]);
    });
  });
}

describe("direct call: a signed-in object is replaced mid-call", { skip: skipReason || false }, () => {
  let s;
  let host;
  let guest;
  before(async () => {
    s = await startCallStack();
    const callPath = `/direct-video-call/${s.stack.ids.directRoomId}`;
    const join = async (name) => {
      const page = await s.open("guest-" + name, callPath);
      await page.getByLabel("Your name").fill(name);
      await page.getByRole("button", { name: "Join now" }).click();
      return page;
    };
    host = await join("Host");
    guest = await join("Guest");
    await Promise.all([waitConnected(host), waitConnected(guest)]);
    await sleep(2000);
  });
  after(async () => { await s?.stop(); });

  test("nothing happens: same connection, no leave, no rejoin, media keeps flowing", async () => {
    const before = await snapshot(guest);
    const connection = await liveConnection(guest);
    await guest.evaluate(() => window.__app.replaceUser());
    await sleep(500);
    await guest.evaluate(() => window.__app.replaceDoctor());
    await sleep(5000);
    const now = await snapshot(guest);
    assert.equal(await isClosed(guest, connection), false);
    assert.equal(now.peerConnections, before.peerConnections);
    assert.equal(now.joins, before.joins);
    assert.equal(now.leaves, before.leaves);
    await Promise.all([waitMediaFlowing(guest), waitMediaFlowing(host)]);
  });
});
