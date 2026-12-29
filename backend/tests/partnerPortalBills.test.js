// Bills of the new partner dashboard, over real HTTP: one bill per case, never above what the partner approved, and only
// our team marks it as paid. The invoice PDF is really built; its upload to storage is replaced, so nothing leaves here.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { startPartnerApi } = require("./helpers/partnerApi");

process.env.PARTNER_PORTAL_V2 = "true";
delete process.env.PARTNER_CASE_ADMIN_EMAIL;
const stored = [];
let api, A, B, WL, admin, second, PartnerCase, ManualInvoice, service, fail = 0, slow = 0;

before(async () => {
  // Before the routes load, because the invoice code keeps its own copy of this function.
  require("../utils/uploadStorage").storeUploadInS3 = async (file) => {
    if (slow) await new Promise((r) => setTimeout(r, slow));
    if (fail) { fail -= 1; throw new Error("storage is down"); }
    stored.push(file);
    return { key: `test/${file.filename}` };
  };
  api = await startPartnerApi();
  PartnerCase = require("../models/PartnerCase"); ManualInvoice = require("../models/ManualInvoice");
  service = require("../utils/manualInvoiceService");
  await Promise.all([PartnerCase.init(), ManualInvoice.init()]);
  A = await api.company("AAA", { contactEmail: "bills@x.example", contactPersonName: "Meera Nair", address: "1 Main Street", country: "India" });
  B = await api.company("BBB", { contactEmail: "b@x.example", billingCurrency: "eur" });
  WL = await api.company("WLL", { kind: "white-label", contactEmail: "w@x.example" });
  admin = await api.staff("admin");
  second = await api.staff("superadmin");
});
after(() => api.stop());
beforeEach(async () => { await Promise.all([PartnerCase.deleteMany({}), ManualInvoice.deleteMany({})]); stored.length = 0; fail = 0; slow = 0; });

const partner = (method, path, body, who = A) => api.call(method, `/api/partner/portal${path}`, { body, token: who.token });
const team = (method, path, body, token = admin) => api.call(method, `/api/admin/partner-cases/portal${path}`, { body, token });
const bill = (id, amount, token) => team("POST", `/cases/${id}/act`, { action: "bill", data: { amount } }, token);
const paid = (id) => team("POST", `/cases/${id}/act`, { action: "paid" });
let n = 0;
// A case whose report is already sent.
async function finished(who = A, extra = {}) {
  n += 1;
  const doc = await PartnerCase.create({
    caseNumber: `HC-T-${n}`, partner: who.partner._id, submittedBy: who.user._id, serviceType: "house-call", status: "completed", patient: { name: "Asha Patel", complaint: "High fever" },
    portal: { stage: "done", rev: 1, offer: { id: "o1", doctor: "Dr. Anita Rao", feeCents: 9000, costCents: 5512, currency: "usd", at: new Date() }, gop: { limitCents: 10000, currency: "usd", by: "Meera" }, log: [{ at: new Date(), who: "Sam", side: "team", action: "release", text: "Sent" }] }, ...extra,
  });
  return String(doc._id);
}
const error = async (r, status, code) => { const x = await r; assert.equal(x.status, status, x.text); if (code) assert.equal(x.body.code, code, x.text); };

test("the bill is a normal invoice with the case number, 15 days to pay, and no patient's name", async () => {
  const id = await finished(), r = await bill(id, 9550);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.stage, "billed");
  assert.equal(r.body.bill.amount, 9550);
  const [i] = await ManualInvoice.find().lean(), c = await PartnerCase.findById(id).lean();
  assert.equal(i.status, "due");
  assert.equal(i.customerType, "b2b");
  assert.equal(i.paymentTerms, "15 days");
  assert.ok(Math.abs(i.dueDate - i.createdAt - 15 * 864e5) < 6e4);
  assert.deepEqual([i.clientName, i.clientEmail, i.companyName], ["Meera Nair", "bills@x.example", "Co AAA"]);
  assert.deepEqual(i.items, [{ description: `House call, case ${c.caseNumber}`, quantity: 1, rate: 95.5, amountCents: 9550 }]);
  assert.ok(!/Asha|Patel|fever/i.test(JSON.stringify(i)));
  assert.equal(stored.length, 1);
  assert.equal(stored[0].buffer.subarray(0, 4).toString(), "%PDF");
  assert.deepEqual([c.status, c.amountCents, c.currency, String(c.invoice), c.portal.billing], ["invoiced", 9550, "usd", String(i._id), undefined]);
  // The partner gets the bill, not our cost.
  const seen = await partner("GET", `/cases/${id}`);
  assert.equal(seen.body.bill.no, i.invoiceNumber);
  assert.ok(!seen.text.includes("5512") && !seen.text.includes("Sam Staffname"));
});

