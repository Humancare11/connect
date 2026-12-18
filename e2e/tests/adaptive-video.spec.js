// Weak network (VITE_RTC_ADAPTIVE_VIDEO builds): fake "how our media is
// arriving" numbers, then check the camera sender really changes, audio keeps
// flowing and nothing rebuilds. Without VITE_RTC_VIDEO_PAUSE audio-only is only
// ever a button (the offer). With it (2.5) the weak-network notice replaces the
// offer, video pauses by itself after a long bad spell at the lowest picture
// and comes back by itself, "Audio only" pauses it until "Turn video back on",
// and both sides are told; the sound is never touched.
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom, createFreshAppointment } from "../helpers/directRoomSeed.js";
import { expect, newParty, readInbound, test, waitForVideoFlowing } from "../helpers/harness.js";
import { ensureBackendUp } from "../helpers/resilience.js";

// Replaces only the remote-inbound-rtp numbers, only while window.__net is set.
const FAKE_NETWORK = () => {
  const proto = window.RTCPeerConnection.prototype;
  const real = proto.getStats;
  proto.getStats = async function getStats(...args) {
    const report = await real.apply(this, args);
    if (!window.__net) return report;
    const copy = new Map();
    report.forEach((value, key) => {
      copy.set(key, value.type === "remote-inbound-rtp" ? { id: value.id, type: value.type, kind: value.kind, ...window.__net } : value);
    });
    return copy;
  };
};

const setNetwork = (party, net) => party.page.evaluate((n) => { window.__net = n; }, net);
const BAD = { fractionLost: 0.15, roundTripTime: 0.6 };
const GOOD = { fractionLost: 0, roundTripTime: 0.05 };

const cameraEncoding = (party) =>
  party.page.evaluate(() => {
    const pc = window.__e2e.pcs.filter((p) => p.signalingState !== "closed" && p.getTransceivers().length).pop();
    const e = pc.getSenders().find((s) => s.track?.kind === "video").getParameters().encodings[0];
    return { maxBitrate: e.maxBitrate ?? null, scale: e.scaleResolutionDownBy ?? 1, fps: e.maxFramerate ?? null };
  });

async function expectScale(party, scale, timeout) {
  await expect.poll(async () => (await cameraEncoding(party)).scale, { timeout, intervals: [1000] }).toBe(scale);
}

async function expectAudioFlowing(party) {
  const before = (await readInbound(party.page)).audio.bytes;
  await party.page.waitForTimeout(3000);
  expect((await readInbound(party.page)).audio.bytes).toBeGreaterThan(before);
}

const rebuilds = (party) => party.logs.count(/requestPcRebuild:START/);
const offer = (party) => party.page.getByTestId("audio-only-offer");
const notice = (party) => party.page.getByTestId("weak-network-notice");

const on = (v) => v === "true" || v === "1"; // as isAdaptiveVideoEnabled / isVideoPauseEnabled
const ADAPTIVE = on(process.env.VITE_RTC_ADAPTIVE_VIDEO);
const PAUSE = ADAPTIVE && on(process.env.VITE_RTC_VIDEO_PAUSE);

// Paused = the camera sender's encoding is inactive (applyVideoPause).
const cameraActive = (party) =>
  party.page.evaluate(() => {
    const pc = window.__e2e.pcs.filter((p) => p.signalingState !== "closed" && p.getTransceivers().length).pop();
    return pc.getSenders().find((s) => s.track?.kind === "video").getParameters().encodings[0].active !== false;
  });
async function expectActive(party, active, timeout) {
  await expect.poll(() => cameraActive(party), { timeout, intervals: [1000] }).toBe(active);
}

