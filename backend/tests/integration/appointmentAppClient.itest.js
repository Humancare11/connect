// Appointment call with an Android-app-like client, against the real server (Direct call v2, Phase 0 safety net).
//
// The installed app is not in this repository, so this client reproduces what the server and its tests show about
// how the app talks: a Dart User-Agent, WebSocket only, the token in both the handshake and the join, `clientInfo`
// with platform "android", NO ack callback and NO `capabilities` on join, offers/answers WITHOUT `offerId`,
// plain `camera-state` for camera on/off, chat with `senderId`/`senderName`/`text`.
//
// Every payload either side receives is compared EXACTLY (keys and values) with what today's server sends. Direct
// call v2 may only add events: any change to an existing event, payload or timer seen by the app fails here.
// Both ways round: the app as the patient (web doctor) and the app as the doctor (web patient).
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack, sleep } = require("../helpers/signalingStack");

const GRACE_MS = 1500;
const DART = "Dart/3.5 (dart:io)";
const ANDROID_INFO = { platform: "android", appVersion: "1.0.18+17", osName: "Android", osVersion: "14", deviceModel: "Pixel 8" };
const SDP = (type) => ({ type, sdp: "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n" });
const CANDIDATE = { candidate: "candidate:1 1 udp 2122260223 127.0.0.1 50000 typ host", sdpMid: "0", sdpMLineIndex: 0 };

// Production backend flags (Satish, Dec 31 2026). RTC_STUN_URLS is the Google server only.
const PRODUCTION_BACKEND_FLAGS = {
  RTC_FIRST_JOIN_FIX: "1",
  CALL_REPORT_PROBLEMS_V2: "1",
  RTC_RESTART_NOTICE: "1",
  CALL_REPORT_V3: "1",
  DIRECT_STABLE_HANDSHAKE: "1",
  RTC_STUN_URLS: "stun:stun.l.google.com:19302",
};

let stack;
test.before(async () => {
  stack = await startStack({ graceMs: GRACE_MS, env: PRODUCTION_BACKEND_FLAGS });
});
test.after(async () => {
  await stack?.stop();
});

// The app: no ack, no capabilities, clientInfo, Dart User-Agent.
async function connectApp(role) {
  const token = stack.tokens[role].accessToken;
  const socket = await stack.connect({ token, userAgent: DART });
  socket.appRole = role;
  return socket;
}
function appJoin(socket, appointmentId) {
  const role = socket.appRole;
  const userId = role === "doctor" ? stack.ids.doctorId : stack.ids.patientId;
  const apptRole = role === "doctor" ? "doctor" : "user";
  const token = stack.tokens[role].accessToken;
  socket.emit("user-online", { userId, role: apptRole, token });
  socket.emit("join-appointment-room", { appointmentId, userId, role: apptRole, token, clientInfo: ANDROID_INFO });
}

// The web page (VideoCall.jsx): ack callback and capabilities on join.
async function connectWeb(role) {
  const socket = await stack.connect({ token: stack.tokens[role].accessToken });
  socket.webRole = role;
  return socket;
}
function webJoin(socket, appointmentId) {
  const role = socket.webRole;
  const userId = role === "doctor" ? stack.ids.doctorId : stack.ids.patientId;
  const apptRole = role === "doctor" ? "doctor" : "user";
  const token = stack.tokens[role].accessToken;
  socket.emit("user-online", { userId, role: apptRole, token });
  return new Promise((resolve) => {
    socket.emit(
      "join-appointment-room",
      { appointmentId, userId, role: apptRole, token, capabilities: { peerRebuild: true } },
      (reply) => resolve(reply),
    );
  });
}

const received = (socket, event) => socket.events.filter((e) => e.event === event).map((e) => e.args[0]);
const closeAll = (...s) => s.forEach((x) => x?.close());

