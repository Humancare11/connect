// "Doctor left - waiting" and the final "Consultation ended" (VITE_RTC_PEER_LEFT_STATES=1),
// both call types. The alone countdown is shortened with the dev-only
// sessionStorage key "hc-e2e-alone-ms" ("aloneMs,promptMs").
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { adminPost } from "../helpers/adminApi.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { dropSocket } from "../helpers/resilience.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_PEER_LEFT_STATES ?? "").trim());
const ALONE = "4000,4000";

async function shortAloneTimer(page, value = ALONE) {
  await page.addInitScript((v) => window.sessionStorage.setItem("hc-e2e-alone-ms", v), value);
}

const prompt = (page) => page.getByTestId("alone-prompt");
const ended = (page) => page.getByTestId("consultation-ended");

async function pinRoom(baseURL) {
  // The admin session saved by global-setup, refreshed when it has expired.
  return adminPost(baseURL, "/api/direct-video-room", { note: "consultation ended", expiresInHours: 24 });
}

async function joinPin(party, roomId, pin) {
  await party.page.goto(`/direct-video-call/${roomId}`);
  await party.page.locator(".dvcall-pin-boxes input").first().click();
  await party.page.keyboard.type(pin);
  await party.page.getByRole("button", { name: "Continue" }).click();
  const joinNow = party.page.getByRole("button", { name: /Join now/ });
  const takeover = party.page.getByRole("button", { name: "Disconnect other device and join here" });
  // The same PIN coming back from a new tab can still find its old seat held:
  // take it over, as the person would.
  await expect(joinNow.or(takeover)).toBeVisible({ timeout: 30_000 });
  if (await takeover.isVisible()) await takeover.click();
  await joinNow.click();
}

async function directDoctorLeaves(doctor) {
  await doctor.page.getByTitle("Leave call").click();
  await doctor.page.getByRole("button", { name: "Leave", exact: true }).click();
}

async function appointmentDoctorLeaves(doctor) {
  await doctor.page.getByTitle("Leave or complete appointment").click();
  await doctor.page.locator(".hc-vc__confirm-btn--danger", { hasText: "Leave Call" }).click();
}

test.describe("consultation ended (Meet style)", () => {
  test.skip(!ON, "VITE_RTC_PEER_LEFT_STATES is off");
  test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("direct PIN call: doctor leaves, patient waits, is asked, then sees Consultation ended", async ({ browser, baseURL }) => {
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await shortAloneTimer(patient.page);
      await shortAloneTimer(doctor.page);
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });

      await directDoctorLeaves(doctor);
      await expect(patient.page.getByText("The doctor left the call. Waiting for the doctor to rejoin.")).toBeVisible({ timeout: 20_000 });
      await expect(prompt(patient.page)).toBeVisible({ timeout: 15_000 });
      await expect(prompt(patient.page)).toContainText("Are you still there?");
      await expect(ended(patient.page)).toBeVisible({ timeout: 15_000 });
      await expect(ended(patient.page)).toHaveAttribute("data-reason", "alone");
      await expect(ended(patient.page)).toContainText("Consultation ended");
      await expect(ended(patient.page).getByRole("button", { name: "Rejoin" })).toBeVisible();
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("direct PIN call: Stay keeps the patient in, and the doctor's return clears the waiting line", async ({ browser, baseURL }) => {
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      // Longer here: the doctor's rejoin must fit before the next prompt.
      await shortAloneTimer(patient.page, "12000,20000");
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });

      await directDoctorLeaves(doctor);
      await expect(prompt(patient.page)).toBeVisible({ timeout: 30_000 });
      await prompt(patient.page).getByRole("button", { name: "Stay in the call" }).click();
      await expect(prompt(patient.page)).toBeHidden();
      await expect(ended(patient.page)).toHaveCount(0);

      // The doctor comes back (a fresh tab, PIN again) before the next prompt: the call resumes.
      await doctor.context.close();
      const doctorAgain = await newParty(browser, "doctor-again", null, baseURL);
      try {
        await joinPin(doctorAgain, room.roomId, doctorPin);
        await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient after doctor returns" });
        await expect(patient.page.getByText("The doctor left the call. Waiting for the doctor to rejoin.")).toBeHidden();
        await patient.page.waitForTimeout(10_000);
        await expect(prompt(patient.page)).toBeHidden();
        await expect(ended(patient.page)).toHaveCount(0);
      } finally {
        await doctorAgain.context.close();
      }
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("direct PIN call: a patient waiting for the doctor's first join is never ended", async ({ browser, baseURL }) => {
    const { room, patientPin } = await pinRoom(baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await shortAloneTimer(patient.page);
      await joinPin(patient, room.roomId, patientPin);
      await patient.page.waitForTimeout(15_000);
      await expect(prompt(patient.page)).toHaveCount(0);
      await expect(ended(patient.page)).toHaveCount(0);
    } finally {
      await patient.context.close();
    }
  });

  test("direct PIN call: the doctor is never ended when the patient leaves", async ({ browser, baseURL }) => {
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await shortAloneTimer(doctor.page);
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });
      await patient.page.getByTitle("Leave call").click();
      await patient.page.getByRole("button", { name: "Leave", exact: true }).click();
      await expect(doctor.page.getByText("The patient left the call. Waiting for the patient to rejoin.")).toBeVisible({ timeout: 20_000 });
      await doctor.page.waitForTimeout(12_000);
      await expect(prompt(doctor.page)).toHaveCount(0);
      await expect(ended(doctor.page)).toHaveCount(0);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("direct PIN call: admin force-end shows Consultation ended", async ({ browser, baseURL }) => {
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });
      await adminPost(baseURL, `/api/direct-video-room/${room.roomId}/force-end`);
      await expect(ended(patient.page)).toBeVisible({ timeout: 20_000 });
      await expect(ended(patient.page)).toHaveAttribute("data-reason", "admin");
      await expect(ended(patient.page)).toContainText("The admin ended this consultation.");
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: doctor leaves, patient waits, is asked, then sees Consultation ended", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await shortAloneTimer(patient.page);
      await shortAloneTimer(doctor.page);
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });

      await appointmentDoctorLeaves(doctor);
      await expect(patient.page.getByText("The doctor left the call. Waiting for the doctor to rejoin.")).toBeVisible({ timeout: 20_000 });
      await expect(prompt(patient.page)).toBeVisible({ timeout: 15_000 });
      await expect(ended(patient.page)).toBeVisible({ timeout: 15_000 });
      await expect(ended(patient.page)).toContainText("The doctor left the consultation.");
      await expect(ended(patient.page).getByRole("button", { name: "Go to dashboard" })).toBeVisible();
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: the doctor's dropped connection shows 'connection dropped', not an end", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await shortAloneTimer(patient.page);
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });
      // The doctor's socket drops (the media may live on): no end while only dropped.
      await dropSocket(doctor.page);
      await patient.page.waitForTimeout(10_000);
      await expect(ended(patient.page)).toHaveCount(0);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });
});
