// The join acknowledgement and the room membership log lines.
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

const payload = (role, appointmentId) => ({
  appointmentId,
  userId: role === "doctor" ? stack.ids.doctorId : stack.ids.patientId,
  role: role === "doctor" ? "doctor" : "user",
  token: stack.tokens[role].accessToken,
});
const connect = (role) => stack.connect({ token: stack.tokens[role].accessToken });
const join = (socket, body) =>
  new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error("no join acknowledgement")), 5000).unref();
    socket.emit("join-appointment-room", body, resolve);
  });
const roomLines = (id) => stack.logs().split(/\r?\n/).filter((l) => l.startsWith("[room]") && l.includes(id));

test("acknowledged once signaling will be accepted, on a first join and a repeat one", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const patient = await connect("patient");
  assert.deepEqual(await join(patient, payload("patient", appointmentId)), { ok: true });
  // Sent straight after the acknowledgement: accepted.
  patient.emit("ice-candidate", { appointmentId, candidate: { candidate: "" } });
  assert.deepEqual(await join(patient, payload("patient", appointmentId)), { ok: true });
  await sleep(200);
  assert.equal(stack.count(patient, "signaling-error"), 0);
  patient.close();
});

test("a refused join is acknowledged with its reason", async () => {
  const patient = await connect("patient");
  const id = patient.id;
  const res = await join(patient, { ...payload("patient", ""), appointmentId: "" });
  assert.deepEqual(res, { ok: false, reason: "invalid_appointment" });
  await sleep(200);
  assert.ok(roomLines(id).includes(`[room] join_denied socket=${id} reason=invalid_appointment`));
  patient.close();
});

test("the log explains every way a socket stops being in the room", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const first = await connect("patient");
  const firstId = first.id;
  await join(first, payload("patient", appointmentId));
  const second = await connect("patient");
  const secondId = second.id;
  await join(second, payload("patient", appointmentId));
  await stack.waitFor(first, "duplicate-session");

  const doctor = await connect("doctor");
  const doctorId = doctor.id;
  await join(doctor, payload("doctor", appointmentId));
  doctor.emit("leave-appointment-room", { appointmentId });
  await sleep(200);
  second.close();
  await sleep(300);

  assert.deepEqual(roomLines(firstId).slice(0, 3), [
    `[room] join_requested socket=${firstId}`,
    `[room] joined socket=${firstId} how=new`,
    `[room] evicted socket=${firstId} why=duplicate_session by=${secondId}`,
  ]);
  assert.ok(roomLines(doctorId).includes(`[room] left socket=${doctorId} how=explicit`));
  assert.ok(roomLines(secondId).includes(`[room] left socket=${secondId} how=disconnect`));
  // Ids and fixed codes only.
  for (const line of stack.logs().split(/\r?\n/).filter((l) => l.startsWith("[room]"))) {
    assert.doesNotMatch(line, new RegExp([appointmentId, stack.ids.patientId, stack.ids.doctorId, "@"].join("|")));
  }
  first.close();
  doctor.close();
});

test("a client that sends no callback joins as before", async () => {
  const appointmentId = await stack.makeAppointment("confirmed");
  const patient = await connect("patient");
  await stack.joinAppointment(patient, "patient", { appointmentId });
  await stack.waitFor(patient, "appointment-chat-history");
  assert.ok(await stack.alive());
  patient.close();
});
