// Super Admin API for white label settings, mounted at /api/superadmin/white-label. Every route is Super Admin only.
// Secrets never leave the server: signing keys are returned as public keys, the test private key and the webhook
// secret are never returned (only whether they exist).
const express = require("express");
const mongoose = require("mongoose");
const Partner = require("../models/Partner");
const Appointment = require("../models/Appointment");
const { generatePartnerCode } = require("../utils/idSequence");
const HealthcareSpecialty = require("../models/HealthcareSpecialty");
const { verifyAdminToken, superAdminOnly } = require("../middleware/verifyToken");
const { buildAllowedOrigins, normalizeOrigin, parseOriginList } = require("../utils/allowedOrigins");
const {
  SERVICES, DOCUMENT_TYPES, WEBHOOK_EVENTS, STATUSES, CURRENCIES, getConfig, sanitizeSettings, isStaging, isWhiteLabelPartner,
} = require("../services/whiteLabel/partnerConfig");
const { parsePublicKey, generateTestKeyPair, signTestToken, MAX_ACTIVE_KEYS } = require("../services/whiteLabel/keyService");
const webhooks = require("../services/whiteLabel/webhookService");
const WhiteLabelWebhookDelivery = require("../models/WhiteLabelWebhookDelivery");

const router = express.Router();
router.use(verifyAdminToken, superAdminOnly);

const fail = (res, status, msg) => res.status(status).json({ msg });
const serverError = (res, err, what) => {
  console.error(`[whiteLabel] ${what} failed:`, err?.name || "Error");
  return fail(res, 500, "Server error");
};

// What the Super Admin screen shows. Public keys only; no private key, no secret.
function view(partner) {
  const c = getConfig(partner);
  return {
    partnerId: String(partner._id),
    companyName: partner.companyName,
    slug: partner.slug,
    enabled: c.enabled,
    status: c.status,
    // The colours as the page uses them (a missing dark/soft colour is shown as worked out from the main one).
    theme: { primary: c.brand.main, primaryDark: c.brand.dark, primarySoft: c.brand.soft, logoKey: c.theme.logoKey || "" },
    allowedOrigins: c.allowedOrigins,
    keys: c.keys.map((k) => ({ kid: k.kid, publicKey: k.publicKey, active: !!k.active, createdAt: k.createdAt, retiredAt: k.retiredAt || null })),
    testKey: c.testKeyPair ? { kid: c.testKeyPair.kid, publicKey: c.testKeyPair.publicKey, createdAt: c.testKeyPair.createdAt } : null,
    webhook: { url: c.webhook.url || "", events: c.webhook.events || [], hasSecret: !!partner.whiteLabel?.webhook?.secretEnc },
    services: c.services,
    specialties: c.specialties,
    sharedDocuments: c.sharedDocuments,
    eligibility: { mode: c.eligibility.mode, verifyUrl: c.eligibility.verifyUrl },
    booking: c.booking,
    notifications: c.notifications,
    priceDisplay: c.priceDisplay,
    invoice: c.invoice,
    environment: { staging: isStaging() },
    // A test link only works while the partner is in "test" and this server is the staging one.
    canCreateTestLink: c.status === "test" && isStaging() && !!c.testKeyPair,
  };
}

async function loadPartner(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 404, "White label company not found.");
  try {
    const partner = await Partner.findById(req.params.id);
    // A standard Partner Company has no white label settings and cannot be given any here.
    if (!partner || !isWhiteLabelPartner(partner)) return fail(res, 404, "White label company not found.");
    req.partner = partner;
    return next();
  } catch (err) {
    return serverError(res, err, "load partner");
  }
}

const activeKeys = (config) => config.keys.filter((k) => k.active);

// Choices the screen offers: the real specialty names (from the healthcare tables) and the fixed lists.
router.get("/options", async (req, res) => {
  try {
    const names = await HealthcareSpecialty.distinct("name");
    res.json({
      services: SERVICES,
      documentTypes: DOCUMENT_TYPES,
      webhookEvents: WEBHOOK_EVENTS,
      statuses: STATUSES,
      currencies: CURRENCIES,
      specialties: names.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      environment: { staging: isStaging() },
    });
  } catch (err) {
    serverError(res, err, "options");
  }
});

// ── Companies: list, create, activate ────────────────────────────────────────
// The only place a white label company is created. It is a Partner with kind "white-label" (immutable) and no login
// account: a login (User role "partner" linked by `partner`) can be added later without changing this shape. A normal
// Partner Company is created under Partner Companies (routes/superadmin.js) and can never be given white label settings.

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;
const text = (v, max = 200) => String(v == null ? "" : v).trim().slice(0, max);
const slugOf = (name) => text(name, 200).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

