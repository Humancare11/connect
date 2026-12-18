// Every reconnect is a new socket id, so whatever is keyed by it must be freed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");

test("every per-socket rate limiter is disposed on disconnect", () => {
  const declared = [...source.matchAll(/^const (\w+) = makeSocketLimiter\(/gm)].map((m) => m[1]);
  const listed = source.match(/const SOCKET_LIMITERS = \[([^\]]*)\]/)[1].match(/\w+/g);
  assert.ok(declared.length > 15, "the limiter declarations were not found");
  assert.deepEqual(declared.filter((n) => !listed.includes(n)), []);
});

test("connection state recovery stays off (a reconnect must never reuse a socket id)", () => {
  assert.doesNotMatch(source, /connectionStateRecovery\s*:/);
});
