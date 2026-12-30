// The new partner dashboard's rules, over real HTTP: who may do what, on which step, and what each side receives.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const mongoose = require("mongoose");
const { startPartnerApi } = require("./helpers/partnerApi");

process.env.PARTNER_PORTAL_V2 = "true";
delete process.env.PARTNER_CASE_ADMIN_EMAIL;
let api, A, B, WL, admin;
let PartnerCase, Partner, Doctor, Enrollment, ManualInvoice, doctorId;
const stored = [];
const HOUR = 36e5;

before(async () => {
  api = await startPartnerApi();
  PartnerCase = require("../models/PartnerCase"); Partner = require("../models/Partner");
  Doctor = require("../models/Doctor"); Enrollment = require("../models/Enrollment"); ManualInvoice = require("../models/ManualInvoice");
  await PartnerCase.init();
  // Nothing is sent to S3.
  require("../utils/uploadStorage").storeUploadInS3 = async (file, owner) => { const key = `${owner.folderKey}/${file.filename}`; stored.push({ key, by: owner.userId, name: file.originalname }); return { key }; };
  A = await api.company("AAA");
  B = await api.company("BBB");
  WL = await api.company("WLL", { kind: "white-label" });
  admin = await api.staff("admin");
  doctorId = new mongoose.Types.ObjectId();
  await Doctor.collection.insertOne({ _id: doctorId, name: "Dr. Anita Rao", email: "anita@x.example" });
  await Enrollment.collection.insertOne({ doctorId, approvalStatus: "approved", specialization: "General medicine", country: "India", languagesKnown: ["English", "Hindi"], nationalId: "SECRET-ID" });
});
after(() => api.stop());
beforeEach(() => PartnerCase.deleteMany({}));

const partner = (method, path, body, who = A) => api.call(method, `/api/partner/portal${path}`, { body, token: who.token });
const team = (method, path, body) => api.call(method, `/api/admin/partner-cases/portal${path}`, { body, token: admin });
let n = 0;
const form = (extra = {}) => ({
  requestId: `request-id-000000-${n += 1}`, name: "Asha Patel", gender: "Female", dob: "1990-05-04", phone: "+91 98200 00000", email: "asha@x.example", language: "Hindi",
  service: "teleconsultation", problem: "High fever since Monday.", urgency: "urgent", country: "IN", state: "Goa", city: "", address: "", pharmacy: "", zone: "Asia/Kolkata",
  at: Date.now() + 5 * HOUR, ref: "CLM-1", policy: "P-9", note: "Please call first", files: [], agree: true, ...extra,
});
const add = async (extra, who = A) => { const r = await partner("POST", "/cases", form(extra), who); assert.equal(r.status, 201, r.text); return r.body; };
const act = (side, id, action, data, who) => (side === "team" ? team : partner)("POST", `/cases/${id}/act`, { action, data }, who);
const ok = async (...args) => { const r = await act(...args); assert.equal(r.status, 200, `${args[2]}: ${r.text}`); return r.body; };
const offerData = (extra = {}) => ({ doctorId: String(doctorId), at: Date.now() + 6 * HOUR, fee: 9000, cost: 5500, note: "He speaks Hindi", ...extra });
const teamFile = (name) => ({ key: `partner-cases/team/${name}`, name, type: "application/pdf", size: "10" });

async function to(stage, extra) {
  let c = await add(extra);
  const id = c.id, steps = ["offer", "approved", "ready", "live", "report", "check", "done"];
  const run = {
    offer: () => ok("team", id, "offer", offerData()),
    approved: () => ok("partner", id, "approve", { offer: c.offer.id, limit: 10000, ref: "GOP-1" }),
    ready: () => ok("team", id, "open", { videoLink: "https://video.example/room" }),
    live: () => ok("team", id, "start"),
    report: () => ok("team", id, "finish"),
    check: () => ok("team", id, "sign", { found: "Fever, chest is clear.", advice: "Rest and drink water.", rx: "none", paper: [teamFile(`report-${n}.pdf`)] }),
    done: () => ok("team", id, "release"),
  };
  for (const s of steps.slice(0, steps.indexOf(stage) + 1)) c = await run[s]();
  return c;
}