// One row of the White Label list.
function listRow(p, bookings) {
  const c = getConfig(p);
  return {
    partnerId: String(p._id),
    partnerCode: p.partnerCode,
    companyName: p.companyName,
    slug: p.slug,
    active: p.status === "active",
    enabled: c.enabled,
    status: c.status,
    activeKeys: activeKeys(c).length,
    webhookSet: !!c.webhook.url,
    services: c.services,
    bookings: bookings || 0,
    createdAt: p.createdAt,
  };
}

// GET /api/superadmin/white-label/partners — white label companies only (including disabled ones)
router.get("/partners", async (req, res) => {
  try {
    const companies = await Partner.find(Partner.WHITE_LABEL_FILTER).sort({ createdAt: -1 }).lean();
    const counts = await Appointment.aggregate([
      { $match: { "billing.type": "partner", "billing.partner": { $in: companies.map((p) => p._id) } } },
      { $group: { _id: "$billing.partner", n: { $sum: 1 } } },
    ]);
    const byId = Object.fromEntries(counts.map((r) => [String(r._id), r.n]));
    res.json({ items: companies.map((p) => listRow(p, byId[String(p._id)])) });
  } catch (err) {
    serverError(res, err, "list companies");
  }
});

// POST /api/superadmin/white-label/partners — create a white label company (off, draft, no keys yet)
// body: { companyName, slug?, contactPersonName?, contactEmail?, contactPhone?, country?, address?, billingCurrency? }
router.post("/partners", async (req, res) => {
  try {
    const body = req.body || {};
    const companyName = text(body.companyName, 120);
    if (!companyName) return fail(res, 400, "Company name is required.");
    const slug = body.slug === undefined || body.slug === "" ? slugOf(companyName) : String(body.slug).trim().toLowerCase();
    if (!SLUG_RE.test(slug)) return fail(res, 400, "The address name may only have lower-case letters, numbers and hyphens, and must start with a letter or number.");
    const contactEmail = text(body.contactEmail, 254).toLowerCase();
    if (contactEmail && !/^\S+@\S+\.\S+$/.test(contactEmail)) return fail(res, 400, "Enter a valid contact email.");
    const billingCurrency = text(body.billingCurrency, 3).toLowerCase() || "inr";
    if (!CURRENCIES.includes(billingCurrency)) return fail(res, 400, `Billing currency must be one of ${CURRENCIES.join(", ")}.`);
    if (await Partner.exists({ slug })) return fail(res, 409, "That address name is already used by another company.");

    const partner = await Partner.create({
      partnerCode: await generatePartnerCode(),
      companyName,
      slug,
      contactPersonName: text(body.contactPersonName, 120),
      contactEmail,
      contactPhone: text(body.contactPhone, 40),
      country: text(body.country, 100),
      address: text(body.address, 300),
      billingCurrency,
      status: "active",
      kind: "white-label",
      whiteLabel: { enabled: false, status: "draft" },
      createdBy: req.user.id,
    });
    return res.status(201).json({ msg: "White label company created.", company: listRow(partner.toObject(), 0), settings: view(partner) });
  } catch (err) {
    if (err?.code === 11000) return fail(res, 409, "That address name is already used by another company.");
    return serverError(res, err, "create company");
  }
});

// PUT /api/superadmin/white-label/partners/:id/active — disable or re-enable a company. There is no delete: a disabled
// company is refused for new sessions, bookings and webhooks, and its history stays.
router.put("/partners/:id/active", loadPartner, async (req, res) => {
  try {
    if (typeof req.body?.active !== "boolean") return fail(res, 400, "active must be true or false.");
    const active = req.body.active;
    const saved = await Partner.findByIdAndUpdate(
      req.partner._id,
      active
        ? { $set: { status: "active", deactivatedAt: null, deactivatedReason: "" } }
        : { $set: { status: "inactive", deactivatedAt: new Date(), deactivatedReason: text(req.body.reason, 200) || "Disabled by Super Admin" } },
      { returnDocument: "after" }
    );
    if (!active) await require("../services/whiteLabelCompany/sessionService").revokePartnerSessions(saved._id, "company_disabled");
    return res.json({ msg: active ? "Company enabled." : "Company disabled.", company: listRow(saved.toObject()) });
  } catch (err) {
    return serverError(res, err, "set active");
  }
});

