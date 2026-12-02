import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { createCallClock } from "./callClock.js";

test("counts seconds only while started, keeps the count when stopped, continues when started again", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const clock = createCallClock();
    assert.equal(clock.getSeconds(), 0);
    mock.timers.tick(5000);
    assert.equal(clock.getSeconds(), 0, "not started: no counting");
    clock.start();
    mock.timers.tick(3000);
    assert.equal(clock.getSeconds(), 3);
    clock.start(); // a second start does not add a second interval
    mock.timers.tick(2000);
    assert.equal(clock.getSeconds(), 5);
    clock.stop();
    mock.timers.tick(4000);
    assert.equal(clock.getSeconds(), 5, "stopped: the count stays");
    clock.start();
    mock.timers.tick(1000);
    assert.equal(clock.getSeconds(), 6, "started again: it carries on, it does not restart at 0");
  } finally {
    mock.timers.reset();
  }
});

test("tells listeners on every tick, and not after they unsubscribe", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const clock = createCallClock();
    let calls = 0;
    const unsubscribe = clock.subscribe(() => { calls += 1; });
    clock.start();
    mock.timers.tick(3000);
    assert.equal(calls, 3);
    unsubscribe();
    mock.timers.tick(2000);
    assert.equal(calls, 3);
    clock.stop();
  } finally {
    mock.timers.reset();
  }
});
