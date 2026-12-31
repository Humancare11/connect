// Browser tests of the new partner dashboard: the REAL site with a real login, against the REAL backend routes over a
// throwaway in-memory MongoDB (apiServer.mjs). Run: node --test tests/e2e/partnerPortal/partnerPortal.e2e.test.mjs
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

describe("partner dashboard in a real browser", { skip: skip || false }, () => {
  let api, site, browser, context, page;
  const errors = [];
  const text = (t) => page.getByText(t, { exact: false }).first();
  const button = (name) => page.getByRole("button", { name, exact: true });
  const see = (t) => text(t).waitFor({ timeout: 15000 });
  const watch = (p) => { p.setDefaultTimeout(15000); p.on("pageerror", (e) => errors.push(e.message)); return p; };
  const opened = async (p) => { await page.goto(p); await page.waitForSelector(".hp-card, .pt-page, .hp-top"); };
  const one = (id) => `/partner-dashboard/cases/${id}`;

  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    context = await signIn(browser, site.url, "meera@x.example");
    page = watch(await context.newPage());
    // The first page load compiles the site.
    page.setDefaultTimeout(60000); await opened("/partner-dashboard"); page.setDefaultTimeout(15000);
  }, { timeout: 120000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  test("switched off, late or failing: the old pages show", async () => {
    const old = async (what) => { await page.goto("/partner-dashboard"); await page.waitForSelector(".ad-sidebar"); assert.equal(await page.locator(".hp").count(), 0, what); };
    process.env.PARTNER_PORTAL_V2 = "";
    await old("off");
    process.env.PARTNER_PORTAL_V2 = "true";
    await page.route("**/portal/config", (r) => r.fulfill({ status: 500, body: "{}" }));
    await old("failing");
    await page.unroute("**/portal/config");
    await page.route("**/portal/config", async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); await r.continue().catch(() => {}); });
    await old("late");
    await page.waitForTimeout(2500); // the answer came: the page must not change under the partner's hands
    assert.equal(await page.locator(".hp").count(), 0);
    await page.unroute("**/portal/config");
  });

  test("list: tabs, search and the button of a row", async () => {
    await api.make({ name: "Sofia Rossi", urgency: "urgent" });
    const id = await api.make({ name: "Thomas Weber", service: "house-call", stage: "offer" });
    await opened("/partner-dashboard");
    await see("Sofia Rossi");
    await page.getByRole("button", { name: /^Needs you/ }).click();
    await page.getByText("Sofia Rossi").waitFor({ state: "detached" });
    await page.getByRole("button", { name: /^All/ }).click();
    await page.getByRole("searchbox").fill("rossi");
    await page.getByText("Thomas Weber").waitFor({ state: "detached" });
    assert.ok(!page.url().includes("rossi"));
    await page.getByRole("searchbox").fill("");
    await page.getByRole("link", { name: "Approve" }).click();
    await see("We found a doctor. Do you approve?");
    assert.ok(page.url().endsWith(id));
    assert.ok(!(await page.title()).includes("Thomas"));
  });

  test("approve: the limit cannot be too low, a second press does nothing, and private data never arrives", async () => {
    const id = await api.make({ name: "Grace Lee", stage: "offer", fee: 9000, cost: 5512 });
    const answers = [];
    const keep = (r) => { if (r.url().includes("/api/partner/")) answers.push(r.text().catch(() => "")); };
    page.on("response", keep);
    await opened(one(id));
    await button("Add a GOP number or letter").click();
    await page.getByLabel("Approve up to ($)").fill("80");
    await page.locator(".hp-now .hp-button.is-big").first().click();
    await see("The limit must be $90 or more");
    await page.getByLabel("Approve up to ($)").fill("95.50");
    await button("Approve $95.50").dblclick();
    await see("We are setting up the visit");
    page.off("response", keep);
    const all = (await Promise.all(answers)).join("");
    assert.ok(all.includes("Grace Lee"));
    for (const word of ["5512", "costCents", "Riya Shah", "submittedBy"]) assert.ok(!all.includes(word), word);
    const doc = await api.PartnerCase.findById(id).lean();
    assert.equal(doc.portal.gop.limitCents, 9550);
    assert.equal(doc.portal.log.filter((l) => l.action === "approve").length, 1);
  });

  test("ask for a change, a message, new details, a document, and cancel", async () => {
    const id = await api.make({ name: "Ben Change", stage: "offer" });
    await opened(one(id));
    await button("Ask for a change").click();
    await button("A later time").click();
    await button("Send to Humancare").click();
    await see("You asked for: A later time.");
    await page.getByRole("button", { name: /^Open the chat/ }).click();
    await page.getByLabel("Write a message").fill("He is free after 6 pm");
    await button("Send message").click();
    await page.locator(".hp-messages li.is-me", { hasText: "He is free after 6 pm" }).waitFor();
    await page.keyboard.press("Escape");
    await button("Change").click();
    await page.getByLabel("Your reference").fill("SA-900");
    await button("Save").click();
    await page.locator("dd", { hasText: "SA-900" }).waitFor();
    assert.equal((await api.PartnerCase.findById(id).lean()).patient.phone, "+49 151 0000000"); // not touched
    await page.locator('input[type="file"]').first().setInputFiles({ name: "letter.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
    await button("letter.pdf").waitFor();
    await button("Cancel this case").click();
    await button("Sent by mistake").click();
    await button("Cancel the case").click();
    await see("This case is cancelled");
  });

  test("a booked video visit: the link can be sent, a house call has none", async () => {
    const id = await api.make({ name: "Anna Kowalski", stage: "ready" });
    await opened(one(id));
    await see("Send Anna the link");
    const wa = await page.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href");
    assert.ok(decodeURIComponent(wa).includes("https://video.example/room"));
    assert.ok(!/fever/i.test(decodeURIComponent(wa)));
    await button("Copy").click();
    await see("Sent just now");
    await button("Tell us").click();
    await see("We are fixing the video link.");
    await opened(one(await api.make({ name: "Hugo House", service: "house-call", stage: "ready" })));
    await see("The visit is booked");
    assert.equal(await page.getByRole("link", { name: "Send on WhatsApp" }).count(), 0);
  });

  test("the report opens, is marked as read, and downloads", async () => {
    const id = await api.make({ name: "James Carter", stage: "done" });
    await opened(one(id));
    await see("The medical report is ready");
    const [file] = await Promise.all([page.waitForEvent("download"), button("Download the report").click()]);
    assert.match(file.suggestedFilename(), /^Medical report HC-/);
    for (let i = 0; i < 50 && !(await api.PartnerCase.findById(id).lean()).portal.report.seen; i += 1) await page.waitForTimeout(100);
    assert.equal((await api.PartnerCase.findById(id).lean()).portal.report.seen, true);
  });

  test("an old case without report, bill or price opens with clear text", async () => {
    const old = (status, extra) => api.PartnerCase.collection.insertOne({ caseNumber: `HC-OLD-${status}`, partner: api.partner._id, submittedBy: api.ids.meera, serviceType: "teleconsultation", urgency: "routine", status, patient: { name: "Olga Old" }, location: { country: "India" }, attachments: [], messages: [], statusHistory: [], createdAt: new Date(), updatedAt: new Date(), ...extra }).then((r) => String(r.insertedId));
    await opened(one(await old("invoiced"))); await see("The bill for this case is not on this page");
    await opened(one(await old("completed"))); await see("The visit is finished"); assert.equal(await page.getByText(/report/i).count(), 0);
    await opened(one(await old("assigned", { videoLink: "https://old.example/v" }))); await see("Send Olga the link");
  });

  test("without a report, no page promises one or shows an empty one", async () => {
    const id = await api.make({ name: "Rosa Quiet", stage: "live" });
    const none = async (t) => { await opened(one(id)); await see(t); assert.equal(await page.getByText(/report/i).count(), 0, t); };
    await none("is with the doctor now");
    await api.act("team", id, "finish");
    await none("The visit is finished");
    await api.act("team", id, "sign", { found: "Hidden words", advice: "Rest and water", rx: "none", paper: [{ key: "partner-cases/team/late.pdf", name: "late.pdf" }] });
    await none("The visit is finished");
    await api.act("team", id, "bill", { amount: 9000 });
    await none("Please pay the bill");
    await api.act("team", id, "release");
    await opened(one(id));
    await see("The medical report is ready");
    await see("Please pay the bill");
    await api.ManualInvoice.updateOne({ partnerCase: id }, { status: "paid", paidAt: new Date() }); // the test of the Bills page adds up what is unpaid
  });

  test("another company's case cannot be opened", async () => {
    const id = await api.make({ name: "Secret Person", stage: "offer" });
    const theirs = await signIn(browser, site.url, "other@x.example");
    const p = watch(await theirs.newPage());
    await p.goto(one(id));
    await p.getByText("We cannot find this case").waitFor();
    assert.ok(!(await p.content()).includes("Secret Person"));
    await theirs.close();
  });

  test("phone: nothing is wider than the screen, and Log out is there and works", async () => {
    const phone = await signIn(browser, site.url, "meera@x.example", { viewport: { width: 390, height: 844 } });
    const p = watch(await phone.newPage());
    for (const path of ["/partner-dashboard", "/partner-dashboard/billing", "/partner-dashboard/submit-case", one(await api.make({ name: "Bartholomew Featherstonehaugh", stage: "offer" }))]) {
      await p.goto(path); await p.waitForSelector(".hp-card");
      assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, path);
    }
    await p.getByRole("button", { name: "Log out" }).click();
    await p.waitForURL("**/partner-login");
    await phone.close();
  });

  test("raise a case: five steps, Back, a failed send, and one case after two presses", async () => {
    const before = await api.PartnerCase.countDocuments();
    await opened("/partner-dashboard/submit-case?step=4"); // a later step cannot be opened first
    await see("Who is the patient?");
    await page.getByLabel("Full name").fill("Nora New");
    await page.getByLabel("Gender").selectOption("Female");
    await page.getByLabel("Day of birth").selectOption("4");
    await page.getByLabel("Month of birth").selectOption("5");
    await page.getByLabel("Year of birth").selectOption("1990");
    await page.getByLabel("Phone number").fill("+91 98200 00000");
    await page.getByLabel(/^Email/).fill("nora@x.example");
    await button("Next").click();
    await page.getByText("House call", { exact: true }).click();
    await page.getByLabel("What is wrong?").fill("High fever.");
    await button("Next").click();
    const country = page.getByRole("combobox", { name: /^Country/ });
    assert.equal(await country.inputValue(), "IN"); // from +91
    await see("Filled in from the phone number.");
    // Another code changes it, a hand choice stays, also after Back, Next and the Back button of the browser from another page.
    const code = async (dial) => { await button("Back").click(); await see("What is the problem?"); await button("Back").click(); await see("Who is the patient?"); await pickCode(page, dial); await button("Next").click(); await see("What is the problem?"); await button("Next").click(); await see("Where and when?"); };
    await code("Germany");
    assert.equal(await country.inputValue(), "DE");
    await country.selectOption("IN");
    assert.equal(await page.getByText("Filled in from the phone number.").count(), 0);
    await page.getByRole("link", { name: "Bills", exact: true }).click();
    await page.getByRole("heading", { name: "Bills" }).waitFor();
    await page.goBack();
    await see("Where and when?");
    await code("United States");
    assert.equal(await country.inputValue(), "IN");
    await page.getByRole("combobox", { name: "State", exact: true }).selectOption("Goa");
    await page.getByRole("combobox", { name: "City" }).fill("Candol");
    await page.getByRole("option", { name: "Candolim" }).click();
    await page.getByLabel("Hotel or street address").fill("Palm Grove Hotel");
    assert.equal(await page.getByText("GeoNames").count(), 0);
    await button("Next").click();
    await page.getByRole("heading", { name: "Papers" }).waitFor();
    assert.equal(await page.getByText(/passport/i).count(), 0);
    await page.goBack();
    await see("Where and when?");
    assert.equal(await page.getByLabel("Hotel or street address").inputValue(), "Palm Grove Hotel");
    await button("Next").click();
    await page.locator('input[type="file"]').setInputFiles({ name: "gop.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
    await page.getByLabel(/^Anything else/).fill("Room 12");
    await button("Next").click();
    await see("Is everything right?");
    await button("Send this case").click();
    await see("Tick this box to go on");
    await page.getByRole("checkbox").check();
    await page.route("**/portal/cases", (r) => r.abort());
    await button("Send this case").click();
    await see("The case was not sent.");
    await page.unroute("**/portal/cases");
    await button("Send this case").dblclick();
    await see("We are finding a doctor");
    assert.equal(await api.PartnerCase.countDocuments(), before + 1);
    const doc = await api.PartnerCase.findOne({ "patient.name": "Nora New" }).lean();
    assert.equal(doc.location.city, "Candolim");
    assert.equal(doc.attachments[0].name, "gop.pdf");
    // The next form is empty again.
    await page.getByRole("link", { name: "Raise a case" }).first().click();
    assert.equal(await page.getByLabel("Full name").inputValue(), "");
  });

  test("bills: view, download, no way to pay online, and Paid when our team says so", async () => {
    const id = await api.make({ name: "David Brown", stage: "done" });
    const c = await api.act("team", id, "bill", { amount: 6550 });
    await api.ManualInvoice.create({ invoiceNumber: "OLD-7", partner: api.partner._id, clientName: "x", clientEmail: "x@x.example", amountCents: 1000, currency: "eur", pdfKey: "k", createdBy: api.ids.riya, items: [{ description: "Monthly fee", quantity: 1, rate: 10, amountCents: 1000 }] });
    await opened("/partner-dashboard/billing");
    await see("You still have to pay");
    await see("$65.50 and €10");
    const old = page.locator("tr", { hasText: "Monthly fee" }), david = page.locator("tr", { hasText: "David Brown" });
    await old.getByText("No case", { exact: true }).waitFor();
    await david.getByText(c.no, { exact: true }).waitFor();
    assert.equal(await old.getByRole("button", { name: "Mark as paid" }).count(), 0); // without a case
    assert.equal(await david.getByRole("button", { name: "Mark as paid" }).count(), 1);
    for (const t of ["Pay by", c.bill.no]) assert.equal(await page.getByText(t, { exact: true }).count(), 0, t);
    await context.route("**://*.amazonaws.com/**", (r) => r.fulfill({ status: 200, contentType: "text/plain", body: "the bill" }));
    const [file] = await Promise.all([context.waitForEvent("page"), page.locator("tr", { hasText: "David Brown" }).getByRole("button", { name: "Download" }).click()]);
    await file.getByText("the bill").waitFor();
    assert.ok(file.url().includes(`${c.bill.no}.pdf`));
    await file.close();
    await page.getByRole("link", { name: "David Brown" }).click();
    await see("Please pay the bill");
    await button("Download the bill").waitFor();
    await api.ManualInvoice.updateOne({ _id: c.bill.id }, { status: "paid", paidAt: new Date() });
    await page.reload();
    await see("The bill is paid");
  });

  test("I have paid: it is sent once, waits for us, and can be sent again when we did not get it", async () => {
    const id = await api.make({ name: "Paula Paid", stage: "done" }), b = (await api.act("team", id, "bill", { amount: 7000 })).bill;
    await opened(one(id));
    await button("I have paid").click();
    await button("Send to Humancare").click();
    await see("Choose the day of the payment");
    const date = page.getByLabel("Payment date");
    await date.fill("2090-01-01");
    await see("This day is in the future");
    await date.fill("2026-01-05");
    await page.getByLabel(/^Payment reference/).fill("TRX-9");
    await page.locator('.hp-now input[type="file"]').setInputFiles({ name: "receipt.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
    await button("Send to Humancare").dblclick();
    await see("Waiting for us to confirm");
    for (const t of ["5 Jan 2026", "TRX-9"]) await page.locator(".hp-now").getByText(t.replace(/ /g, "\u00a0")).waitFor();
    await page.locator(".hp-now").getByRole("button", { name: "receipt.pdf" }).waitFor();
    await page.getByRole("heading", { level: 1, name: /^Paula Paid, case HC-\S+: Payment sent$/ }).waitFor();
    for (const t of ["Please pay the bill", "Pay by", "I have paid"]) assert.equal(await page.getByText(t, { exact: true }).count(), 0, t);
    const c = await api.PartnerCase.findById(id).lean();
    assert.equal(c.portal.log.filter((l) => l.action === "saidPaid").length, 1);
    assert.equal((await api.ManualInvoice.findById(b.id).lean()).status, "due");
    await opened("/partner-dashboard/billing");
    await see("We are checking your payment of");
    const paula = page.locator("tr", { hasText: "Paula Paid" });
    await paula.getByText("Payment sent", { exact: true }).waitFor();
    assert.equal(await paula.getByRole("button", { name: "Mark as paid" }).count(), 0);
    await paula.getByRole("link", { name: "Paula Paid" }).click();
    await see("Waiting for us to confirm");
    await api.act("team", id, "notPaid", { text: "No payment with this number" });
    await page.reload();
    await see("We did not get your payment: No payment with this number");
    await see("Please pay the bill");
    await button("I have paid").waitFor();
  });

  test("bills: filters, select all of what is shown, and a failed save is tried again alone", async () => {
    const ids = [];
    for (const name of ["Zelda One", "Zelda Two", "Yann Three"]) { const id = await api.make({ name, stage: "done" }); await api.act("team", id, "bill", { amount: 5000 }); ids.push(id); }
    const said = async (id) => (await api.PartnerCase.findById(id).lean()).portal.log.filter((l) => l.action === "saidPaid").length;
    const rows = page.locator(".hp-bills tbody tr"), box = page.locator(".hp-table").getByRole("button", { name: "Select bills" }), win = page.getByRole("dialog");
    await opened("/partner-dashboard/billing");
    await box.press("Enter");
    await page.getByRole("menuitem", { name: "Select one by one" }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await box.evaluate((e) => e === document.activeElement), true);
    await box.click();
    await page.getByRole("menuitem", { name: "Select all" }).click();
    await page.getByLabel("Find a bill").fill("zelda"); // hides the third one, so it must not be sent
    await see("2 bills selected, $100");
    assert.equal(await rows.getByRole("checkbox").count(), 0);
    await page.locator(".hp-selected").getByRole("button", { name: "Mark as paid" }).click();
    await win.getByText("Mark 2 bills as paid").waitFor();
    await win.getByLabel("Payment date").fill("2026-01-05");
    await page.route(`**/cases/${ids[0]}/act`, (r) => r.abort());
    await win.getByRole("button", { name: "Mark as paid" }).click();
    await win.getByText("1 bill is saved. 1 bill did not save. Please try again.").waitFor();
    await page.unroute(`**/cases/${ids[0]}/act`);
    await win.getByRole("button", { name: "Mark as paid" }).dblclick();
    await win.waitFor({ state: "detached" });
    assert.deepEqual(await Promise.all(ids.map(said)), [1, 1, 0]);
    await page.getByLabel("Find a bill").fill("nobody");
    await see("No bill matches these filters.");
    await button("Clear").click();
    await page.locator("tr", { hasText: "Yann Three" }).getByText("To pay", { exact: true }).waitFor();
  });

  test("no page had an error", () => assert.deepEqual(errors, []));
});
