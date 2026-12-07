// A quick double network drop must not let the OLD server socket remove the live
// participant.
//
// With Socket.IO's connectionStateRecovery a reconnect could reuse the previous
// socket id while the server still held a half-open socket with that id. When the
// old one hit its ping timeout, the server dropped the live participant: it
// received nothing any more and the other side got "participant left".
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { io: ioClient } = require("socket.io-client");
const { startStack, sleep } = require("../helpers/signalingStack");
const { halfOpenProxy } = require("../helpers/halfOpenProxy");

const PING_MS = 2000;
const PING_TIMEOUT_MS = 3000;
const GRACE_MS = 5000;
// Old socket's ping timeout, then the leave grace, and a margin.
const SETTLE_MS = PING_MS + PING_TIMEOUT_MS + GRACE_MS + 2000;

let stack;
test.before(async () => {
  stack = await startStack({
    graceMs: GRACE_MS,
    env: { SOCKET_PING_INTERVAL_MS: String(PING_MS), SOCKET_PING_TIMEOUT_MS: String(PING_TIMEOUT_MS) },
  });
});
test.after(async () => {
  await stack?.stop();
});

// A client that behaves like the real pages: (re)join on every "connect".
function client(url, { token, join }) {
  const socket = ioClient(url, {
    path: "/socket.io/",
    transports: ["websocket"],
    reconnectionDelay: 200,
    reconnectionDelayMax: 200,
    randomizationFactor: 0,
    forceNew: true,
    auth: token ? { token } : {},
  });
  socket.events = [];
  socket.ids = [];
  socket.onAny((event, arg) => socket.events.push({ event, arg }));
  socket.on("connect", () => {
    socket.ids.push(socket.id);
    join(socket);
  });
  return socket;
}
const got = (socket, event) => socket.events.filter((e) => e.event === event);

// Waits for the n-th connection (each one rejoins), then lets the join finish.
async function doubleDrop(proxy, patient) {
  const waitConnects = async (n) => {
    for (let i = 0; i < 100 && patient.ids.length < n; i += 1) await sleep(100);
    assert.ok(patient.ids.length >= n, `the patient did not reconnect: ${patient.ids.length}/${n}`);
    await sleep(800);
  };
  await waitConnects(1);
  proxy.cleanDrop();
  await waitConnects(2);
  proxy.halfOpenDrop();
  await waitConnects(3);
}

function assertHealthy({ doctor, patient, leftEvent }) {
  assert.equal(got(doctor, leftEvent).length, 0, "the doctor was told the patient left");
  assert.equal(new Set(patient.ids).size, patient.ids.length, `a socket id was reused: ${patient.ids.join(", ")}`);
  assert.ok(patient.connected, "the patient is not connected");
}

test("direct room: clean drop then half-open drop keeps the live participant", async () => {
  const { encryptPin } = require("../../utils/directPinCrypto");
  const roomId = crypto.randomBytes(16).toString("hex");
  await stack.models.DirectVideoRoom.create({
    roomId,
    createdBy: stack.ids.patientId,
    createdByName: "Signal Patient",
    status: "active",
    expiresAt: new Date(Date.now() + 3600_000),
    doctorPinEncrypted: encryptPin("111111"),
    patientPinEncrypted: encryptPin("222222"),
  });
  const party = (url, pin, guestId) => {
    let sessionToken;
    const joinRoom = (s) => s.emit("join-direct-room", { roomId, guestId, sessionToken, tabId: `${guestId}-tab` });
    const socket = client(url, {
      join: (s) => (sessionToken ? joinRoom(s) : s.emit("verify-direct-pin", { roomId, pin, guestId })),
    });
    socket.on("direct-pin-ok", (ok) => {
      sessionToken = ok.sessionToken;
      joinRoom(socket);
    });
    return socket;
  };

  const proxy = await halfOpenProxy(Number(new URL(stack.baseUrl).port));
  const doctor = party(stack.baseUrl, "111111", "guest-doctor-0001");
  let patient;
  try {
    await stack.waitFor(doctor, "direct-room-joined");
    patient = party(proxy.url, "222222", "guest-patient-0001");
    await doubleDrop(proxy, patient);
    doctor.events.length = 0;
    await sleep(SETTLE_MS);

    assertHealthy({ doctor, patient, leftEvent: "direct-participant-left" });
    patient.events.length = 0;
    doctor.events.length = 0;
    doctor.emit("direct-media-state", { roomId, micOn: false, camOn: true });
    await stack.waitFor(patient, "direct-media-state");
    patient.emit("direct-media-state", { roomId, micOn: true, camOn: false });
    await stack.waitFor(doctor, "direct-media-state");
    assert.equal(got(patient, "signaling-error").length, 0, "the server refused the patient's signal");
  } finally {
    doctor.close();
    patient?.close();
    proxy.close();
  }
});

test("appointment room: clean drop then half-open drop keeps the live participant", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const party = (url, role) =>
    client(url, { token: stack.tokens[role].accessToken, join: (s) => stack.joinAppointment(s, role, { appointmentId }) });

  const proxy = await halfOpenProxy(Number(new URL(stack.baseUrl).port));
  const doctor = party(stack.baseUrl, "doctor");
  let patient;
  try {
    await stack.waitFor(doctor, "appointment-chat-history");
    patient = party(proxy.url, "patient");
    await doubleDrop(proxy, patient);
    doctor.events.length = 0;
    await sleep(SETTLE_MS);

    assertHealthy({ doctor, patient, leftEvent: "participant-left" });
    patient.events.length = 0;
    doctor.events.length = 0;
    doctor.emit("camera-state", { appointmentId, isCamOff: true });
    await stack.waitFor(patient, "camera-state");
    patient.emit("camera-state", { appointmentId, isCamOff: true });
    await stack.waitFor(doctor, "camera-state");
    assert.equal(got(patient, "signaling-error").length, 0, "the server refused the patient's signal");
  } finally {
    doctor.close();
    patient?.close();
    proxy.close();
  }
});
