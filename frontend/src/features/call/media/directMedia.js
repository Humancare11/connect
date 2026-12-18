// Moved unchanged from pages/DirectVideoCall.jsx (Phase 2, move only). Camera and microphone helpers of the direct call. Not merged with appointmentMedia.js: the constraints and the error texts differ.
import { watchMediaRequest } from "../../../utils/mediaHealth";
import { deviceErrorsOf, recordDeviceErrors } from "../../../utils/mediaErrors";
import { noteMediaRequest, reviveCameraAfterMicDenial } from "../../../utils/permissionHelp";
import { INCALL_PERMISSION_HELP_ENABLED, MEDIA_HEALTH_ENABLED } from "../direct/constants.js";

export const MEDIA_CONSTRAINTS = {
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

export const mediaErrorMessage = (err) => {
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
export function getCallMediaStream() {
  const request = requestCallMediaStream();
  if (INCALL_PERMISSION_HELP_ENABLED) noteMediaRequest(request, deviceErrorsOf);
  return MEDIA_HEALTH_ENABLED ? watchMediaRequest(request, deviceErrorsOf) : request;
}

// In-call retry with the permission help on: ask only for what is missing, so a
// working microphone is not captured again just because the camera was blocked.
export function getMissingMediaStream(need) {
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

export const playVideoElement = async (videoEl) => {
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
export const watchVideoOrientation = (videoEl, onOrientationChange) => {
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
