// The emails to the doctor of a partner case, and the page with the reports that the team shared with that doctor.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { startPartnerApi } = require("./helpers/partnerApi");

const mailer = require("../utils/sendEmail");
let sent = [], fail = false;
mailer.sendBookingNotificationEmail = async (to, payload) => { sent.push({ to, payload }); if (fail) throw new Error("mail server is down"); };
const { signAccessToken } = require("../middleware/verifyToken");
const { _internals } = require("../utils/partnerCaseDoctorEmail");
let api, A, admin, PartnerCase, n = 0;
const D = {};
const HOUR = 36e5;

before(async () => {
  api = await startPartnerApi();
  PartnerCase = require("../models/PartnerCase");
  const Doctor = require("../models/Doctor"), Enrollment = require("../models/Enrollment"), Session = require("../models/Session");
  require("../utils/uploadStorage").getUploadBuffer = async (key) => Buffer.from(`bytes of ${key}`);
  A = await api.company("AAA");
  admin = await api.staff("admin");
  for (const [k, name, email] of [["rao", "Anita Rao", "rao@doctors.example"], ["wei", "Dr. Li Wei", "wei@doctors.example"], ["none", "Dr. No Email", ""]]) {
    const { insertedId } = await Doctor.collection.insertOne({ name, ...(email ? { email } : {}) });
    await Enrollment.collection.insertOne({ doctorId: insertedId, approvalStatus: "approved", specialization: "General medicine", email });
    const session = await Session.create({ userId: String(insertedId), role: "doctor", expiresAt: new Date(Date.now() + HOUR) });
    D[k] = { id: String(insertedId), token: signAccessToken({ _id: insertedId, role: "doctor" }, session._id) };
  }
});
after(() => api.stop());
beforeEach(() => { sent = []; fail = false; process.env.PARTNER_CASE_DOCTOR_EMAIL = "true"; process.env.PARTNER_PORTAL_V2 = "true"; });

const settle = async (count) => { for (let i = 0; i < 60 && sent.length < count; i += 1) await new Promise((r) => setTimeout(r, 20)); await new Promise((r) => setTimeout(r, 120)); assert.equal(sent.length, count, JSON.stringify(sent.map((m) => [m.to, m.payload.subject]))); };
const press = (side, id, action, data) => api.call("POST", `${side === "team" ? "/api/admin/partner-cases" : "/api/partner"}/portal/cases/${id}/act`, { token: side === "team" ? admin : A.token, body: { action, data } });
const ok = async (...x) => { const r = await press(...x); assert.equal(r.status, 200, `${x[2]}: ${r.text}`); return r.body; };
const file = (name) => ({ key: `partner-cases/${A.partner._id}/${name}`, name });
const add = async (extra = {}) => {
  const r = await api.call("POST", "/api/partner/portal/cases", { token: A.token, body: { requestId: `doctor-email-0000${n += 1}`, name: "Asha Patel", gender: "Female", dob: "1990-05-04", phone: "+91 98200 00000", email: "asha@x.example", language: "Hindi", service: "house-call", problem: "High fever since Monday", urgency: "urgent", country: "IN", state: "Goa", city: "Panaji", address: "Palm Grove Hotel, room 12", policy: "POL-778", zone: "Asia/Kolkata", ref: "CLM-1", files: [file("Asha-Patel-scan.pdf"), file("Asha-Patel-gop.pdf")], agree: true, ...extra } });
  assert.equal(r.status, 201, r.text);
  return (await api.call("GET", `/api/admin/partner-cases/portal/cases/${r.body.id}`, { token: admin })).body;
};
const at = Date.UTC(2031, 0, 30, 10, 30); // 16:00 in India
const offer = (who, extra) => ({ doctorId: who ? D[who].id : "", doctor: who ? "" : "Dr. Typed Name", at, fee: 9100, cost: 5700, note: "NOTE-FOR-PARTNER", share: [], ...extra });
const open = (id, who, path = "") => api.call("GET", `/api/partner/doctor/cases/${id}${path}`, { token: D[who]?.token || who });

