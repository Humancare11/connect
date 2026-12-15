// Every way a join-direct-room can end is answered on that socket: success with
// "direct-room-joined", anything else with a refusal event. The web client
// (utils/signalingGate.js) sends no offer or ICE until "direct-room-joined"
// arrives, so a join answered with nothing would leave a call unable to start.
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

const REFUSALS = ["direct-room-error", "direct-session-superseded", "direct-duplicate-session"];

// Resolves with the first answer the socket gets: "direct-room-joined" or a refusal.
function firstAnswer(socket, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const events = ["direct-room-joined", ...REFUSALS];
    const timer = setTimeout(() => {
      events.forEach((e) => socket.off(e, handlers[e]));
      reject(new Error("the join was not answered"));
    }, timeout);
    timer.unref?.();
    const handlers = {};
    for (const event of events) {
      handlers[event] = (payload) => {
        clearTimeout(timer);
        events.forEach((e) => socket.off(e, handlers[e]));
        resolve({ event, payload });
      };
      socket.on(event, handlers[event]);
    }
  });
}

async function joinPlain(roomId, guestId, extra = {}, { timeout = 3000, answersPing = false } = {}) {
  const socket = await stack.connect();
  if (answersPing) socket.on("presence-ping", (_data, ack) => typeof ack === "function" && ack());
  const answer = firstAnswer(socket, timeout);
  socket.emit("join-direct-room", { roomId, guestId, name: "Guest", ...extra });
  return { socket, answer: await answer };
}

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
  const verify = async (pin, guestId) => {
    const s = await stack.connect();
    s.emit("verify-direct-pin", { roomId, pin, guestId });
    const result = await Promise.race([
      stack.waitFor(s, "direct-pin-ok").then((p) => ({ ok: p })),
      stack.waitFor(s, "direct-pin-conflict").then((p) => ({ conflict: p })),
    ]);
    s.close();
    return result;
  };
  const joinPin = async (guestId, sessionToken, tabId) => {
    const socket = await stack.connect();
    const answer = firstAnswer(socket);
    socket.emit("join-direct-room", { roomId, guestId, sessionToken, ...(tabId ? { tabId } : {}) });
    return { socket, answer: await answer };
  };
  return { roomId, verify, joinPin };
}

test("plain room: a first join is confirmed", async () => {
  const roomId = await stack.makeDirectRoom();
  const { answer } = await joinPlain(roomId, "guest-plain-0001");
  assert.equal(answer.event, "direct-room-joined");
  assert.equal(answer.payload.roomId, roomId);
  assert.equal(typeof answer.payload.isInitiator, "boolean");
});

test("plain room: a rejoin of the same guest on a new socket (refresh) is confirmed as resumed", async () => {
  const roomId = await stack.makeDirectRoom();
  const first = await joinPlain(roomId, "guest-plain-0002");
  const second = await joinPlain(roomId, "guest-plain-0003");
  assert.equal(first.answer.event, "direct-room-joined");
  assert.equal(second.answer.event, "direct-room-joined");
  const again = await joinPlain(roomId, "guest-plain-0002");
  assert.equal(again.answer.event, "direct-room-joined");
  assert.equal(again.answer.payload.resumedCall, true);
  await stack.waitFor(first.socket, "direct-duplicate-session", { timeout: 2000 });
});

test("plain room: a join repeated on a socket already in the room (recovered socket) is confirmed again", async () => {
  // Same server branch as a connectionStateRecovery reconnect: socket.rooms
  // already holds the room, the join only repairs the bookkeeping. It used to
  // answer with nothing.
  const roomId = await stack.makeDirectRoom();
  const { socket, answer } = await joinPlain(roomId, "guest-plain-0004");
  assert.equal(answer.event, "direct-room-joined");
  const second = firstAnswer(socket);
  socket.emit("join-direct-room", { roomId, guestId: "guest-plain-0004", name: "Guest" });
  const repeat = await second;
  assert.equal(repeat.event, "direct-room-joined");
  assert.equal(repeat.payload.resumedCall, true);
  assert.equal(repeat.payload.isInitiator, answer.payload.isInitiator, "the role does not change");
  // And signaling from it is accepted afterwards.
  socket.emit("direct-ice-candidate", { roomId, candidate: { candidate: "" } });
  await sleep(200);
  assert.equal(stack.count(socket, "signaling-error"), 0);
});

