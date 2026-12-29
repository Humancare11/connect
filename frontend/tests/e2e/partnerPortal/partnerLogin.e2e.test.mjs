// Browser test of the partner login page: the REAL site and the REAL login route over a throwaway in-memory MongoDB.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const require = createRequire(import.meta.url);
let chromium, createServer, startApiServer, PASSWORD, startSite, BROWSER_ARGS, skip = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  ({ startApiServer, PASSWORD } = await import("./apiServer.mjs"));
  ({ startSite, BROWSER_ARGS } = await import("./site.mjs"));
  if (!findBrowser()) skip = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) { skip = `missing dependency: ${String(error.message).split("\n")[0]}`; }

describe("partner login page", { skip: skip || false }, () => {
  let api, site, browser, page;
  const errors = [];
  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    page = await (await browser.newContext({ baseURL: site.url, viewport: { width: 1280, height: 900 } })).newPage();
    page.setDefaultTimeout(60000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/partner-login");
    await page.getByRole("heading", { name: "Partner login" }).waitFor();
  }, { timeout: 120000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  const email = () => page.getByLabel("Email", { exact: true }), password = () => page.getByLabel("Password", { exact: true });
  const shot = (name) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null);

  test("texts, autofill names, and it fits on a 360px phone", async () => {
    for (const t of ["Send cases and follow them here.", "Forgot your password? Please contact our team."]) await page.getByText(t, { exact: true }).waitFor();
    assert.equal(await page.locator(".ptl-login a").count(), 0);
    assert.deepEqual([await email().getAttribute("autocomplete"), await password().getAttribute("autocomplete")], ["email", "current-password"]);
    await shot("login");
    await page.setViewportSize({ width: 360, height: 740 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator(".ptl-login h1").evaluate((el) => getComputedStyle(el).fontSize), "30px");
    await shot("login-phone");
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  test("Show and Hide work with the keyboard and do not cover the text", async () => {
    await email().fill("meera@x.example");
    await password().fill("a-long-password-that-fills-the-whole-box-0123456789");
    await password().press("Tab");
    const focused = () => page.evaluate(() => document.activeElement.textContent);
    assert.equal(await focused(), "Show");
    await page.keyboard.press("Enter");
    assert.equal(await password().getAttribute("type"), "text");
    assert.equal(await focused(), "Hide");
    await page.keyboard.press("Space");
    assert.equal(await password().getAttribute("type"), "password");
    const [box, show] = [await password().boundingBox(), await page.locator(".ptl-login-show").boundingBox()];
    const room = await password().evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
    assert.ok(show.x >= box.x + box.width - room);
    assert.ok(page.url().endsWith("/partner-login")); // the button does not send the form
  });

  test("a wrong password: the server's words, and the email stays", async () => {
    await password().fill("wrong");
    await password().press("Enter");
    const alert = page.getByRole("alert");
    await alert.waitFor();
    assert.equal(await alert.textContent(), "Invalid email or password.");
    assert.equal(await email().inputValue(), "meera@x.example");
    for (const box of [email(), password()]) assert.deepEqual([await box.getAttribute("aria-invalid"), await box.getAttribute("aria-describedby")], ["true", "ptl-login-error"]);
    await shot("login-wrong");
  });

  test("the right password and Enter open the dashboard", async () => {
    await password().fill(PASSWORD);
    let go; const wait = new Promise((r) => { go = r; });
    await page.route("**/api/auth/partner-login", async (r) => { await wait; await r.continue(); });
    await password().press("Enter");
    await page.getByRole("button", { name: "Logging in" }).waitFor();
    go();
    await page.waitForURL("**/partner-dashboard");
    await page.getByRole("heading", { name: "Your cases" }).waitFor();
    assert.deepEqual(errors, []);
  });
});
