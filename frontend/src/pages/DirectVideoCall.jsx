import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import socket from "../socket";
import api from "../api";
import { PEER_REBUILD_MAX_COUNT, isPeerDrivenRebuild } from "../utils/negotiationRules";
import {
  STUN_ONLY_CONFIG,
  sanitizeIceServers,
  validateIceServers,
  hasTurnServer,
} from "../utils/rtcIceConfig";
import CallMoreMenu from "../components/CallMoreMenu";
import useMobileCallControls from "../hooks/useMobileCallControls";
import "./videocall.css";
import "./directvideocall.css";
import HumancareLogo from "../assets/VideoCallingImage.png";
import { retryDebugLog, retryDebugPollInboundVideoStats } from "../utils/retryDebug";
import { isRetryableDirectCode, nextJoinRetryDelay } from "../utils/roomDenyRetry";
import { iceRecoveryBudgetRefilled } from "../utils/iceRecoveryBudget";
import { createRestartRequestBackoff } from "../utils/retryBackoff";
import { createRecoveryCap, reconnectCapEnabled, PEER_PRESENT_PROBE_MS, PEER_ABSENT_MEDIA_WAIT_MS } from "../utils/recoveryCap";
import { buildCallStatsSample } from "../utils/callStatsSample";
import { flagEnabled } from "../utils/featureFlags";
import { glareFixEnabled, makeLocalOffer } from "../utils/offerGlare";
import AudioOnlyOffer from "../components/AudioOnlyOffer";
import { isAdaptiveVideoEnabled, isVideoPauseEnabled, videoStateMessage } from "../utils/adaptiveVideo";
import WeakNetworkNotice from "../components/WeakNetworkNotice";
import VpnHintNotice from "../components/VpnHintNotice";
import { useVpnHint } from "../utils/useVpnHint";
import { directWaitingView } from "../utils/directCallStatus";
import { useAdaptiveVideo } from "../utils/useAdaptiveVideo";
import PreCallCheck from "../components/PreCallCheck";
import { usePrecallCheck } from "../utils/usePrecallCheck";
import { mediaFromStream } from "../utils/precallCheck";
import { presentedFrames, startRemoteVideoMonitor, waitingForVideoText } from "../utils/remoteVideoWatch";
import { playAll, playbackBlockedFrom, playbackFixEnabled, playbackReport } from "../utils/playbackResume";
import {
  HELD_CALL_CHECK_MS,
  RESTART_BEFORE_REBUILD_MS,
  createHeldCallWatch,
  restartRecovered,
  shouldHoldCall,
} from "../utils/keepLiveCall";
import { probeSocketAlive } from "../utils/socketLiveness";
import { createNetworkRecovery, fastReconnectEnabled } from "../utils/networkRecovery";
import { deviceErrorsOf, mediaProblems, recordDeviceErrors } from "../utils/mediaErrors";
import MediaGate from "../components/MediaGate";
import { createRetryRejoin, retryRejoinEnabled } from "../utils/retryRejoin";
import { mediaHealthEnabled, cameraNotice, watchMediaRequest } from "../utils/mediaHealth";
import { useMediaHealth } from "../utils/useMediaHealth";
import { restartNoticeEnabled } from "../utils/restartNotice";
import { useRestartNotice } from "../utils/useRestartNotice";
import { gateChecks, gateChoice, gateReasons, precallBlockEnabled } from "../utils/mediaGate";
import PermissionHelpBanner from "../components/PermissionHelpBanner";
import { PeerMediaStatus, TileCover } from "../components/PeerMediaStatus";
import {
  reviveCameraAfterMicDenial,
  camHidden,
  consumeAutoJoin,
  localMediaState,
  mediaStatePayload,
  noteMediaRequest,
  peerMediaState,
  permissionHelpEnabled,
  publishLocalTrack,
} from "../utils/permissionHelp";
import { useGateReport } from "../utils/useGateReport";
import {
  DIRECT_NOT_IN_ROOM_EVENTS,
  JOIN_CONFIRM_TIMEOUT_MS,
  RESEND_WINDOW_MS,
  SHORT_SIGNAL_TTL_MS,
  candidateIsCurrent,
  createRejoinBudget,
  createSignalingGate,
} from "../utils/signalingGate";
import { useSlowConnectNotice } from "../utils/slowConnectNotice";
import { createLocalMediaRecovery, hasEndedTrack } from "../utils/localMediaRecovery";
import { createPinActionRunner } from "../utils/directPinRunner";
import { extractDtlsFingerprint } from "../utils/webrtcSdp";
import { MEDIA_ACQUIRE_TIMEOUT_MS, mediaAcquireTimedOut } from "../utils/mediaTimeout";
import { ensureLocalTracksSentInAnswer } from "../utils/webrtcTransceivers";
import {
  detectInAppBrowser,
  buildAndroidChromeIntentUrl,
  isAndroidUserAgent,
} from "../utils/inAppBrowser";
import { createMicLevelMeter } from "../utils/micLevelMeter";
import { apiBaseOf } from "../features/livechat/apiBase";
import { useConsultationRecording, useRecordingNotice } from "../features/consultationRecording/useConsultationRecording";
import RecordingNotice from "../features/consultationRecording/RecordingNotice";
import { peerAwayText, peerLeftStatesEnabled, mayAutoEnd } from "../utils/peerLeftState";
import { useAloneTimer } from "../utils/useAloneTimer";
import { wakeLockEnabled } from "../utils/screenWakeLock";
import { useScreenWakeLock } from "../utils/useScreenWakeLock";
import { AlonePrompt, ConsultationEndedScreen } from "../components/ConsultationEnded";
import {
  FiMic,
  FiMicOff,
  FiVideo,
  FiVideoOff,
  FiPhoneOff,
  FiMessageSquare,
  FiSend,
  FiX,
  FiAlertTriangle,
  FiUser,
  FiClock,
  FiMaximize,
  FiMaximize2,
  FiMinimize,
  FiMinimize2,
  FiRefreshCw,
} from "react-icons/fi";

const MEDIA_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: {
    width: { ideal: 1280, max: 1920 },
    height: { ideal: 720, max: 1080 },
    frameRate: { ideal: 30, max: 30 },
    facingMode: "user",
  },
};

// How long the Retry button stays disabled after a tap.
const MANUAL_RETRY_GUARD_MS = 10_000;

// Shown to a device whose call was taken over by another device.
const CONTINUED_ELSEWHERE_MESSAGE = "This call continued on another device.";

const mediaErrorMessage = (err) => {
  if (!navigator.mediaDevices?.getUserMedia) {
    return "Your browser blocked camera/microphone access because this page isn't loaded over a secure (HTTPS) connection.";
  }
  switch (err?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera/microphone permission was denied. You can still join without them, or allow access and retry.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found on this device. You can still join without them.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your camera or microphone is already in use by another app. Close it and retry.";
    default:
      return "Camera or microphone access failed. You can still join without them.";
  }
};

// Every camera/mic request is also noted for the call report (media health).
function getCallMediaStream() {
  const request = requestCallMediaStream();
  if (INCALL_PERMISSION_HELP_ENABLED) noteMediaRequest(request, deviceErrorsOf);
  return MEDIA_HEALTH_ENABLED ? watchMediaRequest(request, deviceErrorsOf) : request;
}

// In-call retry with the permission help on: ask only for what is missing, so a
// working microphone is not captured again just because the camera was blocked.
function getMissingMediaStream(need) {
  const ask = (video) =>
    navigator.mediaDevices.getUserMedia({
      audio: need.audio ? MEDIA_CONSTRAINTS.audio : false,
      video: need.video ? video : false,
    });
  const request = ask(MEDIA_CONSTRAINTS.video).catch((err) =>
    err?.name === "OverconstrainedError" && need.video ? ask(true) : Promise.reject(err),
  );
  noteMediaRequest(request, deviceErrorsOf);
  return request;
}

async function requestCallMediaStream() {
  try {
    return await navigator.mediaDevices.getUserMedia(MEDIA_CONSTRAINTS);
  } catch {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: true,
      });
    } catch (secondErr) {
      const partialStream = new MediaStream();
      let lastErr = secondErr;
      let videoError = null;
      let audioError = null;
      try {
        const videoOnly = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: MEDIA_CONSTRAINTS.video,
        });
        videoOnly.getTracks().forEach((track) => partialStream.addTrack(track));
      } catch (videoErr) {
        lastErr = videoErr;
        videoError = videoErr;
      }
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: MEDIA_CONSTRAINTS.audio,
          video: false,
        });
        audioOnly.getTracks().forEach((track) => partialStream.addTrack(track));
      } catch (audioErr) {
        lastErr = audioErr;
        audioError = audioErr;
      }

      await reviveCameraAfterMicDenial(partialStream, audioError, (c) => navigator.mediaDevices.getUserMedia(c), MEDIA_CONSTRAINTS.video);
      if (partialStream.getTracks().length > 0) {
        return recordDeviceErrors(partialStream, { video: videoError, audio: audioError });
      }
      try {
        lastErr.deviceErrors = { video: videoError, audio: audioError };
      } catch {
        // A frozen error object: the pre-call check falls back to its name.
      }
      throw lastErr;
    }
  }
}

const ROOM_ERROR_MESSAGES = {
  not_found: "This meeting link is invalid.",
  expired: "This meeting link has expired.",
  closed: "This meeting has ended.",
  full: "This meeting already has two participants.",
  invalid: "This meeting link is invalid.",
  server_error: "Something went wrong while checking this link. Please try again.",
};

const NAME_STORAGE_KEY = "dvc-guest-name";
const SESSION_TOKEN_KEY_PREFIX = "dvc-session-";

// PIN-verified session token — mirrors getOrCreateGuestId's storage pattern
// so it survives a refresh/new-tab the same way, but is never auto-created:
// a missing token always means "ask for the PIN again" (no anonymous
// fallback, unlike guestId).
function getStoredSessionToken(roomId) {
  try {
    return localStorage.getItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`) || "";
  } catch {
    return "";
  }
}

function storeSessionToken(roomId, token) {
  try {
    if (token) localStorage.setItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`, token);
    else localStorage.removeItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`);
  } catch {
    // Storage unavailable — the PIN will just need to be re-entered next time.
  }
}

function roleLabel(role) {
  return role === "doctor" ? "Doctor" : role === "patient" ? "Patient" : "";
}

function getOrCreateGuestId(roomId) {
  const key = `dvc-guest-id-${roomId}`;
  let id = "";
  // localStorage (not sessionStorage): the same guestId must survive a new
  // tab, closing and reopening the tab, or an in-app browser handing off to
  // the system browser — all extremely common ways to open the same link
  // twice on one phone. sessionStorage gave each of those a fresh random
  // guestId, so the server (see join-direct-room's seat map, keyed by
  // guestId) saw a 3rd participant and rejected the real 2nd person with
  // "This meeting already has two participants" — confirmed in production.
  try {
    id = localStorage.getItem(key) || "";
  } catch {
    id = "";
  }
  if (!id) {
    id = typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      localStorage.setItem(key, id);
    } catch {
      // Storage unavailable (private mode, etc.) — fine, id just won't persist across a refresh.
    }
  }
  return id;
}

const fmtDuration = (secs) => {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
};

const fmtTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Chat messages here have no server-issued id — array-index keys were being
// used for the message list, fine only while messages are strictly appended.
// Tag each message with a stable client-side key at the moment it enters state.
const makeMessageKey = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Tags each offer so a stale/replayed answer (e.g. a redelivered socket
// event across a reconnect) can be told apart from a genuine fresh one —
// see handleAnswer's offerId correlation, mirrored from VideoCall.jsx.
const makeOfferId = () =>
  typeof crypto?.randomUUID === "function"
    ? crypto.randomUUID()
    : `offer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// First line of defense against a stuck Enter key / paste-loop flooding
// chat — the server has its own rate limit (see backend/utils/socketRateLimit.js),
// this just keeps the UI itself from firing faster than a human can type.
const CHAT_SEND_COOLDOWN_MS = 300;

const CONNECTION_STATS_INTERVAL_MS = 5000;
// direct-call-stats send cadence: every ~5s always, faster while an admin
// has the report page open (told via direct-monitoring-active) — never
// gated on a button, never shown to the participant. Independent of
// CONNECTION_STATS_INTERVAL_MS above, which drives getStats() itself (this
// reuses those cached readings rather than polling a second time).
const DIRECT_CALL_STATS_DEFAULT_INTERVAL_MS = 5000;
const DIRECT_CALL_STATS_WATCHED_INTERVAL_MS = 1500;
// direct-media-state: the server allows 5 per second per socket, so keep to 4.
const MEDIA_STATE_MIN_GAP_MS = 250;

// "You are muted" reminder tuning — see the mutedReminderMeterRef doc
// comment for the local-only mic-level approach. Sustain is tracked as a
// decaying "credit" (below) rather than requiring literally every single
// animation-frame sample to clear the threshold: real speech (and, it turns
// out, Chromium's fake test audio device alike) has brief natural dips
// between syllables even while genuinely "talking", and a strict
// every-frame check made the reminder effectively unreachable.
const MUTED_REMINDER_LEVEL_THRESHOLD = 0.15;
const MUTED_REMINDER_SUSTAIN_MS = 1000;
const MUTED_REMINDER_COOLDOWN_MS = 8000; // don't re-show immediately after one fades
const MUTED_REMINDER_TOAST_MS = 3000;

// Tighter than MEDIA_ACQUIRE_TIMEOUT_MS: the user is actively watching the
// "Retrying..." button (retryInCallMedia / the pre-join preview), so a stuck
// permission prompt or busy device must hand control back well within ~10s
// rather than leaving the UI stuck for the full initial-join budget.
const RETRY_MEDIA_TIMEOUT_MS = 10000;

// Reconnection tuning — mirrors VideoCall.jsx's ICE_RESTART_DELAY_MS /
// ICE_MAX_RECOVERY_ATTEMPTS / ICE_RECOVERY_COOLDOWN_MS / OFFER_ANSWER_TIMEOUT_MS
// constants, so a guest-link call self-heals from a dropped connection with
// the same resilience as an authenticated appointment call instead of only
// waiting on the peer to ask for (or perform) an ICE restart.
const ICE_RESTART_DELAY_MS = 2500;
const ICE_MAX_RECOVERY_ATTEMPTS = 4;
const ICE_RECOVERY_COOLDOWN_MS = 30000;
// How long to wait for a video-answer after sending an offer before treating
// it as lost — without this, a dropped/never-arriving answer leaves the
// offer sender stuck in "have-local-offer" forever, since nothing else ever
// rolls back a self-initiated offer. See VideoCall.jsx's identical constant.
const OFFER_ANSWER_TIMEOUT_MS = 8000;
// A stashed remote offer older than this is stale: the sender has long since
// rolled it back (its own OFFER_ANSWER_TIMEOUT_MS) and moved on, so answering
// it after a rebuild only produces an orphaned answer on their side. Mirrors
// VideoCall.jsx's PENDING_OFFER_MAX_AGE_MS.
const PENDING_OFFER_MAX_AGE_MS = 15000;
// A stashed offer replayed only once our own RTCPeerConnection exists (it
// arrived while we were still waiting for the camera/mic, up to
// MEDIA_ACQUIRE_TIMEOUT_MS = 8 s) must leave the sender time to take our
// answer: the sender rolls its offer back at OFFER_ANSWER_TIMEOUT_MS (also 8 s).
// Answering it after that leaves the two sides with different descriptions
// and the connection fails (seen in e2e d4, on untouched uat as well). Older
// than this, drop it: the sender's rollback sends a fresh offer, and our own
// first offer goes out from a clean state.
const REPLAY_OFFER_MAX_AGE_MS = OFFER_ANSWER_TIMEOUT_MS - 1500;
// How long a disconnected/failed connection state is given to self-heal
// (via the ICE-restart machinery above) before surfacing a manual "Retry"
// escape hatch to the user.
const RECONNECT_STALL_MS = 12000;
// After this many reconnect-stall episodes in a row without a successful
// reconnect in between, stop implying "still working on it" and offer an
// explicit way to end the call instead of retrying silently forever.
const MAX_RECONNECT_STALL_RETRIES = 3;
// How long the first WebRTC connection is given to reach "connected" before
// it's treated as stalled and the ICE-restart machinery is kicked. Without
// this, a first handshake that never completes but also never emits an
// explicit ICE "failed" (no TURN path, dropped SDP, offer glare, ICE stuck
// in "checking") leaves the call sitting on "Connecting…" forever with no
// recovery and no UI. Mirrors VideoCall.jsx's CONNECTION_FAIL_TIMEOUT_MS.
const CONNECTION_FAIL_TIMEOUT_MS = 25000;

// How much grace a freshly-built pc gets before an unhealthy state is worth
// tearing it down over. Without this, a duplicate/rapid "peer joined" signal
// (e.g. a signaling-level reconnect firing twice) can tear down and rebuild
// a pc that's only milliseconds old and still simply negotiating — never
// giving any single attempt a real chance to connect. Mirrors VideoCall
// .jsx's identical REBUILD_GRACE_MS.
const REBUILD_GRACE_MS = 3000;
// An orphaned answer (offerId mismatch, or arriving while not in
// "have-local-offer") is normal fallout from ordinary offer/answer glare in
// perfect negotiation — most resolve themselves via the collision/rollback
// logic already in handleOffer/handleAnswer. Only treat it as a sign of a
// genuinely broken session if the pc is *still* unhealthy this long after.
const ORPHANED_ANSWER_RECHECK_MS = 4000;
// Inbound-media watchdog (requestPcRebuild's "stall" trigger): how often two
// zero-growth samples in a row (see startStatsCollection) must span before
// being treated as a real stall, how long a pc may sit in "new"/"connecting"
// after negotiation before that alone counts as stalled, and how long to
// stay quiet after any automatic rebuild before evaluating stats again (a
// freshly rebuilt pc needs real time to reconnect and start flowing media,
// and re-triggering off its own still-connecting state would be the exact
// rebuild-loop this cooldown exists to prevent).
const MEDIA_STALL_NEVER_CONNECTED_MS = 10000;
const MEDIA_STALL_COOLDOWN_MS = 25000;
// Rate limit on *automatic* rebuilds only — manual Retry (forceReconnect) is
// deliberately exempt, since a person tapping the button is explicit intent,
// not a runaway loop.
const AUTO_REBUILD_MAX_COUNT = 3;
const AUTO_REBUILD_WINDOW_MS = 60000;
const KEEP_LIVE_CALL_ENABLED = flagEnabled(import.meta.env.VITE_RTC_KEEP_LIVE_CALL);
const GLARE_FIX_ENABLED = glareFixEnabled(import.meta.env.VITE_RTC_GLARE_FIX);
const PRECALL_CHECK_ENABLED = flagEnabled(import.meta.env.VITE_RTC_PRECALL_CHECK);
// Joining is held while a failed camera or microphone is shown, until the user
// picks how to go on. OFF unless VITE_RTC_PRECALL_BLOCK=1.
const PRECALL_BLOCK_ENABLED = precallBlockEnabled(import.meta.env.VITE_RTC_PRECALL_BLOCK);
// In the call: a clear "Allow microphone and camera" banner when either is blocked,
// and the other side is told. OFF unless VITE_RTC_INCALL_PERMISSION_HELP=1.
const INCALL_PERMISSION_HELP_ENABLED = permissionHelpEnabled(import.meta.env.VITE_RTC_INCALL_PERMISSION_HELP);
const RETRY_REJOIN_ENABLED = retryRejoinEnabled(import.meta.env.VITE_RTC_RETRY_REJOIN);
const MEDIA_HEALTH_ENABLED = mediaHealthEnabled(import.meta.env.VITE_RTC_MEDIA_HEALTH);
const RESTART_NOTICE_ENABLED = restartNoticeEnabled(import.meta.env.VITE_RTC_RESTART_NOTICE);
const ADAPTIVE_VIDEO_ENABLED = isAdaptiveVideoEnabled(import.meta.env.VITE_RTC_ADAPTIVE_VIDEO);
const VIDEO_PAUSE_ENABLED = ADAPTIVE_VIDEO_ENABLED && isVideoPauseEnabled(import.meta.env.VITE_RTC_VIDEO_PAUSE);
// Meet-style "left / waiting to rejoin" and a final "Consultation ended" for the
// patient (utils/peerLeftState.js). OFF unless VITE_RTC_PEER_LEFT_STATES=1.
const PEER_LEFT_STATES_ENABLED = peerLeftStatesEnabled(import.meta.env.VITE_RTC_PEER_LEFT_STATES);
// Keep the screen on during the call (Screen Wake Lock). OFF unless VITE_RTC_WAKE_LOCK=1.
const WAKE_LOCK_ENABLED = wakeLockEnabled(import.meta.env.VITE_RTC_WAKE_LOCK);
// The reconnect loop stops after 5 min / 8 peer requests and shows Retry, and a
// peer that is not in the room after our join is treated as gone (utils/recoveryCap.js).
// OFF unless VITE_RTC_RECONNECT_CAP=1.
const RECONNECT_CAP_ENABLED = reconnectCapEnabled(import.meta.env.VITE_RTC_RECONNECT_CAP);
// "Tap to resume audio/video": every play() starts inside the tap, a swapped stream
// (AbortError) or one still waiting for frames no longer shows the button, a tap
// anywhere on the call also resumes, and the result goes to the admin report
// (utils/playbackResume.js). OFF unless VITE_RTC_PLAYBACK_FIX=1.
const PLAYBACK_FIX_ENABLED = playbackFixEnabled(import.meta.env.VITE_RTC_PLAYBACK_FIX);
// Blocked mic/camera badges (with VITE_RTC_INCALL_PERMISSION_HELP): shown while
// the other person is in the call, not only while media is connected, and our
// blocked state is sent again every few seconds until it is fixed, so a lost or
// reset message cannot hide it. OFF unless VITE_RTC_BLOCKED_BADGE=1.
const BLOCKED_BADGE_ENABLED = /^(1|true|on|yes)$/i.test(String(import.meta.env.VITE_RTC_BLOCKED_BADGE ?? "").trim());
const BLOCKED_STATE_RESEND_MS = 5000;
// This page sets no sender limits of its own: the browser's defaults come back.
const FULL_CAMERA_TUNING = {};
const isPcConnected = (peer) =>
  !!peer &&
  (peer.connectionState === "connected" ||
    peer.iceConnectionState === "connected" ||
    peer.iceConnectionState === "completed");

// Short-lived TURN credentials minted by the backend for this specific room
// (see GET /api/direct-video-room/:roomId/ice-servers) — the same approach
// the appointment VideoCall page uses, kept independent since guests here
// have no authenticated identity to gate that page's endpoint on. Falls back
// to STUN only if the fetch fails or is unreachable, as that page does, so a
// backend hiccup degrades rather than blocks the call.
// A momentary network blip on this one round trip shouldn't be able to
// permanently degrade the call to STUN-only — retry once with a short backoff
// before giving up, like VideoCall.jsx does. Only *request* failures are
// retried; a response that came back but doesn't validate is a persistent
// server-side config problem, so that's reported and falls straight through
// to the STUN-only fallback rather than being retried pointlessly.
const ICE_FETCH_RETRY_DELAYS_MS = [1200];

async function fetchDirectRoomIceConfig(roomId) {
  for (let attempt = 0; attempt <= ICE_FETCH_RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const res = await api.get(`/api/direct-video-room/${roomId}/ice-servers`, { timeout: 6000 });
      const iceServers = sanitizeIceServers(res.data?.iceServers);
      const validationError = validateIceServers(iceServers);
      if (!validationError && iceServers.length) {
        return {
          iceServers,
          iceCandidatePoolSize: STUN_ONLY_CONFIG.iceCandidatePoolSize,
          bundlePolicy: "max-bundle",
          rtcpMuxPolicy: "require",
        };
      }
      console.error(
        "[direct-video-call] /ice-servers returned an unusable config — falling back to STUN only:",
        validationError || "no ICE servers in response",
      );
      break;
    } catch (err) {
      const nextDelay = ICE_FETCH_RETRY_DELAYS_MS[attempt];
      if (nextDelay === undefined) {
        console.warn(
          "[direct-video-call] /ice-servers fetch failed, falling back to STUN only:",
          err.message,
        );
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, nextDelay));
    }
  }
  return STUN_ONLY_CONFIG;
}

const playVideoElement = async (videoEl) => {
  if (!videoEl) return true;
  try {
    const playResult = videoEl.play?.();
    if (playResult && typeof playResult.then === "function") {
      await playResult;
    }
    return true;
  } catch (err) {
    console.warn("Video playback was blocked:", err?.message || err);
    return false;
  }
};

// Tracks a <video> element's intrinsic frame shape so the UI can switch
// object-fit from cover to contain for portrait streams (e.g. a guest
// holding a phone upright). "resize" fires whenever the underlying track's
// dimensions change (device rotation, camera renegotiation), not just once.
const watchVideoOrientation = (videoEl, onOrientationChange) => {
  if (!videoEl) return () => {};
  const update = () => {
    const { videoWidth, videoHeight } = videoEl;
    if (videoWidth && videoHeight) {
      onOrientationChange(videoHeight > videoWidth);
    }
  };
  update();
  videoEl.addEventListener("loadedmetadata", update);
  videoEl.addEventListener("resize", update);
  return () => {
    videoEl.removeEventListener("loadedmetadata", update);
    videoEl.removeEventListener("resize", update);
  };
};

// Turns raw WebRTC stats into a coarse, user-facing quality bucket. Inbound
// packet loss is derived from the DELTA between this poll and the previous
// one (not the raw cumulative counter) — using the cumulative value directly
// would mean a single lost packet early in a long call marks the connection
// "poor" for its entire remaining duration. packetsLost / packetsReceived
// come from the inbound-rtp reports (they don't exist on candidate-pair).
const deriveConnectionQuality = (diagnostics, previousSample) => {
  if (diagnostics.rtt === null) return "unknown";

  let lossRatio = 0;
  if (previousSample) {
    const deltaReceived = diagnostics.packetsReceived - previousSample.packetsReceived;
    const deltaLost = diagnostics.packetsLost - previousSample.packetsLost;
    if (deltaLost > 0 && deltaReceived + deltaLost > 0) {
      lossRatio = deltaLost / (deltaReceived + deltaLost);
    }
  }

  if (diagnostics.rtt > 400 || lossRatio > 0.08) return "poor";
  if (diagnostics.rtt > 200 || lossRatio > 0.03) return "weak";
  return "good";
};

// 6-digit PIN entry — large boxes, auto-advance, paste support, no
// case-sensitivity (digits only) — built for a phone-holding patient who
// may not be tech-savvy. Deliberately standalone rather than importing
// DoctorLogin's OTPInput, which carries unrelated login-flow styling.
function PinInput({ value, onChange, disabled }) {
  const inputs = useRef([]);
  const digits = (value + "      ").slice(0, 6).split("");

  const move = (i) => inputs.current[i]?.focus();

  const handleChange = (i, e) => {
    const ch = e.target.value.replace(/\D/g, "").slice(-1);
    const arr = [...digits];
    arr[i] = ch || " ";
    onChange(arr.join("").trimEnd().replace(/ /g, ""));
    if (ch && i < 5) move(i + 1);
  };

  const handleKey = (i, e) => {
    if (e.key === "Backspace") {
      const arr = [...digits];
      if (arr[i].trim()) {
        arr[i] = " ";
        onChange(arr.join("").trimEnd().replace(/ /g, ""));
      } else if (i > 0) {
        arr[i - 1] = " ";
        onChange(arr.join("").trimEnd().replace(/ /g, ""));
        move(i - 1);
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(text);
    move(Math.min(text.length, 5));
  };

  return (
    <div className="dvcall-pin-boxes">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <input
          key={i}
          ref={(el) => {
            inputs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i].trim()}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          className="dvcall-pin-box"
          aria-label={`PIN digit ${i + 1}`}
          autoFocus={i === 0}
        />
      ))}
    </div>
  );
}

