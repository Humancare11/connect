// The direct call's signaling gate (frontend/src/utils/signalingGate.js): no offer,
// answer or ICE candidate leaves a socket that has not been confirmed in the
// room, a dropped socket recovers on its own, and a device whose call was
// taken over by another device goes quiet instead of trickling ICE for minutes
// (production incident, 4 Dec: 107 x not_in_room).
//
// "Zero not_in_room" is checked two ways: in the backend log (reporter writes it
// live, helpers/backendLog.js) and as signaling-error events seen by the page.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { io as ioClient } from "socket.io-client";
import { request } from "@playwright/test";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom } from "../helpers/directRoomSeed.js";
import { backendLogMark, backendLogSince, notInRoomLines } from "../helpers/backendLog.js";
import { expect, newParty, simulateStall, test, waitForRetryButton, waitForVideoFlowing } from "../helpers/harness.js";
import { dropSocket, ensureBackendUp, sleep, socketState, waitForSocketConnected } from "../helpers/resilience.js";

const RESULTS_DIR = path.resolve("test-results");
const RECOVERY_MS = 10_000;

const freshRoom = async () => (await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" })).roomId;

async function joinAsGuest(party, room, name) {
  await party.page.goto(`/direct-video-call/${room}`, { timeout: 20_000, waitUntil: "domcontentloaded" });
  await party.page.getByLabel("Your name").fill(name);
  await party.page.getByRole("button", { name: "Join now" }).click();
}

async function enterPin(page, pin) {
  await page.locator(".dvcall-pin-boxes input").first().click();
  await page.keyboard.type(pin);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function writeLogs(name, ...parties) {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  for (const p of parties) fs.writeFileSync(path.join(RESULTS_DIR, `${name}-${p.role}.log`), await p.logs.text());
}

// Counts every signaling-error the server sends this page, by code.
async function watchSignalingErrors(page) {
  await page.evaluate(async () => {
    const socket = (await import("/src/socket.js")).default;
    window.__signalingErrors = [];
    socket.on("signaling-error", (e) => window.__signalingErrors.push(e));
  });
}
const signalingErrors = (page) => page.evaluate(() => window.__signalingErrors || []);

async function sendChat(page, text) {
  const input = page.locator(".hc-vc__chat-input");
  if (!(await input.isVisible().catch(() => false))) await page.getByRole("button", { name: "Chat" }).click();
  await input.fill(text);
  await page.getByRole("button", { name: "Send message" }).click();
}
async function expectChat(page, text, timeout = RECOVERY_MS) {
  if (!(await page.locator(".hc-vc__chat-input").isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Chat" }).click();
  }
  await expect(page.locator(".hc-vc__msg-bubble", { hasText: text })).toBeVisible({ timeout });
}

async function twoParties(browser, baseURL, room) {
  const host = await newParty(browser, "host", null, baseURL);
  const guest = await newParty(browser, "guest", null, baseURL);
  await joinAsGuest(host, room, "Host");
  await joinAsGuest(guest, room, "Guest");
  await Promise.all([
    waitForVideoFlowing(host.page, { timeoutMs: 60_000, label: "host" }),
    waitForVideoFlowing(guest.page, { timeoutMs: 60_000, label: "guest" }),
  ]);
  return { host, guest };
}

const closeAll = async (...parties) => {
  for (const p of parties) await p.context.close();
};

let adminApi = null;
async function createPinRoom(baseURL) {
  adminApi ||= await request.newContext({ baseURL });
  const login = await adminApi.post("/api/auth/admin-login", {
    data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
  });
  expect(login.ok(), `admin login failed: ${login.status()}`).toBeTruthy();
  const res = await adminApi.post("/api/direct-video-room", { data: { note: "signaling gate", expiresInHours: 24 } });
  expect(res.ok(), `create PIN room failed: ${res.status()}`).toBeTruthy();
  const body = await res.json();
  return { roomId: body.room.roomId, doctorPin: body.doctorPin, patientPin: body.patientPin };
}

function nodeSocket(baseURL) {
  const socket = ioClient(baseURL, { path: "/socket.io/", transports: ["polling", "websocket"], forceNew: true, reconnection: false });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("socket connect timeout")), 10_000);
    socket.on("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.on("connect_error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}
const once = (socket, event, ms = 8_000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for "${event}"`)), ms);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

// All of the page's peer connections are closed (the harness records them).
const allPeerConnectionsClosed = async (page) => {
  const states = await page.evaluate(() =>
    [...(window.__e2e?.pcs || [])].map((pc) => `${pc.signalingState}/${pc.connectionState}/${pc.getTransceivers().length}`),
  );
  if (process.env.E2E_DEBUG_PCS) console.log("peer connections:", JSON.stringify(states));
  // The pre-call relay probe is a short-lived connection without media (no
  // transceivers) that closes itself; only the call's own connections count.
  return states.filter((s) => !s.endsWith("/0")).every((s) => s.startsWith("closed"));
};

test.describe("direct call - signaling gate", () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(240_000);
    await ensureBackendUp();
  });
  test.skip(!process.env.TEST_DIRECT_ROOM_ID, "TEST_DIRECT_ROOM_ID is not set (local mode only)");

  for (const side of ["guest", "host"]) {
    test(`G-${side}: socket dropped mid-call - recovers within 10 s, media flows, chat sent during the drop arrives, zero not_in_room`, async ({ browser, baseURL }) => {
      const room = await freshRoom();
      const parties = await twoParties(browser, baseURL, room);
      const dropped = parties[side];
      const other = side === "guest" ? parties.host : parties.guest;
      try {
        await Promise.all([watchSignalingErrors(parties.host.page), watchSignalingErrors(parties.guest.page)]);
        const before = await socketState(dropped.page);
        const mark = backendLogMark();

        await dropSocket(dropped.page);
        // Sent while the socket is down or before the join is confirmed: the gate holds it.
        const text = `during-drop-${side}-${crypto.randomBytes(3).toString("hex")}`;
        await sendChat(dropped.page, text);
        const droppedAt = Date.now();
        await expectChat(other.page, text);
        expect(Date.now() - droppedAt, "chat sent during the drop arrived in time").toBeLessThan(RECOVERY_MS + 2_000);

        await Promise.all([waitForSocketConnected(dropped.page, RECOVERY_MS), waitForSocketConnected(other.page, RECOVERY_MS)]);
        await Promise.all([
          waitForVideoFlowing(parties.host.page, { timeoutMs: RECOVERY_MS, label: "host after drop" }),
          waitForVideoFlowing(parties.guest.page, { timeoutMs: RECOVERY_MS, label: "guest after drop" }),
        ]);
        const after = await socketState(dropped.page);
        // Informational: Socket.IO state recovery keeps the id when it can.
        console.log(`G-${side}: socket id ${before.id === after.id ? "kept (same-id recovery)" : "changed"}`);

        // Signaling still works afterwards, both ways.
        const back = `after-drop-${side}-${crypto.randomBytes(3).toString("hex")}`;
        await sendChat(other.page, back);
        await expectChat(dropped.page, back);

        await sleep(1_000);
        expect(await signalingErrors(parties.host.page), "host signaling-errors").toEqual([]);
        expect(await signalingErrors(parties.guest.page), "guest signaling-errors").toEqual([]);
        expect(notInRoomLines(await backendLogSince(mark)), "not_in_room lines in the backend log").toEqual([]);
        expect(await dropped.logs.count(/pageerror/)).toBe(0);
      } finally {
        await writeLogs(`gate-${side}-drop`, parties.host, parties.guest);
        await closeAll(parties.host, parties.guest);
      }
    });
  }

  test("G-same-id: a drop that Socket.IO recovers under the same id still re-confirms the join (no stuck gate)", async ({ browser, baseURL }) => {
    const room = await freshRoom();
    const parties = await twoParties(browser, baseURL, room);
    try {
      await watchSignalingErrors(parties.guest.page);
      const mark = backendLogMark();
      let kept = 0;
      for (let i = 0; i < 4; i += 1) {
        const before = await socketState(parties.guest.page);
        await dropSocket(parties.guest.page);
        const text = `same-id-${i}-${crypto.randomBytes(3).toString("hex")}`;
        await sendChat(parties.guest.page, text);
        await expectChat(parties.host.page, text);
        const after = await socketState(parties.guest.page);
        if (before.id && before.id === after.id) kept += 1;
      }
      console.log(`G-same-id: ${kept}/4 drops came back with the same socket id`);
      expect(await signalingErrors(parties.guest.page)).toEqual([]);
      expect(notInRoomLines(await backendLogSince(mark))).toEqual([]);
    } finally {
      await writeLogs("gate-same-id", parties.host, parties.guest);
      await closeAll(parties.host, parties.guest);
    }
  });

  test("G-takeover: the laptop drops, the phone takes the PIN seat, the laptop comes back - it sends nothing, closes its call and says so", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { roomId, doctorPin, patientPin } = await createPinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const laptop = await newParty(browser, "patient-laptop", null, baseURL);
    let phone;
    try {
      await doctor.page.goto(`/direct-video-call/${roomId}`);
      await enterPin(doctor.page, doctorPin);
      await doctor.page.getByRole("button", { name: /Join now|Join/ }).first().click({ timeout: 20_000 });
      await laptop.page.goto(`/direct-video-call/${roomId}`);
      await enterPin(laptop.page, patientPin);
      await laptop.page.getByRole("button", { name: /Join now|Join/ }).first().click({ timeout: 20_000 });
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor" }),
        waitForVideoFlowing(laptop.page, { timeoutMs: 60_000, label: "laptop" }),
      ]);
      await watchSignalingErrors(laptop.page);
      const mark = backendLogMark();

      // The laptop loses its network...
      await laptop.context.setOffline(true);
      await dropSocket(laptop.page);
      // ...and the patient continues on the phone with the PIN.
      phone = await nodeSocket(baseURL);
      const guestId = crypto.randomUUID();
      phone.emit("verify-direct-pin", { roomId, pin: patientPin, guestId });
      await once(phone, "direct-pin-conflict");
      phone.emit("direct-session-takeover", { roomId, pin: patientPin, guestId, role: "patient" });
      const { sessionToken } = await once(phone, "direct-pin-ok");
      phone.emit("join-direct-room", { roomId, guestId, sessionToken, tabId: "phone-tab-000001" });
      await once(phone, "direct-room-joined");

      // The laptop is back: its rejoin is refused, and it must go quiet.
      await laptop.context.setOffline(false);
      await expect(laptop.page.getByRole("heading", { name: "Enter your meeting PIN" })).toBeVisible({ timeout: 30_000 });
      await expect(laptop.page.getByText("This call continued on another device.")).toBeVisible();
      await expect.poll(() => allPeerConnectionsClosed(laptop.page), { message: "the old tab closed its peer connection", timeout: 5_000 }).toBe(true);

      // Watch for the minutes-long trickle of the incident: a short window here.
      await sleep(20_000);
      expect(await signalingErrors(laptop.page), "the old tab sent signaling that the server refused").toEqual([]);
      expect(notInRoomLines(await backendLogSince(mark)), "not_in_room lines in the backend log").toEqual([]);
      // Not a dead end: the PIN form is usable.
      await expect(laptop.page.locator(".dvcall-pin-boxes input").first()).toBeEnabled();
    } finally {
      phone?.close();
      await writeLogs("gate-takeover", doctor, laptop);
      await closeAll(doctor, laptop);
    }
  });

  test("G-takeover-live: the old tab is superseded while the call is up - it closes its call at once and goes quiet", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { roomId, doctorPin, patientPin } = await createPinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const laptop = await newParty(browser, "patient-laptop", null, baseURL);
    let phone;
    try {
      await doctor.page.goto(`/direct-video-call/${roomId}`);
      await enterPin(doctor.page, doctorPin);
      await doctor.page.getByRole("button", { name: /Join now|Join/ }).first().click({ timeout: 20_000 });
      await laptop.page.goto(`/direct-video-call/${roomId}`);
      await enterPin(laptop.page, patientPin);
      await laptop.page.getByRole("button", { name: /Join now|Join/ }).first().click({ timeout: 20_000 });
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor" }),
        waitForVideoFlowing(laptop.page, { timeoutMs: 60_000, label: "laptop" }),
      ]);
      await watchSignalingErrors(laptop.page);
      const mark = backendLogMark();

      phone = await nodeSocket(baseURL);
      const guestId = crypto.randomUUID();
      phone.emit("verify-direct-pin", { roomId, pin: patientPin, guestId });
      await once(phone, "direct-pin-conflict");
      phone.emit("direct-session-takeover", { roomId, pin: patientPin, guestId, role: "patient" });
      await once(phone, "direct-pin-ok");

      await expect(laptop.page.getByText("This call continued on another device.")).toBeVisible({ timeout: 15_000 });
      await expect.poll(() => allPeerConnectionsClosed(laptop.page), { message: "the old tab closed its peer connection", timeout: 5_000 }).toBe(true);
      await sleep(10_000);
      expect(await signalingErrors(laptop.page)).toEqual([]);
      expect(notInRoomLines(await backendLogSince(mark))).toEqual([]);
    } finally {
      phone?.close();
      await closeAll(doctor, laptop);
    }
  });

  test("G-duplicate: a second tab in a plain room takes over; the first goes quiet and is told", async ({ browser, baseURL }) => {
    const room = await freshRoom();
    const first = await newParty(browser, "tab-first", null, baseURL);
    const host = await newParty(browser, "host", null, baseURL);
    try {
      await joinAsGuest(host, room, "Host");
      await joinAsGuest(first, room, "Guest");
      await Promise.all([
        waitForVideoFlowing(host.page, { timeoutMs: 60_000, label: "host" }),
        waitForVideoFlowing(first.page, { timeoutMs: 60_000, label: "first" }),
      ]);
      await watchSignalingErrors(first.page);
      const mark = backendLogMark();
      // Same browser profile => same stored guest id; a new page is a second tab.
      const second = await first.context.newPage();
      await second.goto(`/direct-video-call/${room}`, { waitUntil: "domcontentloaded" });
      await second.getByLabel("Your name").fill("Guest");
      await second.getByRole("button", { name: "Join now" }).click();
      await expect(first.page.getByText(/opened in another tab or window/i)).toBeVisible({ timeout: 20_000 });
      await expect.poll(() => allPeerConnectionsClosed(first.page), { message: "the first tab closed its peer connection", timeout: 5_000 }).toBe(true);
      await sleep(8_000);
      expect(await signalingErrors(first.page)).toEqual([]);
      expect(notInRoomLines(await backendLogSince(mark))).toEqual([]);
    } finally {
      await closeAll(first, host);
    }
  });

  test("G-retry: the Retry button cannot be hammered - one rebuild per 10 s", async ({ browser, baseURL }) => {
    const room = await freshRoom();
    const parties = await twoParties(browser, baseURL, room);
    try {
      const mark = backendLogMark();
      // Stall the guest's call until the Retry button shows, then tap it five
      // times fast. (Going offline does not do it: two browsers on one PC keep
      // their media flowing, so the call never stalls and no Retry appears.)
      await simulateStall(parties.guest.page);
      const retry = await waitForRetryButton(parties.guest.page);
      for (let i = 0; i < 5; i += 1) await retry.click({ force: true, timeout: 2_000 }).catch(() => {});
      const lines = await backendLogSince(mark, { settleMs: 2000 });
      const taps = lines.filter((l) => /manual_retry/.test(l)).length;
      expect(taps, "manual_retry records in the backend log").toBe(1);
      const rebuilds = await parties.guest.logs.count(/requestPcRebuild:START \{"reason":"manual_retry"/);
      expect(rebuilds, "manual rebuilds on the guest").toBeLessThanOrEqual(1);
    } finally {
      await closeAll(parties.host, parties.guest);
    }
  });
});
