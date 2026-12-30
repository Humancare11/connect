// Browser tests of our team's side of the partner dashboard, inside the real admin dashboard. Same servers as
// partnerPortal.e2e.test.mjs. Run: node --test tests/e2e/partnerPortal/teamPortal.e2e.test.mjs
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const require = createRequire(import.meta.url);
let chromium, createServer, startApiServer, startSite, signIn, PASSWORD, BROWSER_ARGS, skip = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  ({ startApiServer, PASSWORD } = await import("./apiServer.mjs"));
  ({ startSite, signIn, BROWSER_ARGS } = await import("./site.mjs"));
  if (!findBrowser()) skip = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) { skip = `missing dependency: ${String(error.message).split("\n")[0]}`; }

const LIST = "/admin-dashboard/partner-cases";
const DIRECT = "https://site.example/direct-video-call/0123456789abcdef";
const pdf = (name) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });

describe("partner cases for our team, in a real browser", { skip: skip || false }, () => {
  let api, site, browser, context, page;
  const errors = [];
  const button = (name) => page.getByRole("button", { name, exact: true });
  const see = (t) => page.getByText(t, { exact: false }).first().waitFor();
  const loaded = () => page.waitForSelector(".hp-card", { timeout: 60000 }); // the whole site loads again, which is slow on a busy computer
  const opened = async (p) => { await page.goto(p); await loaded(); };
  const saved = (id) => api.PartnerCase.findById(id).lean();

  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    context = await signIn(browser, site.url, "admin@x.example", { viewport: { width: 1366, height: 900 } });
    page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(60000); await opened(LIST); page.setDefaultTimeout(15000);
  }, { timeout: 120000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  test("switched off: the old pages show, for the list and for a case with a new service", async () => {
    const id = await api.make({ name: "Paula Old", service: "prescription" });
    process.env.PARTNER_PORTAL_V2 = "";
    try {
      for (const p of [LIST, `${LIST}/${id}`]) {
        await page.goto(p);
        await see("Paula Old");
        assert.equal(await page.locator(".hp").count(), 0, p);
      }
    } finally { process.env.PARTNER_PORTAL_V2 = "true"; }
  });

  test("a case from the first offer to the report that the partner gets", async () => {
    const id = await api.make({ name: "Sofia Rossi", urgency: "urgent" });
    await opened(LIST);
    await page.locator("tr", { hasText: "Sofia Rossi" }).getByRole("link", { name: "Find a doctor" }).click();
    await page.getByRole("heading", { name: "Find a doctor" }).waitFor();
    await button("Send to the partner").click();
    await see("Choose the doctor");
    await see("Type the price");
    await page.getByLabel(/^Price for the partner/).fill("90");
    await page.getByLabel(/^Note for the partner/).fill("She speaks Hindi");
    // The full page with the doctors. What was typed is still there afterwards, and nothing is saved by Assign.
    await page.locator(".hp-now").getByRole("link", { name: "Find a doctor" }).click();
    await page.getByRole("heading", { name: "Our approved doctors" }).waitFor();
    const top = await page.locator(".aad-appt-bar").innerText();
    assert.ok(top.includes("Sofia Rossi") && top.includes("High fever") && top.includes("Goa"));
    for (const word of ["151", "patient@", "Palm Grove", "1980"]) assert.ok(!top.includes(word), word);
    assert.match(await page.locator(".aad-doctor-row").nth(1).innerText(), /Dr\. Anita Rao[\s\S]*dranitarao@x\.example[\s\S]*General medicine[\s\S]*India/); // her country is on top
    await page.getByLabel(/^Search doctors/).fill("travel");
    assert.equal(await page.getByRole("button", { name: /^Assign / }).count(), 1);
    await page.getByLabel(/^Search doctors/).fill("");
    await button("Assign Dr. John Smith").click();
    await see("Dr. John Smith, Family medicine");
    assert.equal((await saved(id)).portal.offer, undefined);
    await page.locator(".hp-now").getByRole("link", { name: "Change the doctor" }).click();
    await button("Assigned Dr. John Smith").waitFor();
    await button("Assign Dr. Anita Rao").click();
    await see("Dr. Anita Rao, General medicine");
    assert.equal(await page.getByLabel(/^Price for the partner/).inputValue(), "90");
    assert.equal(await page.getByLabel(/^Note for the partner/).inputValue(), "She speaks Hindi");
    assert.equal(await page.getByText("Which files may the doctor open?").count(), 0); // doctor emails are off
    await page.getByLabel(/^We pay the doctor/).fill("55.50");
    await see("We keep $34.50.");
    await button("Send to the partner").dblclick();
    await see("Waiting for the partner to approve");
    let c = await saved(id);
    assert.equal(c.portal.offer.feeCents, 9000);
    assert.equal(c.portal.offer.costCents, 5550);
    assert.equal(c.portal.log.filter((l) => l.action === "offer").length, 1);
    assert.equal(c.portal.log.at(-1).who, "Asha Admin"); // the name, not the login email

    await api.act("partner", id, "approve", { offer: c.portal.offer.id, limit: 9000 });
    await page.reload(); await loaded();
    await see("The partner approved. Add the video link");
    await page.getByLabel(/^Video link/).fill("video.example/room");
    await button("Add the video link").click();
    await see("Paste the full link");
    await page.getByLabel(/^Video link/).fill("https://video.example/room");
    await button("Add the video link").click();
    await see("The visit is booked");
    await api.act("partner", id, "askSpare", {});
    await page.reload(); await loaded();
    await see("The partner said that the video link does not work.");
    assert.equal(await page.getByText("This link needs a PIN").count(), 0);
    await page.getByLabel(/^Video link/).fill(DIRECT);
    await see("This link needs a PIN. Send the patient PIN to the patient separately.");
    await button("Change the link").click();
    await page.getByRole("heading", { name: "The visit is booked" }).waitFor();
    assert.equal((await saved(id)).videoLink, DIRECT);
    await see("This link needs a PIN."); // the reminder stays next to the saved link
    await button("Yes, it started").click();
    await button("Yes, it is finished").click();

    await page.getByRole("heading", { name: "Send the bill" }).waitFor(); // no report is needed for it
    await button("Add the report").click();
    await button("Add this report").click();
    await see("Add the report that the doctor signed");
    await page.getByLabel("What the doctor found").fill("A viral fever.");
    await page.getByLabel("What the doctor advised").fill("Rest and water.");
    await page.getByText("There is a prescription", { exact: true }).click();
    const files = page.locator('.hp-main input[type="file"]');
    await files.nth(0).setInputFiles(pdf("rx.pdf"));
    await files.nth(1).setInputFiles(pdf("signed.pdf"));
    await button("Add this report").click();
    await see("Check the report, then send it");
    assert.equal((await api.act("partner", id, "message", { text: "Any news?" })).report, null); // not sent yet
    await button("The doctor must change it").click();
    await page.getByLabel("What should the doctor change?").fill("The copy is not clear");
    await button("Save").click();
    await see("The doctor must change: The copy is not clear");
    await button("Add the report").click();
    await page.locator('.hp-main input[type="file"]').nth(1).setInputFiles(pdf("signed2.pdf")); // the texts and the prescription are still there
    await button("Add this report").click();
    await button("It is right. Send it").click();
    await page.getByText("Checked the medical report and sent it").waitFor({ state: "attached" }); // in the (folded) history only after the save; "Send the bill" was already there
    c = await saved(id);
    assert.equal(c.status, "completed");
    assert.deepEqual(c.attachments.map((a) => a.name).sort(), ["rx.pdf", "signed2.pdf"]);
  });

  test("the bill: a higher price is asked first, then it is sent and marked as paid", async () => {
    const id = await api.make({ name: "David Brown", stage: "done" });
    await opened(`${LIST}/${id}`);
    await page.getByRole("heading", { name: "Send the bill" }).waitFor();
    await page.getByLabel(/^Amount/).fill("120");
    await button("Ask the partner to approve $120").click();
    await see("The partner needs a reason");
    await page.getByLabel(/^Why did it cost more/).fill("The visit was longer");
    await button("Ask the partner to approve $120").click();
    await see("Waiting for the partner");
    await api.act("partner", id, "approveMore", { amount: 12000 });
    await page.reload(); await loaded();
    await button("Send bill for $120").dblclick();
    await see("Waiting for payment");
    assert.equal(await api.ManualInvoice.countDocuments(), 1);
    await see("We keep");
    await page.getByRole("link", { name: "Bills" }).click();
    await see("Partners still have to pay");
    await see("$65"); // what we keep
    await page.locator("tr", { hasText: "David Brown" }).getByRole("button", { name: "Mark as paid" }).click();
    await see("Everything is paid.");
    assert.equal(await button("Mark as paid").count(), 0);
    assert.equal((await api.ManualInvoice.findOne().lean()).status, "paid");
    const c = await saved(id);
    assert.equal(c.portal.stage, "paid");
    assert.equal(c.portal.log.at(-1).who, "Asha Admin");
  });

  test("the partner says it is paid: check it, say no with a reason, and mark it as paid", async () => {
    const id = await api.make({ name: "Paula Paid", stage: "done" }), say = () => api.act("partner", id, "saidPaid", { date: "2026-01-05", ref: "TRX-9", files: [{ key: `partner-cases/${api.partner._id}/r.pdf`, name: "receipt.pdf" }] });
    await api.act("team", id, "bill", { amount: 7000 });
    await say();
    await opened(LIST);
    const line = page.locator("tr", { hasText: "Paula Paid" });
    await line.getByText("Partner says paid").waitFor();
    await line.getByRole("link", { name: "Check the payment" }).click();
    await page.getByRole("heading", { name: "Check the payment" }).waitFor();
    await see("Meera Nair said that this bill is paid");
    const box = page.locator(".hp-now");
    for (const t of ["TRX-9", "receipt.pdf", "5\u00a0Jan\u00a02026"]) await box.getByText(t).first().waitFor();
    await button("We did not get it").click();
    await page.getByLabel("Why? The partner sees this").fill("No payment with this number");
    await button("Send to the partner").click();
    await see("Waiting for payment");
    await box.getByText("No payment with this number").waitFor();
    await say();
    await opened(`${LIST}/bills`);
    await page.locator("tr", { hasText: "Paula Paid" }).getByRole("link", { name: "Partner says paid" }).click();
    await button("Mark as paid").click();
    await see("Finished and paid");
    assert.equal(await page.getByText("We did not get it", { exact: true }).count(), 0);
    assert.equal((await api.ManualInvoice.findOne({ partnerCase: id }).lean()).status, "paid");
  });

  test("a bill without a report, and the report after it", async () => {
    const id = await api.make({ name: "Rosa Noreport", stage: "report" });
    await opened(`${LIST}/${id}`);
    assert.equal(await page.locator(".hp-path li", { hasText: "Report" }).count(), 0);
    assert.equal(await page.locator(".hp-path li").count(), 5);
    await button("Add the report").click();
    await page.getByLabel("What the doctor found").fill("A viral fever.");
    await button("Send bill for $90").click();
    await see("Waiting for payment");
    assert.equal(await page.getByLabel("What the doctor found").inputValue(), "A viral fever."); // still there
    await page.getByLabel("What the doctor advised").fill("Rest and water.");
    await page.getByText("No medicine was needed", { exact: true }).click();
    await page.locator('.hp-main input[type="file"]').first().setInputFiles(pdf("signed.pdf"));
    await button("Add this report").click();
    await see("Check the report, then send it");
    await button("Mark as paid").click();
    await see("Finished and paid");
    await button("It is right. Send it").click();
    await page.getByText("Check the report, then send it").waitFor({ state: "detached" });
    const c = await saved(id);
    assert.equal(c.portal.stage, "paid");
    assert.equal(c.portal.report.found, "A viral fever.");
  });

  test("notes for the team, and a message that needs an answer", async () => {
    const id = await api.make({ name: "Nina Notes" });
    await opened(`${LIST}/${id}`);
    await page.getByLabel("Write a note").fill("Call the hotel first");
    await button("Save note").click();
    await see("Call the hotel first");
    await page.getByRole("button", { name: /^Open the chat/ }).click();
    await page.getByLabel(/^Write to Sample Assistance/).fill("Which room?");
    await page.getByLabel("I need an answer").check();
    await button("Send message").click();
    await page.locator(".hp-messages li", { hasText: "Which room?" }).waitFor();
    const theirs = JSON.stringify(await api.act("partner", id, "message", { text: "12" }));
    assert.ok(theirs.includes("Which room?") && !theirs.includes("Call the hotel first") && !theirs.includes("Asha"));
  });

  test("add a case for a partner", async () => {
    await opened(`${LIST}/new`);
    await button("Next").click();
    await see("Choose the partner");
    await page.getByRole("combobox", { name: /partner/ }).selectOption({ label: "Sample Insurance" });
    await page.getByLabel("Full name").fill("Nora New");
    await page.getByLabel("Gender").selectOption("Female");
    await page.getByLabel("Day of birth").selectOption("4");
    await page.getByLabel("Month of birth").selectOption("5");
    await page.getByLabel("Year of birth").selectOption("1990");
    await page.getByLabel("Phone number").fill("+91 98200 00000");
    await page.getByLabel(/^Email/).fill("nora@x.example");
    await button("Next").click();
    await page.getByLabel("What is wrong?").fill("Cough");
    await button("Next").click();
    assert.equal(await page.getByRole("combobox", { name: /^Country/ }).inputValue(), "IN"); // from +91
    await page.getByRole("combobox", { name: "State", exact: true }).selectOption("Goa");
    await button("Next").click();
    await page.getByRole("heading", { name: "Papers" }).waitFor();
    await button("Next").click();
    await page.getByRole("checkbox").check();
    await button("Add this case").click();
    await page.getByRole("heading", { name: "Find a doctor" }).waitFor();
    const c = await api.PartnerCase.findOne({ "patient.name": "Nora New" }).lean();
    assert.equal(String(c.partner), String(api.other._id));
    assert.equal(c.portal.log[0].who, "Asha Admin");
  });

  test("a white label booking keeps its old page and is not on the list", async () => {
    const { insertedId } = await api.PartnerCase.collection.insertOne({ caseNumber: "WL-1", source: "white-label", partner: api.partner._id, submittedBy: api.ids.meera, serviceType: "teleconsultation", urgency: "routine", status: "submitted", patient: { name: "Wanda White" }, location: { country: "India" }, attachments: [], messages: [], statusHistory: [], createdAt: new Date(), updatedAt: new Date() });
    await page.goto(`${LIST}/${insertedId}`);
    await see("Wanda White");
    assert.equal(await page.locator(".hp").count(), 0);
    await opened(LIST);
    await page.getByRole("button", { name: /^All/ }).click();
    await see("Nina Notes");
    assert.equal(await page.getByText("Wanda White").count(), 0);
  });

  test("doctor emails: files are ticked, and only that doctor opens them, after the normal login", async () => {
    process.env.PARTNER_CASE_DOCTOR_EMAIL = "true";
    const doctor = await browser.newContext({ baseURL: site.url, reducedMotion: "reduce", acceptDownloads: true });
    try {
      const id = await api.make({ name: "Dora Docs", files: [{ key: `partner-cases/${api.partner._id}/dora-docs-scan.pdf`, name: "dora-docs-scan.pdf" }] });
      await opened(`${LIST}/${id}`);
      await button("Another doctor (type the name)").click();
      await page.getByLabel("Doctor’s name").fill("Dr. Typed Person");
      await see("We have no email for this doctor");
      await page.locator(".hp-now").getByRole("link", { name: "Find a doctor" }).click();
      await button("Assign Dr. Li Wei").click();
      await see("Check that the file does not show the patient's name or contact details.");
      const tick = page.getByRole("checkbox", { name: "dora-docs-scan.pdf" });
      assert.equal(await tick.isChecked(), false);
      await tick.check();
      await page.getByLabel(/^Price for the partner/).fill("90");
      await button("Send to the partner").click();
      await see("We sent Dr. Li Wei an email.");
      assert.deepEqual(api.mails.map((m) => m.to), ["drliwei@x.example"]);

      const link = new URL(api.mails[0].payload.ctaUrl).pathname, his = await doctor.newPage();
      his.on("pageerror", (e) => errors.push(e.message));
      await his.goto(link);
      await his.waitForURL("**/doctor-login");
      await his.locator('input[type="email"]').last().fill("drliwei@x.example");
      await his.locator('input[type="password"]').last().fill(PASSWORD);
      await his.locator('input[type="password"]').last().press("Enter");
      await his.waitForURL(`**${link}`);
      const [file] = await Promise.all([his.waitForEvent("download"), his.getByRole("button", { name: "Report 1" }).click()]);
      assert.match(file.suggestedFilename(), /^\S+ Report 1\.pdf$/);
      assert.equal(await his.getByText("dora", { exact: false }).count(), 0);

      // A typed doctor takes over: the first one is told, and their link stops.
      await page.getByRole("button", { name: "Change the doctor, time or price" }).click();
      await button("Another doctor (type the name)").click();
      await page.getByLabel("Doctor’s name").fill("Dr. Typed Person");
      await button("Send to the partner").click();
      await see("No email was sent to Dr. Typed Person");
      await his.reload();
      await his.getByText("You cannot open these reports").waitFor();
      assert.equal(api.mails.length, 2);
    } finally { delete process.env.PARTNER_CASE_DOCTOR_EMAIL; await doctor.close(); }
  });

  test("no page had an error", () => assert.deepEqual(errors, []));
});
