// In-call help for a blocked / missing microphone or camera (Google Meet style).
// Everything here is pure or takes its browser objects as arguments, so it is
// unit-testable. Used only when VITE_RTC_INCALL_PERMISSION_HELP is on.

// OFF unless "1"/"true"/"on"/"yes".
export function permissionHelpEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

// "ios-safari" | "ios-other" | "android-chrome" | "desktop-chromium" | "other"
export function detectBrowserKind({ userAgent = "", platform = "", maxTouchPoints = 0 } = {}) {
  const ua = String(userAgent);
  // iPadOS 13+ reports itself as a Mac, with touch points.
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && maxTouchPoints > 1);
  // Chrome / Firefox / Edge on iPhone are Safari underneath but have their own switch in Settings.
  if (ios && /CriOS|FxiOS|EdgiOS/i.test(ua)) return "ios-other";
  if (ios) return "ios-safari";
  if (/Android/i.test(ua)) return "android-chrome";
  if (/Chrome|Chromium|Edg\//i.test(ua) && !/OPR\/|Firefox/i.test(ua)) return "desktop-chromium";
  return "other";
}

// Steps name only what is blocked: `what` is "Camera", "Microphone" or "Camera and Microphone".
const STEPS = {
  "ios-safari": (what) => [
    `Tap aA in the address bar \u203A Website settings \u203A ${what} \u203A Allow.`,
    `Or open Settings \u203A Safari \u203A ${what} and choose Allow.`,
    "Come back to the call. We will try again automatically.",
  ],
  "ios-other": (what) => [
    `Open the iPhone Settings app \u203A Firefox (or Chrome) \u203A ${what} \u203A On.`,
    "Then come back to the call. We will try again automatically.",
  ],
  "android-chrome": (what) => [
    `Tap the lock icon in the address bar \u203A Permissions \u203A ${what} \u203A Allow.`,
    "Come back to the call. We will try again automatically.",
  ],
  "desktop-chromium": (what) => [
    `Click the blocked ${what.toLowerCase()} icon in the address bar \u203A Always allow \u203A Done.`,
    "We will try again automatically.",
  ],
  other: (what) => [
    `Open this site's permission settings from the address bar and allow the ${what.toLowerCase()}.`,
    "Then come back to this page.",
  ],
};

export function blockedWhat({ audio, video }) {
  if (audio && video) return "Camera and Microphone";
  return audio ? "Microphone" : "Camera";
}

export function permissionSteps(kind, { audio = true, video = true } = {}) {
  return (STEPS[kind] || STEPS.other)(blockedWhat({ audio, video }));
}

// "doctor" | "patient" | anything else -> how the other person is named.
export const roleLabel = (role) => (role === "doctor" ? "the doctor" : role === "patient" ? "the patient" : "the other person");
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// The banner for the person who has the problem. `otherRole` is the OTHER person's role.
export function bannerCopy({ audio, video, otherRole }) {
  const who = roleLabel(otherRole);
  if (audio && video) {
    return {
      message: `Your camera and microphone are blocked. ${cap(who)} can't see or hear you.`,
      button: "Allow microphone and camera",
    };
  }
  if (video) return { message: `Your camera is blocked, so ${who} can't see you.`, button: "Allow camera" };
  return { message: `Your microphone is blocked, so ${who} can't hear you.`, button: "Allow microphone" };
}

// The one short line shown on the other person's side. `peerRole` is the role of the person with the problem.
export function peerStatusLine({ camOff, micOff, peerRole }) {
  const who = roleLabel(peerRole);
  if (camOff && micOff) return `${cap(who)} has joined but can't be seen or heard yet.`;
  if (camOff) return `${cap(who)}'s camera is off or blocked. They can still hear you.`;
  if (micOff) return `You can see ${who} but can't hear them.`;
  return "";
}

export function initialsOf(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] || "";
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toUpperCase() || "?";
}

// Which devices to name in the banner.
export function missingLabel({ audioMissing, videoMissing }) {
  if (audioMissing && videoMissing) return "microphone and camera";
  if (audioMissing) return "microphone";
  if (videoMissing) return "camera";
  return "";
}

// A device that is missing but whose permission is "granted" is not a
// permission problem (no camera plugged in, or another app holds it); the
// banner leaves that to the existing notices. "unknown" (Safari has no
// permissions API for these) and "prompt"/"denied" are permission problems.
export function permissionProblem({ audioMissing, videoMissing, states = {}, failure = null }) {
  // A device that is busy or absent is shown even when permission is granted.
  const audio = Boolean(audioMissing) && (Boolean(failure) || states.microphone !== "granted");
  const video = Boolean(videoMissing) && (Boolean(failure) || states.camera !== "granted");
  return { audio, video, any: audio || video };
}

async function queryOne(nav, name) {
  try {
    const status = await nav.permissions.query({ name });
    return status;
  } catch {
    return null; // name not supported (Safari / Firefox for camera & mic)
  }
}

// -> { states: { microphone, camera }, changeSupported, stop() }
// states are "granted" | "denied" | "prompt" | "unknown". `onChange` is called
// with the new states whenever the browser reports a change.
export async function watchMediaPermissions(nav, onChange = () => {}) {
  const names = ["microphone", "camera"];
  const states = { microphone: "unknown", camera: "unknown" };
  const statuses = [];
  if (nav?.permissions?.query) {
    for (const name of names) {
      const status = await queryOne(nav, name);
      if (!status) continue;
      states[name] = status.state;
      const handler = () => {
        states[name] = status.state;
        onChange({ ...states });
      };
      if (typeof status.addEventListener === "function") status.addEventListener("change", handler);
      else status.onchange = handler;
      statuses.push({ status, handler });
    }
  }
  return {
    states: { ...states },
    changeSupported: statuses.length > 0,
    stop() {
      for (const { status, handler } of statuses) {
        if (typeof status.removeEventListener === "function") status.removeEventListener("change", handler);
        else status.onchange = null;
      }
      statuses.length = 0;
    },
  };
}

