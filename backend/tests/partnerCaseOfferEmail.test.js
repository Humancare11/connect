// The email to the partner with the price to approve: when it is sent, to whom, and what is never in it.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { startPartnerApi } = require("./helpers/partnerApi");

const mailer = require("../utils/sendEmail");
let sent = [], fail = false;
mailer.sendBookingNotificationEmail = async (to, payload) => { sent.push({ to, payload }); if (fail) throw new Error("mail server is down"); };
let api, A, B, admin, User, Partner, n = 0;
const HOUR = 36e5, at = Date.UTC(2031, 0, 30, 10, 30); // 16:00 in India

before(async () => {
  api = await startPartnerApi();
  User = require("../models/User"); Partner = require("../models/Partner");
  A = await api.company("AAA", { contactEmail: "office@aaa.example" });
  B = await api.company("BBB", { contactEmail: "office@bbb.example" });
  admin = await api.staff("admin");
});
after(() => api.stop());
beforeEach(() => { sent = []; fail = false; process.env.PARTNER_CASE_OFFER_EMAIL = "true"; process.env.PARTNER_PORTAL_V2 = "true"; delete process.env.PARTNER_CASE_DOCTOR_EMAIL; });

const settle = async (count) => { for (let i = 0; i < 60 && sent.length < count; i += 1) await new Promise((r) => setTimeout(r, 20)); await new Promise((r) => setTimeout(r, 120)); assert.equal(sent.length, count, JSON.stringify(sent.map((m) => [m.to, m.payload.subject]))); };
const press = (side, id, action, data) => api.call("POST", `${side === "team" ? "/api/admin/partner-cases" : "/api/partner"}/portal/cases/${id}/act`, { token: side === "team" ? admin : A.token, body: { action, data } });
const ok = async (...x) => { const r = await press(...x); assert.equal(r.status, 200, `${x[2]}: ${r.text}`); return r.body; };
const add = async (side = "partner", partner = A) => {
  const team = side === "team";
  const r = await api.call("POST", `${team ? "/api/admin/partner-cases" : "/api/partner"}/portal/cases`, { token: team ? admin : partner.token, body: { requestId: `offer-email-00000${n += 1}`, ...(team ? { partner: String(partner.partner._id) } : {}), name: "Asha Patel", gender: "Female", dob: "1990-05-04", phone: "+91 98200 00000", email: "asha@x.example", language: "Hindi", service: "house-call", problem: "High fever since Monday", urgency: "urgent", country: "IN", state: "Goa", city: "Panaji", address: "Palm Grove Hotel, room 12", policy: "POL-778", zone: "Asia/Kolkata", ref: "CLM-1", files: [] } });
  assert.equal(r.status, 201, r.text);
  return r.body;
};
const offer = (extra) => ({ doctor: "Dr. Typed Name", at, fee: 9100, cost: 5700, note: "NOTE-FOR-PARTNER", share: [], ...extra });

test("one email to the login that sent the case, without the patient, our cost or any note", async () => {
  const c = await add();
  await ok("team", c.id, "note", { text: "TEAM-NOTE" });
  const twice = await Promise.all([1, 2].map(() => press("team", c.id, "offer", offer())));
  assert.deepEqual(twice.map((r) => r.status), [200, 200]);
  await settle(1);
  const { to, payload } = sent[0], rows = Object.fromEntries(payload.rows);
  assert.equal(to, A.user.email);
  assert.deepEqual(Object.keys(rows), ["Case number", "Service", "Doctor", "Visit", "Price"]);
  assert.equal(rows["Case number"], c.no);
  assert.equal(rows.Doctor, "Dr. Typed Name");
  assert.match(rows.Visit, /30 January 2031, 16:00 \(Kolkata time, GMT\+5:30\)$/);
  assert.equal(rows.Price, "$91");
  assert.equal(payload.ctaLabel, "Open and approve");
  assert.ok(payload.ctaUrl.endsWith(`/partner-dashboard/cases/${c.id}`));
  const text = JSON.stringify(payload);
  for (const word of ["Asha", "Patel", "98200", "asha@", "1990", "Palm Grove", "Panaji", "fever", "POL-778", "CLM-1", "57", "NOTE"]) assert.ok(!text.includes(word), word);
});

test("a new time, price or doctor writes again; inside the approved price nobody has to approve", async () => {
  const c = await add();
  const first = await ok("team", c.id, "offer", offer());
  await settle(1);
  for (const [i, change] of [{ at: at + HOUR }, { at: at + HOUR, fee: 9500 }, { at: at + HOUR, fee: 9500, doctor: "Dr. Other Name" }].entries()) { await ok("team", c.id, "offer", offer(change)); await settle(i + 2); }
  const now = await ok("team", c.id, "note", { text: "x" });
  assert.notEqual(now.offer.id, first.offer.id);
  await ok("partner", c.id, "approve", { offer: now.offer.id, limit: 10000 });
  await ok("team", c.id, "offer", offer({ fee: 9900 }));
  await settle(5);
  assert.equal(sent[4].payload.ctaLabel, "Open the case");
  assert.match(sent[4].payload.intro, /do not have to approve/);
  assert.ok(!/please approve/i.test(JSON.stringify(sent[4].payload)));
  await ok("team", c.id, "offer", offer({ fee: 12000 })); // more than approved
  await settle(6);
  assert.equal(sent[5].payload.ctaLabel, "Open and approve");
});

test("the company's address when the login cannot be used, and never an admin", async () => {
  const send = async (c) => { sent = []; await ok("team", c.id, "offer", offer()); };
  await send(await add("team")); // our team added it
  await settle(1);
  assert.equal(sent[0].to, "office@aaa.example");

  const off = await add();
  await User.updateOne({ _id: A.user._id }, { accountDisabled: true });
  await send(off); await settle(1);
  assert.equal(sent[0].to, "office@aaa.example");
  await User.updateOne({ _id: A.user._id }, { accountDisabled: false });

  const moved = await add();
  await User.updateOne({ _id: A.user._id }, { partner: B.partner._id });
  await send(moved); await settle(1);
  assert.equal(sent[0].to, "office@aaa.example");
  await User.updateOne({ _id: A.user._id }, { partner: A.partner._id });

  const boss = await User.findOne({ role: "admin" });
  await Partner.updateOne({ _id: A.partner._id }, { contactEmail: boss.email });
  await send(await add("team")); await settle(0);
  await Partner.updateOne({ _id: A.partner._id }, { contactEmail: "office@aaa.example" });
});

test("off unless exactly true, and a broken mail server does not stop the offer", async () => {
  for (const value of [undefined, "", "1", "yes"]) {
    if (value === undefined) delete process.env.PARTNER_CASE_OFFER_EMAIL; else process.env.PARTNER_CASE_OFFER_EMAIL = value;
    await ok("team", (await add()).id, "offer", offer());
  }
  await settle(0);
  process.env.PARTNER_CASE_OFFER_EMAIL = "true"; fail = true;
  await ok("team", (await add()).id, "offer", offer());
  await settle(1);
});
