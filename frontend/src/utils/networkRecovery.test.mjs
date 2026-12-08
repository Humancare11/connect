import test from "node:test";
import assert from "node:assert/strict";
import { createNetworkRecovery, fastReconnectEnabled } from "./networkRecovery.js";

// A manual clock: timers run only when advance() is called.
function harness(over = {}) {
  let t = 0;
  let timers = [];
  let id = 0;
  const calls = { probe: 0, reconnect: 0, restart: 0 };
  const st = { alive: true, confirmed: true, iceHealthy: false, online: true, probeDelay: 0, ...over.state };
  const api = createNetworkRecovery({
    now: () => t,
    setTimer: (fn, ms) => { timers.push({ id: ++id, at: t + ms, fn }); return id; },
    clearTimer: (h) => { timers = timers.filter((x) => x.id !== h); },
    isOnline: () => st.online,
    probeSocket: () => { calls.probe += 1; return new Promise((r) => api._setTimer(() => r(st.alive), st.probeDelay)); },
    reconnectSocket: () => { calls.reconnect += 1; st.alive = true; if (st.confirmAfterMs !== undefined) { st.confirmed = false; api._setTimer(() => { st.confirmed = true; }, st.confirmAfterMs); } },
    isJoinConfirmed: () => st.confirmed,
    isIceHealthy: () => st.iceHealthy,
    restartIce: () => { calls.restart += 1; },
    ...over.opts,
  });
  api._setTimer = (fn, ms) => { timers.push({ id: ++id, at: t + ms, fn }); };
  const advance = async (ms) => {
    const end = t + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      t = next.at;
      next.fn();
      for (let i = 0; i < 5; i++) await Promise.resolve();
    }
    t = end;
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  return { api, calls, st, advance, now: () => t };
}

test("flag: unset or 0 is off, 1/true/on is on", () => {
  assert.equal(fastReconnectEnabled(undefined), false);
  assert.equal(fastReconnectEnabled(""), false);
  assert.equal(fastReconnectEnabled("0"), false);
  assert.equal(fastReconnectEnabled("1"), true);
  assert.equal(fastReconnectEnabled("true"), true);
});

test("disabled: no trigger does anything", async () => {
  const h = harness({ opts: { enabled: false } });
  h.api.trigger("online");
  h.api.onIceState("disconnected");
  await h.advance(30_000);
  assert.deepEqual(h.calls, { probe: 0, reconnect: 0, restart: 0 });
});

test("healthy socket and ICE restart needed: probe first, no reconnect, one restart", async () => {
  const h = harness();
  h.api.trigger("online");
  await h.advance(600);
  assert.deepEqual(h.calls, { probe: 1, reconnect: 0, restart: 1 });
});

test("dead socket: reconnect, wait for join confirmation, only then restart ICE", async () => {
  const h = harness({ state: { alive: false, confirmAfterMs: 3000 } });
  h.api.trigger("online");
  await h.advance(1000);
  assert.equal(h.calls.reconnect, 1);
  assert.equal(h.calls.restart, 0, "must not restart before the join is confirmed");
  await h.advance(3000);
  assert.equal(h.calls.restart, 1);
});

test("ICE already connected once the socket is confirmed: no restart", async () => {
  const h = harness({ state: { iceHealthy: true } });
  h.api.trigger("connection_change");
  await h.advance(600);
  assert.equal(h.calls.restart, 0);
  assert.equal(h.calls.probe, 1);
});

test("join never confirmed: no restart, and it retries once per rate-limit window (never faster)", async () => {
  const h = harness({ state: { confirmed: false } });
  h.api.trigger("online");
  await h.advance(40_000);
  assert.equal(h.calls.restart, 0);
  assert.ok(h.calls.probe >= 2 && h.calls.probe <= 3, `probes ${h.calls.probe}`);
  h.st.confirmed = true;
  await h.advance(12_000);
  assert.equal(h.calls.restart, 1, "restarts as soon as the join is confirmed");
});

test("ICE disconnected shorter than 2 s that comes back: nothing happens", async () => {
  const h = harness();
  h.api.onIceState("disconnected");
  await h.advance(1500);
  h.api.onIceState("connected");
  await h.advance(5000);
  assert.deepEqual(h.calls, { probe: 0, reconnect: 0, restart: 0 });
});

test("ICE disconnected for more than 2 s triggers one recovery", async () => {
  const h = harness();
  h.api.onIceState("disconnected");
  h.api.onIceState("failed"); // second event must not start a second timer
  await h.advance(3000);
  assert.equal(h.calls.probe, 1);
  assert.equal(h.calls.restart, 1);
});

test("offline at run time: nothing is sent, the next online event recovers", async () => {
  const h = harness({ state: { online: false } });
  h.api.trigger("offline");
  await h.advance(600);
  assert.deepEqual(h.calls, { probe: 0, reconnect: 0, restart: 0 });
  h.st.online = true;
  h.api.trigger("online"); // straight after the offline one: it did not use up the window
  await h.advance(600);
  assert.equal(h.calls.restart, 1, "online right after offline recovers at once");
  h.st.online = true;
  await h.advance(10_000);
  h.api.trigger("online");
  await h.advance(600);
  assert.equal(h.calls.restart, 2);
});

test("storm: 5 offline/online flips in 20 s -> at most one recovery per 10 s, and one after the last flip", async () => {
  const h = harness();
  const starts = [];
  for (let i = 0; i < 5; i++) {
    h.st.online = false;
    h.api.trigger("offline");
    await h.advance(2000);
    h.st.online = true;
    h.api.trigger("online");
    starts.push(h.now());
    await h.advance(2000);
  }
  await h.advance(15_000);
  assert.ok(h.calls.probe <= 3, `probes ${h.calls.probe} (20 s of flips + window)`);
  assert.ok(h.calls.probe >= 1);
  assert.ok(h.calls.restart >= 1, "the call must end up with a restart after the last flip");
  assert.ok(h.calls.restart <= 3);
});

test("two triggers inside the 10 s window are coalesced into one deferred recovery", async () => {
  const h = harness();
  h.api.trigger("online");
  await h.advance(600); // run 1
  h.api.trigger("connection_change");
  await h.advance(600);
  h.api.trigger("online");
  await h.advance(600);
  assert.equal(h.calls.probe, 1, "nothing yet inside the window");
  await h.advance(9000);
  assert.equal(h.calls.probe, 2, "exactly one deferred run at the end of the window");
});

test("dispose cancels everything", async () => {
  const h = harness();
  h.api.trigger("online");
  h.api.onIceState("disconnected");
  h.api.dispose();
  await h.advance(30_000);
  assert.deepEqual(h.calls, { probe: 0, reconnect: 0, restart: 0 });
});