test("plain room: a third guest is refused with direct-room-error (full) while both seats answer", async () => {
  const roomId = await stack.makeDirectRoom();
  await joinPlain(roomId, "guest-full-00001", {}, { answersPing: true });
  await joinPlain(roomId, "guest-full-00002", {}, { answersPing: true });
  const third = await joinPlain(roomId, "guest-full-00003", {}, { timeout: 10_000 });
  assert.equal(third.answer.event, "direct-room-error");
  assert.equal(third.answer.payload.code, "full");
});

test("plain room: taking over a seat whose socket does not answer is confirmed", async () => {
  const roomId = await stack.makeDirectRoom();
  await joinPlain(roomId, "guest-dead-00001");
  await joinPlain(roomId, "guest-dead-00002");
  const third = await joinPlain(roomId, "guest-dead-00003", {}, { timeout: 10_000 });
  assert.equal(third.answer.event, "direct-room-joined");
});

test("plain room: invalid, unknown, closed and expired rooms are refused, never ignored", async () => {
  const bad = await joinPlain("not-a-room", "guest-bad-000001");
  assert.equal(bad.answer.event, "direct-room-error");
  const unknown = await joinPlain(crypto.randomBytes(16).toString("hex"), "guest-bad-000002");
  assert.equal(unknown.answer.payload.code, "not_found");
  const closed = await joinPlain(await stack.makeDirectRoom({ status: "closed" }), "guest-bad-000003");
  assert.equal(closed.answer.payload.code, "closed");
  const expired = await joinPlain(await stack.makeDirectRoom({ expiresInMs: -1000 }), "guest-bad-000004");
  assert.equal(expired.answer.event, "direct-room-error");
  const noGuest = await joinPlain(await stack.makeDirectRoom(), "x");
  assert.equal(noGuest.answer.event, "direct-room-error");
});

test("PIN room: a first join is confirmed, a rejoin on a new socket is confirmed as resumed", async () => {
  const { verify, joinPin } = await pinRoom();
  const { ok } = await verify("222222", "guest-pin-000001");
  const first = await joinPin("guest-pin-000001", ok.sessionToken, "tab-one-0000001");
  assert.equal(first.answer.event, "direct-room-joined");
  assert.equal(first.answer.payload.role, "patient");
  assert.equal(first.answer.payload.resumedCall, false);
  const again = await joinPin("guest-pin-000001", ok.sessionToken, "tab-one-0000001");
  assert.equal(again.answer.event, "direct-room-joined");
  assert.equal(again.answer.payload.resumedCall, true);
});

test("PIN room: a join repeated on the same socket is confirmed again", async () => {
  const { roomId, verify, joinPin } = await pinRoom();
  const { ok } = await verify("111111", "guest-pin-000002");
  const { socket, answer } = await joinPin("guest-pin-000002", ok.sessionToken);
  assert.equal(answer.event, "direct-room-joined");
  const second = firstAnswer(socket);
  socket.emit("join-direct-room", { roomId, guestId: "guest-pin-000002", sessionToken: ok.sessionToken });
  assert.equal((await second).event, "direct-room-joined");
});

test("PIN room: a second tab takes the seat and is confirmed; the first is told; the displaced tab is refused", async () => {
  const { verify, joinPin } = await pinRoom();
  const { ok } = await verify("222222", "guest-pin-000003");
  const first = await joinPin("guest-pin-000003", ok.sessionToken, "tab-first-0000001");
  assert.equal(first.answer.event, "direct-room-joined");
  const second = await joinPin("guest-pin-000003", ok.sessionToken, "tab-second-000002");
  assert.equal(second.answer.event, "direct-room-joined");
  await stack.waitFor(first.socket, "direct-duplicate-session", { timeout: 2000 });
  const displaced = await joinPin("guest-pin-000003", ok.sessionToken, "tab-first-0000001");
  assert.equal(displaced.answer.event, "direct-duplicate-session");
});

