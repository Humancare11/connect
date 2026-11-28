// Both ICE endpoints of the real server, with Cloudflare's API faked locally.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { startStack } = require("../helpers/signalingStack");

const TOKEN = "itest-cloudflare-token";
const preload = path.join(__dirname, "..", "helpers", "fakeCloudflare.js").replace(/\\/g, "/");
const providerEnv = (behaviour) => ({
  NODE_OPTIONS: `--require "${preload}"`,
  FAKE_CLOUDFLARE: behaviour,
  TURN_PROVIDER: "cloudflare",
  CLOUDFLARE_TURN_KEY_ID: "itest-key",
  CLOUDFLARE_TURN_API_TOKEN: TOKEN,
});

async function bothEndpoints(env, check) {
  const stack = await startStack({ env });
  try {
    const appointment = await fetch(`${stack.baseUrl}/api/rtc/ice-servers`, {
      headers: { Authorization: `Bearer ${stack.tokens.patient.accessToken}` },
    });
    const guest = await fetch(`${stack.baseUrl}/api/direct-video-room/${stack.ids.directRoomId}/ice-servers`);
    for (const res of [appointment, guest]) {
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.ok(!JSON.stringify(body).includes(TOKEN), "the API token never leaves the server");
      check(body);
    }
    assert.ok(!stack.logs().includes(TOKEN), "the API token is never logged");
  } finally {
    await stack.stop();
  }
}

const hosts = (body) => body.iceServers.slice(1).map((s) => [].concat(s.urls)[0]);

test("Cloudflare enabled: offered next to coturn on both endpoints", async () => {
  await bothEndpoints(providerEnv("ok"), (body) => {
    assert.equal(body.iceServers.length, 3);
    assert.match(hosts(body)[0], /turn\.cloudflare\.com/);
    assert.match(hosts(body)[1], /127\.0\.0\.1/);
    assert.ok(body.ttlSeconds > 0);
    assert.equal(body.warning, undefined);
  });
});

test("Cloudflare failing: coturn only, no warning to the client", async () => {
  await bothEndpoints(providerEnv("fail"), (body) => {
    assert.equal(body.iceServers.length, 2);
    assert.match(hosts(body)[0], /127\.0\.0\.1/);
    assert.equal(body.warning, undefined);
  });
});

test("TURN_PROVIDER=none: coturn only even with a key present", async () => {
  await bothEndpoints({ ...providerEnv("ok"), TURN_PROVIDER: "none" }, (body) => {
    assert.equal(body.iceServers.length, 2);
    assert.match(hosts(body)[0], /127\.0\.0\.1/);
  });
});
