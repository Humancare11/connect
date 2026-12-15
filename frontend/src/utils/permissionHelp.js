// In-call help for a blocked / missing microphone or camera (Google Meet style).
// Everything here is pure or takes its browser objects as arguments, so it is
// unit-testable. Used only when VITE_RTC_INCALL_PERMISSION_HELP is on.

// OFF unless "1"/"true"/"on"/"yes".
export function permissionHelpEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

// "ios-safari" | "android-chrome" | "desktop-chromium" | "other"
export function detectBrowserKind({ userAgent = "", platform = "", maxTouchPoints = 0 } = {}) {
  const ua = String(userAgent);
  // iPadOS 13+ reports itself as a Mac, with touch points.
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && maxTouchPoints > 1);
  if (ios) return "ios-safari";
  if (/Android/i.test(ua)) return "android-chrome";
  if (/Chrome|Chromium|Edg\//i.test(ua) && !/OPR\/|Firefox/i.test(ua)) return "desktop-chromium";
  return "other";
}

const STEPS = {
  "ios-safari": [
    "Tap the \u201CaA\u201D icon in the address bar.",
    "Tap Website Settings, then set Microphone and Camera to Allow.",
    "Or open Settings \u2192 Safari \u2192 Microphone / Camera and choose Allow.",
    "Come back to this page \u2014 we will try again automatically.",
  ],
  "android-chrome": [
    "Tap the lock icon in the address bar.",
    "Tap Permissions, then set Microphone and Camera to Allow.",
    "Come back to this page \u2014 we will try again automatically.",
  ],
  "desktop-chromium": [
    "Click the blocked camera / microphone icon in the address bar.",
    "Choose \u201CAlways allow\u201D, then click Done.",
    "We will try again automatically.",
  ],
  other: [
    "Open this site\u2019s permission settings from the address bar.",
    "Allow the microphone and the camera.",
    "Then come back to this page.",
  ],
};

export function permissionSteps(kind) {
  return STEPS[kind] || STEPS.other;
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
export function permissionProblem({ audioMissing, videoMissing, states = {} }) {
  const audio = Boolean(audioMissing) && states.microphone !== "granted";
  const video = Boolean(videoMissing) && states.camera !== "granted";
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