test("two admins and many presses at once make one bill", async () => {
  slow = 60;
  const id = await finished();
  const all = await Promise.all([bill(id, 9000), bill(id, 9000, second), bill(id, 8000), bill(id, 9000)]);
  assert.equal(all.filter((r) => r.status === 200).length, 1);
  assert.ok(all.every((r) => [200, 409].includes(r.status)));
  await error(bill(id, 9000), 409, "wrong_step");
  assert.equal(await ManualInvoice.countDocuments(), 1);
  assert.equal(stored.length, 1);
  assert.equal((await PartnerCase.findById(id).lean()).portal.log.filter((l) => l.action === "billed").length, 1);
});

test("the database itself refuses a second bill for a case, and lets other invoices be", async () => {
  const base = { clientName: "x", clientEmail: "x@x.example", amountCents: 100, pdfKey: "k", createdBy: A.user._id }, partnerCase = new mongoose.Types.ObjectId();
  await ManualInvoice.create({ ...base, invoiceNumber: "T-1" }, { ...base, invoiceNumber: "T-2" });
  await ManualInvoice.create({ ...base, invoiceNumber: "T-3", partnerCase });
  await assert.rejects(ManualInvoice.create({ ...base, invoiceNumber: "T-4", partnerCase }), { code: 11000 });
});

test("the amount: never above the approval, whole cents, and nothing without an approval", async () => {
  const id = await finished();
  await error(bill(id, 10001), 409, "over_limit");
  for (const x of [0, -5, 90.5, "9000", null, 1e12]) await error(bill(id, x), 400, "invalid");
  const none = await finished(A, { portal: undefined }); // finished on the old pages: no price was ever approved
  await error(bill(none, 100), 409, "not_approved");
  assert.equal((await team("POST", `/cases/${none}/act`, { action: "askMore", data: { amount: 7000, why: "Price of the visit" } })).status, 200);
  await error(bill(none, 7000), 409, "already_asked");
  assert.equal((await partner("POST", `/cases/${none}/act`, { action: "approveMore", data: { amount: 7000 } })).status, 200);
  assert.equal((await bill(none, 7000)).status, 200);
  assert.equal(await ManualInvoice.countDocuments(), 1);
});

test("the bill goes out without a report, and a late report changes nothing about it", async () => {
  const act = (id, action, data = {}) => team("POST", `/cases/${id}/act`, { action, data });
  const ok = async (...x) => { const r = await act(...x); assert.equal(r.status, 200, `${x[1]}: ${r.text}`); return r.body; };
  const sign = (name) => ({ found: "SECRET finding", advice: "Rest and water", rx: "none", paper: [{ key: `partner-cases/team/${name}.pdf`, name: `${name}-SECRET.pdf` }] });
  const id = await finished();
  await PartnerCase.updateOne({ _id: id }, { $set: { "portal.stage": "live", status: "in-progress" } });
  await error(bill(id, 9000), 409, "wrong_step"); // the visit is not finished
  assert.equal((await ok(id, "finish")).todo.id, "bill");

  // A higher price is asked, refused and approved without a report too.
  await error(bill(id, 12000), 409, "over_limit");
  const ask = (amount) => ok(id, "askMore", { amount, why: "The visit was longer" }), say = (action, data) => partner("POST", `/cases/${id}/act`, { action, data });
  assert.equal((await ask(12000)).todo, null);
  const asked = (await partner("GET", `/cases/${id}`)).body;
  assert.deepEqual([asked.stage, asked.todo.id, asked.report], ["report", "more", null]);
  await error(bill(id, 9000), 409, "already_asked");
  assert.equal((await say("refuseMore", { text: "Too much" })).status, 200);
  await ask(11000);
  assert.equal((await say("approveMore", { amount: 11000 })).status, 200);
  const two = await Promise.all([bill(id, 11000), bill(id, 11000)]);
  assert.equal(two.filter((r) => r.status === 200).length, 1);
  assert.equal(await ManualInvoice.countDocuments(), 1);

  // The report comes after the bill: the partner sees nothing of it before it is sent.
  const money = async () => { const c = await PartnerCase.findById(id).lean(), i = await ManualInvoice.findOne().lean(); return JSON.stringify([c.status, c.amountCents, c.invoice, i.status, i.amountCents, i.paidAt, i.pdfKey]); };
  const hidden = async (stage) => { for (const r of [await partner("GET", `/cases/${id}`), await partner("POST", "/cases/search", { tab: "all" })]) { assert.ok(!r.text.includes("SECRET"), stage); assert.equal((r.body.items?.[0] || r.body).stage, stage); } };
  const before = await money();
  let t = await ok(id, "sign", sign("one"));
  assert.deepEqual([t.stage, t.todo.id], ["billed", "check"]);
  assert.equal((await team("POST", "/cases/search", { tab: "mine" })).body.items[0].todo.id, "check");
  await error(act(id, "sign", sign("again")), 409, "wrong_step");
  await hidden("billed");
  t = await ok(id, "sendBack", { text: "SECRET reason" });
  assert.deepEqual([t.stage, t.todo], ["billed", null]);
  await error(act(id, "release"), 409, "wrong_step");
  assert.equal(await money(), before);
  assert.equal((await paid(id)).body.stage, "paid");
  const after = await money();
  await ok(id, "sign", sign("two"));
  await hidden("paid");
  assert.equal((await ok(id, "release")).stage, "paid");
  await error(act(id, "release"), 409, "wrong_step");
  assert.equal(await money(), after);
  const c = (await partner("GET", `/cases/${id}`)).body;
  assert.deepEqual([c.stage, c.report.found, c.todo.id], ["paid", "SECRET finding", "report"]);
  assert.equal((await say("seeReport")).status, 200);
  assert.equal(await ManualInvoice.countDocuments(), 1);
  assert.equal((await PartnerCase.findById(id).lean()).portal.stage, "paid");
});

