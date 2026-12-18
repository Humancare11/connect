const mongoose = require("mongoose");

// One row per partner token (jti) that has been exchanged for a session. The unique index is what makes a token
// single-use: the second insert fails. The row deletes itself once the token could no longer verify anyway.
const whiteLabelTokenUseSchema = new mongoose.Schema(
  {
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true },
    jti: { type: String, required: true, maxlength: 200 },
    usedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { versionKey: false }
);

whiteLabelTokenUseSchema.index({ partner: 1, jti: 1 }, { unique: true });

module.exports = mongoose.model("WhiteLabelTokenUse", whiteLabelTokenUseSchema);
