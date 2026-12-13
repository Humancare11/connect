const mongoose = require("mongoose");

// The refresh side of a white label session. The access token is the normal user access token (bound to a `Session`);
// this record holds the rotating refresh token, as a hash only (the token itself is never stored or logged).
// Rotation: each refresh replaces refreshHash and keeps the old one in prevRefreshHash. Presenting the previous token
// later than the grace window means it was copied, so the whole session is revoked (services/whiteLabel/sessionService.js).
const whiteLabelSessionSchema = new mongoose.Schema(
  {
    session: { type: mongoose.Schema.Types.ObjectId, ref: "Session", required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true, index: true },
    // Which profile fields the partner sent at sign-in; the page shows those read-only ("Shared by <Partner>").
    sentFields: { type: [String], default: [] },
    refreshHash: { type: String, required: true, index: true },
    prevRefreshHash: { type: String, default: "", index: true },
    rotatedAt: { type: Date, default: null },
    // Same absolute end as the Session (8 h from sign-in). Refreshing never extends it.
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WhiteLabelSession", whiteLabelSessionSchema);
