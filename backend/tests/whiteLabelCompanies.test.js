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
  env = await kit.start({ replSet: true });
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
