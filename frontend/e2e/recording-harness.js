// Browser side of the consultation recording end-to-end test (backend/tests/e2e/recordingBrowser.e2e.js).
// Builds a real two-person WebRTC call inside one page with the browser's fake camera and microphone, then runs the
// real recorder and the real upload code against the real backend routes, exactly as the doctor's page does.
import { createRecordingApi } from "/src/features/consultationRecording/recordingApi.js";
import {
  createConsultationRecorder,
  isRecordingSupported,
  pickRecordingMimeType,
} from "/src/features/consultationRecording/consultationRecorder.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connectPair(patientStream, doctorStream) {
  const patientPc = new RTCPeerConnection();
  const doctorPc = new RTCPeerConnection();
  patientPc.onicecandidate = (e) => e.candidate && doctorPc.addIceCandidate(e.candidate);
  doctorPc.onicecandidate = (e) => e.candidate && patientPc.addIceCandidate(e.candidate);
  const remoteStream = new MediaStream();
  doctorPc.ontrack = (e) => remoteStream.addTrack(e.track);
  patientStream.getTracks().forEach((t) => patientPc.addTrack(t, patientStream));
  doctorStream.getTracks().forEach((t) => doctorPc.addTrack(t, doctorStream));
  const offer = await patientPc.createOffer();
  await patientPc.setLocalDescription(offer);
  await doctorPc.setRemoteDescription(offer);
  const answer = await doctorPc.createAnswer();
  await doctorPc.setLocalDescription(answer);
  await patientPc.setRemoteDescription(answer);
  for (let i = 0; i < 100 && doctorPc.connectionState !== "connected"; i += 1) await sleep(100);
  return { patientPc, doctorPc, remoteStream };
}

// How loud a stream is, measured the same way the recorder hears it (Web Audio). Used to tell a silent fake
// microphone apart from a recorder that drops the sound.
async function audioLevel(stream) {
  const ctx = new AudioContext();
  try {
    if (ctx.state === "suspended") await Promise.race([ctx.resume().catch(() => {}), sleep(1000)]);
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    let peak = 0;
    for (let i = 0; i < 10; i += 1) {
      await sleep(100);
      analyser.getFloatTimeDomainData(data);
      for (const v of data) peak = Math.max(peak, Math.abs(v));
    }
    return { state: ctx.state, peak: Number(peak.toFixed(4)) };
  } finally {
    ctx.close().catch(() => {});
  }
}

async function framesDecoded(pc) {
  let frames = 0;
  (await pc.getStats()).forEach((s) => {
    if (s.type === "inbound-rtp" && s.kind === "video") frames += s.framesDecoded || 0;
  });
  return frames;
}

async function recordFor(ms, { roomId, token, log, during, mark }) {
  const states = [];
  const recorder = createConsultationRecorder({
    recordingApi: createRecordingApi({ kind: "direct", refId: roomId, getSessionToken: () => token }),
    getLocalStream: () => window.__call.doctorStream,
    getRemoteStream: () => window.__call.remoteStream,
    remoteLabel: "Patient",
    localLabel: "Doctor",
    onStateChange: (state, detail) => {
      states.push(detail?.code ? `${state}:${detail.code}` : state);
      log(`recorder ${state}${detail?.code ? ` (${detail.code})` : ""}`);
    },
  });
  await recorder.start();
  if (mark) await window.e2eMark?.(mark);
  if (during) await during();
  await sleep(ms);
  await recorder.stop({ flushTimeoutMs: 60000 });
  return states;
}

window.runRecordingScenario = async ({ roomId, token, firstMs, secondMs }) => {
  const logs = [];
  const log = (m) => logs.push(`${(performance.now() / 1000).toFixed(1)}s ${m}`);
  const supported = isRecordingSupported(window);
  const mimeType = pickRecordingMimeType(window.MediaRecorder);
  log(`supported=${supported} mime=${mimeType}`);

  const patientStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { width: 640, height: 480 } });
  const doctorStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { width: 640, height: 480 } });
  const { patientPc, doctorPc, remoteStream } = await connectPair(patientStream, doctorStream);
  window.__call = { patientStream, doctorStream, remoteStream };
  // Like the real call page: the patient big on screen, the doctor's self view small, both playing.
  for (const [stream, w] of [[remoteStream, 640], [doctorStream, 160]]) {
    const v = document.createElement("video");
    v.autoplay = true;
    v.muted = true;
    v.playsInline = true;
    v.width = w;
    v.srcObject = stream;
    v.dataset.callView = "1";
    document.body.appendChild(v);
    v.play().catch(() => {});
  }
  log(`call ${doctorPc.connectionState}, remote tracks ${remoteStream.getTracks().map((t) => t.kind).join("+")}`);

  const levels = {
    doctorMic: await audioLevel(new MediaStream(doctorStream.getAudioTracks())),
    patientVoiceAtDoctor: await audioLevel(new MediaStream(remoteStream.getAudioTracks())),
  };
  log(`audio levels ${JSON.stringify(levels)}`);

  const framesBefore = await framesDecoded(doctorPc);
  const t0 = performance.now();

  // Part 1: a normal stretch of call. The test blocks uploads for a while in the middle (a network drop).
  const part1 = await recordFor(firstMs, { roomId, token, log, mark: "part1-recording" });
  const framesAfterPart1 = await framesDecoded(doctorPc);

  // Part 2: like a page refresh, a new recorder opens part 2. The doctor's mic is muted for the whole part, so any
  // sound in this file is the patient's voice. The doctor turns the camera off halfway.
  doctorStream.getAudioTracks().forEach((t) => (t.enabled = false));
  log("doctor mic muted");
  const part2 = await recordFor(secondMs, {
    roomId,
    token,
    log,
    during: async () => {
      setTimeout(() => {
        doctorStream.getVideoTracks().forEach((t) => (t.enabled = false));
        log("doctor camera off");
      }, secondMs / 2);
    },
  });

  const result = {
    supported,
    mimeType,
    levels,
    part1,
    part2,
    elapsedSec: (performance.now() - t0) / 1000,
    callStateAfter: doctorPc.connectionState,
    patientStateAfter: patientPc.connectionState,
    framesDuringPart1: framesAfterPart1 - framesBefore,
    framesTotal: (await framesDecoded(doctorPc)) - framesBefore,
    callTracksLive: [...patientStream.getTracks(), ...doctorStream.getTracks(), ...remoteStream.getTracks()].every(
      (t) => t.readyState === "live",
    ),
    hiddenVideosLeft: document.querySelectorAll("video:not([data-call-view])").length,
    logs,
  };
  patientPc.close();
  doctorPc.close();
  return result;
};

window.harnessReady = true;
