import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  LIST_PATH,
  POLL_INTERVAL_MS,
  canPoll,
  createPoller,
  fetchListSilently,
  listUrl,
} from "./incompleteProfilesPoll.js";
import { SESSION_ACTIVITY_EVENT, dispatchSessionActivity } from "../../utils/session.js";

// A minimal `window` for utils/session.js, counting session-activity events.
function withActivityCounter(run) {
  const previous = globalThis.window;
  const target = new EventTarget();
  let count = 0;
  target.addEventListener(SESSION_ACTIVITY_EVENT, () => { count += 1; });
  globalThis.window = target;
  return Promise.resolve(run(() => count)).finally(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
}

const okFetch = (calls, body = { rows: [{ _id: "1" }], total: 1, page: 1, totalPages: 1 }) =>
  async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => body }; };

test("polls every 2 seconds", () => {
  assert.equal(POLL_INTERVAL_MS, 2000);
});

test("a poll never fires the session-activity event (an idle admin stays idle)", async () => {
  await withActivityCounter(async (activityCount) => {
    // Control: the event the shared api client fires on every request IS seen by this listener.
    dispatchSessionActivity();
    assert.equal(activityCount(), 1);

    const calls = [];
    const body = await fetchListSilently({ page: 1 }, { fetchImpl: okFetch(calls), getToken: () => "tok", base: "" });
    assert.ok(body);
    const failed = await fetchListSilently({}, { fetchImpl: async () => { throw new Error("offline"); }, base: "" });
    assert.equal(failed, null);

    const poller = createPoller({
      canPoll: () => true,
      tick: () => fetchListSilently({}, { fetchImpl: okFetch(calls), base: "" }),
      setIntervalImpl: () => 1,
      clearIntervalImpl: () => {},
    });
    poller.start();
    await poller.pokeNow();

    assert.equal(calls.length, 2);
    assert.equal(activityCount(), 1, "no activity event from any poll");
  });
});

test("the poll module never imports the shared api client or the session helpers", () => {
  const source = fs.readFileSync(fileURLToPath(new URL("./incompleteProfilesPoll.js", import.meta.url)), "utf8");
  const imports = source.split("\n").filter((line) => /^\s*import\s/.test(line));
  assert.deepEqual(imports, [], `unexpected imports: ${imports.join(" | ")}`);
  assert.ok(!/dispatchSessionActivity/.test(source.replace(/^\s*\/\/.*$/gm, "")));
});

test("the request: plain GET with the admin token, cookies included, the list params in the URL", async () => {
  const calls = [];
  await fetchListSilently(
    { page: 2, limit: 20, sort: "newest", step: "typing", q: "asha rao", method: "" },
    { fetchImpl: okFetch(calls), getToken: () => "access-token", base: "" },
  );
  const { url, init } = calls[0];
  assert.equal(url, `${LIST_PATH}?page=2&limit=20&sort=newest&step=typing&q=asha+rao`);
  assert.equal(init.method, "GET");
  assert.equal(init.credentials, "include");
  assert.equal(init.headers.Authorization, "Bearer access-token");
  assert.equal(init.headers["X-Auth-Role"], "admin");
});

test("no token in memory: no Authorization header (the admin cookie still authenticates)", async () => {
  const calls = [];
  await fetchListSilently({}, { fetchImpl: okFetch(calls), getToken: () => "", base: "" });
  assert.equal(calls[0].init.headers.Authorization, undefined);
});

test("a failed poll (401, 500, bad JSON, network) returns null and never throws", async () => {
  for (const fetchImpl of [
    async () => ({ ok: false, status: 401, json: async () => ({}) }),
    async () => ({ ok: false, status: 500, json: async () => ({}) }),
    async () => ({ ok: true, json: async () => { throw new SyntaxError("bad"); } }),
    async () => { throw new TypeError("network"); },
    null,
  ]) {
    assert.equal(await fetchListSilently({}, { fetchImpl, base: "" }), null);
  }
});

test("listUrl: same origin by default, or the configured API base", () => {
  assert.equal(listUrl({}, ""), LIST_PATH);
  assert.equal(listUrl({ page: 1 }, "https://api.example.com/"), `https://api.example.com${LIST_PATH}?page=1`);
});

test("pause rules: tab hidden, delete or View dialog open, rows selected, a delete running, a request in flight", () => {
  const idle = { hidden: false, confirmOpen: false, viewOpen: false, selectedCount: 0, busy: false, inFlight: false };
  assert.equal(canPoll(idle), true);
  for (const [key, value] of [
    ["hidden", true],
    ["confirmOpen", true],
    ["viewOpen", true],
    ["selectedCount", 1],
    ["busy", true],
    ["inFlight", true],
  ]) {
    assert.equal(canPoll({ ...idle, [key]: value }), false, key);
  }
});

test("the poller ticks on its interval only while allowed, and stops cleanly", () => {
  let intervalFn = null;
  let cleared = false;
  let allowed = true;
  let ticks = 0;
  const poller = createPoller({
    intervalMs: 2000,
    canPoll: () => allowed,
    tick: () => { ticks += 1; },
    setIntervalImpl: (fn, ms) => { assert.equal(ms, 2000); intervalFn = fn; return 7; },
    clearIntervalImpl: (id) => { assert.equal(id, 7); cleared = true; },
  });
  poller.start();
  poller.start(); // idempotent
  intervalFn();
  intervalFn();
  allowed = false; // e.g. a row got selected
  intervalFn();
  assert.equal(ticks, 2);
  allowed = true;
  poller.pokeNow(); // tab visible again
  assert.equal(ticks, 3);
  poller.stop();
  assert.equal(cleared, true);
  assert.equal(poller.isRunning(), false);
});

test("fetchJsonSilently: a silent GET of any admin path, null on any failure", async () => {
  const { fetchJsonSilently } = await import("./incompleteProfilesPoll.js");
  const calls = [];
  const ok = async (url, init) => { calls.push([url, init]); return { ok: true, json: async () => ({ a: 1 }) }; };
  assert.deepEqual(await fetchJsonSilently("/api/admin/doctors/9", { fetchImpl: ok, getToken: () => "tok", base: "http://x/" }), { a: 1 });
  assert.equal(calls[0][0], "http://x/api/admin/doctors/9");
  assert.equal(calls[0][1].headers.Authorization, "Bearer tok");
  assert.equal(await fetchJsonSilently("/p", { fetchImpl: async () => ({ ok: false }) }), null);
  assert.equal(await fetchJsonSilently("/p", { fetchImpl: async () => { throw new Error("net"); } }), null);
});
