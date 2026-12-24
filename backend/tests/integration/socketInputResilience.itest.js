// One client sending an unexpected value must never affect anybody else on the server.
// These checks run against the real server process: after every case the process must still be running and
// another, uninvolved client must still be connected.
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { io: ioClient } = require("socket.io-client");
const { startStack, sleep } = require("../helpers/signalingStack");

const VISITOR_AUTH = { visitorId: "visitor-0123456789abcdef", consent: true };
// A plain JSON object that cannot be turned into a string.
const noString = () => ({ toString: 1, valueOf: 1 });

let stack;
test.before(async () => {
  stack = await startStack({ env: { LIVECHAT_ENABLED: "true" } });
});
test.after(async () => {
  await stack?.stop();
});

function connectLiveChat() {
  const socket = ioClient(`${stack.baseUrl}/livechat`, { auth: VISITOR_AUTH, transports: ["websocket"], reconnection: false, forceNew: true });
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

// Runs `act` next to an uninvolved client and checks that neither the server nor that client was affected.
async function expectServerUnaffected(act) {
  if (!(await stack.alive())) {
    await stack.stopBackend(); // an earlier case ended it: every case starts with a running server
    await stack.startBackend();
  }
  const bystander = await stack.connect();
  const logStart = stack.logs().length;
  let exit = null;
  stack.childExited.then((result) => (exit = result));
  const opened = [bystander];
  try {
    let failure = null;
    await act(opened).catch((err) => (failure = err));
    await sleep(500);
    // Checked first: when the process has ended, every other failure is only a consequence.
    const error = stack.logs().slice(logStart).match(/^\w*Error: .*$/m)?.[0] || "no error in the log";
    assert.equal(exit, null, `the server process ended (exit code ${exit?.code}): ${error}`);
    if (failure) throw failure;
    assert.equal(bystander.connected, true, "the other client is still connected");
    assert.equal(await stack.alive(), true, "the server still answers");
  } finally {
    for (const socket of opened) socket.close();
  }
}

const SHAPES = [
  ["an object without a usable toString/valueOf", noString],
  ["an array holding such an object", () => [noString()]],
  ["an array of strings", () => ["a", "b"]],
  ["a very long string", () => "a".repeat(500_000)],
  ["a number", () => 12345],
  ["null", () => null],
];

for (const field of ["appointmentId", "roomId"]) {
  for (const [label, make] of SHAPES) {
    test(`${field}: ${label} leaves the server running`, () =>
      expectServerUnaffected(async (opened) => {
        const sender = await stack.connect();
        opened.push(sender);
        sender.emit("any-event", { [field]: make() });
        await sleep(300);
        assert.equal(sender.connected, true, "the sender is not disconnected either");
      }));
  }
}

test("an event with a null payload, or none, leaves the server running", () =>
  expectServerUnaffected(async (opened) => {
    const sender = await stack.connect();
    opened.push(sender);
    sender.emit("any-event", null);
    sender.emit("any-event");
  }));

test("a cookie that is not valid percent-encoding leaves the server running, and the client connects", () =>
  expectServerUnaffected(async (opened) => {
    opened.push(await stack.connect({ extra: { extraHeaders: { cookie: "userToken=%" } } }));
  }));

test("a bad cookie does not hide the good one next to it", () =>
  expectServerUnaffected(async (opened) => {
    const socket = await stack.connect({
      extra: { extraHeaders: { cookie: `other=%; userToken=${stack.tokens.patient.accessToken}` } },
    });
    opened.push(socket);
    socket.emit("user-online", { userId: stack.ids.patientId, role: "user" });
    socket.emit("join-appointment-room", { appointmentId: stack.ids.appointmentId, userId: stack.ids.patientId, role: "user" });
    await stack.waitFor(socket, "appointment-chat-history");
  }));

for (const field of ["path", "title"]) {
  test(`live chat page report: a ${field} that is not a string leaves the server running`, () =>
    expectServerUnaffected(async (opened) => {
      const visitor = await connectLiveChat();
      opened.push(visitor);
      visitor.emit("visitor:page", { path: "/", title: "Home", [field]: noString() });
    }));
}

test("a well-formed roomId is still remembered: repeated not_in_room errors raise the alert", () =>
  expectServerUnaffected(async (opened) => {
    const DirectCallAlert = require("../../models/DirectCallAlert");
    const roomId = await stack.makeDirectRoom();
    const guest = await stack.connect();
    const outsider = await stack.connect();
    opened.push(guest, outsider);
    const joined = stack.waitFor(guest, "direct-room-joined");
    guest.emit("join-direct-room", { roomId, guestId: `guest-${crypto.randomBytes(6).toString("hex")}`, name: "Guest" });
    await joined;
    for (let i = 0; i < 3; i += 1) {
      outsider.emit("direct-video-offer", { roomId, offer: { type: "offer", sdp: "v=0\r\n" } });
    }
    await sleep(1000);
    assert.equal(await DirectCallAlert.countDocuments({ roomId, type: "signaling_errors" }), 1);
  }));