// People who may sign in to the company's read-only dashboard (routes/superadminWhiteLabelUsers.js).
router.use("/partners/:id/users", loadPartner, require("./superadminWhiteLabelUsers"));

router.get("/partners/:id", loadPartner, (req, res) => res.json(view(req.partner)));

// Edit settings and/or status. Status "live" is checked against what is stored (an active key must exist) and
// deletes the test key pair in the same save (a live partner has no test key).
router.put("/partners/:id", loadPartner, async (req, res) => {
  try {
    const partner = req.partner;
    const current = getConfig(partner);
    const { patch, errors } = sanitizeSettings(req.body);
    if (errors.length) return fail(res, 400, errors.join(" "));

    const update = { $set: {}, $unset: {} };
    for (const [path, value] of Object.entries(patch)) update.$set[`whiteLabel.${path}`] = value;

    if (Object.prototype.hasOwnProperty.call(req.body || {}, "status")) {
      const next = req.body.status;
      if (!STATUSES.includes(next)) return fail(res, 400, `Status must be one of ${STATUSES.join(", ")}.`);
      if (next === "live") {
        const willBeEnabled = patch.enabled !== undefined ? patch.enabled : current.enabled;
        if (!willBeEnabled) return fail(res, 409, "Turn white label on before going live.");
        if (!activeKeys(current).length) return fail(res, 409, "Add the partner's signing key before going live.");
        update.$unset["whiteLabel.testKeyPair"] = "";
      }
      update.$set["whiteLabel.status"] = next;
    }
    if (!Object.keys(update.$set).length && !Object.keys(update.$unset).length) return res.json(view(partner));
    if (!Object.keys(update.$unset).length) delete update.$unset;

    const saved = await Partner.findByIdAndUpdate(partner._id, update, { returnDocument: "after", runValidators: true });
    return res.json(view(saved));
  } catch (err) {
    return serverError(res, err, "update settings");
  }
});

router.post("/partners/:id/keys", loadPartner, async (req, res) => {
  try {
    const config = getConfig(req.partner);
    let parsed;
    try {
      parsed = parsePublicKey(req.body?.publicKey);
    } catch (err) {
      return fail(res, 400, err.message);
    }
    if (config.keys.some((k) => k.kid === parsed.kid)) return fail(res, 409, "This key is already added.");
    if (activeKeys(config).length >= MAX_ACTIVE_KEYS) return fail(res, 409, `At most ${MAX_ACTIVE_KEYS} active keys. Retire one first.`);
    const saved = await Partner.findByIdAndUpdate(
      req.partner._id,
      { $push: { "whiteLabel.keys": { kid: parsed.kid, publicKey: parsed.pem, active: true, createdAt: new Date(), retiredAt: null } } },
      { returnDocument: "after" }
    );
    return res.status(201).json({ kid: parsed.kid, ...view(saved) });
  } catch (err) {
    return serverError(res, err, "add key");
  }
});

// Retiring keeps the key for a short grace so tokens already issued still verify. A live partner must keep one active key.
router.post("/partners/:id/keys/:kid/retire", loadPartner, async (req, res) => {
  try {
    const config = getConfig(req.partner);
    const key = config.keys.find((k) => k.kid === req.params.kid);
    if (!key) return fail(res, 404, "Key not found.");
    if (!key.active) return res.json(view(req.partner));
    if (config.status === "live" && activeKeys(config).length <= 1) {
      return fail(res, 409, "A live partner needs at least one active key. Add the new key first, then retire this one.");
    }
    const saved = await Partner.findOneAndUpdate(
      { _id: req.partner._id, "whiteLabel.keys.kid": key.kid },
      { $set: { "whiteLabel.keys.$.active": false, "whiteLabel.keys.$.retiredAt": new Date() } },
      { returnDocument: "after" }
    );
    return res.json(view(saved));
  } catch (err) {
    return serverError(res, err, "retire key");
  }
});

// A key pair we hold, so test links can be made. Draft/test partners only; replaces any earlier test key.
router.post("/partners/:id/test-keypair", loadPartner, async (req, res) => {
  try {
    if (getConfig(req.partner).status === "live") return fail(res, 409, "A live partner has no test key.");
    const saved = await Partner.findByIdAndUpdate(
      req.partner._id,
      { $set: { "whiteLabel.testKeyPair": generateTestKeyPair() } },
      { returnDocument: "after" }
    );
    return res.status(201).json(view(saved));
  } catch (err) {
    return serverError(res, err, "generate test key");
  }
});

