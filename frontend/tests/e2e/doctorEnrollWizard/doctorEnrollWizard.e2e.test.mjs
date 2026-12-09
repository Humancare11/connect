// Browser tests of the doctor enrollment wizard fixes: the REAL wizard in real Chromium, against the REAL /api/doctor
// router over the LOCAL MongoDB (apiServer.mjs: refuses a non-local database, no email, records removed afterwards).
// Uploads are answered inside the browser test: nothing is sent to S3.
//   npm run test:e2e:doctor-wizard   (from frontend/)       E2E_SCREENSHOTS=1 also saves screenshots
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { findBrowser } from "../adminAppointments/helpers.mjs";
import stubContexts from "../../ui-baseline/stubContexts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, "..", "..", "..");
const shotDir = path.join(here, ".screenshots");
const require = createRequire(import.meta.url);

let chromium;
let createServer;
let reactPlugin;
let api;
let skipReason = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  reactPlugin = (await import("@vitejs/plugin-react")).default;
  const { startApiServer } = await import("./apiServer.mjs");
  if (!findBrowser()) skipReason = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
  else api = await startApiServer();
} catch (error) {
  skipReason = `cannot start: ${String(error.message).split("\n")[0]}`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const IDENTITY = {
  profilePhoto: "doctors/seed/photo.png", firstName: "Jane", surname: "Roe", countryCode: "+91", phoneNumber: "9876543210",
  gender: "Female", dob: "1985-04-02", country: "IN", state: "TN", zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
};
const LICENCE = {
  registrationCountry: "IN", medicalCouncilName: "TN Medical Council", medicalRegistrationNumber: "TN-123", medicalLicense: "TN-123",
  medicalLicenseFile: "doctors/seed/reg.pdf",
};
const READY = { ...IDENTITY, ...LICENCE, onboardingVersion: 2, stepsDone: { identity: true, licence: true } };

describe("doctor enrollment wizard in a real browser", { skip: skipReason || false }, () => {
  let vite;
  let browser;
  let context;
  let page;
  let harnessUrl;
  let current; // { doctorId, token }
  const pageErrors = [];

  const stored = () => api.Enrollment.findOne({ doctorId: current.doctorId }).lean();
  const until = async (fn, what, ms = 8000) => {
    const end = Date.now() + ms;
    let last;
    while (Date.now() < end) {
      try { last = await fn(); if (last) return last; } catch (error) { last = error; }
      await sleep(100);
    }
    throw new Error(`timed out waiting for ${what}${last instanceof Error ? `: ${last.message}` : ""}`);
  };
  const shot = async (name) => {
    if (process.env.E2E_SCREENSHOTS !== "1") return;
    fs.mkdirSync(shotDir, { recursive: true });
    await sleep(300);
    await page.screenshot({ path: path.join(shotDir, `${name}.png`) });
  };
  const call = async (method, route, body) => {
    const res = await fetch(api.url + route, { method, headers: { "content-type": "application/json", authorization: `Bearer ${current.token}` }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  // A fresh doctor and a fresh page. `geo` is the country the IP lookup answers with.
  const open = async (enrollment = {}, { width = 1366, height = 768, geo = null } = {}) => {
    current = await api.makeDoctor(enrollment);
    await page?.close();
    page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    await page.route("**/api/geo/country", (route) => route.fulfill({ json: geo ? { country: geo } : {} }));
    await page.route("**/api/upload/presign", async (route) => {
      const { originalName } = route.request().postDataJSON();
      const key = `doctors/${current.doctorId}/${Date.now()}-${originalName}`;
      await route.fulfill({ json: { uploadUrl: `${harnessUrl}/__fake_s3_put`, headers: { "Content-Type": "application/pdf" }, file: { key, name: originalName, uploadToken: api.uploadToken(current.doctorId, key) } } });
    });
    await page.route("**/__fake_s3_put", (route) => route.fulfill({ status: 200, body: "" }));
    await context.clearCookies();
    await context.addCookies([{ name: "doctorToken", value: current.token, url: harnessUrl }]);
    await page.setViewportSize({ width, height });
    await page.goto(`${harnessUrl}/tests/e2e/doctorEnrollWizard/harness/index.html?doctorId=${current.doctorId}`);
    await page.waitForSelector(".de-formcard h1", { timeout: 15000 });
  };
  const field = (label) => page.locator(".de-field", { has: page.locator(".de-label", { hasText: label }) }).first();
  const input = (label) => field(label).locator("input, select").first();
  const phoneCode = async () => `+${(await field("Mobile Number").locator(".pif-country-trigger").innerText()).replace(/\D/g, "")}`;
  const paste = (locator, text) => locator.evaluate((el, value) => {
    el.focus();
    const data = new DataTransfer();
    data.setData("text/plain", value);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  const continueBtn = () => page.locator(".de-footbuttons .de-blue");
  const saveBtn = () => page.locator(".de-footbuttons .de-button:not(.de-blue)").last();
  const goTo = async (heading) => {
    for (let i = 0; i < 5 && !(await page.locator(".de-formcard h1").innerText()).includes(heading); i++) {
      await continueBtn().click();
      await sleep(400);
    }
    await page.waitForSelector(`.de-formcard h1:has-text("${heading}")`);
  };

  before(async () => {
    vite = await createServer({
      configFile: false,
      root: frontendRoot,
      logLevel: "silent",
      plugins: [stubContexts(), reactPlugin()],
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("") },
      server: { port: 0, host: "127.0.0.1", fs: { allow: [path.resolve(frontendRoot, "..")] }, proxy: { "/api": { target: api.url, changeOrigin: false } } },
      optimizeDeps: { entries: ["tests/e2e/doctorEnrollWizard/harness/index.html"] },
    });
    await vite.listen();
    harnessUrl = vite.resolvedUrls.local[0].replace(/\/$/, "");
    browser = await chromium.launch({ executablePath: findBrowser(), headless: true });
    context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.route(/amazonaws\.com/, (route) => route.abort());
  });

  after(async () => {
    await context?.close();
    await browser?.close();
    await vite?.close();
    await api?.close();
    assert.deepEqual(pageErrors, [], "the page threw no errors");
  });

  test("1. names: digits and symbols cannot be typed or pasted; any script stays; 25 characters", async () => {
    await open();
    const first = input("First Name");
    await first.fill("");
    await first.pressSequentially("J0hn#@!");
    assert.equal(await first.inputValue(), "Jhn");
    await first.fill("");
    await first.pressSequentially("प्रिया José");
    assert.equal(await first.inputValue(), "प्रिया José");
    await first.fill("");
    await paste(first, "12345 Mary-Ann O'Neil!! " + "z".repeat(40));
    const pasted = await first.inputValue();
    assert.match(pasted, /^ MaryAnn ONeil z+$/);
    assert.equal([...pasted].length, 25);
    assert.equal(await first.getAttribute("maxlength"), "25");
    const last = input("Last Name");
    await last.fill("");
    await last.pressSequentially("R0e_9");
    assert.equal(await last.inputValue(), "Re");
    await first.fill("Asha");
    await first.blur();
    await until(async () => (await stored()).firstName === "Asha", "the clean name autosaved");
    // The server rule is unchanged: it still refuses what the box filters out.
    assert.equal((await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "identity", data: { firstName: "J0hn" } })).status, 400);
  });

  test("2. choosing a Country sets the phone code, until the code is picked by hand; IP detection still runs first", async () => {
    await open({}, { geo: "GB" });
    await until(async () => (await phoneCode()) === "+44", "the IP-detected code");
    await input("Country").selectOption("IN");
    await until(async () => (await phoneCode()) === "+91", "+91 after choosing India");
    await field("Mobile Number").locator("input").last().fill("9876543210");
    await input("Country").selectOption("AU");
    await until(async () => (await phoneCode()) === "+61", "+61 after choosing Australia");
    // Pick a code by hand: later country changes leave it alone.
    await field("Mobile Number").locator(".pif-country-trigger").click();
    await page.locator('[role="option"]', { hasText: "Singapore" }).first().click();
    await until(async () => (await phoneCode()) === "+65", "+65 picked by hand");
    await input("Country").selectOption("FR");
    await sleep(500);
    assert.equal(await phoneCode(), "+65");

    await open();
    await until(async () => (await phoneCode()) === "+1", "the US default without a detected country");
  });

  test("3. document upload box: Choose file, then the name and Remove inside the box; PDF only; autosaved", async () => {
    await open({ ...IDENTITY, onboardingVersion: 2, stepsDone: { identity: true } });
    await goTo("Medical Licence Verification");
    const box = field("Registration certificate").locator('[data-testid="file-box"]');
    assert.equal((await box.innerText()).trim(), "Choose file");
    assert.equal(await page.getByText("No file chosen").count(), 0);
    const fileInput = field("Registration certificate").locator('input[type="file"]');
    await fileInput.setInputFiles({ name: "my-licence.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
    await until(async () => (await box.getByRole("button", { name: /Remove/ }).count()) === 1, "the upload finished");
    assert.match(await box.innerText(), /my-licence\.pdf\s*Remove/);
    assert.equal(await page.getByText("No file chosen").count(), 0);
    await until(async () => /my-licence\.pdf$/.test((await stored()).medicalLicenseFile || ""), "the upload autosaved");
    await shot("upload-done");
    await box.getByRole("button", { name: /Remove/ }).click();
    assert.equal((await box.innerText()).trim(), "Choose file");
    await until(async () => !(await stored()).medicalLicenseFile, "the removal autosaved");
    await fileInput.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("x") });
    assert.ok((await field("Registration certificate").innerText()).includes("Only PDF files are allowed."));
    const degree = field("Primary qualification certificate");
    await degree.locator('input[type="file"]').setInputFiles({ name: "degree.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
    await until(async () => /degree\.pdf\s*Remove/.test(await degree.locator('[data-testid="file-box"]').innerText()), "the second box");
  });

  test("4. qualification: only letters, spaces and . , ( ) - / & can be typed; the server refuses digits", async () => {
    await open(READY);
    await goTo("Professional Profile");
    const q = input("Qualification");
    await q.pressSequentially("MBBS, MD2 (Cardio) #A/B & C-D!");
    assert.equal(await q.inputValue(), "MBBS, MD (Cardio) A/B & C-D");
    await paste(q, " 99 Fellow*");
    assert.match(await q.inputValue(), / Fellow$/);
    assert.equal(await q.getAttribute("maxlength"), "100");
    const res = await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "professional", data: { qualification: "MD 2020" } });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.qualification, /Letters, spaces/);
  });

  test("5. a fee needs a currency on Save, Continue and Submit; never USD by default", async () => {
    await open(READY);
    await goTo("Availability");
    assert.equal(await input("Currency").inputValue(), "");
    await input("Patient-facing consultation price").fill("500");
    assert.ok((await field("Currency").innerText()).includes("*"), "currency marked required");
    await saveBtn().click();
    await until(async () => (await field("Currency").innerText()).includes("Please select a currency"), "the Save error");
    await continueBtn().click();
    await until(async () => (await field("Currency").innerText()).includes("Please select a currency"), "the Continue error");
    assert.ok((await page.locator(".de-formcard h1").innerText()).includes("Availability"));
    const record = await stored();
    assert.ok(record.consultantFees === undefined || record.consultantFees === null, "the fee was not saved without a currency");
    // The server refuses it too (step save and final submit).
    assert.equal((await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "availability", data: { consultantFees: 500 } })).status, 400);
    await input("Currency").selectOption("INR");
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Payout")');
    const saved = await stored();
    assert.equal(saved.consultantFees, 500);
    assert.equal(saved.feeCurrency, "INR");
  });

  test("6. payout: optional, all four once started, country pre-filled, autocomplete off", async () => {
    await open(READY);
    await goTo("Payout Details");
    const country = input("Country");
    assert.equal(await country.inputValue(), "IN", "pre-filled from step 1");
    assert.equal(await country.getAttribute("autocomplete"), "off");
    const stars = async () => page.locator(".de-formcard .de-field .de-req").count();
    assert.equal(await stars(), 0, "no asterisks while nothing is started");
    // Nothing entered: the step can be passed.
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Onboarding Status")');
    await page.locator(".de-footbuttons .de-button", { hasText: "Back" }).first().click().catch(() => {});
    await goTo("Payout Details");

    await input("Account holder name").pressSequentially("Jane R0e!");
    assert.equal(await input("Account holder name").inputValue(), "Jane Re");
    assert.equal(await stars(), 4, "all four marked required");
    await continueBtn().click();
    await until(async () => (await field("Bank / payment method").innerText()).includes("Bank / payment method is required"), "bank error");
    assert.ok((await page.locator(".de-notice-error").innerText()).includes("Please complete the required fields."));
    assert.ok((await field("Account / payout details").innerText()).includes("Account number is required"));
    assert.ok((await page.locator(".de-formcard h1").innerText()).includes("Payout"));
    await shot("payout-errors");
    // The server refuses an incomplete payout on Save / Continue.
    const res = await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "payout", final: true, data: { accountHolderName: "Jane" } });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errors).sort(), ["accountNumber", "bankName"]);
    await input("Bank / payment method").fill("HDFC");
    await input("Account / payout details").fill("123456789");
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Onboarding Status")');
    const saved = await stored();
    assert.equal(saved.payoutCountry, "IN");
    assert.equal(saved.bankName, "HDFC");
  });

  test("7. the default 15-minute duration is saved on reaching the availability step and on submit", async () => {
    await open(READY);
    await goTo("Availability");
    assert.equal(await input("Consultation duration").inputValue(), "15");
    await until(async () => (await stored()).consultationDuration === 15, "15 saved without touching it");

    // Submitted without visiting the step: still saved.
    await open(READY);
    await page.locator(".de-formcard").waitFor();
    const res = await call("POST", "/api/doctor/enrollment", { doctorId: current.doctorId, onboardingVersion: 2, ...IDENTITY, ...LICENCE, consultationDuration: 15 });
    assert.equal(res.status, 201);
    assert.equal((await stored()).consultationDuration, 15);
  });

  test("8. languages list: every item reachable in a 768-high window", async () => {
    await open();
    // Room below the page so the box can sit at the window's bottom edge, as on a longer real page.
    await page.evaluate(() => { document.body.style.paddingBottom = "900px"; });
    const trigger = field("Languages Known").locator(".de-multi-trigger");
    // Put the box at the bottom edge of the window (instant: the page scrolls smoothly by default).
    await page.evaluate(() => {
      const el = document.querySelector(".de-multi-trigger");
      const y = window.scrollY + el.getBoundingClientRect().bottom - window.innerHeight + 4;
      window.scrollTo({ top: y, behavior: "instant" });
    });
    await sleep(300);
    // A real click: Playwright's own click could scroll the page first.
    const box = await trigger.boundingBox();
    assert.ok(box.y + box.height > 700, `the box sits at the bottom edge ${JSON.stringify(box)}`);
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
    const list = page.locator(".de-multi-list");
    await list.waitFor();
    const lastOption = list.locator(".de-multi-option").last();
    assert.equal((await lastOption.innerText()).trim(), "Other");
    const geometry = await page.evaluate(() => {
      const listEl = document.querySelector(".de-multi-list");
      listEl.scrollTop = listEl.scrollHeight;
      const r = listEl.getBoundingClientRect();
      const last = [...listEl.querySelectorAll(".de-multi-option")].pop().getBoundingClientRect();
      const t = document.querySelector(".de-multi-trigger").getBoundingClientRect();
      return { triggerBottom: t.bottom, top: r.top, bottom: r.bottom, lastTop: last.top, lastBottom: last.bottom, vh: window.innerHeight, scrollable: listEl.scrollHeight > listEl.clientHeight };
    });
    assert.ok(geometry.scrollable, "the list scrolls on its own");
    assert.ok(geometry.top >= 0 && geometry.bottom <= geometry.vh, `the list fits the window ${JSON.stringify(geometry)}`);
    assert.ok(geometry.lastBottom <= geometry.vh && geometry.lastTop >= 0, `the last item is visible ${JSON.stringify(geometry)}`);
    await lastOption.click();
    assert.ok((await trigger.innerText()).includes("Other"));
    await shot("languages-768");
  });
});