test("switched off, every portal route except /config answers 404", async () => {
  process.env.PARTNER_PORTAL_V2 = "";
  try {
    for (const r of [await partner("POST", "/cases/search", {}), await partner("POST", "/cases", form()), await team("POST", "/cases/search", {}), await team("GET", "/partners")]) assert.equal(r.status, 404);
    assert.equal((await partner("GET", "/config")).body.enabled, false);
    assert.equal(await PartnerCase.countDocuments(), 0);
  } finally { process.env.PARTNER_PORTAL_V2 = "true"; }
});

test("a new case keeps the exact time, and the old pages can open it", async () => {
  const at = Date.UTC(2030, 0, 31, 20, 0);
  const c = await add({ at, service: "fit-to-fly" });
  assert.equal(c.stage, "sent");
  assert.equal(c.want, at);
  assert.equal(c.place.country, "India");
  assert.equal(c.messages[0].text, "Please call first");
  const doc = await PartnerCase.findById(c.id).lean();
  assert.equal(doc.preferredDate, "2030-02-01"); // half past one in the morning in India
  assert.equal(doc.preferredTime, "01:30");
  assert.equal(doc.status, "submitted");
  const old = await api.call("GET", `/api/partner/cases/${c.id}`, { token: A.token });
  assert.equal(old.status, 200);
  assert.equal(old.body.serviceType, "fit-to-fly");
});

test("the form is checked again on the server", async () => {
  const wrong = [{ name: "A" }, { dob: "2090-01-01" }, { dob: "1990-02-31" }, { gender: "x" }, { phone: "12" }, { email: "no" }, { service: "surgery" }, { problem: "" }, { urgency: "now" }, { country: "ZZ" }, { zone: "Mars/One" },
    { at: Date.now() - HOUR }, { agree: "true" }, { service: "house-call", city: "Goa", address: "" }, { service: "in-clinic", city: "" }, { requestId: "x" }];
  for (const extra of wrong) assert.equal((await partner("POST", "/cases", form(extra))).status, 400, JSON.stringify(extra));
  assert.equal(await PartnerCase.countDocuments(), 0);
});

test("nothing about the patient is required, and it can be added later by both sides", async () => {
  const empty = { name: "", gender: "", dob: "", phone: "+91", email: "" };
  const c = await add(empty);
  assert.deepEqual(c.missing, ["name", "gender", "date of birth", "phone", "email"]);
  assert.deepEqual([c.patient.name, c.patient.phone], ["", ""]);
  // The old pages show the name as it is saved.
  assert.equal((await api.call("GET", `/api/partner/cases/${c.id}`, { token: A.token })).body.patient.name, "No name given");
  assert.equal((await partner("POST", "/cases/search", { tab: "all", q: "no name" })).body.items.length, 1);
  for (const wrong of [{ name: "A" }, { gender: "x" }, { dob: "1990-02-31" }, { dob: "4 May" }, { phone: "12" }, { email: "no" }]) for (const side of ["partner", "team"]) assert.equal((await act(side, c.id, "edit", wrong)).status, 400, JSON.stringify(wrong));
  const half = await ok("partner", c.id, "edit", { name: "Asha Patel", dob: "1990-05-04", phone: "+91 9820000000", phoneCountry: "IN" });
  assert.deepEqual(half.missing, ["gender", "email"]);
  const all = await ok("team", c.id, "edit", { ...half.patient, gender: "Female", email: "Asha@x.example" });
  assert.deepEqual([all.missing, all.patient.name, all.patient.email], [[], "Asha Patel", "asha@x.example"]);
  assert.deepEqual((await ok("team", c.id, "edit", { name: "" })).missing, ["name"]);
  // A strange value of an old case does not stop another change.
  await PartnerCase.updateOne({ _id: c.id }, { $set: { "patient.phone": "ask the hotel" } });
  assert.equal((await ok("partner", c.id, "edit", { phone: "ask the hotel", language: "Hindi" })).patient.language, "Hindi");
  // Our team must still say which partner it is for.
  assert.equal((await team("POST", "/cases", form(empty))).status, 400);
  assert.equal((await team("POST", "/cases", form({ ...empty, partner: String(A.partner._id) }))).status, 201);
});

