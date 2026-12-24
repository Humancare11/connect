// VITE_RTC_PLAYBACK_FIX (default off): starting the call's <video>/<audio> elements and
// deciding when to show "Tap to resume audio/video".
//
// Before this, the page called play() on the three elements one after another, awaiting
// each. That had three gaps on iPhone Safari:
// - only the first play() ran inside the tap; the others ran after an await;
// - a play() that waits for the first frame held up the rest, so the audio and the
//   button state were never updated;
// - every rejection counted as "blocked", also AbortError, which only means a newer
//   srcObject replaced the stream, so the button could show for no reason.
//
// playAll() calls every play() at once (still inside the tap) and waits for all of them,
// each with a time limit. Only NotAllowedError counts as blocked.

export const PLAY_TIMEOUT_MS = 4000;

// "ok" | "blocked" | "aborted" | "timeout" | "error" | "none"
const SAFE_ERROR_NAME = /^[A-Za-z]{1,40}$/;

export function classifyPlayError(err) {
  const name = typeof err?.name === "string" && SAFE_ERROR_NAME.test(err.name) ? err.name : "";
  if (name === "NotAllowedError") return { result: "blocked", errorName: name };
  if (name === "AbortError") return { result: "aborted", errorName: name };
  return { result: "error", errorName: name || "unknown" };
}

// Calls el.play() right away (synchronously), then settles to one result. Never rejects.
export function playOutcome(el, { timeoutMs = PLAY_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  if (!el || typeof el.play !== "function") return Promise.resolve({ result: "none" });
  let pending;
  try {
    pending = el.play();
  } catch (err) {
    return Promise.resolve(classifyPlayError(err));
  }
  if (!pending || typeof pending.then !== "function") return Promise.resolve({ result: "ok" });
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimer(timer);
      resolve(value);
    };
    // A play() still pending is waiting for media (no frame yet), not a refusal.
    const timer = setTimer(() => finish({ result: "timeout" }), timeoutMs);
    pending.then(
      () => finish({ result: "ok" }),
      (err) => finish(classifyPlayError(err)),
    );
  });
}

// Starts every element before the first await, so all of them run inside a tap.
export function playAll({ main, pip, audio }, options) {
  const started = [playOutcome(main, options), playOutcome(pip, options), playOutcome(audio, options)];
  return Promise.all(started).then(([mainResult, pipResult, audioResult]) => ({
    main: mainResult,
    pip: pipResult,
    audio: audioResult,
  }));
}

// The button shows only when the browser refused to play the other person's audio or
// video. A stream that was swapped (AbortError) or is still waiting for frames is not that.
export function playbackBlockedFrom({ remoteHasMedia, remoteVideo, remoteVideoHasSource, remoteAudio }) {
  if (!remoteHasMedia) return false;
  if (remoteAudio?.result === "blocked") return true;
  return Boolean(remoteVideoHasSource) && remoteVideo?.result === "blocked";
}

// What goes to the server for the admin report: results and error names only.
export function playbackReport({ trigger, remoteVideo, remoteAudio, frames }) {
  const report = {
    trigger,
    video: remoteVideo?.result || "none",
    audio: remoteAudio?.result || "none",
  };
  const errorName = remoteVideo?.errorName || remoteAudio?.errorName;
  if (errorName) report.errorName = errorName;
  if (typeof frames === "number" && Number.isFinite(frames) && frames >= 0) report.frames = Math.floor(frames);
  return report;
}

// OFF unless VITE_RTC_PLAYBACK_FIX is 1/true/on/yes.
export function playbackFixEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}
