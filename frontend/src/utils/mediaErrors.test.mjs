import test from "node:test";
import assert from "node:assert/strict";
import { classifyMediaError, deviceErrorsOf, mediaProblems, recordDeviceErrors } from "./mediaErrors.js";

const err = (name) => Object.assign(new Error(name), { name });
const stream = (kinds) => ({ getTracks: () => kinds.map((kind) => ({ kind, readyState: "live" })) });

test("each failure maps to the reason the doctor is told", () => {
  assert.equal(classifyMediaError(err("NotAllowedError")), "permission");
  assert.equal(classifyMediaError(err("PermissionDeniedError")), "permission");
  assert.equal(classifyMediaError(err("NotReadableError")), "in_use");
  assert.equal(classifyMediaError(err("TrackStartError")), "in_use");
  assert.equal(classifyMediaError(err("NotFoundError")), "no_device");
  assert.equal(classifyMediaError(err("DevicesNotFoundError")), "no_device");
  assert.equal(classifyMediaError(err("Whatever")), "other");
  assert.equal(classifyMediaError(null), "other");
});

test("a full stream has no problems", () => {
  assert.deepEqual(mediaProblems({ stream: stream(["video", "audio"]) }), []);
});

test("a stream without a camera names the camera and the recorded reason, not the microphone", () => {
  const s = recordDeviceErrors(stream(["audio"]), { video: err("NotReadableError") });
  assert.deepEqual(deviceErrorsOf(s).video.name, "NotReadableError");
  const problems = mediaProblems({ stream: s });
  assert.deepEqual(problems.map((p) => [p.device, p.reason]), [["camera", "in_use"]]);
  assert.match(problems[0].message, /in use by another app/);
});

test("a stream without a microphone names the microphone", () => {
  const s = recordDeviceErrors(stream(["video"]), { audio: err("NotAllowedError") });
  const problems = mediaProblems({ stream: s });
  assert.deepEqual(problems.map((p) => [p.device, p.reason]), [["microphone", "permission"]]);
});

test("a missing device with no recorded error is reported as 'other', never as fine", () => {
  assert.deepEqual(mediaProblems({ stream: stream(["audio"]) }).map((p) => [p.device, p.reason]), [["camera", "other"]]);
});

test("nothing obtained: both devices get the error's reason", () => {
  const problems = mediaProblems({ error: err("NotFoundError") });
  assert.deepEqual(problems.map((p) => [p.device, p.reason]), [["camera", "no_device"], ["microphone", "no_device"]]);
  assert.match(problems[0].message, /Plug one in/);
});

test("an insecure page is its own reason", () => {
  assert.ok(mediaProblems({ secure: false }).every((p) => p.reason === "insecure"));
});

test("an ended track does not count as a working device", () => {
  const ended = { getTracks: () => [{ kind: "video", readyState: "ended" }, { kind: "audio", readyState: "live" }] };
  assert.deepEqual(mediaProblems({ stream: ended }).map((p) => p.device), ["camera"]);
});

test("nothing obtained: what each device said is used when the error carries it", () => {
  const error = Object.assign(err("NotFoundError"), { deviceErrors: { video: err("NotReadableError"), audio: err("NotAllowedError") } });
  assert.deepEqual(mediaProblems({ error }).map((p) => [p.device, p.reason]), [["camera", "in_use"], ["microphone", "permission"]]);
});
