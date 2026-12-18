// Company dashboard cases: ownership, DTO shape, filters, pagination limits.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-test-secret-1234";

const Partner = require("../models/Partner");
const PartnerCase = require("../models/PartnerCase");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const CompanyUser = require("../models/WhiteLabelCompanyUser");
const Audit = require("../models/WhiteLabelCompanyAudit");

const PASSWORD = "Passw0rd!x";
const H = { "content-type": "application/json", "x-client": "wl-company" };
let mongod, server, base, n = 0, A, B, jarA, jarB, caseA, caseB, caseStd;

async function get(path, jar) {
  const cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
  const res = await fetch(`${base}/api/white-label-company${path}`, { headers: { ...H, cookie } });
  let body = null; try { body = await res.json(); } catch { /* empty */ }
  return { status: res.status, body };
}
async function signIn(email) {
  const res = await fetch(`${base}/api/white-label-company/v1/auth/login`, { method: "POST", headers: H, body: JSON.stringify({ email, password: PASSWORD }) });
  const jar = {};
  for (const l of res.headers.getSetCookie()) { const [p] = l.split(";"); const i = p.indexOf("="); jar[p.slice(0, i)] = p.slice(i + 1); }
  assert.equal(res.status, 200);
  return jar;
}
const company = (extra = {}) => { n += 1; return Partner.create({ partnerCode: `WLK-${n}`, companyName: `Co ${n}`, slug: `wlk-${n}`, status: "active", kind: "white-label", createdBy: new mongoose.Types.ObjectId(), ...extra }); };
const person = async (p) => { n += 1; return CompanyUser.create({ partner: p._id, name: "Pat", email: `u${n}@example.com`, passwordHash: await bcrypt.hash(PASSWORD, 10), status: "active" }); };
const makeCase = (p, extra = {}) => { n += 1; return PartnerCase.create({
  caseNumber: `CN-${n}`, partner: p._id, submittedBy: new mongoose.Types.ObjectId(), serviceType: "teleconsultation", source: "white-label",
  externalId: `EXT-${n}`, policyNumber: `POL-${n}`, patient: { name: `Patient ${n}`, dob: "1990-01-01", gender: "Female", phone: "+1555", policyId: "P", complaint: "SECRET COMPLAINT" },
  messages: [{ body: "SECRET MESSAGE", authorRole: "admin" }], adminNotes: "SECRET NOTE", videoLink: "https://secret.example/room", amountCents: 9999,
  location: { address: "SECRET STREET" }, statusHistory: [{ status: "submitted", byName: "SECRET ADMIN", byRole: "admin" }], ...extra }); };

