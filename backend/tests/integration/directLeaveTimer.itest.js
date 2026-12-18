// A PIN role that another guest id has taken over must not end the call.
//
// The leave timer of a guest that dropped is keyed to ITS guest id. It used to tell
// the other side "participant left" 30 s later even when a new browser or device
// held the role by then (UAT/production: the patient's call stood down and the
// peer showed as "Guest"). The test stack uses a 5 s grace.
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { startStack, sleep } = require("../helpers/signalingStack");

let stack;
test.before(async () => {
  stack = await startStack();
});
test.after(async () => {
  await stack?.stop();
});

const GRACE_PLUS_MS = 6500; // the stack's 5 s grace, and a margin

async function pinRoom() {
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
  return roomId;
}

// Like a browser: verify the PIN; if the role is already held (a conflict), confirm the
// takeover, as the "Disconnect other device and join here" button does. Then join.
async function join(roomId, role, guestId, tabId, { takeover = false } = {}) {
  const pin = role === "doctor" ? "111111" : "222222";
  const socket = await stack.connect();
  let ok;
  if (takeover) {
    socket.emit("direct-session-takeover", { roomId, pin, guestId, role });
    ok = await stack.waitFor(socket, "direct-pin-ok");
  } else {
    socket.emit("verify-direct-pin", { roomId, pin, guestId });
    const first = await Promise.race([
      stack.waitFor(socket, "direct-pin-ok").then((p) => ({ ok: p })),
      stack.waitFor(socket, "direct-pin-conflict").then(() => ({ conflict: true })),
    ]);
    if (first.conflict) {
      socket.emit("direct-session-takeover", { roomId, pin, guestId, role });
      ok = await stack.waitFor(socket, "direct-pin-ok");
    } else {
      ok = first.ok;
    }
  }
  socket.emit("join-direct-room", { roomId, guestId, sessionToken: ok.sessionToken, tabId });
  await stack.waitFor(socket, "direct-room-joined");
  return socket;
}

async function startCall() {
  const roomId = await pinRoom();
  const doctor = await join(roomId, "doctor", "guest-doctor-A00001", "tab-doctor-A00001");
  const patient = await join(roomId, "patient", "guest-patient-0001", "tab-patient-0000001");
  await stack.waitFor(patient, "direct-peer-joined");
  return { roomId, doctor, patient };
}

test("A: the doctor drops and a NEW browser takes the role - the patient is told it is back, never that it left", async () => {
  const { roomId, doctor, patient } = await startCall();
  doctor.close();
  await stack.waitFor(patient, "direct-peer-socket-down", { timeout: 4000 });
  const doctorB = await join(roomId, "doctor", "guest-doctor-B00001", "tab-doctor-B00001");
  await stack.waitFor(patient, "direct-peer-socket-up", { timeout: 3000 });
  await sleep(GRACE_PLUS_MS);
  assert.equal(stack.count(patient, "direct-participant-left"), 0, "the first browser's timer ended the call");
  assert.equal(stack.count(doctorB, "direct-participant-left"), 0);
});

test("B: the doctor drops and nobody takes the role - the patient still hears it left after the grace", async () => {
  const { doctor, patient } = await startCall();
  doctor.close();
  const left = await stack.waitFor(patient, "direct-participant-left", { timeout: 10_000 });
  assert.equal(left.reason, "grace_expired");
});

test("C: the doctor's laptop drops, the phone takes the seat over and joins - no 'left' afterwards", async () => {
  const { roomId, doctor, patient } = await startCall();
  doctor.close();
  await stack.waitFor(patient, "direct-peer-socket-down", { timeout: 4000 });
  const phone = await join(roomId, "doctor", "guest-doctor-P00001", "tab-doctor-P00001", { takeover: true });
  await stack.waitFor(patient, "direct-peer-socket-up", { timeout: 3000 });
  await sleep(GRACE_PLUS_MS);
  assert.equal(stack.count(patient, "direct-participant-left"), 0);
  assert.equal(stack.count(phone, "direct-participant-left"), 0);
});

test("E: the phone takes over while the laptop is STILL connected, then the laptop's socket drops - nothing is announced and the call stays up", async () => {
  const { roomId, doctor: laptop, patient } = await startCall();
  const phone = await join(roomId, "doctor", "guest-doctor-P00002", "tab-doctor-P00002", { takeover: true });
  await stack.waitFor(laptop, "direct-session-superseded", { timeout: 3000 });
  laptop.close();
  await sleep(GRACE_PLUS_MS);
  assert.equal(stack.count(patient, "direct-peer-socket-down"), 0, "the replaced laptop was announced as a dropped peer");
  assert.equal(stack.count(patient, "direct-participant-left"), 0, "the replaced laptop ended the call");
  assert.equal(stack.count(phone, "direct-participant-left"), 0);
  // The phone is still in the room: its signaling is accepted.
  phone.emit("direct-ice-candidate", { roomId, candidate: { candidate: "" } });
  await sleep(300);
  assert.equal(stack.count(phone, "signaling-error"), 0);
});
