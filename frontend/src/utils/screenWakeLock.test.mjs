import test from "node:test";
import assert from "node:assert/strict";
import { createScreenWakeLock, wakeLockEnabled } from "./screenWakeLock.js";

function fakes({ fail = false } = {}) {
  const listeners = new Map();
  const doc = {
    visibilityState: "visible",
    addEventListener: (t, fn) => listeners.set(t, fn),
    removeEventListener: (t) => listeners.delete(t),
    fire: (t) => listeners.get(t)?.(),
    has: (t) => listeners.has(t),
  };
  const requests = [];
  const nav = {
    wakeLock: {
      request: async (type) => {
        requests.push(type);
        if (fail) throw Object.assign(new Error("no"), { name: "NotAllowedError" });
        const s = {
          released: false,
          handlers: [],
          addEventListener: (t, fn) => s.handlers.push(fn),
          release: async () => {
            s.released = true;
            s.handlers.forEach((fn) => fn());
          },
        };
        nav.last = s;
        return s;
      },
    },
  };
  return { doc, nav, requests };
}

const tick = () => new Promise((r) => setImmediate(r));

test("flag is off unless set", () => {
  assert.equal(wakeLockEnabled(undefined), false);
  assert.equal(wakeLockEnabled("1"), true);
});

test("start takes a screen lock, stop releases it", async () => {
  const { doc, nav, requests } = fakes();
  const lock = createScreenWakeLock({ nav, doc });
  await lock.start();
  assert.deepEqual(requests, ["screen"]);
  assert.equal(lock.held, true);
  await lock.stop();
  assert.equal(nav.last.released, true);
  assert.equal(lock.held, false);
  assert.equal(doc.has("visibilitychange"), false);
});

test("taken again when the page becomes visible after the browser released it", async () => {
  const { doc, nav, requests } = fakes();
  const lock = createScreenWakeLock({ nav, doc });
  await lock.start();
  // Page hidden: the browser releases the lock by itself.
  doc.visibilityState = "hidden";
  await nav.last.release();
  assert.equal(lock.held, false);
  doc.fire("visibilitychange"); // still hidden: nothing
  await tick();
  assert.equal(requests.length, 1);
  doc.visibilityState = "visible";
  doc.fire("visibilitychange");
  await tick();
  assert.equal(requests.length, 2);
  assert.equal(lock.held, true);
  await lock.stop();
});

test("visible again while still held does not ask twice", async () => {
  const { doc, nav, requests } = fakes();
  const lock = createScreenWakeLock({ nav, doc });
  await lock.start();
  doc.fire("visibilitychange");
  await tick();
  assert.equal(requests.length, 1);
  await lock.stop();
});

test("no API: does nothing and never throws", async () => {
  const lock = createScreenWakeLock({ nav: {}, doc: { visibilityState: "visible" } });
  assert.equal(lock.supported, false);
  await lock.start();
  await lock.stop();
  assert.equal(lock.held, false);
});

test("a refused request is logged, not thrown", async () => {
  const { doc, nav } = fakes({ fail: true });
  const events = [];
  const lock = createScreenWakeLock({ nav, doc, log: (e, d) => events.push([e, d]) });
  await lock.start();
  assert.deepEqual(events, [["wake_lock_failed", { name: "NotAllowedError" }]]);
  assert.equal(lock.held, false);
  await lock.stop();
});

test("stop before the request finishes releases the late lock", async () => {
  const { doc, nav } = fakes();
  const lock = createScreenWakeLock({ nav, doc });
  const started = lock.start();
  await lock.stop();
  await started;
  await tick();
  assert.equal(lock.held, false);
});