test("PIN room: a takeover by another device is confirmed; the old device is superseded and refused if it rejoins", async () => {
  const { roomId, verify, joinPin } = await pinRoom();
  const { ok: laptop } = await verify("222222", "guest-laptop-00001");
  const oldDevice = await joinPin("guest-laptop-00001", laptop.sessionToken, "tab-laptop-000001");
  assert.equal(oldDevice.answer.event, "direct-room-joined");

  const attempt = await verify("222222", "guest-phone-000001");
  assert.ok(attempt.conflict, "a different device gets a conflict first");

  const phone = await stack.connect();
  phone.emit("direct-session-takeover", { roomId, pin: "222222", guestId: "guest-phone-000001", role: "patient" });
  const { sessionToken } = await stack.waitFor(phone, "direct-pin-ok");
  await stack.waitFor(oldDevice.socket, "direct-session-superseded", { timeout: 2000 });
  phone.close();

  const newDevice = await joinPin("guest-phone-000001", sessionToken, "tab-phone-0000001");
  assert.equal(newDevice.answer.event, "direct-room-joined");
  assert.equal(newDevice.answer.payload.role, "patient");

  // The laptop comes back on a new socket with its old session: refused, not ignored.
  const laptopBack = await joinPin("guest-laptop-00001", laptop.sessionToken, "tab-laptop-000002");
  assert.equal(laptopBack.answer.event, "direct-session-superseded");
  // And nothing it sends is accepted.
  laptopBack.socket.emit("direct-ice-candidate", { roomId, candidate: { candidate: "" } });
  assert.equal((await stack.waitFor(laptopBack.socket, "signaling-error")).code, "not_in_room");
});

test("PIN room: a token that does not belong to the room is refused with pin_required", async () => {
  const { joinPin } = await pinRoom();
  const refused = await joinPin("guest-pin-000009", "");
  assert.equal(refused.answer.event, "direct-room-error");
  assert.equal(refused.answer.payload.code, "pin_required");
});

// A forced reconnect (network change): the client opens a new socket while the
// server may still hold the old one (half-open). The new join must be accepted
// as a resume, never refused as duplicate_tab / session_superseded, and the old
// socket going away later must not take the guest out of the room.
function collect(socket, events) {
  const seen = [];
  for (const e of events) socket.on(e, (p) => seen.push({ event: e, payload: p }));
  return seen;
}

test("plain room: forced reconnect while the server still holds the old socket is accepted as resumed, and the late close of the old socket changes nothing", async () => {
  const roomId = await stack.makeDirectRoom();
  const peer = await joinPlain(roomId, "guest-fr-peer-001", {}, { answersPing: true });
  const peerSeen = collect(peer.socket, ["direct-participant-left", "direct-peer-socket-down"]);
  const oldSock = await joinPlain(roomId, "guest-fr-0000001", {}, { answersPing: true });
  assert.equal(oldSock.answer.event, "direct-room-joined");
  const fresh = await joinPlain(roomId, "guest-fr-0000001", {}, { answersPing: true });
  assert.equal(fresh.answer.event, "direct-room-joined", "must not be refused");
  assert.equal(fresh.answer.payload.resumedCall, true);
  oldSock.socket.close(); // the half-open socket finally times out on the server
  await sleep(1500);
  assert.deepEqual(peerSeen.map((x) => x.event), [], "peer must see no left / socket-down");
  fresh.socket.emit("direct-ice-candidate", { roomId, candidate: { candidate: "" } });
  const reply = await Promise.race([stack.waitFor(fresh.socket, "signaling-error", { timeout: 1200 }).then(() => "error", () => "ok")]);
  assert.equal(reply, "ok", "the new socket must still be in the room");
});

