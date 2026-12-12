// Browser tests of the clinic listing screens: the admin list, the admin detail and the doctor's form, in real Chromium,
// against the REAL /api/admin and /api/doctor routers over the LOCAL MongoDB (apiServer.mjs: refuses a non-local
// database, no email, records removed afterwards). Desktop and phone widths.
//   npm run test:e2e:clinic-listings   (from frontend/)       E2E_SCREENSHOTS=1 also saves screenshots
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
// Letters only, so it fits every name rule: the tests search for it to see only their own records.
const TAG = `Zq${Date.now().toString(36).replace(/\d/g, (d) => "abcdefghij"[d])}`;
const clinic = (name, extra = {}) => ({
  clinicName: `${name} ${TAG}`, clinicType: "General clinic", serviceList: ["GP", "Paediatrics", "Lab tests"], website: "https://sunrise.example",
  contactPerson: "Meera Joshi", email: `contact.${name.replace(/\W/g, "").toLowerCase()}@sunrise.example`, phoneCode: "+91", phone: "9820011223",
  countryIso: "IN", state: "MH", city: "Pune", zip: "411001", street: "Shop 4, Lane 7, Koregaon Park", additionalInfo: "Open Mon–Sat 9:00–19:00.",
  ...extra,
});

describe("clinic listing screens in a real browser", { skip: skipReason || false }, () => {
  let vite;
  let browser;
  let context;
  let page;
  let harnessUrl;
  let satish;
  let priya;
  const ids = {};
  const pageErrors = [];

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
    await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage: true });
  };
  const fresh = async ({ width = 1440, height = 900 } = {}) => {
    await page?.close();
    page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    await page.setViewportSize({ width, height });
  };
  const openAdmin = async (start, opts = {}) => {
    await fresh(opts);
    await context.clearCookies();
    await context.addCookies([{ name: "adminToken", value: api.tokens[opts.role || "admin"], url: harnessUrl }]);
    await page.goto(`${harnessUrl}/tests/e2e/clinicListings/harness/index.html?view=admin&role=${opts.role || "admin"}&start=${encodeURIComponent(start)}`);
  };
  const openForm = async (doctor, opts = {}) => {
    await fresh(opts);
    await context.clearCookies();
    await context.addCookies([{ name: "doctorToken", value: doctor.token, url: harnessUrl }]);
    await page.goto(`${harnessUrl}/tests/e2e/clinicListings/harness/index.html?view=form&doctorId=${doctor.doctorId}`);
    await page.waitForSelector(".de-clinic h1");
  };
  const listUrl = (query = "") => `/admin-dashboard/clinic-listings?q=${TAG}${query}`;
  const rows = () => page.locator(".cl-table tbody tr");
  const text = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();
  // The Country box has a search field: open it, type the name and choose the match.
  const pickCountry = async (name) => {
    await page.locator('button[name="hcc-clinic-country"]').click();
    await page.getByPlaceholder("Search country").fill(name);
    await page.getByRole("option", { name, exact: true }).click();
  };
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const fontFamilies = (selector) => page.evaluate((sel) => {
    const found = new Set();
    for (const el of document.querySelectorAll(`${sel}, ${sel} *`)) if (!el.closest("svg")) found.add(getComputedStyle(el).fontFamily.replace(/["']/g, ""));
    return [...found].sort();
  }, selector);

  before(async () => {
    satish = await api.makeDoctor("Satish Dalvi");
    priya = await api.makeDoctor("Priya Nair");
    ids.sunrise = await api.makeListing(satish.doctorId, clinic("Sunrise Family Clinic"));
    ids.heart = await api.makeListing(satish.doctorId, clinic("City Heart Centre", { clinicType: "Specialty clinic" }));
    ids.heartOld = await api.makeListing(satish.doctorId, {
      clinicName: `city  heart centre ${TAG}`, contactPerson: "Rahul", email: "info@cityheart.example", phone: "1234567812345678912345678sdfgh",
      country: "India", city: "Pune", address: "Old <b>address</b>", services: "Cardiology, ECG", website: "javascript:alert(1)",
    }, { raw: true });
    ids.junk = await api.makeListing(priya.doctorId, {
      clinicName: `folower grow1234!@#$ <script>alert(1)</script> ${TAG}`, contactPerson: "x", email: "x\"><img src=x onerror=alert(1)>@y", phone: "sdfgh",
      country: "Nowhere", city: "?", address: "<img src=x onerror=alert(2)>", services: "<b>bold</b>",
    }, { raw: true });
    for (const n of ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India", "Juliet", "Kilo", "Lima", "Mike", "November", "Oscar", "Papa", "Quebec", "Romeo"]) {
      await api.makeListing(priya.doctorId, clinic(`${n} Clinic`, { countryIso: "GB", state: "ENG", zip: "W1G 9PF", phoneCode: "+44", phone: "2079460958" }));
    }
    vite = await createServer({
      configFile: false,
      root: frontendRoot,
      logLevel: "silent",
      plugins: [stubContexts(), reactPlugin()],
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("") },
      server: { port: 0, host: "127.0.0.1", fs: { allow: [path.resolve(frontendRoot, "..")] }, proxy: { "/api": { target: api.url, changeOrigin: false } } },
      optimizeDeps: { entries: ["tests/e2e/clinicListings/harness/index.html"] },
    });
    await vite.listen();
    harnessUrl = vite.resolvedUrls.local[0].replace(/\/$/, "");
    browser = await chromium.launch({ executablePath: findBrowser(), headless: true });
    context = await browser.newContext({ acceptDownloads: true });
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  });

  after(async () => {
    await context?.close();
    await browser?.close();
    await vite?.close();
    await api?.close();
    assert.deepEqual(pageErrors, [], "the pages threw no errors");
  });

  test("admin list: header, counts, the five columns, duplicate badge, pagination", async () => {
    await openAdmin(listUrl());
    await page.waitForSelector(".cl-table tbody tr");
    assert.equal(await text(page.locator(".cl-head h1")), "Clinic Listings");
    assert.equal(await page.getByRole("button", { name: /Export CSV/ }).count(), 1);
    assert.equal(await text(page.locator('[data-testid="count-all"]')), "22");
    assert.equal(await text(page.locator('[data-testid="count-new"]')), "22");
    assert.deepEqual(await page.$$eval(".cl-table th", (ths) => ths.map((th) => th.textContent.trim())), ["Clinic name", "Contact name", "Email", "Country", "Action"]);
    assert.equal(await rows().count(), 20);
    assert.match(await text(page.locator(".cl-pager")), /Showing 1–20 of 22/);
    await page.getByRole("button", { name: "Next" }).click();
    await until(async () => (await text(page.locator(".cl-pager"))).includes("Showing 21–22 of 22"), "page 2");
    assert.equal(await page.getByRole("button", { name: "Next" }).isDisabled(), true);
    await page.getByRole("button", { name: "Previous" }).click();
    await until(async () => (await text(page.locator(".cl-pager"))).includes("Showing 1–20"), "page 1");
    // Duplicate badge on both City Heart Centre rows (same doctor, same name in another case and spacing).
    await page.getByLabel("Search clinics").fill(`heart centre ${TAG}`);
    await until(async () => (await rows().count()) === 2, "the two heart rows");
    for (const row of await rows().all()) assert.match(await text(row), /Possible duplicate ×2/);
    await shot("list-desktop");
  });

  test("admin list: search by doctor, status card, type, country and date filters", async () => {
    await openAdmin(listUrl());
    await page.waitForSelector(".cl-table tbody tr");
    const visible = async () => (await rows().allInnerTexts()).map((t) => t.split("\t")[0].trim());
    await page.getByLabel("Search clinics").fill("Satish");
    await until(async () => (await rows().count()) === 3, "Satish's three listings");
    await page.getByLabel("Search clinics").fill(TAG);
    await until(async () => (await rows().count()) === 20, "all again");
    await page.getByLabel("Clinic type", { exact: true }).selectOption("Specialty clinic");
    await until(async () => (await rows().count()) === 1, "one specialty clinic");
    assert.match((await visible())[0], /City Heart Centre/);
    await page.getByLabel("Clinic type", { exact: true }).selectOption("");
    await page.getByLabel("Country", { exact: true }).selectOption("United Kingdom");
    await until(async () => (await rows().count()) === 18, "18 UK clinics");
    await page.getByLabel("Country", { exact: true }).selectOption("");
    await page.getByLabel("Date", { exact: true }).selectOption("custom");
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    await page.getByLabel("From date").fill(tomorrow);
    await until(async () => (await page.locator(".cl-state").count()) === 1, "nothing from tomorrow");
    await page.getByLabel("Date", { exact: true }).selectOption("7");
    await until(async () => (await rows().count()) === 20, "the last 7 days");
    await page.locator(".cl-stat", { hasText: "Contacted" }).click();
    await until(async () => (await page.locator(".cl-state").count()) === 1, "no contacted listings yet");
    assert.equal(await page.locator(".cl-stat", { hasText: "Contacted" }).getAttribute("aria-pressed"), "true");
  });

  test("admin list: Export CSV downloads the filtered rows", async () => {
    await openAdmin(listUrl("&country=India"));
    await page.waitForSelector(".cl-table tbody tr");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Export CSV/ }).click()]);
    const csv = fs.readFileSync(await download.path(), "utf8");
    const lines = csv.replace(/^﻿/, "").trim().split("\r\n");
    assert.equal(lines.length, 1 + 3, "header and the three Indian listings");
    assert.match(lines[0], /^Submitted,Status,Clinic name/);
  });

  test("admin detail: every section, doctor link, junk shown as text, status and note saved", async () => {
    await openAdmin(listUrl());
    await page.waitForSelector(".cl-table tbody tr");
    await page.getByLabel("Search clinics").fill(`Sunrise Family Clinic ${TAG}`);
    await until(async () => (await rows().count()) === 1, "the sunrise row");
    await rows().first().getByRole("link", { name: /View/ }).click();
    await page.waitForSelector(".cl-hero h1");
    const hero = await text(page.locator(".cl-hero"));
    assert.match(hero, /New General clinic Sunrise Family Clinic/);
    assert.match(hero, /Pune, Maharashtra, India · Submitted /);
    assert.equal(await page.getByRole("link", { name: "Open doctor profile" }).getAttribute("href"), `/admin-dashboard/doctor-profile/${satish.enrollmentId}`);
    const body = await text(page.locator(".cl-main"));
    for (const expected of ["Clinic information", "GP", "Paediatrics", "Lab tests", "sunrise.example", "Contact", "Meera Joshi", "+91 9820011223",
      "Location", "India", "Maharashtra", "Pune", "411001", "Shop 4, Lane 7, Koregaon Park, Pune, Maharashtra 411001, India", "Additional information", "Open Mon–Sat"]) {
      assert.ok(body.includes(expected), `detail shows ${expected}`);
    }
    assert.match(await text(page.locator(".cl-side")), /Submitted by Dr\. Satish Dalvi .*@e2e-clinic\.test Cardiology · Mumbai/);
    await page.locator("#cl-status-select").selectOption("contacted");
    await page.getByLabel("Internal note").fill("Called on 10 Dec, sharing referral process");
    await page.getByRole("button", { name: "Save status" }).click();
    await until(async () => (await text(page.locator(".cl-form"))).includes("Status saved."), "saved");
    const stored = await api.ClinicListing.findById(ids.sunrise).lean();
    assert.equal(stored.status, "contacted");
    assert.equal(stored.internalNote, "Called on 10 Dec, sharing referral process");
    assert.match(await text(page.locator(".cl-hero")), /^Contacted/);
    assert.match(await text(page.locator(".cl-form")), /Last saved .* by E2E admin/);
    await shot("detail-desktop");
    // Back keeps the list's filters.
    await page.getByRole("link", { name: /Back to Clinic Listings/ }).click();
    await page.waitForSelector(".cl-table tbody tr");
    assert.equal(await page.getByLabel("Search clinics").inputValue(), `Sunrise Family Clinic ${TAG}`);

    await openAdmin(`/admin-dashboard/clinic-listings/${ids.junk}`);
    await page.waitForSelector(".cl-hero h1");
    assert.match(await text(page.locator(".cl-hero h1")), /<script>alert\(1\)<\/script>/, "shown as text");
    assert.equal(await page.locator(".cl script, .cl img").count(), 0, "nothing from the record became markup");
    assert.match(await text(page.locator(".cl-main")), /<img src=x onerror=alert\(2\)>/);
    assert.equal(await page.locator(".cl-main a[href^='mailto:']").count(), 0, "an odd email is not a link");
    await openAdmin(`/admin-dashboard/clinic-listings/${ids.heartOld}`);
    await page.waitForSelector(".cl-hero h1");
    assert.equal(await page.locator(".cl-main a[href^='javascript']").count(), 0);
    assert.match(await text(page.locator(".cl-main")), /Cardiology ECG/);
    assert.match(await text(page.locator(".cl-hero")), /Possible duplicate ×2/);
  });

  test("phone width: the table scrolls inside its box, cards stack, nothing sticks out", async () => {
    for (const width of [375, 320]) {
      await openAdmin(listUrl(), { width, height: 800 });
      await page.waitForSelector(".cl-table tbody tr");
      assert.equal(await noSideScroll(), 0, `list page ${width}`);
      const box = await page.evaluate(() => { const s = document.querySelector(".cl-scroll"); return { scroll: s.scrollWidth, client: s.clientWidth }; });
      assert.ok(box.scroll > box.client, "the table scrolls inside its box");
      const stats = await page.$$eval(".cl-stat", (els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
      assert.ok(stats.every((w) => w > width * 0.6), `count cards stack ${stats}`);
      // Rows stay compact: the View button never wraps.
      const rowHeights = await page.$$eval(".cl-table tbody tr", (trs) => trs.map((tr) => Math.round(tr.getBoundingClientRect().height)));
      assert.ok(Math.max(...rowHeights) < 90, `rows ${rowHeights.slice(0, 5)}`);
      if (width === 375) await shot("list-375");
      await openAdmin(`/admin-dashboard/clinic-listings/${ids.sunrise}`, { width, height: 800 });
      await page.waitForSelector(".cl-hero h1");
      assert.equal(await noSideScroll(), 0, `detail page ${width}`);
      const cols = await page.$$eval(".cl-main, .cl-side", (els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
      assert.equal(cols[0], cols[1], "the side column goes under the main one");
      if (width === 375) await shot("detail-375");
    }
  });

  test("doctor form: sections, filters on typing, chips, country → state and phone code, inline errors", async () => {
    const d = await api.makeDoctor("Form Tester");
    await openForm(d, { width: 1366, height: 900 });
    const headings = await page.$$eval(".de-clinic h2", (els) => els.map((e) => e.textContent.trim()));
    assert.deepEqual(headings, ["Clinic information", "Contact", "Location", "Additional information"]);
    assert.match(await text(page.locator(".de-clinic-note")), /one listing per clinic/);
    await page.getByRole("button", { name: /Submit clinic listing/ }).click();
    const errs = await page.$$eval(".de-clinic .de-error", (els) => els.length);
    assert.ok(errs >= 9, `inline errors shown (${errs})`);
    assert.match(await text(page.locator(".de-notice-error")), /Please correct the highlighted fields/);

    const name = page.getByLabel(/Clinic \/ facility name/);
    await name.pressSequentially("folower grow1234!@#$");
    assert.equal(await name.inputValue(), "folower grow1234", "symbols never reach the box");
    await name.fill(`My Test Clinic ${TAG}`);
    await page.getByLabel(/Clinic type/).selectOption("Hospital");
    const service = page.getByLabel("Add a service");
    await service.fill("ENT");
    await service.press("Enter");
    await service.fill("Imaging");
    await service.press("Enter");
    await service.fill("ent");
    await service.press("Enter");
    assert.deepEqual(await page.$$eval(".de-chip", (els) => els.map((e) => e.firstChild.textContent.trim())), ["ENT", "Imaging"]);
    await page.getByRole("button", { name: "Remove Imaging" }).click();
    assert.equal(await page.locator(".de-chip").count(), 1);
    const contact = page.getByLabel(/Contact person/);
    await contact.pressSequentially("sunshine123!@#");
    assert.equal(await contact.inputValue(), "sunshine");
    await contact.fill("Anita Rao");
    await page.getByLabel(/Email address/).fill("front@mytest.example");
    assert.equal(await page.getByLabel(/^State \/ Province/).count(), 0, "no state box before a country");
    await pickCountry("India");
    // The phone picker (flag and dial code, as in the doctor wizard) follows the country.
    assert.equal((await page.locator(".de-clinic .pif-country-trigger").innerText()).replace(/\D/g, ""), "91", "the phone code follows the country");
    const phone = page.locator('input[name="hcc-clinic-phone"]');
    await phone.pressSequentially("98-200 sdfgh 11223");
    assert.equal(await phone.inputValue(), "9820011223");
    await page.getByLabel(/^City/).fill("Pune");
    await page.getByLabel(/ZIP \/ Postal code/).fill("4110");
    await page.getByLabel(/Street address/).fill("12 Main Road");
    await page.getByRole("button", { name: /Submit clinic listing/ }).click();
    await until(async () => (await text(page.locator(".de-clinic"))).includes("Enter a valid ZIP / postal code"), "the ZIP error");
    assert.ok((await page.locator(".de-field", { hasText: "State / Province" }).innerText()).includes("This field is required"));
    await shot("form-errors");
  });

  test("doctor form: double click stores one listing; it then edits it; a second listing of the same clinic offers the existing one", async () => {
    const d = await api.makeDoctor("Double Clicker");
    await openForm(d);
    const fill = async (name) => {
      await page.getByLabel(/Clinic \/ facility name/).fill(name);
      await page.getByLabel(/Clinic type/).selectOption("General clinic");
      await page.getByLabel("Add a service").fill("GP");
      await page.getByLabel("Add a service").press("Enter");
      await page.getByLabel(/Contact person/).fill("Anita Rao");
      await page.getByLabel(/Email address/).fill(`front.${Date.now()}@mytest.example`);
      await pickCountry("India");
      await page.getByLabel(/^State \/ Province/).selectOption("MH");
      await page.locator('input[name="hcc-clinic-phone"]').fill("9820011223");
      await page.getByLabel(/^City/).fill("Pune");
      await page.getByLabel(/ZIP \/ Postal code/).fill("411001");
      await page.getByLabel(/Street address/).fill("12 Main Road");
    };
    await fill(`Twice Clinic ${TAG}`);
    // Three quick clicks (the button is disabled after the first, and a click in flight is ignored).
    await page.evaluate(() => { const b = [...document.querySelectorAll(".de-footbuttons button")].pop(); b.click(); b.click(); b.click(); });
    await until(async () => (await text(page.locator(".de-notice"))).includes("submitted"), "submitted");
    assert.equal(await api.ClinicListing.countDocuments({ submittedByDoctorId: d.doctorId }), 1);
    assert.equal(await page.getByRole("button", { name: /Save changes/ }).count(), 1, "now editing the listing just sent");
    await page.getByLabel(/^City/).fill("Mumbai");
    await page.getByLabel(/ZIP \/ Postal code/).fill("400001");
    await page.getByRole("button", { name: /Save changes/ }).click();
    await until(async () => (await text(page.locator(".de-notice"))).includes("updated"), "updated");
    assert.equal(await api.ClinicListing.countDocuments({ submittedByDoctorId: d.doctorId }), 1);
    assert.equal((await api.ClinicListing.findOne({ submittedByDoctorId: d.doctorId }).lean()).city, "Mumbai");

    // "List another clinic", the same name again: refused, with the way back to the existing listing.
    await page.getByRole("button", { name: "List another clinic" }).click();
    await fill(`twice   CLINIC ${TAG}`);
    await page.getByRole("button", { name: /Submit clinic listing/ }).click();
    await until(async () => (await text(page.locator(".de-notice-error"))).includes("already listed this clinic"), "duplicate refused");
    await page.getByRole("button", { name: "Edit your existing listing" }).click();
    await until(async () => (await page.getByLabel(/^City/).inputValue()) === "Mumbai", "the existing listing opened");
    assert.equal(await api.ClinicListing.countDocuments({ submittedByDoctorId: d.doctorId }), 1);

    // A reload opens the doctor's listing for editing, so a resubmit cannot duplicate it.
    await openForm(d);
    await until(async () => (await page.getByRole("button", { name: /Save changes/ }).count()) === 1, "edit mode after reload");
    assert.equal(await page.getByLabel(/^City/).inputValue(), "Mumbai");
    await shot("form-editing");
  });

  test("doctor form at phone width: fields stack, nothing sticks out", async () => {
    const d = await api.makeDoctor("Small Screen");
    for (const width of [375, 320]) {
      await openForm(d, { width, height: 800 });
      assert.equal(await noSideScroll(), 0, `form ${width}`);
      const xs = await page.$$eval(".de-clinic .de-fields > .de-field", (els) => [...new Set(els.slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().left)))]);
      assert.equal(xs.length, 1, "one column");
      if (width === 375) await shot("form-375");
    }
  });

  test("fonts: only Satoshi and Inter on all three screens", async () => {
    await openAdmin(listUrl());
    await page.waitForSelector(".cl-table tbody tr");
    assert.deepEqual(await fontFamilies(".cl"), ["Inter", "Satoshi, Inter"]);
    await openAdmin(`/admin-dashboard/clinic-listings/${ids.sunrise}`);
    await page.waitForSelector(".cl-hero h1");
    assert.deepEqual(await fontFamilies(".cl"), ["Inter", "Satoshi, Inter"]);
    await openForm(await api.makeDoctor("Font Check"));
    assert.deepEqual(await fontFamilies(".de-clinic"), ["Inter", "Satoshi, Inter"]);
  });

  test("accessibility basics: labelled controls, named buttons, one h1 per screen", async () => {
    const unnamed = (sel) => page.$$eval(`${sel} button, ${sel} a, ${sel} input, ${sel} select, ${sel} textarea`, (els) => els.filter((el) => {
      if (el.type === "hidden") return false;
      const label = el.getAttribute("aria-label") || el.textContent.trim() || (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.closest("label");
      return !label;
    }).map((el) => el.outerHTML.slice(0, 80)));
    await openAdmin(listUrl());
    await page.waitForSelector(".cl-table tbody tr");
    assert.deepEqual(await unnamed(".cl"), []);
    assert.equal(await page.locator(".cl h1").count(), 1);
    await openAdmin(`/admin-dashboard/clinic-listings/${ids.sunrise}`);
    await page.waitForSelector(".cl-hero h1");
    assert.deepEqual(await unnamed(".cl"), []);
    await openForm(await api.makeDoctor("Label Check"));
    assert.deepEqual(await unnamed(".de-clinic"), []);
  });
});
