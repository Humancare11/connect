import { test } from "node:test";
import assert from "node:assert/strict";
import { createSessionManager } from "./sessionManager.js";

const httpError = (status, data = {}) => Object.assign(new Error("http"), { response: { status, data } });

function setup(overrides = {}) {
  const log = { access: [], cleared: 0, saved: [], removed: 0 };
  const mem = {};
  const store = {
    save: (s, t) => { mem[s] = t; log.saved.push(t); },
    read: (s) => mem[s] || "",
    clear: (s) => { delete mem[s]; log.removed += 1; },
  };
  const client = {
    openSession: async () => ({ accessToken: "A1", refreshToken: "R1", expiresIn: 900, user: { id: "u" }, partner: { slug: "p" }, policy: {}, readOnlyFields: ["name"] }),
    refreshSession: async (t) => ({ accessToken: "A-" + t, refreshToken: t + "+" }),
    fetchMe: async () => ({ user: { id: "u" }, partner: { slug: "p" } }),
    endSession: async () => ({ ok: true }),
    ...overrides,
  };
  const manager = createSessionManager({
    slug: "p", client, store, wait: async () => {},
    setAccessToken: (t) => log.access.push(t), clearAccessToken: () => { log.cleared += 1; },
  });
  return { manager, log, mem, client };
}

test("sign in keeps the access token in memory and the refresh token in the store, and returns no tokens", async () => {
  const { manager, log, mem } = setup();
  const session = await manager.signIn("partner-jwt");
  assert.deepEqual(log.access, ["A1"]);
  assert.equal(mem.p, "R1");
  assert.deepEqual(Object.keys(session).sort(), ["partner", "policy", "readOnlyFields", "user"]);
});

test("a refused sign in surfaces the backend code and stores nothing", async () => {
  const { manager, log, mem } = setup({ openSession: async () => { throw httpError(401, { code: "token_expired" }); } });
  await assert.rejects(manager.signIn("x"), { code: "token_expired" });
  assert.equal(log.access.length, 0);
  assert.equal(mem.p, undefined);
});

test("resume without a stored session is token_missing", async () => {
  const { manager } = setup();
  await assert.rejects(manager.resume(), { code: "token_missing" });
});

test("resume refreshes from the stored token, rotates it, then loads the session", async () => {
  const { manager, log, mem } = setup();
  mem.p = "R0";
  const me = await manager.resume();
  assert.equal(me.user.id, "u");
  assert.deepEqual(log.access, ["A-R0"]);
  assert.equal(mem.p, "R0+");
});

test("ten simultaneous refreshes make one call", async () => {
  let calls = 0;
  const { manager, mem } = setup({ refreshSession: async (t) => { calls += 1; await new Promise((r) => setTimeout(r, 5)); return { accessToken: "A", refreshToken: t + "+" }; } });
  mem.p = "R0";
  await manager.resume();
  calls = 0;
  await Promise.all(Array.from({ length: 10 }, () => manager.refresh()));
  assert.equal(calls, 1);
});

test("a definite 401 on refresh ends the session and clears everything", async () => {
  const { manager, log, mem } = setup({ refreshSession: async () => { throw httpError(401, { code: "refresh_invalid" }); } });
  mem.p = "R0";
  await assert.rejects(manager.resume(), { code: "session_ended" });
  assert.equal(mem.p, undefined);
  assert.ok(log.cleared >= 1);
  assert.equal(manager.hasSession(), false);
});

test("policy_inactive on refresh is reported as such and ends the session", async () => {
  const { manager, mem } = setup({ refreshSession: async () => { throw httpError(403, { code: "policy_inactive" }); } });
  mem.p = "R0";
  await assert.rejects(manager.resume(), { code: "policy_inactive" });
  assert.equal(mem.p, undefined);
});

test("a network drop keeps the stored session so a later attempt can work", async () => {
  const { manager, mem } = setup({ refreshSession: async () => { throw Object.assign(new Error("net"), {}); } });
  mem.p = "R0";
  await assert.rejects(manager.resume(), { code: "network" });
  assert.equal(mem.p, "R0");
});

test("a partner outage (503) keeps the session too", async () => {
  const { manager, mem } = setup({ refreshSession: async () => { throw httpError(503, { code: "policy_unverified" }); } });
  mem.p = "R0";
  await assert.rejects(manager.resume(), { code: "policy_unverified" });
  assert.equal(mem.p, "R0");
});

test("a 409 picks up the newest stored token and retries once", async () => {
  let n = 0;
  const { manager, mem } = setup({
    refreshSession: async (t) => { n += 1; if (n === 1) { mem.p = "R-NEWER"; throw httpError(409, { code: "refresh_in_progress" }); } return { accessToken: "A-" + t, refreshToken: t + "+" }; },
  });
  mem.p = "R0";
  await manager.resume();
  assert.equal(n, 2);
  assert.equal(mem.p, "R-NEWER+");
});

test("sign out forgets locally even when the server call fails", async () => {
  const { manager, mem, log } = setup({ endSession: async () => { throw httpError(500); } });
  await manager.signIn("x");
  await manager.signOut();
  assert.equal(mem.p, undefined);
  assert.ok(log.cleared >= 1);
  assert.equal(manager.hasSession(), false);
});
