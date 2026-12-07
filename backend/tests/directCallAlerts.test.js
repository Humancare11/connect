const { test, describe, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { createAlertEngine } = require("../utils/directCallAlerts");

// Fake Mongo model + mailer — these tests exercise only the trigger/debounce
// logic in utils/directCallAlerts.js, never a real database or SMTP server.
function makeFakes() {
  const created = [];
  const emails = [];
  const AlertModel = {
    create: async (doc) => {
      created.push(doc);
      return doc;
    },
  };
  const sendEmailFn = async (msg) => {
    emails.push(msg);
  };
  return { AlertModel, sendEmailFn, created, emails };
}

describe("directCallAlerts", () => {
  let prevEnabled;
  let prevEmails;

  beforeEach(() => {
    prevEnabled = process.env.DIRECT_CALL_ALERTS_ENABLED;
    prevEmails = process.env.DIRECT_CALL_ALERT_EMAILS;
    process.env.DIRECT_CALL_ALERTS_ENABLED = "true";
    process.env.DIRECT_CALL_ALERT_EMAILS = "ops@example.com,ops2@example.com";
  });

  afterEach(() => {
    process.env.DIRECT_CALL_ALERTS_ENABLED = prevEnabled;
    process.env.DIRECT_CALL_ALERT_EMAILS = prevEmails;
  });

  test("room-full rejection raises one alert and emails all recipients", async () => {
    const { AlertModel, sendEmailFn, created, emails } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    // onEvent's internal raise() is fire-and-forget (void raise(...)); give
    // its microtasks a tick to settle before asserting.
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 1);
    assert.equal(created[0].type, "room_full");
    assert.equal(created[0].roomId, "room1");
    assert.equal(emails.length, 1);
    assert.equal(emails[0].to, "ops@example.com,ops2@example.com");
  });

  test("full_toctou also counts as a room-full rejection", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });
    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full_toctou" } });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 1);
    assert.equal(created[0].type, "room_full");
  });

  test("an unrelated rejection reason raises nothing", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });
    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "not_found" } });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 0);
  });

  test("3 Retry taps within the window raise repeated_retries exactly once", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    let clock = 1_000_000;
    const engine = createAlertEngine({ AlertModel, sendEmailFn, now: () => clock, retryWindowMs: 5000 });

    for (let i = 0; i < 4; i += 1) { // the 4th is already alerted, debounced
      engine.onEvent("manual_retry", { roomId: "room1" });
      clock += 1000;
    }
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 1);
    assert.equal(created[0].type, "repeated_retries");
    assert.equal(created[0].message, "Retry tapped 3 times within 5 minutes.");
    assert.deepEqual(created[0].detail, { retryCount: 3, trigger: "manual" });
  });

  test("automatic reconnects alert only at 6 within 5 minutes, with their own wording", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    let clock = 1_000_000;
    const engine = createAlertEngine({ AlertModel, sendEmailFn, now: () => clock });

    for (let i = 0; i < 5; i += 1) {
      engine.onEvent("auto_reconnect", { roomId: "room1" });
      clock += 1000;
    }
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 0, "5 automatic attempts are not enough");

    engine.onEvent("auto_reconnect", { roomId: "room1" });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 1);
    assert.equal(created[0].message, "6 automatic reconnect attempts within 5 minutes.");
    assert.deepEqual(created[0].detail, { retryCount: 6, trigger: "automatic" });
  });

  test("taps and automatic attempts are counted separately", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });
    for (let i = 0; i < 2; i += 1) engine.onEvent("manual_retry", { roomId: "room1" });
    for (let i = 0; i < 5; i += 1) engine.onEvent("auto_reconnect", { roomId: "room1" });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 0);
  });

  test("retries spread outside the window never reach the threshold", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    let clock = 1_000_000;
    const engine = createAlertEngine({ AlertModel, sendEmailFn, now: () => clock, retryWindowMs: 5000 });

    for (let i = 0; i < 3; i += 1) {
      engine.onEvent("manual_retry", { roomId: "room1" });
      clock += 6000; // each earlier tap has aged out of the 5s window
    }
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 0);
  });

  test("both joined + no connect within the window raises never_connected", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn, neverConnectedMs: 20 });

    engine.onEvent("joined", { roomId: "room1", seatCount: 2 });
    await new Promise((r) => setTimeout(r, 60));

    assert.equal(created.length, 1);
    assert.equal(created[0].type, "never_connected");
  });

  test("a connected event before the window cancels the never_connected alert", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn, neverConnectedMs: 30 });

    engine.onEvent("joined", { roomId: "room1", seatCount: 2 });
    engine.onEvent("connected", { roomId: "room1" });
    await new Promise((r) => setTimeout(r, 60));

    assert.equal(created.length, 0);
  });

  test("debounce: two different trigger types in the same room within the window only raise once", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    let clock = 1_000_000;
    const engine = createAlertEngine({ AlertModel, sendEmailFn, now: () => clock, debounceMs: 600_000 });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    clock += 1000;
    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 1);
  });

  test("debounce does not cross rooms", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    engine.onEvent("rejected", { roomId: "room2", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 2);
  });

  test("DIRECT_CALL_ALERTS_ENABLED=false suppresses every trigger", async () => {
    process.env.DIRECT_CALL_ALERTS_ENABLED = "false";
    const { AlertModel, sendEmailFn, created } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 0);
  });

  test("no recipients configured: alert is still persisted, no email sent", async () => {
    process.env.DIRECT_CALL_ALERT_EMAILS = "";
    const { AlertModel, sendEmailFn, created, emails } = makeFakes();
    const engine = createAlertEngine({ AlertModel, sendEmailFn });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));

    assert.equal(created.length, 1);
    assert.equal(emails.length, 0);
  });

  test("onEvent never throws even if AlertModel.create rejects", async () => {
    const AlertModel = {
      create: async () => {
        throw new Error("db down");
      },
    };
    const engine = createAlertEngine({ AlertModel, sendEmailFn: async () => {} });
    assert.doesNotThrow(() => {
      engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    });
    await new Promise((r) => setImmediate(r));
  });

  test("cleanupRoom clears retry/connected state but keeps the 10-minute limit", async () => {
    const { AlertModel, sendEmailFn, created } = makeFakes();
    let clock = 1_000_000;
    const engine = createAlertEngine({ AlertModel, sendEmailFn, now: () => clock, debounceMs: 600_000 });

    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 1);

    engine.cleanupRoom("room1");
    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 1);
    clock += 600_000;
    engine.onEvent("rejected", { roomId: "room1", extra: { reason: "full" } });
    await new Promise((r) => setImmediate(r));
    assert.equal(created.length, 2);
  });
});