// Decides whether an automatic retry may run now. Triggers (permission change,
// page visible again, window focus) all go through this, so a user on a phone
// who comes back from Settings gets exactly one retry, not a prompt storm.
export function createAutoRetryGate({ minGapMs = 2000, maxAttempts = 8, now = () => Date.now() } = {}) {
  let last = -Infinity;
  let attempts = 0;
  return {
    allow() {
      const t = now();
      if (attempts >= maxAttempts || t - last < minGapMs) return false;
      last = t;
      attempts += 1;
      return true;
    },
    reset() {
      attempts = 0;
      last = -Infinity;
    },
    get attempts() {
      return attempts;
    },
  };
}

// Reload keeps the user in the same call: the PIN session token and guest id
// are already in localStorage, so the page lands on the join screen with the
// name filled in. This marker (sessionStorage, 2 min) lets that screen press
// "Join" once on its own, so the person does not have to tap it again.
const AUTOJOIN_TTL_MS = 2 * 60 * 1000;
const autoJoinKey = (roomId) => `hc-permhelp-autojoin:${roomId}`;

export function markAutoJoin(storage, roomId, now = Date.now()) {
  try {
    storage.setItem(autoJoinKey(roomId), String(now));
  } catch {
    // storage unavailable: the person taps Join themselves.
  }
}

// True once, if a fresh marker exists; the marker is consumed either way.
export function consumeAutoJoin(storage, roomId, now = Date.now()) {
  try {
    const raw = storage.getItem(autoJoinKey(roomId));
    storage.removeItem(autoJoinKey(roomId));
    const at = Number(raw);
    return Number.isFinite(at) && at > 0 && now - at >= 0 && now - at <= AUTOJOIN_TTL_MS;
  } catch {
    return false;
  }
}

// Peer indicator for the appointment call (no server relay of mic state): the
// remote audio is "silent" when inbound-rtp audio packetsReceived has not
// grown for `silentMs`. Feed it one sample per poll; it answers true/false.
export function createSilenceWatch({ silentMs = 4500 } = {}) {
  let lastPackets = null;
  let lastGrowthAt = null;
  let silent = false;
  return {
    sample(packetsReceived, nowMs) {
      if (!Number.isFinite(packetsReceived)) return silent;
      if (lastPackets === null || packetsReceived > lastPackets) {
        lastGrowthAt = nowMs;
        silent = false; // audio arrived: clear at once
      } else if (nowMs - lastGrowthAt >= silentMs) {
        silent = true;
      }
      lastPackets = packetsReceived;
      return silent;
    },
    reset() {
      lastPackets = null;
      lastGrowthAt = null;
      silent = false;
    },
    get silent() {
      return silent;
    },
  };
}

// Sum of audio packetsReceived from an RTCStatsReport (or any iterable of stats).
export function audioPacketsReceived(report) {
  let total = null;
  report?.forEach?.((stat) => {
    if (stat?.type === "inbound-rtp" && (stat.kind === "audio" || stat.mediaType === "audio")) {
      total = (total ?? 0) + (Number(stat.packetsReceived) || 0);
    }
  });
  return total;
}

// ── Why the last camera/microphone request failed (even when permission is granted) ──
// "in_use" (NotReadableError) | "not_found" (NotFoundError) | null. A permission
// denial is null on purpose: it gets the permission steps instead.
export function classifyMediaFailure(input) {
  const names = [];
  const add = (e) => e && names.push(String(e.name || ""));
  if (input) {
    add(input);
    add(input.deviceErrors?.audio);
    add(input.deviceErrors?.video);
    add(input.audio);
    add(input.video);
  }
  if (names.some((n) => n === "NotAllowedError" || n === "PermissionDeniedError")) return null;
  if (names.some((n) => n === "NotReadableError" || n === "TrackStartError")) return "in_use";
  if (names.some((n) => n === "NotFoundError" || n === "DevicesNotFoundError")) return "not_found";
  return null;
}

export const DEVICE_FAILURE_TEXT = {
  in_use:
    "Your camera/microphone is being used by another app (Zoom, Teams, WhatsApp). Close it and tap Retry.",
  not_found: "No camera/microphone found. Check that it is connected.",
};

let lastFailure = null;
let settledOnce = false; // some camera/mic request has finished (not just started)
export const hasMediaSettled = () => settledOnce;
const failureListeners = new Set();
export const getMediaFailure = () => lastFailure;
export function subscribeMediaFailure(listener) {
  failureListeners.add(listener);
  return () => failureListeners.delete(listener);
}
export function setMediaFailure(kind) {
  if (kind === lastFailure) return;
  lastFailure = kind;
  failureListeners.forEach((l) => l());
}
// Feed it every camera/mic request: the newest one decides (success clears).
export function noteMediaRequest(promise, deviceErrorsOf = () => null) {
  promise.then(
    (stream) => {
      settledOnce = true;
      setMediaFailure(classifyMediaFailure(deviceErrorsOf(stream)));
    },
    (error) => {
      settledOnce = true;
      setMediaFailure(classifyMediaFailure(error));
    },
  );
}
