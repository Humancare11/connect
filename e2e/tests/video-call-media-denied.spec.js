// Coverage for the CRITICAL fix: a side that denies/never gets camera+mic
// permission must still join the call receive-only (not strand the other
// side on "Waiting for…" forever), and must start being seen/heard once it
// grants permission via the camera-error banner's "Retry". Also covers the
// HIGH fix: that same Retry button must not hang forever on a stuck prompt.
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { GATE_ON, passGate,
  expect,
  newParty,
  overrideGetUserMedia,
  readInbound,
  setGumMode,
  test,
  waitForVideoFlowing,
} from "../helpers/harness.js";

const url = () => `/video-call/${process.env.TEST_APPOINTMENT_ID}`;

// The camera-error banner's own Retry button (retryMediaPermissions) — a
// DIFFERENT element from harness.js's retryButton(), which targets the
// reconnect-stalled banner (forceReconnect/requestPcRebuild) used by
// video-call.spec.js. Reusing that one here would query an element that
// never exists in this scenario, and Playwright's .click() would then wait
// on it indefinitely.
function mediaErrorRetryButton(page) {
  return page.locator(".hc-vc__error-bar button", { hasText: /^Retry/ });
}

// VITE_RTC_INCALL_PERMISSION_HELP=1 replaces the camera-error bar with the "Allow microphone and camera" banner
// (the bar only shows for an instant before the banner takes its place, so its Retry cannot be clicked). The
// flag-off variants below keep testing the old bar.
const PERM_HELP_ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_INCALL_PERMISSION_HELP ?? "").trim());
const permBanner = (page) => page.getByTestId("permission-help");
const allowButton = (page) => permBanner(page).getByRole("button", { name: "Allow microphone and camera" });

// Blocks camera and microphone like a blocked site. With the banner on, the permission is "not granted" (not the
// fake-UI auto grant) and the browser's own <usermedia> element is hidden, so the banner's button asks again with
// getUserMedia (incall-permission-help.spec.js covers the element itself).
async function denyMedia(page) {
  await overrideGetUserMedia(page, { kind: "deny" });
  if (PERM_HELP_ON) {
    await page.context().clearPermissions();
    await page.addInitScript(() => { delete window.HTMLUserMediaElement; });
  }
}

// What the blocked side sees in the call: the banner (flag on) or the camera-error bar (flag off).
async function expectBlockedNotice(page) {
  if (PERM_HELP_ON) {
    await expect(allowButton(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".hc-vc__error-bar")).toHaveCount(0);
  } else {
    await expect(page.locator(".hc-vc__error-bar")).toBeVisible({ timeout: 15_000 });
  }
}

// The person allows camera and microphone, then presses the button the call shows for it.
async function allowAndRetry(page) {
  await setGumMode(page, { kind: "allow" });
  if (PERM_HELP_ON) await allowButton(page).click();
  else await mediaErrorRetryButton(page).click();
}

