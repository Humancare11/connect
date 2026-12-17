// Records a consultation call in the doctor's browser: both videos drawn into one picture (the patient large, the
// doctor small in the corner, with the date and time) and both voices mixed, saved with MediaRecorder and uploaded
// in pieces of about 10 seconds while the call runs.
//
// Safety rules, because this runs inside a live call:
//   - It only READS the call's streams. It never adds, removes or replaces a track on the call's peer connection
//     and never touches signaling, so the patient's side cannot be affected.
//   - Every failure (no browser support, server says no, upload refused, too much waiting) ends the recording
//     quietly and is reported through onStateChange. Nothing here throws into the call page.
//   - Drawing is driven by a worker timer, which browsers do not slow down in a background tab the way they slow
//     down requestAnimationFrame and page timers.
import { createChunkUploader } from "./chunkUploader.js";

const MIME_CANDIDATES = [
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm",
  "video/mp4;codecs=avc1,mp4a",
  "video/mp4",
];

export function pickRecordingMimeType(Recorder = globalThis.MediaRecorder) {
  if (!Recorder || typeof Recorder.isTypeSupported !== "function") return "";
  return MIME_CANDIDATES.find((type) => {
    try {
      return Recorder.isTypeSupported(type);
    } catch {
      return false;
    }
  }) || "";
}

export function isRecordingSupported(win = globalThis) {
  try {
    const AudioCtx = win.AudioContext || win.webkitAudioContext;
    const canvas = win.document?.createElement?.("canvas");
    return Boolean(
      win.MediaRecorder && AudioCtx && canvas && typeof canvas.captureStream === "function" && pickRecordingMimeType(win.MediaRecorder),
    );
  } catch {
    return false;
  }
}

// A timer that keeps its pace in a background tab (page timers there are slowed to about once a second).
function createSteadyTimer(intervalMs, onTick) {
  let worker = null;
  let fallback = null;
  const useFallback = () => {
    worker?.terminate?.();
    worker = null;
    if (!fallback) fallback = setInterval(onTick, intervalMs);
  };
  try {
    worker = new Worker(new URL("./tickWorker.js", import.meta.url), { type: "module" });
    worker.onmessage = () => onTick();
    // A worker the browser refuses or cannot load reports it here, later, not as an exception.
    worker.onerror = useFallback;
    worker.postMessage(intervalMs);
  } catch {
    useFallback();
  }
  return () => {
    if (worker) {
      try {
        worker.postMessage("stop");
        worker.terminate();
      } catch {
        /* already gone */
      }
    }
    worker = null;
    if (fallback) clearInterval(fallback);
  };
}

function liveTrack(stream, kind) {
  const tracks = kind === "video" ? stream?.getVideoTracks?.() : stream?.getAudioTracks?.();
  return (tracks || []).find((t) => t.readyState === "live") || null;
}

function makeHiddenVideo() {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.setAttribute("aria-hidden", "true");
  // Kept in the page (some browsers stop decoding a video that is not), but invisible and out of the way.
  Object.assign(video.style, {
    position: "fixed",
    width: "2px",
    height: "2px",
    opacity: "0",
    pointerEvents: "none",
    left: "-10px",
    top: "-10px",
  });
  document.body.appendChild(video);
  return video;
}