test("the bill can also go out while a report waits to be checked, and that report can still be sent", async () => {
  const id = await finished();
  await PartnerCase.updateOne({ _id: id }, { $set: { "portal.stage": "report" } });
  const act = (action, data = {}) => team("POST", `/cases/${id}/act`, { action, data });
  assert.equal((await act("sign", { found: "All is well", advice: "Rest and water", rx: "none", paper: [{ key: "partner-cases/team/x.pdf", name: "x.pdf" }] })).body.stage, "check");
  const p = (await partner("GET", `/cases/${id}`)).body;
  assert.deepEqual([p.stage, p.report, p.docs], ["report", null, []]); // not even that a report is waiting
  assert.equal((await bill(id, 9000)).body.stage, "billed");
  assert.equal((await act("release")).body.stage, "billed");
  assert.equal((await partner("GET", `/cases/${id}`)).body.report.found, "All is well");
});

test("the currency is the one the partner approved", async () => {
  const id = await finished(B, { portal: { stage: "done", gop: { limitCents: 5000, currency: "eur" }, log: [{ text: "x" }] } });
  assert.equal((await bill(id, 5000)).body.bill.currency, "eur");
  assert.equal((await ManualInvoice.findOne().lean()).currency, "eur");
});

test("wrong step, no contact email, white label and unknown cases are refused", async () => {
  await error(bill(await finished(A, { status: "in-progress", portal: { stage: "live" } }), 100), 409, "wrong_step");
  await error(bill(await finished(WL, { source: "white-label" }), 100), 409, "white_label_case");
  await error(bill(String(new mongoose.Types.ObjectId()), 100), 404);
  const none = await api.company("NOM");
  await error(bill(await finished(none), 100), 409, "no_email");
  assert.equal(await ManualInvoice.countDocuments(), 0);
});

test("storage is down: no bill, the case is free again, and the next press works", async () => {
  const log = console.error; console.error = () => {};
  const id = await finished();
  fail = 1;
  try { await error(bill(id, 9000), 500); } finally { console.error = log; }
  const c = await PartnerCase.findById(id).lean();
  assert.deepEqual([c.status, c.portal.billing, await ManualInvoice.countDocuments()], ["completed", undefined, 0]);
  assert.equal((await bill(id, 9000)).status, 200);
});

test("the server stopped half way: other work waits two minutes, and the invoice that exists is used", async () => {
  const id = await finished(), at = (ms) => PartnerCase.updateOne({ _id: id }, { $set: { "portal.billing": { job: "gone", at: new Date(Date.now() - ms) } } });
  const invoice = await service.createManualInvoice({ createdBy: A.user._id, partner: A.partner._id, clientName: "Meera", clientEmail: "bills@x.example", items: [], amountCents: 9000, currency: "usd", status: "due", partnerCase: id });
  await at(1000);
  await error(bill(id, 9000), 409, "busy");
  await error(team("POST", `/cases/${id}/act`, { action: "note", data: { text: "Hello" } }), 409, "busy");
  await at(3 * 6e4);
  assert.equal((await team("POST", `/cases/${id}/act`, { action: "note", data: { text: "Hello" } })).status, 200);
  const r = await bill(id, 9000);
  assert.equal(r.body.bill.no, invoice.invoiceNumber);
  assert.equal(await ManualInvoice.countDocuments(), 1);
});

