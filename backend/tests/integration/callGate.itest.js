// Giving up at the pre-call camera/mic gate reaches the call reports.
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack, sleep } = require("../helpers/signalingStack");

let stack;
test.before(async () => {
  stack = await startStack();
});
test.after(async () => {
  await stack?.stop();
});

const adminGet = async (url) => {
  const res = await fetch(`${stack.baseUrl}${url}`, { headers: { Authorization: `Bearer ${stack.tokens.admin.accessToken}` } });
  return res.json();
};

const abandoned = async (url) => {
  const deadline = Date.now() + 8000;
  let list = [];
  while (Date.now() < deadline && !list.length) {
    list = ((await adminGet(url)).timeline || []).filter((e) => e.type === "gate_abandoned").map((e) => e.summary);
    await sleep(150);
  }
  return list;
};

const checks = { camera: "fail", cameraReason: "permission", microphone: "pass" };

test("appointment: a participant who leaves the gate is on the report", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const token = stack.tokens.patient.accessToken;
  const patient = await stack.connect({ token });
  patient.emit("call-gate", { state: "held", appointmentId, token, role: "user", checks });
  patient.emit("call-gate", { state: "left" });
  assert.deepEqual(await abandoned(`/api/call-reports/${appointmentId}`), [
    "Patient left at the camera/mic check without joining: camera fail (permission blocked), microphone pass",
  ]);
  patient.close();
});

test("guest room: leaving the gate is on the room's timeline", async () => {
  const roomId = await stack.makeDirectRoom();
  const guest = await stack.connect({});
  guest.emit("call-gate", { state: "held", roomId, guestId: "guest-gate-0001", checks });
  guest.emit("call-gate", { state: "left" });
  const list = await abandoned(`/api/direct-video-room/${roomId}/events`);
  assert.equal(list.length, 1);
  assert.match(list[0], /left at the camera\/mic check without joining: camera fail \(permission blocked\)/);
  guest.close();
});

test("someone who is not on the booking writes nothing", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const token = stack.tokens.other.accessToken;
  const other = await stack.connect({ token });
  other.emit("call-gate", { state: "held", appointmentId, token, role: "user", checks });
  other.emit("call-gate", { state: "left" });
  await sleep(1500);
  assert.equal(((await adminGet(`/api/call-reports/${appointmentId}`)).timeline || []).length, 0);
  other.close();
});
