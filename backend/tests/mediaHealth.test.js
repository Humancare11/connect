const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizeMediaHealth, describeMediaHealth } = require("../utils/mediaHealth");

test("only counts and error names survive", () => {
  assert.deepEqual(
    sanitizeMediaHealth({ event: "devices_changed", cameras: 1, microphones: 2, label: "FaceTime", deviceId: "abc" }),
    { event: "devices_changed", cameras: 1, microphones: 2 },
  );
  assert.deepEqual(
    sanitizeMediaHealth({ event: "media_error", kind: "camera", error: "NotReadableError", message: "secret" }),
    { event: "media_error", kind: "camera", error: "NotReadableError" },
  );
  assert.equal(sanitizeMediaHealth({ event: "media_error", error: "My Webcam (046d:0825)" }).error, "other");
  assert.deepEqual(sanitizeMediaHealth({ event: "track_ended", kind: "USB cam" }), { event: "track_ended" });
});

test("unknown input is refused", () => {
  assert.equal(sanitizeMediaHealth(null), null);
  assert.equal(sanitizeMediaHealth({ event: "anything" }), null);
});

test("the report says it in plain words", () => {
  assert.equal(describeMediaHealth({ event: "track_ended", kind: "camera" }), "camera stopped");
  assert.equal(describeMediaHealth({ event: "devices_changed", cameras: 0, microphones: 1 }), "devices changed (cameras: 0, microphones: 1)");
});