test("pressing Send twice, or at the same moment, makes one case", async () => {
  const body = form();
  const all = await Promise.all([1, 2, 3, 4].map(() => partner("POST", "/cases", body)));
  assert.equal(new Set(all.map((r) => r.body.id)).size, 1);
  assert.equal(all.filter((r) => r.status === 201).length, 1);
  assert.equal(await PartnerCase.countDocuments(), 1);
  // The same id from another company is another case.
  assert.equal((await partner("POST", "/cases", body, B)).status, 201);
});

test("a company only reaches its own cases and files", async () => {
  const c = await add({ files: [{ key: `partner-cases/${A.partner._id}/scan.pdf`, name: "Scan" }] });
  assert.equal(c.docs.length, 1);
  assert.equal((await partner("GET", `/cases/${c.id}`, undefined, B)).status, 404);
  assert.equal((await act("partner", c.id, "cancel", { text: "no" }, B)).status, 404);
  assert.equal((await partner("GET", `/cases/${c.id}/files/${c.docs[0].id}`, undefined, B)).status, 404);
  assert.equal((await partner("POST", "/cases/search", { tab: "all", q: "asha" }, B)).body.any, false);
  const mine = await partner("GET", `/cases/${c.id}/files/${c.docs[0].id}`);
  assert.match(mine.body.url, new RegExp(`partner-cases/${A.partner._id}/scan.pdf`));
  // Another company's file, a team file or any other key is refused.
  for (const key of [`partner-cases/${B.partner._id}/a.pdf`, "partner-cases/team/a.pdf", "doctors/x/a.pdf", `partner-cases/${A.partner._id}/../team/a.pdf`, ""]) {
    assert.equal((await act("partner", c.id, "addDocs", { files: [{ key, name: "x" }] })).status, 400, key);
  }
});

test("the whole way from a new case to the report, with the old status kept in step", async () => {
  const c = await to("done");
  assert.equal(c.stage, "done");
  const doc = await PartnerCase.findById(c.id).lean();
  assert.equal(doc.status, "completed");
  assert.equal(String(doc.assignedDoctor), String(doctorId));
  assert.deepEqual(doc.statusHistory.map((h) => h.status), ["submitted", "assigned", "in-progress", "completed"]);
  const p = (await partner("GET", `/cases/${c.id}`)).body;
  assert.equal(p.report.found, "Fever, chest is clear.");
  assert.equal(p.todo.id, "report");
  assert.equal((await ok("partner", c.id, "seeReport")).todo, null);
});

test("a step cannot be skipped or done by the wrong side", async () => {
  const c = await add();
  for (const action of ["open", "start", "finish", "sign", "release", "askMore", "paid"]) assert.equal((await act("team", c.id, action, {})).body.code, "wrong_step", action);
  for (const action of ["offer", "open", "start", "sign", "release", "askMore", "note", "removeDoc", "bill", "paid"]) assert.equal((await act("partner", c.id, action, offerData())).status, 403, action);
  for (const action of ["approve", "again", "askSpare", "approveMore", "seeReport"]) assert.equal((await act("team", c.id, action, {})).status, 403, action);
  for (const action of ["toString", "constructor", "", "billed"]) assert.equal((await act("team", c.id, action, {})).status, 400, action);
  assert.equal((await act("team", c.id, "bill", { amount: 9000 })).body.code, "wrong_step");
  assert.equal((await api.call("POST", `/api/admin/partner-cases/portal/cases/${c.id}/act`, { token: A.token, body: { action: "note", data: { text: "x" } } })).status, 403);
});

test("approving twice at the same moment is written once", async () => {
  const c = await to("offer");
  const all = await Promise.all([1, 2, 3].map(() => act("partner", c.id, "approve", { offer: c.offer.id, limit: 9000 })));
  assert.deepEqual(all.map((r) => r.status).sort(), [200, 409, 409]);
  const doc = await PartnerCase.findById(c.id).lean();
  assert.equal(doc.portal.log.filter((l) => l.action === "approve").length, 1);
});

test("two different actions at the same moment are both kept", async () => {
  const c = await add();
  await Promise.all([act("team", c.id, "note", { text: "Called two doctors" }), act("partner", c.id, "message", { text: "Any news?" }), act("partner", c.id, "edit", { language: "Marathi" })]);
  const t = (await team("GET", `/cases/${c.id}`)).body;
  assert.equal(t.notes.length, 1);
  assert.equal(t.messages.at(-1).text, "Any news?");
  assert.equal(t.patient.language, "Marathi");
});

