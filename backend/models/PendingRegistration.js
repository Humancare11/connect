// models/PendingRegistration.js
//
// A patient signup that has started but has no account yet, shown to admins on
// Users -> Incomplete Profiles:
//   signupMethod "email"  + pendingStep "otp"     → the form was sent, the email OTP not yet verified
//   signupMethod "google" + pendingStep "profile" → signed in with Google, the completion form not yet sent
//
// One record per email (unique index): signing up again overwrites it. The record is
// deleted when the account is created, or by an admin. There is deliberately no TTL:
// records stay until an admin deletes them. No password is ever stored here.
const mongoose = require("mongoose");

const pendingRegistrationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },

    signupMethod: { type: String, enum: ["email", "google"], required: true },
    pendingStep: { type: String, enum: ["otp", "profile"], required: true },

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

pendingRegistrationSchema.index({ email: 1 }, { unique: true });
pendingRegistrationSchema.index({ createdAt: -1 });
pendingRegistrationSchema.index({ pendingStep: 1, createdAt: -1 });
pendingRegistrationSchema.index({ signupMethod: 1, createdAt: -1 });

module.exports = mongoose.model("PendingRegistration", pendingRegistrationSchema);