// The base address for a test link: the one asked for if it is one of ours, otherwise this deployment's own site.
function linkBase(req) {
  const ours = buildAllowedOrigins();
  const asked = normalizeOrigin(req.body?.baseUrl || req.get("origin") || "");
  if (asked && ours.includes(asked)) return asked;
  return parseOriginList(process.env.FRONTEND_URL)[0] || ours[0];
}

const clip = (v, max) => String(v == null ? "" : v).slice(0, max);

// ── Webhooks (Phase 5) ───────────────────────────────────────────────────────
// URL and events are saved with PUT /partners/:id ({ webhook: { url, events } }). The secret is made here, returned
// once, and stored encrypted; making a new one replaces the old one at once.
router.post("/partners/:id/webhook/rotate-secret", loadPartner, async (req, res) => {
  try {
    const secret = webhooks.newSecret();
    await Partner.updateOne({ _id: req.partner._id }, { $set: { "whiteLabel.webhook.secretEnc": webhooks.encryptSecret(secret) } });
    res.set("Cache-Control", "no-store");
    return res.json({ secret });
  } catch (err) {
    return serverError(res, err, "rotate webhook secret");
  }
});

const DELIVERY_PAGE = 25;
// The delivery log, newest first. No payload in the list (it is small and has no health data, but the screen does not
// need it); ?status=pending|sending|sent|failed narrows it.
router.get("/partners/:id/webhook/deliveries", loadPartner, async (req, res) => {
  try {
    const filter = { partner: req.partner._id };
    if (WhiteLabelWebhookDelivery.STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const page = Math.max(1, Math.min(1000, parseInt(req.query.page, 10) || 1));
    const [rows, total] = await Promise.all([
      WhiteLabelWebhookDelivery.find(filter)
        .select("event eventId appointment status attempts nextAttemptAt lastAttemptAt lastResponseCode lastError sentAt resends createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * DELIVERY_PAGE)
        .limit(DELIVERY_PAGE)
        .lean(),
      WhiteLabelWebhookDelivery.countDocuments(filter),
    ]);
    return res.json({
      page,
      pages: Math.max(1, Math.ceil(total / DELIVERY_PAGE)),
      total,
      items: rows.map((r) => ({
        id: String(r._id),
        event: r.event,
        eventId: r.eventId,
        appointmentId: r.appointment ? String(r.appointment) : "",
        status: r.status,
        attempts: r.attempts,
        nextAttemptAt: r.status === "pending" ? r.nextAttemptAt : null,
        lastAttemptAt: r.lastAttemptAt,
        lastResponseCode: r.lastResponseCode,
        lastError: r.lastError,
        sentAt: r.sentAt,
        resends: r.resends,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    return serverError(res, err, "webhook deliveries");
  }
});

router.post("/partners/:id/webhook/deliveries/:deliveryId/resend", loadPartner, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.deliveryId)) return fail(res, 404, "Delivery not found.");
    const result = await webhooks.resend(req.partner._id, req.params.deliveryId);
    if (!result) return fail(res, 409, "This delivery is being sent right now, or it does not exist.");
    return res.json({ status: result.status, lastResponseCode: result.lastResponseCode, lastError: result.lastError });
  } catch (err) {
    return serverError(res, err, "webhook resend");
  }
});

// Makes a link a person can open to land signed in as a made-up customer. Valid for 5 minutes and one use.
router.post("/partners/:id/test-link", loadPartner, (req, res) => {
  try {
    const config = getConfig(req.partner);
    if (config.status !== "test") return fail(res, 409, "Set the partner to Test before creating a test link.");
    if (!config.enabled) return fail(res, 409, "Turn white label on first.");
    if (!isStaging()) return fail(res, 409, "Test partners only work on the staging server.");
    if (!config.testKeyPair) return fail(res, 409, "Generate a test key first.");

    const b = req.body || {};
    const validTo = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const token = signTestToken(req.partner, config, {
      sub: clip(b.externalId || "test-user-1", 80),
      name: clip(b.name || "Test Customer", 120),
      email: clip(b.email || "test.customer@example.com", 254),
      phone: clip(b.phone, 30),
      dob: clip(b.dob, 10),
      gender: clip(b.gender, 10),
      country: clip(b.country, 100),
      city: clip(b.city, 100),
      policy: { number: clip(b.policyNumber || "TEST-POLICY-001", 100), status: "active", validTo },
    });
    // The token is in the address after #, so it is never sent to a server in a request line or kept in a log.
    return res.json({ url: `${linkBase(req)}/white-label/${req.partner.slug}#token=${token}`, expiresInSeconds: 300 });
  } catch (err) {
    return serverError(res, err, "test link");
  }
});

module.exports = router;
