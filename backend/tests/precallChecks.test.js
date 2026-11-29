const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizePrecheck, describePrecheck } = require("../utils/precallChecks");
const { describeEvent } = require("../utils/callReportView");
const { CLIENT_EVENT_TYPES } = require("../utils/callReportRecorder");

test("only known checks with pass / fail survive", () => {
  assert.deepEqual(
    sanitizePrecheck({ camera: "pass", udp: "fail", tcp: "not_tested", tls: "198.51.100.1", device: "pass" }),
    { camera: "pass", udp: "fail" },
  );
  for (const bad of [null, undefined, "pass", {}, { camera: "maybe" }, []]) assert.equal(sanitizePrecheck(bad), null);
});

test("the report says it in plain words", () => {
  assert.ok(CLIENT_EVENT_TYPES.includes("precall_check"));
  assert.equal(describePrecheck({ microphone: "fail", browser: "pass" }), "microphone fail, browser pass");
  assert.equal(
    describeEvent({ type: "precall_check", role: "patient", detail: { checks: { camera: "pass", tls: "fail" } } }),
    "Patient's pre-call check: camera pass, TLS relay fail",
  );
});
