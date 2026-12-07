// A signed-out device opening the appointment call link: sign in, and land back
// in the call. And the sign-in redirect never leaves the site.
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";

const appointment = () => process.env.TEST_APPOINTMENT_ID;
const ACCOUNTS = {
  user: { button: "Sign in as patient", prefix: "patient", env: "PATIENT", peer: DOCTOR_STATE },
  doctor: { button: "Sign in as doctor", prefix: "doctor", env: "DOCTOR", peer: PATIENT_STATE },
};

async function signIn(page, { prefix, env }) {
  await page.locator(`#${prefix}-login-email`).fill(process.env[`TEST_${env}_EMAIL`]);
  await page.locator(`#${prefix}-login-password`).fill(process.env[`TEST_${env}_PASSWORD`]);
  await page.locator("form", { has: page.locator(`#${prefix}-login-email`) }).locator('button[type="submit"]').click();
}

for (const [role, account] of Object.entries(ACCOUNTS)) {
  test(`signed-out ${role} on the phone link: signs in and returns to the call`, async ({ browser, baseURL }) => {
    test.setTimeout(150_000);
    const phone = await newParty(browser, `${role}-phone`, null, baseURL);
    const peer = await newParty(browser, "peer", account.peer, baseURL);
    try {
      await peer.page.goto(`/video-call/${appointment()}`, { waitUntil: "domcontentloaded" });
      await phone.page.goto(`/video-call/${appointment()}?role=${role}`, { waitUntil: "domcontentloaded" });
      await phone.page.getByRole("button", { name: account.button }).click({ timeout: 30_000 });
      await signIn(phone.page, account);
      await expect(phone.page).toHaveURL(new RegExp(`/video-call/${appointment()}\\?role=${role}`), { timeout: 30_000 });
      await waitForVideoFlowing(phone.page, { timeoutMs: 45_000, label: `${role} after sign-in` });
    } finally {
      await phone.context.close();
      await peer.context.close();
    }
  });
}

test("a return address on another site is ignored", async ({ browser, baseURL }) => {
  const party = await newParty(browser, "patient", null, baseURL);
  try {
    await party.page.goto("/login", { waitUntil: "domcontentloaded" });
    // Router state as a hostile link could never set it, but history can hold it.
    await party.page.evaluate(() => {
      history.replaceState({ usr: { from: "//example.invalid/steal" }, key: "x" }, "", "/login");
      dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    });
    await signIn(party.page, ACCOUNTS.user);
    await expect(party.page).toHaveURL(/\/user\/dashboard/, { timeout: 30_000 });
    expect(new URL(party.page.url()).origin).toBe(new URL(baseURL).origin);
  } finally {
    await party.context.close();
  }
});
