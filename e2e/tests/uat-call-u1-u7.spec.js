// UAT bugs U1-U7 (direct call, patient on a phone / doctor on a laptop).
// MEDIA IS FAKED: cameras and microphones are the browser's fake devices, and
// "Don't Allow" is a getUserMedia override. A real phone can differ.
// Run with VITE_RTC_INCALL_PERMISSION_HELP=1 VITE_RTC_KEEP_LIVE_CALL=1.
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, newParty, passGate, test } from "../helpers/harness.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_INCALL_PERMISSION_HELP ?? "").trim());
const RECONNECTING = "Video paused - reconnecting";

// getUserMedia that refuses what window.__block says, like a blocked site.
// killCameraOnMicDeny: what some phones do - refusing the mic ends the camera too.
async function devices(page, { audio = false, video = false, killCameraOnMicDeny = false, frozenPlayback = false, holdOwnOffers = false } = {}) {
  await page.addInitScript(({ audio, video, killCameraOnMicDeny, frozenPlayback, holdOwnOffers }) => {
    delete window.HTMLUserMediaElement;
    window.__block = { audio, video };
    window.__log = [];
    const info = console.info.bind(console);
    console.info = (...args) => { window.__log.push(args.map(String).join(" ")); info(...args); };
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const cameras = [];
    let killed = false;
    navigator.mediaDevices.getUserMedia = async (c) => {
      const b = window.__block || {};
      if ((c?.video && b.video) || (c?.audio && b.audio)) {
        if (killCameraOnMicDeny && !killed && !c.video && cameras.length) {
          killed = true;
          cameras.forEach((t) => t.stop());
        }
        throw new DOMException("Permission denied (e2e)", "NotAllowedError");
      }
      const stream = await real(c);
      cameras.push(...stream.getVideoTracks());
      return stream;
    };
    // Firefox: the element's frame count can stand still while video plays.
    if (frozenPlayback && window.HTMLVideoElement.prototype.getVideoPlaybackQuality) {
      window.HTMLVideoElement.prototype.getVideoPlaybackQuality = () => ({ totalVideoFrames: 1, droppedVideoFrames: 0 });
    }
      // Fault injection: this side's own offers fail while it is still blocked, so
    // the placeholder for the missing device is never negotiated.
    if (holdOwnOffers) {
      const offer = window.RTCPeerConnection.prototype.createOffer;
      window.RTCPeerConnection.prototype.createOffer = function (...args) {
        const b = window.__block || {};
        return b.audio || b.video ? Promise.reject(new Error("offer held back (e2e)")) : offer.apply(this, args);
      };
    }
  }, { audio, video, killCameraOnMicDeny, frozenPlayback, holdOwnOffers });
}

const banner = (p) => p.page.getByTestId("permission-help");
const camTag = (p) => p.page.getByTestId("peer-cam-tag");
const micTag = (p) => p.page.getByTestId("peer-mic-tag");

// One admin login per run: logging in for every test hits the sign-in rate limit.
let admin = null;
async function makeRoom(baseURL) {
  if (!admin) {
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    admin = api;
  }
  const api = admin;
  const res = await api.post("/api/direct-video-room", { data: { note: "uat u1-u7", expiresInHours: 24 } });
  const { room, doctorPin, patientPin } = await res.json();
  return { roomId: room.roomId, doctorPin, patientPin };
}

async function join(party, room, pin, { takeover = false } = {}) {
  await party.page.goto(`/direct-video-call/${room.roomId}`);
  await party.page.locator(".dvcall-pin-boxes input").first().click();
  await party.page.keyboard.type(pin);
  await party.page.getByRole("button", { name: "Continue" }).click();
  if (takeover) await party.page.getByRole("button", { name: "Disconnect other device and join here" }).click();
  await party.page.getByRole("button", { name: /Join now/ }).click();
}

// Is more of this kind arriving? (frames decoded / audio bytes received)
async function arrives(page, kind, timeoutMs = 25_000) {
  const read = () => page.evaluate(async (kind) => {
    const pc = window.__e2e.pcs.filter((c) => c.signalingState !== "closed" && c.getTransceivers().length).at(-1);
    let total = 0;
    (await pc?.getStats())?.forEach((r) => {
      if (r.type === "inbound-rtp" && r.kind === kind) total += (kind === "video" ? r.framesDecoded : r.bytesReceived) || 0;
    });
    return total;
  }, kind);
  const start = await read();
  await expect.poll(async () => (await read()) - start, { timeout: timeoutMs, message: `inbound ${kind}` })
    .toBeGreaterThan(kind === "video" ? 15 : 3000);
}

// No renegotiation loop: the patient stops sending offers once things have settled.
async function noOfferLoop(party) {
  const count = () => party.logs.count(/offer_sent/);
  await party.page.waitForTimeout(3_000);
  const before = await count();
  await party.page.waitForTimeout(3_000);
  expect(await count(), "offers still being sent").toBe(before);
  expect(before, "offers sent in total").toBeLessThan(10);
}

