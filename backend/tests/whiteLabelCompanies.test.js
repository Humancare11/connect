// White label companies are their own kind of Partner: only a "white-label" Partner (or an old one with a whiteLabel
// object and no kind) can open sessions, take bookings, send webhooks or reach the white label settings. A "standard"
// partner never can, even if someone forces whiteLabel.enabled to true.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const kit = require("./helpers/whiteLabelKit");
const Partner = require("../models/Partner");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const webhooks = require("../services/whiteLabel/webhookService");
const { getConfig, assertPartnerOpen, isWhiteLabelPartner } = require("../services/whiteLabel/partnerConfig");
const { createBooking, CONSENT_VERSION } = require("../services/whiteLabel/bookingService");
const { routeEmailRecipients } = require("../services/whiteLabel/notificationGate");

let env, admin, standard, standardKey, white, whiteKey;

before(async () => {
  env = await kit.start({ replSet: true, mount: (app) => {
      app.use("/api/superadmin", require("../routes/superadmin"));
      app.use("/api/admin/manual-invoices", require("../routes/manualInvoices"));
    } });
  process.env.WHITE_LABEL_ENV = "staging";
  admin = await kit.makeAdminToken();
  // A standard partner with white label forced fully on: enabled, test status, a signing key, a webhook.
  ({ partner: standard, key: standardKey } = await kit.makePartner({ kind: "standard", slug: "std-forced" }));
  await Partner.updateOne(
    { _id: standard._id },
    { $set: {
      "whiteLabel.webhook.url": "https://hooks.example.com/h",
      "whiteLabel.webhook.events": ["booking.created"],
      "whiteLabel.webhook.secretEnc": webhooks.encryptSecret(webhooks.newSecret()),
      "whiteLabel.notifications.patientEmail": true,
    } }
  );
  standard = await Partner.findById(standard._id);
  ({ partner: white, key: whiteKey } = await kit.makePartner({ slug: "wl-ok" }));
});
after(async () => {
  await env.stop();
});

describe("what counts as a white label company", () => {
  test("kind white-label, or an old partner with a whiteLabel object and no kind", () => {
    assert.equal(isWhiteLabelPartner({ kind: "white-label" }), true);
    assert.equal(isWhiteLabelPartner({ whiteLabel: { enabled: false } }), true);
    assert.equal(isWhiteLabelPartner({ kind: null, whiteLabel: { enabled: true } }), true);
  });
  test("a standard partner never is, whatever its whiteLabel object says", () => {
    assert.equal(isWhiteLabelPartner({ kind: "standard", whiteLabel: { enabled: true, status: "live" } }), false);
    assert.equal(isWhiteLabelPartner({}), false);
    assert.equal(isWhiteLabelPartner({ kind: "standard" }), false);
    assert.equal(isWhiteLabelPartner(null), false);
  });
  test("the stored kind cannot be changed afterwards", async () => {
    const p = await Partner.findById(standard._id);
    p.kind = "white-label";
    await p.save();
    assert.equal((await Partner.findById(standard._id).lean()).kind, "standard");
  });
});