test("the first email: what the doctor needs, and nothing that says who the patient is or what it costs", async () => {
  const c = await add({ problem: "Asha has high fever since 12/12/2030, call +91 98200-00000 or asha@x.example. Born 4 May 1990 (04/05/1990), POL-778, at Palm Grove Hotel" });
  await ok("team", c.id, "offer", offer("rao", { share: [c.docs[0].id] }));
  await settle(1);
  const { to, payload } = sent[0], rows = Object.fromEntries(payload.rows);
  assert.equal(to, "rao@doctors.example");
  assert.equal(payload.greeting, "Hello Dr. Anita Rao,");
  assert.match(payload.intro, /not confirmed until the partner approves/);
  assert.equal(rows["Case number"], c.no);
  assert.equal(rows.Service, "House call");
  assert.equal(rows.Urgency, "Urgent");
  assert.match(rows.Visit, /^Thursday,? 30 January 2031, 16:00 \(Kolkata time, GMT\+5:30\)$/);
  assert.equal(rows["City or state"], "Panaji");
  assert.match(rows["What is wrong"], /high fever since 12\/12\/2030/);
  assert.equal(rows["Shared reports"], "Report 1");
  assert.ok(payload.ctaUrl.endsWith(`/partner-dashboard/shared-reports/${c.id}`));
  assert.ok(!payload.attachments);
  const text = JSON.stringify(payload);
  for (const word of ["Asha", "Patel", "98200", "asha@", "1990", "Palm Grove", "POL-778", "CLM-1", "91.00", "$91", "9100", "5700", "NOTE-FOR", ".pdf", "Co AAA"]) assert.ok(!text.includes(word), word);
  assert.ok(!payload.subject.includes("fever"));
  // The partner sees nothing of this.
  const mine = await api.call("GET", `/api/partner/portal/cases/${c.id}`, { token: A.token });
  for (const word of ["share", "told", "doctorEmail", "languages"]) assert.ok(!mine.text.includes(`"${word}"`), word);
});

test("short names are taken out, and normal words stay", () => {
  const cut = (text, c) => _internals.withoutPatient(text, { patient: {}, location: {}, ...c });
  assert.equal(cut("No medicine was given", { patient: { name: "No name given" } }), "No medicine was given"); // a case without a name
  assert.equal(cut("Li has an infection of the limb", { patient: { name: "Li An" } }), "[removed] has an infection of the limb");
  assert.equal(cut("BP 120/80, pulse 90, 500 mg twice", { patient: { name: "Bo", dob: "1980-01-09", phone: "+1 555 010 9999" } }), "BP 120/80, pulse 90, 500 mg twice");
});

test("confirmed, a new time and cancelled: one email each, also when the button is pressed twice", async () => {
  const c = await add();
  const twice = await Promise.all([1, 2].map(() => press("team", c.id, "offer", offer("rao"))));
  assert.deepEqual(twice.map((r) => r.status), [200, 200]);
  await settle(1);
  const o = (await ok("team", c.id, "note", { text: "x" })).offer;
  await ok("partner", c.id, "approve", { offer: o.id, limit: 9100 });
  await settle(1); // approved is not confirmed yet
  const opens = await Promise.all([1, 2].map(() => press("team", c.id, "open", {})));
  assert.deepEqual(opens.map((r) => r.status).sort(), [200, 409]);
  await settle(2);
  assert.match(sent[1].payload.intro, /This visit is confirmed/);
  // Only the price or our cost: the doctor is not written to, and not told twice that the visit is confirmed.
  await ok("team", c.id, "offer", offer("rao", { cost: 5000 }));
  await ok("team", c.id, "open", {});
  await settle(2);
  // Another time inside the approved price: nobody has to approve again, and the email says so.
  await ok("team", c.id, "offer", offer("rao", { at: at + HOUR }));
  await settle(3);
  assert.match(sent[2].payload.subject, /new time/);
  assert.ok(!/partner approves/.test(sent[2].payload.intro));
  const cancels = await Promise.all([1, 2].map(() => press("partner", c.id, "cancel", { text: "Asha flew home" })));
  assert.deepEqual(cancels.map((r) => r.status).sort(), [200, 409]);
  await settle(4);
  assert.match(sent[3].payload.subject, /cancelled/);
  const text = JSON.stringify(sent[3].payload);
  for (const word of ["fever", "flew", "Asha", "Panaji", "shared-reports"]) assert.ok(!text.includes(word), word);
});

