// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). Camera, microphone, screen and sender helpers of the appointment call.
import createLogger from "../../../utils/logger";
import { watchMediaRequest } from "../../../utils/mediaHealth";
import { deviceErrorsOf, recordDeviceErrors } from "../../../utils/mediaErrors";
import { noteMediaRequest, reviveCameraAfterMicDenial } from "../../../utils/permissionHelp";
import { INCALL_PERMISSION_HELP_ENABLED, MEDIA_HEALTH_ENABLED } from "../appointment/constants.js";

const logger = createLogger("video-call");

export const MEDIA_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    channelCount: { ideal: 2 },
    sampleRate: { ideal: 48000 },
    sampleSize: { ideal: 16 },
  },
  video: {
    width: { ideal: 1280, max: 1920 },
    height: { ideal: 720, max: 1080 },
    frameRate: { ideal: 30, max: 30 },
    facingMode: "user",
  },
};

export const mediaErrorMessage = (err) => {
  if (!navigator.mediaDevices?.getUserMedia) {
    return "Your browser blocked camera/microphone access because this page isn't loaded over a secure (HTTPS) connection.";
  }
  switch (err?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Camera/microphone permission was denied. Click the camera icon in the address bar and allow access, then retry.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera or microphone was found on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "Your camera or microphone is already in use by another app. Close it and retry.";
    default:
      return "Camera or microphone access failed. Check browser permissions and reload.";
  }
};

// getDisplayMedia failures were previously collapsed into one generic
// message regardless of cause. NotAllowedError/AbortError both mean "the
// user dismissed the picker" (browsers differ on which they throw) and are
// handled separately at the call site — this only needs to cover genuine
// runtime failures.
export const screenShareErrorMessage = (err) => {
  switch (err?.name) {
    case "NotReadableError":
    case "TrackStartError":
      return "Your screen could not be captured — another app may be blocking screen capture. Close it and try again.";
    case "NotFoundError":
      return "No screen or window was available to share.";
    case "TypeError":
      return "Screen sharing isn't supported with the current browser configuration.";
    default:
      return "Screen sharing could not be started on this device.";
  }
};

// Every camera/mic request is also noted for the call report (media health).
export const getConsultationMediaStream = () => {
  const request = requestConsultationMediaStream();
  if (INCALL_PERMISSION_HELP_ENABLED) noteMediaRequest(request, deviceErrorsOf);
  return MEDIA_HEALTH_ENABLED ? watchMediaRequest(request, deviceErrorsOf) : request;
};

// In-call retry with the permission help on: only what is missing.
export const getMissingConsultationStream = (need) => {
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
};

const requestConsultationMediaStream = async () => {
  try {
    return await navigator.mediaDevices.getUserMedia(MEDIA_CONSTRAINTS);
  } catch (firstErr) {
    logger.warn(
      "High-quality media failed, trying basic constraints:",
      firstErr.name,
    );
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
      logger.warn(
        "Basic video+audio failed, trying separate devices:",
        secondErr.name,
      );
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
        logger.warn("Video-only media failed:", videoErr.name);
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
        logger.warn("Audio-only media failed:", audioErr.name);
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
};

export const getDeviceCheckSummary = async () => {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return {
      camera: "unknown",
      microphone: "unknown",
      speaker: "unknown",
      labelsAvailable: false,
    };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return {
      camera: devices.some((device) => device.kind === "videoinput")
        ? "available"
        : "missing",
      microphone: devices.some((device) => device.kind === "audioinput")
        ? "available"
        : "missing",
      speaker: devices.some((device) => device.kind === "audiooutput")
        ? "available"
        : "unknown",
      labelsAvailable: devices.some((device) => Boolean(device.label)),
    };
  } catch {
    return {
      camera: "unknown",
      microphone: "unknown",
      speaker: "unknown",
      labelsAvailable: false,
    };
  }
};

export const canUseScreenShare = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.mediaDevices?.getDisplayMedia);

export const isIPhoneSafari = () =>
  typeof navigator !== "undefined" &&
  /iPhone|iPod/.test(navigator.userAgent || "") &&
  /Safari/.test(navigator.userAgent || "") &&
  !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent || "");

