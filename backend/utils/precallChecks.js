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

// The clean object, or null when nothing usable was sent.
function sanitizePrecheck(checks) {
  if (!checks || typeof checks !== "object") return null;
  const clean = {};
  for (const key of Object.keys(LABELS)) {
    if (checks[key] === "pass" || checks[key] === "fail") clean[key] = checks[key];
  }
  return Object.keys(clean).length ? clean : null;
}

const describePrecheck = (checks) =>
  Object.entries(sanitizePrecheck(checks) || {})
    .map(([key, result]) => `${LABELS[key]} ${result}`)
    .join(", ");

module.exports = { sanitizePrecheck, describePrecheck };