test("changing the doctor writes to both, and the first one can no longer open anything", async () => {
  const c = await add();
  await ok("team", c.id, "offer", offer("rao", { share: c.docs.map((d) => d.id) }));
  await settle(1);
  const seen = await open(c.id, "rao");
  assert.equal(seen.status, 200, seen.text);
  assert.deepEqual(seen.body.files.map((f) => f.name), ["Report 1", "Report 2"]);
  for (const word of ["Asha", ".pdf", "partner-cases", "9100", "5700"]) assert.ok(!seen.text.includes(word), word);
  const pdf = await open(c.id, "rao", `/files/${seen.body.files[1].id}`);
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("content-disposition"), 'attachment; filename="Report 2.pdf"');
  assert.match(pdf.text, /^bytes of partner-cases/);
  // Another doctor, another role, nobody.
  assert.equal((await open(c.id, "wei")).status, 404);
  assert.equal((await open(c.id, "wei", `/files/${seen.body.files[0].id}`)).status, 404);
  for (const token of [A.token, admin, ""]) assert.equal((await open(c.id, token)).status, 401);

  await ok("team", c.id, "offer", offer("wei"));
  await settle(3);
  assert.deepEqual(sent.slice(1).map((m) => m.to), ["rao@doctors.example", "wei@doctors.example"]);
  assert.match(sent[1].payload.subject, /another doctor/);
  assert.equal(Object.fromEntries(sent[2].payload.rows)["Shared reports"], "None yet");
  assert.equal((await open(c.id, "rao")).status, 404);
  assert.equal((await open(c.id, "rao", `/files/${seen.body.files[0].id}`)).status, 404);
  assert.deepEqual((await open(c.id, "wei")).body.files, []); // nothing is shared until the admin ticks it

  // Another file later: no new offer, no email, and the same link shows it.
  const t = await ok("team", c.id, "offer", offer("wei", { share: [c.docs[1].id] }));
  assert.equal(t.stage, "offer");
  await settle(3);
  const now = (await open(c.id, "wei")).body.files;
  assert.equal(now.length, 1);
  await ok("team", c.id, "removeDoc", { id: c.docs[1].id });
  assert.equal((await open(c.id, "wei", `/files/${now[0].id}`)).status, 404);
  assert.equal((await press("team", c.id, "offer", offer("wei", { share: ["nope"] }))).status, 400);

  await ok("partner", c.id, "cancel", { text: "Flew home" });
  assert.equal((await open(c.id, "wei")).status, 404);
  await settle(4);
});

test("the partner asks for another option: the links stop, and the next doctor is a change", async () => {
  const c = await add();
  const t = await ok("team", c.id, "offer", offer("rao", { share: [c.docs[0].id] }));
  await ok("partner", c.id, "again", { offer: t.offer.id, text: "Another doctor" });
  assert.equal((await open(c.id, "rao")).status, 404);
  await ok("team", c.id, "offer", offer("wei"));
  await settle(3);
  assert.deepEqual(sent.map((m) => m.to), ["rao@doctors.example", "rao@doctors.example", "wei@doctors.example"]);
});

test("a typed doctor or one without an email: nothing is sent, and the team is told", async () => {
  const c = await add();
  assert.equal((await ok("team", c.id, "offer", offer("", { share: [c.docs[0].id] }))).doctorEmail, "none");
  assert.deepEqual((await PartnerCase.findById(c.id).lean()).portal.offer.share, []); // a typed doctor has no login
  assert.equal((await ok("team", c.id, "offer", offer("none"))).doctorEmail, "none");
  await ok("partner", c.id, "cancel", { text: "Flew home" });
  await settle(0);
});

test("a failed email never stops the action, and the team sees it", async () => {
  fail = true;
  const c = await add();
  const t = await ok("team", c.id, "offer", offer("rao"));
  assert.equal(t.stage, "offer");
  await settle(1);
  const now = (await api.call("GET", `/api/admin/partner-cases/portal/cases/${c.id}`, { token: admin })).body;
  assert.equal(now.doctorEmail, "failed");
  fail = false;
  await ok("partner", c.id, "approve", { offer: t.offer.id, limit: 9100 });
  await ok("team", c.id, "open", {});
  await settle(2);
});

test("switched off, no email is sent and nothing is written for it", async () => {
  process.env.PARTNER_CASE_DOCTOR_EMAIL = "";
  const c = await add();
  const t = await ok("team", c.id, "offer", offer("rao"));
  assert.equal(t.doctorEmail, "");
  await ok("team", c.id, "cancel", { text: "Flew home" });
  await settle(0);
  assert.equal((await PartnerCase.findById(c.id).lean()).portal.told, undefined);
  process.env.PARTNER_PORTAL_V2 = "";
  assert.equal((await open(c.id, "rao")).status, 404);
});
