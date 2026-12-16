import test from "node:test";
import assert from "node:assert/strict";
import {
  cameraNotice,
  countDevices,
  createCameraMonitor,
  createReportThrottle,
  mediaErrorEntries,
  mediaHealthEnabled,
  trackEndedEntry,
  REPORT_GAP_MS,
  REPORT_MAX,
} from "./mediaHealth.js";

const stream = (...tracks) => ({ getTracks: () => tracks });
const video = { kind: "video", readyState: "live" };
const audio = { kind: "audio", readyState: "live" };
const dead = { kind: "video", readyState: "ended" };

test("off unless set", () => {
  assert.equal(mediaHealthEnabled(undefined), false);
  assert.equal(mediaHealthEnabled(""), false);
  assert.equal(mediaHealthEnabled("1"), true);
});

test("a camera that stops is reported, and clears once it is back", () => {
  const monitor = createCameraMonitor();
  assert.equal(monitor.update({ stream: stream(video, audio) }), null);
  const problem = monitor.update({ stream: stream(dead, audio) });
  assert.deepEqual(problem, { reason: "ended", audio: true });
  assert.equal(cameraNotice(problem), "Your camera stopped, audio continues.");
  assert.equal(monitor.update({ stream: stream(video, audio) }), null);
});

test("turned off on purpose, or never asked for, is not stopped", () => {
  const monitor = createCameraMonitor();
  monitor.update({ stream: stream(video, audio) });
  assert.equal(monitor.update({ stream: stream(dead, audio), camWanted: false }), null);
  assert.equal(createCameraMonitor().update({ stream: stream(audio) }), null);
  assert.equal(createCameraMonitor().update({ stream: null, cameraError: true }), null);
});

test("the silent audio-only fallback is said out loud", () => {
  const problem = createCameraMonitor().update({ stream: stream(audio), cameraError: true });
  assert.deepEqual(problem, { reason: "unavailable", audio: true });
  assert.equal(cameraNotice(problem), "Your camera could not start, audio continues.");
});

test("report entries carry counts and error names, never labels or ids", () => {
  const devices = [{ kind: "videoinput", label: "FaceTime", deviceId: "abc" }, { kind: "audioinput", label: "Mic" }, { kind: "audiooutput" }];
  assert.deepEqual(countDevices(devices), { cameras: 1, microphones: 1 });
  assert.deepEqual(trackEndedEntry({ kind: "audio", label: "AirPods" }), { event: "track_ended", kind: "microphone" });
  assert.deepEqual(mediaErrorEntries({ deviceErrors: { video: { name: "NotReadableError", message: "x" } } }),
    [{ event: "media_error", kind: "camera", error: "NotReadableError" }]);
  assert.deepEqual(mediaErrorEntries({ error: { name: "NotAllowedError" } }), [{ event: "media_error", error: "NotAllowedError" }]);
  assert.deepEqual(mediaErrorEntries({}), []);
});

test("the same entry is spaced out, and a call has a ceiling", () => {
  let t = 0;
  const allow = createReportThrottle({ now: () => t });
  const entry = { event: "track_ended", kind: "camera" };
  assert.equal(allow(entry), true);
  assert.equal(allow(entry), false);
  t += REPORT_GAP_MS;
  assert.equal(allow(entry), true);
  for (let i = 0; i < REPORT_MAX; i += 1) allow({ event: "devices_changed", cameras: i });
  assert.equal(allow({ event: "devices_changed", cameras: 999 }), false);
});

test("the notice leaves the microphone to the permission banner", () => {
  assert.equal(cameraNotice({ reason: "ended", audio: false }, { micShownElsewhere: true }), "Your camera stopped.");
});