test("a change made on the old page in between is not overwritten", async () => {
  const c = await add();
  const { change } = require("../services/partnerPortal/cases");
  let first = true;
  await change({ side: "team", id: A.user._id, name: "T", role: "admin" }, c.id, async (doc) => {
    if (first) { first = false; await PartnerCase.updateOne({ _id: c.id }, { $set: { adminNotes: "From the old page" } }); }
    doc.urgency = "routine";
  });
  const doc = await PartnerCase.findById(c.id).lean();
  assert.equal(doc.adminNotes, "From the old page");
  assert.equal(doc.urgency, "routine");
});

test("an approval counts only for the offer the partner saw", async () => {
  const c = await to("offer");
  await ok("team", c.id, "offer", offerData({ fee: 12000 }));
  assert.equal((await act("partner", c.id, "approve", { offer: c.offer.id, limit: 9000 })).body.code, "offer_changed");
  const now = (await partner("GET", `/cases/${c.id}`)).body;
  assert.equal((await act("partner", c.id, "approve", { offer: now.offer.id, limit: 11999 })).status, 400);
  assert.equal((await act("partner", c.id, "approve", { offer: now.offer.id, limit: 120.5 })).status, 400);
  const yes = await ok("partner", c.id, "approve", { offer: now.offer.id, limit: 15000 });
  // A new doctor inside the approved amount does not ask again; a higher price does.
  assert.equal((await ok("team", c.id, "offer", offerData({ fee: 14000 }))).stage, "approved");
  const more = await ok("team", c.id, "offer", offerData({ fee: 15001 }));
  assert.equal(more.stage, "offer");
  assert.equal(more.gop, null);
  assert.equal(yes.gop.limit, 15000);
});

test("only USD, EUR and GBP are used, anything else stops with clear text", async () => {
  const c = await add();
  await Partner.updateOne({ _id: A.partner._id }, { $set: { billingCurrency: "inr" } });
  try {
    const r = await act("team", c.id, "offer", offerData());
    assert.equal(r.status, 409);
    assert.match(r.body.msg, /INR/);
    await Partner.updateOne({ _id: A.partner._id }, { $set: { billingCurrency: "eur" } });
    assert.equal((await ok("team", c.id, "offer", offerData())).offer.currency, "eur");
  } finally { await Partner.updateOne({ _id: A.partner._id }, { $set: { billingCurrency: "usd" } }); }
});

test("a partner never receives private fields, on any step", async () => {
  const hidden = ["5500", "5,500", "Sam Staffname", "SECRET", String(doctorId), "partner-cases/team"];
  const keys = ["cost", "costCents", "doctorId", "notes", "adminNotes", "draft", "sentBack", "lastOffer", "attachments", "byId", "key", "see", "submittedBy"];
  const check = async (id, step) => {
    const answers = [(await partner("GET", `/cases/${id}`)).body, (await partner("POST", "/cases/search", { tab: "all" })).body];
    const text = JSON.stringify(answers);
    for (const word of hidden) assert.ok(!text.includes(word), `${step}: ${word}`);
    const walk = (v) => { if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { assert.ok(!keys.includes(k), `${step}: ${k}`); walk(x); } };
    walk(answers);
  };
  const c = await add();
  await ok("team", c.id, "note", { text: "SECRET note" });
  await ok("team", c.id, "addDocs", { files: [teamFile("SECRET.pdf")], see: false });
  await ok("team", c.id, "message", { text: "Which hotel?", ask: true });
  await PartnerCase.updateOne({ _id: c.id }, { $set: { adminNotes: "SECRET old note" } });
  await check(c.id, "sent");
  let t = await ok("team", c.id, "offer", offerData());
  assert.equal(t.offer.cost, 5500);
  await check(c.id, "offer");
  await ok("partner", c.id, "again", { offer: t.offer.id, text: "Too late" });
  await check(c.id, "again");
  t = await ok("team", c.id, "offer", offerData());
  // The answer of the partner's own action is the partner's view too.
  const mine = await act("partner", c.id, "approve", { offer: t.offer.id, limit: 9000 });
  for (const word of hidden) assert.ok(!mine.text.includes(word), word);
  await ok("team", c.id, "open", { videoLink: "https://video.example/a" });
  await ok("team", c.id, "start"); await ok("team", c.id, "finish");
  await ok("team", c.id, "sign", { found: "SECRET finding", advice: "SECRET advice", rx: "none", paper: [teamFile("draft-SECRET.pdf")] });
  await check(c.id, "check");
  const draft = (await team("GET", `/cases/${c.id}`)).body.docs.find((d) => d.draft);
  assert.equal((await partner("GET", `/cases/${c.id}/files/${draft.id}`)).status, 404);
  await ok("team", c.id, "sendBack", { text: "SECRET reason" });
  await check(c.id, "sent back");
  // The old partner page does not show them either.
  const old = await api.call("GET", `/api/partner/cases/${c.id}`, { token: A.token });
  for (const word of ["SECRET", "5500", "costCents", '"portal"']) assert.ok(!old.text.includes(word), `old page: ${word}`);
  const oldList = await api.call("GET", "/api/partner/cases", { token: A.token });
  for (const word of ["SECRET", "5500", "costCents", '"portal"']) assert.ok(!oldList.text.includes(word), `old list: ${word}`);
});

