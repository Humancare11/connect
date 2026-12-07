import test from "node:test";
import assert from "node:assert/strict";
import { onEveryConnect } from "./onEveryConnect.js";

function fakeSocket(connected) {
  const handlers = new Set();
  return {
    connected,
    on: (_e, fn) => handlers.add(fn),
    off: (_e, fn) => handlers.delete(fn),
    connect() {
      this.connected = true;
      handlers.forEach((fn) => fn());
    },
  };
}

test("not connected yet: registers once on connect, and again after each reconnect", () => {
  const socket = fakeSocket(false);
  let calls = 0;
  onEveryConnect(socket, () => (calls += 1));
  assert.equal(calls, 0);
  socket.connect();
  socket.connect();
  assert.equal(calls, 2);
});

test("already connected: registers at once; after stop nothing runs", () => {
  const socket = fakeSocket(true);
  let calls = 0;
  const stop = onEveryConnect(socket, () => (calls += 1));
  assert.equal(calls, 1);
  stop();
  socket.connect();
  assert.equal(calls, 1);
});
