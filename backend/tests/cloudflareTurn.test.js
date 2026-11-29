const test = require("node:test");
const assert = require("node:assert/strict");
const { createCloudflareTurn, turnProviderWarning } = require("../utils/cloudflareTurn");
const { buildIceResponse } = require("../utils/iceServers");
const { configuredTurnHosts } = require("../utils/turnHost");

const TOKEN = "unit-test-api-token";
const ENV = { TURN_PROVIDER: "cloudflare", CLOUDFLARE_TURN_KEY_ID: "unit-key", CLOUDFLARE_TURN_API_TOKEN: TOKEN };
const RETURNED = [
  "turn:turn.cloudflare.com:3478?transport=udp",
  "turn:turn.cloudflare.com:443?transport=udp",
  "turn:turn.cloudflare.com:3478?transport=tcp",
  "turn:turn.cloudflare.com:80?transport=tcp",
  "turns:turn.cloudflare.com:5349?transport=tcp",
  "turns:turn.cloudflare.com:443?transport=tcp",
  "turn:turn.cloudflare.com:53?transport=udp",
];
const BODY = {
  iceServers: [
    { urls: ["stun:stun.cloudflare.com:3478"] },
    { urls: RETURNED, username: "cf-user", credential: "cf-pass" },
  ],
};
const ok = (json = BODY) => async () => ({ ok: true, status: 201, json: async () => json });

// A client whose requests, log lines and clock the test controls.
function harness({ env = ENV, respond = ok() } = {}) {
  const state = { calls: [], logs: [], time: 1_000_000, respond };
  state.client = createCloudflareTurn({
    env,
    fetchImpl: (url, options) => {
      state.calls.push({ url, options });
      return state.respond(url, options);
    },
    now: () => state.time,
    log: (line) => state.logs.push(line),
  });
  return state;
}

test("requests credentials and keeps only UDP 3478, TCP 3478 and TLS 443", async () => {
  const h = harness();
  const server = await h.client.getServer("user:1");
  assert.deepEqual(server.urls, [RETURNED[0], RETURNED[2], RETURNED[5]]);
  assert.equal(server.username, "cf-user");
  assert.equal(server.ttlSeconds, 21600);
  assert.equal(h.calls[0].url, "https://rtc.live.cloudflare.com/v1/turn/keys/unit-key/credentials/generate-ice-servers");
  assert.equal(h.calls[0].options.method, "POST");
  assert.equal(h.calls[0].options.headers.Authorization, `Bearer ${TOKEN}`);
  assert.deepEqual(JSON.parse(h.calls[0].options.body), { ttl: 21600 });
});

test("off unless enabled and fully configured: no request is made", async () => {
  const off = [
    {},
    { ...ENV, TURN_PROVIDER: "none" },
    { ...ENV, CLOUDFLARE_TURN_API_TOKEN: "" },
    { ...ENV, CLOUDFLARE_TURN_KEY_ID: "" },
  ];
  for (const env of off) {
    const h = harness({ env });
    assert.equal(await h.client.getServer("user:1"), null);
    assert.equal(h.calls.length, 0);
  }
  assert.equal(turnProviderWarning({}), "");
  assert.match(turnProviderWarning({ TURN_PROVIDER: "cloudflare" }), /CLOUDFLARE_TURN_KEY_ID and CLOUDFLARE_TURN_API_TOKEN/);
  assert.match(turnProviderWarning({ TURN_PROVIDER: "other" }), /coturn only/);
});

test("reuses a credential per identity while half its life remains, reporting what is left", async () => {
  const h = harness();
  await h.client.getServer("user:1");
  h.time += 3 * 3600 * 1000;
  assert.equal((await h.client.getServer("user:1")).ttlSeconds, 3 * 3600);
  assert.equal(h.calls.length, 1);
  await h.client.getServer("user:2");
  assert.equal(h.calls.length, 2, "another identity gets its own");
  h.time += 1000;
  assert.equal((await h.client.getServer("user:1")).ttlSeconds, 21600);
  assert.equal(h.calls.length, 3);
});