test("white label bookings are refused everywhere and never listed", async () => {
  const wl = await PartnerCase.create({ caseNumber: "HC-WL-1", partner: A.partner._id, submittedBy: A.user._id, source: "white-label", serviceType: "teleconsultation", status: "submitted", patient: { name: "Wanda White" } });
  assert.equal((await partner("GET", `/cases/${wl._id}`)).status, 404);
  assert.equal((await team("GET", `/cases/${wl._id}`)).body.code, "white_label_case");
  const before = await PartnerCase.findById(wl._id).lean();
  for (const action of ["offer", "cancel", "message", "note", "open"]) assert.equal((await act("team", wl._id, action, { ...offerData(), text: "x" })).body.code, "white_label_case");
  assert.deepEqual(await PartnerCase.findById(wl._id).lean(), before);
  for (const tab of ["mine", "all"]) assert.equal((await team("POST", "/cases/search", { tab })).body.total, 0);
  assert.equal((await partner("POST", "/cases/search", { tab: "all" })).body.total, 0);
  // A white label company cannot be chosen for a case, nor use the partner portal.
  assert.ok(!(await team("GET", "/partners")).body.some((p) => p.id === String(WL.partner._id)));
  assert.equal((await team("POST", "/cases", { ...form(), partner: String(WL.partner._id) })).status, 400);
  assert.ok((await partner("POST", "/cases", form(), WL)).status >= 400);
  await assert.rejects(PartnerCase.create({ caseNumber: "HC-WL-2", partner: A.partner._id, submittedBy: A.user._id, source: "white-label", serviceType: "fit-to-fly", patient: { name: "W" } }), /serviceType/);
});

test("the team adds a case from an email for a partner", async () => {
  const r = await team("POST", "/cases", { ...form(), partner: String(B.partner._id) });
  assert.equal(r.status, 201, r.text);
  const p = await partner("GET", `/cases/${r.body.id}`, undefined, B);
  assert.equal(p.status, 200);
  assert.ok(!p.text.includes("Sam Staffname"));
  assert.equal((await team("POST", "/cases", { ...form(), partner: "nope" })).status, 400);
});

