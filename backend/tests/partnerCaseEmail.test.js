// The "new case" email to the admins: when it is sent, to whom, once, and without health details.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { startPartnerApi } = require("./helpers/partnerApi");

const mailer = require("../utils/sendEmail");
let sent = [], fail = false;
mailer.sendBookingNotificationEmail = async (to, payload) => { sent.push({ to, payload }); if (fail) throw new Error("mail server is down"); };
const { emailAdminsPartnerCase } = require("../utils/partnerCaseEmail");
const PartnerCase = require("../models/PartnerCase");
let api, A, admin, n = 0;

before(async () => {
  api = await startPartnerApi();
  A = await api.company("AAA");
  admin = await api.staff("admin");
  await api.staff("superadmin");
  await api.staff("paymentadmin").catch(() => {});
});
after(() => api.stop());
beforeEach(() => { sent = []; fail = false; process.env.PARTNER_CASE_ADMIN_EMAIL = "true"; process.env.PARTNER_PORTAL_V2 = "true"; });

const oldForm = { serviceType: "house-call", urgency: "urgent", patient: { name: "Asha Private", complaint: "SECRET fever", phone: "+91 98200" }, location: { country: "India" } };
const newForm = () => ({ requestId: `email-request-0000${n += 1}`, name: "Asha Private", gender: "Female", dob: "1990-05-04", phone: "+91 98200 00000", email: "asha@x.example", language: "Hindi", service: "second-opinion", problem: "SECRET fever", urgency: "emergency", country: "IN", state: "Goa", zone: "Asia/Kolkata", files: [], agree: true });
const settle = async (count) => { for (let i = 0; i < 40 && sent.length < count; i += 1) await new Promise((r) => setTimeout(r, 25)); await new Promise((r) => setTimeout(r, 100)); };

test("old and new form: every admin gets one email, with no patient or health details", async () => {
  const old = await api.call("POST", "/api/partner/cases", { token: A.token, body: oldForm });
  assert.equal(old.status, 201);
  await settle(2);
  const body = newForm();
  const made = await api.call("POST", "/api/partner/portal/cases", { token: A.token, body });
  assert.equal(made.status, 201);
  await settle(4);
  assert.equal(sent.length, 4);
  assert.equal(new Set(sent.slice(2).map((m) => m.to)).size, 2);
  const text = JSON.stringify(sent);
  for (const word of ["Asha", "SECRET", "98200", "x.example/asha", "India"]) assert.ok(!text.includes(word), word);
  const { payload } = sent[2];
  assert.deepEqual(payload.rows, [["Case number", made.body.no], ["Partner", "Co AAA"], ["Service", "Second opinion"], ["Urgency", "Emergency"]]);
  assert.ok(payload.ctaUrl.endsWith(`/admin-dashboard/partner-cases/${made.body.id}`));
  // The same request again, and the same call again: nothing more.
  assert.equal((await api.call("POST", "/api/partner/portal/cases", { token: A.token, body })).status, 200);
  const doc = await PartnerCase.findById(made.body.id);
  await Promise.all([emailAdminsPartnerCase({ partnerCase: doc }), emailAdminsPartnerCase({ partnerCase: doc })]);
  await settle(5);
  assert.equal(sent.length, 4);
});

test("no email when the switch is off, for a case our team added, or for white label", async () => {
  const mine = await api.call("POST", "/api/admin/partner-cases/portal/cases", { token: admin, body: { ...newForm(), partner: String(A.partner._id) } });
  assert.equal(mine.status, 201);
  const wl = await PartnerCase.create({ caseNumber: "HC-WL-9", partner: A.partner._id, submittedBy: A.user._id, source: "white-label", serviceType: "teleconsultation", patient: { name: "W" } });
  await emailAdminsPartnerCase({ partnerCase: wl });
  process.env.PARTNER_CASE_ADMIN_EMAIL = "";
  await api.call("POST", "/api/partner/cases", { token: A.token, body: oldForm });
  await settle(1);
  assert.equal(sent.length, 0);
});

test("a mail server that is down does not hurt the case", async () => {
  fail = true;
  const r = await api.call("POST", "/api/partner/portal/cases", { token: A.token, body: newForm() });
  assert.equal(r.status, 201);
  await settle(2);
  assert.equal(sent.length, 2); // it still tried the second admin
});