describe("a standard partner with white label forced on is refused everywhere", () => {
  test("it really is switched on in the data", () => {
    const c = getConfig(standard);
    assert.equal(c.enabled, true);
    assert.equal(c.status, "test");
    assert.equal(standard.kind, "standard");
  });

  test("assertPartnerOpen", () => {
    assert.throws(() => assertPartnerOpen(standard), (e) => e.code === "partner_disabled");
    assert.doesNotThrow(() => assertPartnerOpen(white));
  });

  test("a signed token (session)", async () => {
    const bad = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(standard, standardKey) } });
    assert.equal(bad.status, 401);
    const ok = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(white, whiteKey) } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
  });

  test("the public page", async () => {
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/partners/std-forced/public")).status, 404);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/partners/wl-ok/public")).status, 200);
  });

  test("a booking", async () => {
    const user = await User.create({ name: "Std Patient", email: `${crypto.randomUUID()}@wl.humancareconnect.invalid`, password: "", role: "user", partner: standard._id, externalId: "std-1" });
    const body = { reason: "Fever", problem: "Fever since two days, body ache.", date: "2099-01-05", time: "10:00 AM", patientTimezone: "Asia/Kolkata", locationCountry: "India", locationState: "Karnataka", locationCity: "Bengaluru", consent: { telehealth: true, version: CONSENT_VERSION } };
    await assert.rejects(createBooking({ req: { headers: {}, body: {} }, partner: standard, config: getConfig(standard), user, body }), (e) => e.code === "partner_disabled");
    assert.equal(await Appointment.countDocuments({ patientId: user._id }), 0);
  });

  test("a webhook", async () => {
    const covered = (p) => Appointment.create({
      patientId: new (require("mongoose").Types.ObjectId)(), date: "2026-12-20", time: "10:00 AM", consultationPrice: 0, status: "pending", billing: { type: "partner", partner: p._id },
    });
    assert.equal(await webhooks.enqueue("booking.created", (await covered(standard))._id), null);
  });

  test("patient email and push switches", async () => {
    const user = await User.create({ name: "Std", email: "std-mail.x@wl.humancareconnect.invalid", contactEmail: "real@example.com", password: "", role: "user", partner: standard._id, externalId: "std-2" });
    // The partner's patientEmail switch is true, but the partner is not white label: nothing is delivered.
    assert.equal(await routeEmailRecipients(user.email), "");
  });

  test("admin white label settings do not find it", async () => {
    const res = await kit.call(env.base, "GET", `/api/superadmin/white-label/partners/${standard._id}`, { token: admin });
    assert.equal(res.status, 404);
    const put = await kit.call(env.base, "PUT", `/api/superadmin/white-label/partners/${standard._id}`, { token: admin, body: { enabled: true } });
    assert.equal(put.status, 404);
  });
});

