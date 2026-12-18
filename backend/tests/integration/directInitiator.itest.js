// DIRECT_STABLE_HANDSHAKE=1: when the recorded initiator has gone for good (its seat is
// taken over after a drop), the first newcomer becomes the initiator, so exactly one side
// makes the first offer. Without it neither joiner is the initiator and the first
// connection fails (see directJoinConfirm.itest.js for the default).
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { startStack, sleep } = require("../helpers/signalingStack");

let stack;
test.before(async () => {
  stack = await startStack({ env: { DIRECT_STABLE_HANDSHAKE: "1" } });
});
test.after(async () => {
  await stack?.stop();
});

async function join(roomId, guestId) {
  const socket = await stack.connect();
  const answer = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("the join was not answered")), 3000);
    socket.once("direct-room-joined", (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
  socket.emit("join-direct-room", { roomId, guestId, name: "Guest" });
  return { socket, answer: await answer };
}

async function newRoom() {
  const roomId = crypto.randomBytes(16).toString("hex");
  await stack.models.DirectVideoRoom.create({
    roomId,
    createdBy: stack.ids.patientId,
    createdByName: "Signal Patient",
    status: "active",
    expiresAt: new Date(Date.now() + 3600_000),
  });
  return roomId;
}

test("both drop, two new devices join inside the seat window: exactly one is the initiator", async () => {
  const roomId = await newRoom();
  const a = await join(roomId, "guest-aaaaaaaa-1");
  const b = await join(roomId, "guest-bbbbbbbb-2");
  assert.equal(a.answer.isInitiator, true);
  assert.equal(b.answer.isInitiator, false);
  a.socket.disconnect();
  b.socket.disconnect();
  await sleep(300);
  const c = await join(roomId, "guest-cccccccc-3");
  const d = await join(roomId, "guest-dddddddd-4");
  assert.deepEqual([c.answer.isInitiator, d.answer.isInitiator], [true, false]);
  c.socket.close();
  d.socket.close();
});

test("the initiator drops, the other stays, a new device joins inside the window: the newcomer offers", async () => {
  const roomId = await newRoom();
  const a = await join(roomId, "guest-eeeeeeee-5");
  const b = await join(roomId, "guest-ffffffff-6");
  a.socket.disconnect();
  await sleep(300);
  const c = await join(roomId, "guest-gggggggg-7"); // takes over the dead seat
  assert.equal(c.answer.isInitiator, true);
  assert.equal(b.answer.isInitiator, false);
  b.socket.close();
  c.socket.close();
});

test("a normal room is unchanged: the first guest is the initiator, the second is not, a rejoin keeps its role", async () => {
  const roomId = await newRoom();
  const a = await join(roomId, "guest-hhhhhhhh-8");
  const b = await join(roomId, "guest-iiiiiiii-9");
  assert.equal(a.answer.isInitiator, true);
  assert.equal(b.answer.isInitiator, false);
  b.socket.close();
  await sleep(200);
  const b2 = await join(roomId, "guest-iiiiiiii-9");
  assert.equal(b2.answer.isInitiator, false);
  a.socket.close();
  b2.socket.close();
});
