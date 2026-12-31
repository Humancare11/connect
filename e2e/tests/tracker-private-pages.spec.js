// Google Tag Manager (and the Clarity recording it brings) and the LiveChat Text widget stay off private pages
// (frontend/src/analytics/gtm.js: every page GTM may not load on, /profile included). GTM loads only after cookie
// consent, so every page here starts with consent given. A page that loaded GTM on a public page is reloaded once
// when the app moves to a private page, before that page renders. A page that opened private is never reloaded, and
// neither is a page with a call on screen. The test browser cannot resolve the tracker hosts (playwright.config.js),
// so a REQUEST to them is what is counted: it shows that the page tried to load them.
// Run: cd e2e && npx playwright test tests/tracker-private-pages.spec.js
import { expect, test, waitForVideoFlowing } from "../helpers/harness.js";

const TRACKER = /^https?:\/\/([a-z0-9-]+\.)*(googletagmanager|livechatinc)\.com\//i;

async function acceptCookies(page) {
  await page.context().addInitScript(() => {
    try {
      window.localStorage.setItem("cookieConsent", "accepted");
    } catch {
      /* storage blocked */
    }
  });
}

function watchTrackers(page) {
  const seen = [];
  page.on("request", (r) => TRACKER.test(r.url()) && seen.push(r.url()));
  return seen;
}

// An in-app move, the way the app's own links move: no page load, React Router follows the address.
async function moveInApp(page, to) {
  await page.evaluate((target) => {
    const idx = (window.history.state && window.history.state.idx) || 0;
    window.history.pushState({ usr: null, key: `t${Date.now()}`, idx: idx + 1 }, "", target);
    window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
  }, to);
}

const pageState = (page) =>
  page.evaluate(() => ({
    sameDocument: window.__sameDocument ?? null,
    navigationType: performance.getEntriesByType("navigation")[0]?.type ?? null,
    gtmLoaded: window.__gtmLoaded === true,
    gtmScript: Boolean(document.querySelector('script[src*="googletagmanager.com"]')),
    path: window.location.pathname,
  }));

async function loadPublicPageWithGtm(page, seen) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect.poll(() => page.evaluate(() => window.__gtmLoaded === true), { timeout: 15_000 }).toBe(true);
  expect(seen.some((u) => u.includes("googletagmanager.com")), "Tag Manager is tried on the public page").toBe(true);
  await page.evaluate(() => { window.__sameDocument = "before the move"; });
  seen.length = 0;
}

test.describe("trackers stay off private pages", () => {
  test("public page, then the call page in the app: one reload before the call starts, no tracker after it, the call connects", async ({ call }) => {
    const { doctor, patient, appointmentId } = call;
    const page = patient.page;
    await acceptCookies(page);
    const seen = watchTrackers(page);
    await loadPublicPageWithGtm(page, seen);

    const reloaded = page.waitForEvent("domcontentloaded", { timeout: 20_000 });
    await moveInApp(page, `/video-call/${appointmentId}`);
    await reloaded;

    const after = await pageState(page);
    expect(after.sameDocument, "the page was loaded again").toBe(null);
    expect(after.navigationType).toBe("reload");
    expect(after.path).toBe(`/video-call/${appointmentId}`);
    expect(after.gtmLoaded).toBe(false);
    expect(after.gtmScript).toBe(false);

    await doctor.page.goto(`/video-call/${appointmentId}`, { waitUntil: "domcontentloaded" });
    await Promise.all([
      waitForVideoFlowing(doctor.page, { timeoutMs: 30_000, label: "doctor" }),
      waitForVideoFlowing(page, { timeoutMs: 30_000, label: "patient" }),
    ]);
    expect((await pageState(page)).navigationType, "no second reload").toBe("reload");
    expect(seen, "no tracker request after the reload").toEqual([]);
  });

  test("public page, then /profile in the app: one reload, the patient dashboard opens with no tracker", async ({ call }) => {
    const page = call.patient.page;
    await acceptCookies(page);
    const seen = watchTrackers(page);
    await loadPublicPageWithGtm(page, seen);

    const reloaded = page.waitForEvent("domcontentloaded", { timeout: 20_000 });
    await moveInApp(page, "/profile");
    await reloaded;
    await expect.poll(() => page.evaluate(() => window.location.pathname), { timeout: 15_000 }).toBe("/user/dashboard");
    await page.waitForTimeout(3_000);

    const after = await pageState(page);
    expect(after.sameDocument, "the page was loaded again").toBe(null);
    expect(after.navigationType).toBe("reload");
    expect(after.gtmLoaded).toBe(false);
    expect(after.gtmScript).toBe(false);
    expect(seen, "no Tag Manager and no LiveChat Text widget on the private page").toEqual([]);
  });

  test("a call page opened directly is never reloaded, also when the app moves during the call", async ({ call }) => {
    const { patient, appointmentId } = call;
    await acceptCookies(patient.page);
    const seen = watchTrackers(patient.page);
    await call.joinBoth();
    const page = patient.page;
    await page.evaluate(() => { window.__sameDocument = "kept"; });

    // A move inside the call (same page, new address).
    await moveInApp(page, `/video-call/${appointmentId}#tracker-test-1`);
    await page.waitForTimeout(3_000);
    expect((await pageState(page)).sameDocument).toBe("kept");

    // As if Tag Manager had run in this page: the gate still does not reload while the call is on screen.
    await page.evaluate(() => { window.__gtmLoaded = true; });
    await moveInApp(page, `/video-call/${appointmentId}#tracker-test-2`);
    await page.waitForTimeout(3_000);
    const state = await pageState(page);
    expect(state.sameDocument, "no reload during the call").toBe("kept");
    expect(state.navigationType).toBe("navigate");

    await call.bothFlowing(15_000, "after the moves");
    expect(seen, "the call page never tries a tracker").toEqual([]);
  });

  test("a dashboard opened directly is never reloaded when the app moves to another private page", async ({ call }) => {
    const page = call.doctor.page;
    await acceptCookies(page);
    const seen = watchTrackers(page);
    await page.goto("/doctor-dashboard", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2_000);
    await page.evaluate(() => { window.__sameDocument = "kept"; });
    await moveInApp(page, `/video-call/${call.appointmentId}`);
    await page.waitForTimeout(3_000);
    const state = await pageState(page);
    expect(state.sameDocument, "no reload").toBe("kept");
    expect(state.gtmLoaded).toBe(false);
    expect(seen, "no tracker on the dashboard or the call page").toEqual([]);
  });
});
