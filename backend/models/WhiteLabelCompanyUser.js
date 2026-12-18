const mongoose = require("mongoose");

// A person at a white label company who may sign in to the read-only company dashboard. This is NOT a `User`
// and NOT a partner-portal account: it has its own collection, its own signing key and its own cookies, so
// no token of another kind can ever be mistaken for it. The company (`partner`) is fixed when the user is
// created and is never taken from a request or a token.
const whiteLabelCompanyUserSchema = new mongoose.Schema(
  {
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
    passwordHash: { type: String, default: "" }, // empty until the invite is accepted
    status: { type: String, enum: ["invited", "active", "disabled"], default: "invited" },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lockCount: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    // One-time token for "set password" (invite) and "reset password". Only the SHA-256 hash is stored.
    tokenHash: { type: String, default: undefined },
    tokenPurpose: { type: String, enum: ["invite", "reset", null], default: null },
    tokenExpiresAt: { type: Date, default: null },
    tokenUsedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true }
);

whiteLabelCompanyUserSchema.index({ partner: 1, status: 1 });
whiteLabelCompanyUserSchema.index({ tokenHash: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("WhiteLabelCompanyUser", whiteLabelCompanyUserSchema);
