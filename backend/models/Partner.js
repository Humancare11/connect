const mongoose = require("mongoose");

// White label (a partner's own app/website opens our booking page). Everything that differs between
// partners lives here, so adding a partner needs no code change. Edited only by a Super Admin
// (routes/superadminWhiteLabel.js); never serialised to a partner or a patient as is.
const encryptedSchema = new mongoose.Schema(
  { cipherText: String, iv: String, authTag: String, keyVersion: String },
  { _id: false }
);

const signingKeySchema = new mongoose.Schema(
  {
    kid: { type: String, required: true },
    publicKey: { type: String, required: true }, // PEM (SPKI), RS256
    active: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    // Set when retired. A retired key still verifies until retiredAt + the grace period (tokens in flight).
    retiredAt: { type: Date, default: null },
  },
  { _id: false }
);

const whiteLabelSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    // draft: refused everywhere. test: staging only (WHITE_LABEL_ENV=staging). live: anywhere.
    status: { type: String, enum: ["draft", "test", "live"], default: "draft" },
    theme: {
      primary: { type: String, default: "#12467A" },
      // Brand colours of the white label page: dark (gradients) and soft (tints). Empty = worked out from `primary`.
      primaryDark: { type: String, default: "" },
      primarySoft: { type: String, default: "" },
      logoKey: { type: String, default: "" },
    },
    allowedOrigins: { type: [String], default: [] },
    keys: { type: [signingKeySchema], default: [] },
    // Only for draft/test partners, so a Super Admin can mint test links. Deleted when the partner goes live.
    testKeyPair: {
      type: new mongoose.Schema(
        {
          kid: String,
          publicKey: String,
          privateKeyEnc: encryptedSchema,
          createdAt: { type: Date, default: Date.now },
        },
        { _id: false }
      ),
      default: undefined,
    },
    webhook: {
      url: { type: String, default: "" },
      secretEnc: { type: encryptedSchema, default: undefined },
      events: { type: [String], default: [] },
    },
    services: { type: [String], default: ["video", "house-call", "in-clinic"] },
    specialties: { type: [String], default: ["General Practitioner", "Pediatrics", "Dermatology"] },
    sharedDocuments: { type: [String], default: [] },
    eligibility: {
      mode: { type: String, enum: ["token", "verifyUrl"], default: "token" },
      verifyUrl: { type: String, default: "" },
      timeoutMs: { type: Number, default: 3000 },
      cacheSeconds: { type: Number, default: 600 },
    },
    booking: {
      windowStart: { type: String, default: "08:00" },
      windowEnd: { type: String, default: "22:00" },
      slotMinutes: { type: Number, default: 30 },
      maxPerSlot: { type: Number, default: 3 },
    },
    notifications: {
      patientEmail: { type: Boolean, default: false },
      patientPush: { type: Boolean, default: false },
    },
    // The struck-through fee. `amount` null = use CategoryPricing for the specialty.
    priceDisplay: {
      amount: { type: Number, default: null, min: 0 },
      currency: { type: String, enum: ["inr", "usd", "eur", "gbp"], default: "inr" },
    },
    invoice: {
      billToName: { type: String, default: "" },
      address: { type: String, default: "" },
      taxId: { type: String, default: "" },
      paymentTerms: { type: String, default: "" },
    },
  },
  { _id: false }
);

// A Partner Company — an external organisation that submits care cases to
// Humancare on behalf of its own clients/patients. Created and managed
// exclusively by a Super Admin. The login account itself is a separate
// `User` document with role "partner" and a `partner` reference back to
// this company (see routes/superadmin.js partner-creation flow).
const partnerSchema = new mongoose.Schema(
  {
    // Human-friendly sequential identifier, e.g. "PTR-0001" (via Counter).
    partnerCode: { type: String, required: true, unique: true, index: true },

    companyName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },

    contactPersonName: { type: String, default: "", trim: true },
    contactEmail: { type: String, default: "", lowercase: true, trim: true },
    contactPhone: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },

    billingCurrency: { type: String, default: "usd", lowercase: true, trim: true },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    deactivatedAt: { type: Date, default: null },
    deactivatedReason: { type: String, default: "" },

    // What kind of company this is. Set once at creation and never changed: "standard" (Partner Companies) or
    // "white-label" (Super Admin > White Label). No schema default on purpose: a partner saved before this field existed
    // has none, and is read as white label when it has a `whiteLabel` object (see isWhiteLabelPartner).
    kind: { type: String, enum: ["standard", "white-label"], default: undefined, immutable: true, index: true },

    // White label settings. Only on white label companies (and on old partners saved before `kind`); read through
    // services/whiteLabel/partnerConfig.js.
    whiteLabel: { type: whiteLabelSchema, default: undefined },

    // The Super Admin who created the company.
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Query halves for the two kinds. A white label company has kind "white-label", or has no kind but a whiteLabel object
// (saved before `kind` existed). Everything else is standard. Keep in step with isWhiteLabelPartner (partnerConfig.js).
const WHITE_LABEL_FILTER = {
  $or: [{ kind: "white-label" }, { kind: null, whiteLabel: { $exists: true, $ne: null } }],
};
const STANDARD_FILTER = { $nor: [WHITE_LABEL_FILTER] };

const Partner = mongoose.model("Partner", partnerSchema);
module.exports = Partner;
module.exports.WHITE_LABEL_FILTER = WHITE_LABEL_FILTER;
module.exports.STANDARD_FILTER = STANDARD_FILTER;