test("PIN room: forced reconnect (same guest id, session and tab) while the old socket is still held is accepted as resumed, never duplicate_tab or superseded", async () => {
  const { roomId, verify, joinPin } = await pinRoom();
  const { ok } = await verify("222222", "guest-fr-pin-0001");
  const oldSock = await joinPin("guest-fr-pin-0001", ok.sessionToken, "tab-fr-pin-000001");
  assert.equal(oldSock.answer.event, "direct-room-joined");
  const fresh = await joinPin("guest-fr-pin-0001", ok.sessionToken, "tab-fr-pin-000001");
  assert.equal(fresh.answer.event, "direct-room-joined");
  assert.equal(fresh.answer.payload.resumedCall, true);
  oldSock.socket.close();
  await sleep(1500);
  fresh.socket.emit("direct-ice-candidate", { roomId, candidate: { candidate: "" } });
  const reply = await stack.waitFor(fresh.socket, "signaling-error", { timeout: 1200 }).then(() => "error", () => "ok");
  assert.equal(reply, "ok", "the new socket must still be in the room");
  // And a second forced reconnect right after is accepted too.
  const third = await joinPin("guest-fr-pin-0001", ok.sessionToken, "tab-fr-pin-000001");
  assert.equal(third.answer.event, "direct-room-joined");
});

test("every refused join is written to the log with its reason, and the line is masked", async () => {
  // An appointment join with no appointment id is refused before any auth lookup.
  const appt = await stack.connect();
  appt.emit("join-appointment-room", {});
  await stack.waitFor(appt, "room-access-denied");
  appt.close();
  await sleep(300);
  const logs = stack.logs();
  const lines = logs.split(String.fromCharCode(10)).filter((l) => l.includes("[join-refused]"));
  const direct = lines.filter((l) => l.includes("kind=direct")).map((l) => /reason=(\S+)/.exec(l)[1]);
  for (const reason of ["invalid_room_id", "not_found", "closed", "expired", "invalid_guest_id", "pin_required", "session_superseded", "duplicate_tab", "full"]) {
    assert.ok(direct.includes(reason), `no join_refused line with reason ${reason} (saw ${[...new Set(direct)].join(", ")})`);
  }
  assert.ok(lines.some((l) => l.includes("kind=appointment") && l.includes("reason=invalid_appointment")), "appointment refusal not logged");
  for (const l of lines) {
    assert.match(l, /^\[join-refused\] kind=(direct|appointment) room=\S{1,8} role=\S+ socket=\S+ reason=\w+$/, `unexpected line shape: ${l}`);
    assert.ok(!/[a-f0-9]{16,}/i.test(l.replace(/socket=\S+/, "")), `full id leaked: ${l}`);
    assert.ok(!/guest-/.test(l), `guest id leaked: ${l}`);
  }
});

// DIRECT_STABLE_HANDSHAKE is off by default: when both people drop and two new devices
// join inside the seat window, nobody is the initiator (directInitiator.itest.js covers
// the flag on).
test("both drop, two new devices join inside the seat window: with the flag off nobody is the initiator", async () => {
  const roomId = crypto.randomBytes(16).toString("hex");
  await stack.models.DirectVideoRoom.create({
    roomId,
    createdBy: stack.ids.patientId,
    createdByName: "Signal Patient",
    status: "active",
    expiresAt: new Date(Date.now() + 3600_000),
  });
  const a = await joinPlain(roomId, "guest-aaaaaaaa-1");
  const b = await joinPlain(roomId, "guest-bbbbbbbb-2");
  assert.equal(a.answer.payload.isInitiator, true);
  assert.equal(b.answer.payload.isInitiator, false);
  a.socket.disconnect();
  b.socket.disconnect();
  await sleep(300);
  const c = await joinPlain(roomId, "guest-cccccccc-3");
  const d = await joinPlain(roomId, "guest-dddddddd-4");
  assert.deepEqual([c.answer.payload.isInitiator, d.answer.payload.isInitiator], [false, false]);
  c.socket.close();
  d.socket.close();
});