export default function DirectVideoCall() {
  const { roomId } = useParams();
  const guestIdRef = useRef(getOrCreateGuestId(roomId));
  // New for every page load and never stored: lets the server tell a second tab
  // (which shares the guestId and PIN session) from this tab reconnecting.
  const [tabId] = useState(() =>
    typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  );

  // stage: checking -> [pin ->] prejoin -> call -> ended | error
  // "pin" is skipped entirely for legacy (pre-PIN) rooms, and skipped for
  // PIN rooms too when a valid sessionToken is already stored for this
  // room/browser (see the Step 1 effect below).
  const [stage, setStage] = useState("checking");
  // Mirrors `stage` for handlers registered once (empty dep array) that
  // still need to know the current stage without re-subscribing on every
  // stage change — e.g. the offline/pagehide listeners below, which are
  // only meaningful to report while actually in the call.
  const stageRef = useRef("checking");
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);
  const [errorInfo, setErrorInfo] = useState(null); // { code, msg }
  const [hasPin, setHasPin] = useState(false);
  const [role, setRole] = useState(""); // "doctor" | "patient" — known once verified/joined
  const roleRef = useRef("");
  const sessionTokenRef = useRef("");
  const [pinDigits, setPinDigits] = useState("");
  const [pinVerifying, setPinVerifying] = useState(false);
  const [pinError, setPinError] = useState("");
  const [pinBlocked, setPinBlocked] = useState(false);
  // Set when the PIN we just entered matches a role already held by
  // another device — the user has to explicitly confirm before we evict it.
  const [pinConflictRole, setPinConflictRole] = useState("");
  const [takingOver, setTakingOver] = useState(false);
  const [endedReason, setEndedReason] = useState("left"); // "left" | "closed" | "alone"
  // Server-provided reason text for the "closed" case (e.g. "The admin
  // ended this call, please rejoin." for a Force End, vs. the pre-existing
  // "This consultation has been ended by an administrator." for the
  // room-history Close button) — previously always shown as one fixed
  // generic string regardless of what the server actually said.
  const [closedMsg, setClosedMsg] = useState("");
  const [guestName, setGuestName] = useState(() => {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [previewMicOn, setPreviewMicOn] = useState(true);
  const [previewCamOn, setPreviewCamOn] = useState(true);
  const [previewError, setPreviewError] = useState("");
  // The devices that failed, for the pre-join gate: [{ device, reason, message }].
  const [mediaBlock, setMediaBlock] = useState([]);
  const [joinAnyway, setJoinAnyway] = useState(false);
  const joinAnywayRef = useRef(false);
  const joinFormRef = useRef(null);
  const gateInfoRef = useRef({}); // reason codes and choice, for the call report
  useGateReport(stage === "prejoin" && mediaBlock.length > 0 && !joinAnyway, () => ({
    roomId,
    guestId: guestIdRef.current,
    sessionToken: sessionTokenRef.current,
    checks: gateChecks(mediaBlock),
  }));
  // 0..1 local mic loudness for the pre-join preview's level bar — see
  // utils/micLevelMeter.js. Never sent anywhere.
  const [previewMicLevel, setPreviewMicLevel] = useState(0);
  // { status: "checking"|"ok"|"warning"|"error", msg } — advisory only, see
  // the Step 2b effect below.
  const [networkCheck, setNetworkCheck] = useState({ status: "checking", msg: "" });
  const [joining, setJoining] = useState(false);
  const [previewAttempt, setPreviewAttempt] = useState(0);
  const [nameError, setNameError] = useState("");
  // Advisory only — the room's /status check reported two participants
  // already present. The socket join is still the real gate (a returning
  // guest reclaiming their own seat is admitted regardless).
  const [roomFullHint, setRoomFullHint] = useState(false);

  // Computed once — navigator.userAgent doesn't change mid-session.
  const [inAppBrowser] = useState(() => detectInAppBrowser());
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const copyMeetingLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Clipboard access can be denied/unavailable — the link is already
      // visible in the address bar either way, so this is a soft failure.
    }
  }, []);

  const [callStatus, setCallStatus] = useState("waiting"); // waiting | connecting | connected | reconnecting
  // True only while an admin has this room's report page open — see the
  // "direct-monitoring-active" listener below. A ref, not state: it only
  // ever speeds up how often direct-call-stats is sent (see that effect
  // above), and is deliberately never rendered — there is no
  // participant-facing "being watched" indicator.
  const beingMonitoredRef = useRef(false);
  const [peerLeftNotice, setPeerLeftNotice] = useState(false);
  // The doctor (or patient) was in this call at least once: only then can the
  // patient be ended automatically for being alone (PEER_LEFT_STATES).
  const peerEverJoinedRef = useRef(false);
  const { timer: aloneTimer, secondsLeft: aloneSecondsLeft } = useAloneTimer({
    enabled: PEER_LEFT_STATES_ENABLED,
    onEnd: () => endAloneHandler(),
  });
  useScreenWakeLock(stage === "call", {
    enabled: WAKE_LOCK_ENABLED,
    log: (event, details) => console.info(`[call] ${event}`, details || ""),
  });
  const [peerName, setPeerName] = useState("");
  // Whether the other person is in the room. Display only (see directCallStatus.js):
  // nothing but the waiting text and the peer's label reads it.
  const [peerPresent, setPeerPresent] = useState(false);
  // Guards an accidental exit (mobile back-swipe / gesture, tab close) from
  // silently dropping the call — the user has to confirm.
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  // Mirrors micOn/camOn, but for the remote peer — driven entirely by the
  // direct-media-state signaling event (see announceMediaState/
  // handleMediaState). Never touched by any local media check.
  const [peerMicOff, setPeerMicOff] = useState(false);
  const [peerCamOff, setPeerCamOff] = useState(false);
  // What the other person told us (null until we hear from them): off vs blocked.
  const [peerMediaMsg, setPeerMediaMsg] = useState(null);
  const [peerCameraStopped, setPeerCameraStopped] = useState(false);
  const restarting = useRestartNotice(socket, RESTART_NOTICE_ENABLED);
  const cameraStoppedRef = useRef(false);
  const outgoingPausedRef = useRef(false);
  const [peerVideoPaused, setPeerVideoPaused] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [duration, setDuration] = useState(0);
  const [chatSendCoolingDown, setChatSendCoolingDown] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );

  // ── Stage/UI extras — same visual language as the main VideoCall screen ──
  const [isSwapped, setIsSwapped] = useState(false);
  const [isSelfViewMinimized, setIsSelfViewMinimized] = useState(false);
  const [isMainVideoPortrait, setIsMainVideoPortrait] = useState(false);
  const [isPipVideoPortrait, setIsPipVideoPortrait] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mobileControls = useMobileCallControls();
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [pipPos, setPipPos] = useState({ x: null, y: null });
  // True when the call has no local audio track to publish (mic denied, in
  // use by another app, or no mic on the device) — surfaced so the guest
  // isn't left believing they're audible when they aren't.
  const [localAudioMissing, setLocalAudioMissing] = useState(false);
  // Only read when INCALL_PERMISSION_HELP_ENABLED: no camera track in the local stream.
  const [localVideoMissing, setLocalVideoMissing] = useState(false);
  const [permHelpVisible, setPermHelpVisible] = useState(false);
  const localMissingRef = useRef({ audio: false, video: false });
  // In-call "retry camera/microphone" — for a guest who joined with a device
  // denied/busy and has since fixed it, without making them leave and rejoin.
  const [retryingInCallMedia, setRetryingInCallMedia] = useState(false);
  const retryingInCallMediaRef = useRef(false);
  // A stream from the browser's Allow button that arrived while a retry was
  // running: published as soon as that retry ends instead of being dropped.
  const pendingProvidedStreamRef = useRef(null);
  // True when the ICE config in use has no TURN relay (backend misconfigured
  // / unreachable and we fell back to STUN-only). The call can still work on
  // permissive networks, but will fail across strict NATs — tell the guest
  // rather than letting it silently hang on "Connecting…".
  const [iceRelayWarning, setIceRelayWarning] = useState(false);
  const [vpnHint, dismissVpnHint] = useVpnHint(socket);

  const previewVideoRef = useRef(null);
  const nameInputRef = useRef(null);
  const mainVideoRef = useRef(null);
  const pipVideoRef = useRef(null);
  // Dedicated, always-mounted sink for the remote party's audio. Both <video>
  // elements are kept muted; remote audio plays only through this element, so
  // swapping the view or hiding the self-view (which unmounts a <video>)
  // can't cut the other person's voice. Mirrors VideoCall.jsx.
  const remoteAudioRef = useRef(null);
  const mainVideoOrientationCleanupRef = useRef(null);
  const pipVideoOrientationCleanupRef = useRef(null);
  const localStreamRef = useRef(null);
  // The in-flight getCallMediaStream() promise from the pre-join preview.
  // Step 3 (the call) awaits this so a guest who clicks "Join now" before
  // capture finishes still gets their tracks published instead of racing the
  // preview effect's teardown.
  const localMediaPromiseRef = useRef(null);
  const remoteStreamRef = useRef(new MediaStream());

  // ── Consultation recording (doctor's browser only) ────────────────
  // Only PIN rooms know who the doctor is, so only those are recorded. The recorder only reads the call's
  // streams and never touches the connection, so a recording problem can't affect the call itself.
  const inCallStage = stage === "call";
  const { isRecording } = useConsultationRecording({
    enabled: role === "doctor" && inCallStage,
    active: callStatus === "connected",
    kind: "direct",
    refId: roomId,
    getSessionToken: () => sessionTokenRef.current,
    getLocalStream: () => localStreamRef.current,
    getRemoteStream: () => remoteStreamRef.current,
    remoteLabel: "Patient",
    localLabel: "Doctor",
  });
  const recordingNotice = useRecordingNotice(role === "patient" && inCallStage);
  const pcRef = useRef(null);
  // Monotonic token for setupPeerConnection runs. It now awaits the ICE-server
  // fetch and local-media capture before assigning pcRef.current, so a peer
  // leave/rejoin (or forceReconnect / teardown) can happen mid-build — those
  // bump this, and the in-flight run bails at its next checkpoint instead of
  // creating a second, orphaned RTCPeerConnection.
  const pcSetupGenerationRef = useRef(0);
  // Guards requestPcRebuild against overlapping rebuilds — every automatic
  // rebuild trigger (fingerprint mismatch, InvalidAccessError, an unhealthy
  // resumed pc, an orphaned answer, a stalled media watchdog) and manual
  // Retry all serialize through it. Not diagnostic-only: this is real
  // reconnect-logic state, part of the fix for the "blank video after Retry"
  // bug (stale RTCPeerConnection rejecting a rebuilt peer's fresh offer with
  // an m-line-order InvalidAccessError) and the follow-up race conditions
  // (duplicate/over-eager rebuilds, orphaned answers, silent media stalls).
  const peerRebuildInProgressRef = useRef(false);
  // Guards cleanupCall against re-entrancy (e.g. a rapid double-click on
  // "Leave Call" firing two click events before React re-renders the button
  // away) — every individual step inside it is independently idempotent, but
  // running the whole sequence twice is still wasted work (a second,
  // no-op "leave-direct-room" emit, redundant timer clears) worth skipping
  // outright rather than relying on each step's own idempotency. Mirrors
  // VideoCall.jsx's completedRef guard on performCleanup.
  const cleanupDoneRef = useRef(false);
  // Latest mic/camera toggle state, readable from non-React code paths
  // (setupPeerConnection applying the pre-join choice to freshly-captured
  // tracks; the toggle handlers) without a stale closure.
  const micOnRef = useRef(true);
  const mediaStateLastSentAtRef = useRef(0);
  const mediaStateTimerRef = useRef(null);
  const camOnRef = useRef(true);
  const previewMicOnRef = useRef(true);
  const previewCamOnRef = useRef(true);
  const isInitiatorRef = useRef(false);
  // Set once the server tells us (via direct-room-joined) that this guest is
  // rejoining a room it was already in — keeps the "Reconnecting…" label
  // stable through the follow-up direct-peer-joined for the joining side too.
  const resumedSessionRef = useRef(false);
  // True only while the other participant is actually in the room. Gates the
  // reconnect machinery so a peer who has genuinely left can't leave us
  // firing ICE-restart offers / restart-requests into an empty room.
  const peerPresentRef = useRef(false);
  const isSwappedRef = useRef(false);
  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  // Clears the flag above if the answer that would clear it never arrives.
  const ignoreOfferResetTimerRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  // An offer that arrived before our RTCPeerConnection had finished being
  // built (setupPeerConnection awaits the ICE-server fetch). Replayed by
  // setupPeerConnection once ready, rather than left for the peer's
  // offer-answer watchdog to retry ~8s later.
  const pendingRemoteOfferRef = useRef(null);
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const joinedRef = useRef(false);
  const timerRef = useRef(null);
  const chatEndRef = useRef(null);
  const chatSendCooldownTimerRef = useRef(null);
  const pageRef = useRef(null);
  const pipRef = useRef(null);
  const dragRef = useRef({ active: false, ox: 0, oy: 0, ex: 0, ey: 0 });
  const statsTimerRef = useRef(null);
  const lastStatsSampleRef = useRef(null);
  // Network route in use (relay/direct, protocol, TURN host), for the admin report.
  const lastRouteRef = useRef({});
  // utils/keepLiveCall.js: the pending "rebuild if the restart did not help"
  // timer, and the interval watching a call held after participant-left.
  const staleResumeTimerRef = useRef(null);
  const heldCallTimerRef = useRef(null);
  // utils/remoteVideoWatch.js: the notice, and the connection's restart action.
  const [remoteVideoState, setRemoteVideoState] = useState(null); // null | "waiting" | "paused"
  const remoteVideoMonitorRef = useRef(null);
  const remoteVideoRestartRef = useRef(() => {});
  const peerCamOffRef = useRef(false);
  // Last RTT/jitter/quality sampled by the 5s stats poll below — read by the
  // separate, faster direct-call-stats interval so that one doesn't need its
  // own getStats() poll (which would mean two concurrent stats polls running
  // whenever an admin is watching).
  const lastRttRef = useRef(null);
  const lastJitterRef = useRef(null);
  const lastQualityRef = useRef("unknown");
  const directCallStatsTimerRef = useRef(null);
  const lastStatsEmitAtRef = useRef(0);
  const iceConfigPromiseRef = useRef(null);

  // ── Reconnection state — mirrors VideoCall.jsx's equivalent refs ────────
  const iceRestartTimerRef = useRef(null);
  const iceRecoveryAttemptsRef = useRef(0);
  const lastIceRecoveryAtRef = useRef(0);
  // Paces "restart ICE" requests to the peer — see utils/retryBackoff.js.
  const restartBackoffRef = useRef(RECONNECT_CAP_ENABLED ? createRecoveryCap() : createRestartRequestBackoff());
  // RECONNECT_CAP: counts "peer joined" events, and the after-join presence probe.
  const peerJoinedSeqRef = useRef(0);
  // peer-joined count when our latest join was sent: the server can say
  // "peer joined" before it confirms our join, so compare against this.
  const joinSentSeqRef = useRef(0);
  const peerProbeTimerRef = useRef(null);
  const hasConnectedOnceRef = useRef(false);
  // Set on a disconnected/failed transition after the call has connected at
  // least once, and consumed the next time the connection reports healthy
  // again (whether via a real onconnectionstatechange "connected" event or
  // via resyncConnectionStateFromPeerConnection) — forces a remote-video
  // rebind for a recovery that reuses the SAME track (an ICE restart, or the
  // browser's own passive ICE self-healing), which never re-fires
  // pc.ontrack and would otherwise leave the <video> element frozen on its
  // last frame. Mirrors VideoCall.jsx's identical remoteRebindPendingRef.
  const remoteRebindPendingRef = useRef(false);
  // The DTLS fingerprint (see extractDtlsFingerprint, utils/webrtcSdp.js) of
  // the last remote offer this side successfully applied. Real
  // reconnect-logic state, not diagnostic: handleOffer's proactive rebuild
  // check compares an incoming offer's fingerprint against this to detect a
  // peer that tore down and rebuilt its RTCPeerConnection (its own Retry),
  // and requestPcRebuild resets it to null before rebuilding so
  // the replayed offer isn't mistaken for another rebuild — see both for
  // the full reasoning. Deliberately outside RETRY_DEBUG and outside
  // retryDebug.js: this must keep working even with debug logging disabled.
  const lastRemoteFingerprintRef = useRef(null);
  // Wall-clock time pcRef.current was constructed. Real reconnect-logic
  // state (not diagnostic-only, despite living alongside the debug refs
  // below): handlePeerJoined's rebuild gate uses this for REBUILD_GRACE_MS,
  // and the media-stall watchdog uses it for the "never connected" case.
  const pcCreatedAtRef = useRef(0);
  // ── requestPcRebuild support state ───────────────────────────────────
  // Timestamps of recent *automatic* rebuilds, for AUTO_REBUILD_MAX_COUNT /
  // AUTO_REBUILD_WINDOW_MS — see requestPcRebuild. Manual Retry
  // (forceReconnect) never reads or writes this.
  const autoRebuildTimestampsRef = useRef([]);
  // Rebuilds answering the peer's new connection: see negotiationRules.js.
  const peerRebuildTimestampsRef = useRef([]);
  // Debounces handleAnswer's "orphaned answer" recheck (see
  // scheduleOrphanedAnswerRecheck) — only one pending recheck at a time; a
  // newer orphaned answer reschedules rather than stacking a second timer.
  const orphanedAnswerCheckTimerRef = useRef(null);
  // Media-stall watchdog (startStatsCollection) state: previous sample to
  // diff against, how many consecutive zero-growth samples have been seen,
  // and a cooldown so a rebuild it triggers can't immediately re-trigger it
  // before the fresh pc has had real time to reconnect.
  const mediaStallSampleRef = useRef(null);
  const mediaStallConsecutiveCountRef = useRef(0);
  const mediaStallCooldownUntilRef = useRef(0);
  // TEMPORARY (RETRY_DEBUG): diagnostic-only state for the "blank video on
  // the other side after Retry" investigation — read/written only by
  // retryDebugLog call sites, never by call/reconnect logic. Mirrors
  // VideoCall.jsx's equivalent refs (added there first).
  const retryDebugPrevConnStateRef = useRef(null);
  const retryDebugPrevIceStateRef = useRef(null);
  // Fires if the (first) connection hasn't reached "connected" within
  // CONNECTION_FAIL_TIMEOUT_MS — see startConnectionWatchdog.
  const connectionFailTimerRef = useRef(null);
  const reconnectStallTimerRef = useRef(null);
  // How many times the stall banner has fired since the last successful
  // (re)connect — see MAX_RECONNECT_STALL_RETRIES.
  const reconnectStallCountRef = useRef(0);
  const pendingOfferIdRef = useRef(null);
  const offerAnswerTimeoutRef = useRef(null);
  const reconnectInProgressRef = useRef(false);
  const verifyingVisibilityRef = useRef(false);
  const setupPeerConnectionRef = useRef(() => {});
  // Cross-effect bridge to requestPcRebuild (defined inside the Step-3
  // effect, alongside setupPeerConnection) so forceReconnect — a plain
  // useCallback outside that effect — can route manual Retry through the
  // same serialized teardown/rebuild path every automatic trigger uses,
  // instead of duplicating its own. Same pattern as setupPeerConnectionRef.
  const requestPcRebuildRef = useRef(async () => {});
  // Re-arms the first-connect watchdog + stall banner from outside the Step-3
  // effect (forceReconnect), so a manual Retry that also stalls still
  // surfaces a way out instead of spinning silently.
  const armConnectWatchdogsRef = useRef(() => {});
  // Lets the browser's "online" event (registered outside the Step-3 effect,
  // below) nudge WebRTC recovery directly — covers a network path recovering
  // while the signaling socket itself never dropped (media/ICE and the
  // socket's transport are independent failure domains), instead of only
  // reacting to the next scheduled ICE-restart timer tick or socket
  // reconnect event.
  // Fast recovery after a network change (see utils/networkRecovery.js). Off unless
  // VITE_RTC_FAST_RECONNECT is set at build time. The effect further down creates
  // the controller; the big call effect fills restartIceForRecoveryRef.
  const fastRecoveryRef = useRef(null);
  const restartIceForRecoveryRef = useRef(() => {});
  const kickIceRecoveryRef = useRef(() => {});
  // Same cross-effect invocation pattern as kickIceRecoveryRef just above —
  // assigned inside the Step-3 effect (where handleConnectedState and
  // remoteRebindPendingRef live) and invoked from the online/offline effect
  // below. Covers a network-interface change (e.g. Wi-Fi <-> mobile data)
  // that the RTCPeerConnection absorbs without ever leaving "connected":
  // connectionState==="connected" is proof the transport is healthy, not
  // proof the remote video renderer is still painting fresh frames — see
  // its assignment for the full reasoning. Mirrors VideoCall.jsx's
  // identical fix and the equivalent, already-applied fix in the Flutter
  // app's VideoCallController._handleNetworkInterfaceChanged.
  const networkRecoveryRef = useRef(() => {});
  // Guards the function above against overlapping runs (e.g. the browser
  // firing "online" again before the previous check's settle delay has
  // finished).
  const networkRecoveryInProgressRef = useRef(false);
  const [reconnectStalled, setReconnectStalled] = useState(false);
  // null | "retrying" | "failed" — a refused join (room full / server error)
  // being retried with backoff while the call UI and local media stay up.
  const [joinRetryPhase, setJoinRetryPhase] = useState(null);
  // null | { phase: "recovering" | "failed" } - local camera/mic died mid-call.
  const [mediaRecovery, setMediaRecovery] = useState(null);
  const localMediaRecoveryRef = useRef(null);
  const pinRunnerRef = useRef(null);
  const joinDenyAttemptRef = useRef(0);
  // True once this page has been let into the room at least once. Only then is a
  // "full" refusal plausibly our OWN stale seat still being released (worth
  // retrying); for a first join it means a third person and is final at once.
  const joinedOnceRef = useRef(false);
  const joinRetryTimerRef = useRef(null);
  const rejoinRoomRef = useRef(() => {});
  const lastRetryTapAtRef = useRef(0);
  const [retryRejoin] = useState(() => createRetryRejoin({ enabled: RETRY_REJOIN_ENABLED }));
  const forceReconnectRef = useRef(() => {});
  // Every offer, answer, ICE candidate and the like goes through this gate. It
  // holds them until the server has answered this socket's join with
  // "direct-room-joined" - the server drops signaling from a socket that is not
  // in the room (not_in_room), and a join can be refused or still on its way
  // after a reconnect. See utils/signalingGate.js. Never call socket.emit for
  // an event in DIRECT_GATED_EVENTS directly (src/utils/directSignalingEmits.test.mjs).
  const directGateRef = useRef(null);
  if (!directGateRef.current) {
    directGateRef.current = createSignalingGate({
      emit: (event, payload) => socket.emit(event, payload),
      currentSocketId: () => (socket.connected ? socket.id || "" : ""),
      candidateEvent: "direct-ice-candidate",
    });
  }
  const directGate = directGateRef.current;
  // The stall banner reads "Waiting for the other person to reconnect…"
  // instead of the generic text — set immediately on the server's
  // peer-socket-down event (this side's own connection is fine, only the
  // peer's socket dropped) and cleared on peer-socket-up or a genuine
  // direct-participant-left. Mirrors VideoCall.jsx's identical state.
  const [waitingForOldPeer, setWaitingForOldPeer] = useState(false);
  const waitingForOldPeerRef = useRef(false);
  const clearWaitingForOldPeer = useCallback(() => {
    if (!waitingForOldPeerRef.current) return;
    waitingForOldPeerRef.current = false;
    setWaitingForOldPeer(false);
    setReconnectStalled(false);
  }, []);
  // Drives the manual "Retry" button's disabled/label state (see
  // forceReconnect) — separate from reconnectInProgressRef (the actual
  // re-entrancy guard) so the UI can be read declaratively in JSX.
  const [manualReconnecting, setManualReconnecting] = useState(false);
  const manualReconnectCooldownTimerRef = useRef(null);
  // Releases both the re-entrancy guard and the banner/button's
  // "Reconnecting…" hold after a manual Retry. Called from whichever happens
  // first — the rebuilt connection becoming healthy (handleConnectedState) or
  // the 5s fallback timer — so a rebuild that never gets healthy can't leave
  // the button stuck disabled. Idempotent (checked against
  // reconnectInProgressRef itself), safe to call from both paths.
  const releaseManualReconnectGuard = useCallback(() => {
    if (!reconnectInProgressRef.current) return;
    reconnectInProgressRef.current = false;
    setManualReconnecting(false);
    clearTimeout(manualReconnectCooldownTimerRef.current);
    manualReconnectCooldownTimerRef.current = null;
  }, []);

  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    isSwappedRef.current = isSwapped;
  }, [isSwapped]);

  // Keep the toggle-state refs in step with their React state.
  useEffect(() => {
    micOnRef.current = micOn;
  }, [micOn]);
  useEffect(() => {
    camOnRef.current = camOn;
  }, [camOn]);
  useEffect(() => {
    previewMicOnRef.current = previewMicOn;
  }, [previewMicOn]);
  useEffect(() => {
    previewCamOnRef.current = previewCamOn;
  }, [previewCamOn]);

  // A fully offline device previously only surfaced indirectly, once the
  // socket/ICE timeouts eventually fired. Report it immediately via the
  // browser's own connectivity signal instead.
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      // Best-effort — see direct-call-problem's doc comment server-side.
      // Only meaningful mid-call; harmless no-op otherwise since the socket
      // isn't in the room yet and the server drops it.
      if (stageRef.current === "call" && socket.connected) {
        socket.emit("direct-call-problem", { roomId, reason: "network_lost" });
      }
    };
    const handleOnline = () => {
      setIsOffline(false);
      // Recovery was previously purely timer-driven from the moment a drop
      // was first detected, regardless of whether the network was actually
      // back by then — a restart attempt built/sent while still offline
      // carries no usable ICE candidates and is effectively wasted. "online"
      // is the most reliable signal that connectivity is genuinely restored,
      // so use it to kick an immediate recovery check (and reconnect the
      // socket right away rather than waiting out its backoff delay).
      if (!socket.connected) socket.connect();
      else if (fastReconnectEnabled(import.meta.env.VITE_RTC_FAST_RECONNECT)) {
        // The fast-recovery controller (below) does its own probe and reconnect;
        // two of them would restart each other's new socket.
      } else {
        void probeSocketAlive(socket).then((alive) => {
          if (alive) return;
          socket.disconnect();
          socket.connect();
        });
      }
      restartBackoffRef.current.reset();
      kickIceRecoveryRef.current();
      // Also give the remote-video renderer a chance to recover in case the
      // PeerConnection never actually left "connected" throughout — see
      // networkRecoveryRef's assignment for the full reasoning.
      networkRecoveryRef.current();
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  useEffect(() => {
    if (!fastReconnectEnabled(import.meta.env.VITE_RTC_FAST_RECONNECT)) return undefined;
    const ctl = createNetworkRecovery({
      isOnline: () => typeof navigator === "undefined" || navigator.onLine !== false,
      isCallActive: () => stageRef.current === "call",
      probeSocket: () => probeSocketAlive(socket, 2000),
      reconnectSocket: () => {
        // Not connected: connect() is a no-op while an attempt is already running,
        // so a slow handshake is not restarted. Connected but dead: new socket.
        if (!socket.connected) {
          socket.connect();
          return;
        }
        socket.disconnect();
        socket.connect();
      },
      isJoinConfirmed: () => socket.connected && directGate.isOpen(),
      isIceHealthy: () => {
        const pc = pcRef.current;
        return Boolean(pc) && (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed");
      },
      restartIce: () => restartIceForRecoveryRef.current(),
      log: (event, detail) => console.info("[network-recovery]", event, detail),
    });
    fastRecoveryRef.current = ctl;
    const onOnline = () => ctl.trigger("online");
    const onOffline = () => ctl.trigger("offline");
    const onConnectionChange = () => ctl.trigger("connection_change");
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const conn = typeof navigator !== "undefined" ? navigator.connection : null;
    conn?.addEventListener?.("change", onConnectionChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      conn?.removeEventListener?.("change", onConnectionChange);
      ctl.dispose();
      fastRecoveryRef.current = null;
    };
  }, []);

  // Best-effort "leaving" signal (refinement to the call-report plan): a tab
  // close, app switch-away-and-kill, or phone lock can end the page with no
  // chance for an ordinary socket.emit to complete — pagehide + sendBeacon
  // is specifically designed to have a shot at completing in exactly that
  // situation, which a normal request often doesn't. Still not guaranteed
  // (there's no guarantee ANY code runs before the OS kills a backgrounded
  // tab) — the server falls back to a generic "reason unknown" disconnect
  // when this never arrives, deliberately never claiming more certainty
  // than actually exists. A deliberate "Leave call" click is unaffected —
  // that already reports "left_call" reliably via leave-direct-room.
  useEffect(() => {
    const handlePageHide = () => {
      if (stageRef.current !== "call" || !navigator.sendBeacon) return;
      const base = apiBaseOf(import.meta.env.VITE_API_URL); // production URL ends in "/"
      const url = `${base}/api/direct-video-room/${roomId}/leaving?guestId=${encodeURIComponent(guestIdRef.current)}`;
      navigator.sendBeacon(url);
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, [roomId]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // ── Step 1: validate the room link, no login required ─────────────────────
  useEffect(() => {
    let alive = true;
    api
      .get(`/api/direct-video-room/${roomId}/status`, { params: { guestId: guestIdRef.current } })
      .then((res) => {
        if (!alive) return;
        if (!res.data?.valid) {
          const reason = res.data?.reason || "not_found";
          setStage("error");
          setErrorInfo({ code: reason, msg: ROOM_ERROR_MESSAGES[reason] || ROOM_ERROR_MESSAGES.not_found });
          return;
        }
        setRoomFullHint(Boolean(res.data?.full));
        const pinRoom = Boolean(res.data?.hasPin);
        setHasPin(pinRoom);
        if (pinRoom) {
          const stored = getStoredSessionToken(roomId);
          if (stored) {
            sessionTokenRef.current = stored;
            setStage("prejoin");
            return;
          }
          setStage("pin");
          return;
        }
        setStage("prejoin");
      })
      .catch((err) => {
        if (!alive) return;
        const reason = err.response?.status === 404 ? "not_found" : "server_error";
        setStage("error");
        setErrorInfo({ code: reason, msg: ROOM_ERROR_MESSAGES[reason] });
      });

    return () => {
      alive = false;
    };
  }, [roomId]);

  // ── Step 1b: PIN entry (PIN rooms only, no stored session yet) ─────────────
  useEffect(() => {
    if (stage !== "pin") return;

    const handlePinOk = ({ role: grantedRole, sessionToken: token } = {}) => {
      pinRunnerRef.current?.done();
      setPinVerifying(false);
      setTakingOver(false);
      setPinConflictRole("");
      setRole(grantedRole || "");
      roleRef.current = grantedRole || "";
      sessionTokenRef.current = token || "";
      storeSessionToken(roomId, token || "");
      setStage("prejoin");
    };
    const handlePinError = ({ msg, blocked, code } = {}) => {
      // Transient server error: keep the spinner and retry with the same PIN.
      if (code === "server_error" && pinRunnerRef.current?.serverError()) return;
      pinRunnerRef.current?.done();
      setPinVerifying(false);
      setTakingOver(false);
      setPinBlocked(Boolean(blocked));
      setPinError(msg || "Incorrect PIN. Please check and try again.");
      if (!blocked) setPinDigits("");
    };
    const handlePinConflict = ({ role: conflictRole } = {}) => {
      pinRunnerRef.current?.done();
      setPinVerifying(false);
      setPinError("");
      setPinConflictRole(conflictRole || "");
    };

    socket.on("direct-pin-ok", handlePinOk);
    socket.on("direct-pin-error", handlePinError);
    socket.on("direct-pin-conflict", handlePinConflict);
    if (!socket.connected) socket.connect();

    return () => {
      socket.off("direct-pin-ok", handlePinOk);
      socket.off("direct-pin-error", handlePinError);
      socket.off("direct-pin-conflict", handlePinConflict);
    };
  }, [stage, roomId]);

  // One runner per page: retries a PIN request that got no answer, or got a
  // transient server_error, instead of leaving the form stuck on "Verifying...".
  const getPinRunner = useCallback(() => {
    if (!pinRunnerRef.current) {
      pinRunnerRef.current = createPinActionRunner({
        emit: (action) => {
          if (!socket.connected) socket.connect();
          if (action.type === "takeover") {
            socket.emit("direct-session-takeover", {
              roomId,
              pin: action.pin,
              guestId: guestIdRef.current,
              role: action.role,
            });
          } else {
            socket.emit("verify-direct-pin", { roomId, pin: action.pin, guestId: guestIdRef.current });
          }
        },
        onGiveUp: () => {
          console.warn("[direct-video-call] PIN request got no usable answer after retries");
          setPinVerifying(false);
          setTakingOver(false);
          setPinError("We couldn't reach the meeting service. Check your connection and press Verify again.");
        },
      });
    }
    return pinRunnerRef.current;
  }, [roomId]);

  useEffect(() => () => pinRunnerRef.current?.done(), []);

  const submitPin = useCallback(
    (event) => {
      event?.preventDefault();
      if (pinVerifying || pinDigits.length !== 6) return;
      setPinError("");
      setPinBlocked(false);
      setPinConflictRole("");
      setPinVerifying(true);
      getPinRunner().start({ type: "verify", pin: pinDigits });
    },
    [pinVerifying, pinDigits, getPinRunner],
  );

  const confirmTakeover = useCallback(() => {
    if (!pinConflictRole || pinVerifying) return;
    setPinError("");
    setPinVerifying(true);
    setTakingOver(true);
    getPinRunner().start({ type: "takeover", pin: pinDigits, role: pinConflictRole });
  }, [pinConflictRole, pinDigits, pinVerifying, getPinRunner]);

  const cancelTakeover = useCallback(() => {
    setPinConflictRole("");
    setPinDigits("");
  }, []);

  // ── Step 2: pre-join device preview ────────────────────────────────────────
  useEffect(() => {
    if (stage !== "prejoin") return;
    setPreviewError("");
    setMediaBlock([]);
    setJoinAnyway(false);
    joinAnywayRef.current = false;
    let cancelled = false;
    let micMeter = null;
    let micMeterRaf = null;

    // Local-only — see utils/micLevelMeter.js. Torn down whenever this
    // effect does, regardless of whether the user went on to join: Step 3
    // owns the stream from there, metering it isn't this effect's job.
    const stopMicMeter = () => {
      if (micMeterRaf) cancelAnimationFrame(micMeterRaf);
      micMeterRaf = null;
      micMeter?.stop();
      micMeter = null;
      setPreviewMicLevel(0);
    };
    const startMicMeter = (stream) => {
      stopMicMeter();
      micMeter = createMicLevelMeter(stream);
      if (!micMeter) return;
      const tick = () => {
        if (cancelled) return;
        setPreviewMicLevel(micMeter.getLevel());
        micMeterRaf = requestAnimationFrame(tick);
      };
      tick();
    };

    const mediaPromise = getCallMediaStream();
    localMediaPromiseRef.current = mediaPromise;

    // Keep the stream if the user has already committed to joining — the
    // call effect (Step 3) takes ownership of it from here. Only stop it
    // when the flow was genuinely abandoned (navigated away / retried
    // devices), which is the sole case where this effect tears down without
    // joinedRef being set.
    const adopt = (stream) => {
      if (cancelled && !joinedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      if (!cancelled) {
        if (previewVideoRef.current) {
          // Belt-and-braces over the JSX `muted` prop — the preview shows
          // the local stream, so it must never route mic audio to speakers.
          previewVideoRef.current.muted = true;
          previewVideoRef.current.srcObject = stream;
        }
        setPreviewMicOn(stream.getAudioTracks().length > 0);
        setPreviewCamOn(stream.getVideoTracks().length > 0);
        setPreviewError("");
        setPrecallMedia(mediaFromStream(stream));
        const problems = PRECALL_BLOCK_ENABLED ? mediaProblems({ stream }) : [];
        if (problems.length) gateInfoRef.current = gateReasons(problems);
        else if (gateInfoRef.current.cameraReason || gateInfoRef.current.microphoneReason) {
          gateInfoRef.current = { ...gateInfoRef.current, choice: "retry_fixed" };
        }
        setMediaBlock(problems);
        startMicMeter(stream);
      }
    };

    (async () => {
      // A stuck permission prompt / busy device otherwise leaves the preview
      // blank forever with no error and no Retry button — "Join now" isn't
      // gated on this promise so the user could still proceed, but nothing
      // told them that. Mirrors Step 3's ensureLocalMedia timeout handling.
      const timedOut = await mediaAcquireTimedOut(mediaPromise, RETRY_MEDIA_TIMEOUT_MS);
      if (cancelled) return;
      if (timedOut) {
        retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "preview:acquire_timed_out", {
          timeoutMs: RETRY_MEDIA_TIMEOUT_MS,
        });
        setPreviewError(
          "Camera/microphone access is taking too long. Check permissions and try again, or join without them.",
        );
        // Not "camera: false": the prompt is only slow, nothing has failed. The
        // pre-call check is sent once, so it waits for the real answer below.
        if (PRECALL_BLOCK_ENABLED) {
          const problems = ["camera", "microphone"].map((device) => ({
            device,
            reason: "timeout",
            message: `${device === "camera" ? "Camera" : "Microphone"}: the browser has not answered yet. Answer its permission prompt or close the app using it, then retry.`,
          }));
          gateInfoRef.current = gateReasons(problems);
          setMediaBlock(problems);
        }
        // Don't abandon it — adopt it if it eventually arrives instead of
        // leaving a live stream nobody ever attaches.
        mediaPromise.then(adopt).catch((err) => {
          if (cancelled) return;
          setPreviewError(mediaErrorMessage(err));
          setPrecallMedia({ camera: false, microphone: false });
        });
        return;
      }
      try {
        adopt(await mediaPromise);
      } catch (err) {
        if (!cancelled) {
          setPreviewError(mediaErrorMessage(err));
          setPrecallMedia({ camera: false, microphone: false });
          if (PRECALL_BLOCK_ENABLED) {
            const problems = mediaProblems({ error: err, secure: Boolean(navigator.mediaDevices?.getUserMedia) });
            gateInfoRef.current = gateReasons(problems);
            setMediaBlock(problems);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      stopMicMeter();
      // Only tear down the preview stream if the user actually abandoned the
      // flow (navigated away / retried devices) — not when we're moving
      // forward into the call, where Step 3 takes over this same stream.
      if (!joinedRef.current) {
        const stream = localStreamRef.current;
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
          localStreamRef.current = null;
        }
        localMediaPromiseRef.current = null;
      }
    };
  }, [stage, previewAttempt, roomId]);

  // Pre-call check on the pre-join screen. It never gates "Join now".
  const [precallServers, setPrecallServers] = useState(null);
  const [precallMedia, setPrecallMedia] = useState(null);
  const precallSummaryRef = useRef(null);
  const precallRoomJoinedRef = useRef(false);
  const sendPrecheck = useCallback(() => {
    if (!precallRoomJoinedRef.current || !precallSummaryRef.current || !socket.connected) return;
    directGate.send("direct-precall-check", { roomId, checks: { ...precallSummaryRef.current, ...gateInfoRef.current } }, { ttlMs: SHORT_SIGNAL_TTL_MS });
    precallSummaryRef.current = null;
  }, [roomId, directGate]);
  const keepPrecheck = useCallback(
    (checks) => {
      precallSummaryRef.current = checks;
      sendPrecheck();
    },
    [sendPrecheck],
  );
  const precallRelay = usePrecallCheck({
    enabled: PRECALL_CHECK_ENABLED,
    iceServers: precallServers,
    media: precallMedia,
    inApp: inAppBrowser.isInApp,
    onComplete: keepPrecheck,
  });

  // ── Step 2b: pre-join network check ────────────────────────────────────────
  // Independent of the media preview above and of Step 3's own ICE-config
  // fetch (which only runs after joining) — this is purely informational,
  // never gates "Join now". Reuses the public /ice-servers endpoint that's
  // fetched for real once the call actually starts.
  useEffect(() => {
    if (stage !== "prejoin") return;
    let cancelled = false;
    setNetworkCheck({ status: "checking", msg: "" });
    const startedAt = Date.now();
    api
      .get(`/api/direct-video-room/${roomId}/ice-servers`, { timeout: 6000 })
      .then((res) => {
        if (cancelled) return;
        const latencyMs = Date.now() - startedAt;
        setPrecallServers(res.data?.iceServers || []);
        const noTurn = res.data?.warning === "no_turn";
        setNetworkCheck({
          status: noTurn ? "warning" : "ok",
          msg: noTurn
            ? `Reachable (~${latencyMs}ms), but relay servers are unavailable — calls on strict networks may struggle to connect.`
            : `Reachable (~${latencyMs}ms).`,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setNetworkCheck({
          status: "error",
          msg: "Could not reach the call server to check your connection. You can still try to join.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [stage, roomId]);

  const startCallTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setDuration((d) => d + 1);
    }, 1000);
  }, []);

  const stopCallTimer = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const stopStatsCollection = useCallback(() => {
    clearInterval(statsTimerRef.current);
    statsTimerRef.current = null;
    lastStatsSampleRef.current = null;
  }, []);

  // Media-stall watchdog, run from the same 5s tick as the existing quality
  // stats (reuses the one getStats() call — no separate polling loop). A pc
  // can report connectionState "connected" while inbound video has silently
  // stopped flowing (the production incident this fixes showed exactly
  // that: ICE "connected," zero inboundVideo bytes for 20+ seconds). Two
  // consecutive zero-growth samples (~10s) — or, for a pc that never
  // reaches "connected"/"completed" at all, MEDIA_STALL_NEVER_CONNECTED_MS
  // since it was built — triggers a full requestPcRebuild rather than just
  // an ICE restart, since by this point the existing ICE-restart machinery
  // has already had its own chance to run and the connection is still not
  // producing media.
  //
  // Safeguards:
  // - Audio bytes growing at all means the connection is genuinely alive
  //   (even if video is stalled for some other reason) — never rebuild.
  // - The remote video track reporting `muted` (best-effort proxy for "the
  //   peer turned their camera off," since this codebase has no dedicated
  //   camera-state signaling event — see toggleCam/camOnRef, which only
  //   ever sets `track.enabled` locally) skips the video check for that
  //   tick, on top of the audio check already covering the common case
  //   (the peer's mic keeps working even with their camera off).
  // - Only one side acts first: the initiator triggers after 2 consecutive
  //   stalled samples; the guest waits one more tick (3 consecutive, ~15s)
  //   so the initiator's own rebuild — and the fresh offer it sends — has
  //   time to arrive and resolve things first, without both sides
  //   rebuilding (and re-fingerprinting) at the same moment.
  // - MEDIA_STALL_COOLDOWN_MS after any watchdog-triggered rebuild, the
  //   watchdog goes quiet — a freshly rebuilt pc needs real time to
  //   reconnect and start flowing media again.
  const evaluateMediaStallWatchdog = useCallback(
    (pc, statsReport) => {
      // A held call (signaling gone, media flowing) must not be rebuilt.
      if (heldCallTimerRef.current) return;
      if (Date.now() < mediaStallCooldownUntilRef.current) return;

      const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : 0;
      let videoBytesReceived = null;
      let videoFramesDecoded = null;
      let audioBytesReceived = null;
      for (const report of statsReport.values()) {
        if (report.type !== "inbound-rtp" || report.isRemote) continue;
        if (report.kind === "video" || report.mediaType === "video") {
          videoBytesReceived = typeof report.bytesReceived === "number" ? report.bytesReceived : null;
          videoFramesDecoded = typeof report.framesDecoded === "number" ? report.framesDecoded : null;
        } else if (report.kind === "audio" || report.mediaType === "audio") {
          audioBytesReceived = typeof report.bytesReceived === "number" ? report.bytesReceived : null;
        }
      }

      const prev = mediaStallSampleRef.current;
      mediaStallSampleRef.current = { videoBytesReceived, videoFramesDecoded, audioBytesReceived };
      if (!prev) return; // first sample — nothing to diff against yet

      // Missing data on either side of the comparison is inconclusive, not a
      // stall — a stat field the browser doesn't populate (or a report that
      // briefly didn't come back) must never by itself trigger a rebuild.
      const grew = (now, before) =>
        typeof now !== "number" || typeof before !== "number" || now > before;

      const audioGrew = grew(audioBytesReceived, prev.audioBytesReceived);
      if (audioGrew) {
        mediaStallConsecutiveCountRef.current = 0;
        clearWaitingForOldPeer();
        return;
      }

      const remoteVideoTrack = remoteStreamRef.current?.getVideoTracks?.()[0];
      const remoteCameraLooksOff = remoteVideoTrack?.muted === true;

      const videoGrew =
        grew(videoBytesReceived, prev.videoBytesReceived) ||
        grew(videoFramesDecoded, prev.videoFramesDecoded);

      const neverConnected =
        (pc.connectionState === "new" || pc.connectionState === "connecting") &&
        pcAgeMs > MEDIA_STALL_NEVER_CONNECTED_MS;
      const connectedButSilent = pc.connectionState === "connected" && !videoGrew && !remoteCameraLooksOff;

      const role = isInitiatorRef.current ? "initiator" : "guest";
      if (!neverConnected && !connectedButSilent) {
        mediaStallConsecutiveCountRef.current = 0;
        if (videoGrew) clearWaitingForOldPeer();
        return;
      }

      mediaStallConsecutiveCountRef.current += 1;
      const requiredSamples = isInitiatorRef.current ? 2 : 3;
      retryDebugLog(role, roomId, "mediaStallWatchdog:sample", {
        neverConnected,
        connectedButSilent,
        remoteCameraLooksOff,
        connectionState: pc.connectionState,
        pcAgeMs,
        consecutiveCount: mediaStallConsecutiveCountRef.current,
        requiredSamples,
      });
      if (mediaStallConsecutiveCountRef.current < requiredSamples) return;

      mediaStallConsecutiveCountRef.current = 0;
      mediaStallCooldownUntilRef.current = Date.now() + MEDIA_STALL_COOLDOWN_MS;
      retryDebugLog(role, roomId, "mediaStallWatchdog:TRIGGERING_rebuild", {
        reason: neverConnected ? "never_connected" : "connected_no_inbound_media",
      });
      void requestPcRebuildRef.current(neverConnected ? "media_never_connected" : "media_stall", {});
    },
    [roomId, clearWaitingForOldPeer],
  );

  const startStatsCollection = useCallback(
    (pc) => {
      stopStatsCollection();
      statsTimerRef.current = setInterval(async () => {
        if (!pc || pc.signalingState === "closed") {
          stopStatsCollection();
          return;
        }
        try {
          const stats = await pc.getStats();
          const diagnostics = { rtt: null, packetsReceived: 0, packetsLost: 0 };
          let jitterSum = 0;
          let jitterStreams = 0;
          for (const report of stats.values()) {
            if (report.type === "candidate-pair" && report.state === "succeeded") {
              if (typeof report.currentRoundTripTime === "number") {
                diagnostics.rtt = Math.round(report.currentRoundTripTime * 1000);
              }
            } else if (report.type === "inbound-rtp" && !report.isRemote) {
              // Sum across the audio + video inbound streams.
              if (typeof report.packetsReceived === "number") {
                diagnostics.packetsReceived += report.packetsReceived;
              }
              if (typeof report.packetsLost === "number") {
                diagnostics.packetsLost += report.packetsLost;
              }
              if (typeof report.jitter === "number") {
                jitterSum += report.jitter;
                jitterStreams += 1;
              }
            }
          }
          const quality = deriveConnectionQuality(diagnostics, lastStatsSampleRef.current);
          lastStatsSampleRef.current = {
            packetsReceived: diagnostics.packetsReceived,
            packetsLost: diagnostics.packetsLost,
          };
          lastRttRef.current = diagnostics.rtt;
          lastJitterRef.current = jitterStreams > 0 ? Math.round((jitterSum / jitterStreams) * 1000) : null;
          lastQualityRef.current = quality;
          const { sample: routeSample } = buildCallStatsSample(stats, null, Date.now());
          lastRouteRef.current = {
            iceType: routeSample.iceType,
            relayProtocol: routeSample.relayProtocol,
            turnHost: routeSample.turnHost,
          };
          evaluateMediaStallWatchdog(pc, stats);
        } catch (err) {
          console.warn("[direct-video-call] getStats failed:", err.message);
        }
      }, CONNECTION_STATS_INTERVAL_MS);
    },
    [stopStatsCollection, evaluateMediaStallWatchdog],
  );

  // Technical-only telemetry — never audio/video, never an audio/mic level.
  // Always on while in a call (no button, no participant-facing notice):
  // every ~5s by default, faster (~1.5s) while an admin has the report page
  // open (told via direct-monitoring-active, tracked in beingMonitoredRef —
  // a ref only, deliberately never rendered, so nothing shows the
  // participant a "being watched" signal). Reuses the last RTT/jitter/
  // quality already computed by the stats poll above rather than a second
  // concurrent getStats() call.
  useEffect(() => {
    if (stage !== "call") return undefined;
    directCallStatsTimerRef.current = setInterval(() => {
      if (!socket.connected) return;
      const intervalMs = beingMonitoredRef.current
        ? DIRECT_CALL_STATS_WATCHED_INTERVAL_MS
        : DIRECT_CALL_STATS_DEFAULT_INTERVAL_MS;
      const now = Date.now();
      if (now - lastStatsEmitAtRef.current < intervalMs) return;
      lastStatsEmitAtRef.current = now;
      const sample = lastStatsSampleRef.current;
      socket.emit("direct-call-stats", {
        roomId,
        ...lastRouteRef.current,
        micOn: micOnRef.current,
        camOn: camOnRef.current,
        connectionState: pcRef.current?.connectionState || "unknown",
        rtt: lastRttRef.current,
        jitter: lastJitterRef.current,
        quality: lastQualityRef.current,
        packetLoss: sample && sample.packetsReceived + sample.packetsLost > 0
          ? sample.packetsLost / (sample.packetsReceived + sample.packetsLost)
          : null,
      });
    }, DIRECT_CALL_STATS_WATCHED_INTERVAL_MS);
    return () => {
      clearInterval(directCallStatsTimerRef.current);
      directCallStatsTimerRef.current = null;
    };
  }, [roomId, stage]);

  // ── Assign local/remote streams to whichever <video> is in the main vs.
  // pip slot right now — kept as a single source of truth so swapping the
  // view just re-points srcObject instead of moving DOM nodes around. ──────
  // PLAYBACK_FIX: only the newest call sets the button; the last blocked state sent.
  const playbackSeqRef = useRef(0);
  const playbackReportedRef = useRef(false);
  const playAssignedVideos = useCallback(async (trigger = "auto") => {
    if (PLAYBACK_FIX_ENABLED) {
      const seq = ++playbackSeqRef.current;
      const main = mainVideoRef.current;
      const pip = pipVideoRef.current;
      const audio = remoteAudioRef.current;
      const swapped = isSwappedRef.current;
      // All three play() calls start here, before any await, so a tap counts for each.
      const results = await playAll({ main, pip, audio });
      if (!mountedRef.current) return;
      const remoteVideoEl = swapped ? pip : main;
      const remoteVideo = swapped ? results.pip : results.main;
      const blocked = playbackBlockedFrom({
        remoteHasMedia: Boolean(remoteStreamRef.current?.getTracks().length),
        remoteVideo,
        remoteVideoHasSource: Boolean(remoteVideoEl?.srcObject),
        remoteAudio: results.audio,
      });
      const latest = seq === playbackSeqRef.current;
      if (latest) setPlaybackBlocked(blocked);
      const tapped = trigger === "tap" || trigger === "screen_tap";
      if (tapped || (latest && blocked !== playbackReportedRef.current)) {
        if (latest) playbackReportedRef.current = blocked;
        const send = () => {
          directGate.send(
            "direct-playback",
            {
              roomId,
              ...playbackReport({
                trigger,
                remoteVideo,
                remoteAudio: results.audio,
                frames: presentedFrames(remoteVideoEl),
              }),
            },
            { many: true },
          );
        };
        // After a tap, wait a moment so the frame count shows whether the picture started.
        if (tapped) setTimeout(send, 2000);
        else send();
      }
      return;
    }
    const mainOk = await playVideoElement(mainVideoRef.current);
    const pipOk = await playVideoElement(pipVideoRef.current);
    // Remote audio always plays through the dedicated (never-unmounted)
    // <audio> sink — its playback state is the one that matters for the
    // "tap to resume" prompt, since a blocked autoplay is almost always the
    // audio, not the muted video.
    const remoteAudioOk = await playVideoElement(remoteAudioRef.current);
    const remoteVideoEl = isSwappedRef.current ? pipVideoRef.current : mainVideoRef.current;
    const remoteVideoOk = remoteVideoEl === pipVideoRef.current ? pipOk : mainOk;
    const remoteHasMedia = Boolean(remoteStreamRef.current?.getTracks().length);
    setPlaybackBlocked(
      remoteHasMedia &&
        (!remoteAudioOk ||
          (Boolean(remoteVideoEl?.srcObject) && !remoteVideoOk)),
    );
  }, [roomId, directGate]);

  // PLAYBACK_FIX: while playback is blocked, any tap on the page resumes it too, so a
  // patient who does not see the small button is not left on a black screen.
  useEffect(() => {
    if (!PLAYBACK_FIX_ENABLED || !playbackBlocked) return undefined;
    let lastTapAt = 0;
    const onTap = (event) => {
      // The button runs its own resume.
      if (event.target?.closest?.(".hc-vc__playback-unblock")) return;
      // One finger tap fires touchend and then click: resume once.
      const now = Date.now();
      if (now - lastTapAt < 800) return;
      lastTapAt = now;
      void playAssignedVideos("screen_tap");
    };
    document.addEventListener("click", onTap, true);
    document.addEventListener("touchend", onTap, true);
    return () => {
      document.removeEventListener("click", onTap, true);
      document.removeEventListener("touchend", onTap, true);
    };
  }, [playbackBlocked, playAssignedVideos]);

  const assignStreams = useCallback(
    (swapped) => {
      if (mainVideoRef.current) {
        mainVideoRef.current.srcObject = swapped
          ? localStreamRef.current
          : remoteStreamRef.current;
      }
      if (pipVideoRef.current) {
        pipVideoRef.current.srcObject = swapped
          ? remoteStreamRef.current
          : localStreamRef.current;
      }
      // Remote audio sink is independent of which <video> slot the remote
      // stream occupies, so a swap / minimise never drops the other party's
      // voice.
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current;
      }
      void playAssignedVideos();
    },
    [playAssignedVideos],
  );

  const setMainVideoRef = useCallback((node) => {
    mainVideoRef.current = node;
    // Enforce muting imperatively as well as via the JSX `muted` prop — React
    // applies `muted` as a property post-mount, and the belt-and-braces set
    // here closes any window where a freshly-attached node could play the
    // local stream's audio. Remote audio plays only through remoteAudioRef.
    if (node) node.muted = true;
    mainVideoOrientationCleanupRef.current?.();
    mainVideoOrientationCleanupRef.current = node
      ? watchVideoOrientation(node, setIsMainVideoPortrait)
      : null;
  }, []);

  const setPipVideoRef = useCallback((node) => {
    pipVideoRef.current = node;
    if (node) node.muted = true;
    pipVideoOrientationCleanupRef.current?.();
    pipVideoOrientationCleanupRef.current = node
      ? watchVideoOrientation(node, setIsPipVideoPortrait)
      : null;
  }, []);

  // The pip <video> unmounts while self-view is minimized, so restoring it
  // needs its srcObject re-assigned — the node is brand new.
  useEffect(() => {
    if (isSelfViewMinimized) return;
    const frameId = requestAnimationFrame(() => {
      assignStreams(isSwappedRef.current);
    });
    return () => cancelAnimationFrame(frameId);
  }, [isSelfViewMinimized, assignStreams]);

  // ── "You are muted" reminder (2.2) ──────────────────────────────────────
  // Purely local: never sends anything to the server or the peer.
  //
  // Spike result: reading levels directly off the real mic track while
  // muted is NOT reliable — per the MediaStreamTrack spec, a disabled
  // (track.enabled = false) track feeds SILENCE into any Web Audio graph
  // it's connected to, regardless of how many nodes/streams tap it. That's
  // exactly how this app implements mute (toggleMic sets track.enabled),
  // so an analyser on the real track would always read ~0 while muted —
  // useless for exactly the case this feature needs to detect. Fix: clone
  // the audio track once (MediaStreamTrack.clone() creates an independent
  // track sharing the same underlying source) and force the CLONE's own
  // `enabled` to always stay true. The clone keeps carrying real mic audio
  // no matter what the real (sent) track's enabled state is toggled to.
  const mutedReminderMeterRef = useRef(null); // { meter, meterTrack } | null
  const mutedReminderRafRef = useRef(null);
  // "Credit" toward the sustain requirement, in ms — accumulates while
  // loud, decays (slowly) while quiet. Deliberately NOT a strict "every
  // single frame must clear the threshold" timer: real speech (confirmed
  // empirically against Chromium's fake test audio device too) has brief
  // natural dips frame-to-frame even while genuinely sustained, and a
  // strict version made the reminder practically unreachable.
  const mutedReminderCreditMsRef = useRef(0);
  const mutedReminderLastTickAtRef = useRef(0);
  const mutedReminderLastShownAtRef = useRef(0);
  const [showMutedToast, setShowMutedToast] = useState(false);

  const stopMutedReminderMeter = useCallback(() => {
    if (mutedReminderRafRef.current) cancelAnimationFrame(mutedReminderRafRef.current);
    mutedReminderRafRef.current = null;
    const current = mutedReminderMeterRef.current;
    if (current) {
      current.meter.stop();
      current.meterTrack.stop();
    }
    mutedReminderMeterRef.current = null;
    mutedReminderCreditMsRef.current = 0;
    mutedReminderLastTickAtRef.current = 0;
  }, []);

  // Called whenever a fresh local audio track is attached (initial join,
  // and a later media Retry) — the clone must be re-made from whichever
  // track is actually live now.
  const setupMutedReminderMeter = useCallback(
    (stream) => {
      stopMutedReminderMeter();
      const audioTrack = stream?.getAudioTracks?.()[0];
      if (!audioTrack) return;
      let meterTrack;
      try {
        meterTrack = audioTrack.clone();
      } catch {
        return; // Best-effort feature — never let a clone failure affect the call.
      }
      meterTrack.enabled = true;
      const meter = createMicLevelMeter(new MediaStream([meterTrack]));
      if (!meter) {
        meterTrack.stop();
        return;
      }
      mutedReminderMeterRef.current = { meter, meterTrack };

      const tick = () => {
        if (!mountedRef.current) return;
        const now = Date.now();
        const dt = mutedReminderLastTickAtRef.current ? now - mutedReminderLastTickAtRef.current : 16;
        mutedReminderLastTickAtRef.current = now;
        const level = meter.getLevel();

        if (!micOnRef.current) {
          if (level > MUTED_REMINDER_LEVEL_THRESHOLD) {
            mutedReminderCreditMsRef.current = Math.min(
              MUTED_REMINDER_SUSTAIN_MS,
              mutedReminderCreditMsRef.current + dt,
            );
          } else {
            // Decays slower than it accumulates — a brief quiet gap between
            // syllables shouldn't wipe out several seconds of otherwise
            // sustained talking.
            mutedReminderCreditMsRef.current = Math.max(0, mutedReminderCreditMsRef.current - dt * 0.2);
          }
          if (
            mutedReminderCreditMsRef.current >= MUTED_REMINDER_SUSTAIN_MS &&
            now - mutedReminderLastShownAtRef.current >= MUTED_REMINDER_COOLDOWN_MS
          ) {
            mutedReminderLastShownAtRef.current = now;
            mutedReminderCreditMsRef.current = 0;
            setShowMutedToast(true);
            window.setTimeout(() => {
              if (mountedRef.current) setShowMutedToast(false);
            }, MUTED_REMINDER_TOAST_MS);
          }
        } else {
          mutedReminderCreditMsRef.current = 0;
        }
        mutedReminderRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [stopMutedReminderMeter],
  );

  const cleanupCall = useCallback(() => {
    stopMutedReminderMeter();
    beingMonitoredRef.current = false;
    clearInterval(directCallStatsTimerRef.current);
    directCallStatsTimerRef.current = null;
    if (cleanupDoneRef.current) return;
    cleanupDoneRef.current = true;
    // Nothing queued may go out after the call is over.
    directGate.reset();
    socket.emit("leave-direct-room", { roomId });
    clearTimeout(iceRestartTimerRef.current);
    iceRestartTimerRef.current = null;
    clearTimeout(reconnectStallTimerRef.current);
    reconnectStallTimerRef.current = null;
    clearTimeout(connectionFailTimerRef.current);
    connectionFailTimerRef.current = null;
    clearTimeout(offerAnswerTimeoutRef.current);
    offerAnswerTimeoutRef.current = null;
    clearTimeout(orphanedAnswerCheckTimerRef.current);
    orphanedAnswerCheckTimerRef.current = null;
    clearTimeout(manualReconnectCooldownTimerRef.current);
    manualReconnectCooldownTimerRef.current = null;
    clearTimeout(ignoreOfferResetTimerRef.current);
    ignoreOfferResetTimerRef.current = null;
    ignoreOfferRef.current = false;
    pendingOfferIdRef.current = null;
    pendingRemoteOfferRef.current = null;
    pendingCandidatesRef.current = [];
    peerPresentRef.current = false;
    setPeerPresent(false);
    // Invalidate any in-flight setupPeerConnection run.
    pcSetupGenerationRef.current += 1;
    localMediaPromiseRef.current = null;
    setReconnectStalled(false);
    const pc = pcRef.current;
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onnegotiationneeded = null;
      pc.onconnectionstatechange = null;
      pc.oniceconnectionstatechange = null;
      pc.close();
      pcRef.current = null;
    }
    const stream = localStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    stopCallTimer();
    stopStatsCollection();
  }, [roomId, directGate, stopCallTimer, stopStatsCollection, stopMutedReminderMeter]);

  // Connected, the other camera on, but no new picture: utils/remoteVideoWatch.js.
  useEffect(() => {
    peerCamOffRef.current = peerCamOff;
  }, [peerCamOff]);
  useEffect(() => {
    if (stage !== "call" || !KEEP_LIVE_CALL_ENABLED) return undefined;
    const monitor = startRemoteVideoMonitor({
      getPc: () => pcRef.current,
      getStream: () => remoteStreamRef.current,
      isCamHidden: () => peerCamOffRef.current,
      onState: setRemoteVideoState,
      onReattach: () => {
        remoteStreamRef.current = new MediaStream(remoteStreamRef.current.getTracks());
        assignStreams(isSwappedRef.current);
      },
      onRestart: () => remoteVideoRestartRef.current(),
    });
    remoteVideoMonitorRef.current = monitor;
    return () => {
      monitor.stop();
      remoteVideoMonitorRef.current = null;
      setRemoteVideoState(null);
    };
  }, [stage, assignStreams]);

  // ── Step 3: media + peer connection + signaling, once the guest joins ────
  useEffect(() => {
    if (stage !== "call") return;
    if (startedRef.current) return;

    // Capability check: everything below assumes RTCPeerConnection and
    // getUserMedia exist. Fail into the same "error" stage already used
    // for invalid/expired/full rooms, instead of letting `new
    // RTCPeerConnection` throw uncaught further down.
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
      setStage("error");
      setErrorInfo({
        code: "unsupported_browser",
        msg: "Your browser doesn't support video calls. Please use a recent version of Chrome, Edge, Firefox, or Safari.",
      });
      return;
    }

    startedRef.current = true;
    iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);

    // Join / refusal / rejoin state for the signaling gate (see directGateRef).
    // `signalingStopped`: a refusal (superseded, duplicate tab, seat taken over,
    // room closed or refused) ended this attempt - nothing is sent or rejoined.
    let signalingStopped = false;
    let joinConfirmTimer = null;
    let rejoinTimer = null;
    let lastJoin = null;
    let freshSocketTried = false;
    const rejoinBudget = createRejoinBudget();
    const clearJoinTimers = () => {
      window.clearTimeout(joinConfirmTimer);
      joinConfirmTimer = null;
    };
    const stopSignaling = () => {
      signalingStopped = true;
      clearJoinTimers();
      window.clearTimeout(rejoinTimer);
      rejoinTimer = null;
      directGate.reset();
    };

    // An offer (or restart offer) goes out only while it is still the pending
    // one on its own connection; a resend after a refusal is dropped otherwise.
    const sendOfferThroughGate = (pc, offerId) => {
      directGate.send(
        "direct-video-offer",
        { roomId, offer: pc.localDescription, offerId },
        {
          id: offerId,
          ttlMs: SHORT_SIGNAL_TTL_MS,
          isCurrent: () =>
            pcRef.current === pc &&
            pc.signalingState === "have-local-offer" &&
            pendingOfferIdRef.current === offerId,
        },
      );
    };
    const isStillUnhealthy = (pc) =>
      Boolean(pc) &&
      pc.signalingState !== "closed" &&
      pc.connectionState !== "connected" &&
      pc.iceConnectionState !== "connected" &&
      pc.iceConnectionState !== "completed";

    const flushPendingCandidates = async () => {
      const pc = pcRef.current;
      if (!pc) return;
      const queued = pendingCandidatesRef.current;
      pendingCandidatesRef.current = [];
      for (const candidate of queued) {
        try {
          await pc.addIceCandidate(candidate);
        } catch (err) {
          console.error("[direct-video-call] queued ICE candidate failed", err);
        }
      }
    };

    const clearOfferAnswerTimeout = () => {
      clearTimeout(offerAnswerTimeoutRef.current);
      offerAnswerTimeoutRef.current = null;
    };

    // The impolite side sets ignoreOfferRef when it ignores a colliding offer.
    // onnegotiationneeded stays silent while it is set, so it must not outlive
    // the collision, or media added later (Retry) is never offered. Cleared
    // when our answer is applied (handleAnswer); the timer covers an answer
    // that never arrives. Mirrors VideoCall.jsx's markIgnoredOffer.
    const resetIgnoredOffer = () => {
      clearTimeout(ignoreOfferResetTimerRef.current);
      ignoreOfferResetTimerRef.current = null;
      ignoreOfferRef.current = false;
    };

    const markIgnoredOffer = () => {
      resetIgnoredOffer();
      ignoreOfferRef.current = true;
      ignoreOfferResetTimerRef.current = window.setTimeout(
        resetIgnoredOffer,
        ICE_RESTART_DELAY_MS * 2,
      );
    };

    // Explicit SDP rollback, feature-detected. Older Safari / in-app WebViews
    // don't implement rollback and throw here; the callers treat a false
    // return as "couldn't roll back — let the watchdog / peer retry recover"
    // rather than pushing an InvalidStateError further down.
    const safeRollback = async (pc) => {
      try {
        await pc.setLocalDescription({ type: "rollback" });
        return true;
      } catch (err) {
        console.warn(
          "[direct-video-call] SDP rollback unsupported or failed:",
          err?.message || err,
        );
        return false;
      }
    };

    // Self-heals if a specific offer never gets answered (dropped signaling
    // message, peer mid-reconnect, replayed/rejected stale answer, etc.) —
    // otherwise the RTCPeerConnection stays wedged in "have-local-offer"
    // forever, since nothing else ever rolls back our own offer. Mirrors
    // VideoCall.jsx's offerAnswerTimeoutRef watchdog.
    const armOfferAnswerTimeout = (offerId) => {
      clearOfferAnswerTimeout();
      offerAnswerTimeoutRef.current = window.setTimeout(async () => {
        offerAnswerTimeoutRef.current = null;
        const pc = pcRef.current;
        if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
        if (pendingOfferIdRef.current !== offerId) return; // already resolved or superseded
        if (pc.signalingState !== "have-local-offer") {
          pendingOfferIdRef.current = null;
          return;
        }
        console.warn(
          `[direct-video-call] no answer received for offer ${offerId} within ${OFFER_ANSWER_TIMEOUT_MS}ms — rolling back to retry.`,
        );
        try {
          const rolledBack = await safeRollback(pc);
          pendingOfferIdRef.current = null;
          if (!rolledBack) {
            // Can't roll our own offer back on this browser — hand off to the
            // ICE-restart machinery, which rebuilds negotiation from a fresh
            // offer rather than depending on rollback.
            void createAndSendIceRestartOffer();
            return;
          }
          // A colliding remote offer we stashed rather than dropped (see
          // handleOffer) can now be answered from a clean "stable" state —
          // prefer that over kicking a fresh ICE-restart offer, so glare
          // recovery completes in one step instead of another full cycle.
          const stashedOffer = takeStashedOffer();
          if (stashedOffer) {
            void handleOffer(stashedOffer);
          } else {
            void createAndSendIceRestartOffer();
          }
        } catch (err) {
          pendingOfferIdRef.current = null;
          console.error("[direct-video-call] rollback after offer-answer timeout failed", err);
        }
      }, OFFER_ANSWER_TIMEOUT_MS);
    };

    // Shared by the peer-requested restart handler and scheduleIceRestart's
    // own self-heal path — both just need "create an iceRestart offer, tag
    // it, send it, and arm the answer watchdog."
    // Only the patient's side (not the initiator) gives way - utils/offerGlare.js.
    const makeOfferUnlessYielding = (pc, options) =>
      makeLocalOffer({
        pc,
        options,
        takeStash: () => (GLARE_FIX_ENABLED && !isInitiatorRef.current ? takeStashedOffer() : null),
        rollback: safeRollback,
        restash: (offer) => {
          pendingRemoteOfferRef.current = offer;
        },
      });

    const createAndSendIceRestartOffer = async () => {
      const pc = pcRef.current;
      if (!pc || makingOfferRef.current) return;
      // setLocalDescription(offer) is only valid from "stable" — calling it
      // from e.g. "have-remote-offer" (mid-flight processing an incoming
      // offer) would throw and just waste this recovery attempt. Mirrors
      // VideoCall.jsx's createAndSendOffer guard; the next scheduleIceRestart
      // cycle (or the peer's own retry) picks this back up once stable.
      if (pc.signalingState !== "stable") return;
      let yieldedTo = null;
      try {
        makingOfferRef.current = true;
        const made = await makeOfferUnlessYielding(pc, { iceRestart: true });
        yieldedTo = made.stashed || null;
        if (!mountedRef.current || made.outcome !== "send") return;
        const offerId = makeOfferId();
        pendingOfferIdRef.current = offerId;
        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(
          isInitiatorRef.current ? "initiator" : "guest",
          roomId,
          "createAndSendIceRestartOffer:offer_sent",
          {
            offerId,
            reconnectInProgress: reconnectInProgressRef.current,
            dtlsFingerprint: extractDtlsFingerprint(pc.localDescription?.sdp),
          },
        );
        sendOfferThroughGate(pc, offerId);
        armOfferAnswerTimeout(offerId);
      } catch (err) {
        console.error("[direct-video-call] ICE restart offer failed", err);
      } finally {
        makingOfferRef.current = false;
        if (yieldedTo) void handleOffer(yieldedTo);
      }
    };

    // Cancels any pending scheduleOrphanedAnswerRecheck timer — the pc it
    // was watching is either about to be replaced (requestPcRebuild) or has
    // become healthy (handleConnectedState), either of which makes the
    // scheduled check moot.
    const cancelOrphanedAnswerRecheck = () => {
      clearTimeout(orphanedAnswerCheckTimerRef.current);
      orphanedAnswerCheckTimerRef.current = null;
    };

    // Single, serialized entry point for every "tear down and rebuild the
    // pc from scratch" trigger in this file: the fingerprint/InvalidAccess
    // detection below, handlePeerJoined's health-gated rebuild, the
    // orphaned-answer recheck, the media-stall watchdog, and manual Retry
    // (forceReconnect) all funnel through here instead of each duplicating
    // their own teardown — see the module-level root-cause comment on the
    // "blank video after Retry" bug this file was originally patched for;
    // every trigger below is a different way of detecting the same
    // underlying problem (this side's pc no longer matches what the peer
    // actually has).
    //
    // options.manual (forceReconnect only): bypasses the automatic-rebuild
    // rate limit, and — if another rebuild is already in flight — preempts
    // it (tears down whatever pc currently exists, including one the other
    // rebuild is still building) rather than coalescing, since a person
    // tapping Retry is explicit intent that should always take effect.
    // Automatic triggers instead coalesce: if a rebuild is already running,
    // they don't start a second one (a second rebuild would just mint yet
    // another DTLS fingerprint and make the peer rebuild AGAIN) — they only
    // update pendingRemoteOfferRef so the offer that triggered them is still
    // applied once the in-flight rebuild finishes, per its own
    // "bufferedOffer" replay.
    const requestPcRebuild = async (reason, options = {}) => {
      const { offerToReplay, manual = false } = options;
      const role = isInitiatorRef.current ? "initiator" : "guest";

      const peerDriven = isPeerDrivenRebuild(reason);
      const history = peerDriven ? peerRebuildTimestampsRef : autoRebuildTimestampsRef;
      if (!manual) {
        const now = Date.now();
        history.current = history.current.filter((t) => now - t < AUTO_REBUILD_WINDOW_MS);
        if (history.current.length >= (peerDriven ? PEER_REBUILD_MAX_COUNT : AUTO_REBUILD_MAX_COUNT)) {
          retryDebugLog(role, roomId, "requestPcRebuild:BLOCKED_rate_limit", {
            reason,
            recentCount: history.current.length,
            windowMs: AUTO_REBUILD_WINDOW_MS,
          });
          // Stop auto-rebuilding and fall back to the existing manual-Retry
          // UI rather than looping forever — mirrors the existing stall
          // banner used elsewhere for "automatic recovery isn't working."
          if (offerToReplay && peerPresentRef.current) pendingRemoteOfferRef.current = offerToReplay;
          setReconnectStalled(true);
          return;
        }
      }

      if (peerRebuildInProgressRef.current) {
        if (!manual) {
          retryDebugLog(role, roomId, "requestPcRebuild:COALESCED", { reason });
          if (offerToReplay && peerPresentRef.current) pendingRemoteOfferRef.current = offerToReplay;
          return;
        }
        retryDebugLog(role, roomId, "requestPcRebuild:manual_preempting_in_progress_rebuild", {
          reason,
        });
      }

      peerRebuildInProgressRef.current = true;
      if (!manual) history.current.push(Date.now());
      retryDebugLog(role, roomId, "requestPcRebuild:START", { reason, manual });
      try {
        cancelOrphanedAnswerRecheck();
        // Must survive the rebuild — setupPeerConnection replays whatever is
        // stashed here once the fresh pc and its local tracks are ready (see
        // its own "bufferedOffer" replay at the end of that function). Left
        // untouched (not nulled) when there's nothing new to replay, so a
        // manual Retry preempting an in-flight automatic rebuild doesn't
        // discard whatever that rebuild had already stashed.
        if (offerToReplay) pendingRemoteOfferRef.current = offerToReplay;

        const stalePc = pcRef.current;
        if (stalePc) {
          retryDebugLog(role, roomId, "requestPcRebuild:closing_stale_pc", {
            connectionState: stalePc.connectionState,
            iceConnectionState: stalePc.iceConnectionState,
            signalingState: stalePc.signalingState,
            pcAgeMs: pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : null,
          });
          stalePc.onicecandidate = null;
          stalePc.ontrack = null;
          stalePc.onnegotiationneeded = null;
          stalePc.onconnectionstatechange = null;
          stalePc.oniceconnectionstatechange = null;
          stalePc.close();
        }
        pcRef.current = null;
        pendingCandidatesRef.current = [];
        pendingOfferIdRef.current = null;
        makingOfferRef.current = false;
        resetIgnoredOffer();
        clearOfferAnswerTimeout();
        clearTimeout(iceRestartTimerRef.current);
        iceRestartTimerRef.current = null;
        clearTimeout(connectionFailTimerRef.current);
        connectionFailTimerRef.current = null;
        iceRecoveryAttemptsRef.current = 0;
        restartBackoffRef.current.reset();
        // The pc we're about to build has no prior negotiation — nothing
        // meaningful to compare a future offer's fingerprint against.
        // Clearing this (rather than leaving the old peer's fingerprint in
        // place) stops the replayed offer below from re-triggering this same
        // proactive check and looping.
        lastRemoteFingerprintRef.current = null;
        // Reset the media-stall watchdog's own sample/counter — comparing
        // the fresh pc's first stats sample against a stale one from the pc
        // that just got closed would read as a huge, meaningless delta (or
        // a false "zero growth" if it happens to land before the new pc has
        // any stats yet).
        mediaStallSampleRef.current = null;
        mediaStallConsecutiveCountRef.current = 0;
        // Invalidates any other stale in-flight setupPeerConnection() run so
        // it discards its pc instead of racing this one — mirrors
        // forceReconnect/handlePeerJoined's identical use of this token.
        // (setupPeerConnection also bumps this itself on entry; bumping here
        // too additionally invalidates anything already in flight before we
        // even start ours.)
        pcSetupGenerationRef.current += 1;

        await setupPeerConnectionRef.current();
        retryDebugLog(role, roomId, "requestPcRebuild:DONE", { reason, manual });
      } finally {
        peerRebuildInProgressRef.current = false;
      }
    };

    // Schedules a one-off recheck ~ORPHANED_ANSWER_RECHECK_MS after an
    // orphaned answer (handleAnswer's offerId-mismatch / wrong-signalingState
    // branches) — most orphaned answers are normal perfect-negotiation glare
    // fallout that resolves itself, so this deliberately does NOT rebuild
    // immediately. Only if the pc is *still* unhealthy this long after does
    // it call requestPcRebuild. Debounced to a single pending timer; the
    // check is automatically moot (and skips itself) if the pc has since
    // been replaced by any other rebuild path, or reconnected on its own —
    // see handleConnectedState's own cancelOrphanedAnswerRecheck() call.
    const scheduleOrphanedAnswerRecheck = (reason) => {
      const role = isInitiatorRef.current ? "initiator" : "guest";
      const checkPc = pcRef.current;
      const checkGeneration = pcSetupGenerationRef.current;
      cancelOrphanedAnswerRecheck();
      retryDebugLog(role, roomId, "scheduleOrphanedAnswerRecheck:armed", { reason });
      orphanedAnswerCheckTimerRef.current = window.setTimeout(() => {
        orphanedAnswerCheckTimerRef.current = null;
        if (
          !mountedRef.current ||
          pcRef.current !== checkPc ||
          pcSetupGenerationRef.current !== checkGeneration
        ) {
          retryDebugLog(role, roomId, "scheduleOrphanedAnswerRecheck:cancelled_pc_replaced", { reason });
          return;
        }
        const pc = checkPc;
        const isHealthy =
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed";
        retryDebugLog(role, roomId, "scheduleOrphanedAnswerRecheck:fired", {
          reason,
          connectionState: pc.connectionState,
          iceConnectionState: pc.iceConnectionState,
          isHealthy,
        });
        // A pc that IS healthy but silently not flowing media ("connected
        // with no inbound media") is the media-stall watchdog's own,
        // separately-cadenced concern (startStatsCollection) — not
        // re-implemented here to avoid two independent stats-based stall
        // detectors disagreeing with each other.
        if (!isHealthy) void requestPcRebuild(`orphaned_answer:${reason}`);
      }, ORPHANED_ANSWER_RECHECK_MS);
    };

    // Takes (and clears) the stashed remote offer, dropping it when stale.
    const takeStashedOffer = (maxAgeMs = PENDING_OFFER_MAX_AGE_MS) => {
      const stashed = pendingRemoteOfferRef.current;
      pendingRemoteOfferRef.current = null;
      if (!stashed) return null;
      const ageMs = Date.now() - (stashed.receivedAt || Date.now());
      if (ageMs <= maxAgeMs) return stashed;
      // TEMPORARY (RETRY_DEBUG)
      retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "stashedOffer:dropped_stale", {
        offerId: stashed.offerId || null,
        ageMs,
      });
      return null;
    };

    const handleOffer = async (incoming = {}) => {
      // Stamped once on first arrival; every stash/replay path carries it.
      const payload = incoming.receivedAt ? incoming : { ...incoming, receivedAt: Date.now() };
      const { offer, offerId: incomingOfferId } = payload;
      if (!offer) return;
      const pc = pcRef.current;
      const retryDebugRole = isInitiatorRef.current ? "initiator" : "guest";
      if (!pc) {
        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(retryDebugRole, roomId, "handleOffer:no_pc_yet_stashed", {
          offerId: incomingOfferId || null,
          peerPresent: peerPresentRef.current,
        });
        // Offer beat our RTCPeerConnection into existence (setupPeerConnection
        // is async — it awaits the ICE-server config). Stash the newest one
        // *only* while we actually expect a peer; setupPeerConnection replays
        // it the moment the PC is ready, so we don't sit through
        // OFFER_ANSWER_TIMEOUT_MS waiting for the peer to retry. A stray offer
        // arriving after the peer has left (PC already torn down) is ignored.
        if (peerPresentRef.current) pendingRemoteOfferRef.current = payload;
        return;
      }
      // Computed before the collision/ignore logic below on purpose: a
      // changed DTLS fingerprint means the peer rebuilt their
      // RTCPeerConnection (their own Retry), and treating that as an
      // ordinary glare collision would drop or stash the one offer that can
      // never be satisfied by this side's stale pc — see
      // requestPcRebuild above.
      const retryDebugPcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : null;
      const incomingFingerprint = extractDtlsFingerprint(offer?.sdp);
      const previousFingerprint = lastRemoteFingerprintRef.current;
      const peerFingerprintChanged =
        incomingFingerprint != null &&
        previousFingerprint != null &&
        incomingFingerprint !== previousFingerprint;

      const polite = !isInitiatorRef.current;
      const offerCollision = makingOfferRef.current || pc.signalingState !== "stable";
      if (!polite && offerCollision && !peerFingerprintChanged) markIgnoredOffer();
      else resetIgnoredOffer();

      // TEMPORARY (RETRY_DEBUG): snapshot everything relevant at the moment
      // this offer arrived, before any of it is mutated below.
      retryDebugLog(retryDebugRole, roomId, "handleOffer:arrived", {
        offerId: incomingOfferId || null,
        signalingState: pc.signalingState,
        connectionState: pc.connectionState,
        iceConnectionState: pc.iceConnectionState,
        pcAgeMs: retryDebugPcAgeMs,
        pcLooksFreshlyRebuilt: retryDebugPcAgeMs !== null && retryDebugPcAgeMs < 3000,
        makingOffer: makingOfferRef.current,
        offerCollision,
        isPolitePeer: polite,
        shouldIgnoreOffer: ignoreOfferRef.current,
        incomingDtlsFingerprint: incomingFingerprint,
        previousRemoteDtlsFingerprint: previousFingerprint,
        dtlsFingerprintChanged: peerFingerprintChanged,
      });

      if (peerFingerprintChanged) {
        retryDebugLog(retryDebugRole, roomId, "handleOffer:peer_rebuilt_detected_via_fingerprint", {
          offerId: incomingOfferId || null,
        });
        await requestPcRebuild("fingerprint_changed", { offerToReplay: payload });
        return;
      }

      if (ignoreOfferRef.current) {
        retryDebugLog(retryDebugRole, roomId, "handleOffer:IGNORED_collision", {
          offerId: incomingOfferId || null,
        });
        return;
      }

      try {
        if (offerCollision && pc.signalingState === "have-local-offer") {
          const rolledBack = await safeRollback(pc);
          retryDebugLog(retryDebugRole, roomId, "handleOffer:rollback_local_offer", {
            offerId: incomingOfferId || null,
            rolledBack,
          });
          // Our own outstanding offer was just discarded — any answer that
          // still shows up for it later is stale and must be rejected.
          pendingOfferIdRef.current = null;
          clearOfferAnswerTimeout();
          if (!rolledBack) {
            // Browser can't roll back; can't safely apply a remote offer over
            // our local one. Stash it (polite side) and let the peer's retry
            // drive recovery.
            if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
            return;
          }
        } else if (offerCollision) {
          // Collision, but not in a rollback-able state (e.g. our own
          // createOffer is mid-flight and hasn't reached setLocalDescription
          // yet). Dropping the offer here is what let both symmetric peers
          // sit in "have-local-offer" until the 8s offer-answer watchdog:
          // the impolite peer keeps its own (winning) offer, but the polite
          // peer stashes this one so it's answered the moment our own
          // negotiation settles (see handleAnswer / armOfferAnswerTimeout).
          retryDebugLog(retryDebugRole, roomId, "handleOffer:collision_not_rollbackable_stashed", {
            offerId: incomingOfferId || null,
            signalingState: pc.signalingState,
          });
          if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
          return;
        }

        // A rollback above — or an onnegotiationneeded that raced in during
        // one of the awaits — can leave signalingState somewhere that won't
        // accept a remote offer. Re-check before applying it; stash for a
        // retry rather than throwing an InvalidStateError into the void.
        if (pc.signalingState !== "stable" && pc.signalingState !== "have-remote-offer") {
          retryDebugLog(retryDebugRole, roomId, "handleOffer:signaling_state_unacceptable_stashed", {
            offerId: incomingOfferId || null,
            signalingState: pc.signalingState,
          });
          if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
          return;
        }

        try {
          await pc.setRemoteDescription(offer);
        } catch (err) {
          // Reactive fallback for the same "peer rebuilt their pc" case the
          // proactive fingerprint check above is meant to catch before we
          // ever get here — reached when there was no previous fingerprint
          // to compare against yet (e.g. the very first offer after a
          // rebuild on either side) so the proactive check couldn't fire.
          // This is the exact error confirmed in production: Chrome's
          // InvalidAccessError "the order of m-lines in subsequent offer
          // doesn't match order from previous offer/answer" when a fresh
          // peer's SDP is applied onto this side's still-open, previously
          // negotiated pc.
          const looksLikeStalePcRenegotiation =
            err?.name === "InvalidAccessError" || /m-line/i.test(err?.message || "");
          retryDebugLog(retryDebugRole, roomId, "handleOffer:setRemoteDescription:ERROR", {
            offerId: incomingOfferId || null,
            name: err?.name,
            message: err?.message,
            stack: err?.stack,
            looksLikeStalePcRenegotiation,
          });
          if (looksLikeStalePcRenegotiation) {
            retryDebugLog(retryDebugRole, roomId, "handleOffer:peer_rebuilt_detected_via_sdp_error", {
              offerId: incomingOfferId || null,
            });
            await requestPcRebuild("sdp_error", { offerToReplay: payload });
            return;
          }
          throw err;
        }
        // Real reconnect-logic state, not a log side-effect: this is what
        // the *next* offer's proactive fingerprint check (above) compares
        // against to detect a rebuilt peer. Updated on every
        // successfully-applied offer — including a replayed one after
        // requestPcRebuild runs — so an ordinary same-pc
        // ICE-restart offer never looks like a rebuild, and a genuine
        // rebuild's replayed offer is never mistaken for another rebuild
        // (see requestPcRebuild's own reset of this ref).
        lastRemoteFingerprintRef.current = incomingFingerprint;
        retryDebugLog(retryDebugRole, roomId, "handleOffer:setRemoteDescription:ok", {
          offerId: incomingOfferId || null,
        });
        await flushPendingCandidates();
        // Explicit createAnswer()/setLocalDescription(answer) rather than the
        // implicit no-arg form — the latter isn't implemented on older Safari
        // / in-app WebViews and throws there.
        // A collision rollback can leave the matched transceivers recvonly even
        // though we hold live local tracks — fix that before answering.
        await ensureLocalTracksSentInAnswer(pc, localStreamRef.current, (label, data) =>
          retryDebugLog(retryDebugRole, roomId, label, data),
        );
        if (!mountedRef.current || pc.signalingState === "closed") return;
        let answer;
        try {
          answer = await pc.createAnswer();
        } catch (err) {
          retryDebugLog(retryDebugRole, roomId, "handleOffer:createAnswer:ERROR", {
            offerId: incomingOfferId || null,
            name: err?.name,
            message: err?.message,
            stack: err?.stack,
          });
          throw err;
        }
        try {
          await pc.setLocalDescription(answer);
        } catch (err) {
          retryDebugLog(retryDebugRole, roomId, "handleOffer:setLocalDescription:ERROR", {
            offerId: incomingOfferId || null,
            name: err?.name,
            message: err?.message,
            stack: err?.stack,
          });
          throw err;
        }
        retryDebugLog(retryDebugRole, roomId, "handleOffer:answer_sent", {
          offerId: incomingOfferId || null,
        });
        directGate.send(
          "direct-video-answer",
          { roomId, answer: pc.localDescription, offerId: incomingOfferId },
          {
            id: incomingOfferId,
            ttlMs: SHORT_SIGNAL_TTL_MS,
            isCurrent: () => pcRef.current === pc && pc.signalingState === "stable",
          },
        );
        // TEMPORARY (RETRY_DEBUG): watch whether media actually starts
        // flowing on this pc after answering this offer.
        retryDebugPollInboundVideoStats(pc, retryDebugRole, roomId, "handleOffer:post_answer");
      } catch (err) {
        console.error("[direct-video-call] offer handling failed", err);
        retryDebugLog(retryDebugRole, roomId, "handleOffer:ERROR", {
          offerId: incomingOfferId || null,
          name: err?.name,
          message: err?.message,
          stack: err?.stack,
        });
        // Let the polite peer take another run at this offer from a clean
        // state instead of leaving the connection wedged until the watchdog.
        if (polite && peerPresentRef.current && !pendingRemoteOfferRef.current) {
          pendingRemoteOfferRef.current = payload;
        }
      }
    };

    const handleAnswer = async ({ answer, offerId: receivedOfferId } = {}) => {
      const pc = pcRef.current;
      if (!pc || !answer) return;
      const retryDebugRole = isInitiatorRef.current ? "initiator" : "guest";
      // TEMPORARY (RETRY_DEBUG)
      retryDebugLog(retryDebugRole, roomId, "handleAnswer:received", {
        offerId: receivedOfferId || null,
        expectedOfferId: pendingOfferIdRef.current,
        signalingState: pc.signalingState,
        reconnectInProgress: reconnectInProgressRef.current,
      });
      if (pc.signalingState !== "have-local-offer") {
        // Orphaned answer — we're not (or no longer) waiting for one on
        // this pc. Normal fallout from perfect-negotiation glare (we rolled
        // back our own offer, or already applied a colliding one) and
        // usually resolves itself; don't rebuild on the spot. Only if the
        // pc is *still* unhealthy a few seconds from now is this actually a
        // sign of a broken session — see scheduleOrphanedAnswerRecheck.
        retryDebugLog(retryDebugRole, roomId, "handleAnswer:ORPHANED_wrong_signaling_state", {
          offerId: receivedOfferId || null,
          signalingState: pc.signalingState,
        });
        scheduleOrphanedAnswerRecheck("wrong_signaling_state");
        return;
      }
      // Guards against a stale/replayed answer being applied to a newer
      // offer (e.g. a redelivered socket event across a reconnect) —
      // signalingState alone can't tell a genuine fresh answer apart from
      // that, since a replayed one arrives while we're legitimately waiting
      // for a real one. Mirrors VideoCall.jsx's pendingOfferIdRef check.
      const expectedOfferId = pendingOfferIdRef.current;
      if (!expectedOfferId || receivedOfferId !== expectedOfferId) {
        console.warn(
          `[direct-video-call] rejecting stale answer (expected ${expectedOfferId || "none"}, got ${receivedOfferId || "none"})`,
        );
        retryDebugLog(retryDebugRole, roomId, "handleAnswer:ORPHANED_offerid_mismatch", {
          offerId: receivedOfferId || null,
          expectedOfferId: expectedOfferId || null,
        });
        scheduleOrphanedAnswerRecheck("offerid_mismatch");
        return;
      }
      // Safety net for a peer that rebuilt its pc: an answer whose DTLS
      // fingerprint differs from the last one we applied from this peer comes
      // from a brand-new RTCPeerConnection (e.g. the guest retried while the
      // host kept its old pc and answered-to by the guest's new one). It can't
      // be applied to our still-open, previously negotiated pc — the
      // transport would sit "connected" with no media — so don't try; rebuild
      // instead, and the fresh pc's own offer makes the peer rebuild too.
      // Same non-null-on-both-sides rule as handleOffer's check. Mirrors
      // VideoCall.jsx's handleAnswer.
      const answerFingerprint = extractDtlsFingerprint(answer?.sdp);
      const knownRemoteFingerprint = lastRemoteFingerprintRef.current;
      if (
        answerFingerprint != null &&
        knownRemoteFingerprint != null &&
        answerFingerprint !== knownRemoteFingerprint
      ) {
        retryDebugLog(retryDebugRole, roomId, "handleAnswer:peer_rebuilt_detected_via_answer_fingerprint", {
          offerId: receivedOfferId || null,
          answerFingerprint,
          knownRemoteFingerprint,
        });
        await requestPcRebuild("answer_fingerprint_changed");
        return;
      }
      // Before applying, not after: the browser may fire onnegotiationneeded as
      // soon as the answer lands.
      resetIgnoredOffer();
      try {
        await pc.setRemoteDescription(answer);
        // Real reconnect-logic state: the NEXT offer's or answer's fingerprint
        // check compares against this. The offerer side only ever learns the
        // peer's fingerprint from answers, so it must be stored here too.
        if (answerFingerprint) lastRemoteFingerprintRef.current = answerFingerprint;
        pendingOfferIdRef.current = null;
        clearOfferAnswerTimeout();
        await flushPendingCandidates();
        // We're back to "stable"; if a colliding remote offer was stashed
        // while our own was outstanding (see handleOffer), answer it now.
        const stashedOffer = takeStashedOffer();
        if (stashedOffer) {
          void handleOffer(stashedOffer);
        }
        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(retryDebugRole, roomId, "handleAnswer:applied_ok", {
          offerId: receivedOfferId || null,
        });
      } catch (err) {
        console.error("[direct-video-call] answer handling failed", err);
        retryDebugLog(retryDebugRole, roomId, "handleAnswer:ERROR", {
          offerId: receivedOfferId || null,
          name: err?.name,
          message: err?.message,
          stack: err?.stack,
        });
      }
    };

    const handleIceCandidate = async ({ candidate } = {}) => {
      if (!candidate) return;
      const pc = pcRef.current;
      // Buffer until the PC exists AND has a remote description — candidates
      // that arrive before either (during the async setupPeerConnection, or
      // ahead of the first offer/answer) were previously dropped, forcing ICE
      // to rediscover them. flushPendingCandidates drains this once the
      // remote description is set. Only buffer while a peer is expected, so a
      // straggler from a peer that already left isn't replayed onto the next
      // connection.
      if (!pc || !pc.remoteDescription || !pc.remoteDescription.type) {
        if (peerPresentRef.current) pendingCandidatesRef.current.push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(candidate);
      } catch (err) {
        if (!ignoreOfferRef.current) console.error("[direct-video-call] addIceCandidate failed", err);
      }
    };

    const scheduleStaleRebuild = (stalePc) => {
      if (staleResumeTimerRef.current) return; // repeated peer-joined must not postpone it
      staleResumeTimerRef.current = window.setTimeout(() => {
        staleResumeTimerRef.current = null;
        if (!mountedRef.current || pcRef.current !== stalePc || !peerPresentRef.current) return;
        if (restartRecovered(stalePc)) return;
        // Without signaling a rebuild cannot negotiate: wait rather than tear down.
        if (!socket.connected) {
          scheduleStaleRebuild(stalePc);
          return;
        }
        void requestPcRebuild("peer_joined_unhealthy_resume");
      }, RESTART_BEFORE_REBUILD_MS);
    };

    const stopHoldingCall = () => {
      window.clearInterval(heldCallTimerRef.current);
      heldCallTimerRef.current = null;
    };

    // The server gave up on the peer's signaling but media still works.
    const holdCall = (heldPc) => {
      if (heldCallTimerRef.current) return;
      const watch = createHeldCallWatch(Date.now());
      heldCallTimerRef.current = window.setInterval(async () => {
        const bytes = await sampleInboundBytes(heldPc);
        if (!mountedRef.current || !heldCallTimerRef.current) return;
        if (pcRef.current !== heldPc) {
          stopHoldingCall(); // replaced or already torn down
          return;
        }
        if (watch.update(Date.now(), { connected: isPcConnected(heldPc), bytes }) === "end") {
          handleParticipantLeft(); // no reason: the ordinary teardown
        }
      }, HELD_CALL_CHECK_MS);
    };

    const handlePeerJoined = ({ name, resumedCall } = {}) => {
      if (!mountedRef.current) return;
      peerJoinedSeqRef.current += 1;
      restartBackoffRef.current.reset();
      if (heldCallTimerRef.current) {
        stopHoldingCall(); // they are back
        clearWaitingForOldPeer();
      }
      peerPresentRef.current = true;
      peerEverJoinedRef.current = true;
      aloneTimer.cancel();
      setPeerPresent(true);
      setPeerLeftNotice(false);
      setPeerName(name || "");
      // The peer's mic/camera state before this (re)join is unknown until
      // they announce it again — assume "on" rather than keep a stale value
      // from a previous session (a wrongly-stuck "off" badge is a worse
      // failure mode than a brief incorrect "on" assumption for the second
      // or two until their announcement arrives).
      setPeerMicOff(false);
      setPeerCamOff(false);
      setPeerMediaMsg(null);
      setPeerCameraStopped(false);
      setPeerVideoPaused(false);
      // They just (re)joined and may have missed our last toggle (e.g. they
      // reconnected) — make sure they get our current state again.
      announceMediaState();
      const resuming = resumedCall || resumedSessionRef.current;

      // Only a PC that's genuinely still connected is worth keeping across a
      // resume — the nudge below drives its ICE restart. A resumed session
      // whose PC is wedged (our socket reconnected outside
      // connectionStateRecovery's window, leaving the old PC stuck
      // non-connected, possibly with a non-"stable" signalingState that
      // createAndSendIceRestartOffer can't act on) won't self-heal. Tear it
      // down here so setupPeerConnection builds a clean one and negotiation
      // runs from scratch — exactly what the reloaded peer does on its side.
      const existingPc = pcRef.current;
      const existingPcHealthy =
        !!existingPc &&
        (existingPc.connectionState === "connected" ||
          existingPc.iceConnectionState === "connected" ||
          existingPc.iceConnectionState === "completed");
      // Deliberately NOT gated on `resumedCall` alone: `resumedCall` is
      // emitted on a plain Socket.IO reconnect (connectionStateRecovery, or
      // an ordinary reconnect from a returning guestId — see
      // join-direct-room in server.js) with zero knowledge of whether the
      // PEER's RTCPeerConnection was ever rebuilt. A healthy pc here almost
      // always means the signaling socket blipped while the WebRTC/ICE media
      // path (a separate transport) kept working fine — tearing it down on
      // every resumedCall regardless of health was tried and reverted: it
      // caused an unaffected, working side to visibly rebuild/blank itself
      // over the *other* side's harmless socket blip. The actual "peer
      // rebuilt their pc" case (a real Retry) is instead primarily caught by
      // handleOffer's own DTLS-fingerprint check and
      // InvalidAccessError/m-line-order catch, which observe the actual SDP
      // (ground truth) rather than inferring it from this socket-level
      // signal.
      //
      // pcAgeMs/REBUILD_GRACE_MS guards the remaining case this still needs
      // to catch: a genuinely wedged pc (closed/failed, or resumed-but-
      // unhealthy well past when it should have reconnected). Without the
      // grace window, a duplicate/rapid peer-joined signal (the exact
      // duplicate-join bug fixed alongside this) tears down and rebuilds a
      // pc that's only milliseconds old and still simply negotiating —
      // mirrors VideoCall.jsx's identical pcNeedsRebuild formula.
      const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : Infinity;
      // Requires an existingPc for every branch on purpose — "no pc yet" is
      // not a rebuild, just an ordinary first build (see the plain
      // setupPeerConnection() call below), and must never consume the
      // automatic-rebuild rate limit or go through requestPcRebuild's
      // teardown machinery, which has nothing to tear down.
      const staleResumed = Boolean(existingPc && resuming && !existingPcHealthy && pcAgeMs > REBUILD_GRACE_MS);
      const pcNeedsTeardown = Boolean(
        existingPc &&
          (existingPc.signalingState === "closed" ||
            existingPc.connectionState === "failed" ||
            (staleResumed && !KEEP_LIVE_CALL_ENABLED)),
      );
      // TEMPORARY (RETRY_DEBUG)
      retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "handlePeerJoined", {
        resumedCall: Boolean(resumedCall),
        resuming: Boolean(resuming),
        existingPcConnectionState: existingPc?.connectionState ?? null,
        existingPcIceConnectionState: existingPc?.iceConnectionState ?? null,
        existingPcSignalingState: existingPc?.signalingState ?? null,
        existingPcHealthy,
        pcAgeMs,
        rebuildGraceMs: REBUILD_GRACE_MS,
        pcNeedsTeardown,
        branch: pcNeedsTeardown ? "REBUILD" : existingPc ? "NO_REBUILD" : "FIRST_BUILD",
        rebuildAlreadyInProgress: peerRebuildInProgressRef.current,
      });
      // Whether we're keeping a live connection decides if the renegotiation
      // nudge below applies (a fresh build negotiates on its own).
      const hadConnection = existingPcHealthy;

      setCallStatus((prev) => {
        if (prev === "connected") return prev;
        return resuming ? "reconnecting" : "connecting";
      });
      // Routed through requestPcRebuild (not a separate inline teardown) so
      // this trigger shares the same serialization, coalescing, and
      // automatic-rebuild rate limit as every other trigger — a burst of
      // duplicate peer-joined events now produces at most one in-flight
      // rebuild instead of several racing ones. The plain first-build path
      // (no existingPc) also skips calling setupPeerConnection directly
      // while a rebuild is already in flight — its own internal
      // setupPeerConnectionRef.current() call will build the pc once it
      // gets there; racing a second, independent build here would recreate
      // exactly the "several pcs built within ~1s" bug this fixes. The peer
      // connection (and therefore the initial offer + ICE gathering) is
      // only created once we know someone is actually in the room to
      // receive it — see setupPeerConnection's comment below for why
      // creating it eagerly in handleRoomJoined lost the initial offer.
      if (pcNeedsTeardown) {
        void requestPcRebuild("peer_joined_unhealthy_resume");
      } else if (!peerRebuildInProgressRef.current) {
        void setupPeerConnection();
      }

      // Surface a stalled *first* connect. Previously the connection
      // watchdog and the manual-Retry stall banner were only wired for a
      // drop *after* the call had already connected once (hasConnectedOnceRef
      // gate), so a first handshake that never completed just spun on
      // "Connecting…" forever. Arm both here — unconditionally — mirroring
      // VideoCall.jsx's handlePeerJoined. Both self-clear on a successful
      // connect and are no-ops once connected.
      startConnectionWatchdog();
      startReconnectStallWatch(resuming ? 8000 : 20000);

      // Merely disconnected after a resume: restart ICE first, rebuild only if
      // that has not helped.
      if (staleResumed && !pcNeedsTeardown) {
        scheduleIceRestart();
        scheduleStaleRebuild(existingPc);
      }

      // If the server says the call was already active before this
      // direct-peer-joined (the peer refreshed / reconnected rather than
      // joining fresh) and we're the side that KEPT its RTCPeerConnection,
      // none of the normal first-handshake triggers fire on our end — the
      // peer builds a brand-new PC and only its onnegotiationneeded drives
      // renegotiation, which on offer glare can leave us waiting out the
      // full OFFER_ANSWER_TIMEOUT_MS. Proactively drive recovery from our
      // side instead. Mirrors VideoCall.jsx's resumedCall handling: the
      // impolite peer (initiator) re-offers with an ICE restart; the polite
      // peer asks the initiator to. Guarded so an already-healthy connection
      // is never perturbed.
      if (resumedCall && hadConnection) {
        window.setTimeout(() => {
          const pc = pcRef.current;
          if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
          if (
            pc.connectionState === "connected" ||
            pc.iceConnectionState === "connected" ||
            pc.iceConnectionState === "completed"
          )
            return;
          if (isInitiatorRef.current) {
            void createAndSendIceRestartOffer();
          } else {
            requestPeerIceRestart();
          }
        }, 500);
      }
    };

    // The peer's socket just dropped (server-side "disconnect", before its
    // own DIRECT_ROOM_LEAVE_GRACE_MS grace period decides whether to declare
    // them gone via direct-participant-left). This side's own connection is
    // fine — show "waiting for the other person to reconnect" immediately
    // instead of the generic stall text. Resolved by handlePeerSocketUp or
    // handleParticipantLeft below.
    const handleDirectPeerSocketDown = () => {
      if (!mountedRef.current || !peerPresentRef.current) return;
      const role = isInitiatorRef.current ? "initiator" : "guest";
      retryDebugLog(role, roomId, "direct-peer-socket-down:RECEIVED", {});
      waitingForOldPeerRef.current = true;
      setWaitingForOldPeer(true);
      // While our connection is healthy: show "waiting", but no Retry button.
      if (!KEEP_LIVE_CALL_ENABLED || !isPcConnected(pcRef.current)) setReconnectStalled(true);
    };

    // The same peer whose socket dropped has rejoined the room.
    const handleDirectPeerSocketUp = () => {
      if (!mountedRef.current) return;
      const role = isInitiatorRef.current ? "initiator" : "guest";
      retryDebugLog(role, roomId, "direct-peer-socket-up:RECEIVED", {});
      clearWaitingForOldPeer();
    };

    const handleParticipantLeft = (payload) => {
      if (!mountedRef.current) return;
      window.clearTimeout(peerProbeTimerRef.current);
      const currentPc = pcRef.current;
      if (shouldHoldCall({ enabled: KEEP_LIVE_CALL_ENABLED, reason: payload?.reason, connected: isPcConnected(currentPc) })) {
        holdCall(currentPc);
        return;
      }
      stopHoldingCall();
      window.clearTimeout(staleResumeTimerRef.current);
      staleResumeTimerRef.current = null;

      // The peer is genuinely gone — either they left deliberately, or a
      // ~15s disconnect grace already elapsed (server.js). There is nothing
      // to "reconnect" to, so fully stand down the recovery machinery
      // instead of letting the PC's own failure handlers keep firing
      // ICE-restart offers / restart-requests into an empty room and raising
      // a "Reconnecting…" banner over a call that's really just waiting.
      peerPresentRef.current = false;
      setPeerPresent(false);
      setPeerLeftNotice(true);
      if (mayAutoEnd({ role: roleRef.current, peerHadJoined: peerEverJoinedRef.current })) aloneTimer.start();
      setPeerName("");
      setCallStatus("waiting");

      clearReconnectStallWatch();
      clearOfferAnswerTimeout();
      clearTimeout(iceRestartTimerRef.current);
      iceRestartTimerRef.current = null;
      clearTimeout(connectionFailTimerRef.current);
      connectionFailTimerRef.current = null;
      pendingOfferIdRef.current = null;
      pendingRemoteOfferRef.current = null;
      pendingCandidatesRef.current = [];
      restartBackoffRef.current.reset();
      iceRecoveryAttemptsRef.current = 0;
      makingOfferRef.current = false;
      resetIgnoredOffer();
      // Invalidate any in-flight setup so it can't build a connection into
      // the now-empty room; the peer's rejoin starts a clean one — with a
      // freshly re-fetched ICE config so its TURN credentials aren't stale.
      pcSetupGenerationRef.current += 1;
      iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);
      stopStatsCollection();
      cancelOrphanedAnswerRecheck();
      // A genuinely new peer session starts fresh — stale state here would
      // otherwise compare the next pc's first stats sample against this
      // dead session's last one (a bogus "zero growth"), or treat the next
      // peer's first offer as a "changed fingerprint" rebuild trigger
      // against an identity that no longer exists.
      mediaStallSampleRef.current = null;
      mediaStallConsecutiveCountRef.current = 0;
      lastRemoteFingerprintRef.current = null;
      // Any "waiting for the other person" state belonged to the one who left.
      clearWaitingForOldPeer();

      // Drop the now-dead peer connection. If the peer comes back,
      // handlePeerJoined -> setupPeerConnection builds a fresh one and
      // negotiation runs cleanly from scratch (a reloaded peer has a brand
      // new PC / DTLS identity anyway, so keeping the old one buys nothing).
      const pc = pcRef.current;
      if (pc) {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onnegotiationneeded = null;
        pc.onconnectionstatechange = null;
        pc.oniceconnectionstatechange = null;
        pc.close();
        pcRef.current = null;
      }

      // Clear the peer's last frame so the stage doesn't freeze on it while
      // we wait. The local preview keeps running.
      const remoteStream = remoteStreamRef.current;
      remoteStream.getTracks().forEach((track) => {
        track.stop();
        remoteStream.removeTrack(track);
      });
      assignStreams(isSwappedRef.current);
    };

    const handleRoomClosed = ({ msg } = {}) => {
      if (!mountedRef.current) return;
      aloneTimer.cancel();
      stopSignaling();
      setEndedReason("closed");
      setClosedMsg(msg || "");
      cleanupCall();
      setStage("ended");
    };

    const handleDuplicateSession = () => {
      if (!mountedRef.current) return;
      stopSignaling();
      cleanupCall();
      setStage("error");
      setErrorInfo({ code: "duplicate_session", msg: "This meeting was opened in another tab or window." });
    };

    // The server decided this socket's seat is dead/unresponsive (see
    // PRESENCE_CHECK_TIMEOUT_MS server-side) and handed it to a new guestId
    // — e.g. this tab switched apps/browsers and a fresh tab took over. Stop
    // cleanly here; the new tab's own call is unaffected by this one.
    const handleSeatTakenOver = () => {
      if (!mountedRef.current) return;
      stopSignaling();
      cleanupCall();
      setStage("error");
      setErrorInfo({
        code: "seat_taken_over",
        msg: CONTINUED_ELSEWHERE_MESSAGE,
      });
    };

    // Answered immediately whenever this socket is still alive — the server
    // only uses this to tell a live-but-possibly-frozen tab apart from one
    // that's truly gone (see tryTakeOverDeadSeat server-side). No-op if this
    // tab is fine; irrelevant to any call state either way.
    //
    // Socket.IO passes the event's data argument(s) first and the ack
    // callback last — the server sends one data arg (an empty object), so
    // the callback arrives as the SECOND parameter here, not the first.
    const handlePresencePing = (_data, ack) => {
      if (typeof ack === "function") ack();
    };

    const handleMediaState = ({ isMicOff, isCamOff, stopped, videoPaused: theirVideoPaused, micBlocked, cameraBlocked } = {}) => {
      if (!mountedRef.current) return;
      if (VIDEO_PAUSE_ENABLED) setPeerVideoPaused(Boolean(theirVideoPaused));
      if (MEDIA_HEALTH_ENABLED) setPeerCameraStopped(Boolean(stopped));
      setPeerMicOff(Boolean(isMicOff));
      setPeerCamOff(Boolean(isCamOff));
      if (INCALL_PERMISSION_HELP_ENABLED) {
        setPeerMediaMsg({ isMicOff: Boolean(isMicOff), isCamOff: Boolean(isCamOff), micBlocked: Boolean(micBlocked), cameraBlocked: Boolean(cameraBlocked) });
      }
    };

    // An admin's report page toggles this for everyone currently in the
    // room (via the server's direct_room_<id> broadcast) — only ever speeds
    // up direct-call-stats' send cadence, never shown in the UI.
    const handleMonitoringActive = (active) => {
      if (!mountedRef.current) return;
      beingMonitoredRef.current = Boolean(active);
    };

    const handleRoomError = ({ code, msg } = {}) => {
      if (!mountedRef.current) return;
      stopSignaling();
      cleanupCall();
      // A PIN room's stored sessionToken turned out to be invalid (malformed/
      // tampered — a genuinely superseded-but-well-formed token gets
      // direct-session-superseded below instead). Send back to PIN entry
      // rather than a dead-end error screen.
      if (code === "pin_required") {
        storeSessionToken(roomId, "");
        sessionTokenRef.current = "";
        setPinError("");
        setStage("pin");
        return;
      }
      setStage("error");
      setErrorInfo({ code: code || "server_error", msg: msg || ROOM_ERROR_MESSAGES.server_error });
    };

    // PIN rooms only — this device's session was taken over by another
    // device, or an admin regenerated this role's PIN with "end current
    // session" checked. Either way the old PIN/token no longer works, so
    // send this device back to PIN entry with the server's own message.
    const handleSessionSuperseded = () => {
      if (!mountedRef.current) return;
      stopSignaling();
      cleanupCall();
      storeSessionToken(roomId, "");
      sessionTokenRef.current = "";
      // The server says only that this session is no longer the current one: the
      // call was taken over from another device, or its PIN was replaced.
      setPinError(CONTINUED_ELSEWHERE_MESSAGE + " Enter the PIN to bring it back to this device.");
      setPinDigits("");
      setStage("pin");
    };

    const handleIceRestartRequest = async () => {
      const pc = pcRef.current;
      if (!pc) return;
      if (
        pc.connectionState === "connected" ||
        pc.iceConnectionState === "connected" ||
        pc.iceConnectionState === "completed"
      )
        return;
      await createAndSendIceRestartOffer();
    };

    const clearReconnectStallWatch = () => {
      clearTimeout(reconnectStallTimerRef.current);
      reconnectStallTimerRef.current = null;
      // Every call site of this function represents either a genuine
      // reconnect success or "no longer trying to reconnect right now" —
      // either way, a future stall is a fresh episode, not a continuation
      // of whatever was happening before.
      reconnectStallCountRef.current = 0;
      setReconnectStalled(false);
    };

    const startReconnectStallWatch = (delayMs) => {
      if (reconnectStallTimerRef.current) return;
      reconnectStallTimerRef.current = setTimeout(() => {
        reconnectStallTimerRef.current = null;
        const pc = pcRef.current;
        if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
        if (
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed"
        )
          return;
        reconnectStallCountRef.current += 1;
        setReconnectStalled(true);
        // Best-effort context for the Problems box: automatic recovery gave
        // up and the manual Retry button is now showing — a real ICE/network
        // failure, not just a brief blip (those self-heal before this fires).
        if (socket.connected) {
          socket.emit("direct-call-problem", { roomId, reason: "ice_failed" });
        }
      }, delayMs);
    };

    const requestPeerIceRestart = () => {
      if (!restartBackoffRef.current.tryAcquire()) return;
      directGate.send(
        "direct-ice-restart-request",
        { roomId },
        { ttlMs: SHORT_SIGNAL_TTL_MS, isCurrent: () => isStillUnhealthy(pcRef.current) },
      );
    };

    // Self-heals a degraded/dropped connection instead of only waiting on
    // the peer to notice and ask for a restart (the previous behavior).
    // Mirrors VideoCall.jsx's scheduleIceRestart: capped attempts with a
    // cooldown before falling back to asking the peer, and — like
    // VideoCall.jsx's isDoctor/isPolitePeer split — only the "impolite"
    // side (the room initiator here) ever self-initiates the actual
    // restart offer, so both sides don't race to renegotiate at once.
    const scheduleIceRestart = () => {
      if (!mountedRef.current || !peerPresentRef.current || iceRestartTimerRef.current) return;
      iceRestartTimerRef.current = setTimeout(async () => {
        iceRestartTimerRef.current = null;
        const pc = pcRef.current;
        if (!mountedRef.current || !peerPresentRef.current || !pc || pc.signalingState === "closed") return;
        if (
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed"
        )
          return;

        if (RECONNECT_CAP_ENABLED) {
          // Stop asking an empty room forever: after 5 min / 8 requests the
          // loop ends and Retry shows. A connect, the peer joining, the network
          // coming back or Retry resets the cap and starts it again.
          const cap = restartBackoffRef.current;
          cap.begin();
          if (cap.exhausted()) {
            retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "scheduleIceRestart:CAP_STOP", { sent: cap.sent });
            setReconnectStalled(true);
            return;
          }
        }

        // A fully offline device can't gather real ICE candidates or have an
        // offer delivered — taking the action now would just burn a
        // recovery attempt on dead air and hand the peer an SDP built with
        // no usable candidates. Skip the action but still loop below, so
        // recovery resumes the moment connectivity is actually back instead
        // of waiting on a connectionstatechange transition that a
        // connection stuck in "disconnected" may never fire again.
        if (typeof navigator === "undefined" || navigator.onLine !== false) {
          const now = Date.now();
          // Compared against the last REAL attempt (stamped below), not this
          // tick: stamping every tick kept the cooldown from ever elapsing
          // while the loop ran, so an exhausted budget never refilled.
          if (
            iceRecoveryBudgetRefilled(
              now,
              lastIceRecoveryAtRef.current,
              ICE_RECOVERY_COOLDOWN_MS,
            )
          ) {
            iceRecoveryAttemptsRef.current = 0;
          }

          if (iceRecoveryAttemptsRef.current >= ICE_MAX_RECOVERY_ATTEMPTS) {
            requestPeerIceRestart();
          } else {
            iceRecoveryAttemptsRef.current += 1;
            lastIceRecoveryAtRef.current = now;
            if (isInitiatorRef.current) {
              await createAndSendIceRestartOffer();
            } else {
              requestPeerIceRestart();
            }
          }
        }

        // Still unhealthy (or skipped because we're offline) — keep the
        // retry loop alive on the same cadence instead of relying on
        // another state-change event to re-enter this function.
        scheduleIceRestart();
      }, ICE_RESTART_DELAY_MS);
    };

    // First-connect / recovery watchdog: if a peer is present but the PC
    // hasn't reached a connected state within CONNECTION_FAIL_TIMEOUT_MS,
    // kick the ICE-restart machinery. Covers ICE stalling in "checking" (or
    // signaling being silently dropped) without ever emitting an explicit
    // "failed" — which previously left the call on "Connecting…" with no
    // recovery. Mirrors VideoCall.jsx's startConnectionWatchdog.
    const startConnectionWatchdog = () => {
      clearTimeout(connectionFailTimerRef.current);
      connectionFailTimerRef.current = setTimeout(() => {
        connectionFailTimerRef.current = null;
        const pc = pcRef.current;
        if (
          !mountedRef.current ||
          !peerPresentRef.current ||
          !pc ||
          pc.signalingState === "closed"
        )
          return;
        if (
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed"
        )
          return;
        console.warn(
          "[direct-video-call] connection establishment timed out — requesting ICE recovery.",
        );
        scheduleIceRestart();
      }, CONNECTION_FAIL_TIMEOUT_MS);
    };

    armConnectWatchdogsRef.current = () => {
      startConnectionWatchdog();
      startReconnectStallWatch(hasConnectedOnceRef.current ? 8000 : 20000);
    };

    // Reused by both the remote-track onunmute handler (in pc.ontrack below)
    // and handleConnectedState's post-recovery check below it — forces the
    // remote <video>/<audio> elements to treat remoteStreamRef.current as a
    // genuine source change even though the object reference and its tracks
    // may be unchanged. Plain srcObject reassignment to an already-assigned
    // MediaStream reference can be a no-op in some browsers, leaving video
    // frozen on its last frame even after the underlying track resumes
    // producing frames. Mirrors the same "rebuild as a new MediaStream
    // object" fix already applied in VideoCall.jsx's pc.ontrack.
    const refreshRemoteStreamBinding = () => {
      remoteStreamRef.current = new MediaStream(remoteStreamRef.current.getTracks());
      assignStreams(isSwappedRef.current);
    };

    // Shared by onconnectionstatechange and oniceconnectionstatechange (the
    // latter a fallback for browsers where the former fires late or not at
    // all) so a genuine "connected" transition is handled identically
    // regardless of which callback fires it.
    const handleConnectedState = () => {
      // TEMPORARY (RETRY_DEBUG)
      const retryDebugPc = pcRef.current;
      retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "handleConnectedState:called", {
        connectionState: retryDebugPc?.connectionState ?? null,
        iceConnectionState: retryDebugPc?.iceConnectionState ?? null,
        remoteRebindPending: remoteRebindPendingRef.current,
        hasConnectedOnce: hasConnectedOnceRef.current,
      });
      clearTimeout(iceRestartTimerRef.current);
      iceRestartTimerRef.current = null;
      clearTimeout(connectionFailTimerRef.current);
      connectionFailTimerRef.current = null;
      iceRecoveryAttemptsRef.current = 0;
      restartBackoffRef.current.reset();
      clearReconnectStallWatch();
      // A pending orphaned-answer recheck (handleAnswer) is moot once the pc
      // is actually healthy again.
      cancelOrphanedAnswerRecheck();
      // The rebuilt connection is up — end a manual Retry's banner/button hold.
      releaseManualReconnectGuard();
      // Phase 4: the one reliable signal the server has that this call
      // actually connected (vs. two participants who joined but never got a
      // peer connection up) — fired once per call, on the first connect
      // only, not on every reconnect. See server.js's "connected" handler.
      if (!hasConnectedOnceRef.current) {
        directGate.send("direct-call-connected", { roomId });
      }
      hasConnectedOnceRef.current = true;
      peerPresentRef.current = true;
      setPeerPresent(true);
      // The "resuming an earlier session" story ends once we're connected —
      // any later peer-join is a fresh negotiation and should read as such.
      resumedSessionRef.current = false;
      if (!mountedRef.current) return;
      setCallStatus("connected");
      setPeerLeftNotice(false);
      startCallTimer();
      const pc = pcRef.current;
      if (pc) startStatsCollection(pc);
      if (remoteRebindPendingRef.current) {
        remoteRebindPendingRef.current = false;
        refreshRemoteStreamBinding();
      }
    };

    // A Socket.IO (signaling) reconnect is a different transport than the
    // already-established WebRTC/ICE media path — if the peer connection
    // itself was never affected by the blip (a common case: the signaling
    // socket times out through a proxy while the UDP/TURN media path
    // survives untouched), neither onconnectionstatechange nor
    // oniceconnectionstatechange ever fires again (no real state transition
    // happened), so nothing would otherwise clear a "reconnecting" UI state
    // set elsewhere — permanently stranding the UI over a call that's
    // actually still working. Called after every (re)join to resync
    // immediately from the peer connection's actual current state instead
    // of waiting on an event that may never come. Safe to call even when
    // nothing changed — handleConnectedState only resets state/timers to
    // the same values and restarts stats polling, and creates no offers.
    // Mirrors VideoCall.jsx's resyncConnectionStateFromPeerConnection.
    const resyncConnectionStateFromPeerConnection = () => {
      const pc = pcRef.current;
      if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
      const isConnected =
        pc.connectionState === "connected" ||
        pc.iceConnectionState === "connected" ||
        pc.iceConnectionState === "completed";
      if (isConnected) handleConnectedState();
    };

    // Assigned to networkRecoveryRef so the online/offline effect below can
    // invoke it — same cross-effect pattern kickIceRecoveryRef already uses.
    // The browser's "online" event typically fires much faster than
    // WebRTC's own ICE consent-check can notice a dead transport (that can
    // take 20-30s+), so this can run well before — or entirely instead of —
    // any onconnectionstatechange/oniceconnectionstatechange transition.
    // Gives the existing ICE stack a short, fixed settle window (the same
    // ICE_RESTART_DELAY_MS scheduleIceRestart already uses — no new timing
    // constant introduced) to either genuinely fail (in which case the
    // untouched connection-state handlers and scheduleIceRestart's own
    // timer already own recovery from there) or silently self-heal; only
    // once neither of those is going to trigger a rebind on its own does
    // this proactively run the exact same rebind handleConnectedState()
    // already trusts for the analogous "recovered, same track" case.
    // Idempotent and race-safe: remoteRebindPendingRef is the single shared
    // signal armed just below — if a genuine disconnect/reconnect cycle
    // beats this to it, handleConnectedState() will already have cleared
    // the flag by the time this checks it, and this becomes a no-op.
    networkRecoveryRef.current = () => {
      if (networkRecoveryInProgressRef.current) return;
      if (!mountedRef.current || reconnectInProgressRef.current) return;
      const pc = pcRef.current;
      if (
        !pc ||
        pc.signalingState === "closed" ||
        !hasConnectedOnceRef.current
      )
        return;
      // Arm the same rebind flag the disconnected/failed branches below
      // use — see this function's doc comment for why "online" can fire
      // before remoteRebindPendingRef has otherwise been armed.
      remoteRebindPendingRef.current = true;
      networkRecoveryInProgressRef.current = true;
      window.setTimeout(() => {
        networkRecoveryInProgressRef.current = false;
        const currentPc = pcRef.current;
        if (
          !mountedRef.current ||
          currentPc !== pc ||
          pc.signalingState === "closed"
        )
          return;
        const stillConnected =
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed";
        if (!stillConnected) return; // unhealthy — existing handlers/scheduleIceRestart own recovery from here
        if (!remoteRebindPendingRef.current) return; // already consumed by a real reconnect in the meantime
        handleConnectedState();
      }, ICE_RESTART_DELAY_MS);
    };

    const handleChatMessage = ({ senderName, text, createdAt } = {}) => {
      if (!mountedRef.current || !text) return;
      setMessages((prev) => [
        ...prev,
        { senderName, text, createdAt, mine: false, _localKey: makeMessageKey() },
      ]);
    };

    // Guarantees local mic/camera media exists before the connection is
    // built. The pre-join preview normally captured it already (fast path:
    // returns immediately). This also covers the guest clicking "Join now"
    // before capture finished, and a transient capture failure that has
    // since cleared. The pre-join mic/camera choices are applied to any
    // freshly-captured tracks. Returns the stream, or null when the device
    // genuinely can't/won't provide media — the call then proceeds
    // receive-only rather than not connecting at all.
    const ensureLocalMedia = async () => {
      if (!localStreamRef.current) {
        let stream = null;
        let timedOut = false;
        // Falls back to starting a fresh capture right here (e.g. a rebuild
        // after local media never succeeded on the first attempt, where
        // localMediaPromiseRef was cleared by requestPcRebuild) — always
        // going through this same bounded race, rather than an earlier,
        // separate un-timed getCallMediaStream() call below, is what keeps
        // setupPeerConnection() from hanging forever on a still-unanswered
        // permission prompt and leaving the call stuck with no pc at all.
        const pendingMedia = localMediaPromiseRef.current || getCallMediaStream();
        try {
          timedOut = await mediaAcquireTimedOut(pendingMedia);
          if (!timedOut) stream = (await pendingMedia) || null;
        } catch {
          stream = null;
        }
        if (timedOut && mountedRef.current) {
          // getUserMedia is hanging (unanswered permission prompt, busy
          // device). Build the connection receive-only now — the existing
          // "no microphone" banner + Retry shows via localAudioMissing below —
          // and publish the stream if it ever arrives.
          console.warn("[direct-video-call] getUserMedia still pending — continuing without local media");
          retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "media:acquire_timed_out", {
            timeoutMs: MEDIA_ACQUIRE_TIMEOUT_MS,
          });
          pendingMedia
            .then((lateStream) => {
              const latePc = pcRef.current;
              if (
                !lateStream ||
                !mountedRef.current ||
                !latePc ||
                latePc.signalingState === "closed" ||
                latePc.getSenders().some((s) => s.track && s.track.readyState === "live")
              ) {
                return;
              }
              lateStream.getTracks().forEach((track) => {
                track.enabled = track.kind === "audio" ? micOnRef.current : camOnRef.current;
                publishLocalTrack(latePc, track, lateStream).catch(() => {}); // fires negotiationneeded if needed
              });
              localStreamRef.current = lateStream;
              setLocalAudioMissing(lateStream.getAudioTracks().length === 0);
              setLocalVideoMissing(lateStream.getVideoTracks().length === 0);
              assignStreams(isSwappedRef.current);
              // This stream never went through setupMutedReminderMeter (that
              // only runs at ensureLocalMedia()'s own return, which already
              // happened via the timeout path before this late arrival) —
              // without this, a guest whose mic showed up late would never
              // get the "You're muted" reminder for the rest of the call.
              setupMutedReminderMeter(lateStream);
              retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "media:late_attached", {});
            })
            .catch(() => {});
        }
        if (!mountedRef.current) {
          stream?.getTracks().forEach((track) => track.stop());
          return null;
        }

        // A concurrent path already adopted a stream — keep that one.
        if (localStreamRef.current) {
          if (stream && stream !== localStreamRef.current) {
            stream.getTracks().forEach((track) => track.stop());
          }
        } else if (stream) {
          stream.getAudioTracks().forEach((track) => {
            track.enabled = micOnRef.current;
          });
          stream.getVideoTracks().forEach((track) => {
            track.enabled = camOnRef.current;
          });
          localStreamRef.current = stream;
          assignStreams(isSwappedRef.current);
        }
      }

      const stream = localStreamRef.current;
      setLocalAudioMissing((stream?.getAudioTracks().length ?? 0) === 0);
      setLocalVideoMissing((stream?.getVideoTracks().length ?? 0) === 0);
      return stream;
    };

    // Called from handlePeerJoined, never from handleRoomJoined directly:
    // creating the RTCPeerConnection immediately on joining used to add
    // tracks before anyone else was in the room, which fires
    // onnegotiationneeded (and starts ICE gathering) into a socket room with
    // nobody listening — the resulting offer and early ICE candidates were
    // silently dropped, and the peer that made it never re-sent them, so the
    // call got permanently stuck at "connecting" whenever the first guest
    // joined even a moment before the second. Waiting for confirmation that
    // a peer is actually present (self-emitted immediately by the server if
    // one was already there, or on their later join) guarantees the offer
    // always has a listener. pcRef.current + the setup-generation token guard
    // against handlePeerJoined firing more than once (e.g. a peer briefly
    // reconnecting) racing two builds.
    const setupPeerConnection = async () => {
      if (pcRef.current) return;
      const generation = (pcSetupGenerationRef.current += 1);
      // True once this run has been superseded (a newer setup, a teardown, a
      // peer-left, an unmount) or a connection already exists.
      const isStale = () =>
        !mountedRef.current ||
        pcRef.current ||
        pcSetupGenerationRef.current !== generation ||
        !peerPresentRef.current;

      // fetchDirectRoomIceConfig never resolves to null, but keep a floor here
      // too so a rejected promise can't reach `new RTCPeerConnection(null)`.
      const iceConfig = (await iceConfigPromiseRef.current) || STUN_ONLY_CONFIG;
      if (isStale()) return;

      // Warn (once we're actually building the connection) if the config we
      // ended up with has no TURN relay — on a deployed build that means the
      // backend's /ice-servers is misconfigured or unreachable and we fell
      // back to STUN-only, which fails across strict NATs.
      if (mountedRef.current) {
        setIceRelayWarning(
          import.meta.env.PROD && !hasTurnServer(iceConfig?.iceServers),
        );
      }

      // Make sure our audio/video is captured before the peer connection is
      // created, so a guest who joined faster than getUserMedia resolved is
      // never left publishing nothing. Fast path when the preview already
      // captured it.
      const stream = await ensureLocalMedia();
      if (isStale()) return;
      setupMutedReminderMeter(stream);

      let pc;
      try {
        pc = new RTCPeerConnection(iceConfig);
      } catch (err) {
        console.error("[direct-video-call] RTCPeerConnection construction failed:", err);
        handleRoomError({
          code: "server_error",
          msg: "Could not start the video call on this browser or device.",
        });
        return;
      }
      // Nothing above awaited between isStale() and here, but guard the
      // handoff anyway so a superseded run can't publish its pc.
      if (isStale()) {
        pc.close();
        return;
      }
      pcRef.current = pc;
      pcCreatedAtRef.current = Date.now();
      // TEMPORARY (RETRY_DEBUG)
      retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "setupPeerConnection:new_pc_created", {
        reconnectInProgress: reconnectInProgressRef.current,
      });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          const candidate = event.candidate;
          directGate.send(
            "direct-ice-candidate",
            { roomId, candidate },
            {
              // Not for a connection that was rebuilt or restarted since.
              isCurrent: () =>
                pcRef.current === pc && candidateIsCurrent(candidate, pc.localDescription?.sdp),
            },
          );
        }
      };

      pc.ontrack = (event) => {
        const remoteStream = remoteStreamRef.current;
        const incomingTracks = event.streams?.[0]
          ? event.streams[0].getTracks()
          : [event.track].filter(Boolean);

        // Set when this event actually swaps out a previously-live track for
        // a given kind (as opposed to a first-time add) — see the
        // trackWasReplaced branch below for why that case needs more than an
        // in-place mutation of remoteStreamRef.current. Mirrors VideoCall.jsx's
        // identical trackWasReplaced detection in its own pc.ontrack.
        let trackWasReplaced = false;

        incomingTracks.forEach((track) => {
          const staleTracksOfKind = remoteStream
            .getTracks()
            .filter((existing) => existing.kind === track.kind && existing.id !== track.id);
          if (staleTracksOfKind.length > 0) trackWasReplaced = true;
          staleTracksOfKind.forEach((stale) => remoteStream.removeTrack(stale));
          // A track added to a stream already on screen may never be drawn:
          // rebind with a new stream below.
          if (!remoteStream.getTrackById(track.id)) {
            remoteStream.addTrack(track);
            trackWasReplaced = true;
          }

          // A receiver's track fires "mute" when RTP stops arriving for that
          // specific SSRC (e.g. the sender's encoder hiccups, or a transient
          // bandwidth squeeze starves video while audio keeps flowing)
          // without any change to the overall connection/ICE state — none
          // of the reconnection machinery above is reachable from that, so
          // without an explicit listener the <video> element is left frozen
          // on its last frame indefinitely even though audio (no comparable
          // per-frame pipeline to freeze) recovers on its own. Reassigning
          // this on every ontrack firing for this track is safe/idempotent —
          // a plain property assignment, not an accumulating listener list.
          // Mirrors the identical fix in VideoCall.jsx's pc.ontrack.
          track.onunmute = () => {
            if (!mountedRef.current) return;
            refreshRemoteStreamBinding();
            remoteVideoMonitorRef.current?.arrived();
          };
        });

        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "pc.ontrack", {
          trackWasReplaced,
          tracks: incomingTracks.map((track) => ({
            kind: track.kind,
            id: track.id,
            readyState: track.readyState,
            muted: track.muted,
            enabled: track.enabled,
          })),
          streamCount: event.streams?.length || 0,
          attachTarget: isSwappedRef.current ? "pipVideoRef(remote)" : "mainVideoRef(remote)",
        });

        if (trackWasReplaced) {
          // The remote peer recreated their whole RTCPeerConnection (e.g. a
          // page refresh) while this side's pc stayed alive — the new track
          // has a different id but was just added into the SAME MediaStream
          // object above (remoteStreamRef.current is otherwise only ever
          // mutated in place, never reassigned), so the plain srcObject
          // reassignment assignStreams() does can be a no-op in some
          // browsers, leaving video frozen on the old track's last frame.
          // refreshRemoteStreamBinding() forces a genuine source change —
          // same fix VideoCall.jsx's own trackWasReplaced branch applies —
          // and already calls assignStreams() itself, so it replaces the
          // plain call below rather than running alongside it.
          refreshRemoteStreamBinding();
        } else {
          assignStreams(isSwappedRef.current);
        }
      };

      pc.onnegotiationneeded = async () => {
        // Only one setLocalDescription(offer) may be in flight per side for
        // perfect-negotiation glare handling to work. Bail if we're already
        // negotiating (our own offer in flight) or mid-processing a remote
        // one — otherwise an implicit offer from here can race an in-flight
        // handleOffer and leave both peers stuck in "have-local-offer".
        if (
          pc.signalingState !== "stable" ||
          makingOfferRef.current ||
          ignoreOfferRef.current
        )
          return;
        let yieldedTo = null;
        try {
          makingOfferRef.current = true;
          // Explicit createOffer()/setLocalDescription(offer) — the implicit
          // no-arg form isn't supported on older Safari / in-app WebViews.
          const made = await makeOfferUnlessYielding(pc);
          yieldedTo = made.stashed || null;
          if (made.outcome !== "send") return; // raced, or answering theirs
          const offerId = makeOfferId();
          pendingOfferIdRef.current = offerId;
          // TEMPORARY (RETRY_DEBUG)
          retryDebugLog(
            isInitiatorRef.current ? "initiator" : "guest",
            roomId,
            "onnegotiationneeded:offer_sent",
            {
              offerId,
              reconnectInProgress: reconnectInProgressRef.current,
              dtlsFingerprint: extractDtlsFingerprint(pc.localDescription?.sdp),
            },
          );
          sendOfferThroughGate(pc, offerId);
          armOfferAnswerTimeout(offerId);
        } catch (err) {
          console.error("[direct-video-call] negotiationneeded failed", err);
        } finally {
          makingOfferRef.current = false;
          if (yieldedTo) void handleOffer(yieldedTo);
        }
      };

      pc.onconnectionstatechange = () => {
        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "onconnectionstatechange", {
          oldState: retryDebugPrevConnStateRef.current,
          newState: pc.connectionState,
        });
        retryDebugPrevConnStateRef.current = pc.connectionState;
        if (!mountedRef.current) return;
        if (pc.connectionState === "connected") {
          handleConnectedState();
        } else if (
          (pc.connectionState === "disconnected" || pc.connectionState === "failed") &&
          peerPresentRef.current
        ) {
          setCallStatus("reconnecting");
          stopStatsCollection();
          if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
          scheduleIceRestart();
          if (hasConnectedOnceRef.current) startReconnectStallWatch(RECONNECT_STALL_MS);
        } else if (pc.connectionState === "connecting" && peerPresentRef.current) {
          startConnectionWatchdog();
        }
      };

      // Fallback for browsers/platforms where onconnectionstatechange fires
      // late or not at all — same reasoning as VideoCall.jsx's pairing of
      // the two handlers.
      pc.oniceconnectionstatechange = () => {
        // TEMPORARY (RETRY_DEBUG)
        retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "oniceconnectionstatechange", {
          oldState: retryDebugPrevIceStateRef.current,
          newState: pc.iceConnectionState,
        });
        retryDebugPrevIceStateRef.current = pc.iceConnectionState;
        if (!mountedRef.current) return;
        fastRecoveryRef.current?.onIceState(pc.iceConnectionState);
        if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
          handleConnectedState();
        } else if (
          (pc.iceConnectionState === "failed" || pc.iceConnectionState === "disconnected") &&
          peerPresentRef.current
        ) {
          setCallStatus("reconnecting");
          stopStatsCollection();
          if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
          scheduleIceRestart();
          if (hasConnectedOnceRef.current) startReconnectStallWatch(RECONNECT_STALL_MS);
        } else if (pc.iceConnectionState === "checking" && peerPresentRef.current) {
          startConnectionWatchdog();
        }
      };

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
          // TEMPORARY (RETRY_DEBUG)
          retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "setupPeerConnection:track_added", {
            kind: track.kind,
            id: track.id,
          });
        });
      }

      // If this side has no camera and/or mic to publish (both permissions
      // denied, no devices, or device busy), add a recv-only transceiver for
      // the missing kind(s). Without at least one transceiver this side
      // never fires onnegotiationneeded — and if *both* peers are media-less
      // no offer is ever created and the call hangs on "Connecting…".
      // recv-only keeps us receiving the other participant. A fresh PC has
      // no transceivers yet, and addTrack above already covers the kinds we
      // do have, so this can't produce a duplicate m-section.
      const localAudioCount = stream ? stream.getAudioTracks().length : 0;
      const localVideoCount = stream ? stream.getVideoTracks().length : 0;
      try {
        // With the in-call permission help the missing kind is send+receive with no
        // track yet, so a later "Allow" is a plain replaceTrack (no second offer).
        const missingDirection = INCALL_PERMISSION_HELP_ENABLED ? "sendrecv" : "recvonly";
        if (localAudioCount === 0) pc.addTransceiver("audio", { direction: missingDirection });
        if (localVideoCount === 0) pc.addTransceiver("video", { direction: missingDirection });
      } catch (err) {
        console.warn("[direct-video-call] addTransceiver fallback failed", err);
      }

      // Replay an offer that landed while this PC was still being built — see
      // pendingRemoteOfferRef. Any ICE candidates buffered alongside it are
      // drained by flushPendingCandidates() inside handleOffer once the
      // remote description is set.
      const bufferedOffer = takeStashedOffer(REPLAY_OFFER_MAX_AGE_MS);
      if (bufferedOffer) {
        void handleOffer(bufferedOffer);
      }
    };
    setupPeerConnectionRef.current = setupPeerConnection;
    remoteVideoRestartRef.current = () => void createAndSendIceRestartOffer();
    requestPcRebuildRef.current = requestPcRebuild;

    // See kickIceRecoveryRef's declaration — invoked directly from the
    // browser's "online" event so a network path recovering while the
    // socket itself never dropped still gets a prompt recovery check.
    restartIceForRecoveryRef.current = () => {
      const pc = pcRef.current;
      if (!mountedRef.current || !peerPresentRef.current || !isStillUnhealthy(pc)) return;
      restartBackoffRef.current.reset();
      // Same split as scheduleIceRestart: only the initiator sends the offer, the
      // guest asks. Nothing here touches a media track.
      if (isInitiatorRef.current) void createAndSendIceRestartOffer();
      else requestPeerIceRestart();
    };

    kickIceRecoveryRef.current = () => {
      const pc = pcRef.current;
      if (
        !mountedRef.current ||
        !peerPresentRef.current ||
        !pc ||
        pc.signalingState === "closed"
      )
        return;
      if (
        pc.connectionState === "connected" ||
        pc.iceConnectionState === "connected" ||
        pc.iceConnectionState === "completed"
      )
        return;
      scheduleIceRestart();
    };

    const handleRoomJoined = ({ isInitiator, resumedCall, role: joinedRole } = {}) => {
      if (!mountedRef.current) return;
      isInitiatorRef.current = !!isInitiator;
      if (joinedRole) {
        roleRef.current = joinedRole;
        setRole(joinedRole);
      }
      if (resumedCall) resumedSessionRef.current = true;
      // A resume (the server recognised this guest from an earlier session in
      // this room) means media was likely already flowing before we
      // reloaded — show "reconnecting" rather than "connecting"/"waiting" so
      // the two ends aren't left displaying contradictory states while the
      // connection re-establishes. A fresh join keeps the original behaviour.
      setCallStatus((prev) => {
        if (prev === "connected") return prev;
        if (resumedCall) return "reconnecting";
        return isInitiator ? "connecting" : "waiting";
      });
      // Peer connection setup is deferred to handlePeerJoined — see the
      // comment on setupPeerConnection for why.
      // RECONNECT_CAP: we still think the peer is here but our connection is
      // down. If the server does not say "peer joined" right after our join,
      // the peer left while we were away (we missed "left"): stand recovery
      // down and show the waiting state instead of asking an empty room.
      if (
        RECONNECT_CAP_ENABLED &&
        hasConnectedOnceRef.current &&
        peerPresentRef.current &&
        peerJoinedSeqRef.current === joinSentSeqRef.current
      ) {
        // The server answers our join with "peer joined" when they are in the
        // room. No answer: they are gone. Our media can take a few seconds to
        // notice, so wait for it to drop before standing down (up to 30 s;
        // a connection that stays up is left alone).
        const seq = joinSentSeqRef.current;
        const startedAt = Date.now();
        const check = () => {
          peerProbeTimerRef.current = null;
          if (!mountedRef.current || peerJoinedSeqRef.current !== seq) return;
          if (!peerPresentRef.current) return;
          if (isPcConnected(pcRef.current)) {
            if (Date.now() - startedAt < PEER_ABSENT_MEDIA_WAIT_MS) {
              peerProbeTimerRef.current = window.setTimeout(check, 1000);
            }
            return;
          }
          retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "peer_absent_after_join:STOP_RECOVERY", {});
          handleParticipantLeft();
        };
        window.clearTimeout(peerProbeTimerRef.current);
        peerProbeTimerRef.current = window.setTimeout(check, PEER_PRESENT_PROBE_MS);
      }
      // Harmless no-op if no peer is in the room yet (nothing to broadcast
      // to) — handlePeerJoined re-announces the moment one actually is.
      announceMediaState();
      // Best-effort context for the Problems box: an in-app browser (e.g.
      // Instagram/Facebook's built-in browser) is a common, semi-reliable
      // cause of calls that never quite connect. Only meaningful if this
      // device disconnects again shortly after (the server's hint TTL
      // bounds that) — reported once per join, not continuously.
      if (inAppBrowser.isInApp && socket.connected) {
        socket.emit("direct-call-problem", { roomId, reason: "in_app_browser" });
      }
    };

    const emitJoin = () => {
      joinSentSeqRef.current = peerJoinedSeqRef.current;
      socket.emit("join-direct-room", {
        roomId,
        guestId: guestIdRef.current,
        name: guestName,
        sessionToken: sessionTokenRef.current,
        tabId,
      });
    };

    // The join is answered with "direct-room-joined" (success) or a refusal
    // event. Until that arrives nothing else is sent (the gate). If it does not
    // arrive: ask once more on this same socket, then take a fresh socket once,
    // then stop and offer Retry. Never "send anyway": a refused or unanswered
    // socket stays silent.
    const armJoinConfirm = (socketId) => {
      clearJoinTimers();
      const stillWaiting = () =>
        mountedRef.current &&
        !signalingStopped &&
        socket.connected &&
        socket.id === socketId &&
        !directGate.isOpen();
      joinConfirmTimer = window.setTimeout(() => {
        if (!stillWaiting()) return;
        console.warn("[direct-video-call] direct_room_join_unconfirmed - asking again", { socketId });
        emitJoin();
        joinConfirmTimer = window.setTimeout(() => {
          if (!stillWaiting()) return;
          if (!freshSocketTried) {
            freshSocketTried = true;
            console.warn("[direct-video-call] direct_room_join_unconfirmed - taking a fresh socket", { socketId });
            // "connect" on the new socket runs joinRoom.
            socket.disconnect();
            socket.connect();
            return;
          }
          console.warn("[direct-video-call] direct_room_join_unconfirmed - giving up", { socketId });
          setJoinRetryPhase("failed");
        }, JOIN_CONFIRM_TIMEOUT_MS);
      }, JOIN_CONFIRM_TIMEOUT_MS);
    };

    // Every way of joining (connect, retry after a refusal, rejoin after
    // not_in_room, the Retry button) comes through here, so the join always
    // remembers which socket and which gate epoch it was sent for.
    const joinRoom = () => {
      if (signalingStopped) return;
      if (!socket.connected) {
        socket.connect(); // "connect" joins
        return;
      }
      lastJoin = { socketId: socket.id, epoch: directGate.epochNow() };
      emitJoin();
      armJoinConfirm(lastJoin.socketId);
      resyncConnectionStateFromPeerConnection();
    };

    // The socket left the room, or may have: hold everything from now on.
    const handleSocketDisconnect = () => {
      clearJoinTimers();
      window.clearTimeout(rejoinTimer);
      rejoinTimer = null;
      directGate.close();
    };

    // The server says this socket is not in the room although it was told it
    // was (a restart lost it, or the join was overtaken): join again, then
    // send again what was refused. Never after a refusal event (superseded,
    // duplicate, seat taken, closed) - that sets signalingStopped.
    const handleNotInRoom = (event) => {
      if (!DIRECT_NOT_IN_ROOM_EVENTS.includes(event)) return;
      // Not open: a join is already on its way (or this is a repeat).
      if (rejoinTimer || signalingStopped || !directGate.isOpen()) return;
      const delay = rejoinBudget.next();
      if (delay === null) {
        console.warn("[direct-video-call] direct_signaling_not_in_room_exhausted - stopping signaling", { event });
        directGate.reset();
        setJoinRetryPhase("failed");
        return;
      }
      directGate.close();
      directGate.requeueSince(Date.now() - RESEND_WINDOW_MS);
      console.warn("[direct-video-call] direct_signaling_not_in_room_rejoining", { event, delayMs: delay });
      rejoinTimer = window.setTimeout(() => {
        rejoinTimer = null;
        if (!mountedRef.current || signalingStopped || !socket.connected) return;
        joinRoom();
      }, delay);
    };
    const handleSignalingError = ({ event, code } = {}) => {
      if (!mountedRef.current || signalingStopped) return;
      if (code === "not_in_room") handleNotInRoom(event);
    };

    // Socket.IO v4 event order on a reconnect: the Manager's "reconnect"
    // fires as soon as the Engine.IO transport opens — BEFORE the namespace
    // CONNECT handshake completes and therefore before the socket's own
    // "connect" event. socket.on("connect", joinRoom) below already re-emits
    // join-direct-room for this reconnect (including when
    // connectionStateRecovery restores the session). An emit made from THIS
    // handler happens while socket.connected is still false, so socket.io
    // buffers it and flushes it just before the "connect" handlers run —
    // which then emit a second time. That double emit was the source of the
    // duplicate join confirmed in production (two join-direct-room calls
    // ~200ms apart, two direct-peer-joined broadcasts), so this handler no
    // longer joins itself. It only does its own follow-up: if our own
    // PeerConnection still looks unhealthy a beat after the reconnect,
    // proactively drive recovery instead of only waiting on a
    // connectionstatechange transition. Mirrors VideoCall.jsx's
    // handleSocketReconnect.
    const handleSocketReconnect = () => {
      if (!mountedRef.current) return;
      restartBackoffRef.current.reset();
      window.setTimeout(() => {
        const pc = pcRef.current;
        if (
          !mountedRef.current ||
          !peerPresentRef.current ||
          !socket.connected ||
          !pc ||
          pc.signalingState === "closed"
        )
          return;
        if (
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed"
        )
          return;
        if (isInitiatorRef.current) {
          void createAndSendIceRestartOffer();
        } else {
          requestPeerIceRestart();
        }
      }, 500);
    };

    const sampleInboundBytes = async (pc) => {
      try {
        const stats = await pc.getStats();
        for (const report of stats.values()) {
          if (report.type === "candidate-pair" && report.state === "succeeded") {
            if (typeof report.bytesReceived === "number") return report.bytesReceived;
          }
        }
      } catch {
        // Unknown, not stalled — see handleVisibilityChange's null handling.
      }
      return null;
    };

    // A browser tab can be throttled or fully frozen while hidden (most
    // aggressively on mobile Safari/Chrome), which can silently kill the
    // underlying connection without pc.onconnectionstatechange ever getting
    // a chance to run — so pc.connectionState can still read "connected"
    // purely because nothing updated it since the freeze. Take two
    // inbound-bytes samples ~1.5s apart on the already-selected candidate
    // pair on resume, and only force a restart if there's zero growth — a
    // connected call should always show some growth from RTP/RTCP
    // keepalives even during silence/camera-off. Mirrors VideoCall.jsx's
    // identical guard.
    const handleVisibilityChange = async () => {
      if (document.visibilityState !== "visible" || !mountedRef.current) return;
      // The local self-view (pip) can be suspended by the browser/OS while
      // the tab/app is backgrounded — common on mobile — even though the
      // underlying camera track and its WebRTC transmission to the peer
      // keep running unaffected (a separate pipeline from the local
      // preview's decode/render). Replay it explicitly on return instead of
      // leaving it stuck on a frozen/black frame. Independent of
      // socket/remote-connection state below, since it's a purely local
      // media-element concern — does not touch or gate the existing
      // remote-connection recovery check that follows.
      void playAssignedVideos("visible");
      if (!socket.connected) {
        socket.connect();
        return;
      }
      // socket.connected can stay true after the OS froze the tab / the machine
      // slept; make sure the server still knows this socket, else reconnect
      // (the "connect" handler re-joins the room).
      if (!(await probeSocketAlive(socket))) {
        if (!mountedRef.current) return;
        console.warn("[direct-video-call] resume socket probe failed - forcing reconnect");
        socket.disconnect();
        socket.connect();
        return;
      }
      if (verifyingVisibilityRef.current) return;
      verifyingVisibilityRef.current = true;
      restartBackoffRef.current.reset();
      try {
        const pc = pcRef.current;
        if (!pc || pc.signalingState === "closed") return;
        const isConnected =
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed";
        if (!isConnected) return; // already unhealthy — the normal state-change handlers own this

        const before = await sampleInboundBytes(pc);
        if (!mountedRef.current || pcRef.current !== pc) return;
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        if (!mountedRef.current || pcRef.current !== pc) return;
        const stillConnected =
          pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed";
        if (!stillConnected) return; // a real state-change callback already took over

        const after = await sampleInboundBytes(pc);
        if (!mountedRef.current || pcRef.current !== pc) return;
        if (before === null || after === null || after > before) return;

        console.warn(
          '[direct-video-call] tab resumed with a stale "connected" state — no inbound media progress, forcing recovery.',
        );
        if (!isInitiatorRef.current) {
          requestPeerIceRestart();
        } else {
          void createAndSendIceRestartOffer();
        }
      } finally {
        verifyingVisibilityRef.current = false;
      }
    };

    socket.on("connect", joinRoom);
    socket.on("disconnect", handleSocketDisconnect);
    socket.on("signaling-error", handleSignalingError);
    socket.io.on("reconnect", handleSocketReconnect);
    // Socket-originated refusals only: "full" and "server_error" can clear on
    // their own (the guest's own stale socket still being evicted, a DB blip),
    // so they are retried with backoff; every other code is final. Local
    // failures (e.g. RTCPeerConnection construction) still go straight to
    // handleRoomError.
    rejoinRoomRef.current = () => {
      freshSocketTried = false;
      joinRoom();
    };
    const handleJoinRefused = (payload = {}) => {
      if (!mountedRef.current) return;
      // Refused: no confirmation will come for this join. The gate stays closed.
      clearJoinTimers();
      directGate.close();
      if (!isRetryableDirectCode(payload.code) || (payload.code === "full" && !joinedOnceRef.current)) {
        handleRoomError(payload);
        return;
      }
      const delay = nextJoinRetryDelay(joinDenyAttemptRef.current);
      if (delay === null) {
        setJoinRetryPhase("failed");
        return;
      }
      joinDenyAttemptRef.current += 1;
      setJoinRetryPhase("retrying");
      window.clearTimeout(joinRetryTimerRef.current);
      joinRetryTimerRef.current = window.setTimeout(() => {
        if (!mountedRef.current) return;
        if (socket.connected) joinRoom();
        else socket.connect();
      }, delay);
    };
    const handleJoinAccepted = (payload) => {
      if (!mountedRef.current || signalingStopped) return;
      // First: open the gate for the socket and epoch this join was sent for, so
      // what was waiting goes out, in order, before anything below sends more.
      // A reply that does not belong to the current connection is ignored.
      const confirmed = lastJoin
        ? directGate.confirm(lastJoin.socketId, lastJoin.epoch)
        : directGate.confirm(socket.id);
      if (!confirmed) return;
      clearJoinTimers();
      freshSocketTried = false;
      joinedOnceRef.current = true;
      joinDenyAttemptRef.current = 0;
      window.clearTimeout(joinRetryTimerRef.current);
      setJoinRetryPhase(null);
      precallRoomJoinedRef.current = true;
      sendPrecheck();
      // A Retry that had to join first: rebuild now that the join is confirmed.
      if (retryRejoin.confirmed()) window.setTimeout(() => forceReconnectRef.current(), 0);
      handleRoomJoined(payload);
    };

    socket.on("direct-room-joined", handleJoinAccepted);
    socket.on("direct-room-error", handleJoinRefused);
    socket.on("direct-peer-joined", handlePeerJoined);
    socket.on("direct-participant-left", handleParticipantLeft);
    socket.on("direct-peer-socket-down", handleDirectPeerSocketDown);
    socket.on("direct-peer-socket-up", handleDirectPeerSocketUp);
    socket.on("direct-room-closed", handleRoomClosed);
    socket.on("direct-duplicate-session", handleDuplicateSession);
    socket.on("direct-seat-taken-over", handleSeatTakenOver);
    socket.on("direct-session-superseded", handleSessionSuperseded);
    socket.on("presence-ping", handlePresencePing);
    socket.on("direct-media-state", handleMediaState);
    socket.on("direct-monitoring-active", handleMonitoringActive);
    socket.on("direct-video-offer", handleOffer);
    socket.on("direct-video-answer", handleAnswer);
    socket.on("direct-ice-candidate", handleIceCandidate);
    socket.on("direct-ice-restart-request", handleIceRestartRequest);
    socket.on("direct-room-message", handleChatMessage);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    assignStreams(isSwappedRef.current);

    if (socket.connected) joinRoom();
    else socket.connect();

    return () => {
      // Allow this effect's setup to run again if `stage` ever re-enters
      // "call" later (e.g. a future rejoin-after-error flow) — everything
      // below already tears down cleanly, so there's nothing unsafe about
      // running setup again after this cleanup completes.
      startedRef.current = false;
      socket.off("connect", joinRoom);
      socket.off("disconnect", handleSocketDisconnect);
      socket.off("signaling-error", handleSignalingError);
      socket.io.off("reconnect", handleSocketReconnect);
      window.clearTimeout(joinRetryTimerRef.current);
      clearJoinTimers();
      window.clearTimeout(rejoinTimer);
      rejoinTimer = null;
      socket.off("direct-room-joined", handleJoinAccepted);
      socket.off("direct-room-error", handleJoinRefused);
      socket.off("direct-peer-joined", handlePeerJoined);
      socket.off("direct-participant-left", handleParticipantLeft);
      stopHoldingCall();
      window.clearTimeout(staleResumeTimerRef.current);
      staleResumeTimerRef.current = null;
      socket.off("direct-peer-socket-down", handleDirectPeerSocketDown);
      socket.off("direct-peer-socket-up", handleDirectPeerSocketUp);
      socket.off("direct-room-closed", handleRoomClosed);
      socket.off("direct-duplicate-session", handleDuplicateSession);
      socket.off("direct-seat-taken-over", handleSeatTakenOver);
      socket.off("direct-session-superseded", handleSessionSuperseded);
      socket.off("presence-ping", handlePresencePing);
      socket.off("direct-media-state", handleMediaState);
      socket.off("direct-monitoring-active", handleMonitoringActive);
      socket.off("direct-video-offer", handleOffer);
      socket.off("direct-video-answer", handleAnswer);
      socket.off("direct-ice-candidate", handleIceCandidate);
      socket.off("direct-ice-restart-request", handleIceRestartRequest);
      socket.off("direct-room-message", handleChatMessage);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cleanupCall();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, roomId]);

  const retryPreview = useCallback(() => {
    setPreviewAttempt((n) => n + 1);
  }, []);

  // Track state is flipped from a ref and committed with a plain setState —
  // the enable/disable of the MediaStreamTrack is a side effect and must not
  // live inside a setState updater (React can invoke those more than once).
  const togglePreviewMic = useCallback(() => {
    const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
    if (audioTracks.length === 0) return;
    const next = !previewMicOnRef.current;
    audioTracks.forEach((track) => {
      track.enabled = next;
    });
    previewMicOnRef.current = next;
    setPreviewMicOn(next);
  }, []);

  const togglePreviewCam = useCallback(() => {
    const videoTracks = localStreamRef.current?.getVideoTracks() ?? [];
    if (videoTracks.length === 0) return;
    const next = !previewCamOnRef.current;
    videoTracks.forEach((track) => {
      track.enabled = next;
    });
    previewCamOnRef.current = next;
    setPreviewCamOn(next);
  }, []);

  const joinMeeting = useCallback(
    (event) => {
      event.preventDefault();
      if (joining) return;
      // A failed camera or microphone: not until fixed or chosen on the gate.
      if (mediaBlock.length > 0 && !joinAnywayRef.current) return;

      // PIN rooms identify each side by role (Doctor/Patient), not a typed
      // name — the server never uses guestName for them (see
      // roleDisplayName server-side) — so there's nothing to validate here.
      if (!hasPin) {
        const trimmedName = guestName.trim().slice(0, 60);
        if (!trimmedName) {
          // Previously a blank/whitespace name silently became "Guest" with no
          // feedback — ask for one (they can still type "Guest" explicitly).
          setNameError(
            'Please enter your name so the other participant knows who joined (or type "Guest").',
          );
          setGuestName("");
          nameInputRef.current?.focus();
          return;
        }
        setGuestName(trimmedName);
        try {
          localStorage.setItem(NAME_STORAGE_KEY, trimmedName);
        } catch {
          // Storage unavailable — non-fatal, just won't be remembered next time.
        }
      }

      setNameError("");
      setJoining(true);
      // Carry the pre-join choices into the call, refs included so
      // setupPeerConnection reads the right value without waiting for a
      // re-render.
      micOnRef.current = previewMicOn;
      camOnRef.current = previewCamOn;
      setMicOn(previewMicOn);
      setCamOn(previewCamOn);
      joinedRef.current = true;
      setStage("call");
    },
    [joining, guestName, previewMicOn, previewCamOn, hasPin, mediaBlock],
  );

  // Own state (off vs blocked) and the other person's, for tiles and tags.
  const selfMedia = localMediaState({
    micMissing: localAudioMissing,
    camMissing: localVideoMissing,
    micOn,
    camOn,
  });
  const selfName = (hasPin && role ? (role === "doctor" ? "Doctor" : "Patient") : guestName) || "You";
  const peerMedia = peerMediaState(peerMediaMsg);
  const peerRoleName = role === "doctor" ? "patient" : role === "patient" ? "doctor" : "";

  // After the permission banner's "Reload": the PIN session and guest id are in
  // localStorage, so we land on the join screen; press Join once, automatically.
  const autoJoinTriedRef = useRef(false);
  const joinMeetingRef = useRef(null);
  joinMeetingRef.current = joinMeeting;
  useEffect(() => {
    if (!INCALL_PERMISSION_HELP_ENABLED || stage !== "prejoin" || autoJoinTriedRef.current) return undefined;
    autoJoinTriedRef.current = true;
    if (!consumeAutoJoin(window.sessionStorage, roomId)) return undefined;
    window.setTimeout(() => {
      if (stageRef.current === "prejoin") joinMeetingRef.current?.({ preventDefault() {} });
    }, 400);
    return undefined;
  }, [stage, roomId]);

  // Side effect (enabling/disabling the track) is kept out of the setState
  // updater; state is derived from a ref so rapid toggles stay consistent.
  // Tells the peer our current mic/camera on-off state — see peerMicOff/
  // peerCamOff's badges. Emitted on toggle, right after joining, and
  // re-announced whenever the peer (re)joins (see handlePeerJoined) so a
  // late joiner or a peer that reconnected isn't left assuming stale state.
  // A socket.io server that hasn't deployed the direct-media-state handler
  // yet just never relays this — this side's own UI is unaffected either
  // way, it only ever reads what the PEER announces.
  //
  // The server accepts at most 5 of these per second per socket and drops the
  // rest ("rate_limited"). Allowing a blocked mic/camera fires several in a
  // burst (each missing kind clears, the tracks are re-published), and if the
  // LAST one is dropped the other side keeps showing "blocked" for the rest of
  // the call. So at most one goes out per MEDIA_STATE_MIN_GAP_MS; a call inside
  // that gap schedules one trailing send, which reads the refs when it fires
  // and so always carries the newest state.
  const sendMediaStateNow = useCallback(() => {
    if (!socket.connected) return;
    mediaStateLastSentAtRef.current = Date.now();
    directGate.send("direct-media-state", {
      roomId,
      // With the permission help on, a mic/camera that was never granted counts
      // as off for the other side too (micOn stays true when no track exists).
      isMicOff: !micOnRef.current || (INCALL_PERMISSION_HELP_ENABLED && localMissingRef.current.audio),
      ...videoStateMessage({
        userOff: !camOnRef.current || (INCALL_PERMISSION_HELP_ENABLED && localMissingRef.current.video),
        stopped: cameraStoppedRef.current,
        paused: outgoingPausedRef.current,
      }),
      // Why: "blocked" (no device access) is told apart from "turned off".
      ...(INCALL_PERMISSION_HELP_ENABLED
        ? (({ micBlocked, cameraBlocked }) => ({ micBlocked, cameraBlocked }))(
            mediaStatePayload({
              micMissing: localMissingRef.current.audio,
              camMissing: localMissingRef.current.video,
              micOn: micOnRef.current,
              camOn: camOnRef.current,
            }),
          )
        : {}),
    });
  }, [roomId, directGate]);

  const announceMediaState = useCallback(() => {
    if (mediaStateTimerRef.current) return; // the trailing send reads the newest state
    const wait = mediaStateLastSentAtRef.current + MEDIA_STATE_MIN_GAP_MS - Date.now();
    if (wait <= 0) {
      sendMediaStateNow();
      return;
    }
    mediaStateTimerRef.current = window.setTimeout(() => {
      mediaStateTimerRef.current = null;
      if (mountedRef.current) sendMediaStateNow();
    }, wait);
  }, [sendMediaStateNow]);

  useEffect(
    () => () => {
      if (mediaStateTimerRef.current) window.clearTimeout(mediaStateTimerRef.current);
      mediaStateTimerRef.current = null;
    },
    [],
  );

  // BLOCKED_BADGE: while our mic or camera is blocked, tell the peer again every
  // few seconds, so a message lost in a reconnect (or reset by their rejoin)
  // cannot leave them without the badge.
  useEffect(() => {
    if (!BLOCKED_BADGE_ENABLED || !INCALL_PERMISSION_HELP_ENABLED || stage !== "call" || !peerPresent) return undefined;
    if (!localAudioMissing && !localVideoMissing) return undefined;
    const timer = window.setInterval(() => announceMediaState(), BLOCKED_STATE_RESEND_MS);
    return () => window.clearInterval(timer);
  }, [localAudioMissing, localVideoMissing, stage, peerPresent, announceMediaState]);

  // Tell the peer again when a blocked mic/camera gets fixed (or breaks).
  useEffect(() => {
    localMissingRef.current = { audio: localAudioMissing, video: localVideoMissing };
    if (INCALL_PERMISSION_HELP_ENABLED && stage === "call") announceMediaState();
  }, [localAudioMissing, localVideoMissing, stage, announceMediaState]);

  const toggleMic = useCallback(() => {
    const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
    // Nothing to toggle if the mic was never granted / captured — leave the
    // button showing "muted" rather than flipping to a misleading "live".
    if (audioTracks.length === 0) return;
    const next = !micOnRef.current;
    audioTracks.forEach((track) => {
      track.enabled = next;
    });
    micOnRef.current = next;
    setMicOn(next);
    announceMediaState();
  }, [announceMediaState]);

  const toggleCam = useCallback(() => {
    const videoTracks = localStreamRef.current?.getVideoTracks() ?? [];
    if (videoTracks.length === 0) return;
    const next = !camOnRef.current;
    videoTracks.forEach((track) => {
      track.enabled = next;
    });
    camOnRef.current = next;
    setCamOn(next);
    announceMediaState();
  }, [announceMediaState]);

  // Re-attempt getUserMedia mid-call and publish whatever new tracks it
  // returns onto the live connection — for a guest who joined with the mic
  // (or camera) denied / busy and has since granted access or freed the
  // device, so they don't have to leave and rejoin. replaceTrack on an
  // existing sender needs no renegotiation; addTrack for a kind we weren't
  // sending triggers the normal onnegotiationneeded path.
  const flushPendingProvidedStream = () => {
    const stream = pendingProvidedStreamRef.current;
    if (!stream) return;
    pendingProvidedStreamRef.current = null;
    window.setTimeout(() => {
      if (mountedRef.current) void retryInCallMediaRef.current?.(stream);
    }, 0);
  };

  const retryInCallMedia = useCallback(async (providedStream) => {
    if (retryingInCallMediaRef.current && providedStream && typeof providedStream.getTracks === "function") {
      pendingProvidedStreamRef.current = providedStream;
      return;
    }
    const pc = pcRef.current;
    if (INCALL_PERMISSION_HELP_ENABLED && !pc && stageRef.current === "call" && !retryingInCallMediaRef.current) {
      // Allowed before the connection exists (the other person is still joining):
      // keep the new media; the connection picks it up when it is built.
      retryingInCallMediaRef.current = true;
      setRetryingInCallMedia(true);
      try {
        const live = (kind) =>
          Boolean(localStreamRef.current?.getTracks().some((t) => t.kind === kind && t.readyState === "live"));
        const need = { audio: !live("audio"), video: !live("video") };
        const fresh =
          providedStream && typeof providedStream.getTracks === "function"
            ? providedStream
            : need.audio || need.video
              ? await getMissingMediaStream(need)
              : null;
        if (fresh && mountedRef.current && !pcRef.current) {
          const base = localStreamRef.current || new MediaStream();
          for (const track of fresh.getTracks()) {
            if (!live(track.kind)) {
              if (track.kind === "audio") {
                micOnRef.current = true;
                setMicOn(true);
              } else {
                camOnRef.current = true;
                setCamOn(true);
              }
            }
            track.enabled = track.kind === "audio" ? micOnRef.current : camOnRef.current;
            base.getTracks().filter((t) => t.kind === track.kind).forEach((old) => {
              old.stop();
              base.removeTrack(old);
            });
            base.addTrack(track);
          }
          localStreamRef.current = base;
          setLocalAudioMissing(base.getAudioTracks().length === 0);
          setLocalVideoMissing(base.getVideoTracks().length === 0);
          assignStreams(isSwappedRef.current);
          setupMutedReminderMeter(base);
        } else if (fresh) {
          fresh.getTracks().forEach((t) => t.stop());
        }
      } catch (err) {
        console.warn("[direct-video-call] early media retry failed:", err?.message || err);
      } finally {
        retryingInCallMediaRef.current = false;
        if (mountedRef.current) setRetryingInCallMedia(false);
        flushPendingProvidedStream();
      }
      return;
    }
    if (!pc || pc.signalingState === "closed" || retryingInCallMediaRef.current) return;
    retryingInCallMediaRef.current = true;
    setRetryingInCallMedia(true);
    try {
      const liveKind = (kind) =>
        Boolean(localStreamRef.current?.getTracks().some((t) => t.kind === kind && t.readyState === "live"));
      const need = { audio: !liveKind("audio"), video: !liveKind("video") };
      // A stream handed over by the browser's <usermedia> button is used as it is.
      const pendingMedia =
        providedStream && typeof providedStream.getTracks === "function"
          ? Promise.resolve(providedStream)
          : INCALL_PERMISSION_HELP_ENABLED && (need.audio || need.video)
            ? getMissingMediaStream(need)
            : getCallMediaStream();
      const timedOut = await mediaAcquireTimedOut(pendingMedia, RETRY_MEDIA_TIMEOUT_MS);
      if (timedOut) {
        const role = isInitiatorRef.current ? "initiator" : "guest";
        retryDebugLog(role, roomId, "retryInCallMedia:timed_out", {
          timeoutMs: RETRY_MEDIA_TIMEOUT_MS,
        });
        // Don't cancel the underlying getUserMedia — a late-arriving stream
        // would otherwise leak an unstoppable track — just stop waiting on
        // it and let the user retry again.
        pendingMedia
          .then((stream) => stream.getTracks().forEach((track) => track.stop()))
          .catch(() => {});
        throw new Error("Camera/microphone access is taking too long. Check permissions and try again.");
      }
      const fresh = await pendingMedia;
      if (!mountedRef.current || pcRef.current !== pc || pc.signalingState === "closed") {
        fresh.getTracks().forEach((track) => track.stop());
        return;
      }
      const base = localStreamRef.current || new MediaStream();
      for (const track of fresh.getTracks()) {
        // A device that was missing (blocked) and has just arrived starts ON: the
        // join screen had set it to "off" because there was nothing to turn on.
        if (
          INCALL_PERMISSION_HELP_ENABLED &&
          !base.getTracks().some((t) => t.kind === track.kind && t.readyState === "live")
        ) {
          if (track.kind === "audio") {
            micOnRef.current = true;
            setMicOn(true);
          } else {
            camOnRef.current = true;
            setCamOn(true);
          }
        }
        track.enabled = track.kind === "audio" ? micOnRef.current : camOnRef.current;
        if (INCALL_PERMISSION_HELP_ENABLED) {
          // Works whether the call began with no sender of this kind (blocked at
          // join), an idle receive-only transceiver, or a sender to replace.
          const previousTracks = base.getTracks().filter((t) => t.kind === track.kind && t !== track);
          try {
            const result = await publishLocalTrack(pc, track, base);
            retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "retryInCallMedia:published", {
              kind: track.kind,
              ...result,
            });
            if (result.needsNegotiation) {
              // The browser fires negotiationneeded by itself; if that was missed
              // (we were mid-handshake) nudge it until the new track is really sent.
              [1500, 4000, 8000].forEach((delay) =>
                window.setTimeout(() => {
                  if (!mountedRef.current || pcRef.current !== pc || pc.signalingState !== "stable") return;
                  const unsent = pc
                    .getTransceivers()
                    .some(
                      (t) =>
                        t.sender?.track?.readyState === "live" &&
                        t.currentDirection !== "sendrecv" &&
                        t.currentDirection !== "sendonly",
                    );
                  if (unsent) pc.onnegotiationneeded?.();
                }, delay),
              );
            }
          } catch (err) {
            console.warn("[direct-video-call] publishing the new track failed", err);
          }
          previousTracks.forEach((previous) => {
            previous.stop();
            base.removeTrack(previous);
          });
          if (!base.getTrackById(track.id)) base.addTrack(track);
          continue;
        }
        const sender = pc
          .getSenders()
          .find((s) => s.track && s.track.kind === track.kind);
        if (sender) {
          const previous = sender.track;
          sender.replaceTrack(track).catch((err) =>
            console.warn("[direct-video-call] replaceTrack during retry failed", err),
          );
          if (previous && previous !== track) {
            previous.stop();
            base.removeTrack(previous);
          }
        } else {
          pc.addTrack(track, base);
        }
        if (!base.getTrackById(track.id)) base.addTrack(track);
      }
      localStreamRef.current = base;
      setLocalAudioMissing(base.getAudioTracks().length === 0);
      setLocalVideoMissing(base.getVideoTracks().length === 0);
      assignStreams(isSwappedRef.current);
      // The old audio track (if any) that setupMutedReminderMeter's clone
      // was tracking may have just been replaced/stopped above — rebuild
      // the meter off whichever track is actually live now.
      setupMutedReminderMeter(base);
    } catch (err) {
      console.warn(
        "[direct-video-call] in-call media retry failed:",
        err?.message || err,
      );
      // Best-effort context for the Problems box — only for the two causes
      // that are actually distinguishable from the browser's own error name;
      // anything else (including the timeout branch above) stays unreported
      // rather than guessed.
      const problemReason =
        err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError"
          ? "permission_denied"
          : err?.name === "NotReadableError" || err?.name === "TrackStartError"
            ? "device_busy"
            : "";
      if (problemReason && socket.connected) {
        socket.emit("direct-call-problem", { roomId, reason: problemReason });
      }
    } finally {
      retryingInCallMediaRef.current = false;
      if (mountedRef.current) setRetryingInCallMedia(false);
      flushPendingProvidedStream();
    }
  }, [assignStreams, roomId, setupMutedReminderMeter]);

  // Local camera/mic that ENDS mid-call (device unplugged, Bluetooth headset
  // dropped, tab backgrounded and the OS reclaimed the camera, permission
  // revoked): re-acquire and replaceTrack onto the existing senders - the same
  // path as the in-call "Retry" button. Checked on a 2s poll plus devicechange
  // and tab-visible so detection is fast even where "ended" never fires.
  const retryInCallMediaRef = useRef(null);
  retryInCallMediaRef.current = retryInCallMedia;
  useEffect(() => {
    if (stage !== "call") return undefined;
    const recovery = createLocalMediaRecovery({
      hasProblem: () => hasEndedTrack(localStreamRef.current),
      recover: () => retryInCallMediaRef.current?.(),
      isActive: () =>
        mountedRef.current &&
        stageRef.current === "call" &&
        Boolean(pcRef.current) &&
        pcRef.current.signalingState !== "closed",
      onState: setMediaRecovery,
      log: (event, details) => console.info(`[direct-video-call] ${event}`, details),
    });
    localMediaRecoveryRef.current = recovery;
    const poll = window.setInterval(() => recovery.check("poll"), 2000);
    const onDeviceChange = () => recovery.check("devicechange", { force: true });
    const onVisible = () => {
      if (document.visibilityState === "visible") recovery.check("visible", { force: true });
    };
    navigator.mediaDevices?.addEventListener?.("devicechange", onDeviceChange);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(poll);
      navigator.mediaDevices?.removeEventListener?.("devicechange", onDeviceChange);
      document.removeEventListener("visibilitychange", onVisible);
      localMediaRecoveryRef.current = null;
    };
  }, [stage]);

  // Weak network: a smaller outgoing picture.
  const mediaHealth = useMediaHealth({
    enabled: MEDIA_HEALTH_ENABLED,
    active: stage === "call",
    getStream: () => localStreamRef.current,
    camWanted: () => camOnRef.current,
    cameraError: (stream) => Boolean(deviceErrorsOf(stream)?.video),
    report: (media) => directGate.send("direct-media-health", { roomId, media }, { many: true }),
    onCameraStopped: (stopped) => {
      cameraStoppedRef.current = stopped;
      announceMediaState();
    },
  });

  const adaptiveVideo = useAdaptiveVideo({
    enabled: ADAPTIVE_VIDEO_ENABLED,
    videoPause: VIDEO_PAUSE_ENABLED,
    pcRef,
    full: FULL_CAMERA_TUNING,
    onPausedChange: (value) => {
      outgoingPausedRef.current = value;
      announceMediaState();
    },
  });

  const toggleSwap = useCallback(() => {
    const next = !isSwappedRef.current;
    // Update the ref synchronously (as toggleMic/toggleCam do) so a rapid
    // double-tap resolves to the right end state, and re-point the
    // <video>/<audio> sinks now rather than from inside a setState updater.
    isSwappedRef.current = next;
    setIsSwapped(next);
    assignStreams(next);
  }, [assignStreams]);

  const toggleSelfView = useCallback(() => {
    setIsSelfViewMinimized((prev) => !prev);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const pageEl = pageRef.current;
    if (!pageEl) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (pageEl.requestFullscreen) {
        await pageEl.requestFullscreen();
      }
    } catch (err) {
      console.error("[direct-video-call] Fullscreen toggle failed:", err);
    }
  }, []);

  const leaveCall = useCallback(() => {
    setLeaveConfirmOpen(false);
    aloneTimer.cancel();
    cleanupCall();
    setStage("ended");
  }, [cleanupCall, aloneTimer]);

  // Alone too long after the doctor left: the final "Consultation ended".
  const endAloneHandler = () => {
    setLeaveConfirmOpen(false);
    cleanupCall();
    setEndedReason("alone");
    setStage("ended");
  };

  // "Still trying" notice (observational only - never touches recovery).
  // Held back only while a join retry / manual Retry is in progress (those have
  // their own notices). While it shows it replaces the older "Reconnection is
  // taking longer than expected" banner (one at a time).
  const slowConnectSuppressedRef = useRef(false);
  slowConnectSuppressedRef.current = Boolean(manualReconnecting || joinRetryPhase);
  const slowConnect = useSlowConnectNotice(() => {
    const pc = pcRef.current;
    return {
      joined: joinedOnceRef.current || hasConnectedOnceRef.current,
      peerPresent: peerPresentRef.current,
      connected: Boolean(
        pc &&
          (pc.connectionState === "connected" ||
            pc.iceConnectionState === "connected" ||
            pc.iceConnectionState === "completed"),
      ),
      suppressed: slowConnectSuppressedRef.current,
    };
  });

  // Every path that would drop the call — the "Leave Call" button, a mobile
  // back-swipe/gesture, the hardware back button — routes through here so the
  // user gets one confirmation instead of the call ending silently.
  const requestLeave = useCallback(() => {
    setLeaveConfirmOpen(true);
  }, []);

  const cancelLeave = useCallback(() => {
    setLeaveConfirmOpen(false);
  }, []);

  // ── Intercept back navigation / tab close while in the call ──────────────
  // The appointment VideoCall screen already guards this; the Direct call
  // screen previously did not, so a back-swipe on mobile (a common way to
  // dismiss a panel) unmounted the page and ended the call with no warning.
  useEffect(() => {
    if (stage !== "call") return;

    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => {
      // Re-push so a second back press is needed to actually leave, and
      // surface the confirmation.
      window.history.pushState(null, "", window.location.href);
      setLeaveConfirmOpen(true);
    };
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [stage]);

  // Manual escape hatch when automatic ICE-restart recovery is taking too
  // long: tears down and rebuilds just the RTCPeerConnection (not the
  // socket room membership, which the existing connect/join flow already
  // owns) and lets renegotiation happen the same way it does on first
  // connect. Mirrors VideoCall.jsx's forceReconnect.
  const forceReconnect = useCallback(() => {
    if (reconnectInProgressRef.current) return;
    const step = retryRejoin.tap({ connected: socket.connected, gateOpen: directGate.isOpen() });
    if (step === "ignore") return;
    if (step === "rejoin") {
      joinDenyAttemptRef.current = 0;
      setJoinRetryPhase("retrying");
      rejoinRoomRef.current();
      return;
    }
    // Not while the join is still being confirmed (a reconnect or rejoin is
    // pending), and not again within 10 s of the last tap.
    if (socket.connected && !directGate.isOpen()) return;
    if (Date.now() - lastRetryTapAtRef.current < MANUAL_RETRY_GUARD_MS) return;
    lastRetryTapAtRef.current = Date.now();
    // TEMPORARY (RETRY_DEBUG)
    retryDebugLog(isInitiatorRef.current ? "initiator" : "guest", roomId, "forceReconnect:TAPPED", {
      pcConnectionState: pcRef.current?.connectionState ?? null,
      pcIceConnectionState: pcRef.current?.iceConnectionState ?? null,
    });
    reconnectInProgressRef.current = true;
    setManualReconnecting(true);
    setReconnectStalled(false);
    clearTimeout(reconnectStallTimerRef.current);
    reconnectStallTimerRef.current = null;
    // Re-fetch ICE servers so the rebuilt connection gets fresh TURN
    // credentials — the ones from page load may have expired on a long call,
    // and a transient /ice-servers failure at load may since have cleared.
    iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);
    setCallStatus("connecting");

    // Keep a safety net under the forced rebuild: if this attempt also
    // stalls, the watchdog kicks ICE recovery and the stall banner comes
    // back rather than the user staring at a silent "connecting" again.
    armConnectWatchdogsRef.current();

    // Held (button disabled, banner kept up showing "Reconnecting…") until
    // the rebuilt connection is healthy (handleConnectedState calls
    // releaseManualReconnectGuard) or 5s pass, whichever comes first — NOT
    // merely until the rebuild call returns, which is well before the new
    // connection actually works.
    manualReconnectCooldownTimerRef.current = window.setTimeout(releaseManualReconnectGuard, MANUAL_RETRY_GUARD_MS);

    if (socket.connected) {
      // Recorded server-side only. Never queued: a retry that waited for a
      // rejoin would be recorded long after the tap. Not sent while not in the room.
      if (directGate.isOpen()) socket.emit("direct-manual-retry", { roomId });
      // The actual teardown/rebuild is delegated to requestPcRebuild
      // (manual: true) — it bypasses the automatic-rebuild rate limit and,
      // if an automatic rebuild happens to already be in flight, preempts
      // it rather than coalescing, since a person tapping Retry is explicit
      // intent that should always take effect. Also clears
      // iceRestartTimerRef/connectionFailTimerRef/iceRecoveryAttemptsRef as
      // part of its own teardown, so those don't need repeating here.
      void requestPcRebuildRef.current("manual_retry", { manual: true });
    } else {
      socket.connect();
      releaseManualReconnectGuard();
    }
  }, [roomId, directGate, releaseManualReconnectGuard, retryRejoin]);
  forceReconnectRef.current = forceReconnect;

  const sendChatMessage = useCallback(
    (event) => {
      event.preventDefault();
      if (chatSendCooldownTimerRef.current) return;
      const text = chatText.trim();
      if (!text) return;
      directGate.send("direct-room-message", { roomId, text }, { many: true });
      setMessages((prev) => [
        ...prev,
        {
          senderName: guestName || "You",
          text,
          createdAt: new Date().toISOString(),
          mine: true,
          _localKey: makeMessageKey(),
        },
      ]);
      setChatText("");
      setChatSendCoolingDown(true);
      chatSendCooldownTimerRef.current = window.setTimeout(() => {
        chatSendCooldownTimerRef.current = null;
        setChatSendCoolingDown(false);
      }, CHAT_SEND_COOLDOWN_MS);
    },
    [chatText, roomId, guestName, directGate],
  );

  useEffect(() => () => window.clearTimeout(chatSendCooldownTimerRef.current), []);

  // ── PiP drag ──────────────────────────────────────────────────────
  const handlePipPointerDown = useCallback((e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const rect = pipRef.current.getBoundingClientRect();
    dragRef.current = {
      active: true,
      ox: e.clientX - rect.left,
      oy: e.clientY - rect.top,
      ex: rect.left,
      ey: rect.top,
    };
    pipRef.current.setPointerCapture(e.pointerId);
  }, []);

  const handlePipPointerMove = useCallback((e) => {
    if (!dragRef.current.active) return;
    const { ox, oy } = dragRef.current;
    const pip = pipRef.current;
    const w = pip?.offsetWidth ?? 200;
    const h = pip?.offsetHeight ?? 140;
    const x = Math.max(8, Math.min(e.clientX - ox, window.innerWidth - w - 8));
    const y = Math.max(8, Math.min(e.clientY - oy, window.innerHeight - h - 8));
    setPipPos({ x, y });
  }, []);

  const handlePipPointerUp = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  // ── Render: terminal / setup states ────────────────────────────────────────
  if (stage === "checking") {
    return (
      <div className="hc-vc__gate">
        <div className="hc-vc__gate-spinner" />
        <p>Checking your meeting link...</p>
      </div>
    );
  }

  if (stage === "error") {
    return (
      <div className="hc-vc__gate">
        <div className="hc-vc__gate-icon">
          <FiAlertTriangle />
        </div>
        <h2>Can't join this meeting</h2>
        <p>{errorInfo?.msg}</p>
        {errorInfo?.code === "seat_taken_over" && (
          <button type="button" className="hc-vc__gate-btn" onClick={() => window.location.reload()}>
            Bring the call back to this device
          </button>
        )}
        <Link to="/" className="hc-vc__gate-btn">
          Return Home
        </Link>
      </div>
    );
  }

  if (stage === "ended" && PEER_LEFT_STATES_ENABLED && endedReason !== "left") {
    return (
      <ConsultationEndedScreen
        reason={endedReason === "closed" ? "admin" : "alone"}
        onRejoin={endedReason === "alone" ? () => window.location.reload() : null}
        onHome={() => window.location.assign("/")}
      />
    );
  }

  if (stage === "ended") {
    return (
      <div className="hc-vc__gate">
        <h2>Call ended</h2>
        <p>
          {endedReason === "closed"
            ? closedMsg || "This meeting was ended by the admin."
            : "You have left the meeting."}
        </p>
        <Link to="/" className="hc-vc__gate-btn">
          Return Home
        </Link>
      </div>
    );
  }

  if (stage === "pin") {
    return (
      <div className="dvcall-page dvcall-page--center">
        <div className="dvcall-pin-card">
          <h2>Enter your meeting PIN</h2>
          <p className="dvcall-pin-card__subtitle">
            Ask whoever shared this link for your 6-digit PIN. It decides whether you join as the
            Doctor or the Patient.
          </p>

          {pinConflictRole ? (
            <div className="dvcall-pin-conflict" role="alert">
              <FiAlertTriangle />
              <p>
                This PIN is already in use on another device or tab right now. If that's you on
                another device, you can disconnect it and join here instead.
              </p>
              <div className="dvcall-pin-conflict__actions">
                <button
                  type="button"
                  className="dvcall-btn-primary"
                  disabled={pinVerifying}
                  onClick={confirmTakeover}
                >
                  {pinVerifying && takingOver ? "Disconnecting other device…" : "Disconnect other device and join here"}
                </button>
                <button type="button" className="dvcall-btn-secondary" onClick={cancelTakeover}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <form className="dvcall-pin-form" onSubmit={submitPin}>
              <PinInput value={pinDigits} onChange={setPinDigits} disabled={pinVerifying || pinBlocked} />
              {pinError && (
                <p className="dvcall-prejoin-form__error" role="alert">
                  {pinError}
                </p>
              )}
              <button
                type="submit"
                className="dvcall-btn-primary"
                disabled={pinVerifying || pinBlocked || pinDigits.length !== 6}
              >
                {pinVerifying ? "Checking…" : "Continue"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (stage === "prejoin") {
    return (
      <div className="dvcall-page dvcall-page--center">
        <div className="dvcall-prejoin-card">
          <h2>Ready to join?</h2>
          {inAppBrowser.isInApp && !inAppBannerDismissed && (
            <div className="dvcall-inapp-banner" role="status">
              <button
                type="button"
                className="dvcall-inapp-banner__dismiss"
                aria-label="Dismiss"
                onClick={() => setInAppBannerDismissed(true)}
              >
                <FiX />
              </button>
              <p>
                For a better call, open this link in {isAndroidUserAgent() ? "Chrome" : "Safari"} instead
                of the {inAppBrowser.name} browser.
              </p>
              <div className="dvcall-inapp-banner__actions">
                {isAndroidUserAgent() &&
                  (() => {
                    const intentUrl = buildAndroidChromeIntentUrl(window.location.href);
                    return intentUrl ? (
                      <a className="dvcall-btn-secondary" href={intentUrl}>
                        Open in Chrome
                      </a>
                    ) : null;
                  })()}
                <button type="button" className="dvcall-btn-secondary" onClick={copyMeetingLink}>
                  {linkCopied ? "Copied!" : "Copy link"}
                </button>
              </div>
              {!isAndroidUserAgent() && (
                <p className="dvcall-inapp-banner__hint">
                  Paste the link into Safari to continue — iOS doesn&apos;t allow opening it there
                  automatically.
                </p>
              )}
            </div>
          )}
          {roomFullHint && (
            <p className="dvcall-prejoin-form__error" role="status">
              This meeting looks full (two participants already joined). You can
              still try — you&apos;ll be let back in if one of them is you.
            </p>
          )}
          <div className="dvcall-prejoin-preview">
            <video ref={previewVideoRef} autoPlay playsInline muted />
            {previewError && (
              <div className="dvcall-prejoin-preview__error">
                <FiAlertTriangle />
                <span>{previewError}</span>
              </div>
            )}
            <div className="dvcall-prejoin-preview__controls">
              <button
                type="button"
                className={`dvcall-ctrl ${!previewMicOn ? "dvcall-ctrl--off" : ""}`}
                onClick={togglePreviewMic}
              >
                {previewMicOn ? <FiMic /> : <FiMicOff />}
              </button>
              <button
                type="button"
                className={`dvcall-ctrl ${!previewCamOn ? "dvcall-ctrl--off" : ""}`}
                onClick={togglePreviewCam}
              >
                {previewCamOn ? <FiVideo /> : <FiVideoOff />}
              </button>
            </div>
          </div>

          {previewMicOn && (
            <div className="dvcall-mic-meter" aria-hidden="true">
              <div
                className="dvcall-mic-meter__fill"
                style={{ width: `${Math.round(previewMicLevel * 100)}%` }}
              />
            </div>
          )}

          {mediaBlock.length > 0 && !joinAnyway && (
            <MediaGate
              problems={mediaBlock}
              onContinue={() => {
                gateInfoRef.current = { ...gateInfoRef.current, choice: gateChoice(mediaBlock).choice };
                joinAnywayRef.current = true;
                setJoinAnyway(true);
                joinFormRef.current?.requestSubmit();
              }}
              onRetry={retryPreview}
              phoneHint={hasPin ? "Open this link on your phone and enter your PIN there." : "Open this link on your phone."}
            />
          )}

          {previewError && !(mediaBlock.length > 0 && !joinAnyway) && (
            <button type="button" className="dvcall-btn-secondary" onClick={retryPreview}>
              Retry Camera/Mic
            </button>
          )}

          {networkCheck.status !== "checking" && networkCheck.msg && (
            <p
              className={`dvcall-network-check dvcall-network-check--${networkCheck.status}`}
              role="status"
            >
              {networkCheck.msg}
            </p>
          )}

          {PRECALL_CHECK_ENABLED && (
            <PreCallCheck className="dvcall-precall" media={precallMedia} relay={precallRelay} />
          )}

          <form className="dvcall-prejoin-form" onSubmit={joinMeeting} ref={joinFormRef}>
            {hasPin ? (
              role && (
                <p className="dvcall-prejoin-role">
                  Joining as <strong>{roleLabel(role)}</strong>
                </p>
              )
            ) : (
              <input
                ref={nameInputRef}
                type="text"
                value={guestName}
                maxLength={60}
                placeholder="Your name"
                aria-label="Your name"
                aria-invalid={nameError ? "true" : undefined}
                onChange={(e) => {
                  setGuestName(e.target.value);
                  if (nameError) setNameError("");
                }}
                autoFocus
              />
            )}
            {nameError && (
              <p className="dvcall-prejoin-form__error" role="alert">
                {nameError}
              </p>
            )}
            <button
              type="submit"
              className="dvcall-btn-primary"
              disabled={joining || (mediaBlock.length > 0 && !joinAnyway)}
            >
              {joining ? "Joining…" : "Join now"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const connected = callStatus === "connected";
  // Where the other person's badges show: while connected, or (BLOCKED_BADGE)
  // whenever they are in the call - a blocked device often means no media yet.
  const peerTileShown = connected || (BLOCKED_BADGE_ENABLED && peerPresent);
  // The words shown while not connected: only waiting when nobody else is in the room.
  const waitingView = directWaitingView({ callStatus, peerPresent, hasPin, role, peerName });

  const pipStyle =
    pipPos.x !== null
      ? {
          position: "fixed",
          left: `${pipPos.x}px`,
          top: `${pipPos.y}px`,
          right: "auto",
          bottom: "auto",
        }
      : {};

  const fullBtn = (
    <button
      className={`hc-vc__btn ${isFullscreen ? "hc-vc__btn--active" : ""}`}
      onClick={toggleFullscreen}
      title={isFullscreen ? "Exit full screen" : "Full screen"}
    >
      <span className="hc-vc__btn-icon">{isFullscreen ? <FiMinimize /> : <FiMaximize />}</span>
      <span className="hc-vc__btn-label">{isFullscreen ? "Exit" : "Full"}</span>
    </button>
  );

  const hideBtn = (
    <button
      className={`hc-vc__btn ${isSelfViewMinimized ? "hc-vc__btn--active" : ""}`}
      onClick={toggleSelfView}
      title={isSelfViewMinimized ? "Show self view" : "Minimize self view"}
    >
      <span className="hc-vc__btn-icon">
        {isSelfViewMinimized ? <FiMaximize2 /> : <FiMinimize2 />}
      </span>
      <span className="hc-vc__btn-label">{isSelfViewMinimized ? "Show Me" : "Hide Me"}</span>
    </button>
  );

  return (
    <div className="hc-vc__page" ref={pageRef}>
      <RecordingNotice recording={isRecording} notice={role === "patient" && recordingNotice} />
      <div className="hc-vc__ctrlbar-meta">
        <div className="hc-vc__meta-left">
          <div className="hc-vc__logo-mark">
            <img decoding="async" src={HumancareLogo} alt="Humancare Connect" className="hc-vc__logo-img" />
          </div>
        </div>

        <div className="hc-vc__meta-party">
          <span className="hc-vc__meta-party-icon">
            <FiUser />
          </span>
          <div className="hc-vc__meta-party-text">
            <span className="hc-vc__infobar-label">Participant</span>
            <span className="hc-vc__infobar-name">{waitingView.peerLabel}</span>
          </div>
          {!INCALL_PERMISSION_HELP_ENABLED && connected && (peerMicOff || peerCamOff) && (
            <div className="hc-vc__peer-media-badges">
              {peerMicOff && (
                <span className="hc-vc__peer-media-badge">
                  <FiMicOff /> {peerName || "Guest"}&apos;s mic is off
                </span>
              )}
              {peerCamOff && (
                <span className="hc-vc__peer-media-badge">
                  <FiVideoOff /> {peerName || "Guest"}&apos;s camera is off
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {isOffline && (
        <div className="hc-vc__offline-banner">
          <FiAlertTriangle /> You're offline. Reconnecting once your internet is back.
        </div>
      )}

      {iceRelayWarning && !isOffline && (
        <div className="hc-vc__offline-banner hc-vc__relay-warning">
          <FiAlertTriangle /> Connection relay unavailable — this call may not
          connect on some networks.
        </div>
      )}

      <VpnHintNotice hint={vpnHint} onDismiss={dismissVpnHint} />

      {showMutedToast && (
        <div className="dvcall-muted-toast" role="status">
          <FiMicOff /> You&apos;re muted
        </div>
      )}

      <div className={`hc-vc__body ${chatOpen ? "hc-vc__body--chat" : ""}`}>
        <div className="hc-vc__stage">
          <div className="hc-vc__main-wrap">
            <video
              ref={setMainVideoRef}
              autoPlay
              playsInline
              muted
              className={`hc-vc__main-video${isSwapped ? " hc-vc__video--local" : ""}${isMainVideoPortrait ? " hc-vc__main-video--portrait" : ""}`}
            />

            {INCALL_PERMISSION_HELP_ENABLED && peerTileShown && camHidden(peerMedia.cam) && !isSwapped && (
              <TileCover variant="peer" name={peerName} />
            )}
            {INCALL_PERMISSION_HELP_ENABLED && camHidden(selfMedia.cam) && isSwapped && (
              <TileCover variant={selfMedia.cam === "blocked" ? "self-blocked" : "self-off"} name={selfName} />
            )}
            {INCALL_PERMISSION_HELP_ENABLED && peerTileShown && (
              <PeerMediaStatus mic={peerMedia.mic} cam={peerMedia.cam} peerRole={peerRoleName} />
            )}

            {mediaHealth.problem && (
              <div className="hc-vc__reconnect-stalled-notice" role="status">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>{cameraNotice(mediaHealth.problem, { micShownElsewhere: INCALL_PERMISSION_HELP_ENABLED && localAudioMissing })}</span>
                <button
                  type="button"
                  className="hc-vc__rx-btn-primary"
                  disabled={retryingInCallMedia}
                  onClick={retryInCallMedia}
                >
                  {retryingInCallMedia ? "Retrying…" : "Retry"}
                </button>
              </div>
            )}

            {restarting && (
              <div className="hc-vc__reconnect-stalled-notice" role="status">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>Server restarting, your call continues.</span>
              </div>
            )}

            {peerCameraStopped && (
              <div className="hc-vc__reconnect-stalled-notice" role="status">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>Their camera stopped.</span>
              </div>
            )}

            {mediaRecovery && !mediaHealth.problem && (
              <div className="hc-vc__reconnect-stalled-notice">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>
                  {mediaRecovery.phase === "failed"
                    ? "Your camera or microphone stopped and could not be restored."
                    : "Your camera or microphone stopped - reconnecting it\u2026"}
                </span>
                {mediaRecovery.phase === "failed" && (
                  <button
                    type="button"
                    className="hc-vc__rx-btn-primary"
                    onClick={() => localMediaRecoveryRef.current?.retryNow()}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {INCALL_PERMISSION_HELP_ENABLED && (
              <PermissionHelpBanner
                audioMissing={localAudioMissing}
                videoMissing={localVideoMissing}
                retry={retryInCallMedia}
                retrying={retryingInCallMedia}
                isStillMissing={() =>
                  (localStreamRef.current?.getAudioTracks().length ?? 0) === 0 ||
                  (localStreamRef.current?.getVideoTracks().length ?? 0) === 0
                }
                roomId={roomId}
                otherRole={role === "doctor" ? "patient" : role === "patient" ? "doctor" : ""}
                onVisibleChange={setPermHelpVisible}
              />
            )}

            {localAudioMissing && !(INCALL_PERMISSION_HELP_ENABLED && permHelpVisible) && (
              <div className="hc-vc__local-audio-notice">
                <FiMicOff />
                <span>
                  Your microphone isn&apos;t available — the other participant
                  can&apos;t hear you. Check permissions or close any app using
                  the mic.
                </span>
                <button
                  type="button"
                  className="hc-vc__local-audio-retry"
                  onClick={retryInCallMedia}
                  disabled={retryingInCallMedia}
                >
                  {retryingInCallMedia ? "Retrying…" : "Retry"}
                </button>
              </div>
            )}

            {!connected && (
              <div className="hc-vc__waiting">
                <div className="hc-vc__waiting-ring">
                  <div className="hc-vc__waiting-avatar-wrap">
                    <span className="hc-vc__waiting-icon">
                      <FiUser />
                    </span>
                  </div>
                </div>
                <p className="hc-vc__waiting-title">{waitingView.title}</p>
                <p className="hc-vc__waiting-sub">{waitingView.sub}</p>
              </div>
            )}

            {joinRetryPhase && (
              <div className="hc-vc__reconnect-stalled-notice">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>
                  {joinRetryPhase === "failed"
                    ? "Couldn't rejoin the call."
                    : "Reconnecting…"}
                </span>
                {joinRetryPhase === "failed" && (
                  <button
                    type="button"
                    className="hc-vc__rx-btn-primary"
                    onClick={() => {
                      joinDenyAttemptRef.current = 0;
                      setJoinRetryPhase("retrying");
                      rejoinRoomRef.current();
                    }}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* Also kept up while a manual Retry is being held
                (manualReconnecting): the tap itself clears reconnectStalled,
                which used to make the banner — and its "Reconnecting…"
                button — vanish the instant it was pressed. */}
            {(adaptiveVideo.weak || adaptiveVideo.paused || peerVideoPaused) && (
              <WeakNetworkNotice
                weak={adaptiveVideo.weak && camOn}
                paused={adaptiveVideo.paused && camOn}
                peerPaused={peerVideoPaused}
                onAudioOnly={adaptiveVideo.audioOnly}
                onVideoOn={adaptiveVideo.videoOn}
                onDismiss={adaptiveVideo.dismiss}
              />
            )}

            {adaptiveVideo.offerAudioOnly && camOn && (
              <AudioOnlyOffer
                onAccept={() => {
                  adaptiveVideo.dismiss();
                  toggleCam();
                }}
                onDismiss={adaptiveVideo.dismiss}
              />
            )}

            {remoteVideoState === "paused" && (
              <div className="hc-vc__reconnect-stalled-notice hc-vc__video-paused" role="status">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>Video paused - reconnecting</span>
              </div>
            )}
            {remoteVideoState === "waiting" && (
              <div className="hc-vc__reconnect-stalled-notice hc-vc__video-waiting" role="status">
                <span>{waitingForVideoText(peerRoleName)}</span>
              </div>
            )}

            {(reconnectStalled || manualReconnecting || (KEEP_LIVE_CALL_ENABLED && waitingForOldPeer)) && !slowConnect && (
              <div className="hc-vc__reconnect-stalled-notice">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>
                  {manualReconnecting
                    ? "Reconnecting to the call…"
                    : waitingForOldPeer
                      ? PEER_LEFT_STATES_ENABLED
                        ? peerAwayText({ peerRole: peerRoleName, how: "dropped" })
                        : "Waiting for the other person to reconnect…"
                      : reconnectStallCountRef.current >= MAX_RECONNECT_STALL_RETRIES
                        ? "Still unable to reconnect. You can keep trying or end the call."
                        : "Reconnection is taking longer than expected."}
                </span>
                {(reconnectStalled || manualReconnecting) && (
                  <button
                    type="button"
                    className="hc-vc__rx-btn-primary"
                    onClick={forceReconnect}
                    disabled={manualReconnecting || joinRetryPhase === "retrying"}
                  >
                    {manualReconnecting ? "Reconnecting…" : "Retry"}
                  </button>
                )}
                {reconnectStallCountRef.current >= MAX_RECONNECT_STALL_RETRIES && (
                  <button type="button" className="hc-vc__rx-btn-ghost" onClick={leaveCall}>
                    End Call
                  </button>
                )}
              </div>
            )}

            {slowConnect && (
              <div className="hc-vc__reconnect-stalled-notice" role="status">
                <span>
                  <FiAlertTriangle />
                </span>
                <span>Connection is taking longer than usual. Still trying…</span>
                <button type="button" className="hc-vc__rx-btn-primary" onClick={forceReconnect}>
                  Retry
                </button>
                <button type="button" className="hc-vc__rx-btn-ghost" onClick={leaveCall}>
                  Leave
                </button>
              </div>
            )}

            {playbackBlocked && (
              <button
                type="button"
                className="hc-vc__playback-unblock"
                onClick={() => void playAssignedVideos("tap")}
              >
                Tap to resume audio/video
              </button>
            )}

            {peerLeftNotice && !connected && (
              <div className="hc-vc__peer-left-notice">
                <span>
                  <FiPhoneOff />
                </span>
                <span>
                  {PEER_LEFT_STATES_ENABLED
                    ? peerAwayText({ peerRole: peerRoleName, how: "left" })
                    : "The other participant left the meeting."}
                </span>
              </div>
            )}
            {PEER_LEFT_STATES_ENABLED && (
              <AlonePrompt
                secondsLeft={aloneSecondsLeft}
                onStay={aloneTimer.stillHere}
                onLeave={leaveCall}
              />
            )}
          </div>

          {!isSelfViewMinimized && (
            <div
              ref={pipRef}
              className={`hc-vc__pip ${!camOn && !isSwapped ? "hc-vc__pip--cam-off" : ""}`}
              style={pipStyle}
              onPointerDown={handlePipPointerDown}
              onPointerMove={handlePipPointerMove}
              onPointerUp={handlePipPointerUp}
            >
              <video
                ref={setPipVideoRef}
                autoPlay
                playsInline
                muted
                className={`hc-vc__pip-video${!isSwapped ? " hc-vc__video--local" : ""}${isPipVideoPortrait ? " hc-vc__pip-video--portrait" : ""}`}
              />

              {INCALL_PERMISSION_HELP_ENABLED && peerTileShown && camHidden(peerMedia.cam) && isSwapped && (
                <TileCover variant="peer" name={peerName} />
              )}
              {INCALL_PERMISSION_HELP_ENABLED && camHidden(selfMedia.cam) && !isSwapped && (
                <TileCover variant={selfMedia.cam === "blocked" ? "self-blocked" : "self-off"} name={selfName} />
              )}
              {!camOn && !isSwapped && !INCALL_PERMISSION_HELP_ENABLED && (
                <div className="hc-vc__pip-cam-off">
                  <span>
                    <FiVideoOff />
                  </span>
                </div>
              )}
              <button
                className="hc-vc__pip-min-btn"
                onClick={toggleSelfView}
                title="Minimize self view"
                aria-label="Minimize self view"
              >
                <FiMinimize2 />
              </button>

              <button
                className="hc-vc__pip-swap-btn"
                onClick={toggleSwap}
                title="Swap view"
                aria-label="Swap view"
              >
                <FiRefreshCw />
              </button>
            </div>
          )}

          {isSelfViewMinimized && (
            <button
              className="hc-vc__pip-restore-btn"
              onClick={toggleSelfView}
              title="Show self view"
              aria-label="Show self view"
            >
              <FiMaximize2 />
              <span>Self View</span>
            </button>
          )}

          {/* Remote audio output — always mounted, never inside a
              conditionally-rendered block. Both <video> elements are muted;
              the remote party's audio plays only through this element, so
              swapping views or hiding the self-view can't cut it. Kept
              rendered-but-invisible rather than display:none — some engines
              (older mobile Safari) won't start playback on a display:none
              media element. */}
          <audio
            ref={remoteAudioRef}
            autoPlay
            playsInline
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              opacity: 0,
              pointerEvents: "none",
            }}
          />
        </div>

        {chatOpen && (
          <div className="hc-vc__chat">
            <div className="hc-vc__chat-head">
              <div className="hc-vc__chat-head-left">
                <span className="hc-vc__chat-icon">
                  <FiMessageSquare />
                </span>
                <span className="hc-vc__chat-title">In-call Chat</span>
              </div>
              <button
                className="hc-vc__chat-close-btn"
                onClick={() => setChatOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <FiX />
              </button>
            </div>

            <div className="hc-vc__chat-body">
              {messages.length === 0 && (
                <div className="hc-vc__chat-empty">
                  <span>
                    <FiMessageSquare />
                  </span>
                  <p>No messages yet.</p>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={msg._localKey ?? i}
                  className={`hc-vc__msg ${msg.mine ? "hc-vc__msg--mine" : "hc-vc__msg--theirs"}`}
                >
                  {!msg.mine && <div className="hc-vc__msg-name">{msg.senderName}</div>}
                  <div className="hc-vc__msg-bubble">{msg.text}</div>
                  <div className="hc-vc__msg-time">{fmtTime(msg.createdAt)}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form className="hc-vc__chat-foot" onSubmit={sendChatMessage}>
              <input
                className="hc-vc__chat-input"
                type="text"
                placeholder="Type a message..."
                value={chatText}
                maxLength={2000}
                onChange={(e) => setChatText(e.target.value)}
                autoComplete="off"
              />
              <button
                className="hc-vc__chat-send"
                type="submit"
                disabled={!chatText.trim() || chatSendCoolingDown}
                title="Send"
                aria-label="Send message"
              >
                <FiSend />
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="hc-vc__ctrlbar">
        <div className="hc-vc__ctrlbar-inner">
          <button
            className={`hc-vc__btn ${!micOn ? "hc-vc__btn--danger" : ""}`}
            onClick={toggleMic}
            title={micOn ? "Mute microphone" : "Unmute"}
          >
            <span className="hc-vc__btn-icon">{micOn ? <FiMic /> : <FiMicOff />}</span>
            <span className="hc-vc__btn-label">{micOn ? "Mute" : "Unmute"}</span>
          </button>

          <button
            className={`hc-vc__btn ${!camOn ? "hc-vc__btn--danger" : ""}`}
            onClick={toggleCam}
            title={camOn ? "Turn camera off" : "Turn camera on"}
          >
            <span className="hc-vc__btn-icon">{camOn ? <FiVideo /> : <FiVideoOff />}</span>
            <span className="hc-vc__btn-label">{camOn ? "Cam Off" : "Cam On"}</span>
          </button>

          {connected && (
            <div className="hc-vc__timer">
              <FiClock />
              <span>{fmtDuration(duration)}</span>
            </div>
          )}
          {!mobileControls && fullBtn}

          {!mobileControls && hideBtn}

          <button
            className={`hc-vc__btn ${chatOpen ? "hc-vc__btn--chat-on" : ""}`}
            onClick={() => setChatOpen((v) => !v)}
            title="Chat"
          >
            <span className="hc-vc__btn-icon">
              <FiMessageSquare />
            </span>
            <span className="hc-vc__btn-label">Chat</span>
          </button>

          <button
            className="hc-vc__btn hc-vc__btn--end"
            onClick={requestLeave}
            title="Leave call"
          >
            <span className="hc-vc__btn-icon">
              <FiPhoneOff />
            </span>
            <span className="hc-vc__btn-label">Leave Call</span>
          </button>

          {mobileControls && (
            <CallMoreMenu>
              {fullBtn}
              {hideBtn}
            </CallMoreMenu>
          )}
        </div>
      </div>

      {leaveConfirmOpen && (
        <div className="hc-vc__confirm-overlay" onClick={cancelLeave}>
          <div
            className="hc-vc__confirm-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dvcall-leave-title"
          >
            <div className="hc-vc__confirm-icon">⚠</div>
            <h3 className="hc-vc__confirm-title" id="dvcall-leave-title">
              Leave this meeting?
            </h3>
            <p className="hc-vc__confirm-text">
              You'll be disconnected from the call. You can rejoin with the same
              link while the meeting is still active.
            </p>
            <div className="hc-vc__confirm-actions">
              <button
                type="button"
                className="hc-vc__confirm-btn"
                onClick={cancelLeave}
                autoFocus
              >
                Stay
              </button>
              <button
                type="button"
                className="hc-vc__confirm-btn hc-vc__confirm-btn--danger"
                onClick={leaveCall}
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
