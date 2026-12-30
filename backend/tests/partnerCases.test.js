// What the partner portal does today (/api/partner/*): shapes, rules, company isolation and what a partner never
// receives. Written before the new partner dashboard, so any change to the existing portal shows up here.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { startPartnerApi } = require("./helpers/partnerApi");
const Doctor = require("../models/Doctor");
const ManualInvoice = require("../models/ManualInvoice");
const PartnerCase = require("../models/PartnerCase");

const CASE_FIELDS = [
  "_id", "caseNumber", "serviceType", "urgency", "preferredDate", "preferredTime", "status", "patient", "location", "attachments",
  "assignedDoctorName", "videoLink", "amountCents", "currency", "hasInvoice", "messages", "statusHistory", "createdAt", "updatedAt",
];
const keys = (obj) => Object.keys(obj).sort();

const form = (over = {}) => ({
  serviceType: "teleconsultation",
  urgency: "urgent",
  preferredDate: "2026-12-30",
  preferredTime: "09:30",
  patient: { name: "Pat One", dob: "1990-01-02", gender: "Female", phone: "+1 555", language: "English", policyId: "P-1", complaint: "Cough" },
  location: { country: "India", state: "Karnataka", postalCode: "560038", pharmacyAddress: "Shop 1", clinicName: "", address: "Street 1" },
  attachments: [{ name: "a.pdf", key: "uploads/a.pdf", url: "https://x.example/a.pdf", type: "application/pdf", size: "10 KB" }],
  ...over,
});