describe("call-problem alerts", () => {
  const saved = {};
  const KEYS = ["DIRECT_CALL_ALERTS_ENABLED", "DIRECT_CALL_ALERT_EMAILS", "DIRECT_CALL_ALERT_MAX_PER_HOUR"];
  beforeEach(() => {
    for (const k of KEYS) saved[k] = process.env[k];
    process.env.DIRECT_CALL_ALERTS_ENABLED = "true";
    process.env.DIRECT_CALL_ALERT_EMAILS = "ops@example.com";
    delete process.env.DIRECT_CALL_ALERT_MAX_PER_HOUR;
  });
  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  const ROOM = "0123456789abcdef0123456789abcdef";
  const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
  const setup = (options = {}) => {
    const fakes = makeFakes();
    const engine = createAlertEngine({
      AlertModel: fakes.AlertModel,
      sendEmailFn: fakes.sendEmailFn,
      buildListUrl: (kind) => `https://example.com/admin/${kind}`,
      cantJoinMs: 5,
      neverConnectedMs: 5,
      ...options,
    });
    return { ...fakes, engine };
  };

  test("the email carries 8 characters of the id and a link to the list, never the full id", async () => {
    const { engine, emails } = setup();
    await engine.raise("room_full", { roomId: ROOM, message: "Full." });
    const all = `${emails[0].subject}
${emails[0].text}`;
    assert.match(all, /Room: 01234567$/m);
    assert.match(all, /Calls: https:\/\/example\.com\/admin\/direct$/m);
    assert.ok(!all.includes(ROOM.slice(0, 9)));
  });

  test("a refused join that never succeeds alerts after the wait", async () => {
    const { engine, created } = setup();
    engine.joinRefused({ roomId: ROOM, party: "guest-1", reason: "server_error" });
    await wait();
    assert.deepEqual(created.map((c) => c.type), ["cant_join"]);
  });

  test("a join that then succeeds, and an ordinary refusal, alert nothing", async () => {
    const { engine, created } = setup();
    engine.joinRefused({ roomId: ROOM, party: "guest-1", reason: "server_error" });
    engine.joinSucceeded({ roomId: ROOM, party: "guest-1" });
    engine.joinRefused({ roomId: ROOM, party: "guest-2", reason: "pin_required" });
    engine.joinRefused({ kind: "appointment", roomId: ROOM, party: "u", reason: "appointment_ended" });
    await wait();
    assert.equal(created.length, 0);
  });

  test("3 refusals, or 3 not_in_room errors, alert once", async () => {
    const { engine, emails } = setup({ cantJoinMs: 60_000 });
    for (let i = 0; i < 4; i += 1) engine.joinRefused({ roomId: "room-a", party: "p", reason: "full" });
    engine.notInRoom({ roomId: "room-b" });
    engine.notInRoom({ roomId: "room-b" });
    await wait();
    assert.equal(emails.length, 1);
    engine.notInRoom({ roomId: "room-b" });
    await wait();
    assert.equal(emails.length, 2);
  });

  test("appointment calls: email only, no badge entry", async () => {
    const { engine, created, emails } = setup({ appointmentExistsFn: async () => true });
    engine.appointmentBothIn(ROOM);
    await wait();
    assert.equal(created.length, 0);
    assert.equal(emails.length, 1);
    assert.match(emails[0].subject, /Appointment call alert: Both participants joined/);
    assert.match(emails[0].text, /Appointment: 01234567$/m);
  });

  test("appointment calls: nothing once connected or after someone left", async () => {
    const { engine, emails } = setup();
    engine.appointmentBothIn("a1");
    engine.appointmentConnected("a1");
    engine.appointmentBothIn("a2");
    engine.appointmentWaitOver("a2");
    await wait();
    assert.equal(emails.length, 0);
  });

  test("an appointment id that does not exist sends nothing", async () => {
    const { engine, emails } = setup({ appointmentExistsFn: async () => false });
    engine.droppedOut({ kind: "appointment", roomId: ROOM });
    await wait();
    assert.equal(emails.length, 0);
  });

  test("one alert per room per 10 minutes, even after the room is cleaned up", async () => {
    let clock = 1_000_000;
    const { engine, emails } = setup({ now: () => clock });
    engine.droppedOut({ roomId: ROOM });
    engine.cleanupRoom(ROOM);
    engine.droppedOut({ roomId: ROOM });
    await wait();
    assert.equal(emails.length, 1);
    clock += 10 * 60 * 1000;
    engine.droppedOut({ roomId: ROOM });
    await wait();
    assert.equal(emails.length, 2);
  });

  test("emails are capped per hour across rooms; the badge still records", async () => {
    process.env.DIRECT_CALL_ALERT_MAX_PER_HOUR = "2";
    let clock = 1_000_000;
    const { engine, emails, created } = setup({ now: () => clock });
    for (const roomId of ["r1", "r2", "r3"]) await engine.raise("dropped_out", { roomId, message: "x" });
    assert.equal(emails.length, 2);
    assert.equal(created.length, 3);
    clock += 60 * 60 * 1000;
    await engine.raise("dropped_out", { roomId: "r4", message: "x" });
    assert.equal(emails.length, 3);
  });

  test("switched off: nothing is sent", async () => {
    process.env.DIRECT_CALL_ALERTS_ENABLED = "false";
    const { engine, emails, created } = setup();
    engine.droppedOut({ roomId: ROOM });
    engine.joinRefused({ roomId: ROOM, party: "p", reason: "server_error" });
    await wait();
    assert.equal(emails.length + created.length, 0);
  });
});
