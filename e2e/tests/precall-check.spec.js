// Pre-call check (appointment waiting screen, guest pre-join): it warns, and
// never blocks or delays joining.
import { request } from "@playwright/test";
import { ADMIN_STATE, DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom, createFreshAppointment } from "../helpers/directRoomSeed.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { ensureBackendUp, startTurn, stopTurn, turnAvailable } from "../helpers/resilience.js";

const INSTAGRAM_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 Instagram 300.0.0.0";
const panel = (party) => party.page.getByTestId("precall-check");

const freshAppointment = () =>
  createFreshAppointment({
    mongoUri: LOCAL_MONGO_URI,
    doctorEmail: process.env.TEST_DOCTOR_EMAIL,
    patientEmail: process.env.TEST_PATIENT_EMAIL,
  });

async function precheckLines(baseURL, appointmentId) {
  const admin = await request.newContext({ baseURL, storageState: ADMIN_STATE });
  try {
    const report = await (await admin.get(`/api/call-reports/${appointmentId}`)).json();
    return (report.timeline || []).filter((e) => e.type === "precall_check").map((e) => e.summary);
  } finally {
    await admin.dispose();
  }
}

test.describe("pre-call check", () => {
  test.skip(!turnAvailable(), "E2E_TURN_DIR is not set");
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(180_000);
    await ensureBackendUp();
  });
  test.afterEach(async () => {
    await stopTurn();
  });

  test("appointment: results on the waiting screen and in the call report, in-app browser warned", async ({
    browser,
    baseURL,
  }) => {
    await startTurn();
    const { appointmentId } = await freshAppointment();
    // No permission grant: with it, this Chromium cannot reach a loopback TURN
    // server at all (see helpers/relayCall.js).
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL, {
      userAgent: INSTAGRAM_UA,
      permissions: [],
    });
    try {
      await patient.page.goto(`/video-call/${appointmentId}`, { waitUntil: "domcontentloaded" });
      await expect(panel(patient)).toContainText("Camera ready.", { timeout: 30_000 });
      await expect(panel(patient)).toContainText("Microphone ready.");
      // The local relay offers UDP only, so only UDP is tested.
      await expect(panel(patient)).toContainText("Call relay reachable.", { timeout: 15_000 });
      await expect(panel(patient)).toContainText("instead of the Instagram browser");
      await expect
        .poll(() => precheckLines(baseURL, appointmentId), { timeout: 20_000 })
        .toEqual(["Patient's pre-call check: camera pass, microphone pass, browser fail, UDP relay pass"]);
    } finally {
      await patient.context.close();
    }
  });

  test("appointment: an unreachable relay only warns - the call still connects", async ({ browser, baseURL }) => {
    await stopTurn();
    const { appointmentId } = await freshAppointment();
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      const url = `/video-call/${appointmentId}`;
      await patient.page.goto(url, { waitUntil: "domcontentloaded" });
      await expect(panel(patient)).toContainText("Could not reach the call relay", { timeout: 40_000 });
      await doctor.page.goto(url, { waitUntil: "domcontentloaded" });
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" }),
      ]);
      await expect(panel(patient)).toHaveCount(0);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("guest: shown on the pre-join screen while Join stays enabled", async ({ browser, baseURL }) => {
    await stopTurn();
    const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI });
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await guest.page.goto(`/direct-video-call/${roomId}`);
      await guest.page.getByLabel("Your name").fill("E2E Guest");
      await expect(guest.page.getByRole("button", { name: "Join now" })).toBeEnabled();
      await expect(panel(guest)).toContainText("Camera ready.", { timeout: 30_000 });
      await expect(panel(guest)).toContainText("Could not reach the call relay", { timeout: 20_000 });
      await expect(guest.page.getByRole("button", { name: "Join now" })).toBeEnabled();
    } finally {
      await guest.context.close();
    }
  });
});