test.describe("weak network", () => {
  test.skip(!ADAPTIVE, "needs VITE_RTC_ADAPTIVE_VIDEO=true or 1");
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(240_000);
    await ensureBackendUp();
  });

  test(`appointment: steps down, ${PAUSE ? "pauses video by itself and resumes" : "offers audio-only"}, steps back up`, async ({ browser, baseURL }) => {
    const { appointmentId } = await createFreshAppointment({
      mongoUri: LOCAL_MONGO_URI,
      doctorEmail: process.env.TEST_DOCTOR_EMAIL,
      patientEmail: process.env.TEST_PATIENT_EMAIL,
    });
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await patient.context.addInitScript(FAKE_NETWORK);
      await patient.page.goto(`/video-call/${appointmentId}`, { waitUntil: "domcontentloaded" });
      await doctor.page.goto(`/video-call/${appointmentId}`, { waitUntil: "domcontentloaded" });
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" }),
      ]);
      const normal = await cameraEncoding(patient);
      expect(normal).toEqual({ maxBitrate: 1_200_000, scale: 1, fps: 30 });

      await setNetwork(patient, BAD);
      await expectScale(patient, 1.5, 30_000);
      await expectScale(patient, 4, 40_000);
      expect(await cameraEncoding(patient)).toEqual({ maxBitrate: 150_000, scale: 4, fps: 15 });
      if (PAUSE) {
        // The warning, never the old offer; dismissing only hides it.
        await expect(notice(patient)).toContainText("Your network is weak", { timeout: 15_000 });
        await expect(offer(patient)).toHaveCount(0);
        await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor, lowest level" });
        await notice(patient).getByRole("button", { name: "Dismiss" }).click();
        await expect(notice(patient)).toHaveCount(0);

        // Still bad at the lowest picture for PAUSE_AFTER_MS (15 s): video
        // pauses by itself, the camera stays "on", both sides are told, sound goes on.
        await expectActive(patient, false, 40_000);
        await expect(notice(patient)).toContainText("Your video is paused");
        await expect(notice(doctor)).toContainText("Their video is paused", { timeout: 15_000 });
        await expect(patient.page.getByTitle("Turn camera off")).toBeVisible();
        await expectAudioFlowing(doctor);

        // Good again: resumes by itself (UP_AFTER_MS, 30 s), both notices go.
        await setNetwork(patient, GOOD);
        await expectActive(patient, true, 60_000);
        await expect(notice(doctor)).toHaveCount(0, { timeout: 15_000 });
        await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor, after resume" });
      } else {
        await expect(offer(patient)).toBeVisible({ timeout: 30_000 });
        // A choice, never automatic.
        await expect(patient.page.getByTitle("Turn camera off")).toBeVisible();
        await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor, lowest level" });
        await expectAudioFlowing(doctor);

        await offer(patient).getByRole("button", { name: "Turn camera off" }).click();
        await expect(offer(patient)).toHaveCount(0);
        await expect(patient.page.getByTitle("Turn camera on")).toBeVisible();
        await expectAudioFlowing(doctor);
        await patient.page.getByTitle("Turn camera on").click();
      }

      await setNetwork(patient, GOOD);
      await expectScale(patient, 2, 50_000);
      await expectScale(patient, 1.5, 50_000);
      await expectScale(patient, 1, 50_000);
      expect(await cameraEncoding(patient)).toEqual(normal);
      expect(await rebuilds(patient)).toBe(0);
      expect(await rebuilds(doctor)).toBe(0);
      await expect(doctor.page.locator(".hc-vc__video-paused")).toHaveCount(0);
      await expect(notice(patient)).toHaveCount(0);
      await expect(notice(doctor)).toHaveCount(0);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test(`guest: lowered and ${PAUSE ? "'Audio only' pauses video until 'Turn video back on'" : "offered the same way, dismissable"}`, async ({ browser, baseURL }) => {
    const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await guest.context.addInitScript(FAKE_NETWORK);
      for (const [party, name] of [[host, "Host W"], [guest, "Guest W"]]) {
        await party.page.goto(`/direct-video-call/${roomId}`, { waitUntil: "domcontentloaded" });
        await party.page.getByLabel("Your name").fill(name);
        await party.page.getByRole("button", { name: "Join now" }).click();
      }
      await Promise.all([
        waitForVideoFlowing(host.page, { timeoutMs: 40_000, label: "host" }),
        waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest" }),
      ]);

      await setNetwork(guest, BAD);
      await expectScale(guest, 4, 60_000);
      if (PAUSE) {
        // Before the 15 s automatic pause: the person chooses audio only.
        await expect(notice(guest)).toContainText("Your network is weak", { timeout: 10_000 });
        await expect(offer(guest)).toHaveCount(0);
        await notice(guest).getByRole("button", { name: "Audio only" }).click();
        await expectActive(guest, false, 5_000);
        await expect(notice(guest)).toContainText("Your video is paused");
        await expect(notice(host)).toContainText("Their video is paused", { timeout: 15_000 });
        await expect(guest.page.getByTitle("Turn camera off")).toBeVisible();
        await expectAudioFlowing(host);

        // A chosen pause never ends by itself, even on a good network.
        await setNetwork(guest, GOOD);
        await guest.page.waitForTimeout(35_000); // > UP_AFTER_MS
        expect(await cameraActive(guest)).toBe(false);

        await notice(guest).getByRole("button", { name: "Turn video back on" }).click();
        await expectActive(guest, true, 5_000);
        await expect(notice(host)).toHaveCount(0, { timeout: 15_000 });
        await waitForVideoFlowing(host.page, { timeoutMs: 20_000, label: "host, video back on" });
        await expectAudioFlowing(host);
      } else {
        await expect(offer(guest)).toBeVisible({ timeout: 30_000 });
        await offer(guest).getByRole("button", { name: "Not now" }).click();
        await guest.page.waitForTimeout(6000);
        await expect(offer(guest)).toHaveCount(0);
        await expect(guest.page.getByTitle("Turn camera off")).toBeVisible();
        await waitForVideoFlowing(host.page, { timeoutMs: 20_000, label: "host, lowest level" });
        await expectAudioFlowing(host);
      }
      expect(await rebuilds(guest)).toBe(0);
      expect(await rebuilds(host)).toBe(0);
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });
});