export const playVideoElement = async (videoEl) => {
  if (!videoEl) return true;
  try {
    const playResult = videoEl.play?.();
    if (playResult && typeof playResult.then === "function") {
      await playResult;
    }
    return true;
  } catch (err) {
    logger.warn("Video playback was blocked:", err?.message || err);
    return false;
  }
};

// Tracks a <video> element's intrinsic frame shape so the UI can switch
// object-fit from cover to contain for portrait streams (e.g. a mobile
// patient held upright). Cover-fitting a portrait stream into this app's
// landscape stage forces a large scale-up to span the width, which crops
// most of the frame's height and reads as an excessive zoom. "resize"
// fires on the video element whenever the underlying track's dimensions
// change (device rotation, camera renegotiation), not just on first load.
export const watchVideoOrientation = (videoEl, onOrientationChange) => {
  if (!videoEl) return () => { };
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

export const setTrackHint = (track, hint) => {
  if (!track || !("contentHint" in track)) return;
  try {
    track.contentHint = hint;
  } catch (_) { }
};

export const getSenderForKind = (pc, kind) => {
  if (!pc) return null;
  const transceivers = pc.getTransceivers?.() || [];
  const ofKind = (transceiver) => transceiver.receiver?.track?.kind === kind;
  return (
    pc.getSenders?.().find((sender) => sender.track?.kind === kind) ||
    // Prefer a section the other side already knows (it has a mid). A doctor that
    // joined without a camera has a never-negotiated placeholder from
    // ensureMediaTransceivers next to the negotiated receive-only video section;
    // a track put on the placeholder is never sent, because the doctor only
    // answers and cannot add a section of its own.
    transceivers.find((transceiver) => transceiver.mid != null && ofKind(transceiver))?.sender ||
    transceivers.find(ofKind)?.sender ||
    null
  );
};

export const hasTransceiverForKind = (pc, kind) =>
  Boolean(
    pc
      ?.getTransceivers?.()
      .some(
        (transceiver) =>
          transceiver.sender?.track?.kind === kind ||
          transceiver.receiver?.track?.kind === kind,
      ),
  );

export const ensureMediaTransceivers = (pc, { audio = true, video = true } = {}) => {
  if (!pc?.addTransceiver || pc.signalingState === "closed") return;
  if (audio && !hasTransceiverForKind(pc, "audio")) {
    pc.addTransceiver("audio", { direction: "sendrecv" });
  }
  if (video && !hasTransceiverForKind(pc, "video")) {
    pc.addTransceiver("video", { direction: "sendrecv" });
  }
};

// For the offerer (the patient) when it has no local media at all: adds
// recvonly transceivers so the offer still asks for, and can receive, the
// other side's audio/video instead of an empty/no-op offer. See the catch
// branch of the media-acquisition effect for why this exists.
export const ensureRecvOnlyTransceivers = (pc) => {
  if (!pc?.addTransceiver || pc.signalingState === "closed") return;
  // With the in-call permission help the missing kind gets a send+receive
  // transceiver with no track yet, so a later "Allow" is a plain replaceTrack
  // (no new offer needed). The other side only sees an empty sendrecv section.
  const direction = INCALL_PERMISSION_HELP_ENABLED ? "sendrecv" : "recvonly";
  if (!hasTransceiverForKind(pc, "audio")) {
    pc.addTransceiver("audio", { direction });
  }
  if (!hasTransceiverForKind(pc, "video")) {
    pc.addTransceiver("video", { direction });
  }
};

export const tuneSenderQuality = async (
  sender,
  { maxBitrate, maxFramerate, scaleResolutionDownBy, maintainResolution = false } = {},
) => {
  if (!sender?.track || !sender.getParameters || !sender.setParameters) return;
  try {
    const params = sender.getParameters();
    if (!params) return;
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }

    const encoding = params.encodings[0];
    if (typeof maxBitrate === "number") encoding.maxBitrate = maxBitrate;
    if (typeof maxFramerate === "number") encoding.maxFramerate = maxFramerate;
    if (typeof scaleResolutionDownBy === "number") encoding.scaleResolutionDownBy = scaleResolutionDownBy;
    if (maintainResolution) {
      params.degradationPreference = "maintain-resolution";
      if (typeof encoding.scaleResolutionDownBy !== "number") {
        encoding.scaleResolutionDownBy = 1;
      }
    }

    await sender.setParameters(params);
  } catch (_) { }
};
