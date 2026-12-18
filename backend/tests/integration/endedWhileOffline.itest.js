// An appointment completed or cancelled while a participant is offline: the
// rejoin is refused, and says which of the two it was, to participants only.
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack } = require("../helpers/signalingStack");

let stack;
test.before(async () => {
  stack = await startStack();
});
test.after(async () => {
  await stack?.stop();
});

async function rejoin(role, status) {
  const appointmentId = await stack.makeAppointment("confirmed");
  await stack.models.Appointment.updateOne({ _id: appointmentId }, { $set: { status } });
  const socket = await stack.connect({ token: stack.tokens[role].accessToken });
  await stack.joinAppointment(socket, role, { appointmentId });
  const denied = await stack.waitFor(socket, "room-access-denied");
  socket.close();
  return denied;
}

for (const status of ["completed", "cancelled"]) {
  for (const role of ["patient", "doctor"]) {
    test(`${status}: the ${role} is told which`, async () => {
      const denied = await rejoin(role, status);
      assert.equal(denied.reason, "appointment_ended");
      assert.equal(denied.appointmentStatus, status);
    });
  }
}

test("someone who is not on the booking learns no status", async () => {
  const denied = await rejoin("other", "completed");
  assert.equal(denied.appointmentStatus, undefined);
});