describe("white label company cases", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express(); app.use(express.json()); app.use(cookieParser());
    app.use("/api/white-label-company", require("../routes/whiteLabelCompany"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
    A = await company(); B = await company(); const std = await company({ kind: "standard" });
    jarA = await signIn((await person(A)).email); jarB = await signIn((await person(B)).email);
    caseA = await makeCase(A); caseB = await makeCase(B);
    caseStd = await makeCase(A, { source: "partner-portal" });   // same company, not a white label booking
    await makeCase(std);
  });
  after(async () => { server.close(); await mongoose.disconnect(); await mongod.stop(); });

  test("a company sees only its own white label cases", async () => {
    const r = await get("/v1/cases", jarA);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.items.map((i) => i.id), [String(caseA._id)]);
    assert.equal(r.body.total, 1);
    assert.deepEqual((await get("/v1/cases", jarB)).body.items.map((i) => i.id), [String(caseB._id)]);
  });

  test("detail: foreign, partner-portal, malformed and unknown ids all answer 404", async () => {
    assert.equal((await get(`/v1/cases/${caseA._id}`, jarA)).status, 200);
    for (const id of [caseB._id, caseStd._id, new mongoose.Types.ObjectId(), "not-an-id", "%7B%22%24ne%22%3Anull%7D"]) {
      assert.equal((await get(`/v1/cases/${id}`, jarA)).status, 404, String(id));
    }
  });

  test("the response never contains private fields", async () => {
    const list = JSON.stringify((await get("/v1/cases", jarA)).body);
    const detail = JSON.stringify((await get(`/v1/cases/${caseA._id}`, jarA)).body);
    for (const text of [list, detail]) {
      for (const secret of ["SECRET", "1990-01-01", "+1555", "9999", "videoLink", "adminNotes", "messages", "complaint", "attachments", "invoice", "dob"]) assert.equal(text.includes(secret), false, secret);
    }
    const c = (await get(`/v1/cases/${caseA._id}`, jarA)).body.case;
    assert.equal(c.patientName, caseA.patient.name); assert.equal(c.reference, caseA.externalId); assert.equal(c.policyNumber, caseA.policyNumber);
    assert.deepEqual(Object.keys(c.timeline[0]).sort(), ["at", "status"]);
  });

  test("doctor name and appointment time come from the linked appointment", async () => {
    const doc = await Doctor.collection.insertOne({ name: "Dr Who", email: "d@example.com" });
    const appt = await Appointment.collection.insertOne({ doctorId: doc.insertedId, specialty: "GP", date: "2026-12-20", time: "10:00" });
    const c = await makeCase(A, { linkedAppointment: appt.insertedId });
    const d = (await get(`/v1/cases/${c._id}`, jarA)).body.case;
    assert.deepEqual(d.doctor, { name: "Dr Who", specialty: "GP" });
    assert.deepEqual(d.scheduled, { date: "2026-12-20", time: "10:00" });
    await PartnerCase.deleteOne({ _id: c._id });
  });

  test("filters: status, visit type, dates, search; bad values are 400", async () => {
    const x = await makeCase(A, { status: "completed", serviceType: "house-call", patient: { name: "Zed Quill" } });
    assert.deepEqual((await get("/v1/cases?status=completed", jarA)).body.items.map((i) => i.id), [String(x._id)]);
    assert.deepEqual((await get("/v1/cases?visitType=house-call", jarA)).body.items.map((i) => i.id), [String(x._id)]);
    assert.deepEqual((await get("/v1/cases?q=quill", jarA)).body.items.map((i) => i.id), [String(x._id)]);
    assert.equal((await get("/v1/cases?from=2000-01-01&to=2000-01-02", jarA)).body.total, 0);
    assert.equal((await get("/v1/cases?q=.*", jarA)).body.total, 0); // regex characters are literal
    for (const bad of ["status=bogus", "visitType=x", "from=yesterday", "to=2026-02-30", "from=2026-02-02&to=2026-02-01", "page=0", "page=1001", "limit=51", "limit=0", "limit=abc", "status=a&status=b", `q=${"a".repeat(61)}`]) {
      assert.equal((await get(`/v1/cases?${bad}`, jarA)).status, 400, bad);
    }
    // An operator object in place of text is either refused or ignored, never run as a query.
    const op = await get("/v1/cases?q[$ne]=1&status[$ne]=x", jarA);
    assert.ok(op.status === 400 || (op.status === 200 && op.body.total === 2));
    await PartnerCase.deleteOne({ _id: x._id });
  });

  test("pagination: default 20, max 50, newest first, totals", async () => {
    const co = await company(); const jar = await signIn((await person(co)).email);
    for (let i = 0; i < 25; i++) await makeCase(co);
    const p1 = (await get("/v1/cases", jar)).body;
    assert.equal(p1.items.length, 20); assert.equal(p1.total, 25); assert.equal(p1.pages, 2);
    const p2 = (await get("/v1/cases?page=2", jar)).body;
    assert.equal(p2.items.length, 5);
    assert.equal(new Set([...p1.items, ...p2.items].map((i) => i.id)).size, 25);
    assert.ok(p1.items[0].createdAt >= p1.items[19].createdAt);
    assert.equal((await get("/v1/cases?limit=50", jar)).body.items.length, 25);
    assert.equal((await get("/v1/cases?page=3", jar)).body.items.length, 0);
  });

  test("summary counts own cases by status", async () => {
    const r = await get("/v1/summary", jarB);
    assert.equal(r.body.total, 1); assert.equal(r.body.byStatus.submitted, 1); assert.equal(r.body.byStatus.completed, 0);
  });

  test("no sign-in: 401; viewing a case is audited", async () => {
    assert.equal((await get("/v1/cases", {})).status, 401);
    assert.equal((await get(`/v1/cases/${caseA._id}`, {})).status, 401);
    await get(`/v1/cases/${caseA._id}`, jarA);
    assert.ok(await Audit.findOne({ event: "case_viewed", caseId: caseA._id }));
  });
});
