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
  gender: "Female", dob: "1985-04-02", country: "IN", state: "TN", city: "Chennai", zip: "600001", languagesKnown: ["English"], referralSource: "online_search",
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
  // The identity step's Country has a search field: open it, type the name and choose the match.
  const pickCountry = async (name) => {
    await field("Country").locator("button.de-multi-trigger").click();
    await page.getByPlaceholder("Search country").fill(name);
    await page.getByRole("option", { name, exact: true }).click();
  };
  const shownCountry = async () => (await field("Country").locator("button.de-multi-trigger").innerText()).trim();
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

  test("2. the phone code and the Country follow each other, also after a code was picked by hand; IP detection still runs first", async () => {
    await open({}, { geo: "GB" });
    await until(async () => (await phoneCode()) === "+44", "the IP-detected code");
    await pickCountry("India");
    await until(async () => (await phoneCode()) === "+91", "+91 after choosing India");
    await field("Mobile Number").locator("input").last().fill("9876543210");
    await pickCountry("Australia");
    await until(async () => (await phoneCode()) === "+61", "+61 after choosing Australia");
    // Pick a code by hand: the Country follows it ...
    await field("Mobile Number").locator(".pif-country-trigger").click();
    await page.locator('[role="option"]', { hasText: "Singapore" }).first().click();
    await until(async () => (await phoneCode()) === "+65", "+65 picked by hand");
    await until(async () => (await shownCountry()) === "Singapore", "the Country follows the code");
    // ... and a later Country change moves the code again.
    await pickCountry("France");
    await until(async () => (await phoneCode()) === "+33", "+33 after choosing France, even after a hand pick");

    await open();
    await until(async () => (await phoneCode()) === "+1", "the US default without a detected country");

    // A number saved in an earlier visit: the code still follows the Country; the digits stay as typed.
    await open(IDENTITY);
    const number = field("Mobile Number").locator("input").last();
    await until(async () => (await phoneCode()) === "+91", "the saved +91");
    assert.equal(await number.inputValue(), "9876543210");
    await pickCountry("United Kingdom");
    await until(async () => (await phoneCode()) === "+44", "+44 after choosing the United Kingdom");
    assert.equal(await number.inputValue(), "9876543210", "the typed number is not changed");
    // The number is checked against the new code at once, and the valid saved pair is kept meanwhile.
    await until(async () => (await field("Mobile Number").innerText()).includes("Enter a valid mobile number"), "the phone error");
    await sleep(1800);
    assert.equal((await stored()).countryCode, "+91");
    await pickCountry("India");
    await until(async () => (await phoneCode()) === "+91", "+91 again");
    await until(async () => !(await field("Mobile Number").innerText()).includes("Enter a valid mobile number"), "the error cleared");
    await shot("phone-follows-country");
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
    // A Word file renamed to .pdf, and an empty file: refused before anything is uploaded.
    let presigned = 0;
    page.on("request", (request) => { if (request.url().includes("/api/upload/presign")) presigned += 1; });
    await fileInput.setInputFiles({ name: "renamed.pdf", mimeType: "application/pdf", buffer: Buffer.from("PK\u0003\u0004 word") });
    await until(async () => (await field("Registration certificate").innerText()).includes("This file is not a real PDF. Please choose a PDF document."), "the not-a-PDF error");
    await fileInput.setInputFiles({ name: "empty.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(0) });
    await until(async () => (await field("Registration certificate").innerText()).includes("The file is empty. Please choose another file."), "the empty-file error");
    assert.equal(presigned, 0, "nothing was sent for upload");
    assert.equal((await box.innerText()).trim(), "Choose file");
    const degree = field("Primary qualification certificate");
    await degree.locator('input[type="file"]').setInputFiles({ name: "degree.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
    await until(async () => /degree\.pdf\s*Remove/.test(await degree.locator('[data-testid="file-box"]').innerText()), "the second box");
  });

  test("3b. under review (submitted, pending): changes autosave straight to the record, and the hint says so", async () => {
    await open({ ...READY, formCompleted: true, approvalStatus: "pending" });
    await goTo("Medical Licence Verification");
    await page.getByText("Your application is under review. Your changes are saved automatically.").first().waitFor();
    assert.equal(await page.getByText(/not saved automatically/i).count(), 0);
    const box = field("Registration certificate").locator('[data-testid="file-box"]');
    await field("Registration certificate").locator('input[type="file"]').setInputFiles({ name: "review.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
    await until(async () => /review\.pdf$/.test((await stored()).medicalLicenseFile || ""), "the upload autosaved while under review");
    await box.getByRole("button", { name: /Remove/ }).click();
    await until(async () => !(await stored()).medicalLicenseFile, "the removal autosaved while under review");
    assert.equal((await stored()).approvalStatus, "pending", "the status is untouched");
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
    // "Your Service Fees": the Online Consultation row. A fee is typed only once its service is ticked.
    const online = page.locator('[data-testid="service-online"]');
    const onlineCurrency = online.locator("select");
    const onlineCurrencyField = online.locator(".de-field").nth(1);
    await online.locator('input[type="checkbox"]').check();
    assert.equal(await onlineCurrency.inputValue(), "");
    await online.locator('input[type="number"]').fill("500");
    assert.ok((await onlineCurrencyField.innerText()).includes("*"), "currency marked required");
    await saveBtn().click();
    await until(async () => (await onlineCurrencyField.innerText()).includes("Please select a currency"), "the Save error");
    await continueBtn().click();
    await until(async () => (await onlineCurrencyField.innerText()).includes("Please select a currency"), "the Continue error");
    assert.ok((await page.locator(".de-formcard h1").innerText()).includes("Availability"));
    const record = await stored();
    assert.ok(record.consultantFees === undefined || record.consultantFees === null, "the fee was not saved without a currency");
    // The server refuses it too (step save and final submit).
    assert.equal((await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "availability", data: { consultantFees: 500 } })).status, 400);
    await onlineCurrency.selectOption("INR");
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Payout")');
    const saved = await stored();
    assert.equal(saved.consultantFees, 500);
    assert.equal(saved.feeCurrency, "INR");
  });

  test("6. payout: nothing is required, country pre-filled, autocomplete off", async () => {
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
    assert.equal(await stars(), 0, "nothing is marked required, even once started");
    // A partly filled payout is accepted too, by the server as well.
    const res = await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "payout", final: true, data: { accountHolderName: "Jane" } });
    assert.equal(res.status, 200);
    await input("Bank / payment method").selectOption("bank");
    await input("Bank name").fill("HDFC");
    await input("Account / payout details").fill("123456789");
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Onboarding Status")');
    const saved = await stored();
    assert.equal(saved.payoutCountry, "IN");
    assert.equal(saved.payoutMethod, "bank");
    assert.equal(saved.bankName, "HDFC");
    assert.equal(saved.accountNumber, "123456789");
  });

  test("9. city, medical council and years of experience take only what the server accepts", async () => {
    await open();
    const city = input("City");
    await city.pressSequentially("Pune@#$123");
    assert.equal(await city.inputValue(), "Pune");
    await city.fill("");
    await paste(city, "St. John's 42!");
    assert.equal(await city.inputValue(), "St. John's ");
    await city.fill("---");
    await city.blur();
    await until(async () => (await field("City").innerText()).includes("Enter a valid city"), "the city error");
    await city.fill("Chennai");
    await city.blur();
    await until(async () => (await stored()).city === "Chennai", "the city autosaved");

    await open({ ...IDENTITY, onboardingVersion: 2, stepsDone: { identity: true } });
    await goTo("Medical Licence Verification");
    const council = input("Medical council / authority");
    await council.pressSequentially("Medical@#$%Council!!123 (UK) & Co's/x");
    assert.equal(await council.inputValue(), "MedicalCouncil123 (UK) & Co's/x");
    assert.equal(await council.getAttribute("maxlength"), "100");
    await council.blur();
    await until(async () => (await stored()).medicalCouncilName === "MedicalCouncil123 (UK) & Co's/x", "the council autosaved");
    const refused = await call("PATCH", "/api/doctor/enrollment/step", { doctorId: current.doctorId, step: "licence", data: { medicalCouncilName: "a!@#$%^" } });
    assert.equal(refused.status, 400);

    await open(READY);
    await goTo("Professional Profile");
    const years = input("Years of experience");
    assert.equal(await years.getAttribute("type"), null, "a text box, not a number box");
    assert.equal(await years.getAttribute("inputmode"), "numeric");
    assert.equal(await years.getAttribute("maxlength"), "2");
    await years.pressSequentially("1e1+-.abc");
    assert.equal(await years.inputValue(), "11");
    await years.fill("");
    await paste(years, "12 years");
    assert.equal(await years.inputValue(), "12");
    await years.blur();
    await until(async () => (await stored()).experience === 12, "the experience autosaved");
  });

  test("10. available days and hours: a days dropdown with removable chips and time selects; old free text kept until replaced", async () => {
    await open(READY);
    await goTo("Availability");
    const days = field("Available days");
    await days.getByRole("button", { name: "Available days" }).click();
    await shot("days-menu-open");
    for (const day of ["Fri", "Mon", "Wed"]) await days.getByRole("option", { name: day, exact: true }).click();
    await until(async () => (await stored()).availableDaysText === "Mon, Wed, Fri", "the days saved in week order");
    assert.equal(await days.getByRole("option", { name: "Wed", exact: true }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Escape");
    assert.equal(await days.getByRole("listbox").count(), 0, "Escape closes the menu");
    await days.getByRole("button", { name: "Remove Wed" }).click();
    await until(async () => (await stored()).availableDaysText === "Mon, Fri", "a removed chip saved");

    const start = page.getByLabel("Start time");
    const end = page.getByLabel("End time");
    await start.selectOption("09:00");
    await until(async () => (await field("Available hours").innerText()).includes("Choose an end time"), "the end-time hint");
    assert.equal((await stored()).availableHoursText ?? "", "", "nothing saved with only a start");
    // Read the attribute from the DOM: Playwright's isDisabled() reports false for an <option> inside a <select>.
    const optionDisabled = (time) => end.locator(`option[value="${time}"]`).evaluate((option) => option.disabled);
    assert.equal(await optionDisabled("08:30"), true, "times before the start are disabled");
    assert.equal(await optionDisabled("09:00"), true);
    assert.equal(await optionDisabled("09:30"), false, "times after the start stay available");
    await end.selectOption("13:30");
    await until(async () => (await stored()).availableHoursText === "09:00-13:30", "the hours saved");
    await shot("availability-pickers");

    // Old free text: a readable one shows its days as chips; an unreadable one is shown and kept until replaced.
    await open({ ...READY, availableDaysText: "Mon–Fri", availableHoursText: "9am-5pm" });
    await goTo("Availability");
    // A readable one shows each of its days as a chip with a Remove button.
    for (const day of ["Mon", "Tue", "Wed", "Thu", "Fri"]) assert.equal(await field("Available days").getByRole("button", { name: `Remove ${day}` }).count(), 1, day);
    assert.equal(await field("Available days").getByRole("button", { name: "Remove Sat" }).count(), 0);
    assert.ok((await field("Available hours").innerText()).includes("Saved earlier: “9am-5pm”. Choose times to replace it."));
    // Continue with the old values untouched: accepted.
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Payout")');
    const kept = await stored();
    assert.equal(kept.availableDaysText, "Mon–Fri");
    assert.equal(kept.availableHoursText, "9am-5pm");
  });

  test("11. payment method: a dropdown; the account details rule follows it; O'Brien can be typed", async () => {
    await open(READY);
    await goTo("Payout Details");
    const holder = input("Account holder name");
    await holder.pressSequentially("Mary O'Brien-Smith 2");
    assert.equal(await holder.inputValue(), "Mary O'Brien-Smith ");
    const method = input("Bank / payment method");
    const options = await method.locator("option").allInnerTexts();
    assert.deepEqual(options, ["Choose a payment method", "Bank transfer", "PayPal", "UPI", "Wise", "Other"]);
    const account = input("Account / payout details");

    await method.selectOption("paypal");
    assert.equal(await account.getAttribute("placeholder"), "PayPal email address");
    assert.equal(await field("Bank name").count(), 0, "no bank name for PayPal");
    await account.fill("12345678");
    await account.blur();
    await until(async () => (await field("Account / payout details").innerText()).includes("Enter the email address of your PayPal account"), "the PayPal error");
    // Another method re-judges the details at once.
    await method.selectOption("bank");
    await until(async () => !(await field("Account / payout details").innerText()).includes("PayPal"), "the PayPal error cleared");
    assert.equal(await field("Bank name").count(), 1, "bank name for a bank transfer");
    await account.fill("");
    await account.pressSequentially("GB82 WEST 1234 5698 7654 31");
    assert.equal(await account.inputValue(), "GB82WEST12345698765431", "spaces are not typed");
    await account.blur();
    await until(async () => (await field("Account / payout details").innerText()).includes("This IBAN is not valid. Please check it"), "the IBAN error");
    await method.selectOption("upi");
    await until(async () => (await field("Account / payout details").innerText()).includes("Enter a valid UPI ID, for example name@okaxis"), "the UPI error");
    await account.fill("mary@okaxis");
    await account.blur();
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Onboarding Status")');
    const saved = await stored();
    assert.equal(saved.payoutMethod, "upi");
    assert.equal(saved.accountNumber, "mary@okaxis");
    assert.equal(saved.accountHolderName, "Mary O'Brien-Smith");
    await shot("payout-method");

    // An older record with a free-text bank / method: shown, and it does not block Continue.
    await open({ ...READY, payoutCountry: "IN", accountHolderName: "Jane Roe", bankName: "HDFC Bank", accountNumber: "1234567890" });
    await goTo("Payout Details");
    assert.equal(await input("Bank / payment method").inputValue(), "");
    assert.ok((await field("Bank / payment method").innerText()).includes("Saved earlier: “HDFC Bank”. Choose a payment method."));
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Onboarding Status")');
  });

  test("12. dashboard profile page: the phone code follows the Country until picked by hand", async () => {
    current = await api.makeDoctor({ ...READY, city: "Chennai", approvalStatus: "approved", formCompleted: true });
    await page?.close();
    page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    await context.clearCookies();
    await context.addCookies([{ name: "doctorToken", value: current.token, url: harnessUrl }]);
    await page.goto(`${harnessUrl}/tests/e2e/doctorEnrollWizard/harness/profile.html?doctorId=${current.doctorId}`);
    await page.getByRole("button", { name: "Edit Profile" }).click();
    const phone = page.locator(".de-phone-input");
    const code = async () => `+${(await phone.locator(".pif-country-trigger").innerText()).replace(/\D/g, "")}`;
    const number = phone.locator("input").last();
    const country = page.locator(".drprofile__field", { has: page.locator("label", { hasText: /^Country$/ }) }).locator("select");
    await until(async () => (await code()) === "+91", "the saved +91");
    await country.selectOption("GB");
    await until(async () => (await code()) === "+44", "+44 after choosing the United Kingdom");
    assert.equal(await number.inputValue(), "9876543210", "the typed number is not changed");
    // Picked by hand: later Country changes leave the code alone.
    await phone.locator(".pif-country-trigger").click();
    await page.locator('[role="option"]', { hasText: "Singapore" }).first().click();
    await until(async () => (await code()) === "+65", "+65 picked by hand");
    await country.selectOption("FR");
    await sleep(500);
    assert.equal(await code(), "+65");
    // The payment method is offered here too.
    const methods = await page.locator(".drprofile__field", { has: page.locator("label", { hasText: "Payment Method" }) }).locator("option").allInnerTexts();
    assert.deepEqual(methods, ["Select...", "Bank transfer", "PayPal", "UPI", "Wise", "Other"]);
    await shot("dashboard-phone");
  });

  const openProfile = async (record) => {
    current = await api.makeDoctor({ ...READY, city: "Chennai", approvalStatus: "approved", formCompleted: true, pendingRequestType: "none", ...record });
    await page?.close();
    page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    await context.clearCookies();
    await context.addCookies([{ name: "doctorToken", value: current.token, url: harnessUrl }]);
    await page.goto(`${harnessUrl}/tests/e2e/doctorEnrollWizard/harness/profile.html?doctorId=${current.doctorId}`);
    await page.getByRole("button", { name: "Edit Profile" }).waitFor();
  };

  test("13. a broken saved schedule crashes neither the dashboard profile, its edit form nor the public profile", async () => {
    const broken = { Monday: { enabled: true, blocks: { not: "array" } }, Tuesday: { enabled: true, blocks: [null, { start: "20:00", end: "02:00" }] }, Friday: 5 };
    await openProfile({ availability: broken });
    await page.getByText("20:00 - 02:00").waitFor();
    await page.getByRole("button", { name: "Edit Profile" }).click();
    await page.getByRole("button", { name: "Toggle Friday" }).click();
    assert.equal(await page.locator(".drprofile__avail-day").count(), 7);
    assert.equal(await page.locator(".drprofile__avail-day-on").count(), 3);

    // An API that still sends the raw value: the page protects itself too.
    const { _id } = await stored();
    await page.route(`**/api/doctor/${_id}`, (route) => route.fulfill({ json: { id: _id, name: "Test Doctor", specialty: "Cardiology", availability: broken, languages: [] } }));
    await page.goto(`${harnessUrl}/tests/e2e/doctorEnrollWizard/harness/profile.html?publicId=${_id}`);
    await page.getByText("8pm–2am").first().waitFor();
    assert.deepEqual(pageErrors, []);
  });

  test("14. a new fee waits for approval: the old fee stays, the new one is marked, a second edit adds to it, a refusal is explained", async () => {
    await openProfile({ consultantFees: 50, feeCurrency: "USD" });
    const fee = () => page.locator(".drprofile__read", { has: page.locator("label", { hasText: "Consultation Fee" }) });
    await fee().getByText("USD 50").waitFor();
    assert.equal(await fee().getByText("Pending approval").count(), 0);

    const token = current.token;
    const put = (consultantFees) => fetch(`${api.url}/api/doctor/enrollment/${current.doctorId}/consultation-fee`, {
      method: "PATCH", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ consultantFees }) });
    assert.equal((await put(80)).status, 200);
    await page.reload();
    await fee().getByText("USD 50").waitFor();
    await fee().getByText("USD 80 – Pending approval").waitFor();

    // The edit form starts from the waiting fee, and saving another field keeps it waiting.
    await page.getByRole("button", { name: "Edit Profile" }).click();
    const feeBox = page.locator(".drprofile__field", { has: page.locator("label", { hasText: /^Consultation Fee$/ }) }).locator("input");
    assert.equal(await feeBox.inputValue(), "80");
    await page.locator(".drprofile__field", { has: page.locator("label", { hasText: /^City$/ }) }).locator("input").fill("Pune");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await page.getByText(/pending admin approval/i).first().waitFor();
    const saved = await stored();
    const fields = saved.pendingProfileChanges.map((c) => c.field);
    assert.ok(fields.includes("city") && fields.includes("consultantFees"), `the fee and the city wait together: ${fields}`);
    assert.equal(saved.pendingProfileChanges.find((c) => c.field === "consultantFees").newValue, 80);
    assert.equal(saved.consultantFees, 50);

    // Refused by the admin: the old fee stays and the doctor is told.
    await api.Enrollment.updateOne({ doctorId: current.doctorId }, { profileUpdateRequestStatus: "rejected", pendingRequestType: "none", pendingProfileChanges: [], rejectedFee: { amount: 80, currency: "USD" } });
    await page.reload();
    await page.getByText("Your new consultation fee (USD 80) was not approved. Your current fee is still USD 50.").waitFor();
    await fee().getByText("USD 50").waitFor();
  });

  test("7. the default 15-minute duration is saved on reaching the availability step and on submit", async () => {
    await open(READY);
    await goTo("Availability");
    // No duration selector any more: the badge shows the fixed 15 minutes and 15 is still saved.
    assert.equal(await page.getByLabel("Consultation duration").count(), 0);
    assert.match(await page.locator('[data-testid="service-online"]').innerText(), /15-minute consultation/);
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
    // The Languages trigger itself: the first .de-multi-trigger on the page is the identity step's Country.
    const trigger = field("Languages Known").locator(".de-multi-trigger");
    const triggerEl = await trigger.elementHandle();
    // Put the box at the bottom edge of the window (instant: the page scrolls smoothly by default).
    await page.evaluate((el) => {
      const y = window.scrollY + el.getBoundingClientRect().bottom - window.innerHeight + 4;
      window.scrollTo({ top: y, behavior: "instant" });
    }, triggerEl);
    await sleep(300);
    // A real click: Playwright's own click could scroll the page first.
    const box = await trigger.boundingBox();
    assert.ok(box.y + box.height > 700, `the box sits at the bottom edge ${JSON.stringify(box)}`);
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
    const list = page.locator(".de-multi-list");
    await list.waitFor();
    const lastOption = list.locator(".de-multi-option").last();
    assert.equal((await lastOption.innerText()).trim(), "Other");
    const geometry = await page.evaluate((t) => {
      const listEl = document.querySelector(".de-multi-list");
      listEl.scrollTop = listEl.scrollHeight;
      const r = listEl.getBoundingClientRect();
      const last = [...listEl.querySelectorAll(".de-multi-option")].pop().getBoundingClientRect();
      const triggerRect = t.getBoundingClientRect();
      return { triggerBottom: triggerRect.bottom, top: r.top, bottom: r.bottom, lastTop: last.top, lastBottom: last.bottom, vh: window.innerHeight, scrollable: listEl.scrollHeight > listEl.clientHeight };
    }, triggerEl);
    assert.ok(geometry.scrollable, "the list scrolls on its own");
    assert.ok(geometry.top >= 0 && geometry.bottom <= geometry.vh, `the list fits the window ${JSON.stringify(geometry)}`);
    assert.ok(geometry.lastBottom <= geometry.vh && geometry.lastTop >= 0, `the last item is visible ${JSON.stringify(geometry)}`);
    await lastOption.click();
    assert.ok((await trigger.innerText()).includes("Other"));
    await shot("languages-768");
  });

  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    test(`15. licence, specialty and timezone fields at ${width}px: NPI for US only, lists, uploads, timezone, autosave`, async () => {
      await open({ ...IDENTITY, onboardingVersion: 2, stepsDone: { identity: true } }, { width, height });
      await goTo("Medical Licence Verification");
      // Not a US registration: no NPI and no US states, but the other countries list is there.
      assert.equal(await page.locator(".de-label", { hasText: "NPI number" }).count(), 0);
      assert.equal(await page.locator(".de-label", { hasText: "US states" }).count(), 0);
      assert.equal(await field("Other countries").count(), 1);
      await input("Country of registration").selectOption("US");
      await field("NPI number").waitFor();
      assert.ok(await field("US states").count());

      // NPI: digits only, exactly ten of them (no check digit); a wrong length is not saved.
      const npi = input("NPI number");
      await npi.pressSequentially("12ab3456789");
      assert.equal(await npi.inputValue(), "123456789");
      await npi.blur();
      await until(async () => /NPI/i.test(await field("NPI number").innerText()) && (await field("NPI number").locator(".de-error").count()) === 1, "the NPI error");
      assert.ok(!(await stored()).npiNumber, "a wrong NPI is not stored");
      // Any ten digits are accepted, also one whose Luhn check digit would be wrong.
      await npi.fill("1234567890");
      await npi.blur();
      await until(async () => (await stored()).npiNumber === "1234567890", "the NPI autosaved");

      // States and countries are saved as codes.
      await field("US states").locator(".de-multi-trigger").click();
      await field("US states").locator(".de-multi-option", { hasText: /^\s*Texas\s*$/ }).click();
      await field("US states").locator(".de-multi-option", { hasText: /^\s*California\s*$/ }).click();
      await page.locator(".de-formcard h1").click();
      await until(async () => JSON.stringify((await stored()).licensedStates) === JSON.stringify(["TX", "CA"]), "states autosaved as codes");
      await field("Other countries").locator(".de-multi-trigger").click();
      await field("Other countries").locator(".de-multi-option", { hasText: /^\s*India\s*$/ }).click();
      await page.locator(".de-formcard h1").click();
      await until(async () => JSON.stringify((await stored()).internationalLicenses) === JSON.stringify(["IN"]), "countries autosaved as codes");

      // Government ID takes a PNG; malpractice insurance takes a PDF only.
      const id = field("Government ID");
      await id.locator('input[type="file"]').setInputFiles({ name: "passport.png", mimeType: "image/png", buffer: PNG });
      await until(async () => /passport\.png\s*Remove/.test(await id.locator('[data-testid="file-box"]').innerText()), "the ID upload");
      await until(async () => /passport\.png$/.test((await stored()).idProof || ""), "the ID autosaved");
      const mal = field("Malpractice insurance");
      await mal.locator('input[type="file"]').setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: PNG });
      assert.ok((await mal.innerText()).includes("Only PDF files are allowed."));
      await mal.locator('input[type="file"]').setInputFiles({ name: "cover.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
      await until(async () => /cover\.pdf$/.test((await stored()).malpracticeInsuranceFile || ""), "the insurance autosaved");
      assert.ok(await noSideScroll(), "no sideways scroll on the licence step");
      await shot(`licence-${width}`);

      // The mandatory licence fields: council, registration number and certificate, so Continue is allowed.
      await input("Medical council / authority").fill("TN Medical Council");
      await input("Medical council / authority").blur();
      await input("Registration number").fill("TN-123");
      await input("Registration number").blur();
      const cert = field("Registration certificate");
      await cert.locator('input[type="file"]').setInputFiles({ name: "reg.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
      await until(async () => /reg\.pdf$/.test((await stored()).medicalLicenseFile || ""), "the certificate autosaved");

      // A licence document for each listed state and country: Continue waits for all three, and names what is missing.
      const licenceRow = (kind, code) => page.locator(`[data-testid="licence-${kind}-${code}"]`);
      for (const [kind, code, name] of [["us_state", "TX", "Texas"], ["us_state", "CA", "California"], ["country", "IN", "India"]]) {
        await licenceRow(kind, code).waitFor();
        assert.match(await licenceRow(kind, code).innerText(), new RegExp(`${name}[\\s\\S]*Required[\\s\\S]*PDF · up to 10 MB`));
      }
      await continueBtn().click();
      await until(async () => (await page.locator('[data-testid="licence-missing"]').count()) === 1, "the missing licence summary");
      const summary = await page.locator('[data-testid="licence-missing"]').innerText();
      assert.ok(summary.includes("Licence for Texas is required") && summary.includes("Licence for California is required") && summary.includes("Licence for India is required"));
      assert.ok((await page.locator(".de-formcard h1").innerText()).includes("Licence"), "Continue did not leave the licence step");
      await licenceRow("us_state", "CA").locator('input[type="file"]').setInputFiles({ name: "ca.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 ca") });
      // The green "Uploaded" chip appears once the step save has stored the file (until then it reads "Uploaded · saving…").
      await until(async () => (await licenceRow("us_state", "CA").locator(".de-lic-chip-ok").innerText().catch(() => "")).trim() === "Uploaded", "the California row uploaded and saved");
      await until(async () => (((await stored()).additionalLicences) || []).some((e) => e.name === "CA" && /ca\.pdf$/.test(e.file)), "California autosaved");
      await licenceRow("us_state", "TX").locator('input[type="file"]').setInputFiles({ name: "tx.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 tx") });
      await licenceRow("country", "IN").locator('input[type="file"]').setInputFiles({ name: "in.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 in") });
      await until(async () => (((await stored()).additionalLicences) || []).length === 3, "all three documents autosaved");
      assert.ok(((await stored()).additionalLicences).some((e) => e.name === "CA"), "saving another document keeps California's");
      assert.ok(await noSideScroll(), "no sideways scroll with the licence rows");

      // Switching away from the US keeps nothing US-only in what is sent next.
      await goTo("Professional Profile");
      await input("Primary specialty").selectOption("Cardiology");
      const sub = input("Sub-specialization");
      await sub.fill("Interventional cardiology 123");
      assert.equal(await sub.inputValue(), "Interventional cardiology ");
      await sub.fill("Interventional cardiology");
      await sub.blur();
      await until(async () => (await stored()).subSpecialization === "Interventional cardiology", "sub-specialization autosaved");
      assert.ok(await noSideScroll(), "no sideways scroll on the professional step");

      // Timezone: a searchable list, the offset shown, the bare name saved, the browser zone by default.
      await goTo("Availability");
      const tz = page.locator('.tzs-input');
      await tz.click();
      await tz.fill("kolkata");
      const option = page.locator('.tzs-list [role="option"]').first();
      assert.match(await option.innerText(), /^\(UTC\+05:30\) Asia\/(Kolkata|Calcutta)$/);
      assert.ok(await page.evaluate(() => {
        const r = document.querySelector(".tzs-list").getBoundingClientRect();
        return r.left >= 0 && r.right <= window.innerWidth;
      }), "the list fits the width");
      await shot(`timezone-${width}`);
      await option.locator("button").click();
      await until(async () => (await stored()).timezone === "Asia/Kolkata", "the bare zone name autosaved");
      assert.match(await tz.inputValue(), /Asia\/Kolkata/);
      assert.ok(await noSideScroll(), "no sideways scroll on the availability step");
    });
  }

  test("17. service fees: a ticked service needs its fee and currency; House Call and Clinical Visit are saved; unticking clears", async () => {
    await open(READY);
    await goTo("Availability");
    const row = (id) => page.locator(`[data-testid="service-${id}"]`);
    for (const id of ["online", "house", "clinic"]) assert.equal(await row(id).locator('input[type="number"]').isDisabled(), true, `${id} fee is disabled until ticked`);
    await row("online").locator('input[type="checkbox"]').check();
    await row("online").locator('input[type="number"]').fill("100");
    await row("online").locator("select").selectOption("USD");
    await row("house").locator('input[type="checkbox"]').check();
    await continueBtn().click();
    await until(async () => (await row("house").innerText()).includes("Please enter your fee"), "the missing house call fee");
    await row("house").locator('input[type="number"]').fill("150");
    await row("house").locator("select").selectOption("USD");
    if (process.env.E2E_SCREENSHOTS === "1") {
      fs.mkdirSync(shotDir, { recursive: true });
      await page.locator(".de-formcard").screenshot({ path: path.join(shotDir, "service-fees-card.png") });
    }
    await continueBtn().click();
    await page.waitForSelector('.de-formcard h1:has-text("Payout")');
    const saved = await stored();
    assert.equal(saved.consultantFees, 100);
    assert.equal(saved.houseCallFee, 150);
    assert.equal(saved.houseCallCurrency, "USD");
    assert.ok(saved.clinicVisitFee === undefined || saved.clinicVisitFee === null, "the unticked clinical visit has no fee");
    await page.getByRole("button", { name: /Back/ }).click();
    await page.waitForSelector('.de-formcard h1:has-text("Availability")');
    assert.equal(await row("house").locator('input[type="checkbox"]').isChecked(), true, "a saved fee shows its service ticked");
    assert.equal(await row("clinic").locator('input[type="checkbox"]').isChecked(), false);
    await row("house").locator('input[type="checkbox"]').uncheck();
    await until(async () => { const r = await stored(); return r.houseCallFee === null || r.houseCallFee === undefined; }, "the house call fee cleared");
  });

  for (const width of [320, 360, 390, 430, 768]) {
    test(`18. availability and service fees at ${width}px: no sideways scroll, nothing outside the screen, days menu inside, touch targets 40px`, async () => {
      await open({ ...READY, timezone: "America/Argentina/ComodRivadavia", availableDaysText: "Mon, Tue, Wed, Thu, Fri, Sat, Sun", availableHoursText: "09:00-17:00", feeAmount: 100, feeCurrency: "USD", houseCallFee: 150, houseCallCurrency: "USD", clinicVisitFee: 200, clinicVisitCurrency: "USD" }, { width, height: 800 });
      await goTo("Availability");
      await page.locator('[data-testid="service-clinic"]').waitFor();
      if (process.env.E2E_SCREENSHOTS === "1") {
        fs.mkdirSync(shotDir, { recursive: true });
        await page.locator(".de-formcard").screenshot({ path: path.join(shotDir, `step4-${width}-card.png`) });
      }
      assert.ok(await noSideScroll(), "no sideways scroll");
      // Everything visible stays inside the screen.
      const outside = await page.evaluate(() => {
        const w = window.innerWidth;
        return [...document.querySelectorAll(".de-availability *")].filter((e) => {
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") return false;
          if (e.closest(".de-timebox-select") || e.classList.contains("de-timebox-select")) return false;
          return r.left < -0.5 || r.right > w + 0.5;
        }).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`).slice(0, 8);
      });
      assert.deepEqual(outside, [], "elements outside the screen");
      // Fee and currency sit side by side with equal width, or stacked full width on a small screen.
      const fields = await page.evaluate(() => [...document.querySelectorAll('[data-testid="service-online"] .de-svc-fields > *')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, w: r.width, t: r.top }; }));
      assert.equal(fields.length, 2);
      if (Math.abs(fields[0].t - fields[1].t) < 2) assert.ok(Math.abs(fields[0].w - fields[1].w) < 2, "fee and currency are equal columns");
      else assert.ok(Math.abs(fields[0].w - fields[1].w) < 2, "stacked fee and currency have the same full width");
      // Touch targets.
      const small = await page.evaluate(() => [...document.querySelectorAll(".de-availability select, .de-availability input:not([type=checkbox]):not(.de-timebox-select), .de-footbuttons button, .de-timebox, .de-chipbox")]
        .filter((e) => e.getBoundingClientRect().width > 0).filter((e) => e.getBoundingClientRect().height < 40).map((e) => `${e.tagName}.${String(e.className).slice(0, 30)}:${Math.round(e.getBoundingClientRect().height)}`));
      assert.deepEqual(small, [], "controls shorter than 40px");
      // The days menu opens inside the screen.
      await page.getByRole("button", { name: "Available days" }).click();
      const menu = page.locator(".de-chipmenu");
      await menu.waitFor();
      const box = await menu.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: window.innerWidth }; });
      assert.ok(box.l >= 0 && box.r <= box.w, "the days menu is inside the screen");
      await shot(`step4-${width}-days`);
      await page.keyboard.press("Escape");
      await page.locator(".de-footrow").scrollIntoViewIfNeeded();
      const foot = await page.evaluate(() => [...document.querySelectorAll(".de-footrow button")].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: window.innerWidth }; }));
      assert.ok(foot.length >= 3 && foot.every((b) => b.l >= 0 && b.r <= b.w), "footer buttons inside the screen");
      assert.ok(await noSideScroll(), "no sideways scroll after opening the menu");
      await shot(`step4-${width}-footer`);
    });
  }

  test("16. a legacy timezone label stays selected and is kept as stored", async () => {
    await open({ ...READY, timezone: "Asia/Kolkata (IST)" });
    await goTo("Availability");
    assert.match(await page.locator(".tzs-input").inputValue(), /Asia\/Kolkata/);
    await page.locator(".de-formcard h1").click();
    await sleep(1500);
    assert.equal((await stored()).timezone, "Asia/Kolkata (IST)");
  });
});
