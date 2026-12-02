import test from "node:test";
import assert from "node:assert/strict";
import { createCloseTransport } from "../src/features/translation/closeTransport.js";

const okResponse = (data = { accepted: 1 }) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => data });

test("uses fetch with keepalive, the cookie, the role and the token, and reads the answer when the page is still there", async () => {
  const seen = [];
  const post = createCloseTransport({ baseUrl: "https://api.example", role: "doctor", getToken: () => "tok", fetchImpl: async (url, init) => { seen.push([url, init]); return okResponse(); } });
  const res = await post("/api/appointments/a1/transcript", { items: [{ type: "gap" }] });
  assert.deepEqual(res, { data: { accepted: 1 } });
  const [url, init] = seen[0];
  assert.equal(url, "https://api.example/api/appointments/a1/transcript");
  assert.equal(init.method, "POST");
  assert.equal(init.keepalive, true);
  assert.equal(init.credentials, "include");
  assert.equal(init.headers.Authorization, "Bearer tok");
  assert.equal(init.headers["X-Auth-Role"], "doctor");
  assert.equal(init.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(init.body), { items: [{ type: "gap" }] });
});

test("no token: no Authorization header (the cookie is the credential)", async () => {
  let init;
  const post = createCloseTransport({ role: "user", getToken: () => "", fetchImpl: async (u, i) => { init = i; return okResponse(); } });
  await post("/x", { items: [] });
  assert.equal("Authorization" in init.headers, false);
});

test("a refusal comes back as an axios-style error, so the uploader's own rules (stop on 403/404, retry on others) still apply", async () => {
  const post = createCloseTransport({ fetchImpl: async () => ({ ok: false, status: 429, headers: { get: (n) => (n === "retry-after" ? "7" : null) }, json: async () => ({}) }) });
  await assert.rejects(() => post("/x", { items: [] }), (error) => error.response.status === 429 && error.response.headers["retry-after"] === "7");
});

test("a network failure rejects (not 'sent'): the lines stay queued if the page is still alive", async () => {
  const post = createCloseTransport({ fetchImpl: async () => { throw new TypeError("Failed to fetch"); }, beacon: () => { throw new Error("must not be used for a plain network failure"); } });
  await assert.rejects(() => post("/x", { items: [] }), /Failed to fetch/);
});

test("when fetch cannot start at all, sendBeacon is the fallback; when nothing can send, it rejects", async () => {
  const beacons = [];
  const throwing = createCloseTransport({ baseUrl: "https://api.example", fetchImpl: () => { throw new TypeError("keepalive body too large"); }, beacon: (u, blob) => { beacons.push([u, blob.type]); return true; } });
  assert.deepEqual(await throwing("/x", { items: [1] }), { data: {} });
  assert.deepEqual(beacons, [["https://api.example/x", "application/json"]]);
  const noFetch = createCloseTransport({ fetchImpl: null, beacon: () => true });
  assert.deepEqual(await noFetch("/x", { items: [] }), { data: {} });
  const nothing = createCloseTransport({ fetchImpl: null, beacon: null });
  await assert.rejects(() => nothing("/x", { items: [] }));
});
