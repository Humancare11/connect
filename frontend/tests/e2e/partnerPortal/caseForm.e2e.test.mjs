// Browser tests of the case form and the case page of the partner dashboard: the REAL site and backend routes over a
// throwaway in-memory MongoDB. Run: node --test tests/e2e/partnerPortal/caseForm.e2e.test.mjs
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const require = createRequire(import.meta.url);
let chromium, createServer, startApiServer, startSite, signIn, pickCode, BROWSER_ARGS, skip = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  ({ startApiServer } = await import("./apiServer.mjs"));
  ({ startSite, signIn, pickCode, BROWSER_ARGS } = await import("./site.mjs"));
  if (!findBrowser()) skip = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) { skip = `missing dependency: ${String(error.message).split("\n")[0]}`; }

describe("the case form in a real browser", { skip: skip || false }, () => {
  let api, site, browser, page, team;
  const errors = [];
  const watch = (p) => { p.setDefaultTimeout(15000); p.on("pageerror", (e) => errors.push(e.message)); return p; };
  const button = (name, p = page) => p.getByRole("button", { name, exact: true });
  const see = (t, p = page) => p.getByText(t, { exact: false }).first().waitFor();
  const number = () => page.getByLabel("Phone number");
  const code = () => page.locator(".pif-country-trigger").innerText();
  // The form, always new: a page load forgets everything.
  const form = async (p = page, path = "/partner-dashboard/submit-case") => { await p.goto(path); await p.getByRole("heading", { name: "Who is the patient?" }).waitFor(); };

  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    page = watch(await (await signIn(browser, site.url, "meera@x.example")).newPage());
    team = watch(await (await signIn(browser, site.url, "admin@x.example")).newPage());
    // The first page load compiles the site.
    page.setDefaultTimeout(60000); await form(); page.setDefaultTimeout(15000);
  }, { timeout: 120000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  test("phone box: starts with India, no location lookup, a pasted number brings its country, keys work", async () => {
    const asked = [];
    page.on("request", (r) => { if (/country\.is/.test(r.url())) asked.push(r.url()); });
    await form();
    assert.equal((await code()).trim(), "91");
    assert.equal(await number().getAttribute("placeholder"), "Phone");
    await number().fill("+49 151 0000000");
    await page.waitForFunction(() => document.querySelector(".pif-input").value === "1510000000");
    assert.equal((await code()).trim(), "49");
    // A person who goes on typing goes on in the same box.
    await page.keyboard.type("77");
    assert.equal(await number().inputValue(), "151000000077");
    // Canada and the USA have one code: the chosen one stays, also after Next and Back.
    await pickCode(page, "Canada");
    await number().fill("4165550100");
    await number().fill("+1 416 555 0199");
    await page.waitForFunction(() => document.querySelector(".pif-input").value === "4165550199");
    assert.equal(await page.locator(".pif-country-trigger img").getAttribute("alt"), "CA");
    // Only the keyboard: open, find, choose, and close with Escape.
    await page.locator(".pif-country-trigger").focus();
    await page.keyboard.press("Enter");
    await page.getByLabel("Search Country").waitFor();
    await page.waitForFunction(() => document.activeElement.placeholder === "Search country");
    await page.keyboard.type("germ"); await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement.classList.contains("pif-input"));
    assert.equal((await code()).trim(), "49");
    await page.locator(".pif-country-trigger").focus(); await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement.placeholder === "Search country");
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("role")), "option");
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("listbox").count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.className), "pif-country-trigger");
    assert.deepEqual(asked, []);
  });

  test("phone box: it fits a 360 px phone", async () => {
    await page.setViewportSize({ width: 360, height: 740 });
    try {
      await form();
      const size = await page.evaluate(() => { const b = document.querySelector(".pif-control").getBoundingClientRect(), n = document.querySelector(".pif-input").getBoundingClientRect(), s = document.querySelector('.hp-field input[type="email"]').getBoundingClientRect(); return { h: b.height, same: b.height === s.height && b.width === s.width, number: n.width, wide: document.documentElement.scrollWidth - innerWidth }; });
      assert.deepEqual([size.h, size.same, size.wide <= 0, size.number > 150], [50, true, true, true]);
      await page.locator(".pif-country-trigger").click();
      const list = await page.getByRole("listbox").boundingBox();
      assert.ok(list.x >= 0 && list.x + list.width <= 360);
    } finally { await page.setViewportSize({ width: 1280, height: 900 }); }
  });

  test("a saved number keeps its country in Change, and an untouched one is not rewritten", async () => {
    const id = await api.make({ name: "Cara Canada", phone: "+1 416 555 0100", phoneCountry: "CA" });
    await page.goto(`/partner-dashboard/cases/${id}`);
    await button("Change").click();
    await page.waitForFunction(() => document.querySelector(".pif-input")?.value === "4165550100");
    assert.equal(await page.locator(".pif-country-trigger img").getAttribute("alt"), "CA");
    await page.getByLabel("Policy number").fill("P-1"); await button("Save").click();
    await page.locator("dd", { hasText: "P-1" }).waitFor();
    let doc = await api.PartnerCase.findById(id).lean();
    assert.deepEqual([doc.patient.phone, doc.portal.phoneCountry], ["+1 416 555 0100", "CA"]);
    await button("Change").click();
    await number().fill("+7 900 000 0000"); await button("Save").click();
    await page.locator("dd", { hasText: "+7 9000000000" }).waitFor();
    doc = await api.PartnerCase.findById(id).lean();
    assert.deepEqual([doc.patient.phone, doc.portal.phoneCountry], ["+7 9000000000", "RU"]);
  });

  test("a case with nothing about the patient: it is sent, reads well, and both sides can add the details", async () => {
    await form();
    await button("Next").click();
    await page.getByLabel("What is wrong?").fill("Cough"); await button("Next").click();
    const country = page.getByRole("combobox", { name: /^Country/ });
    assert.equal(await country.inputValue(), ""); // the +91 that the form starts with is nobody's choice
    await country.selectOption("IN"); await page.getByRole("combobox", { name: "State", exact: true }).selectOption("Goa");
    await button("Next").click(); await page.getByRole("heading", { name: "Papers" }).waitFor(); await button("Next").click();
    await see("Missing: name, gender, date of birth, phone, email.");
    assert.ok(!/undefined|, ,|\+91/.test(await page.locator(".hp-review").innerText()));
    await page.getByRole("checkbox").check(); await button("Send this case").click();
    await page.getByRole("heading", { name: /^No name given/ }).waitFor();
    const doc = await api.PartnerCase.findOne().sort({ _id: -1 }).lean(), id = String(doc._id);
    assert.equal(doc.patient.phone, "");
    // Our team sees the same, in the list and on the case.
    await team.goto("/admin-dashboard/partner-cases");
    await team.locator("tr", { hasText: doc.caseNumber }).getByRole("link", { name: "No name given" }).click();
    await see("Missing: name, gender, date of birth, phone, email.", team);
    // The video link: only Copy, and it says why.
    await api.act("team", id, "offer", { doctorId: api.doctors["Dr. Anita Rao"], at: Date.now() + 5 * api.HOUR, fee: 9000, cost: 1 });
    const offer = (await api.PartnerCase.findById(id).lean()).portal.offer.id;
    await api.act("partner", id, "approve", { offer, limit: 9000 });
    await api.act("team", id, "open", { videoLink: "https://video.example/room" });
    await page.reload();
    await see("Send the patient the link");
    await see("There is no phone number and no email for this patient.");
    assert.equal(await page.getByText(/Send on WhatsApp|Send by email/).count(), 0);
    assert.equal(await button("Copy").count(), 1);
    // Added later: the partner the name and phone, our team the email.
    await button("Change").click();
    await page.getByLabel("Full name").fill("Asha Patel"); await page.getByLabel("Gender").selectOption("Female"); await number().fill("9820000000");
    await page.getByLabel("Day of birth").selectOption("4"); await button("Save").click();
    await see("Choose the day, month and year of birth, or none of them.");
    await page.getByLabel("Month of birth").selectOption("5"); await page.getByLabel("Year of birth").selectOption("1990"); await button("Save").click();
    await page.getByRole("heading", { name: /^Asha Patel/ }).waitFor();
    await see("Missing: email.");
    await see("There is no email for this patient, so it cannot be sent by email.");
    await page.getByRole("link", { name: "Send on WhatsApp" }).waitFor();
    await team.reload(); await button("Change", team).click();
    await team.getByLabel("Email").fill("asha@x.example"); await button("Save", team).click();
    await team.locator("dd", { hasText: "asha@x.example" }).waitFor();
    assert.equal(await team.getByText("Missing:").count(), 0);
  });

  test("country: from the phone, a hand choice stays for that case only, and every new case starts clean", async () => {
    const country = page.getByRole("combobox", { name: /^Country/ }), raise = () => page.getByRole("link", { name: "Raise a case" }).first().click();
    const toPlace = async () => { await button("Next").click(); await see("What is the problem?"); if (!(await page.getByLabel("What is wrong?").inputValue())) await page.getByLabel("What is wrong?").fill("Cough"); await button("Next").click(); await country.waitFor(); return country.inputValue(); };
    const toPhone = async () => { await button("Back").click(); await see("What is the problem?"); await button("Back").click(); await see("Who is the patient?"); };
    const clean = async (how) => { await see("Who is the patient?"); assert.deepEqual([await number().inputValue(), (await code()).trim(), await page.getByLabel("Full name").inputValue()], ["", "91", ""], how); };
    const byHand = async () => { await page.getByLabel("Full name").fill("Old Draft"); await pickCode(page, "Germany"); await number().fill("1510000000"); assert.equal(await toPlace(), "DE"); await country.selectOption("FR"); };
    await form();
    await number().fill("9820000000");
    assert.equal(await toPlace(), "IN"); // a typed number
    await see("Filled in from the phone number.");
    await toPhone(); await pickCode(page, "Germany");
    assert.equal(await toPlace(), "DE");
    await country.selectOption("FR"); await toPhone(); await pickCode(page, "Canada");
    assert.equal(await toPlace(), "FR");
    // India chosen from the list is a choice too.
    await page.goto("/partner-dashboard"); await raise(); await clean("page load"); await pickCode(page, "India");
    assert.equal(await toPlace(), "IN");
    // Another case is started.
    await toPhone(); await byHand();
    await page.getByRole("link", { name: "Bills", exact: true }).click(); await page.getByRole("heading", { name: "Bills" }).waitFor();
    await raise(); await clean("another case"); await pickCode(page, "India"); assert.equal(await toPlace(), "IN");
    // Log out and log in again, without a page load.
    await toPhone(); await byHand();
    await button("Log out").click(); await page.waitForURL("**/partner-login");
    await page.getByLabel(/email/i).first().fill("meera@x.example"); await page.locator('input[type="password"]').fill("Placeholder1!"); await page.keyboard.press("Enter"); await page.waitForURL("**/partner-dashboard");
    await raise(); await clean("log out");
    // The case is sent.
    await byHand(); await page.getByRole("combobox", { name: "Region", exact: true }).selectOption({ index: 1 });
    await button("Next").click(); await page.getByRole("heading", { name: "Papers" }).waitFor(); await button("Next").click();
    await page.getByRole("checkbox").check(); await button("Send this case").click(); await see("We are finding a doctor");
    await raise(); await clean("sent"); await number().fill("9820000000"); assert.equal(await toPlace(), "IN");
  });

  test("documents: Received, Sent and Only our team, with numbers, and a private file never reaches the partner", async () => {
    const id = await api.make({ name: "Dora Docs", files: [{ key: `partner-cases/${api.partner._id}/scan.pdf`, name: "Scan.pdf" }] });
    const part = (p, name) => p.getByRole("region", { name, exact: true }), pdf = (name) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
    const shows = async (p, name, count, words) => { const box = part(p, name); await box.getByRole("heading", { name: `${name} (${count})` }).waitFor(); for (const w of words) await box.getByText(w).first().waitFor(); };
    const answers = [];
    page.on("response", (r) => { if (r.url().includes(id)) answers.push(r.text().catch(() => "")); });
    await team.goto(`/admin-dashboard/partner-cases/${id}`);
    await shows(team, "Received", 1, ["Scan.pdf"]);
    await shows(team, "Sent", 0, ["Nothing sent to the partner yet.", "The partner will see this file"]);
    await shows(team, "Only our team", 0, ["No private files."]);
    await part(team, "Only our team").locator('input[type="file"]').setInputFiles(pdf("private.pdf"));
    await shows(team, "Only our team", 1, ["private.pdf"]);
    await part(team, "Sent").locator('input[type="file"]').setInputFiles(pdf("letter.pdf"));
    await button("Go back", team).click(); await shows(team, "Sent", 0, []); // nothing is sent before "Send"
    await part(team, "Sent").locator('input[type="file"]').setInputFiles(pdf("letter.pdf"));
    await button("Send", team).click();
    await shows(team, "Sent", 1, ["letter.pdf"]);
    await page.goto(`/partner-dashboard/cases/${id}`);
    await shows(page, "Received", 1, ["letter.pdf"]);
    await shows(page, "Sent", 1, ["Scan.pdf"]);
    await part(page, "Sent").locator('input[type="file"]').setInputFiles(pdf("more.pdf"));
    await shows(page, "Sent", 2, ["more.pdf"]);
    assert.equal(await part(page, "Only our team").count(), 0);
    assert.ok(!(await Promise.all(answers)).join("").includes("private.pdf"));
    // A case of the old form: its files came from the partner.
    const old = await api.PartnerCase.collection.insertOne({ caseNumber: "HC-OLD-DOCS", partner: api.partner._id, submittedBy: api.ids.meera, serviceType: "teleconsultation", urgency: "routine", status: "submitted", patient: { name: "Olga Old" }, location: { country: "India" }, attachments: [{ name: "Old scan.pdf", key: "uploads/old.pdf" }], messages: [], statusHistory: [], createdAt: new Date(), updatedAt: new Date() });
    await page.goto(`/partner-dashboard/cases/${old.insertedId}`); await shows(page, "Received", 0, ["Nothing from Humancare yet."]); await shows(page, "Sent", 1, ["Old scan.pdf"]);
    await team.goto(`/admin-dashboard/partner-cases/${old.insertedId}`); await shows(team, "Received", 1, ["Old scan.pdf"]);
  });

  test("no page threw an error", () => assert.deepEqual(errors, []));
});