// Draws `video` inside the box, keeping its shape (no stretching).
function drawContained(ctx, video, x, y, w, h) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return false;
  const scale = Math.min(w / vw, h / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  ctx.drawImage(video, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  return true;
}

export function createConsultationRecorder({
  getRemoteStream,
  getLocalStream,
  recordingApi,
  remoteLabel = "Patient",
  localLabel = "Doctor",
  onStateChange = () => {},
  width = 960,
  height = 540,
  fps = 15,
  videoBitsPerSecond = 600_000,
  audioBitsPerSecond = 64_000,
  timesliceMs = 10_000,
}) {
  let state = "idle"; // idle | starting | recording | stopping | stopped | failed
  let segmentNo = 0;
  let seq = 0;
  let recorder = null;
  let uploader = null;
  let stopTimer = null;
  let audioCtx = null;
  let audioDest = null;
  let canvas = null;
  let ctx = null;
  // remoteSound plays the other side's voice, muted, into a hidden element. Chrome only hands a remote WebRTC voice
  // to Web Audio while some media element is playing it, so without this the recording could miss the patient.
  const videos = { remote: null, local: null, remoteSound: null };
  const sources = { remoteVideo: "", localVideo: "", remoteAudio: "", localAudio: "" };
  const audioNodes = { remote: null, local: null };
  let stoppedPromise = null;
  let ownTracks = []; // tracks this recorder created (canvas picture, mixed audio). Never the call's own tracks.

  const setState = (next, detail) => {
    state = next;
    try {
      onStateChange(next, detail);
    } catch {
      /* the page's handler must not break recording */
    }
  };

  const safe = (fn) => {
    try {
      return fn();
    } catch {
      return undefined;
    }
  };

  function syncVideo(which, stream) {
    const track = liveTrack(stream, "video");
    const id = track?.id || "";
    const key = which === "remote" ? "remoteVideo" : "localVideo";
    if (sources[key] === id) return;
    sources[key] = id;
    const el = videos[which];
    el.srcObject = track ? new MediaStream([track]) : null;
    if (track) el.play?.().catch(() => {});
  }

  function syncAudio(which, stream) {
    const track = liveTrack(stream, "audio");
    const id = track?.id || "";
    const key = which === "remote" ? "remoteAudio" : "localAudio";
    if (sources[key] === id) return;
    sources[key] = id;
    if (audioNodes[which]) {
      safe(() => audioNodes[which].disconnect());
      audioNodes[which] = null;
    }
    if (which === "remote" && videos.remoteSound) {
      safe(() => {
        videos.remoteSound.srcObject = track ? new MediaStream([track]) : null;
        if (track) videos.remoteSound.play?.().catch(() => {});
      });
    }
    if (track && audioCtx) {
      safe(() => {
        const node = audioCtx.createMediaStreamSource(new MediaStream([track]));
        node.connect(audioDest);
        audioNodes[which] = node;
      });
    }
  }

  function draw() {
    if (!ctx) return;
    const remote = safe(getRemoteStream);
    const local = safe(getLocalStream);
    safe(() => syncVideo("remote", remote));
    safe(() => syncVideo("local", local));
    safe(() => syncAudio("remote", remote));
    safe(() => syncAudio("local", local));
    if (audioCtx?.state === "suspended") audioCtx.resume().catch(() => {});

    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, width, height);
    const remoteShown = sources.remoteVideo && safe(() => drawContained(ctx, videos.remote, 0, 0, width, height));
    if (!remoteShown) {
      ctx.fillStyle = "#bbb";
      ctx.font = "24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${remoteLabel} camera off`, width / 2, height / 2);
    }

    const pipW = Math.round(width * 0.26);
    const pipH = Math.round(height * 0.26);
    const pipX = width - pipW - 12;
    const pipY = height - pipH - 12;
    ctx.fillStyle = "#222";
    ctx.fillRect(pipX, pipY, pipW, pipH);
    const localShown = sources.localVideo && safe(() => drawContained(ctx, videos.local, pipX, pipY, pipW, pipH));
    if (!localShown) {
      ctx.fillStyle = "#bbb";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${localLabel} camera off`, pipX + pipW / 2, pipY + pipH / 2);
    }

    ctx.textAlign = "left";
    ctx.font = "14px sans-serif";
    const stamp = new Date().toLocaleString();
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(8, 8, ctx.measureText(stamp).width + 16, 24);
    ctx.fillStyle = "#fff";
    ctx.fillText(stamp, 16, 25);
  }

  function teardown() {
    if (stopTimer) {
      stopTimer();
      stopTimer = null;
    }
    for (const which of ["remote", "local", "remoteSound"]) {
      if (audioNodes[which]) safe(() => audioNodes[which].disconnect());
      audioNodes[which] = null;
      const el = videos[which];
      if (el) {
        safe(() => {
          el.srcObject = null;
          el.remove();
        });
      }
      videos[which] = null;
    }
    ownTracks.forEach((t) => safe(() => t.stop()));
    ownTracks = [];
    canvas = null;
    ctx = null;
    if (audioCtx) safe(() => audioCtx.close());
    audioCtx = null;
    audioDest = null;
  }

  function failQuietly(reason) {
    if (state === "stopped" || state === "failed") return;
    safe(() => recorder && recorder.state !== "inactive" && recorder.stop());
    safe(() => uploader?.stop());
    teardown();
    setState("failed", reason);
  }

  async function start() {
    if (state !== "idle") return state === "recording";
    setState("starting");
    try {
      if (!isRecordingSupported()) {
        setState("failed", { code: "unsupported" });
        return false;
      }
      const mimeType = pickRecordingMimeType();
      const res = await recordingApi.start(mimeType);
      if (!res?.enabled || !res.segmentNo) {
        setState("stopped", { code: "disabled" });
        return false;
      }
      if (state !== "starting") return false; // stopped while asking the server
      segmentNo = res.segmentNo;

      canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      ctx = canvas.getContext("2d");
      videos.remote = makeHiddenVideo();
      videos.local = makeHiddenVideo();
      videos.remoteSound = makeHiddenVideo();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
      audioDest = audioCtx.createMediaStreamDestination();
      draw();

      const videoTrack = canvas.captureStream(fps).getVideoTracks()[0];
      const mixed = new MediaStream([videoTrack, ...audioDest.stream.getAudioTracks()]);
      ownTracks = mixed.getTracks();

      uploader = createChunkUploader({
        send: (n, blob) => recordingApi.upload(segmentNo, n, blob),
        onFatal: (reason) => failQuietly(reason),
      });

      recorder = new MediaRecorder(mixed, { mimeType, videoBitsPerSecond, audioBitsPerSecond });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0 && uploader && !uploader.stopped) {
          uploader.enqueue(seq, event.data);
          seq += 1;
        }
      };
      recorder.onerror = () => failQuietly({ code: "recorder_error" });
      stoppedPromise = new Promise((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.start(timesliceMs);
      stopTimer = createSteadyTimer(Math.round(1000 / fps), draw);
      setState("recording", { segmentNo });
      return true;
    } catch (err) {
      failQuietly({ code: "start_failed", message: err?.message });
      return false;
    }
  }

  // Ends the part: last piece, upload what is waiting (up to `flushTimeoutMs`), then tell the server it is finished.
  // Anything that does not make it is still kept: the server closes an idle part on its own.
  async function stop({ flushTimeoutMs = 15000 } = {}) {
    if (state === "starting") {
      setState("stopped", { code: "cancelled" });
      return;
    }
    if (state !== "recording") return;
    setState("stopping");
    try {
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
        await Promise.race([stoppedPromise, new Promise((r) => setTimeout(r, 3000))]);
      }
      if (stopTimer) {
        stopTimer();
        stopTimer = null;
      }
      await uploader?.flush(flushTimeoutMs);
      await recordingApi.finish(segmentNo).catch(() => {});
    } catch {
      /* ending a recording never fails the call */
    } finally {
      safe(() => uploader?.stop());
      teardown();
      setState("stopped", { segmentNo });
    }
  }

  return {
    start,
    stop,
    get state() {
      return state;
    },
    get segmentNo() {
      return segmentNo;
    },
  };
}
