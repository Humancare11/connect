// "appointment-updated" goes to the patient's (and the doctor's) personal room for
// every appointment they have. Closing ANOTHER appointment of the same people must
// not touch the running call; closing this one must still end it.
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createFreshAppointment, createSuperAdmin } from "../helpers/directRoomSeed.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { dropSocket, ensureBackendUp, injectServerReply } from "../helpers/resilience.js";

// The completed screen leaves the page 4 s after it appears: watch past that.
const WATCH_MS = 7_000;

let admin; // super admin session: an ordinary admin may not cancel bookings

const freshAppointment = async () => {
  const { appointmentId } = await createFreshAppointment({
    mongoUri: LOCAL_MONGO_URI,
    doctorEmail: process.env.TEST_DOCTOR_EMAIL,
    patientEmail: process.env.TEST_PATIENT_EMAIL,
    isTesting: true, // never messages anyone
  });
  return appointmentId;
};

async function closeBooking(appointmentId, how) {
  const res =
    how === "complete"
      ? await admin.post(`/api/admin/bookings/${appointmentId}/auto-complete`)
      : await admin.post(`/api/admin/bookings/${appointmentId}/cancel`, { data: { reason: "Testing booking" } });
  expect(res.ok(), `${how} booking: HTTP ${res.status()} ${(await res.text()).slice(0, 200)}`).toBe(true);
}

// Every "appointment-updated" this page received, read off the wire, so "nothing
// happened" cannot pass just because the event never came.
function watchUpdates(page) {
  const seen = [];
  page.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      const text = String(payload);
      if (text.includes('"appointment-updated"')) seen.push(text);
    }),
  );
  return (appointmentId) => seen.some((text) => text.includes(appointmentId));
}

const completedOverlay = (page) => page.locator(".hc-vc__completed-overlay");
const errorGate = (page) => page.locator(".hc-vc__gate");
const doctorBanner = (page) => page.locator(".hc-vc__error-bar", { hasText: "by an administrator" });

async function startCall(browser, baseURL) {
  const appointmentId = await freshAppointment();
  const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
  const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
  const got = { doctor: watchUpdates(doctor.page), patient: watchUpdates(patient.page) };
  const close = async () => {
    await doctor.context.close();
    await patient.context.close();
  };
  try {
    for (const party of [doctor, patient]) {
      await party.page.goto(`/video-call/${appointmentId}`, { waitUntil: "domcontentloaded" });
    }
    await Promise.all([
      waitForVideoFlowing(doctor.page, { timeoutMs: 45_000, label: "doctor" }),
      waitForVideoFlowing(patient.page, { timeoutMs: 45_000, label: "patient" }),
    ]);
  } catch (err) {
    await close();
    throw err;
  }
  return { appointmentId, doctor, patient, got, close };
}

test.describe("appointment-updated is checked against this call's appointment", () => {
  test.skip(!process.env.TEST_ADMIN_EMAIL || Boolean(process.env.E2E_BASE_URL), "needs the throwaway local database");

  test.beforeAll(async ({ baseURL }) => {
    const login = await createSuperAdmin({ mongoUri: LOCAL_MONGO_URI });
    admin = await request.newContext({ baseURL });
    const res = await admin.post("/api/auth/admin-login", { data: login });
    expect(res.ok(), `super admin login: HTTP ${res.status()}`).toBe(true);
  });
  test.afterAll(async () => admin?.dispose());
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(150_000);
    await ensureBackendUp();
  });

  for (const how of ["complete", "cancel"]) {
    for (const side of ["patient", "doctor"]) {
      test(`${side}: another appointment is closed (${how}) - this call goes on`, async ({ browser, baseURL }) => {
        const call = await startCall(browser, baseURL);
        try {
          const otherId = await freshAppointment();
          await closeBooking(otherId, how);
          await expect.poll(() => call.got[side](otherId), { message: `${side} received the other booking's update`, timeout: 15_000 }).toBe(true);

          const { page } = call[side];
          await page.waitForTimeout(WATCH_MS);
          await expect(completedOverlay(page)).toHaveCount(0);
          await expect(errorGate(page)).toHaveCount(0);
          await expect(doctorBanner(page)).toHaveCount(0);
          expect(new URL(page.url()).pathname).toBe(`/video-call/${call.appointmentId}`);
          await waitForVideoFlowing(page, { timeoutMs: 15_000, label: `${side} after the other booking closed` });
        } finally {
          await call.close();
        }
      });
    }
  }

  test("this appointment is completed: patient sees the completed screen, doctor the notice", async ({ browser, baseURL }) => {
    const call = await startCall(browser, baseURL);
    try {
      await closeBooking(call.appointmentId, "complete");
      await Promise.all([
        expect(completedOverlay(call.patient.page)).toBeVisible({ timeout: 15_000 }),
        expect(doctorBanner(call.doctor.page)).toContainText("marked complete by an administrator", { timeout: 15_000 }),
      ]);
      await call.patient.page.waitForURL((u) => !u.pathname.startsWith("/video-call"), { timeout: 15_000 });
    } finally {
      await call.close();
    }
  });

  test("this appointment is cancelled: patient's call ends, doctor sees the notice", async ({ browser, baseURL }) => {
    const call = await startCall(browser, baseURL);
    try {
      await closeBooking(call.appointmentId, "cancel");
      await Promise.all([
        expect(errorGate(call.patient.page)).toContainText("This appointment was cancelled by an administrator.", { timeout: 15_000 }),
        expect(doctorBanner(call.doctor.page)).toContainText("cancelled by an administrator", { timeout: 15_000 }),
      ]);
    } finally {
      await call.close();
    }
  });

  test("closed while offline (no appointmentId in the reply): the patient still gets the completed screen", async ({ browser, baseURL }) => {
    const call = await startCall(browser, baseURL);
    try {
      const { page } = call.patient;
      await injectServerReply(page, "join-appointment-room", [
        "room-access-denied",
        { reason: "appointment_ended", msg: "This appointment has ended.", appointmentStatus: "complete" },
      ]);
      await dropSocket(page);
      await expect(completedOverlay(page)).toBeVisible({ timeout: 30_000 });
    } finally {
      await call.close();
    }
  });
});