for (const appRole of ["patient", "doctor"]) {
  const webRole = appRole === "patient" ? "doctor" : "patient";

  test(`app as ${appRole}, web as ${webRole}: join, offer/answer, ICE, camera, media state, chat, ICE restart, rebuild, leave`, async () => {
    const appointmentId = await stack.makeAppointment("confirmed");
    const web = await connectWeb(webRole);
    const app = await connectApp(appRole);

    // Join: web first (answers its ack), then the app.
    assert.deepEqual(await webJoin(web, appointmentId), { ok: true });
    appJoin(app, appointmentId);
    const appPeerJoined = await stack.waitFor(app, "peer-joined");
    const webPeerJoined = await stack.waitFor(web, "peer-joined");
    assert.deepEqual(appPeerJoined, { appointmentId, resumedCall: false, peerCapabilities: { peerRebuild: true, iceRestart: false } });
    assert.deepEqual(webPeerJoined, { appointmentId, resumedCall: false, peerCapabilities: { peerRebuild: false, iceRestart: false } });
    assert.deepEqual(await stack.waitFor(app, "appointment-chat-history"), { appointmentId, messages: [] });
    assert.equal(received(app, "room-access-denied").length, 0);

    // Offer from the app (no offerId), answer from the web page (with an offerId).
    app.emit("video-offer", { appointmentId, offer: SDP("offer") });
    assert.deepEqual(await stack.waitFor(web, "video-offer"), { appointmentId, offer: SDP("offer") });
    web.emit("video-answer", { appointmentId, answer: SDP("answer"), offerId: "offer-abc123" });
    assert.deepEqual(await stack.waitFor(app, "video-answer"), { appointmentId, answer: SDP("answer"), offerId: "offer-abc123" });

    // And the other way round: the web page offers, the app answers without an offerId.
    web.emit("video-offer", { appointmentId, offer: SDP("offer"), offerId: "offer-def456" });
    assert.deepEqual(await stack.waitFor(app, "video-offer"), { appointmentId, offer: SDP("offer"), offerId: "offer-def456" });
    app.emit("video-answer", { appointmentId, answer: SDP("answer") });
    assert.deepEqual(await stack.waitFor(web, "video-answer"), { appointmentId, answer: SDP("answer") });

    app.emit("ice-candidate", { appointmentId, candidate: CANDIDATE });
    assert.deepEqual(await stack.waitFor(web, "ice-candidate"), { appointmentId, candidate: CANDIDATE });
    web.emit("ice-candidate", { appointmentId, candidate: CANDIDATE });
    assert.deepEqual(await stack.waitFor(app, "ice-candidate"), { appointmentId, candidate: CANDIDATE });

    // Camera off/on from the app (native video stops sending frames when disabled, so it says so).
    app.emit("camera-state", { appointmentId, isCamOff: true });
    assert.deepEqual(await stack.waitFor(web, "camera-state"), { appointmentId, isCamOff: true });
    web.events.length = 0;
    app.emit("camera-state", { appointmentId, isCamOff: false });
    assert.deepEqual(await stack.waitFor(web, "camera-state"), { appointmentId, isCamOff: false });

    // Mute / camera state from the web page (VITE_RTC_INCALL_PERMISSION_HELP), as the app receives it.
    web.emit("media-state", { appointmentId, isMicOff: true, isCamOff: false });
    assert.deepEqual(await stack.waitFor(app, "media-state"), { appointmentId, isMicOff: true, isCamOff: false });
    app.events.length = 0;
    web.emit("media-state", { appointmentId, isMicOff: false, isCamOff: false, cameraBlocked: true });
    assert.deepEqual(await stack.waitFor(app, "media-state"), { appointmentId, isMicOff: false, isCamOff: true, cameraBlocked: true });

    // Chat from the app: both sides get the same message; the sender id is the server's, not the one claimed.
    app.emit("appointment-message", { appointmentId, senderId: "claimed-by-app", senderName: "App User", text: "hello from the app" });
    const atWeb = await stack.waitFor(web, "appointment-message");
    const atApp = await stack.waitFor(app, "appointment-message");
    const expectedSender = appRole === "doctor" ? stack.ids.doctorId : stack.ids.patientId;
    for (const msg of [atWeb, atApp]) {
      assert.deepEqual(Object.keys(msg).sort(), ["appointmentId", "createdAt", "fileName", "fileType", "fileUrl", "senderId", "senderName", "text"]);
      assert.equal(msg.appointmentId, appointmentId);
      assert.equal(msg.senderId, expectedSender);
      assert.equal(msg.senderName, "App User");
      assert.equal(msg.text, "hello from the app");
      assert.equal(msg.fileUrl, null);
      assert.equal(msg.fileName, null);
      assert.equal(msg.fileType, null);
      assert.ok(!Number.isNaN(Date.parse(msg.createdAt)));
    }

    // ICE restart and peer rebuild requests, both ways.
    app.emit("ice-restart-request", { appointmentId });
    assert.deepEqual(await stack.waitFor(web, "ice-restart-request"), { appointmentId });
    web.emit("ice-restart-request", { appointmentId });
    assert.deepEqual(await stack.waitFor(app, "ice-restart-request"), { appointmentId });
    web.emit("request-peer-rebuild", { appointmentId });
    assert.deepEqual(await stack.waitFor(app, "request-peer-rebuild"), { appointmentId });

    // Nothing the app sent was refused.
    assert.deepEqual(received(app, "signaling-error"), []);

    // The app leaves on purpose.
    app.emit("leave-appointment-room", { appointmentId });
    assert.deepEqual(await stack.waitFor(web, "participant-left"), { appointmentId, reason: "explicit" });
    closeAll(app, web);
  });

  test(`app as ${appRole}: a dropped app socket is announced at once, and as gone after the grace period`, async () => {
    const appointmentId = await stack.makeAppointment("confirmed");
    const web = await connectWeb(webRole);
    const app = await connectApp(appRole);
    await webJoin(web, appointmentId);
    appJoin(app, appointmentId);
    await stack.waitFor(web, "peer-joined");
    await stack.waitFor(app, "peer-joined");

    const droppedAt = Date.now();
    app.close();
    assert.deepEqual(await stack.waitFor(web, "peer-socket-down"), { appointmentId });
    const downAfter = Date.now() - droppedAt;
    assert.ok(downAfter < 1000, `peer-socket-down should be immediate, took ${downAfter} ms`);
    const left = await stack.waitFor(web, "participant-left", { timeout: GRACE_MS + 4000 });
    const leftAfter = Date.now() - droppedAt;
    assert.deepEqual(left, { appointmentId, reason: "grace_expired" });
    assert.ok(leftAfter >= GRACE_MS - 100 && leftAfter < GRACE_MS + 2000, `participant-left after ${leftAfter} ms, grace is ${GRACE_MS} ms`);
    closeAll(web);
  });

  test(`app as ${appRole}: the app comes back within the grace period (Android backgrounding / network switch)`, async () => {
    const appointmentId = await stack.makeAppointment("confirmed");
    const web = await connectWeb(webRole);
    let app = await connectApp(appRole);
    await webJoin(web, appointmentId);
    appJoin(app, appointmentId);
    await stack.waitFor(web, "peer-joined");
    await stack.waitFor(app, "peer-joined");

    app.close();
    await stack.waitFor(web, "peer-socket-down");
    web.events.length = 0;
    app = await connectApp(appRole);
    appJoin(app, appointmentId);
    assert.deepEqual(await stack.waitFor(web, "peer-socket-up"), { appointmentId });
    assert.deepEqual(await stack.waitFor(web, "peer-joined"), { appointmentId, resumedCall: true, peerCapabilities: { peerRebuild: false, iceRestart: false } });
    assert.deepEqual(await stack.waitFor(app, "peer-joined"), { appointmentId, resumedCall: true, peerCapabilities: { peerRebuild: true, iceRestart: false } });

    // No "gone" after the grace period: the app is back.
    await sleep(GRACE_MS + 800);
    assert.deepEqual(received(web, "participant-left"), []);
    closeAll(app, web);
  });
}

test("app: a second app socket for the same person replaces the first (duplicate-session), the web peer stays", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const web = await connectWeb("doctor");
  const first = await connectApp("patient");
  await webJoin(web, appointmentId);
  appJoin(first, appointmentId);
  await stack.waitFor(web, "peer-joined");
  const second = await connectApp("patient");
  appJoin(second, appointmentId);
  assert.deepEqual(await stack.waitFor(first, "duplicate-session"), { msg: "Another consultation session was started elsewhere." });
  await stack.waitFor(second, "peer-joined");
  assert.deepEqual(received(web, "participant-left"), []);
  closeAll(first, second, web);
});