test("simultaneous requests for one identity share one call", async () => {
  const h = harness();
  await Promise.all([h.client.getServer("room:a"), h.client.getServer("room:a")]);
  assert.equal(h.calls.length, 1);
});

const failures = [
  ["an HTTP error", async () => ({ ok: false, status: 403, json: async () => ({}) })],
  ["a server error", async () => ({ ok: false, status: 502, json: async () => ({}) })],
  ["a body without credentials", ok({ iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }] })],
  [
    "a body that is not JSON",
    async () => ({
      ok: true,
      status: 201,
      json: async () => {
        throw new SyntaxError("bad");
      },
    }),
  ],
  [
    "a network failure",
    async () => {
      throw new TypeError(`fetch failed for ${TOKEN}`);
    },
  ],
];
for (const [name, respond] of failures) {
  test(`${name}: coturn only, a pause before retrying, and no secret in the log`, async () => {
    const h = harness({ respond });
    assert.equal(await h.client.getServer("user:1"), null);
    assert.equal(await h.client.getServer("user:2"), null);
    assert.equal(h.calls.length, 1, "no request during the pause");
    assert.equal(h.logs.length, 1);
    assert.ok(!h.logs[0].includes(TOKEN) && !h.logs[0].includes("unit-key"));
    h.respond = ok();
    h.time += 61_000;
    assert.ok(await h.client.getServer("user:1"));
  });
}

test("a request that hangs is abandoned at the timeout", async () => {
  const h = harness({
    env: { ...ENV, CLOUDFLARE_TURN_TIMEOUT_MS: "100" },
    respond: (url, { signal }) =>
      new Promise((resolve, reject) => {
        const keepAlive = setTimeout(resolve, 5000);
        signal.addEventListener("abort", () => {
          clearTimeout(keepAlive);
          reject(signal.reason);
        });
      }),
  });
  const started = Date.now();
  assert.equal(await h.client.getServer("user:1"), null);
  assert.ok(Date.now() - started < 2000);
  assert.match(h.logs[0], /timeout/);
});

const REGIONS = [{ urls: ["turn:turn.example.com:3478?transport=udp"], secret: "region-secret" }];

test("the shared list: Cloudflare ahead of coturn, same shape, soonest expiry", async () => {
  const h = harness();
  await h.client.getServer("user:1");
  h.time += 3 * 3600 * 1000;
  const result = await buildIceResponse({ identifier: "1", cacheKey: "user:1", provider: h.client, regions: REGIONS });
  assert.equal(result.iceServers.length, 3);
  assert.match(result.iceServers[1].urls[0], /cloudflare/);
  assert.match(result.iceServers[2].urls[0], /turn\.example\.com/);
  for (const server of result.iceServers.slice(1)) {
    assert.deepEqual(Object.keys(server).sort(), ["credential", "credentialType", "urls", "username"]);
  }
  assert.equal(result.ttlSeconds, 3 * 3600);
  assert.equal(result.warning, undefined);
});

test("the shared list: coturn alone when Cloudflare is off, no_turn when there is neither", async () => {
  const provider = createCloudflareTurn({ env: {} });
  const result = await buildIceResponse({ identifier: "1", provider, regions: REGIONS });
  assert.deepEqual(Object.keys(result), ["iceServers", "ttlSeconds"]);
  assert.equal(result.iceServers.length, 2);
  assert.equal(result.ttlSeconds, 21600);
  assert.match(result.iceServers[1].username, /^\d+:1$/);

  const none = await buildIceResponse({ identifier: "1", provider, regions: [] });
  assert.equal(none.warning, "no_turn");
  assert.equal(none.ttlSeconds, 0);
  assert.equal(none.iceServers.length, 1);
});

test("call reports name the Cloudflare relay only when it is enabled", () => {
  assert.equal(configuredTurnHosts([], ENV).has("turn.cloudflare.com"), true);
  assert.equal(configuredTurnHosts([], {}).has("turn.cloudflare.com"), false);
});
