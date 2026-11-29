const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveBindHost } = require("../utils/bindHost");

test("listens on loopback unless BIND_HOST says otherwise", () => {
  assert.equal(resolveBindHost({}), "127.0.0.1");
  assert.equal(resolveBindHost({ BIND_HOST: "" }), "127.0.0.1");
  assert.equal(resolveBindHost({ BIND_HOST: "   " }), "127.0.0.1");
  assert.equal(resolveBindHost({ BIND_HOST: " 0.0.0.0 " }), "0.0.0.0");
});
