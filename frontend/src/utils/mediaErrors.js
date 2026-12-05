// Why a camera or microphone could not be opened, per device. getUserMedia
// falls back to video-only / audio-only and a partial stream hides which device
// failed and why; the call pages record each device's error on the stream they
// return (recordDeviceErrors) so the pre-call check can tell the doctor.

export const MEDIA_REASONS = ["permission", "in_use", "no_device", "insecure", "other"];

// "permission" | "in_use" | "no_device" | "insecure" | "other"
export function classifyMediaError(err) {
  switch (err?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "permission";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "in_use";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "no_device";
    default:
      return "other";
  }
}

const TEXT = {
  camera: {
    permission: "Camera: permission is blocked. Allow camera access for this site (the camera icon in the address bar), then retry.",
    in_use: "Camera: in use by another app. Close the other app or tab that is using it (Zoom, Teams, another browser), then retry.",
    no_device: "Camera: none found on this device. Plug one in or turn it on, then retry.",
    insecure: "Camera: the browser blocks it because this page is not on a secure (HTTPS) connection.",
    other: "Camera: could not be started. Check that it is connected, then retry.",
  },
  microphone: {
    permission: "Microphone: permission is blocked. Allow microphone access for this site (the icon in the address bar), then retry.",
    in_use: "Microphone: in use by another app. Close the other app or tab that is using it (Zoom, Teams, another browser), then retry.",
    no_device: "Microphone: none found on this device. Plug one in or turn it on, then retry.",
    insecure: "Microphone: the browser blocks it because this page is not on a secure (HTTPS) connection.",
    other: "Microphone: could not be started. Check that it is connected, then retry.",
  },
};

export const mediaProblemText = (device, reason) => TEXT[device]?.[reason] || TEXT[device]?.other || "";

const recorded = new WeakMap();

// `errors` is { video?: Error, audio?: Error }; kept for as long as the stream lives.
// (When nothing at all was obtained, the thrown error carries the same object as
// `error.deviceErrors`.)
export function recordDeviceErrors(stream, errors) {
  if (stream && errors && (errors.video || errors.audio)) recorded.set(stream, errors);
  return stream;
}

export const deviceErrorsOf = (stream) => (stream ? recorded.get(stream) || null : null);

const hasLiveTrack = (stream, kind) =>
  Boolean(stream?.getTracks?.().some((track) => track.kind === kind && track.readyState !== "ended"));

// What is wrong with the devices, given the stream that was obtained (maybe
// partial, maybe null) or the error when nothing was obtained:
// [{ device: "camera" | "microphone", reason, message }]. Empty when both work.
export function mediaProblems({ stream = null, error = null, secure = true } = {}) {
  const problems = [];
  const push = (device, reason) => problems.push({ device, reason, message: mediaProblemText(device, reason) });
  if (!secure) {
    push("camera", "insecure");
    push("microphone", "insecure");
    return problems;
  }
  if (!stream) {
    // getCallMediaStream attaches what each device said to the error it throws.
    const perDevice = error?.deviceErrors || {};
    push("camera", classifyMediaError(perDevice.video || error));
    push("microphone", classifyMediaError(perDevice.audio || error));
    return problems;
  }
  const errors = deviceErrorsOf(stream) || {};
  if (!hasLiveTrack(stream, "video")) push("camera", errors.video ? classifyMediaError(errors.video) : "other");
  if (!hasLiveTrack(stream, "audio")) push("microphone", errors.audio ? classifyMediaError(errors.audio) : "other");
  return problems;
}
