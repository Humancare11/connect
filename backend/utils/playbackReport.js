// "direct-playback" from the call page (frontend VITE_RTC_PLAYBACK_FIX): whether the
// browser played the other person's video and audio, for the admin Call Report.
// Results, an error name and a frame count only - never media.

const TRIGGERS = new Set(["auto", "tap", "screen_tap", "visible"]);
const RESULTS = new Set(["ok", "blocked", "aborted", "timeout", "error", "none"]);
const ERROR_NAME = /^[A-Za-z]{1,40}$/;
const MAX_FRAMES = 10_000_000;

function sanitizePlayback(input) {
  if (!input || typeof input !== "object") return null;
  const { trigger, video, audio, errorName, frames } = input;
  if (!TRIGGERS.has(trigger) || !RESULTS.has(video) || !RESULTS.has(audio)) return null;
  const clean = { trigger, video, audio };
  if (typeof errorName === "string" && ERROR_NAME.test(errorName)) clean.errorName = errorName;
  if (Number.isInteger(frames) && frames >= 0 && frames <= MAX_FRAMES) clean.frames = frames;
  return clean;
}

const RESULT_TEXT = {
  ok: "playing",
  blocked: "blocked by the browser",
  aborted: "restarted",
  timeout: "waiting for the first frame",
  error: "failed",
  none: "nothing to play",
};

const TRIGGER_TEXT = {
  auto: "",
  tap: " after tapping Tap to resume",
  screen_tap: " after tapping the screen",
  visible: " after coming back to the page",
};

function describePlayback(detail) {
  const d = detail || {};
  const video = RESULT_TEXT[d.video] || "unknown";
  const audio = RESULT_TEXT[d.audio] || "unknown";
  const frames = Number.isInteger(d.frames) ? `, ${d.frames} frame(s) shown` : "";
  const error = d.errorName && (d.video === "error" || d.audio === "error" || d.video === "blocked" || d.audio === "blocked")
    ? ` (${d.errorName})`
    : "";
  return `video ${video}, audio ${audio}${frames}${error}${TRIGGER_TEXT[d.trigger] || ""}`;
}

module.exports = { sanitizePlayback, describePlayback };
