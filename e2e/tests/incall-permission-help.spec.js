// In-call permission help (VITE_RTC_INCALL_PERMISSION_HELP=1, VITE_RTC_PRECALL_BLOCK=0):
// a guest whose microphone/camera is blocked is in the call, sees the
// "Allow microphone and camera" banner, the other person sees the mic as
// off/blocked, and fixing the permission starts media WITHOUT a reload.
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, newParty, overrideGetUserMedia, passGate, setGumMode, test, waitForVideoFlowing } from "../helpers/harness.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_INCALL_PERMISSION_HELP ?? "").trim());

async function joinAsGuest(party, roomId, name) {
  await party.page.goto(`/direct-video-call/${roomId}`);
  await party.page.getByLabel("Your name").fill(name);
  await party.page.getByRole("button", { name: "Join now" }).click();
}

const banner = (party) => party.page.getByTestId("permission-help");
const micTag = (party) => party.page.getByTestId("peer-mic-tag");
const camTag = (party) => party.page.getByTestId("peer-cam-tag");
const peerLine = (party) => party.page.getByTestId("peer-line");
const peerBadge = micTag;

// Block (not grant) camera and/or microphone for a page, like a blocked site.
async function blockDevices(page, { audio = false, video = false }) {
  await page.context().clearPermissions();
  await page.addInitScript(({ audio, video }) => {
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
// The person allows it in browser settings and comes back to the page.
async function allowAgain(page) {
  await page.evaluate(() => { window.__block = {}; });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
}

test.describe("in-call permission help", () => {
  test.skip(!ON, "VITE_RTC_INCALL_PERMISSION_HELP is off");
  test.skip(!process.env.TEST_DIRECT_ROOM_ID, "needs the seeded direct room (local mode)");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("blocked mic+camera: banner, peer sees blocked mic, fixing it starts media without a reload", async ({ browser, baseURL }) => {
    const roomId = process.env.TEST_DIRECT_ROOM_ID;
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await guest.context.clearPermissions(); // not "granted", like a blocked site
      await overrideGetUserMedia(guest.page, { kind: "deny" });
      await joinAsGuest(host, roomId, "E2E Host");
      await joinAsGuest(guest, roomId, "E2E Guest");

      // The guest is in the call and sees the banner with the button.
      await expect(banner(guest)).toBeVisible({ timeout: 40_000 });
      await expect(banner(guest).getByRole("button", { name: "Allow microphone and camera" })).toBeVisible();
      await expect(banner(guest)).toContainText("Your camera and microphone are blocked. The other person can't see or hear you.");
      await expect(guest.page.getByTestId("self-cam-blocked")).toBeVisible();
      // The host is told the guest's microphone and camera are off/blocked.
      await expect(peerBadge(host)).toBeVisible({ timeout: 20_000 });
      await expect(camTag(host)).toBeVisible();
      await expect(host.page.getByTestId("peer-avatar")).toBeVisible();
      await expect(peerLine(host)).toHaveText("The other person has joined but can't be seen or heard yet.");

      // Still blocked: clicking asks again, then shows the steps for this browser.
      await banner(guest).getByRole("button", { name: "Allow microphone and camera" }).click();
      await expect(banner(guest).getByText(/Always allow/)).toBeVisible({ timeout: 15_000 });

      // The user fixes the permission (no reload): the browser fires a permission
      // change / the page becomes visible again.
      const urlBefore = guest.page.url();
      await setGumMode(guest.page, { kind: "allow" });
      await guest.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await expect(banner(guest)).toBeHidden({ timeout: 20_000 });
      expect(guest.page.url()).toBe(urlBefore);
      await expect(peerBadge(host)).toBeHidden({ timeout: 20_000 });
      await expect(camTag(host)).toBeHidden();
      await expect(host.page.getByTestId("peer-avatar")).toBeHidden();
      await expect(peerLine(host)).toBeHidden();
      await expect(guest.page.getByTestId("self-cam-blocked")).toBeHidden();
      // Real media flows both ways, in the same page (no reload).
      await Promise.all([
        waitForVideoFlowing(host.page, { timeoutMs: 40_000, label: "host sees guest" }),
        waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest sees host" }),
      ]);
      const sending = await guest.page.evaluate(() =>
        window.__e2e.pcs.some((pc) => pc.getSenders().some((s) => s.track?.kind === "audio" && s.track.readyState === "live")),
      );
      expect(sending).toBe(true);
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  test("Reload: same PIN session, lands back in the call without asking for the PIN", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    const res = await api.post("/api/direct-video-room", { data: { note: "perm help reload", expiresInHours: 24 } });
    const { room, doctorPin, patientPin } = await res.json();
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    const enterPin = async (page, pin) => {
      await page.locator(".dvcall-pin-boxes input").first().click();
      await page.keyboard.type(pin);
      await page.getByRole("button", { name: "Continue" }).click();
    };
    try {
      await patient.context.clearPermissions();
      await overrideGetUserMedia(patient.page, { kind: "deny" });
      await doctor.page.goto(`/direct-video-call/${room.roomId}`);
      await enterPin(doctor.page, doctorPin);
      await doctor.page.getByRole("button", { name: /Join now/ }).click();
      await patient.page.goto(`/direct-video-call/${room.roomId}`);
      await enterPin(patient.page, patientPin);
      await patient.page.getByRole("button", { name: /Join now/ }).click();
      await expect(banner(patient)).toBeVisible({ timeout: 40_000 });

      // What the banner's Reload button does, minus the click (Chromium reports
      // permission changes, so it does not offer Reload): set the marker, reload.
      await patient.page.evaluate((id) => sessionStorage.setItem(`hc-permhelp-autojoin:${id}`, String(Date.now())), room.roomId);
      await setGumMode(patient.page, { kind: "allow" }); // lost on reload; re-applied by init script below
      await patient.page.addInitScript(() => { window.__e2eGumMode = { kind: "allow" }; });
      await patient.page.reload();
      // No PIN box, and the call comes back with media.
      await expect(patient.page.locator(".dvcall-pin-boxes")).toHaveCount(0);
      await expect(banner(patient)).toBeHidden({ timeout: 5_000 }).catch(() => {});
      await Promise.all([
        waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient after reload" }),
        waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor after patient reload" }),
      ]);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: blocked mic -> banner; doctor sees mic off/blocked after ~5s; fix clears both", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await patient.context.clearPermissions();
      await overrideGetUserMedia(patient.page, { kind: "deny" });
      await Promise.all([
        doctor.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);
      await passGate(patient.page);
      await expect(banner(patient)).toBeVisible({ timeout: 30_000 });
      await banner(patient).getByRole("button", { name: "Allow microphone and camera" }).click();
      await expect(banner(patient).getByText(/Always allow/)).toBeVisible({ timeout: 15_000 });
      // Not instantly: only after the audio has been silent for a few seconds.
      const silent = doctor.page.getByTestId("peer-mic-tag");
      await expect(silent).toBeVisible({ timeout: 40_000 });

      await setGumMode(patient.page, { kind: "allow" });
      await patient.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await expect(banner(patient)).toBeHidden({ timeout: 20_000 });
      await expect(silent).toBeHidden({ timeout: 30_000 }); // cleared once audio arrives
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call with working mics: no false 'microphone off or blocked' on either side", async ({ browser, baseURL }) => {
    const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      await Promise.all([
        doctor.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);
      await passGate(doctor.page);
      await passGate(patient.page);
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" }),
      ]);
      await doctor.page.waitForTimeout(12_000);
      for (const party of [doctor, patient]) {
        await expect(party.page.getByTestId("peer-mic-tag")).toHaveCount(0);
        await expect(party.page.getByTestId("peer-cam-tag")).toHaveCount(0);
        await expect(banner(party)).toHaveCount(0);
      }
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("device busy (NotReadableError) with permission granted: says another app has it; Retry works once freed", async ({ browser, baseURL }) => {
    const roomId = process.env.TEST_DIRECT_ROOM_ID;
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL); // permission stays "granted"
    try {
      await guest.page.addInitScript(() => {
        window.__busy = true;
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = (c) =>
          window.__busy ? Promise.reject(new DOMException("busy (e2e)", "NotReadableError")) : real(c);
      });
      await joinAsGuest(host, roomId, "E2E Host");
      await joinAsGuest(guest, roomId, "E2E Guest");
      await expect(banner(guest)).toBeVisible({ timeout: 40_000 });
      await expect(banner(guest)).toContainText("being used by another app (Zoom, Teams, WhatsApp). Close it and tap Retry.");
      await guest.page.evaluate(() => { window.__busy = false; });
      await banner(guest).getByRole("button", { name: "Retry" }).click();
      await expect(banner(guest)).toBeHidden({ timeout: 20_000 });
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  // ── camera-only / mic-only / both, with real roles (PIN room: doctor + patient) ──
  const CASES = [
    { name: "camera only", block: { video: true }, banner: "Your camera is blocked, so the doctor can't see you.", button: "Allow camera", cam: true, mic: false, line: "The patient's camera is off or blocked. They can still hear you." },
    { name: "microphone only", block: { audio: true }, banner: "Your microphone is blocked, so the doctor can't hear you.", button: "Allow microphone", cam: false, mic: true, line: "You can see the patient but can't hear them." },
    { name: "camera and microphone", block: { audio: true, video: true }, banner: "Your camera and microphone are blocked. The doctor can't see or hear you.", button: "Allow microphone and camera", cam: true, mic: true, line: "The patient has joined but can't be seen or heard yet." },
  ];

  async function pinRoom(baseURL) {
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    const res = await api.post("/api/direct-video-room", { data: { note: "perm help matrix", expiresInHours: 24 } });
    return res.json();
  }
  async function joinPin(party, roomId, pin) {
    await party.page.goto(`/direct-video-call/${roomId}`);
    await party.page.locator(".dvcall-pin-boxes input").first().click();
    await party.page.keyboard.type(pin);
    await party.page.getByRole("button", { name: "Continue" }).click();
    await party.page.getByRole("button", { name: /Join now/ }).click();
  }

  for (const c of CASES) {
    test(`direct PIN call, patient ${c.name} blocked: banner on patient, tag + line on doctor, all clear after allowing`, async ({ browser, baseURL }) => {
      test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
      const { room, doctorPin, patientPin } = await pinRoom(baseURL);
      const doctor = await newParty(browser, "doctor", null, baseURL);
      const patient = await newParty(browser, "patient", null, baseURL);
      try {
        await blockDevices(patient.page, c.block);
        await joinPin(doctor, room.roomId, doctorPin);
        await joinPin(patient, room.roomId, patientPin);
        await expect(banner(patient)).toContainText(c.banner, { timeout: 40_000 });
        await expect(banner(patient).getByRole("button", { name: c.button, exact: true })).toBeVisible();
        if (c.block.video) await expect(patient.page.getByTestId("self-cam-blocked")).toBeVisible();
        // The doctor sees the tag(s), the avatar for a camera, and one line.
        await expect(peerLine(doctor)).toHaveText(c.line, { timeout: 25_000 });
        await expect(camTag(doctor)).toHaveCount(c.cam ? 1 : 0);
        await expect(micTag(doctor)).toHaveCount(c.mic ? 1 : 0);
        await expect(doctor.page.getByTestId("peer-avatar")).toHaveCount(c.cam ? 1 : 0);

        await allowAgain(patient.page);
        await expect(banner(patient)).toBeHidden({ timeout: 25_000 });
        await expect(peerLine(doctor)).toBeHidden({ timeout: 25_000 });
        await expect(camTag(doctor)).toHaveCount(0);
        await expect(micTag(doctor)).toHaveCount(0);
        await expect(doctor.page.getByTestId("peer-avatar")).toHaveCount(0);
        await expect(patient.page.getByTestId("self-cam-blocked")).toHaveCount(0);
      } finally {
        await doctor.context.close();
        await patient.context.close();
      }
    });
  }

  test("direct PIN call, doctor camera blocked: banner names the patient; patient sees the doctor's camera line", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await blockDevices(doctor.page, { video: true });
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await expect(banner(doctor)).toContainText("Your camera is blocked, so the patient can't see you.", { timeout: 40_000 });
      await expect(peerLine(patient)).toHaveText("The doctor's camera is off or blocked. They can still hear you.", { timeout: 25_000 });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  for (const c of CASES) {
    test(`appointment call, patient ${c.name} blocked: banner on patient, tag + line on doctor, all clear after allowing`, async ({ browser, baseURL }) => {
      const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
      const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
      const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
      try {
        await blockDevices(patient.page, c.block);
        await Promise.all([
          doctor.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
          patient.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
        ]);
        await passGate(patient.page);
        await expect(banner(patient)).toContainText(c.banner, { timeout: 40_000 });
        await expect(banner(patient).getByRole("button", { name: c.button, exact: true })).toBeVisible();
        if (c.block.video) await expect(patient.page.getByTestId("self-cam-blocked")).toBeVisible();
        await expect(peerLine(doctor)).toHaveText(c.line, { timeout: 40_000 });
        await expect(camTag(doctor)).toHaveCount(c.cam ? 1 : 0);
        await expect(micTag(doctor)).toHaveCount(c.mic ? 1 : 0);
        await expect(doctor.page.getByTestId("peer-avatar")).toHaveCount(c.cam ? 1 : 0);

        await allowAgain(patient.page);
        await expect(banner(patient)).toBeHidden({ timeout: 30_000 });
        await expect(peerLine(doctor)).toBeHidden({ timeout: 40_000 });
        await expect(camTag(doctor)).toHaveCount(0);
        await expect(micTag(doctor)).toHaveCount(0);
        await expect(doctor.page.getByTestId("peer-avatar")).toHaveCount(0);
      } finally {
        await doctor.context.close();
        await patient.context.close();
      }
    });
  }
});
