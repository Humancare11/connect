const mongoose = require("mongoose");

// Persisted audit trail for the company login and dashboard. Ids and event names only: no passwords, tokens,
// patient names or case contents. Rows are removed after one year.
const whiteLabelCompanyAuditSchema = new mongoose.Schema(
  {
    event: { type: String, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, default: null }, // Super Admin for admin-side events
    caseId: { type: mongoose.Schema.Types.ObjectId, default: null },
    ip: { type: String, default: "" },
    requestId: { type: String, default: "" },
    detail: { type: String, default: "", maxlength: 200 },
    at: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: false }
);

module.exports = mongoose.model("WhiteLabelCompanyAudit", whiteLabelCompanyAuditSchema);
