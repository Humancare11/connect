// The pre-call camera/mic gate: everyone with a failed device is held, sees the
// reason, and can always go on.
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, GATE_ON, newParty, passGate, test } from "../helpers/harness.js";

const apptUrl = () => `/video-call/${process.env.TEST_APPOINTMENT_ID}`;

// A getUserMedia that rejects with a given DOMException name, per device kind.
async function failDevices(page, { video, audio }) {
  await page.addInitScript(({ video, audio }) => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const wantsVideo = Boolean(constraints?.video);
      const wantsAudio = Boolean(constraints?.audio);
      if ((wantsVideo && video) || (wantsAudio && audio)) {
        // A combined request fails when either device fails; a single-device
        // request fails only for that device.
        const name = wantsVideo && video ? video : audio;
        throw new DOMException(`${name} (e2e)`, name);
      }
      return real(constraints);
    };
  }, { video, audio });
}

let adminApi = null;
async function createPinRoom(baseURL) {
  // One admin login per worker: logging in for every test runs into the login rate limit.
  if (!adminApi) {
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok(), `admin login failed: ${login.status()}`).toBeTruthy();
    adminApi = api;
  }
  const res = await adminApi.post("/api/direct-video-room", { data: { note: "precall block", expiresInHours: 24 } });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return { roomId: body.room.roomId, doctorPin: body.doctorPin, patientPin: body.patientPin };
}

async function enterPin(page, pin) {
  await page.locator(".dvcall-pin-boxes input").first().click();
  await page.keyboard.type(pin);
  await page.getByRole("button", { name: "Continue" }).click();
}

const gateOf = (party) => party.page.getByTestId("media-gate");

test.describe("pre-call camera/mic gate", () => {
  test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(120_000));

  for (const [role, devices, reason, button] of [
    ["doctor", { video: "NotAllowedError" }, /Camera: permission is blocked/, "Join with audio only"],
    ["patient", { audio: "NotReadableError" }, /Microphone: in use by another app/, "Join without a microphone"],
    ["patient", { video: "NotFoundError", audio: "NotFoundError" }, /Camera: none found/, "Join without camera and microphone"],
  ]) {
    test(`direct PIN room, ${role}, ${button}: held with the reason, QR and copy offered, then joins`, async ({ browser, baseURL }) => {
      test.skip(!GATE_ON, "gate off (VITE_RTC_PRECALL_BLOCK=0): nothing to hold");
      const room = await createPinRoom(baseURL);
      const party = await newParty(browser, role, null, baseURL);
      await failDevices(party.page, devices);
      try {
        await party.page.goto(`/direct-video-call/${room.roomId}`);
        await enterPin(party.page, role === "doctor" ? room.doctorPin : room.patientPin);
        await expect(gateOf(party)).toContainText(reason, { timeout: 20_000 });
        await expect(party.page.getByRole("button", { name: "Join now" })).toBeDisabled();
        await party.page.getByRole("button", { name: "Join from your phone" }).click();
        await expect(party.page.getByRole("img", { name: /QR code/ })).toBeVisible();
        await expect(party.page.getByRole("button", { name: "Copy link" })).toBeVisible();
        await party.page.getByRole("button", { name: button }).click();
        await expect(party.page.locator(".hc-vc__waiting")).toBeVisible({ timeout: 20_000 });
      } finally {
        await party.context.close();
      }
    });
  }

  test("working devices: no gate", async ({ browser, baseURL }) => {
    const room = await createPinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    try {
      await doctor.page.goto(`/direct-video-call/${room.roomId}`);
      await enterPin(doctor.page, room.doctorPin);
      await expect(doctor.page.getByRole("button", { name: "Join now" })).toBeEnabled({ timeout: 20_000 });
      await doctor.page.waitForTimeout(3_000);
      await expect(gateOf(doctor)).toHaveCount(0);
    } finally {
      await doctor.context.close();
    }
  });

  for (const [role, state] of [["doctor", DOCTOR_STATE], ["patient", PATIENT_STATE]]) {
    test(`appointment ${role}: not in the room until they choose`, async ({ browser, baseURL }) => {
      test.skip(!GATE_ON, "gate off (VITE_RTC_PRECALL_BLOCK=0): nothing to hold");
      const held = await newParty(browser, role, state, baseURL);
      const peer = await newParty(browser, "peer", role === "doctor" ? PATIENT_STATE : DOCTOR_STATE, baseURL);
      await failDevices(held.page, { video: "NotReadableError" });
      try {
        await peer.page.goto(apptUrl(), { waitUntil: "domcontentloaded" });
        await held.page.goto(apptUrl(), { waitUntil: "domcontentloaded" });
        await expect(gateOf(held)).toContainText(/Camera: in use by another app/, { timeout: 20_000 });
        // The peer is still waiting for them (the call timer is doctor-only,
        // so it cannot tell a held doctor apart from an absent one).
        await held.page.waitForTimeout(4_000);
        await expect(peer.page.locator(".hc-vc__waiting")).toBeVisible();
        await passGate(held.page);
        await expect(gateOf(held)).toHaveCount(0);
        await expect(peer.page.locator(".hc-vc__waiting")).toBeHidden({ timeout: 30_000 });
      } finally {
        await held.context.close();
        await peer.context.close();
      }
    });
  }
});
