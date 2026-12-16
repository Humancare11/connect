// New client vs old client in the same direct call: one person runs this
// branch's frontend, the other runs an older build (for example untouched uat)
// that does not know the permission help fields. The call must connect and
// media must flow both ways in both join orders, and a blocked camera that the
// person on the new build then allows must reach the old-build person without
// a rejoin.
//
// Opt-in: start the older frontend yourself against the same backend and set
// E2E_OLD_CLIENT_URL (for example http://localhost:5174). The backend must
// allow that origin (CORS_ALLOWED_ORIGINS). Skipped otherwise.
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom } from "../helpers/directRoomSeed.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";

const OLD_URL = process.env.E2E_OLD_CLIENT_URL;

async function freshRoom() {
  const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
  return roomId;
}

async function join(party, roomId, name) {
  await party.page.goto(`/direct-video-call/${roomId}`, { timeout: 20_000, waitUntil: "domcontentloaded" });
  await party.page.getByLabel("Your name").fill(name);
  await party.page.getByRole("button", { name: "Join now" }).click();
}

test.describe("new client vs old client", () => {
  test.skip(!OLD_URL, "E2E_OLD_CLIENT_URL is not set");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  for (const order of ["new joins first", "old joins first"]) {
    test(`normal join, ${order}: both see and hear each other`, async ({ browser, baseURL }) => {
      const roomId = await freshRoom();
      const fresh = await newParty(browser, "new", null, baseURL);
      const old = await newParty(browser, "old", null, OLD_URL);
      try {
        const [first, second] = order === "new joins first" ? [fresh, old] : [old, fresh];
        await join(first, roomId, "First");
        await join(second, roomId, "Second");
        await Promise.all([
          waitForVideoFlowing(fresh.page, { timeoutMs: 30_000, label: "new client" }),
          waitForVideoFlowing(old.page, { timeoutMs: 30_000, label: "old client" }),
        ]);
      } finally {
        await fresh.context.close();
        await old.context.close();
      }
    });
  }

  test("new client with a blocked camera allows it mid-call: the old client receives video, no rejoin", async ({ browser, baseURL }) => {
    test.skip(!/^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_INCALL_PERMISSION_HELP ?? "")), "permission help is off");
    const roomId = await freshRoom();
    const old = await newParty(browser, "old", null, OLD_URL);
    const fresh = await newParty(browser, "new", null, baseURL);
    try {
      await fresh.context.clearPermissions();
      await fresh.page.addInitScript(() => {
        delete window.HTMLUserMediaElement;
        window.__block = { video: true };
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = (c) =>
          c?.video && window.__block.video
            ? Promise.reject(new DOMException("Permission denied (e2e)", "NotAllowedError"))
            : real(c);
      });
      await join(old, roomId, "Old");
      await join(fresh, roomId, "New");
      await expect(fresh.page.getByTestId("permission-help")).toBeVisible({ timeout: 40_000 });
      const docId = await fresh.page.evaluate(() => (window.__docId ||= Math.random().toString(36).slice(2)));
      await fresh.page.evaluate(() => { window.__block = {}; document.dispatchEvent(new Event("visibilitychange")); });
      await expect(fresh.page.getByTestId("permission-help")).toBeHidden({ timeout: 25_000 });
      await waitForVideoFlowing(old.page, { timeoutMs: 30_000, label: "old client receives the new client's video" });
      expect(await fresh.page.evaluate(() => window.__docId)).toBe(docId); // same page, no reload
    } finally {
      await fresh.context.close();
      await old.context.close();
    }
  });
});
