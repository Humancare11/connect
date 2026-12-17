// Safety net for a connected call whose remote picture has stopped (or never
// appeared) while the other camera is on: first re-attach the stream, then one
// ICE restart, with a visible notice rather than a silent black tile.
export const REMOTE_VIDEO_STALL_MS = 5000;
export const REMOTE_VIDEO_CHECK_MS = 1000;

// update(now, { eligible, frames }) -> "ok" | "reattach" | "restart" | "stalled"
// `frames` is the element's total presented frames, or null if unknown.
export function createRemoteVideoWatch(stallMs = REMOTE_VIDEO_STALL_MS) {
  let lastFrames = null;
  let since = 0;
  let stage = 0; // 0 fine, 1 re-attached, 2 restarted
  const reset = () => {
    lastFrames = null;
    stage = 0;
  };
  return {
    reset,
    update(now, { eligible, frames }) {
      if (!eligible || typeof frames !== "number") {
        reset();
        return "ok";
      }
      if (lastFrames === null) {
        lastFrames = frames;
        since = now;
        return stage ? "stalled" : "ok";
      }
      if (frames > lastFrames) {
        lastFrames = frames;
        since = now;
        stage = 0;
        return "ok";
      }
      // A re-attach restarts the element's counter: take the new base, not as progress.
      lastFrames = frames;
      if (now - since < stallMs) return stage ? "stalled" : "ok";
      since = now;
      if (stage === 0) {
        stage = 1;
        return "reattach";
      }
      if (stage === 1) {
        stage = 2;
        return "restart";
      }
      return "stalled";
    },
  };
}

export function presentedFrames(video) {
  const total = video?.getVideoPlaybackQuality?.().totalVideoFrames;
  return typeof total === "number" ? total : null;
}

// Frames the connection has decoded. The <video> element's own count does not move in every
// browser (Firefox), so it is not used. null where the statistics have no video count.
export async function decodedFrames(pc) {
  let total = null;
  try {
    (await pc.getStats()).forEach((stat) => {
      if (stat.type !== "inbound-rtp" || (stat.kind || stat.mediaType) !== "video") return;
      if (typeof stat.framesDecoded === "number") total = (total ?? 0) + stat.framesDecoded;
    });
  } catch {
    return null;
  }
  return total;
}

export const waitingForVideoText = (peerRole) =>
  peerRole === "doctor" ? "Waiting for Doctor's video\u2026" : peerRole === "patient" ? "Waiting for Patient's video\u2026" : "Waiting for their video\u2026";

// state: null (nothing to say) | "waiting" (no picture yet) | "paused" (it stopped arriving).
// A camera that is off or blocked is never either of those.
export function startRemoteVideoMonitor({
  getPc,
  getStream,
  isCamHidden,
  onState,
  onReattach,
  onRestart,
  isVisible = () => document.visibilityState === "visible",
  now = () => Date.now(),
}) {
  const watch = createRemoteVideoWatch();
  let pcSeen = null;
  let hasPicture = false;
  let fallbackFrames = 0;
  let stopped = false;
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const pc = getPc();
      if (pc !== pcSeen) {
        // A new connection (rebuild, or the other person joined again): start over.
        pcSeen = pc;
        hasPicture = false;
        watch.reset();
      }
      const connected = pc?.connectionState === "connected";
      let frames = connected ? await decodedFrames(pc) : null;
      if (stopped || getPc() !== pc) return;
      const stream = getStream();
      const track = stream?.getVideoTracks()[0];
      // No statistics: go by the track, which is muted while nothing arrives.
      if (connected && frames === null && track) {
        if (!track.muted) fallbackFrames += 1;
        frames = fallbackFrames;
      }
      if (frames > 0) hasPicture = true;
      const wanted = connected && !isCamHidden();
      const result = watch.update(now(), { eligible: Boolean(wanted && track && isVisible()), frames });
      if (!wanted) onState(null);
      else if (!hasPicture) onState("waiting");
      else onState(result === "ok" ? null : "paused");
      if (result === "reattach") onReattach();
      else if (result === "restart") onRestart();
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(tick, REMOTE_VIDEO_CHECK_MS);
  return {
    tick,
    // The track says frames are back: take the notice down now.
    arrived() {
      watch.reset();
      if (hasPicture) onState(null);
    },
    stop() {
      stopped = true;
      clearInterval(timer);
    },
  };
}