describe("the old Partner Companies endpoints", () => {
  const old = (method, path, body, token = admin) => kit.call(env.base, method, `/api/superadmin/partners${path}`, { token, body });

  test("the list holds standard companies only", async () => {
    const res = await old("GET", "");
    assert.equal(res.status, 200);
    const ids = res.body.map((p) => p._id);
    assert.ok(ids.includes(String(standard._id)));
    assert.ok(!ids.includes(String(white._id)));
  });

  test("a legacy partner (whiteLabel object, no kind) is also left out of it", async () => {
    const creator = await User.create({ name: "SA", email: `sa-${crypto.randomUUID()}@example.com`, password: "x", role: "superadmin" });
    const legacy = await Partner.collection.insertOne({
      partnerCode: "PTR-LEGACY", companyName: "Legacy Acko", slug: "legacy-acko", status: "active", createdBy: creator._id,
      whiteLabel: { enabled: true, status: "test" },
    });
    const ids = (await old("GET", "")).body.map((p) => p._id);
    assert.ok(!ids.includes(String(legacy.insertedId)));
    assert.equal((await old("GET", `/${legacy.insertedId}`)).status, 404);
  });

  test("a white label company is not found for read, edit or login", async () => {
    assert.equal((await old("GET", `/${white._id}`)).status, 404);
    assert.equal((await old("PUT", `/${white._id}`, { companyName: "Renamed" })).status, 404);
    assert.equal((await old("PUT", `/${white._id}/login`, { name: "x" })).status, 404);
    assert.equal((await Partner.findById(white._id).lean()).companyName, white.companyName);
  });

  test("it cannot be deactivated or deleted there", async () => {
    const t = await old("PUT", `/${white._id}/toggle-status`, {});
    assert.equal(t.status, 409);
    assert.match(t.body.msg, /White Label/);
    assert.equal((await old("DELETE", `/${white._id}`)).status, 409);
    const after = await Partner.findById(white._id).lean();
    assert.equal(after.status, "active");
  });

  test("a standard company is still managed there", async () => {
    assert.equal((await old("GET", `/${standard._id}`)).status, 200);
    assert.equal((await old("PUT", `/${standard._id}`, { contactPersonName: "Meera" })).status, 200);
  });

  test("creating one always makes a standard company, whatever the request says", async () => {
    const res = await old("POST", "", {
      companyName: "Plain Insurer", loginEmail: "plain@insurer.example", password: "Str0ng!Passw0rd#2026", kind: "white-label",
      whiteLabel: { enabled: true, status: "live" },
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const saved = await Partner.findById(res.body.partner._id).lean();
    assert.equal(saved.kind, "standard");
    assert.equal(saved.whiteLabel, undefined);
    assert.equal(isWhiteLabelPartner(saved), false);
  });

  test("only a super admin reaches them", async () => {
    assert.equal((await old("GET", "", undefined, "")).status, 401);
    const plainAdmin = await kit.makeAdminToken("admin");
    assert.equal((await old("GET", "", undefined, plainAdmin)).status, 403);
  });
});

describe("White Label: list, create, disable", () => {
  const wl = (method, path, body, token = admin) => kit.call(env.base, method, `/api/superadmin/white-label${path}`, { token, body });

  test("only a super admin", async () => {
    assert.equal((await wl("GET", "/partners", undefined, "")).status, 401);
    assert.equal((await wl("POST", "/partners", { companyName: "X" }, "")).status, 401);
    // A refused admin token is closed by the guard, so each call gets its own.
    assert.equal((await wl("GET", "/partners", undefined, await kit.makeAdminToken("admin"))).status, 403);
    assert.equal((await wl("POST", "/partners", { companyName: "X" }, await kit.makeAdminToken("admin"))).status, 403);
  });

  test("create: a white label company, off, draft, no keys, no login account", async () => {
    const res = await wl("POST", "/partners", { companyName: "Acko General", contactEmail: "Ops@Acko.example", billingCurrency: "INR" });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.company.slug, "acko-general");
    const saved = await Partner.findById(res.body.company.partnerId).lean();
    assert.equal(saved.kind, "white-label");
    assert.match(saved.partnerCode, /^PTR-\d+$/);
    assert.equal(saved.contactEmail, "ops@acko.example");
    assert.equal(saved.billingCurrency, "inr");
    assert.equal(saved.whiteLabel.enabled, false);
    assert.equal(saved.whiteLabel.status, "draft");
    assert.equal(saved.whiteLabel.keys.length, 0);
    assert.equal(await User.countDocuments({ partner: saved._id }), 0);
    assert.equal(res.body.settings.enabled, false);
  });

  test("create: an own address name, checked and unique; the name is required", async () => {
    assert.equal((await wl("POST", "/partners", { companyName: "Own Slug", slug: "own-slug" })).body.company.slug, "own-slug");
    for (const slug of ["Has Space", "-lead", "x/y", "a".repeat(101)]) {
      assert.equal((await wl("POST", "/partners", { companyName: "Bad", slug })).status, 400, slug);
    }
    assert.equal((await wl("POST", "/partners", { companyName: "Dup", slug: "own-slug" })).status, 409);
    assert.equal((await wl("POST", "/partners", { companyName: "Dup", slug: "std-forced" })).status, 409, "the same slug as a standard company");
    assert.equal((await wl("POST", "/partners", { companyName: "  " })).status, 400);
    assert.equal((await wl("POST", "/partners", { companyName: "Bad mail", contactEmail: "nope" })).status, 400);
    assert.equal((await wl("POST", "/partners", { companyName: "Bad money", billingCurrency: "xyz" })).status, 400);
  });

  test("create ignores what it should not take from the request", async () => {
    const res = await wl("POST", "/partners", { companyName: "Sneaky One", kind: "standard", status: "live", enabled: true, whiteLabel: { enabled: true, status: "live" } });
    const saved = await Partner.findById(res.body.company.partnerId).lean();
    assert.equal(saved.kind, "white-label");
    assert.equal(saved.whiteLabel.enabled, false);
    assert.equal(saved.whiteLabel.status, "draft");
  });

  test("the list holds white label companies only, including disabled ones, with counts", async () => {
    const res = await wl("GET", "/partners");
    assert.equal(res.status, 200);
    const ids = res.body.items.map((r) => r.partnerId);
    assert.ok(ids.includes(String(white._id)));
    assert.ok(!ids.includes(String(standard._id)));
    const row = res.body.items.find((r) => r.partnerId === String(white._id));
    assert.deepEqual([row.enabled, row.status, row.activeKeys, row.webhookSet], [true, "test", 1, false]);
    await Appointment.create({ patientId: new (require("mongoose").Types.ObjectId)(), date: "2026-12-20", time: "10:00 AM", consultationPrice: 0, status: "pending", billing: { type: "partner", partner: white._id } });
    const again = (await wl("GET", "/partners")).body.items.find((r) => r.partnerId === String(white._id));
    assert.equal(again.bookings, 1);
  });

  test("disable and enable; a disabled company is refused for sessions but stays in the list", async () => {
    const made = (await wl("POST", "/partners", { companyName: "Disable Me" })).body.company;
    const res = await wl("PUT", `/partners/${made.partnerId}/active`, { active: false, reason: "pilot ended" });
    assert.equal(res.status, 200);
    assert.equal(res.body.company.active, false);
    const stored = await Partner.findById(made.partnerId).lean();
    assert.equal(stored.status, "inactive");
    assert.equal(stored.deactivatedReason, "pilot ended");
    assert.ok((await wl("GET", "/partners")).body.items.some((r) => r.partnerId === made.partnerId && r.active === false));
    assert.equal((await wl("PUT", `/partners/${made.partnerId}/active`, { active: true })).body.company.active, true);
    assert.equal((await wl("PUT", `/partners/${made.partnerId}/active`, { active: "yes" })).status, 400);
    // A disabled company cannot open sessions.
    await Partner.updateOne({ _id: white._id }, { $set: { status: "inactive" } });
    const off = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(white, whiteKey) } });
    await Partner.updateOne({ _id: white._id }, { $set: { status: "active" } });
    assert.ok([401, 403].includes(off.status), `disabled company: ${off.status}`);
  });

  test("a standard company cannot be disabled here, and there is no delete", async () => {
    assert.equal((await wl("PUT", `/partners/${standard._id}/active`, { active: false })).status, 404);
    assert.equal((await wl("DELETE", `/partners/${white._id}`)).status, 404);
    assert.ok(await Partner.exists({ _id: white._id }));
  });

  test("a login account can still be linked to a white label company later (nothing blocks it)", async () => {
    const made = (await wl("POST", "/partners", { companyName: "Later Login" })).body.company;
    const account = await User.create({ name: "Later", email: `later-${crypto.randomUUID()}@example.com`, password: "x", role: "partner", partner: made.partnerId });
    assert.equal(String(account.partner), made.partnerId);
  });
});

