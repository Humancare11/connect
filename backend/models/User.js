// models/User.js
const mongoose = require("mongoose");
const { generatePatientId } = require("../utils/idSequence");

const userSchema = new mongoose.Schema(
  {
    patientId: {
      type: Number,
      unique: true,
      sparse: true,
      immutable: true,
      min: 10000,
      max: 99999,
    },

    name: { type: String, required: true, trim: true },

    email: { type: String, required: true, unique: true, lowercase: true, trim: true },

    alternateEmail: { type: String, default: "", lowercase: true, trim: true },

    password: { type: String, required: false, default: "" },

    googleId: { type: String, default: "" },

    appleId:  { type: String, default: "" },

    role: {
      type: String,
      enum: ["user", "admin", "superadmin", "doctor", "paymentadmin", "employeeadmin", "partner"],
      default: "user",
    },

    // Live Chat: an admin the Super Admin has allowed to open the AI Review page (flagged medical chats). Super Admin
    // always can. Only ever set through the Live Chat Team page; never accepted from a request body elsewhere.
    liveChatReviewer: { type: Boolean, default: false },

    // Email Marketing: an admin the Super Admin has allowed to use the Email Marketing page. Super Admin always can.
    // Only ever set through the Super Admin access API; never accepted from a request body elsewhere.
    emailMarketingAccess: { type: Boolean, default: false },

    // Set only when role === "partner": the Partner Company this login belongs
    // to. Never accepted from a request body — assigned server-side by the
    // Super Admin partner-creation flow.
    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
      index: true,
    },

    // White label customers only (see services/whiteLabel/sessionService.js). `externalId` is the partner's own id for
    // the customer; `email` is then an internal, never-emailed login address and `contactEmail` is the real one.
    externalId: { type: String, default: "" },
    contactEmail: { type: String, default: "", lowercase: true, trim: true },
    whiteLabel: {
      type: new mongoose.Schema(
        {
          policyNumber: { type: String, default: "" },
          policyValidTo: { type: String, default: "" },
          lastSessionAt: { type: Date, default: null },
          // The home address the partner sent (optional `address` claim); only prefills the house call address.
          address: { type: String, default: "" },
        },
        { _id: false }
      ),
      default: undefined,
    },

    mobile: { type: String, default: "" },

    dob: { type: String, default: "" },

    gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },

    country: { type: String, default: "" },

    state: { type: String, default: "" },

    city: { type: String, default: "" },

    // Where country/state/city came from: "ip" = auto-detected at signup,
    // "user" = entered/confirmed by the user. "" for accounts that predate this.
    locationSource: { type: String, enum: ["ip", "user", ""], default: "" },

    registrationIp: { type: String, default: "" },

    // How the account was created. Set once at signup; empty for older accounts
    // (the admin API derives it for those — see utils/signupMethod.js).
    signupMethod: { type: String, enum: ["email", "google", ""], default: "" },

    // Where the signup came from — informational, set once at signup (see
    // utils/clientInfo.js). Empty for accounts created before this existed.
    // subType: web → "Chrome on Windows"; app → "android" | "ios" | "unknown".
    // source: "header" = the app declared it, "inferred" = guessed from a native
    // HTTP client's User-Agent, "user-agent" = parsed from a browser.
    registrationPlatform: { type: String, enum: ["web", "app", ""], default: "" },
    registrationSubType: { type: String, default: "" },
    registrationPlatformSource: { type: String, enum: ["header", "inferred", "user-agent", ""], default: "" },
    registrationAppVersion: { type: String, default: "" },

    accountDisabled: { type: Boolean, default: false, index: true },
    disabledAt: { type: Date, default: null },
    disabledReason: { type: String, default: "" },

    deletionRequestStatus: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
      index: true,
    },
    deletionReason: { type: String, default: "" },
    deletionRequestedAt: { type: Date, default: null },
    deletionApprovedAt: { type: Date, default: null },
    deletionRejectedAt: { type: Date, default: null },

    privacyConsent: {
      accepted: { type: Boolean, default: false },
      acceptedAt: { type: Date, default: null },
      policyVersion: { type: String, default: "" },
      ipAddress: { type: String, default: "" },
    },

    fcmTokens: {
      type: [
        {
          token: { type: String, required: true },
          platform: { type: String, default: "" },
          updatedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// One account per (partner, partner's customer id). Partial, so every existing user (no externalId) is unaffected.
userSchema.index(
  { partner: 1, externalId: 1 },
  { unique: true, partialFilterExpression: { externalId: { $type: "string", $gt: "" } } }
);

userSchema.pre("validate", async function assignPatientId() {
  if (!this.isNew || this.role !== "user" || this.patientId) return;
  this.patientId = await generatePatientId();
});

// function rejectPatientIdMutation(next) {
//   const update = this.getUpdate() || {};
//   const hasDirectMutation = Object.prototype.hasOwnProperty.call(update, "patientId");
//   const hasSetMutation = update.$set && Object.prototype.hasOwnProperty.call(update.$set, "patientId");
//   const hasUnsetMutation = update.$unset && Object.prototype.hasOwnProperty.call(update.$unset, "patientId");

//   if (hasDirectMutation || hasSetMutation || hasUnsetMutation) {
//     return next(new Error("patientId is immutable and cannot be changed."));
//   }
//   return next();
// }


async function rejectPatientIdMutation() {
  const update = this.getUpdate() || {};

  const hasDirectMutation = Object.prototype.hasOwnProperty.call(update, "patientId");
  const hasUnsetMutation =
    update.$unset &&
    Object.prototype.hasOwnProperty.call(update.$unset, "patientId");

  if (hasDirectMutation || hasUnsetMutation) {
    throw new Error("patientId is immutable and cannot be changed.");
  }
}

userSchema.pre("findOneAndUpdate", rejectPatientIdMutation);
userSchema.pre("updateOne", rejectPatientIdMutation);
userSchema.pre("updateMany", rejectPatientIdMutation);

// userSchema.pre("findOneAndUpdate", rejectPatientIdMutation);
// userSchema.pre("updateOne", rejectPatientIdMutation);
// userSchema.pre("updateMany", rejectPatientIdMutation);

module.exports = mongoose.model("User", userSchema);
