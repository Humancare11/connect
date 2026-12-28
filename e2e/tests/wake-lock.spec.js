// Screen Wake Lock during a call (VITE_RTC_WAKE_LOCK=1), both call types.
// navigator.wakeLock is replaced by a recorder so this runs on every browser.
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom } from "../helpers/directRoomSeed.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_WAKE_LOCK ?? "").trim());

const FAKE_WAKE_LOCK = () => {
  window.__wl = { requests: 0, releases: 0, current: null };
  let hidden = false;
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  window.__wlSetHidden = (h) => {
    hidden = h;
    if (h && window.__wl.current) window.__wl.current.release();
    document.dispatchEvent(new Event("visibilitychange"));
  };
  Object.defineProperty(navigator, "wakeLock", {
    configurable: true,
    value: {
      request: async () => {
        window.__wl.requests += 1;
        const handlers = [];
        const s = {
          released: false,
          addEventListener: (t, fn) => handlers.push(fn),
          release: async () => {
            if (s.released) return;
            s.released = true;
            window.__wl.releases += 1;
            if (window.__wl.current === s) window.__wl.current = null;
            handlers.forEach((fn) => fn());
          },
        };
        window.__wl.current = s;
        return s;
      },
    },
  });
};

const wl = (page) => page.evaluate(() => ({ ...window.__wl, held: Boolean(window.__wl.current) }));

async function checkLifecycle(page, label) {
  await expect.poll(async () => (await wl(page)).held, { timeout: 20_000, message: `${label}: lock held in the call` }).toBe(true);
  // Hidden: the browser drops the lock. Visible again: the page takes it again.
  await page.evaluate(() => window.__wlSetHidden(true));
  await expect.poll(async () => (await wl(page)).held, { message: `${label}: dropped while hidden` }).toBe(false);
  const before = (await wl(page)).requests;
  await page.evaluate(() => window.__wlSetHidden(false));
  await expect.poll(async () => (await wl(page)).requests, { message: `${label}: asked again when visible` }).toBe(before + 1);
  await expect.poll(async () => (await wl(page)).held).toBe(true);
}

test.describe("screen wake lock", () => {
  test.skip(!ON, "VITE_RTC_WAKE_LOCK is off");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(120_000));

  test("direct call: held during the call, taken again when visible, released on leave", async ({ browser, baseURL }) => {
    const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await host.context.addInitScript(FAKE_WAKE_LOCK);
      await guest.context.addInitScript(FAKE_WAKE_LOCK);
      for (const [p, name] of [[host, "E2E Host"], [guest, "E2E Guest"]]) {
        await p.page.goto(`/direct-video-call/${roomId}`);
        await p.page.getByLabel("Your name").fill(name);
        await p.page.getByRole("button", { name: "Join now" }).click();
      }
      await waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest" });
      await checkLifecycle(guest.page, "guest");
      await guest.page.getByTitle("Leave call").click();
      await guest.page.getByRole("button", { name: "Leave", exact: true }).click();
      await expect.poll(async () => (await wl(guest.page)).held, { message: "released on leave" }).toBe(false);
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  test("appointment call: held during the call and taken again when visible", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await doctor.context.addInitScript(FAKE_WAKE_LOCK);
      await patient.context.addInitScript(FAKE_WAKE_LOCK);
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" });
      await checkLifecycle(patient.page, "patient");
      await checkLifecycle(doctor.page, "doctor");
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("no wake lock API: the call still works", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await patient.context.addInitScript(() => {
        try {
          Object.defineProperty(navigator, "wakeLock", { configurable: true, value: undefined });
        } catch {
          /* ignore */
        }
      });
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await Promise.all([
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" }),
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" }),
      ]);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });
});
