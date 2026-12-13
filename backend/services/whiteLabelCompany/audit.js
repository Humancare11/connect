const WhiteLabelCompanyAudit = require("../../models/WhiteLabelCompanyAudit");

const RETENTION_MS = 365 * 24 * 60 * 60 * 1000;
const REQUEST_LOG = process.env.NODE_ENV !== "test";

// Persisted audit row + one structured log line. Ids and event names only (no passwords, tokens, patient data).
// Never throws: an audit failure must not break the request it describes.
async function audit(event, { user, partner, actor, caseId, ip, requestId, detail } = {}) {
  const id = (v) => (v ? v._id || v : null);
  try {
    await WhiteLabelCompanyAudit.create({
      event, user: id(user), partner: id(partner), actor: id(actor), caseId: id(caseId),
      ip: ip || "", requestId: requestId || "", detail: String(detail || "").slice(0, 200),
      expiresAt: new Date(Date.now() + RETENTION_MS),
    });
  } catch (err) {
    console.error(JSON.stringify({ at: "wl-company-audit-failed", event, error: err.message }));
  }
  if (REQUEST_LOG) {
    console.log(JSON.stringify({ at: "wl-company", event, user: String(id(user) || ""), partner: String(id(partner) || ""), requestId: requestId || "" }));
  }
}

module.exports = { audit, RETENTION_MS };