test("old cases without a doctor, report, bill or price open with clear steps", async () => {
  const make = (status, extra) => PartnerCase.create({ caseNumber: `HC-OLD-${status}-${n += 1}`, partner: A.partner._id, submittedBy: A.user._id, serviceType: "teleconsultation", status, statusHistory: [{ status: "submitted", at: new Date(), byName: "Pat", byRole: "partner" }], patient: { name: "Old Case" }, ...extra });
  for (const [status, stage] of [["submitted", "sent"], ["assigned", "ready"], ["in-progress", "live"], ["completed", "done"], ["invoiced", "billed"], ["cancelled", "cancelled"]]) {
    const doc = await make(status, status === "assigned" ? { videoLink: "https://video.example/old" } : {});
    for (const side of [partner, team]) {
      const r = await side("GET", `/cases/${doc._id}`);
      assert.equal(r.status, 200, r.text);
      assert.equal(r.body.stage, stage);
      assert.equal(r.body.report, null);
      assert.equal(r.body.bill, null);
      if (status === "assigned") assert.equal(r.body.link, "https://video.example/old");
    }
  }
  // Nothing is asked for a case that was finished before the new dashboard.
  const list = (await team("POST", "/cases/search", { tab: "mine" })).body;
  assert.deepEqual(list.items.map((r) => r.stage), ["sent"]);
  const done = (await partner("POST", "/cases/search", { tab: "done" })).body;
  assert.deepEqual(done.items.map((r) => r.stage).sort(), ["billed", "cancelled"]);
});

test("the invoice alone decides if a case is paid", async () => {
  const invoice = await ManualInvoice.collection.insertOne({ invoiceNumber: "MI-1", amountCents: 9000, currency: "usd", status: "sent", kind: "b2b", dueDate: new Date(), createdAt: new Date() });
  const doc = await PartnerCase.create({ caseNumber: "HC-P-1", partner: A.partner._id, submittedBy: A.user._id, serviceType: "teleconsultation", status: "invoiced", invoice: invoice.insertedId, patient: { name: "Bill Case" } });
  assert.equal((await partner("GET", `/cases/${doc._id}`)).body.stage, "billed");
  await ManualInvoice.collection.updateOne({ _id: invoice.insertedId }, { $set: { status: "paid", paidAt: new Date() } });
  const c = (await partner("GET", `/cases/${doc._id}`)).body;
  assert.equal(c.stage, "paid");
  assert.ok(c.bill.paidAt);
  assert.match(c.log.at(-1).text, /MI-1 is paid/);
  assert.equal((await partner("POST", "/cases/search", { tab: "done" })).body.items[0].stage, "paid");
});

test("the old pages still move a case, and the new page follows", async () => {
  const c = await to("approved");
  await PartnerCase.updateOne({ _id: c.id }, { $set: { status: "in-progress" } });
  assert.equal((await partner("GET", `/cases/${c.id}`)).body.stage, "live");
  assert.equal((await ok("team", c.id, "finish")).stage, "report");
});

test("list: tabs, numbers, search and order", async () => {
  const a = await to("offer", { name: "Zed Offer" });
  await add({ name: "Newest Sent" });
  const gone = await add({ name: "Gone Case" });
  await ok("partner", a.id, "message", { text: "Any news?" });
  assert.equal((await team("POST", "/cases/search", {})).body.counts.mine, 3); // two new cases and one message
  await ok("team", a.id, "message", { text: "He is ready" });
  await ok("partner", gone.id, "cancel", { text: "Flew home" });
  const all = (await partner("POST", "/cases/search", { tab: "all" })).body;
  assert.deepEqual(all.counts, { all: 3, mine: 1, open: 2, done: 1 });
  assert.deepEqual(all.items.map((r) => r.patient.name), ["Zed Offer", "Newest Sent", "Gone Case"]);
  assert.equal((await partner("POST", "/cases/search", { tab: "all", q: "zed CLM-1" })).body.items[0].id, a.id);
  assert.equal((await partner("POST", "/cases/search", { tab: "all", q: ".*" })).body.total, 0);
  assert.equal((await partner("POST", "/cases/search", { tab: "all", limit: 1, skip: 1 })).body.items.length, 1);
  assert.deepEqual((await team("POST", "/cases/search", {})).body.counts, { mine: 1, wait: 1, visit: 0, done: 1, all: 3 });
  assert.equal((await partner("POST", "/cases/search", { tab: { $ne: 1 }, q: { $gt: "" } })).status, 200);
});

