// The choices on the pre-call camera/mic gate, and what the call report is told.

// VITE_RTC_PRECALL_BLOCK. Unset means OFF, like VITE_RTC_FAST_RECONNECT;
// "1"/"true"/"on" turns the gate on.
export function precallBlockEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

// The big "go ahead" button. Joining is always possible.
export function gateChoice(problems = []) {
  const camera = problems.some((p) => p.device === "camera");
  const microphone = problems.some((p) => p.device === "microphone");
  if (camera && !microphone) {
    return { choice: "audio_only", label: "Join with audio only", hint: "You will be heard, but not seen." };
  }
  if (microphone && !camera) {
    return { choice: "no_mic", label: "Join without a microphone", hint: "You will be seen, but not heard." };
  }
  return {
    choice: "no_devices",
    label: "Join without camera and microphone",
    hint: "You can see and hear the other person. They cannot see or hear you.",
  };
}

// Reason codes only (never the browser's error text).
export function gateReasons(problems = []) {
  const reasons = {};
  for (const problem of problems) {
    if (problem.device === "camera") reasons.cameraReason = problem.reason;
    if (problem.device === "microphone") reasons.microphoneReason = problem.reason;
  }
  return reasons;
}

// What the server is told about someone waiting at the gate.
export const gateChecks = (problems = []) => ({
  camera: problems.some((p) => p.device === "camera") ? "fail" : "pass",
  microphone: problems.some((p) => p.device === "microphone") ? "fail" : "pass",
  ...gateReasons(problems),
});

export const isPhoneUserAgent = (userAgent = globalThis.navigator?.userAgent || "") =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
