// Settings for consultation recording, read from the environment in one place.
//
//   CONSULTATION_RECORDING_ENABLED   "true" turns recording on. Anything else (and unset) leaves it off: the doctor's
//                                    browser is told not to record, and calls run exactly as before.
//   CONSULTATION_RECORDING_NOTICE    "false" hides the small "This consultation is recorded" notice in the call.
//                                    Shown by default while recording is on.
//   CONSULTATION_RECORDING_PREFIX    S3 key prefix (default "recordings").
const MB = 1024 * 1024;

function readConfig(env = process.env) {
  return {
    enabled: String(env.CONSULTATION_RECORDING_ENABLED || "").trim().toLowerCase() === "true",
    notice: String(env.CONSULTATION_RECORDING_NOTICE || "").trim().toLowerCase() !== "false",
    prefix: String(env.CONSULTATION_RECORDING_PREFIX || "recordings").replace(/^\/+|\/+$/g, "") || "recordings",
  };
}

module.exports = {
  readConfig,
  // One piece is about 10 seconds of video. 4 MB is far above what 10 seconds at the recorder's bitrate needs.
  CHUNK_MAX_BYTES: 4 * MB,
  // The highest sequence number accepted, about 27 hours of 10 second pieces.
  MAX_SEQ: 9999,
  // S3 multipart parts must be at least 5 MB except the last one.
  PART_BYTES: 8 * MB,
  // A segment with no new piece for this long is treated as finished (browser closed or crashed).
  IDLE_MS: 5 * 60 * 1000,
  // An assembly that has not finished in this long is assumed to have died with the server and is retried.
  ASSEMBLY_STUCK_MS: 30 * 60 * 1000,
  MAX_ASSEMBLY_ATTEMPTS: 3,
  ALLOWED_TYPES: { "video/webm": "webm", "video/mp4": "mp4" },
};
