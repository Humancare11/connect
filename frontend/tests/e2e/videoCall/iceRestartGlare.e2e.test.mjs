// Characterization: ICE restart and offer glare on a live call, appointment and direct. What the app does TODAY:
//   • a restart request is ignored while the connection looks healthy;
//   • when it does not (here the page only REPORTS "disconnected"; the network is untouched, the negotiation is real), the side that
//     is asked sends an ICE-restart offer and the SAME peer connection gets new ICE credentials - no rebuild;
//   • when both sides are asked at the same moment their offers cross, and both end up stable on the same connections.
//
// KNOWN BUG, pinned here, not fixed: at the FIRST restart, the side that made the original offer (appointment: the patient; direct,
// in this set-up: the host) keeps its old ICE credentials, so that end does not restart, although the app logs
// "ice_restart_offer_sent". A bare Chromium with no app code does the same when iceCandidatePoolSize > 0 (the app uses 10); with 0
// the first restart does change them. Other browsers, and a restart during a real outage: not checked.
// Run from frontend/:  node --test tests/e2e/videoCall/iceRestartGlare.e2e.test.mjs
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startCallStack, waitConnected, waitMediaFlowing, skipReason } from "./callStack.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const view = (page) => page.evaluate(() => {
  const index = window.__pcs.findLastIndex((pc) => pc.connectionState === "connected");
  const pc = window.__pcs[index];
  const ufrag = (d) => d?.sdp?.match(/a=ice-ufrag:(\S+)/)?.[1];
  return {
    index,
    peerConnections: window.__pcs.length,
    signaling: pc?.signalingState,
    local: ufrag(pc?.localDescription),
    remote: ufrag(pc?.remoteDescription),
    offers: window.__emits.filter((e) => /video-offer$/.test(e)).length,
  };
});

const settled = async (a, b) => {
  await sleep(6000);
  const [va, vb] = [await view(a), await view(b)];
  assert.equal(va.signaling, "stable", JSON.stringify(va));
  assert.equal(vb.signaling, "stable", JSON.stringify(vb));
  assert.equal(va.local, vb.remote, "the two ends agree on the ICE credentials");
  assert.equal(vb.local, va.remote, "the two ends agree on the ICE credentials");
  await Promise.all([waitMediaFlowing(a), waitMediaFlowing(b)]);
  return [va, vb];
};

function scenarios(kind, start) {
  describe(`ICE restart and offer glare: ${kind}`, { skip: skipReason || false }, () => {
    let s;
    let call; // { a, b, request: [event, payload], originalOfferer }
    before(async () => {
      s = await startCallStack();
      call = await start(s);
      await Promise.all([waitConnected(call.a), waitConnected(call.b)]);
      await sleep(3000);
    });
    after(async () => { await s?.stop(); });

    const ask = (from) => from.evaluate(([event, payload]) => window.__send(event, payload), call.request);

    test("a restart request on a healthy connection is ignored", async () => {
      const before = [await view(call.a), await view(call.b)];
      await ask(call.a);
      await sleep(3000);
      await ask(call.b);
      await sleep(3000);
      assert.deepEqual([await view(call.a), await view(call.b)], before);
    });

    // side `asked` sees its path lost and is asked by the other side; returns what both looked like before and after
    async function restartOn(asked) {
      const asker = asked === "a" ? "b" : "a";
      const before = { a: await view(call.a), b: await view(call.b) };
      await call[asked].evaluate(() => window.__reportDisconnected());
      await ask(call[asker]);
      await call[asked].waitForFunction((n) => window.__emits.filter((e) => /video-offer$/.test(e)).length > n, before[asked].offers, { timeout: 10000 });
      await call[asked].evaluate(() => window.__healthyAgain());
      const [a, b] = await settled(call.a, call.b);
      assert.deepEqual([a.index, a.peerConnections, b.index, b.peerConnections], [before.a.index, before.a.peerConnections, before.b.index, before.b.peerConnections], "no rebuild");
      return { before, a, b };
    }
    const restarted = ({ before, a, b }) => {
      assert.notEqual(a.local, before.a.local, "new ICE credentials on a");
      assert.notEqual(b.local, before.b.local, "new ICE credentials on b");
    };

    test("TODAY (bug): at the first restart the side that made the original offer keeps its old ICE credentials", async () => {
      const result = await restartOn("b");
      const side = call.originalOfferer;
      assert.equal(result[side].local, result.before[side].local);
    });

    test("side a asked: it restarts ICE on the same connection", async () => {
      restarted(await restartOn("a"));
    });

    test("side b asked again: this second time it does restart ICE", async () => {
      await sleep(8000); // past the app's own minimum gap between restarts
      restarted(await restartOn("b"));
    });

    test("both sides asked at the same moment: the offers cross and both settle on the same connections", async () => {
      await sleep(8000); // past the app's own minimum gap between restarts
      const before = { a: await view(call.a), b: await view(call.b) };
      await Promise.all([call.a.evaluate(() => window.__reportDisconnected()), call.b.evaluate(() => window.__reportDisconnected())]);
      await Promise.all([ask(call.a), ask(call.b)]);
      for (const side of ["a", "b"]) {
        await call[side].waitForFunction((n) => window.__emits.filter((e) => /video-offer$/.test(e)).length > n, before[side].offers, { timeout: 10000 });
      }
      await Promise.all([call.a.evaluate(() => window.__healthyAgain()), call.b.evaluate(() => window.__healthyAgain())]);
      const [a, b] = await settled(call.a, call.b);
      assert.notEqual(a.local, before.a.local);
      assert.notEqual(b.local, before.b.local);
      assert.deepEqual([a.index, a.peerConnections, b.index, b.peerConnections], [before.a.index, before.a.peerConnections, before.b.index, before.b.peerConnections], "no rebuild");
    });
  });
}

scenarios("appointment (a = doctor, b = patient)", async (s) => {
  const id = s.stack.ids.appointmentId;
  const b = await s.open("patient", `/video-call/${id}`, "?role=user");
  const a = await s.open("doctor", `/video-call/${id}`, "?role=doctor");
  return { a, b, request: ["ice-restart-request", { appointmentId: id }], originalOfferer: "b" };
});

scenarios("direct (a = host, b = guest)", async (s) => {
  const roomId = s.stack.ids.directRoomId;
  const join = async (name) => {
    const page = await s.open(`guest-${name}`, `/direct-video-call/${roomId}`);
    await page.getByLabel("Your name").fill(name);
    await page.getByRole("button", { name: "Join now" }).click();
    return page;
  };
  const a = await join("Host");
  const b = await join("Guest");
  return { a, b, request: ["direct-ice-restart-request", { roomId }], originalOfferer: "a" };
});