describe("partner portal today", () => {
  let api, a, b, n = 0;
  before(async () => {
    api = await startPartnerApi();
    a = await api.company("PC-A");
    b = await api.company("PC-B");
    api.keepFile("uploads/a.pdf", a.user);
  });
  after(async () => api.stop());
  beforeEach(async () => { await Promise.all([PartnerCase.deleteMany({}), ManualInvoice.deleteMany({}), Doctor.deleteMany({})]); });

  const get = (path, who = a) => api.call("GET", `/api/partner${path}`, { token: who.token });
  const send = (method, path, body, who = a) => api.call(method, `/api/partner${path}`, { token: who.token, body });
  // A case written straight to the database, for states the partner cannot create.
  const stored = (over = {}, who = a) => {
    n += 1;
    return PartnerCase.create({ caseNumber: `HC-TEST-${n}`, partner: who.partner._id, submittedBy: who.user._id, serviceType: "teleconsultation", patient: { name: `Patient ${n}`, complaint: "x" }, ...over });
  };
  const invoice = (over = {}, who = a) => {
    n += 1;
    return ManualInvoice.create({ invoiceNumber: `HC-INV-${n}`, partner: who.partner._id, clientName: "Co", clientEmail: "bill@x.example", amountCents: 5000, pdfKey: `invoices/secret-${n}.pdf`, createdBy: new mongoose.Types.ObjectId(), emailError: "smtp-secret", ...over });
  };

  describe("creating a case", () => {
    test("returns 201 with exactly the known fields and starts as submitted", async () => {
      const res = await send("POST", "/cases", form());
      assert.equal(res.status, 201, res.text);
      assert.deepEqual(keys(res.body), [...CASE_FIELDS].sort());
      assert.match(res.body.caseNumber, /^HC-\d{4}-\d{6}$/);
      assert.equal(res.body.status, "submitted");
      assert.deepEqual(res.body.patient, form().patient);
      assert.deepEqual(res.body.location, form().location);
      assert.deepEqual(res.body.attachments, [{ name: "a.pdf", key: "uploads/a.pdf", type: "application/pdf", size: "10 KB" }]);
      assert.deepEqual([res.body.amountCents, res.body.currency, res.body.hasInvoice, res.body.videoLink, res.body.assignedDoctorName], [null, "usd", false, "", ""]);
      assert.deepEqual(res.body.statusHistory.map((h) => [h.status, keys(h)]), [["submitted", ["at", "status"]]]);
      assert.deepEqual(res.body.messages.map((m) => [m.authorRole, m.body]), [["system", "Case submitted."]]);
    });

    test("the three service types are accepted and nothing else", async () => {
      for (const serviceType of ["teleconsultation", "house-call", "in-clinic"]) {
        assert.equal((await send("POST", "/cases", form({ serviceType }))).status, 201, serviceType);
      }
      for (const serviceType of ["", undefined, "surgery", { $ne: "" }]) {
        const res = await send("POST", "/cases", form({ serviceType }));
        assert.deepEqual([res.status, res.body.msg], [400, "A valid service type is required."]);
      }
    });

    test("patient name, complaint and country are required", async () => {
      for (const [over, msg] of [
        [{ patient: { ...form().patient, name: "  " } }, "Patient name is required."],
        [{ patient: { ...form().patient, complaint: "" } }, "A chief complaint / reason for the case is required."],
        [{ location: { ...form().location, country: "" } }, "Patient country is required."],
      ]) {
        const res = await send("POST", "/cases", form(over));
        assert.deepEqual([res.status, res.body.msg], [400, msg]);
      }
      assert.equal(await PartnerCase.countDocuments({}), 0);
    });

    test("admin-only fields sent by a partner are ignored", async () => {
      const res = await send("POST", "/cases", form({
        partner: String(b.partner._id), status: "invoiced", amountCents: 1, currency: "eur", videoLink: "https://evil.example",
        adminNotes: "x", assignedDoctor: String(new mongoose.Types.ObjectId()), invoice: String(new mongoose.Types.ObjectId()), source: "white-label",
      }));
      assert.equal(res.status, 201);
      const doc = await PartnerCase.findById(res.body._id).lean();
      assert.equal(String(doc.partner), String(a.partner._id));
      assert.deepEqual([doc.status, doc.amountCents, doc.currency, doc.videoLink, doc.adminNotes, doc.assignedDoctor, doc.invoice, doc.source],
        ["submitted", null, "usd", "", "", null, null, undefined]);
    });

    test("unknown urgency becomes routine; badly written dates and times become empty", async () => {
      const res = await send("POST", "/cases", form({ urgency: "now", preferredDate: "30/12/2026", preferredTime: "9am" }));
      assert.deepEqual([res.body.urgency, res.body.preferredDate, res.body.preferredTime], ["routine", "", ""]);
    });
  });

  describe("list and dashboard", () => {
    test("without page or limit it is a plain array, newest first", async () => {
      const first = await stored(), second = await stored();
      const res = await get("/cases");
      assert.ok(Array.isArray(res.body));
      assert.deepEqual(res.body.map((c) => c.caseNumber), [second.caseNumber, first.caseNumber]);
      assert.deepEqual(keys(res.body[0]), [...CASE_FIELDS].sort());
    });

    test("with page or limit it is an envelope", async () => {
      for (let i = 0; i < 3; i += 1) await stored();
      const { items, ...rest } = (await get("/cases?page=2&limit=2")).body;
      assert.equal(items.length, 1);
      assert.deepEqual(rest, { total: 3, page: 2, limit: 2, pages: 2 });
      const wide = (await get("/cases?limit=9999&page=-4")).body;
      assert.deepEqual([wide.page, wide.limit], [1, 100]);
    });

    test("filters by status and urgency, searches number and patient name, and treats symbols as text", async () => {
      await stored({ patient: { name: "Zoe (Test)" }, urgency: "urgent" });
      const done = await stored({ status: "completed" });
      const count = async (query) => (await get(`/cases?${query}`)).body.length;
      assert.equal(await count("status=completed"), 1);
      assert.equal(await count("urgency=urgent"), 1);
      assert.equal(await count("status=nonsense"), 2, "an unknown status is ignored");
      assert.equal(await count(`q=${encodeURIComponent("zoe (")}`), 1);
      assert.equal(await count(`q=${done.caseNumber.toLowerCase()}`), 1);
      assert.equal(await count("q=.*"), 0);
    });

    test("the dashboard counts only this company", async () => {
      await stored();
      await stored({ status: "in-progress" });
      await stored({ status: "invoiced", amountCents: 1500 });
      await stored({ status: "cancelled" });
      await stored({ status: "completed", amountCents: 9999 }, b);
      assert.deepEqual((await get("/dashboard")).body, { total: 4, active: 2, completed: 1, billedCents: 1500 });
    });
  });

  test("another company's case is 404 on every route, and is not changed", async () => {
    const other = await stored({ attachments: [{ name: "x", key: "uploads/x.pdf" }] }, b);
    const id = other._id;
    for (const [method, path, body] of [
      ["GET", `/cases/${id}`], ["PATCH", `/cases/${id}/cancel`], ["POST", `/cases/${id}/messages`, { body: "hi" }],
      ["GET", `/cases/${id}/attachments/access-url?key=uploads/x.pdf`], ["GET", "/cases/not-an-id"],
    ]) assert.equal((await send(method, path, body)).status, 404, `${method} ${path}`);
    assert.deepEqual((await get("/cases")).body, []);
    const after = await PartnerCase.findById(id).lean();
    assert.deepEqual([after.status, after.messages.length], ["submitted", 0]);
  });

  test("no login is 401 and an admin login does not open the partner routes", async () => {
    const admin = await api.staff("admin");
    for (const path of ["/dashboard", "/cases", "/invoices"]) {
      assert.equal((await api.call("GET", `/api/partner${path}`)).status, 401);
      assert.equal((await api.call("GET", `/api/partner${path}`, { token: admin })).status, 401);
    }
  });

  test("cancel works only while the case is submitted", async () => {
    const res = await send("PATCH", `/cases/${(await stored())._id}/cancel`);
    assert.deepEqual([res.status, res.body.status], [200, "cancelled"]);
    for (const status of ["assigned", "in-progress", "completed", "invoiced", "cancelled"]) {
      const doc = await stored({ status });
      assert.equal((await send("PATCH", `/cases/${doc._id}/cancel`)).status, 409, status);
      assert.equal((await PartnerCase.findById(doc._id)).status, status);
    }
  });

  test("a message needs text and is saved under the partner's name", async () => {
    const { _id } = await stored({ status: "completed" });
    assert.equal((await send("POST", `/cases/${_id}/messages`, { body: "  " })).status, 400);
    const res = await send("POST", `/cases/${_id}/messages`, { body: "Hello" });
    assert.equal(res.status, 201);
    const { body, authorName, authorRole } = res.body.messages.at(-1);
    assert.deepEqual([body, authorName, authorRole], ["Hello", "Partner PC-A", "partner"]);
  });

  test("a file link is given only for a file saved on the case", async () => {
    const { _id } = await stored({ attachments: [{ name: "a", key: "uploads/a.pdf" }] });
    const link = (key) => get(`/cases/${_id}/attachments/access-url?key=${encodeURIComponent(key)}`);
    const res = await link("uploads/a.pdf");
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(keys(res.body), ["expiresAt", "url"]);
    assert.match(res.body.url, /uploads\/a\.pdf/);
    assert.equal((await link("uploads/other.pdf")).status, 404);
    assert.equal((await link("")).status, 400);
  });

  test("private fields never reach the partner, and staff are shown as Humancare Support", async () => {
    const doc = await stored({
      adminNotes: "SECRET-NOTE", assignedBy: { name: "SECRET-STAFF", at: new Date() }, externalId: "SECRET-EXT",
      messages: [{ body: "Hi", authorName: "SECRET-STAFF", authorRole: "admin" }], statusHistory: [{ status: "submitted", byName: "SECRET-STAFF", byRole: "admin" }],
    });
    for (const path of [`/cases/${doc._id}`, "/cases", "/cases?page=1"]) {
      const res = await get(path);
      assert.equal(res.status, 200);
      assert.ok(!res.text.includes("SECRET"), path);
    }
    assert.equal((await get(`/cases/${doc._id}`)).body.messages[0].authorName, "Humancare Support");
  });

  test("an old case with a pasted video link shows it, for a teleconsultation only", async () => {
    const videoLink = "https://meet.example/old";
    assert.equal((await get(`/cases/${(await stored({ status: "assigned", videoLink }))._id}`)).body.videoLink, videoLink);
    assert.equal((await get(`/cases/${(await stored({ serviceType: "house-call", videoLink }))._id}`)).body.videoLink, "");
  });

  test("old finished cases with no report, bill, price or doctor still open", async () => {
    for (const status of ["completed", "invoiced"]) {
      const { insertedId } = await PartnerCase.collection.insertOne({ caseNumber: `HC-OLD-${status}`, partner: a.partner._id, serviceType: "in-clinic", status, patient: { name: "Old" } });
      const res = await get(`/cases/${insertedId}`);
      assert.equal(res.status, 200, res.text);
      assert.deepEqual([res.body.status, res.body.amountCents, res.body.hasInvoice, res.body.assignedDoctorName, res.body.messages], [status, null, false, "", []]);
    }
    assert.equal((await get("/cases")).body.length, 2);
  });

  describe("invoices", () => {
    test("lists only this company's invoices, without internal fields", async () => {
      const mine = await invoice();
      await invoice({}, b);
      const res = await get("/invoices");
      assert.deepEqual(res.body.map((i) => i.invoiceNumber), [mine.invoiceNumber]);
      // `items` is absent here: it is sent only for an itemised invoice.
      assert.deepEqual(keys(res.body[0]), ["_id", "amountCents", "createdAt", "currency", "description", "dueDate", "invoiceNumber", "paidAt", "status"]);
      assert.ok(!/secret|pdfKey|createdBy|clientEmail/.test(res.text));
    });

    test("an invoice marked paid is shown as paid", async () => {
      const paidAt = new Date("2026-12-01T00:00:00Z");
      await invoice({ status: "paid", paidAt });
      const [row] = (await get("/invoices")).body;
      assert.deepEqual([row.status, row.paidAt], ["paid", paidAt.toISOString()]);
    });

    test("downloads its own invoice; another company's is 404", async () => {
      const mine = await invoice(), other = await invoice({}, b);
      const res = await get(`/invoices/${mine._id}/download`);
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(keys(res.body), ["expiresAt", "invoiceNumber", "url"]);
      for (const id of [other._id, "bad-id"]) assert.equal((await get(`/invoices/${id}/download`)).status, 404);
    });
  });

  test("an inactive company is refused", async () => {
    const closed = await api.company("PC-C", { status: "inactive" });
    assert.equal((await get("/cases", closed)).status, 403);
  });
});
