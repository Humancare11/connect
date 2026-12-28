// "Patient's microphone is blocked" badges stay on the other side
// (VITE_RTC_INCALL_PERMISSION_HELP=1 + VITE_RTC_BLOCKED_BADGE=1), both call types
// and both directions: through a socket drop of the viewer (which resets what it
// knew) and while the media connection is down.
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { adminPost } from "../helpers/adminApi.js";
import { expect, newParty, passGate, simulateStall, test } from "../helpers/harness.js";
import { dropSocket, waitForSocketConnected } from "../helpers/resilience.js";

const on = (name) => /^(1|true|on|yes)$/i.test(String(process.env[name] ?? "").trim());
const ON = on("VITE_RTC_INCALL_PERMISSION_HELP") && on("VITE_RTC_BLOCKED_BADGE");

const micTag = (page) => page.getByTestId("peer-mic-tag");
const camTag = (page) => page.getByTestId("peer-cam-tag");

async function blockDevices(page, { audio = false, video = false }) {
  await page.context().clearPermissions();
  await page.addInitScript(({ audio, video }) => {
    delete window.HTMLUserMediaElement;
    window.__block = { audio, video };
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => {
      const b = window.__block || {};
      if ((c?.video && b.video) || (c?.audio && b.audio)) {
        return Promise.reject(new DOMException("Permission denied (e2e)", "NotAllowedError"));
      }
      return real(c);
    };
  }, { audio, video });
}

async function pinRoom(baseURL) {
  // The admin session saved by global-setup, refreshed when it has expired.
  return adminPost(baseURL, "/api/direct-video-room", { note: "blocked badge", expiresInHours: 24 });
}
async function joinPin(party, roomId, pin) {
  await party.page.goto(`/direct-video-call/${roomId}`);
  await party.page.locator(".dvcall-pin-boxes input").first().click();
  await party.page.keyboard.type(pin);
  await party.page.getByRole("button", { name: "Continue" }).click();
  await party.page.getByRole("button", { name: /Join now/ }).click();
}

async function appointmentPair(browser, baseURL) {
  const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
  const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
  return { doctor, patient, url: `/video-call/${process.env.TEST_APPOINTMENT_ID}` };
}

test.describe("blocked badges stay visible", () => {
  test.skip(!ON, "VITE_RTC_INCALL_PERMISSION_HELP and VITE_RTC_BLOCKED_BADGE must be on");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("direct PIN call: patient mic+camera blocked - doctor keeps both badges across its own socket drop", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await blockDevices(patient.page, { audio: true, video: true });
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await expect(micTag(doctor.page)).toContainText("Patient's microphone is blocked", { timeout: 40_000 });
      await expect(camTag(doctor.page)).toContainText("Patient's camera is blocked");

      await dropSocket(doctor.page);
      await waitForSocketConnected(doctor.page);
      await expect(micTag(doctor.page)).toContainText("Patient's microphone is blocked", { timeout: 15_000 });
      await expect(camTag(doctor.page)).toBeVisible();
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("direct PIN call: doctor microphone blocked - the patient sees it", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await blockDevices(doctor.page, { audio: true });
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await expect(micTag(patient.page)).toContainText("Doctor's microphone is blocked", { timeout: 40_000 });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: patient mic+camera blocked - doctor keeps the badges across its socket drop and a media stall", async ({ browser, baseURL }) => {
    const { doctor, patient, url } = await appointmentPair(browser, baseURL);
    try {
      await blockDevices(patient.page, { audio: true, video: true });
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await passGate(patient.page);
      await expect(micTag(doctor.page)).toContainText("Patient's microphone is blocked", { timeout: 40_000 });
      await expect(camTag(doctor.page)).toContainText("Patient's camera is blocked");

      await dropSocket(doctor.page);
      await waitForSocketConnected(doctor.page);
      await expect(micTag(doctor.page)).toBeVisible({ timeout: 15_000 });

      // The media connection is down: the badge is about the device, not the media.
      await simulateStall(doctor.page);
      await doctor.page.waitForTimeout(3_000);
      await expect(micTag(doctor.page)).toBeVisible();
      await expect(camTag(doctor.page)).toBeVisible();
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: doctor camera blocked - the patient sees it", async ({ browser, baseURL }) => {
    const { doctor, patient, url } = await appointmentPair(browser, baseURL);
    try {
      await blockDevices(doctor.page, { video: true });
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await passGate(doctor.page);
      await expect(camTag(patient.page)).toContainText("Doctor's camera is blocked", { timeout: 40_000 });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });
});