test("only our team marks a bill as paid, and a second press changes nothing", async () => {
  const id = await finished();
  await error(paid(id), 409, "wrong_step");
  const billId = (await bill(id, 9000)).body.bill.id;
  for (const action of ["paid", "bill", "billed"]) assert.ok([400, 403].includes((await partner("POST", `/cases/${id}/act`, { action, data: { amount: 100 } })).status), action);
  assert.equal((await partner("POST", `/bills/${billId}/paid`)).status, 404);
  for (const path of [`/api/admin/partner-cases/portal/bills/${billId}/paid`, `/api/admin/partner-cases/portal/cases/${id}/act`]) assert.ok([401, 403].includes((await api.call("POST", path, { body: { action: "paid" }, token: A.token })).status));
  assert.equal((await ManualInvoice.findById(billId).lean()).status, "due");
  await error(team("POST", `/cases/${id}/act`, { action: "billed", data: {} }), 400); // an inner step is not for anybody
  const r = await paid(id);
  assert.equal(r.body.stage, "paid");
  const first = (await ManualInvoice.findById(billId).lean()).paidAt;
  assert.equal((await paid(id)).status, 200);
  assert.deepEqual((await ManualInvoice.findById(billId).lean()).paidAt, first);
  assert.equal((await PartnerCase.findById(id).lean()).portal.log.filter((l) => l.action === "paid").length, 1);
  assert.equal((await partner("GET", `/cases/${id}`)).body.stage, "paid");
});

test("marked as paid on the Manual Invoices page: the case shows Paid too", async () => {
  const id = await finished(), billId = (await bill(id, 9000)).body.bill.id;
  await service.markManualInvoicePaid({ invoiceId: billId });
  const c = (await partner("GET", `/cases/${id}`)).body;
  assert.equal(c.stage, "paid");
  assert.ok(c.log.at(-1).text.includes("is paid"));
  assert.equal((await partner("POST", "/cases/search", { tab: "done" })).body.total, 1);
});

test("the list of bills: own company only, and what we keep only for the team", async () => {
  const id = await finished(), b = (await bill(id, 9000)).body.bill;
  const base = { clientName: "x", clientEmail: "x@x.example", pdfKey: "k", createdBy: A.user._id };
  const [old, link, white] = await ManualInvoice.create([
    { ...base, invoiceNumber: "OLD-1", partner: A.partner._id, amountCents: 500, items: [{ description: "Monthly fee", quantity: 1, rate: 5, amountCents: 500 }] },
    { ...base, invoiceNumber: "LNK-1", partner: B.partner._id, amountCents: 700, source: "payment_link", paymentLink: new mongoose.Types.ObjectId() },
    { ...base, invoiceNumber: "WL-1", partner: WL.partner._id, amountCents: 800 },
  ], { ordered: true });
  await ManualInvoice.create({ ...base, invoiceNumber: "PRIVATE-1", amountCents: 900 }); // a patient's own invoice
  const mine = await partner("GET", "/bills");
  assert.deepEqual(mine.body.map((x) => [x.no, x.case?.patient, x.about]), [[b.no, "Asha Patel", ""], ["OLD-1", undefined, "Monthly fee"]]);
  for (const word of ["kept", "byLink", "5512", "3488"]) assert.ok(!mine.text.includes(word), word);
  const all = (await team("GET", "/bills")).body;
  assert.deepEqual(all.map((x) => x.no).sort(), [b.no, "LNK-1", "OLD-1"].sort());
  assert.equal(all.find((x) => x.no === b.no).kept, 3488);
  // A bill without a case can be marked too. One with a payment link, or of white label, cannot.
  const after = await team("POST", `/bills/${old._id}/paid`);
  assert.ok(after.body.find((x) => x.no === "OLD-1").paidAt);
  await error(team("POST", `/bills/${link._id}/paid`), 409, "payment_link");
  await error(team("POST", `/bills/${white._id}/paid`), 404);
  await error(team("POST", "/bills/nonsense/paid"), 404);
  process.env.PARTNER_PORTAL_V2 = "";
  try { assert.equal((await partner("GET", "/bills")).status, 404); } finally { process.env.PARTNER_PORTAL_V2 = "true"; }
});
