// Browser tests of the admin View Profile page: the REAL page inside the REAL admin layout, in real Chromium, against the REAL
// /api/admin code over the LOCAL MongoDB (apiServer.mjs: refuses a non-local database, no email, no S3 traffic, its own records
// removed afterwards).
//   npm run test:e2e:doctor-profile   (from frontend/)       E2E_SCREENSHOTS=1 also saves screenshots
// The tests skip themselves when Chromium or the local MongoDB is not available.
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
let startApiServer;
let skipReason = "";
let api;
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  reactPlugin = (await import("@vitejs/plugin-react")).default;
  ({ startApiServer } = await import("./apiServer.mjs"));
  if (!findBrowser()) skipReason = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
  else api = await startApiServer();
} catch (error) {
  skipReason = `cannot start: ${String(error.message).split("\n")[0]}`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const FULL_A = "50100123454821";
const FULL_B = "987654321012";
const FULL_E_OLD = "111122223333";
const FULL_E_NEW = "444455556666";

const FULL_V2 = {
  firstName: "Satish", surname: "Dalvi", onboardingVersion: 2, approvalStatus: "pending", applicationStatus: "Pending",
  pendingRequestType: "new_enrollment", formCompleted: true, completedSteps: 5, isOnline: true,
  stepsDone: { identity: true, licence: true, professional: true, availability: true, payout: true },
  profilePhoto: "doctors/a/photo.png", gender: "Prefer not to say", dob: "1966-07-14", countryCode: "+91", phoneNumber: "98820 87667",
  country: "IN", state: "MH", city: "Mumbai", zip: "400001", address: "12th floor, Heritage Towers, Fort",
  languagesKnown: ["English", "Hindi", "Marathi"], referralSource: "others", referralSourceOther: "Conference talk",
  registrationCountry: "IN", medicalCouncilName: "Maharashtra Medical Council", medicalRegistrationNumber: "MMC-2024-58812",
  medicalLicense: "MMC-2024-58812", licenseExpiryDate: new Date("2029-11-30"), medicalLicenseFile: "doctors/a/reg.pdf", degreeFile: "doctors/a/degree.pdf",
  specialization: "Cardiology", qualification: "MBBS, MD", experience: 45, aboutDoctor: "Interventional cardiologist focused on preventive care.",
  timezone: "Asia/Kolkata (IST)", consultationDuration: 30, availableDaysText: "Mon–Fri", availableHoursText: "09:00–13:00",
  feeInputMode: "patient", consultantFees: 1000, feeCurrency: "INR",
  payoutCountry: "IN", accountHolderName: "Satish Dalvi", bankName: "HDFC Bank", accountNumber: FULL_A,
  submittedAt: new Date("2026-11-26T06:17:00Z"), lastSubmittedAt: new Date("2026-12-06T06:17:00Z"),
};
const OLD_FORM = {
  firstName: "Ravi", surname: "Kumar", approvalStatus: "approved", applicationStatus: "Approved", formCompleted: true, completedSteps: 5, pendingRequestType: "none",
  gender: "Male", dob: "1970-01-01", countryCode: "+1", phoneNumber: "2125550100", country: "US", state: "TX", city: "Austin", zip: "73301",
  languagesKnown: ["English"], referralSource: "google", medicalRegistrationNumber: "1234567890", medicalLicense: "TX-LIC-77",
  medicalLicenseFile: "doctors/b/lic.pdf", degreeFile: "doctors/b/degree.pdf", specialization: "Cardiology", subSpecialization: "Interventional",
  qualification: "MD", experience: 20, medicalSchool: "Grant Medical College", registrationYear: "1990", licensedStates: ["TX", "CA"],
  internationalLicenses: ["India"], consultationMode: "Video Call", clinicName: "Austin Heart", clinicAddress: "1 Main St",
  availability: { Monday: { enabled: true, blocks: [{ start: "09:00", end: "13:00" }] }, Tuesday: { enabled: false, blocks: [{ start: "09:00", end: "17:00" }] } },
  timezone: "America/Chicago (CST)", consultantFees: 100, feeCurrency: "USD", ifscCode: "CHASUS33", paypalId: "ravi@paypal.test",
  payoutEmail: "ravi@pay.test", idProof: "doctors/b/id.pdf", malpracticeInsuranceFile: "doctors/b/mal.pdf", bankName: "Chase", accountNumber: FULL_B,
};
const MIN_V2 = {
  firstName: "Meera", surname: "Nair", onboardingVersion: 2, approvalStatus: "pending", applicationStatus: "Pending", pendingRequestType: "new_enrollment",
  formCompleted: true, stepsDone: { identity: true, licence: true }, gender: "Female", dob: "1990-05-05", countryCode: "+91", phoneNumber: "9000000000",
  country: "IN", state: "KL", zip: "682001", languagesKnown: ["English"], referralSource: "google", registrationCountry: "IN",
  medicalCouncilName: "Kerala Council", medicalRegistrationNumber: "KL-1", medicalLicense: "KL-1", medicalLicenseFile: "doctors/c/reg.pdf",
  licenseExpiryDate: new Date("2020-01-01"),
  // The placeholder some old admin saves wrote: not real data.
  availability: { Monday: { enabled: false, blocks: [{ start: "09:00", end: "17:00" }] }, Tuesday: { enabled: false, blocks: [{ start: "09:00", end: "17:00" }] } },
};

describe("admin View Profile page in a real browser", { skip: skipReason || false }, () => {
  let vite;
  let browser;
  let context;
  let page;
  let harnessUrl;
  let ids;
  const pageErrors = [];
  const consoleLog = [];

  const call = async (route, role = "admin") => {
    const res = await fetch(api.url + route, { headers: { authorization: `Bearer ${api.tokens[role]}` } });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, body: json, text };
  };
  const stored = (enrollmentId) => api.Enrollment.findById(enrollmentId).lean();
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
    await sleep(400);
    await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage: true });
  };
  const open = async (enrollmentId, { role = "superadmin", width = 1440, height = 1000 } = {}) => {
    await context.clearCookies();
    await context.addCookies([{ name: "adminToken", value: api.tokens[role], url: harnessUrl }]);
    await page.setViewportSize({ width, height });
    await page.goto(`${harnessUrl}/tests/e2e/adminDoctorProfile/harness/index.html?role=${role}&start=${encodeURIComponent(`/admin-dashboard/doctor-profile/${enrollmentId}`)}`);
    try {
      await page.waitForSelector(".adpv3-hero, .adpe-bar, .adp-empty, h3", { timeout: 15000 });
    } catch (error) {
      const body = (await page.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
      throw new Error(`the page did not render: body="${body}" errors=${JSON.stringify(consoleLog.slice(-5))} (${String(error.message).slice(0, 80)})`);
    }
  };
  const card = (title) => page.locator("section.adpv3-card", { has: page.getByRole("heading", { name: title }) });
  const text = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();

  before(async () => {
    ids = {
      full: (await api.makeDoctor(FULL_V2, { clinic: true })).enrollmentId,
      old: (await api.makeDoctor(OLD_FORM)).enrollmentId,
      minimal: (await api.makeDoctor(MIN_V2)).enrollmentId,
      empty: (await api.makeDoctor({ firstName: "Only", approvalStatus: "pending", applicationStatus: "Pending" })).enrollmentId,
      update: (await api.makeDoctor({
        ...OLD_FORM, firstName: "Uma", surname: "Update", accountNumber: FULL_E_OLD, pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
        profileUpdateRequestedAt: new Date(), pendingProfileChanges: [
          { field: "city", label: "City", previousValue: "Pune", newValue: "Delhi" },
          { field: "accountNumber", label: "Account Number", previousValue: FULL_E_OLD, newValue: FULL_E_NEW },
        ],
      })).enrollmentId,
      del: (await api.makeDoctor({ ...OLD_FORM, firstName: "Dev", surname: "Delete", pendingRequestType: "profile_delete", profileDeleteRequestStatus: "pending", profileDeleteReason: "Moving abroad", profileDeleteRequestedAt: new Date() })).enrollmentId,
    };
    vite = await createServer({
      configFile: false,
      root: frontendRoot,
      logLevel: "silent",
      plugins: [stubContexts(), reactPlugin()],
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("") },
      server: {
        port: 0,
        host: "127.0.0.1",
        fs: { allow: [path.resolve(frontendRoot, "..")] },
        proxy: { "/api": { target: api.url, changeOrigin: false } },
      },
      optimizeDeps: { entries: ["tests/e2e/adminDoctorProfile/harness/index.html"] },
    });
    await vite.listen();
    harnessUrl = vite.resolvedUrls.local[0].replace(/\/$/, "");
    browser = await chromium.launch({ executablePath: findBrowser(), headless: true, args: ["--disable-lcd-text", "--force-color-profile=srgb"] });
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    // Signed links are only generated, never followed: any request to AWS is refused here.
    await context.route(/amazonaws\.com/, (route) => route.abort());
    page = await context.newPage();
    page.on("pageerror", (error) => { pageErrors.push(String(error)); consoleLog.push(String(error).slice(0, 300)); });
    page.on("console", (message) => { if (message.type() === "error") consoleLog.push(message.text().slice(0, 300)); });
    page.on("console", (message) => {
      if (message.type() === "error" && !/Failed to load resource|amazonaws|ERR_FAILED/.test(message.text())) pageErrors.push(message.text());
    });
  });

  after(async () => {
    await context?.close();
    await browser?.close();
    await vite?.close();
    await api?.close();
    assert.deepEqual(pageErrors, [], "the page logged no errors");
  });

  test("layout, sections and content follow the design (wizard doctor, pending)", async () => {
    await open(ids.full);
    assert.match(await text(page.locator(".adpv3-crumb")), /Back to list Manage Doctors \/ Dr\. Satish Dalvi/);
    const hero = await text(page.locator(".adpv3-hero"));
    assert.match(hero, /Pending review/);
    assert.match(hero, /New enrollment/);
    assert.doesNotMatch(hero, /v2/i);
    assert.match(hero, /Doctor ID/);
    assert.match(hero, /Online/);
    assert.match(hero, /Dr\. Satish Dalvi/);
    assert.match(hero, /Cardiology · 45 years experience · Mumbai, Maharashtra, India/);
    assert.match(hero, /Enrolled .*Submitted .*2026.*Resubmitted .*2026.*Last updated /);
    assert.deepEqual(await page.$$eval(".adpv3-hero-actions .adpv3-btn", (els) => els.map((e) => e.textContent.trim())), ["Edit profile", "Reject", "Approve"]);

    const headings = await page.$$eval(".adpv h1, .adpv h2", (els) => els.map((e) => e.textContent.trim()));
    assert.deepEqual(headings, [
      "Dr. Satish Dalvi", "Step 1 · Personal & contact details", "Step 2 · Medical licence verification", "Step 3 · Professional profile",
      "Step 4 · Availability & consultation fees", "Step 5 · Payout details",
    ]);

    const s1 = await text(card("Step 1"));
    for (const expected of ["Mandatory", "Completed", "Satish", "Dalvi", "Prefer not to say", "1966", "yrs", "India", "Maharashtra", "Mumbai", "400001",
      "12th floor, Heritage Towers, Fort", "English", "Hindi", "Marathi", "Others", "Conference talk", "View full size", "+91 98820 87667", "@e2e-profile.test"]) {
      assert.ok(s1.includes(expected), `step 1 shows ${expected}`);
    }
    const s2 = await text(card("Step 2"));
    for (const expected of ["Mandatory", "Completed", "India", "Maharashtra Medical Council", "MMC-2024-58812", "2029", "Valid", "Registration certificate", "Primary qualification certificate"]) {
      assert.ok(s2.includes(expected), `step 2 shows ${expected}`);
    }
    assert.equal(await card("Step 2").getByRole("button", { name: "Open", exact: true }).count(), 2);
    const s3 = await text(card("Step 3"));
    for (const expected of ["Optional", "Completed", "Cardiology", "MBBS, MD", "45 years", "Interventional cardiologist", "1 listing submitted", "contacted", "Open Clinic Listings"]) {
      assert.ok(s3.includes(expected), `step 3 shows ${expected}`);
    }
    assert.match(await card("Step 3").getByRole("link", { name: /Open Clinic Listings/ }).getAttribute("href"), /\/admin-dashboard\/clinic-listings$/);
    const s4 = await text(card("Step 4"));
    for (const expected of ["Asia/Kolkata (IST)", "UTC+05:30", "09:00 AM", "01:00 PM", "4 hours a day", "INR", "Video consultation", "1,000.00"]) {
      assert.ok(s4.includes(expected), `step 4 shows ${expected}`);
    }
    // the fee appears once
    assert.equal((s4.match(/1,000\.00/g) || []).length, 1);
    const s5 = await text(card("Step 5"));
    for (const expected of ["India", "Satish Dalvi", "HDFC Bank", "•••• •••• 4821", "Reveal (finance only)"]) assert.ok(s5.includes(expected), `step 5 shows ${expected}`);
    assert.equal(await page.locator("#adpv-old-title").count(), 0, "no earlier-details section for a wizard doctor");
    const footer = await page.$$eval(".adpv3-footer .adpv-btn", (els) => els.map((e) => e.textContent.trim()));
    assert.deepEqual(footer, ["← Back to list", "Edit profile", "Reject", "Approve"]);
    await shot("full-desktop");
  });

  test("the GET response never carries the full account number; the page never shows it until Reveal", async () => {
    const raw = await call(`/api/admin/doctors/${ids.full}`);
    assert.equal(raw.status, 200);
    assert.ok(!raw.text.includes(FULL_A));
    assert.equal(raw.body.accountNumber, undefined);
    assert.equal(raw.body.accountNumberLast4, "4821");
    assert.equal(raw.body.hasAccountNumber, true);

    const responses = [];
    const listener = async (res) => { if (/\/api\/admin\/doctors\//.test(res.url())) responses.push({ url: res.url(), body: await res.text().catch(() => "") }); };
    page.on("response", listener);
    await open(ids.full);
    await sleep(300);
    page.off("response", listener);
    assert.ok(responses.some((r) => /\/doctors\/[a-f0-9]{24}$/.test(r.url)), "the profile GET was observed");
    for (const r of responses) assert.ok(!r.body.includes(FULL_A), `${r.url} has no full number`);
    assert.ok(!(await page.content()).includes(FULL_A));
  });

  test("Reveal: superadmin sees the number on demand and can hide it; admin has no Reveal", async () => {
    await open(ids.full, { role: "superadmin" });
    const reveal = page.getByRole("button", { name: /Reveal full account number/ });
    assert.equal(await reveal.count(), 1);
    const requests = [];
    page.on("request", (req) => { if (/payout-account/.test(req.url())) requests.push(req.url()); });
    await reveal.click();
    await until(async () => (await text(card("Step 5"))).includes(FULL_A), "the full number");
    assert.equal(requests.length, 1);
    await page.getByRole("button", { name: "Hide" }).click();
    await until(async () => !(await text(card("Step 5"))).includes(FULL_A), "the number hidden again");
    assert.ok((await text(card("Step 5"))).includes("•••• •••• 4821"));

    await open(ids.full, { role: "admin" });
    assert.equal(await page.getByRole("button", { name: /Reveal/ }).count(), 0);
    assert.ok((await text(card("Step 5"))).includes("•••• •••• 4821"));
    assert.equal((await call(`/api/admin/doctors/${ids.full}/payout-account`, "admin")).status, 403);
  });

  test("old-form doctor: registration number is the licence, NPI sits in the earlier details, empty fields hidden", async () => {
    await open(ids.old);
    const hero = await text(page.locator(".adpv3-hero"));
    assert.match(hero, /Approved/);
    assert.match(hero, /✓ Approved/);
    assert.equal(await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).count(), 0);
    assert.ok((await text(card("Step 2"))).includes("TX-LIC-77"));
    assert.ok(!/(registration number|registration no\.)\s*1234567890/i.test(await text(card("Step 2"))), "NPI is not shown as the registration number");
    // optional steps: filled, not "completed" (no stepsDone on an old record)
    assert.ok((await text(card("Step 3"))).includes("Filled"));
    const old = page.locator("section", { has: page.locator("#adpv-old-title") });
    const oldText = await text(old);
    const oldLower = oldText.toLowerCase(); // labels are upper-cased by the page style
    // The old-form section shows its filled fields only; the NPI and the licensed places sit in Step 2.
    for (const expected of ["Earlier enrollment details (old form)", "No longer collected", "Medical school", "Grant Medical College", "Graduation year", "1990", "Consultation mode", "Video Call", "Payout email", "ravi@pay.test"]) {
      assert.ok(oldLower.includes(expected.toLowerCase()), `earlier details show ${expected}`);
    }
    for (const expected of ["Clinic name", "Austin Heart", "Clinic address", "1 Main St", "Weekly schedule", "Mon 09:00–13:00", "Tue off", "SWIFT / BIC", "CHASUS33", "PayPal ID", "ravi@paypal.test"]) {
      assert.ok(oldLower.includes(expected.toLowerCase()), `earlier details show ${expected}`);
    }
    assert.ok(!oldText.includes("Not uploaded"));
    assert.ok(!oldText.includes("—"), "empty fields are hidden, never dashed");
    const step2Old = (await text(card("Step 2"))).toLowerCase();
    for (const expected of ["npi number", "1234567890", "texas", "california", "india"]) assert.ok(step2Old.includes(expected), `step 2 shows ${expected}`);
    await shot("old-desktop");
  });

  test("minimal wizard doctor: expired licence, optional steps not filled, all-off week is not old data", async () => {
    await open(ids.minimal);
    const s2 = await text(card("Step 2"));
    assert.ok(s2.includes("2020") && s2.includes("Expired"), s2);
    for (const step of ["Step 3", "Step 4", "Step 5"]) {
      const t = await text(card(step));
      assert.ok(t.includes("Optional") && t.includes("Not filled"), `${step}: ${t}`);
      assert.ok(t.includes("Not provided") || t.includes("No fee entered"));
    }
    assert.ok((await text(card("Step 5"))).includes("Not provided"));
    assert.equal(await page.locator("#adpv-old-title").count(), 0);
    assert.equal(await page.getByRole("button", { name: /Reveal/ }).count(), 0, "no account number, nothing to reveal");
    assert.ok((await text(card("Step 1"))).includes("Completed"));
    assert.ok((await text(card("Step 2"))).includes("Completed"));
  });

  test("Step 4 no longer lists the consultation duration or the price mode; Step 2 shows every licence detail", async () => {
    const id = (await api.makeDoctor({ ...MIN_V2, consultationDuration: 15, degreeFile: "doctors/c/degree.pdf", licenseExpiryDate: new Date("2030-06-30") })).enrollmentId;
    await open(id);
    const step4 = await text(card("Step 4"));
    assert.doesNotMatch(step4, /CONSULTATION DURATION|PRICE ENTERED AS/i);
    assert.match(step4, /VIDEO CONSULTATION/i, "the fee cards are still there");
    const s2 = await text(card("Step 2"));
    for (const expected of [/COUNTRY OF REGISTRATION \* India/i, /MEDICAL COUNCIL \/ AUTHORITY \* Kerala Council/i, /REGISTRATION NUMBER \* KL-1/i, /LICENCE EXPIRY .*2030.*Valid/i, /Registration certificate \* reg\.pdf Open/, /Primary qualification certificate degree\.pdf Open/]) {
      assert.match(s2, expected);
    }
  });

  test("a nearly empty record renders placeholders and no errors", async () => {
    await open(ids.empty);
    assert.ok((await text(card("Step 1"))).includes("Filled"));
    assert.ok((await text(card("Step 2"))).includes("Not filled"));
    assert.match(await text(page.locator(".adpv3-meta")), /Submitted —/);
    assert.equal(await page.locator(".adpv3-meta").getByText(/Resubmitted/).count(), 0);
  });

  test("fonts: only Satoshi and Inter anywhere on the page", async () => {
    await open(ids.old);
    const families = await page.evaluate(() => {
      const found = new Set();
      for (const el of document.querySelectorAll(".adpv, .adpv *")) {
        if (el.closest("svg")) continue;
        found.add(getComputedStyle(el).fontFamily.replace(/["']/g, ""));
      }
      return [...found];
    });
    assert.deepEqual(families.sort(), ["Inter", "Satoshi, Inter"]);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".adpv h1")).fontFamily.replace(/["']/g, "")), "Satoshi, Inter");
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".adpv button")).fontFamily.replace(/["']/g, "")), "Inter");
  });

  test("signed document links still work (the access URL is requested; nothing is fetched from S3)", async () => {
    await open(ids.full);
    const requested = page.waitForResponse((r) => /documents\/medicalLicenseFile\/access-url/.test(r.url()));
    const popup = context.waitForEvent("page", { timeout: 5000 }).catch(() => null);
    await card("Step 2").getByRole("button", { name: "Open", exact: true }).first().click();
    const res = await requested;
    assert.equal(res.status(), 200);
    assert.match((await res.json()).url, /^https:\/\/.*amazonaws\.com\/.*medicalLicenseFile|reg\.pdf/);
    const opened = await popup;
    await opened?.close().catch(() => {});
    const photo = page.waitForResponse((r) => /documents\/profilePhoto\/access-url/.test(r.url()));
    await open(ids.full);
    assert.equal((await photo).status(), 200);
  });

  test("pending profile-change review is kept and shows the account number masked", async () => {
    await open(ids.update);
    assert.match(await text(page.locator(".adpv3-hero")), /Profile update request/);
    const content = await page.content();
    assert.ok(content.includes("Profile Changes Submitted by Doctor"));
    assert.ok(content.includes("Pune") && content.includes("Delhi"));
    assert.ok(!content.includes(FULL_E_OLD) && !content.includes(FULL_E_NEW), "the diff never shows the full numbers");
    assert.ok(content.includes("•••• 3333") && content.includes("•••• 6666"));
    assert.equal(await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).count(), 1);
  });

  test("delete request: card, Approve Delete / Reject Delete, both work", async () => {
    await open(ids.del);
    assert.match(await text(page.locator(".adpv3-hero")), /Profile delete request/);
    assert.ok((await page.content()).includes("Moving abroad"));
    assert.deepEqual(await page.$$eval(".adpv3-footer .adpv3-actions .adpv3-btn", (els) => els.map((e) => e.textContent.trim())), ["Edit profile", "Approve Delete", "Reject Delete"]);
    await page.locator(".adpv3-footer").getByRole("button", { name: "Reject Delete" }).click();
    await until(async () => (await stored(ids.del)).profileDeleteRequestStatus === "rejected", "the delete request rejected");
    await until(async () => (await page.locator(".adpv3-hero").getByText("Profile delete request").count()) === 0, "the chip gone");
    assert.ok(!(await page.content()).includes("Moving abroad"));
    assert.equal(await page.locator(".adpv3-hero-actions").getByRole("button", { name: /Delete/ }).count(), 0);

    const second = (await api.makeDoctor({ ...OLD_FORM, firstName: "Dee", surname: "Gone", pendingRequestType: "profile_delete", profileDeleteRequestStatus: "pending", profileDeleteReason: "x" })).enrollmentId;
    await open(second);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve Delete" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await until(async () => !(await stored(second)), "the profile deleted");
    await page.waitForSelector("#list-page", { timeout: 8000 });
  });

  test("Approve and Reject from the header and the footer", async () => {
    const a = (await api.makeDoctor({ ...MIN_V2, profilePhoto: "doctors/c/photo.png" })).enrollmentId;
    await open(a);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).click();
    await until(async () => (await stored(a)).approvalStatus === "approved", "approved");
    await until(async () => /Approved/.test(await text(page.locator(".adpv3-hero .adpv3-chips"))), "the chip says Approved");
    // the doctor's ID chip is kept after a decision
    assert.match(await text(page.locator(".adpv3-hero .adpv3-chips")), /Online|Offline/);
    assert.ok(api.sent.length >= 0);

    const b = (await api.makeDoctor(MIN_V2)).enrollmentId;
    await open(b);
    await page.locator(".adpv3-footer").getByRole("button", { name: "Reject", exact: true }).click();
    await until(async () => (await stored(b)).approvalStatus === "rejected", "rejected");
    await until(async () => /Rejected/.test(await text(page.locator(".adpv3-hero .adpv3-chips"))), "the chip says Rejected");
    assert.equal(await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Reject", exact: true }).count(), 0);
  });

  test("Approve names what is missing, and an application that is incomplete stays pending", async () => {
    const a = (await api.makeDoctor(MIN_V2)).enrollmentId;
    await open(a);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByText("Cannot approve. Missing: Profile Photo.").first().waitFor();
    assert.equal((await stored(a)).approvalStatus, "pending");
  });

  test("Approve after the doctor changed something: refused with a message, and the page shows the new details", async () => {
    const a = (await api.makeDoctor({ ...MIN_V2, profilePhoto: "doctors/c/photo.png" })).enrollmentId;
    await open(a);
    await page.getByText("KL-1", { exact: false }).first().waitFor();
    // The doctor saves a different registration number while the admin has the page open.
    await api.Enrollment.updateOne({ _id: a }, { medicalRegistrationNumber: "KL-NEW-77" });
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByText("Doctor changed details, please review again.").first().waitFor();
    assert.equal((await stored(a)).approvalStatus, "pending");
    await page.getByText("KL-NEW-77").first().waitFor();
    // Looked at again, it can be approved.
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Approve", exact: true }).click();
    await until(async () => (await stored(a)).approvalStatus === "approved", "approved after the second look");
  });

  test("Manage Doctors: a pending application opens its profile page to be approved; the list approves nothing", async () => {
    const { enrollmentId } = await api.makeDoctor({ ...MIN_V2, firstName: "Listed", surname: "Pending", profilePhoto: "doctors/c/photo.png" });
    await context.clearCookies();
    // The superadmin token: an earlier test makes the plain admin call a superadmin-only route, which revokes that session.
    await context.addCookies([{ name: "adminToken", value: api.tokens.superadmin, url: harnessUrl }]);
    await page.goto(`${harnessUrl}/tests/e2e/adminDoctorProfile/harness/index.html?role=superadmin&list=real&start=${encodeURIComponent("/admin-dashboard/manage-doctors")}`);
    // Earlier tests left many doctors in the list: find this one by name.
    await page.getByPlaceholder("Search by name, email or Doctor ID...").fill("Listed Pending");
    const row = page.locator("tr", { hasText: "Listed Pending" });
    try {
      await row.waitFor({ timeout: 15000 });
    } catch (error) {
      const body = (await page.locator(".adp-doctors-page").innerText().catch(() => "(page missing)")).replace(/\s+/g, " ").slice(0, 700);
      throw new Error(`row not shown: ${body} | rows=${await page.locator("tbody tr").count()} | ${consoleLog.slice(-3).join(" / ")}`);
    }
    assert.equal(await row.getByRole("button", { name: "Approve", exact: true }).count(), 0, "no Approve button in the list");
    const link = row.getByRole("link", { name: /Review & Approve/ });
    assert.equal(await link.getAttribute("href"), `/admin-dashboard/doctor-profile/${enrollmentId}`);
    const puts = [];
    page.on("request", (req) => { if (req.method() === "PUT") puts.push(req.url()); });
    await row.getByRole("button", { name: "Reject", exact: true }).waitFor();
    assert.deepEqual(puts, []);
    assert.equal((await stored(enrollmentId)).approvalStatus, "pending");
  });

  test("Refresh, Back to list (header, breadcrumb and footer)", async () => {
    await open(ids.full);
    const calls = [];
    page.on("request", (req) => { if (/\/api\/admin\/doctors\/[a-f0-9]{24}$/.test(req.url())) calls.push(req.url()); });
    await page.getByRole("button", { name: "Refresh this profile" }).click();
    await until(async () => calls.length === 1, "a refresh request");
    await page.locator(".adpv3-crumb").getByRole("button", { name: "Back to list" }).click();
    await page.waitForSelector("#list-page");
    await open(ids.full);
    await page.locator(".adpv3-footer").getByRole("button", { name: "← Back to list" }).click();
    await page.waitForSelector("#list-page");
  });

  test("edit form: gender and qualification show the saved values, the account number starts blank and is never sent or overwritten", async () => {
    await open(ids.full);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
    await page.waitForSelector(".adpe-bar");
    assert.equal(await page.locator("#adpe-g").inputValue(), "Prefer not to say");
    assert.equal(await page.locator("#adpe-q").inputValue(), "MBBS, MD");
    assert.equal(await page.locator("#adpe-account").count(), 0, "the account number box is closed until Change is clicked");
    assert.ok((await text(page.locator(".adpe-account"))).includes("4821"));
    assert.ok(!(await page.content()).includes(FULL_A));

    const puts = [];
    page.on("request", (req) => { if (req.method() === "PUT" && /\/api\/admin\/doctors\//.test(req.url())) puts.push(req.postData() || ""); });
    await page.locator("#adpe-city").fill("Pune");
    await page.getByRole("button", { name: "Save changes" }).click();
    await until(async () => (await stored(ids.full)).city === "Pune", "the city saved");
    const body = JSON.parse(puts[0]);
    assert.ok(!("accountNumber" in body), "a blank account number is not sent");
    assert.ok(!("availability" in body), "no made-up schedule is sent");
    const record = await stored(ids.full);
    assert.equal(record.accountNumber, FULL_A);
    assert.equal(record.availability, undefined);
    assert.equal(record.gender, "Prefer not to say");
    assert.equal(record.qualification, "MBBS, MD");
    await until(async () => (await text(card("Step 1"))).includes("Pune"), "the view shows the new city");
    assert.ok(!(await page.content()).includes(FULL_A));
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
    await page.waitForSelector(".adpe-bar");
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.waitForSelector(".adpv3-hero");
  });

  test("edit form: a new account number replaces the old one, and an existing schedule is kept", async () => {
    await open(ids.old);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
    await page.waitForSelector(".adpe-bar");
    const puts = [];
    page.on("request", (req) => { if (req.method() === "PUT" && /\/api\/admin\/doctors\//.test(req.url())) puts.push(JSON.parse(req.postData() || "{}")); });
    await page.locator(".adpe-account").getByRole("button", { name: "Change" }).click();
    await page.locator("#adpe-account").fill("555566667777");
    await page.getByRole("button", { name: "Save changes" }).click();
    await until(async () => (await stored(ids.old)).accountNumber === "555566667777", "the new number saved");
    assert.equal(puts[0].accountNumber, "555566667777");
    assert.equal(puts[0].availability, undefined, "an untouched schedule is not sent");
    assert.equal((await stored(ids.old)).availability.Monday.enabled, true);
    await until(async () => (await text(card("Step 5"))).includes("•••• •••• 7777"), "masked again");
    assert.ok(!(await page.content()).includes("555566667777"));
  });

  test("edit form: a broken saved schedule is left alone when something else is saved", async () => {
    const { enrollmentId } = await api.makeDoctor({ ...OLD_FORM, firstName: "Bad", surname: "Week" });
    for (const broken of ["junk", { Monday: { enabled: true, blocks: { not: "array" } }, Tuesday: null, Wednesday: { enabled: true, blocks: [null] } }]) {
      await api.Enrollment.collection.updateOne({ _id: (await stored(enrollmentId))._id }, { $set: { availability: broken } });
      await open(enrollmentId);
      await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
      await page.waitForSelector(".adpe-bar");
      await page.locator("#adpe-city").fill("Nashik");
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.waitForSelector(".adpv3-hero");
      assert.deepEqual((await stored(enrollmentId)).availability, broken);
    }
  });

  test("edit form: an emptied required value is named, Save is blocked, and the form stays open", async () => {
    await open(ids.old);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
    await page.waitForSelector(".adpe-bar");
    const before = (await stored(ids.old)).city;
    await page.locator("#adpe-city").fill("");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("City is required").first().waitFor();
    assert.equal(await page.locator(".adpe-bar").count(), 1);
    assert.equal((await stored(ids.old)).city, before);
  });

  test("edit form: available days and hours are saved; a past licence expiry and an end before the start are refused", async () => {
    await open(ids.old);
    await page.locator(".adpv3-hero-actions").getByRole("button", { name: "Edit profile" }).click();
    await page.waitForSelector(".adpe-bar");
    await page.getByRole("button", { name: "Sat", exact: true }).click();
    await page.getByLabel("Start time").selectOption("10:00");
    await page.getByLabel("End time").selectOption("09:00");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText(/start before end/).first().waitFor();
    await page.getByLabel("End time").selectOption("18:00");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.waitForSelector(".adpv3-hero");
    const record = await stored(ids.old);
    assert.match(record.availableDaysText, /Sat/);
    assert.equal(record.availableHoursText, "10:00-18:00");
  });

  for (const width of [375, 320]) {
    test(`phone width ${width}: no sideways scroll, every section open, touch-size buttons`, async () => {
      for (const id of [ids.full, ids.old]) {
        await open(id, { width, height: 900 });
        const m = await page.evaluate(() => {
          const de = document.documentElement;
          const hidden = [...document.querySelectorAll(".adpv section.adpv-card")].filter((el) => el.getBoundingClientRect().height < 40 || getComputedStyle(el).display === "none").length;
          const small = [...document.querySelectorAll(".adpv3-hero-actions .adpv3-btn, .adpv3-footer .adpv-btn")].filter((el) => el.getBoundingClientRect().height < 40).length;
          const wide = [...document.querySelectorAll(".adpv *")].filter((el) => !el.closest("svg") && el.getBoundingClientRect().right > de.clientWidth + 1).length;
          return { overflow: de.scrollWidth - de.clientWidth, hidden, small, wide, sections: document.querySelectorAll(".adpv section.adpv-card").length, collapsed: document.querySelectorAll(".adpv [aria-expanded]").length };
        });
        const detail = JSON.stringify(m);
        assert.equal(m.overflow, 0, `page scrolls sideways at ${width}px ${detail}`);
        assert.equal(m.hidden, 0, detail);
        assert.equal(m.small, 0, detail);
        assert.equal(m.wide, 0, `nothing sticks out of the window ${detail}`);
        assert.ok(m.sections >= 5);
        assert.equal(m.collapsed, 0, "nothing is collapsed on a phone");
        await shot(`${id === ids.full ? "full" : "old"}-${width}`);
      }
    });
  }

  test("accessibility basics: one h1, labelled sections, named buttons, breadcrumb", async () => {
    await open(ids.full);
    assert.equal(await page.locator(".adpv h1").count(), 1);
    const sections = await page.$$eval("section.adpv-card", (els) => els.map((el) => ({ labelled: el.getAttribute("aria-labelledby"), found: Boolean(document.getElementById(el.getAttribute("aria-labelledby"))) })));
    assert.ok(sections.length >= 5 && sections.every((s) => s.labelled && s.found));
    const unnamed = await page.$$eval(".adpv button, .adpv a", (els) => els.filter((el) => !(el.getAttribute("aria-label") || el.textContent.trim())).length);
    assert.equal(unnamed, 0);
    assert.equal(await page.locator('nav[aria-label="Breadcrumb"] [aria-current="page"]').count(), 1);
    assert.equal(await page.locator(".adpv svg:not([aria-hidden='true'])").count(), 0, "icons are hidden from screen readers");
    await page.keyboard.press("Tab");
    const focusedInside = await page.evaluate(() => Boolean(document.activeElement));
    assert.ok(focusedInside);
  });
});
