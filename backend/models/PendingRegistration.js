// models/PendingRegistration.js
//
// A patient signup, shown to admins on Users -> Incomplete Profiles:
//   signupMethod "email"  + pendingStep "typing"    → the register form is being filled in (live draft), not sent yet
//   signupMethod "email"  + pendingStep "otp"       → the form was sent, the email OTP not yet verified
//   signupMethod "google" + pendingStep "profile"   → signed in with Google, the completion form not yet sent
//   either method         + pendingStep "completed" → the account was created (completedAt, userId)
//
// One record per email (unique index): signing up again overwrites it. Records are kept
// after the account is created (step "completed") and are removed only by an admin. There
// is deliberately no TTL. No password is ever stored here.
const mongoose = require("mongoose");

const PENDING_STEPS = ["typing", "otp", "profile", "completed"];

const pendingRegistrationSchema = new mongoose.Schema(
  {
    email: { type: String, default: "", lowercase: true, trim: true },

    signupMethod: { type: String, enum: ["email", "google"], required: true },
    pendingStep: { type: String, enum: PENDING_STEPS, required: true },

    // Random id of the browser filling in the register form (live drafts). A label, not a secret.
    draftId: { type: String, default: "" },

    // Set when the account is created (pendingStep "completed").
    completedAt: { type: Date, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    name: { type: String, default: "", trim: true },
    mobile: { type: String, default: "" },
    country: { type: String, default: "" },
    state: { type: String, default: "" },
    city: { type: String, default: "" },

    googleId: { type: String, default: "" },

    // Same meaning as the fields of the same name on User (see utils/clientInfo.js).
    registrationIp: { type: String, default: "" },
    registrationPlatform: { type: String, default: "" },
    registrationSubType: { type: String, default: "" },
    registrationPlatformSource: { type: String, default: "" },
    registrationAppVersion: { type: String, default: "" },

    // How many times this email has started a signup, and when it last did.
    attemptCount: { type: Number, default: 0 },
    lastAttemptAt: { type: Date, default: null },
  },
  { timestamps: true }
);

pendingRegistrationSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string", $gt: "" } } }
);
// The admin list is polled every few seconds, so every sort it offers must come straight from an
// index (no in-memory sort). Each sort ends with _id as a tie-breaker, so the indexes do too.
pendingRegistrationSchema.index({ createdAt: -1, _id: -1 });
pendingRegistrationSchema.index({ pendingStep: 1, createdAt: -1, _id: -1 });
pendingRegistrationSchema.index({ signupMethod: 1, createdAt: -1, _id: -1 });
pendingRegistrationSchema.index({ lastAttemptAt: -1, _id: -1 });
pendingRegistrationSchema.index({ pendingStep: 1, lastAttemptAt: -1, _id: -1 });
pendingRegistrationSchema.index({ signupMethod: 1, lastAttemptAt: -1, _id: -1 });
// Live drafts: find this browser's typing records (cleanup when the email changes).
pendingRegistrationSchema.index({ draftId: 1 });

module.exports = mongoose.model("PendingRegistration", pendingRegistrationSchema);
module.exports.PENDING_STEPS = PENDING_STEPS;
