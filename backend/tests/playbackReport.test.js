const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizePlayback, describePlayback } = require("../utils/playbackReport");

test("sanitizePlayback keeps known values only", () => {
  assert.deepEqual(sanitizePlayback({ trigger: "tap", video: "blocked", audio: "ok", errorName: "NotAllowedError", frames: 12 }), {
    trigger: "tap", video: "blocked", audio: "ok", errorName: "NotAllowedError", frames: 12,
  });
  assert.deepEqual(sanitizePlayback({ trigger: "auto", video: "ok", audio: "ok", errorName: "<b>", frames: -1, extra: "x" }), {
    trigger: "auto", video: "ok", audio: "ok",
  });
  assert.equal(sanitizePlayback({ trigger: "hack", video: "ok", audio: "ok" }), null);
  assert.equal(sanitizePlayback({ trigger: "auto", video: "maybe", audio: "ok" }), null);
  assert.equal(sanitizePlayback(null), null);
  assert.equal(sanitizePlayback("x"), null);
});

test("describePlayback reads plainly in the timeline", () => {
  assert.equal(
    describePlayback({ trigger: "auto", video: "blocked", audio: "blocked", errorName: "NotAllowedError" }),
    "video blocked by the browser, audio blocked by the browser (NotAllowedError)",
  );
  assert.equal(
    describePlayback({ trigger: "tap", video: "ok", audio: "ok", frames: 48 }),
    "video playing, audio playing, 48 frame(s) shown after tapping Tap to resume",
  );
  assert.equal(describePlayback({}), "video unknown, audio unknown");
});