describe("scripts/classifyPartners.js (the rules, not the database)", () => {
  const { classify } = require("../scripts/classifyPartners");
  test("a partner with a whiteLabel object and no kind becomes white label; one without becomes standard", () => {
    assert.equal(classify({ whiteLabel: { enabled: true, keys: [{ active: true }] } }).next, "white-label");
    assert.equal(classify({ whiteLabel: { enabled: false } }).next, "white-label");
    assert.equal(classify({}).next, "standard");
  });
  test("one that looks unused is still classified white label, and flagged for review", () => {
    const r = classify({ whiteLabel: { enabled: false, status: "draft", keys: [] } });
    assert.equal(r.next, "white-label");
    assert.match(r.note, /REVIEW/);
    assert.doesNotMatch(classify({ whiteLabel: { enabled: false } }, { bookings: 2 }).note, /REVIEW/);
  });
  test("a partner that already has a kind is never changed (nothing is demoted)", () => {
    assert.deepEqual(classify({ kind: "white-label" }), { current: "white-label", next: "white-label", change: false, note: "" });
    const odd = classify({ kind: "standard", whiteLabel: { enabled: true } });
    assert.equal(odd.change, false);
    assert.equal(odd.next, "standard");
    assert.match(odd.note, /REVIEW/);
  });
});

describe("the manual invoice partner picker", () => {
  test("keeps white label companies, tagged, next to standard ones", async () => {
    const res = await kit.call(env.base, "GET", "/api/admin/manual-invoices/partners", { token: admin });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const tag = Object.fromEntries(res.body.partners.map((p) => [p._id, p.whiteLabel]));
    assert.equal(tag[String(white._id)], true);
    assert.equal(tag[String(standard._id)], false);
  });
});
