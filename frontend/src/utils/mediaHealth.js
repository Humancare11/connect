// Camera health: tells "the camera stopped" apart from "turned off on purpose",
// and what to put in the call report. Counts and error names only - never a
// device label or id. VITE_RTC_MEDIA_HEALTH, off unless set. Pure logic;
// useMediaHealth.js drives it.

export const mediaHealthEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

export const REPORT_GAP_MS = 10_000;
export const REPORT_MAX = 20;

const live = (stream, kind) =>
  Boolean(stream?.getTracks?.().some((track) => track.kind === kind && track.readyState !== "ended"));

// update() -> null while all is well, else { reason, audio }.
// "ended": a camera we had stopped. "unavailable": it failed to start, and the
// call went on with sound only.
export function createCameraMonitor() {
  let hadCamera = false;
  return {
    update({ stream, camWanted = true, cameraError = false }) {
      const video = live(stream, "video");
      if (video) hadCamera = true;
      if (video || !camWanted || !stream || (!hadCamera && !cameraError)) return null;
      return { reason: hadCamera ? "ended" : "unavailable", audio: live(stream, "audio") };
    },
  };
}

// micShownElsewhere: the permission banner already explains the microphone.
export function cameraNotice(problem, { micShownElsewhere = false } = {}) {
  if (!problem) return "";
  const what = problem.reason === "ended" ? "Your camera stopped" : "Your camera could not start";
  if (!problem.audio && micShownElsewhere) return `${what}.`;
  return problem.audio ? `${what}, audio continues.` : `${what}, and your microphone is not working either.`;
}

export const countDevices = (devices = []) => ({
  cameras: devices.filter((d) => d.kind === "videoinput").length,
  microphones: devices.filter((d) => d.kind === "audioinput").length,
});

const deviceOf = (kind) => (kind === "audio" ? "microphone" : "camera");

export const trackEndedEntry = (track) => ({ event: "track_ended", kind: deviceOf(track?.kind) });

// The report entries for a finished getUserMedia: `error` when it failed
// outright, `deviceErrors` when only one device failed.
export function mediaErrorEntries({ error, deviceErrors, cameraEnded } = {}) {
  const perDevice = deviceErrors || error?.deviceErrors || {};
  const entries = [];
  if (cameraEnded) entries.push({ event: "track_ended", kind: "camera" });
  if (perDevice.video?.name) entries.push({ event: "media_error", kind: "camera", error: perDevice.video.name });
  if (perDevice.audio?.name) entries.push({ event: "media_error", kind: "microphone", error: perDevice.audio.name });
  if (!entries.length && error?.name) entries.push({ event: "media_error", error: error.name });
  return entries;
}

// Keeps a noisy device from flooding the report: the same entry at most once per
// REPORT_GAP_MS, and REPORT_MAX per call.
export function createReportThrottle({ now = () => Date.now() } = {}) {
  const last = new Map();
  let sent = 0;
  return (entry) => {
    const key = JSON.stringify(entry);
    if (sent >= REPORT_MAX || (last.has(key) && now() - last.get(key) < REPORT_GAP_MS)) return false;
    last.set(key, now());
    sent += 1;
    return true;
  };
}

// getUserMedia results, passed to whoever is listening. The latest one is kept
// so the first request (often before the call is set up) is not lost.
const listeners = new Set();
let latest = null;

export function watchMediaRequest(promise, deviceErrorsOf = () => null) {
  const publish = (result) => {
    latest = result;
    listeners.forEach((listener) => listener(result));
  };
  promise.then(
    (stream) => publish({ deviceErrors: deviceErrorsOf(stream), cameraEnded: stream?.cameraEndedAfterMicDenial }),
    (error) => publish({ error }),
  );
  return promise;
}

export function subscribeMediaResults(listener) {
  listeners.add(listener);
  if (latest) listener(latest);
  return () => listeners.delete(listener);
}
