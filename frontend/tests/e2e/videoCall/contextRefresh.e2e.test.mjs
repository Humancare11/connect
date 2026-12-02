// What happens to a live call when the signed-in user / doctor object (and with it the appointment object) is replaced mid-call
// (a profile refresh hands out a new object with the same content). It must change nothing: same connection, no leave, no rejoin.
// History: until Phase T1 the appointment call tore itself down and set up again here (the appointment-load effect depended on the user
// and doctor OBJECTS, VideoCall.jsx); it now depends on their ids, and these tests say "the call stays up", like the direct call.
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

    test("nothing happens: same connection, no leave, no rejoin, media keeps flowing", async () => {
      const mine = pages[side];
      const peer = pages[side === "patient" ? "doctor" : "patient"];
      const before = { mine: await snapshot(mine), peer: await snapshot(peer) };
      const myConnection = await liveConnection(mine);
      const peerConnection = await liveConnection(peer);

      await mine.evaluate((who) => (who === "patient" ? window.__app.replaceUser() : window.__app.replaceDoctor()), side);
      await sleep(500);
      await mine.evaluate((who) => (who === "patient" ? window.__app.replaceUser() : window.__app.replaceDoctor()), side);
      await sleep(6000);

      const now = { mine: await snapshot(mine), peer: await snapshot(peer) };
      assert.equal(await isClosed(mine, myConnection), false, "this side's connection stays open");
      assert.equal(await isClosed(peer, peerConnection), false, "the other side's connection stays open");
      assert.equal(now.mine.peerConnections, before.mine.peerConnections, "no new peer connection");
      assert.equal(now.peer.peerConnections, before.peer.peerConnections);
      assert.equal(now.mine.leaves, before.mine.leaves, "no leave");
      assert.equal(now.mine.joins, before.mine.joins, "no rejoin");
      assert.equal(now.mine.path, before.mine.path, "the page stays on the call");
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
