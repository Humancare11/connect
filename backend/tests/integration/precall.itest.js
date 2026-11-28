// Pre-call check results reaching the admin call reports through the real server.
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack, sleep } = require("../helpers/signalingStack");

let stack;
test.before(async () => {
  stack = await startStack({ graceMs: 1500 });
});
test.after(async () => {
  await stack?.stop();
});

const adminGet = async (url) => {
  const res = await fetch(`${stack.baseUrl}${url}`, { headers: { Authorization: `Bearer ${stack.tokens.admin.accessToken}` } });
  return res.json();
};

async function eventually(read, expected) {
  const deadline = Date.now() + 8000;
  let last;
  do {
    last = await read();
    if (last.length >= expected.length) break;
    await sleep(150);
  } while (Date.now() < deadline);
  assert.deepEqual(last, expected);
}

test("appointment: stored as pass / fail only", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const patient = await stack.connect({ token: stack.tokens.patient.accessToken });
  await stack.joinAppointment(patient, "patient", { appointmentId });

  await sleep(800);
  // nothing usable: dropped
  patient.emit("call-event", { appointmentId, type: "precall_check", checks: { udp: "203.0.113.9" } });
  patient.emit("call-event", { appointmentId, type: "precall_check", checks: { camera: "pass", udp: "fail", ip: "203.0.113.9" } });
  await eventually(
    async () => ((await adminGet(`/api/call-reports/${appointmentId}`)).timeline || []).filter((e) => e.type === "precall_check").map((e) => e.summary),
    ["Patient's pre-call check: camera pass, UDP relay fail"],
  );
  patient.close();
});

test("guest room: stored on the room's timeline", async () => {
  const roomId = await stack.makeDirectRoom();
  const guest = await stack.connect({});
  guest.emit("join-direct-room", { roomId, guestId: "guest-precheck-1", name: "Guest" });
  await stack.waitFor(guest, "direct-room-joined");
  guest.emit("direct-precall-check", { roomId, checks: { microphone: "fail", browser: "pass", note: "x" } });
  await eventually(
    async () => {
      const body = await adminGet(`/api/direct-video-room/${roomId}/events`);
      const list = body.timeline || [];
      return list.filter((e) => e.type === "precall_check").map((e) => e.summary);
    },
    ["Host's pre-call check: microphone fail, browser pass"],
  );
  guest.close();
});