test.describe("appointment call — camera/mic denied", () => {
  test("patient denies camera/mic: joins receive-only, doctor sees it joined, then patient grants via Retry", async ({
    browser,
    baseURL,
  }) => {
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    await denyMedia(patient.page);
    try {
      await Promise.all([
        doctor.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);

      await passGate(patient.page);
      // Patient: camera-error banner (or, flag on, the permission banner) with a way to retry, not a hang.
      await expectBlockedNotice(patient.page);

      // Patient still SEES and HEARS the doctor despite sending nothing.
      await waitForVideoFlowing(patient.page, { timeoutMs: 20_000, label: "patient (recvonly)" });

      // Doctor must know the patient is actually in the call — this is the
      // CRITICAL bug: previously joinRoom() was never called on media
      // failure, so peer-joined never fired and the doctor never left
      // "Waiting for patient…". DOM-based (not log-based): a captured
      // console message can occasionally hang CDP argument serialization
      // indefinitely, and a UI check is the more direct proof anyway. The
      // doctor call timer (formerly the "Live" pill) only renders once inCall is true, which requires the
      // doctor to have actually connected to the patient's pc.
      await expect(doctor.page.locator(".hc-vc__timer")).toBeVisible({ timeout: 15_000 });

      // Patient grants permission and taps Retry — the doctor must start
      // receiving the patient's audio/video without a full rebuild.
      await allowAndRetry(patient.page);
      await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor (after patient Retry)" });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("doctor denies camera/mic: held at the gate (when on), then joins receive-only, patient still receives doctor's video after doctor's Retry", async ({
    browser,
    baseURL,
  }) => {
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    await denyMedia(doctor.page);
    try {
      await Promise.all([
        doctor.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);

      if (GATE_ON) {
        // Held at the gate with the reason; the patient does not see the doctor arrive.
        const gate = doctor.page.getByTestId("media-gate");
        await expect(gate).toContainText(/permission is blocked/i, { timeout: 15_000 });
        await doctor.page.waitForTimeout(3_000);
        // The patient has no call timer (doctor-only): still waiting is the sign.
        await expect(patient.page.locator(".hc-vc__waiting")).toBeVisible();
        await passGate(doctor.page);
      } else {
        // No gate: straight in, with the camera-error banner (flag on: the permission banner).
        await expectBlockedNotice(doctor.page);
      }

      // Patient is still the offerer and has real media — doctor (no local
      // tracks) must still join and receive the patient's video. handleOffer
      // answers recvonly immediately (rather than waiting silently for local
      // media, which previously left the offerer's pc stuck re-offering
      // forever against a side that never answered at all).
      await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor (recvonly)" });

      // Patient's pc must at least reach "connected" (not stuck waiting) even
      // though nothing arrives from the doctor yet.
      await expect
        .poll(async () => (await readInbound(patient.page)).state, { timeout: 15_000 })
        .toBe("connected");

      // A real user takes more than an instant to grant a permission prompt
      // — past REBUILD_GRACE_MS, so the peer's request-peer-rebuild nudge
      // below isn't itself ignored as "pc already fresh".
      await patient.page.waitForTimeout(6_000);

      await allowAndRetry(doctor.page);
      await waitForVideoFlowing(patient.page, { timeoutMs: 20_000, label: "patient (after doctor Retry)" });
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("camera/mic Retry does not hang when the permission prompt never answers", async ({
    browser,
    baseURL,
  }) => {
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    // denyMedia, not a bare override: with the banner on, a blocked camera/mic must also read as "not granted",
    // like in a real browser. A bare override keeps the test browser's fake "granted" state, and then the
    // banner's own retries for "granted but no track yet" run as well and hide the bar this test watches.
    await denyMedia(patient.page);
    try {
      await Promise.all([
        doctor.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
        patient.page.goto(url(), { timeout: 20_000, waitUntil: "domcontentloaded" }),
      ]);
      await passGate(patient.page);
      await expectBlockedNotice(patient.page);

      // Longer than RETRY_MEDIA_PERMISSIONS_TIMEOUT_MS (10s): the prompt
      // never gets answered in time.
      await setGumMode(patient.page, { kind: "delay", delayMs: 20_000 });
      if (PERM_HELP_ON) {
        // The banner's button shows it is working, then must hand control back within ~10s (not the 20s the
        // prompt is still pretending to think about), with the banner still up and its button usable.
        const btn = permBanner(patient.page).locator("button.hc-vc__perm-help-btn").first();
        await btn.click();
        await expect(btn).toHaveText("Checking\u2026", { timeout: 2_000 });
        await expect(btn).toBeEnabled({ timeout: 12_000 });
        await expect(btn).not.toHaveText("Checking\u2026");
        await expect(permBanner(patient.page)).toBeVisible();
        return;
      }
      const btn = mediaErrorRetryButton(patient.page);
      await btn.click();
      // retryMediaPermissions clears camError optimistically the instant it
      // starts, so the whole banner (there's no separate "Retrying…" state
      // visible here) disappears immediately on click.
      await expect(patient.page.locator(".hc-vc__error-bar")).toBeHidden({ timeout: 2_000 });

      // Must give up and hand control back — not stay hidden/hung forever:
      // the error + working Retry button must return within ~10s, not the
      // original 20s the prompt is still pretending to think about.
      await expect(patient.page.locator(".hc-vc__error-bar")).toBeVisible({ timeout: 12_000 });
      await expect(btn).toHaveText("Retry", { timeout: 1_000 });
      await expect(btn).toBeEnabled();
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });
});