test("list: the newest case is on top for the team, and only two kinds go above it", async () => {
  // Made from old to new, so every tab must turn this around.
  const first = await add({ name: "Old Routine", urgency: "routine" });
  const emergency = await add({ name: "Old Emergency", urgency: "emergency" });
  const broken = await to("ready", { name: "Broken Link" });
  const calm = await to("offer", { name: "Calm Emergency", urgency: "emergency" }); // waits for the partner, not for us
  const gone = await add({ name: "Gone Emergency", urgency: "emergency" });
  const urgent = await add({ name: "New Urgent" });
  const last = await add({ name: "Newest", urgency: "routine" });
  await ok("partner", gone.id, "cancel", { text: "Flew home" });
  await ok("partner", broken.id, "askSpare");
  await ok("partner", first.id, "message", { text: "Any news?" }); // a fresh message does not lift an old case
  const list = async (body) => (await team("POST", "/cases/search", body)).body.items.map((r) => r.id);
  assert.deepEqual(await list({ tab: "mine" }), [broken, emergency, last, urgent, first].map((c) => c.id));
  const all = [broken, emergency, last, urgent, gone, calm, first].map((c) => c.id);
  assert.deepEqual(await list({ tab: "all" }), all);
  // Page by page gives the same order, with nothing twice and nothing missing.
  const pages = [];
  for (let skip = 0; skip < all.length; skip += 2) pages.push(...await list({ tab: "all", skip, limit: 2 }));
  assert.deepEqual(pages, all);
});

test("a higher price is asked first; the partner says yes or no", async () => {
  const c = await to("done");
  assert.equal((await act("team", c.id, "askMore", { amount: 10000, why: "Longer visit" })).status, 400); // already approved
  await ok("team", c.id, "askMore", { amount: 14000, why: "Longer visit" });
  assert.equal((await act("team", c.id, "askMore", { amount: 15000, why: "Longer visit" })).body.code, "already_asked");
  assert.equal((await partner("GET", `/cases/${c.id}`)).body.todo.id, "more");
  assert.equal((await act("partner", c.id, "approveMore", { amount: 10000 })).status, 409);
  await ok("partner", c.id, "refuseMore", { text: "Too much" });
  await ok("team", c.id, "askMore", { amount: 12000, why: "Better price" });
  assert.equal((await ok("partner", c.id, "approveMore", { amount: 12000 })).gop.limit, 12000);
});

test("video link: https only, and never copied to a house call", async () => {
  const c = await to("approved");
  for (const videoLink of ["", "http://x.example/a", "javascript:alert(1)", "room"]) assert.equal((await act("team", c.id, "open", { videoLink })).status, 400, videoLink);
  const booked = await ok("team", c.id, "open", { videoLink: "https://video.example/b" });
  assert.equal(booked.stage, "ready");
  await ok("partner", c.id, "linkSent", { how: "WhatsApp" });
  await ok("partner", c.id, "askSpare");
  assert.equal((await team("GET", `/cases/${c.id}`)).body.todo.id, "spare");
  const changed = await ok("team", c.id, "link", { videoLink: "https://video.example/c" });
  assert.equal(changed.link, "https://video.example/c");
  assert.equal(changed.linkSent, null);
  const h = await to("ready", { service: "house-call", city: "Panaji", address: "Palm Grove Hotel" });
  assert.equal(h.link, "");
  assert.equal((await act("team", h.id, "link", { videoLink: "https://x.example/a" })).status, 400);
});

test("upload: type is checked, the file goes in the caller's own folder", async () => {
  const send = async (path, token, name, body) => {
    const data = new FormData();
    data.append("file", new Blob([body], { type: "application/pdf" }), name);
    return api.upload(path, data, token);
  };
  const good = await send("/api/partner/portal/files", A.token, "Rapport médical.pdf", "%PDF-1.4\n%%EOF");
  assert.equal(good.status, 201, good.text);
  assert.ok(good.body.key.startsWith(`partner-cases/${A.partner._id}/`));
  assert.equal(good.body.name, "Rapport médical.pdf");
  assert.match(stored.at(-1).name, /^[\x20-\x7E]+$/);
  assert.equal((await send("/api/partner/portal/files", A.token, "fake.pdf", "<html>no</html>")).status, 400);
  assert.equal((await send("/api/partner/portal/files", A.token, "run.exe", "MZ")).status, 400);
  const t = await send("/api/admin/partner-cases/portal/files", admin, "r.pdf", "%PDF-1.4\n%%EOF");
  assert.ok(t.body.key.startsWith("partner-cases/team/"));
  const c = await add({ files: [good.body] });
  assert.equal(c.docs[0].name, "Rapport médical.pdf");
});
