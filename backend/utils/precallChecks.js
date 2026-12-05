// The web pre-call check as stored in call reports: known checks, pass / fail
// only. Anything else a client sends is dropped.
const LABELS = {
  camera: "camera",
  microphone: "microphone",
  browser: "browser",
  udp: "UDP relay",
  tcp: "TCP relay",
  tls: "TLS relay",
};

const REASONS = {
  permission: "permission blocked",
  in_use: "in use by another app",
  no_device: "not found",
  insecure: "page not secure",
  timeout: "no answer from the browser",
  other: "could not start",
};
const CHOICES = {
  audio_only: "joined with audio only",
  no_mic: "joined without a microphone",
  no_devices: "joined without camera and microphone",
  retry_fixed: "fixed with Retry",
};

// The clean object, or null when nothing usable was sent.
function sanitizePrecheck(checks) {
  if (!checks || typeof checks !== "object") return null;
  const clean = {};
  for (const key of Object.keys(LABELS)) {
    if (checks[key] === "pass" || checks[key] === "fail") clean[key] = checks[key];
  }
  if (!Object.keys(clean).length) return null;
  for (const device of ["camera", "microphone"]) {
    const reason = checks[`${device}Reason`];
    if (Object.hasOwn(REASONS, reason)) clean[`${device}Reason`] = reason;
  }
  if (Object.hasOwn(CHOICES, checks.choice)) clean.choice = checks.choice;
  return clean;
}

function describePrecheck(checks) {
  const clean = sanitizePrecheck(checks) || {};
  const results = Object.keys(LABELS)
    .filter((key) => clean[key])
    .map((key) => {
      const reason = clean[key] === "fail" ? REASONS[clean[`${key}Reason`]] : "";
      return `${LABELS[key]} ${clean[key]}${reason ? ` (${reason})` : ""}`;
    })
    .join(", ");
  return clean.choice ? `${results}; ${CHOICES[clean.choice]}` : results;
}

module.exports = { sanitizePrecheck, describePrecheck };
