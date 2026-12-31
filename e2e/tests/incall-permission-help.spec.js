// In-call permission help (VITE_RTC_INCALL_PERMISSION_HELP=1, VITE_RTC_PRECALL_BLOCK=0):
// a guest whose microphone/camera is blocked is in the call, sees the
// "Allow microphone and camera" banner, the other person sees the mic as
// off/blocked, and fixing the permission starts media WITHOUT a reload.
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, newParty, overrideGetUserMedia, passGate, setGumMode, test, waitForVideoFlowing } from "../helpers/harness.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom } from "../helpers/directRoomSeed.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_INCALL_PERMISSION_HELP ?? "").trim());

// The fix-it steps are written for the browser in use (permissionHelp.js): desktop Chrome says
// "Always allow", Chrome on Android says "Tap the lock icon". Check the ones this project shows.
const steps = () =>
  /Android/i.test(String(test.info().project.use?.userAgent || "")) ? /Tap the lock icon in the address bar/ : /Always allow/;

// A fresh plain room per test: reusing one room makes the next test's handshake
// race the previous test's seats, which stay reserved for the 60 s grace window.
async function freshPlainRoom() {
  const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
  return roomId;
}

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
async function blockDevices(page, { audio = false, video = false, keepUsermedia = false }) {
  await page.context().clearPermissions();
  await page.addInitScript(({ audio, video, keepUsermedia }) => {
    // Most specs exercise the getUserMedia fallback, so hide the browser's own
    // <usermedia> element from the app (a dedicated spec uses the real one).
    if (!keepUsermedia) delete window.HTMLUserMediaElement;
    window.__block = { audio, video };
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.__realGum = real;
    navigator.mediaDevices.getUserMedia = (c) => {
      const b = window.__block || {};
      if ((c?.video && b.video) || (c?.audio && b.audio)) {
        return Promise.reject(new DOMException("Permission denied (e2e)", "NotAllowedError"));
      }
      return real(c);
    };
  }, { audio, video, keepUsermedia });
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
    const roomId = await freshPlainRoom();
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await guest.context.clearPermissions(); // not "granted", like a blocked site
      await overrideGetUserMedia(guest.page, { kind: "deny" });
      await guest.page.addInitScript(() => { delete window.HTMLUserMediaElement; });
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
      await expect(peerLine(host)).toHaveText("The other person can't be seen or heard until they allow it.");

      // Still blocked: clicking asks again, then shows the steps for this browser.
      await banner(guest).getByRole("button", { name: "Allow microphone and camera" }).click();
      await expect(banner(guest).getByText(steps())).toBeVisible({ timeout: 15_000 });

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
      await patient.page.addInitScript(() => { delete window.HTMLUserMediaElement; });
      await Promise.all([
        doctor.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);
      await passGate(patient.page);
      await expect(banner(patient)).toBeVisible({ timeout: 30_000 });
      await banner(patient).getByRole("button", { name: "Allow microphone and camera" }).click();
      await expect(banner(patient).getByText(steps())).toBeVisible({ timeout: 15_000 });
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
    const roomId = await freshPlainRoom();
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
    { name: "camera only", block: { video: true }, banner: "Your camera is blocked, so the doctor can't see you.", button: "Allow camera", cam: true, mic: false, line: "The patient can't be seen until they allow it." },
    { name: "microphone only", block: { audio: true }, banner: "Your microphone is blocked, so the doctor can't hear you.", button: "Allow microphone", cam: false, mic: true, line: "You can't hear the patient until they allow it." },
    { name: "camera and microphone", block: { audio: true, video: true }, banner: "Your camera and microphone are blocked. The doctor can't see or hear you.", button: "Allow microphone and camera", cam: true, mic: true, line: "The patient can't be seen or heard until they allow it." },
  ];

  // One admin login per worker: logging in for every test runs into the login rate limit.
  let adminApi = null;
  async function pinRoom(baseURL) {
    if (!adminApi) {
      const api = await request.newContext({ baseURL });
      const login = await api.post("/api/auth/admin-login", {
        data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
      });
      expect(login.ok()).toBeTruthy();
      adminApi = api;
    }
    const api = adminApi;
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
      await expect(peerLine(patient)).toHaveText("The doctor can't be seen until they allow it.", { timeout: 25_000 });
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

  // ── media must reach the other person after allowing, WITHOUT leaving the call ──
  // Inbound media on a page grows (frames for video, packets for audio).
  async function inboundGrows(page, kind, ms = 4000) {
    const read = () =>
      page.evaluate(async (k) => {
        let n = 0;
        for (const pc of window.__e2e.pcs) {
          if (pc.connectionState === "closed") continue;
          const report = await pc.getStats();
          report.forEach((st) => {
            if (st.type === "inbound-rtp" && (st.kind === k || st.mediaType === k)) {
              n += k === "video" ? st.framesDecoded || 0 : st.packetsReceived || 0;
            }
          });
        }
        return n;
      }, kind);
    const before = await read();
    await page.waitForTimeout(ms);
    return (await read()) > before;
  }
  async function expectGrows(page, kind, label) {
    await expect.poll(() => inboundGrows(page, kind, 2500), { timeout: 40_000, message: label }).toBe(true);
  }
  const mark = (page) => page.evaluate(() => { window.__sameDocument = "yes"; });
  const stillSameDocument = (page) => page.evaluate(() => window.__sameDocument === "yes");

  const FLOW = [
    { what: "camera", block: { video: true }, kind: "video" },
    { what: "microphone", block: { audio: true }, kind: "audio" },
  ];
  for (const f of FLOW) {
    for (const order of ["2nd", "1st"]) {
      test(`direct call, ${order} joiner ${f.what} blocked -> allowed: reaches the other person, no rejoin`, async ({ browser, baseURL }) => {
        // A fresh PIN room per test: a room reused within the server's 60 s seat-grace
        // window still holds the previous test's "initiator" seat, so both joiners
        // would be treated as the polite guest (no initiator at all).
        const { room, doctorPin, patientPin } = await pinRoom(baseURL);
        const host = await newParty(browser, "doctor", null, baseURL);
        const guest = await newParty(browser, "patient", null, baseURL);
        const blocked = order === "1st" ? host : guest;
        const other = order === "1st" ? guest : host;
        try {
          await blockDevices(blocked.page, f.block);
          await joinPin(host, room.roomId, doctorPin);
          await joinPin(guest, room.roomId, patientPin);
          await expect(banner(blocked)).toBeVisible({ timeout: 40_000 });
          await mark(blocked.page);
          await allowAgain(blocked.page);
          await expect(banner(blocked)).toBeHidden({ timeout: 25_000 });
          await expectGrows(other.page, f.kind, `the ${f.kind} of the ${order} joiner reaches the other person`);
          expect(await stillSameDocument(blocked.page)).toBe(true);
        } finally {
          await host.context.close();
          await guest.context.close();
        }
      });
    }

    for (const who of ["patient", "doctor"]) {
      test(`appointment call, ${who} ${f.what} blocked -> allowed: reaches the other side, no rejoin`, async ({ browser, baseURL }) => {
        const url = `/video-call/${process.env.TEST_APPOINTMENT_ID}`;
        const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
        const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
        const blocked = who === "patient" ? patient : doctor;
        const other = who === "patient" ? doctor : patient;
        try {
          await blockDevices(blocked.page, f.block);
          await Promise.all([
            doctor.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
            patient.page.goto(url, { timeout: 20_000, waitUntil: "domcontentloaded" }),
          ]);
          await passGate(blocked.page);
          await expect(banner(blocked)).toBeVisible({ timeout: 40_000 });
          await mark(blocked.page);
          await allowAgain(blocked.page);
          await expect(banner(blocked)).toBeHidden({ timeout: 30_000 });
          await expectGrows(other.page, f.kind, `${who}'s ${f.kind} reaches the other side`);
          expect(await stillSameDocument(blocked.page)).toBe(true);
        } finally {
          await doctor.context.close();
          await patient.context.close();
        }
      });
    }
  }

  // ── turned off by the person is NOT the same as blocked ──
  test("direct PIN call: mic muted / camera off by the person -> quiet tags, no banner, no warning line", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    try {
      await joinPin(doctor, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });
      await patient.page.getByTitle("Mute microphone").click({ force: true });
      await expect(micTag(doctor)).toHaveAttribute("data-level", "warn", { timeout: 15_000 });
      await expect(peerLine(doctor)).toHaveCount(0);
      await expect(banner(patient)).toHaveCount(0);
      await patient.page.getByTitle("Turn camera off").click({ force: true });
      await expect(camTag(doctor)).toHaveAttribute("data-level", "warn", { timeout: 15_000 });
      await expect(camTag(doctor)).toContainText("camera off");
      await expect(doctor.page.getByTestId("peer-avatar")).toBeVisible();
      await expect(peerLine(doctor)).toHaveCount(0);
      await expect(banner(patient)).toHaveCount(0);
      await expect(patient.page.getByTestId("self-avatar")).toBeVisible();
      await expect(patient.page.getByTestId("self-cam-blocked")).toHaveCount(0);
      // and it clears when they turn them back on
      await patient.page.getByTitle("Unmute").click({ force: true });
      await patient.page.getByTitle("Turn camera on").click({ force: true });
      await expect(micTag(doctor)).toHaveCount(0, { timeout: 15_000 });
      await expect(camTag(doctor)).toHaveCount(0);
      await expect(doctor.page.getByTestId("peer-avatar")).toHaveCount(0);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: mic muted / camera off by the person -> quiet tags, no banner, no warning line", async ({ browser, baseURL }) => {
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
      await waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" });
      await patient.page.getByRole("button", { name: /^Mute$/ }).click();
      await expect(micTag(doctor)).toHaveAttribute("data-level", "warn", { timeout: 15_000 });
      await expect(peerLine(doctor)).toHaveCount(0);
      await expect(banner(patient)).toHaveCount(0);
      await patient.page.getByRole("button", { name: /^Cam Off$/ }).click();
      await expect(camTag(doctor)).toHaveAttribute("data-level", "warn", { timeout: 15_000 });
      await expect(camTag(doctor)).toContainText("camera off");
      await expect(doctor.page.getByTestId("peer-avatar")).toBeVisible();
      await expect(peerLine(doctor)).toHaveCount(0);
      await expect(banner(patient)).toHaveCount(0);
      await expect(patient.page.getByTestId("self-avatar")).toBeVisible();
      await patient.page.getByRole("button", { name: /^Unmute$/ }).click();
      await patient.page.getByRole("button", { name: /^Cam On$/ }).click();
      await expect(micTag(doctor)).toHaveCount(0, { timeout: 15_000 });
      await expect(camTag(doctor)).toHaveCount(0, { timeout: 15_000 });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  // ── <usermedia>: the browser's own Allow button ──
  test("<usermedia> present: the Allow button is the browser's element; the stream it delivers is published, no rejoin", async ({ browser, baseURL }) => {
    const roomId = await freshPlainRoom();
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await blockDevices(guest.page, { video: true, keepUsermedia: true });
      // A Chromium without <usermedia> is told it has one, as a browser that does would be.
      await guest.page.addInitScript(() => { window.HTMLUserMediaElement = window.HTMLUserMediaElement || class {}; });
      await joinAsGuest(host, roomId, "E2E Host");
      await joinAsGuest(guest, roomId, "E2E Guest");
      await expect(banner(guest)).toBeVisible({ timeout: 40_000 });
      const el = guest.page.getByTestId("permission-usermedia");
      await expect(el).toHaveCount(1);
      await mark(guest.page);
      const native = await guest.page.evaluate(() => {
        const n = document.querySelector("usermedia");
        return Boolean(n && n.constructor && n.constructor.name === "HTMLUserMediaElement");
      });
      if (native) {
        // The real element: tap it; the browser (fake device UI) allows and delivers the stream.
        // Headless Chromium has no browser UI to tap "Allow" in, so the person's
        // choice is made through the context, as the tap on the element would.
        await guest.context.grantPermissions(["camera", "microphone"]);
        await el.click();
      } else {
        await guest.page.evaluate(async () => {
          const stream = await window.__realGum({ video: true });
          const node = document.querySelector("usermedia");
          Object.defineProperty(node, "stream", { value: stream, configurable: true });
          node.dispatchEvent(new Event("stream"));
        });
      }
      await expect(banner(guest)).toBeHidden({ timeout: 25_000 });
      await expectGrows(host.page, "video", `host receives the guest's video (${native ? "real" : "stand-in"} <usermedia>)`);
      expect(await stillSameDocument(guest.page)).toBe(true);
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  test("<usermedia> missing: the Allow button asks again with getUserMedia (no element rendered)", async ({ browser, baseURL }) => {
    const roomId = await freshPlainRoom();
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    try {
      await blockDevices(guest.page, { video: true });
      await joinAsGuest(host, roomId, "E2E Host");
      await joinAsGuest(guest, roomId, "E2E Guest");
      await expect(banner(guest)).toBeVisible({ timeout: 40_000 });
      await expect(guest.page.getByTestId("permission-usermedia")).toHaveCount(0);
      // Steps are not shown before the browser has said no.
      await expect(banner(guest).getByText(steps())).toHaveCount(0);
      await guest.page.evaluate(() => { window.__gumCalls = 0; const g = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = (c) => { window.__gumCalls += 1; return g(c); }; });
      await banner(guest).getByRole("button", { name: "Allow camera", exact: true }).click();
      await expect.poll(() => guest.page.evaluate(() => window.__gumCalls)).toBeGreaterThan(0);
      // Still denied: now the steps show.
      await expect(banner(guest).getByText(steps())).toBeVisible({ timeout: 15_000 });
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  // ── A0: the other person's device changes within the 60 s seat window ──
  // The person on the first device is gone without leaving (crash, closed lid,
  // Safari -> Firefox) and the same role joins again from a new browser (new guest
  // id) while the other person stays. Video must flow again by itself.
  async function timeToVideo(page, since, limitMs = 60_000) {
    while (Date.now() - since < limitMs) {
      if (await inboundGrows(page, "video", 1000)) return Date.now() - since;
    }
    return null;
  }

  test("A0 real case, PIN room: the doctor moves to another browser inside 60 s, the patient stays, video flows again", async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "needs the seeded admin (local mode)");
    const { room, doctorPin, patientPin } = await pinRoom(baseURL);
    const doctor1 = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    let doctor2 = null;
    try {
      await joinPin(doctor1, room.roomId, doctorPin);
      await joinPin(patient, room.roomId, patientPin);
      await expectGrows(patient.page, "video", "the patient sees the doctor before the switch");
      // The doctor's first browser dies without leaving.
      await doctor1.context.close();
      doctor2 = await newParty(browser, "doctor", null, baseURL);
      // The new browser enters the PIN, is told the role is in use, and takes it over.
      await doctor2.page.goto(`/direct-video-call/${room.roomId}`);
      await doctor2.page.locator(".dvcall-pin-boxes input").first().click();
      await doctor2.page.keyboard.type(doctorPin);
      await doctor2.page.getByRole("button", { name: "Continue" }).click();
      await doctor2.page.getByRole("button", { name: "Disconnect other device and join here" }).click();
      const t0 = Date.now(); // from the doctor's tap to join
      await doctor2.page.getByRole("button", { name: /Join now/ }).click();
      const ms = await timeToVideo(patient.page, t0);
      console.log(`[A0] PIN room: video from the new doctor browser reached the patient after ${ms === null ? "never (60 s)" : (ms / 1000).toFixed(1) + " s"}`);
      expect(ms, "video from the new device reaches the patient").not.toBeNull();
      expect(await timeToVideo(doctor2.page, Date.now())).not.toBeNull(); // and the doctor sees the patient
    } finally {
      await patient.context.close();
      await doctor2?.context.close();
    }
  });

  test("A0 plain room (DIRECT_STABLE_HANDSHAKE=1): the first person moves to another browser inside 60 s, the other stays, video flows again", async ({ browser, baseURL }) => {
    test.skip(!/^(1|true|on|yes)$/i.test(String(process.env.DIRECT_STABLE_HANDSHAKE || "")), "server flag DIRECT_STABLE_HANDSHAKE is off");
    const roomId = await freshPlainRoom();
    const host1 = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    let host2 = null;
    try {
      await joinAsGuest(host1, roomId, "E2E Host");
      await joinAsGuest(guest, roomId, "E2E Guest");
      await expectGrows(guest.page, "video", "the guest sees the host before the switch");
      await host1.context.close();
      host2 = await newParty(browser, "host", null, baseURL);
      const t0 = Date.now();
      await joinAsGuest(host2, roomId, "E2E Host 2");
      const ms = await timeToVideo(guest.page, t0);
      console.log(`[A0] plain room: video from the new device reached the other person after ${ms === null ? "never (60 s)" : (ms / 1000).toFixed(1) + " s"}`);
      expect(ms, "video from the new device reaches the other person").not.toBeNull();
    } finally {
      await guest.context.close();
      await host2?.context.close();
    }
  });
});