// The video track on the big tile is the one that is really receiving (not an empty second one).
async function onScreen(page) {
  await expect.poll(() => page.evaluate(() => {
    const track = document.querySelector("video.hc-vc__main-video")?.srcObject?.getVideoTracks()[0];
    return Boolean(track && !track.muted && track.readyState === "live");
  }), { timeout: 20_000, message: "the doctor's screen shows the arriving video" }).toBe(true);
}

// The text must not show at any moment of the window.
async function neverShows(page, text, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    expect(await page.getByText(text).count(), `"${text}" is showing`).toBe(0);
    await page.waitForTimeout(250);
  }
}

async function allow(party) {
  if (process.env.UAT_PROBE) {
    console.log("probe", await party.page.evaluate(() => new Promise((done) => {
      const seen = []; const start = performance.now(); let frames = 0;
      const step = () => {
        frames += 1;
        const b = document.querySelector('[data-testid="permission-help"] button');
        const r = b?.getBoundingClientRect();
        const now = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}x${Math.round(r.height)} dis=${b.disabled} vis=${getComputedStyle(b).visibility} "${b.textContent}"` : "none";
        if (seen.at(-1)?.[1] !== now) seen.push([Math.round(performance.now() - start), now]);
        if (performance.now() - start < 4000) requestAnimationFrame(step); else done(JSON.stringify({ frames, changes: seen.length, seen: seen.slice(0, 12) }));
      };
      requestAnimationFrame(step);
    })));
  }
  await party.page.evaluate(() => { window.__block = {}; });
  // The page may retry by itself first and take the banner away.
  await banner(party).getByRole("button").first().click({ timeout: 20_000 })
    .then(() => console.log("allow: clicked"), async (e) => console.log("allow: not clicked", (await banner(party).count()) ? await banner(party).innerText() : "banner gone", e.message.slice(0, 600)));
}

const parties = async (browser, baseURL) => ({
  doctor: await newParty(browser, "doctor", null, baseURL),
  patient: await newParty(browser, "patient", null, baseURL),
});
const close = (...list) => Promise.all(list.map((p) => p.context.close()));

test.describe("UAT U1-U7 (faked media)", () => {
  test.skip(!ON, "VITE_RTC_INCALL_PERMISSION_HELP is off");
  test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("U1: blocked camera shows as blocked, never as reconnecting", async ({ browser, baseURL }) => {
    const room = await makeRoom(baseURL);
    const { doctor, patient } = await parties(browser, baseURL);
    try {
      await devices(patient.page, { video: true });
      await join(doctor, room, room.doctorPin);
      await join(patient, room, room.patientPin);
      await expect(camTag(doctor)).toHaveText("Patient's camera is blocked", { timeout: 40_000 });
      await neverShows(doctor.page, RECONNECTING, 20_000);
      await expect(doctor.page.getByText(/Waiting for .* video/)).toHaveCount(0);
    } finally {
      await close(doctor, patient);
    }
  });

  for (const first of ["doctor", "patient"]) {
    for (const [item, kind, media] of [["U2", "camera", "video"], ["U4", "microphone", "audio"]]) {
      test(`${item}: ${kind} allowed after "Don't Allow" reaches the doctor with no Retry or reload (${first} joins first)`, async ({ browser, baseURL }) => {
        const room = await makeRoom(baseURL);
        const { doctor, patient } = await parties(browser, baseURL);
        try {
          await devices(patient.page, { [media]: true });
          const order = [() => join(doctor, room, room.doctorPin), () => join(patient, room, room.patientPin)];
          if (first === "patient") order.reverse();
          await order[0]();
          await order[1]();
          await expect(banner(patient)).toBeVisible({ timeout: 40_000 });
          // The other kind is already flowing: the call itself is up.
          await arrives(doctor.page, media === "video" ? "audio" : "video", 40_000);
          const url = patient.page.url();
          await allow(patient);
          await arrives(doctor.page, media);
          if (media === "video") await onScreen(doctor.page);
          await arrives(patient.page, "video");
          await expect(banner(patient)).toBeHidden({ timeout: 20_000 });
          await expect(media === "video" ? camTag(doctor) : micTag(doctor)).toBeHidden({ timeout: 20_000 });
          expect(patient.page.url()).toBe(url);
          await noOfferLoop(patient);
        } finally {
          await close(doctor, patient);
        }
      });
    }
  }

  for (const [item, kind, media] of [["U2", "camera", "video"], ["U4", "microphone", "audio"]]) {
    test(`${item}: ${kind} allowed while the patient's own offer never went through (fault injected)`, async ({ browser, baseURL }) => {
      const room = await makeRoom(baseURL);
      const { doctor, patient } = await parties(browser, baseURL);
      try {
        await devices(patient.page, { [media]: true, holdOwnOffers: true });
        await join(doctor, room, room.doctorPin);
        await join(patient, room, room.patientPin);
        await expect(banner(patient)).toBeVisible({ timeout: 40_000 });
        await arrives(doctor.page, media === "video" ? "audio" : "video", 40_000);
        await allow(patient);
        await arrives(doctor.page, media);
        if (media === "video") {
          await doctor.page.waitForTimeout(5_000); // any follow-up offer has landed
          await onScreen(doctor.page);
        }
      } finally {
        await close(doctor, patient);
      }
    });
  }

  for (const [item, kind, media] of [["U2", "camera", "video"], ["U4", "microphone", "audio"]]) {
    test(`${item}: appointment call - ${kind} allowed mid-call reaches the doctor`, async ({ browser, baseURL }) => {
      const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
      const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
      const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
      try {
        await devices(patient.page, { [media]: true });
        await doctor.page.goto(url, { waitUntil: "domcontentloaded" });
        await passGate(doctor.page);
        await patient.page.goto(url, { waitUntil: "domcontentloaded" });
        await passGate(patient.page);
        await expect(banner(patient)).toBeVisible({ timeout: 40_000 });
        await arrives(doctor.page, media === "video" ? "audio" : "video", 40_000);
        await allow(patient);
        await arrives(doctor.page, media);
        if (media === "video") await onScreen(doctor.page);
        await expect(banner(patient)).toBeHidden({ timeout: 20_000 });
      } finally {
        await close(doctor, patient);
      }
    });
  }

  test("U3: mic denied - patient sees only the mic problem, camera keeps working, doctor is told the mic is blocked", async ({ browser, baseURL }) => {
    const room = await makeRoom(baseURL);
    const { doctor, patient } = await parties(browser, baseURL);
    try {
      await devices(patient.page, { audio: true, killCameraOnMicDeny: true });
      await join(doctor, room, room.doctorPin);
      await join(patient, room, room.patientPin);
      await expect(banner(patient)).toContainText("Your microphone is blocked", { timeout: 40_000 });
      await arrives(doctor.page, "video", 40_000);
      await expect(micTag(doctor)).toHaveText("Patient's microphone is blocked", { timeout: 20_000 });
      await expect(camTag(doctor)).toHaveCount(0);
      await patient.page.waitForTimeout(5_000); // longer than the camera watch
      await expect(patient.page.getByText(/camera stopped|camera could not start/i)).toHaveCount(0);
      await expect(doctor.page.getByText("Their camera stopped.")).toHaveCount(0);
      expect(await patient.page.evaluate(() => window.__log.join("\n"))).toContain("camera_ended_after_mic_denial");
    } finally {
      await close(doctor, patient);
    }
  });

  for (const [item, label, tag] of [
    ["U5", "muted", micTag],
    ["U6", "camera off", camTag],
  ]) {
    test(`${item}: red "${label}" badge on the tile, both directions`, async ({ browser, baseURL }) => {
      const room = await makeRoom(baseURL);
      const { doctor, patient } = await parties(browser, baseURL);
      try {
        await join(doctor, room, room.doctorPin);
        await join(patient, room, room.patientPin);
        await arrives(doctor.page, "video", 40_000);
        await arrives(patient.page, "video", 40_000);
        for (const [actor, viewer, who] of [[patient, doctor, "Patient"], [doctor, patient, "Doctor"]]) {
          const ctrl = (title) => actor.page.locator(`button[title="${title}"]`).first();
          const [turnOff, turnOn] = item === "U5" ? ["Mute microphone", "Unmute"] : ["Turn camera off", "Turn camera on"];
          await actor.page.mouse.move(200, 200); // the controls hide on their own on phones
          await ctrl(turnOff).click({ force: true });
          await expect(tag(viewer)).toHaveText(`${who} ${label}`, { timeout: 15_000 });
          await expect(tag(viewer)).toHaveAttribute("data-level", "warn");
          if (item === "U6") await neverShows(viewer.page, RECONNECTING, 8_000);
          await ctrl(turnOn).click({ force: true });
          await expect(tag(viewer)).toHaveCount(0, { timeout: 15_000 });
        }
      } finally {
        await close(doctor, patient);
      }
    });
  }

  for (const frozenPlayback of [false, true]) {
    test(`U7: doctor takes over from a second browser, no stale "reconnecting"${frozenPlayback ? " (element frame count frozen, as on Firefox)" : ""}`, async ({ browser, baseURL }) => {
      const room = await makeRoom(baseURL);
      const { doctor, patient } = await parties(browser, baseURL);
      const second = await newParty(browser, "doctor-second", null, baseURL);
      try {
        await devices(second.page, { frozenPlayback });
        await join(doctor, room, room.doctorPin);
        await join(patient, room, room.patientPin);
        await arrives(doctor.page, "video", 40_000);
        await join(second, room, room.doctorPin, { takeover: true });
        await arrives(second.page, "video", 45_000);
        await second.page.waitForTimeout(3_000);
        await neverShows(second.page, RECONNECTING, 15_000);
        await expect(second.page.getByText(/Waiting for .* video/)).toHaveCount(0);
        await arrives(second.page, "video");
      } finally {
        await close(doctor, patient, second);
      }
    });
  }
});
