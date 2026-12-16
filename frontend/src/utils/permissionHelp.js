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

// ── Off (the person's own choice) vs blocked (no device access) ──
// "on" | "muted" (mic) / "off" (camera) | "blocked"
export function localMediaState({ micMissing, camMissing, micOn, camOn }) {
  return {
    mic: micMissing ? "blocked" : micOn ? "on" : "muted",
    cam: camMissing ? "blocked" : camOn ? "on" : "off",
  };
}

// What we tell the other person. "Off" flags stay true when blocked, so an old
// client that only reads isMicOff / isCamOff still behaves.
export function mediaStatePayload({ micMissing, camMissing, micOn, camOn }) {
  return {
    isMicOff: Boolean(micMissing) || !micOn,
    isCamOff: Boolean(camMissing) || !camOn,
    ...(micMissing ? { micBlocked: true } : {}),
    ...(camMissing ? { cameraBlocked: true } : {}),
  };
}

// What we show for the other person, from what they told us.
// `msg` is null when we have not heard from them (old client): then
// `silentGuess` (no audio packets for a few seconds) is the only hint.
export function peerMediaState(msg, { silentGuess = false } = {}) {
  if (!msg) return { mic: silentGuess ? "guess" : "on", cam: "on" };
  return {
    mic: msg.micBlocked ? "blocked" : msg.isMicOff ? "muted" : "on",
    cam: msg.cameraBlocked ? "blocked" : msg.isCamOff ? "off" : "on",
  };
}

// Red badges on the other person's tile: whose device, and blocked vs turned off.
export function peerTags({ mic, cam, peerRole }) {
  const who = peerName(peerRole);
  const tag = (kind, label) => ({ kind, level: "warn", label });
  const tags = [];
  if (cam === "blocked") tags.push(tag("cam", `${who}'s camera is blocked`));
  else if (cam === "off") tags.push(tag("cam", `${who} camera off`));
  if (mic === "blocked") tags.push(tag("mic", `${who}'s microphone is blocked`));
  else if (mic === "guess") tags.push(tag("mic", `${who}'s microphone is off or blocked`));
  else if (mic === "muted") tags.push(tag("mic", `${who} muted`));
  return tags;
}

export const peerName = (role) => (role === "doctor" ? "Doctor" : role === "patient" ? "Patient" : "Guest");

// One short line, only when something is blocked. `peerRole` is the role of the person with the problem.
export function peerLine({ mic, cam, peerRole }) {
  const who = roleLabel(peerRole);
  if (cam === "blocked" && mic === "blocked") return `${cap(who)} can't be seen or heard until they allow it.`;
  if (cam === "blocked") return `${cap(who)} can't be seen until they allow it.`;
  if (mic === "blocked") return `You can't hear ${who} until they allow it.`;
  if (mic === "guess") return `You can't hear ${who} right now.`;
  return "";
}

// Tile shows initials instead of video for a camera that is off or blocked.
export const camHidden = (cam) => cam === "off" || cam === "blocked";

export function initialsOf(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] || "";
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toUpperCase() || "?";
}

// Some phones end the camera that was just started when the microphone request is then
// refused. Ask for the camera once more, and say so in the log and the call report.
export async function reviveCameraAfterMicDenial(stream, audioError, getUserMedia, video, settleMs = 300) {
  if (!audioError || !stream?.getVideoTracks().length) return false;
  await new Promise((resolve) => setTimeout(resolve, settleMs));
  const dead = stream.getVideoTracks().filter((t) => t.readyState === "ended");
  if (!dead.length) return false;
  console.info("[media] camera_ended_after_mic_denial");
  dead.forEach((t) => stream.removeTrack(t));
  try {
    (await getUserMedia({ audio: false, video })).getTracks().forEach((t) => stream.addTrack(t));
  } catch (err) {
    console.info("[media] camera_restart_after_mic_denial_failed", err?.name);
  }
  stream.cameraEndedAfterMicDenial = true;
  return true;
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
export function permissionProblem({ audioMissing, videoMissing, states = {}, failure = null, stuck = false }) {
  // A device that is busy or absent is shown even when permission is granted,
  // and so is one that stays missing after we gave up retrying (stuck).
  const force = Boolean(failure) || Boolean(stuck);
  const audio = Boolean(audioMissing) && (force || states.microphone !== "granted");
  const video = Boolean(videoMissing) && (force || states.camera !== "granted");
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

// ── Allow button: the browser's <usermedia> element where it exists ──
export function usermediaSupported(win = typeof window !== "undefined" ? window : {}) {
  return Boolean(win) && "HTMLUserMediaElement" in win;
}

// Ask for only what is missing.
export function usermediaConstraints({ audio, video }) {
  return { audio: Boolean(audio), video: Boolean(video) };
}

// A stream delivered by <usermedia> / getUserMedia is useful if it has a live
// track of a kind we are missing.
export function usefulStream(stream, { audio, video }) {
  const tracks = stream?.getTracks?.() ?? [];
  return tracks.some(
    (t) => t.readyState !== "ended" && ((t.kind === "audio" && audio) || (t.kind === "video" && video)),
  );
}

// ── Publish a track that arrived after the call started ──
// 1) a sender of that kind: replaceTrack. 2) an idle transceiver of that kind
// (no track, e.g. negotiated recvonly): put the track on it. 3) otherwise addTrack.
// A transceiver that cannot send yet is switched to sendrecv, which makes the
// browser fire negotiationneeded; the page's own offer path then renegotiates
// (its glare handling and signaling gate stay in charge).
// Returns { action, needsNegotiation }.
export async function publishLocalTrack(pc, track, stream) {
  const sends = (d) => d === "sendrecv" || d === "sendonly";
  const transceivers = pc.getTransceivers?.() ?? [];
  const kindOf = (t) => t.receiver?.track?.kind || t.sender?.track?.kind;
  const mine = transceivers.filter((t) => !t.stopped && t.direction !== "stopped" && kindOf(t) === track.kind);
  // A slot without a mid was never negotiated (our own placeholder for a blocked device, next
  // to the one the other side's offer created): a track there is never sent.
  const negotiated = mine.filter((t) => t.mid !== null);
  const pool = negotiated.length ? negotiated : mine;
  const withSender = pool.find((t) => t.sender?.track);
  const free = pool.filter((t) => !t.sender?.track);
  // Best a slot that already sends; a retired placeholder (inactive) only if there is no other.
  const idle = free.find((t) => sends(t.currentDirection)) || free.find((t) => t.direction !== "inactive") || free[0];
  const target = withSender || idle;
  if (!target) {
    pc.addTrack(track, stream);
    return { action: "addTrack", needsNegotiation: true };
  }
  await target.sender.replaceTrack(track);
  for (const t of mine) {
    if (t !== target && t.mid === null && t.sender?.track) await t.sender.replaceTrack(null);
  }
  try {
    if (stream && typeof target.sender.setStreams === "function") target.sender.setStreams(stream);
  } catch {
    // optional
  }
  let needsNegotiation = false;
  if (!sends(target.direction)) {
    target.direction = "sendrecv";
    needsNegotiation = true;
  }
  return { action: withSender ? "replaceTrack" : "useIdleTransceiver", needsNegotiation };
}
