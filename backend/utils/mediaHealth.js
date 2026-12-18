// Camera / microphone health notes for the call reports. Only known events,
// device counts and browser error names survive; anything else a client sends
// (labels, ids, messages) is dropped.
const EVENTS = ["track_ended", "devices_changed", "media_error"];
const KINDS = ["camera", "microphone"];
const ERRORS = [
  "NotAllowedError", "PermissionDeniedError", "NotReadableError", "TrackStartError",
  "NotFoundError", "DevicesNotFoundError", "OverconstrainedError", "AbortError",
  "SecurityError", "TypeError", "InvalidStateError",
];

const count = (value) => (Number.isInteger(value) && value >= 0 && value <= 50 ? value : null);

function sanitizeMediaHealth(media) {
  if (!media || typeof media !== "object" || !EVENTS.includes(media.event)) return null;
  const clean = { event: media.event };
  if (KINDS.includes(media.kind)) clean.kind = media.kind;
  if (media.event === "media_error") clean.error = ERRORS.includes(media.error) ? media.error : "other";
  if (media.event === "devices_changed") {
    for (const key of ["cameras", "microphones"]) {
      if (count(media[key]) !== null) clean[key] = media[key];
    }
  }
  return clean;
}

function describeMediaHealth(media) {
  const clean = sanitizeMediaHealth(media);
  if (!clean) return "camera/microphone note";
  if (clean.event === "track_ended") return `${clean.kind || "camera or microphone"} stopped`;
  if (clean.event === "devices_changed") {
    return `devices changed (cameras: ${clean.cameras ?? "?"}, microphones: ${clean.microphones ?? "?"})`;
  }
  return `${clean.kind || "camera/microphone"} could not start (${clean.error})`;
}

module.exports = { sanitizeMediaHealth, describeMediaHealth };
