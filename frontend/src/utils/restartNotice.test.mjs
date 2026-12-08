import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { attachRestartNotice, restartNoticeEnabled, NOTICE_MAX_MS, RESTART_DELAY_MS, RESTART_DELAY_MAX_MS } from "./restartNotice.js";

function setup() {
  const socket = new EventEmitter();
  const delays = { delay: 1000, max: 30000 };
  const property = (key) => (value) => (value === undefined ? delays[key] : (delays[key] = value));
  socket.io = { reconnectionDelay: property("delay"), reconnectionDelayMax: property("max") };
  const seen = [];
  const timers = [];
  const detach = attachRestartNotice(socket, {
    onChange: (value) => seen.push(value),
    setTimer: (fn, ms) => timers.push({ fn, ms }),
    clearTimer: () => {},
  });
  return { socket, delays, seen, timers, detach };
}

test("off unless set", () => {
  assert.equal(restartNoticeEnabled(undefined), false);
  assert.equal(restartNoticeEnabled("1"), true);
});

test("nothing changes until the server says so", () => {
  const { socket, delays, seen } = setup();
  socket.emit("connect");
  assert.deepEqual(delays, { delay: 1000, max: 30000 });
  assert.deepEqual(seen, []);
});

test("quick reconnect while restarting, usual delays back once connected", () => {
  const { socket, delays, seen } = setup();
  socket.emit("server-restarting");
  socket.emit("server-restarting");
  assert.deepEqual(delays, { delay: RESTART_DELAY_MS, max: RESTART_DELAY_MAX_MS });
  socket.emit("connect");
  assert.deepEqual(delays, { delay: 1000, max: 30000 });
  assert.deepEqual(seen, [true, true, false]);
});

test("the notice gives up if the server does not come back, and detaching restores", () => {
  const first = setup();
  first.socket.emit("server-restarting");
  assert.equal(first.timers[0].ms, NOTICE_MAX_MS);
  first.timers[0].fn();
  assert.deepEqual(first.delays, { delay: 1000, max: 30000 });

  const second = setup();
  second.socket.emit("server-restarting");
  second.detach();
  assert.deepEqual(second.delays, { delay: 1000, max: 30000 });
  assert.equal(second.socket.listenerCount("server-restarting"), 0);
});
