const mongoose = require("mongoose");

// One sign-in of a company user. The refresh token is stored as a hash only and rotates on every refresh; the
// previous hash is kept so that a copied (reused) token revokes the whole session. Same pattern as
// WhiteLabelSession, but with its own collection so the two can never be mixed up.
const whiteLabelCompanySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "WhiteLabelCompanyUser", required: true, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true },
    refreshHash: { type: String, required: true, index: true },
    prevRefreshHash: { type: String, default: "" },
    rotatedAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: "" },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "", maxlength: 300 },
    // Absolute end (8 h from sign-in). Refreshing never extends it.
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WhiteLabelCompanySession", whiteLabelCompanySessionSchema);
