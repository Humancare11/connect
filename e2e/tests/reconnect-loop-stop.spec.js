// The reconnect loop stops when the other person is gone (VITE_RTC_RECONNECT_CAP=1),
// both call types. Production case (room 365e8663): the doctor's socket was down
// when the patient left, so the doctor missed "left" and asked an empty room for
// an ICE restart every 15-22 s for 35 minutes.
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { adminPost } from "../helpers/adminApi.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_RECONNECT_CAP ?? "").trim());
const RESTART_EVENTS = ["direct-ice-restart-request", "ice-restart-request"];

// The app's shared socket.io client (dev server serves its own module).
const socketHandle = (page) => page.evaluateHandle(async () => (await import("/src/socket.js")).default);

async function countEmits(page) {
  const h = await socketHandle(page);
  try {
    await h.evaluate((s, events) => {
      if (s.__countEmits) return;
      s.__countEmits = true;
      window.__restartEmits = 0;
      const orig = s.emit.bind(s);
      s.emit = (event, ...rest) => {
        if (events.includes(event)) window.__restartEmits += 1;
        return orig(event, ...rest);
      };
    }, RESTART_EVENTS);
  } finally {
    await h.dispose();
  }
}
const restartEmits = (page) => page.evaluate(() => window.__restartEmits || 0);

// Offline long enough to miss an event: no automatic reconnection meanwhile.
async function goOffline(page) {
  const h = await socketHandle(page);
  try {
    await h.evaluate((s) => {
      s.io.reconnection(false);
      s.io.engine?.close();
    });
  } finally {
    await h.dispose();
  }
}
async function comeBack(page) {
  const h = await socketHandle(page);
  try {
    await h.evaluate((s) => {
      s.io.reconnection(true);
      s.connect();
    });
  } finally {
    await h.dispose();
  }
}

async function pinRoom(baseURL) {
  // The admin session saved by global-setup, refreshed when it has expired.
  return adminPost(baseURL, "/api/direct-video-room", { note: "reconnect loop stop", expiresInHours: 24 });
}
async function joinPin(party, roomId, pin) {
  await party.page.goto(`/direct-video-call/${roomId}`);
  await party.page.locator(".dvcall-pin-boxes input").first().click();
  await party.page.keyboard.type(pin);
  await party.page.getByRole("button", { name: "Continue" }).click();
  await party.page.getByRole("button", { name: /Join now/ }).click();
}

test.describe("reconnect loop stops when the peer is gone", () => {
  test.skip(!ON, "VITE_RTC_RECONNECT_CAP is off");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("direct PIN call: doctor offline while the patient leaves, then back - waiting, no restart requests", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });

      await goOffline(doctor.page);
      await patient.page.getByTitle("Leave call").click();
      await patient.page.getByRole("button", { name: "Leave", exact: true }).click();
      await patient.context.close();
      await doctor.page.waitForTimeout(3000);
      await comeBack(doctor.page);

      await expect
        .poll(() => doctor.logs.has(/peer_absent_after_join:STOP_RECOVERY/), { timeout: 30_000, message: "doctor stood recovery down" })
        .toBe(true);
      await countEmits(doctor.page);
      await doctor.page.waitForTimeout(40_000);
      expect(await restartEmits(doctor.page), "restart requests after standing down").toBe(0);
    } finally {
      await doctor.context.close();
      await patient.context.close().catch(() => {});
    }
  });

  test("appointment call: doctor offline while the patient leaves, then back - waiting, no restart requests", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });

      await goOffline(doctor.page);
      await patient.page.getByTitle("Leave call").click();
      await patient.page.locator(".hc-vc__confirm-btn--danger", { hasText: "Leave Call" }).click();
      await patient.context.close();
      await doctor.page.waitForTimeout(3000);
      await comeBack(doctor.page);

      await expect
        .poll(() => doctor.logs.has(/peer_absent_after_join/), { timeout: 30_000, message: "doctor stood recovery down" })
        .toBe(true);
      await expect(doctor.page.getByText(/Patient has left the call|The patient left the call/)).toBeVisible({ timeout: 10_000 });
      await countEmits(doctor.page);
      await doctor.page.waitForTimeout(40_000);
      expect(await restartEmits(doctor.page), "restart requests after standing down").toBe(0);
    } finally {
      await doctor.context.close();
      await patient.context.close().catch(() => {});
    }
  });

  test("appointment call: the peer comes back after the stop - the call resumes", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    let patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });
      await goOffline(doctor.page);
      await patient.page.getByTitle("Leave call").click();
      await patient.page.locator(".hc-vc__confirm-btn--danger", { hasText: "Leave Call" }).click();
      await patient.context.close();
      await doctor.page.waitForTimeout(3000);
      await comeBack(doctor.page);
      await expect.poll(() => doctor.logs.has(/peer_absent_after_join/), { timeout: 30_000 }).toBe(true);

      patient = await newParty(browser, "patient-again", PATIENT_STATE, baseURL);
      await patient.page.goto(url, { waitUntil: "domcontentloaded" });
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor after patient returns" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient after return" }),
      ]);
    } finally {
      await doctor.context.close();
      await patient.context.close().catch(() => {});
    }
  });
});
