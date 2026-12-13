const crypto = require("crypto");
const WhiteLabelCompanyUser = require("../models/WhiteLabelCompanyUser");
const WhiteLabelCompanySession = require("../models/WhiteLabelCompanySession");
const { verifyAccess, INACTIVITY_MS } = require("../services/whiteLabelCompany/sessionService");
const { ACCESS_COOKIE } = require("../services/whiteLabelCompany/cookies");
const { partnerAllows, loadPartner } = require("../services/whiteLabelCompany/authService");

// Every request gets an id (ids only in logs) and the headers these pages need.
function requestContext(req, res, next) {
  req.wlRequestId = crypto.randomBytes(8).toString("hex");
  res.set("X-Request-Id", req.wlRequestId);
  res.set("Referrer-Policy", "no-referrer");
  res.set("Cache-Control", "no-store");
  next();
}

// CSRF guard for cookie-authenticated writes: a custom header (not sendable cross-site without a CORS
// preflight, which only our origins pass) and a JSON body.
function requireClientHeader(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const okHeader = req.get("x-client") === "wl-company";
  const okType = /^application\/json\b/i.test(req.get("content-type") || "");
  if (!okHeader || !okType) return res.status(403).json({ message: "Request not allowed." });
  next();
}

// Loads user + session + company on every request. The company is the user's own; nothing about it comes from the request.
async function requireCompanyUser(req, res, next) {
  const deny = () => res.status(401).json({ message: "Please sign in." });
  try {
    const token = req.cookies?.[ACCESS_COOKIE];
    if (!token) return deny();
    let d;
    try { d = verifyAccess(token); } catch { return deny(); }
    const [user, session] = await Promise.all([
      WhiteLabelCompanyUser.findById(d.sub),
      WhiteLabelCompanySession.findById(d.sid),
    ]);
    if (!user || !session || String(session.user) !== String(user._id) || session.revokedAt || session.expiresAt.getTime() <= Date.now()) return deny();
    if (Date.now() - session.lastActivityAt.getTime() > INACTIVITY_MS) return deny();
    if (user.status !== "active") return deny();
    const partner = await loadPartner(user.partner);
    if (!partnerAllows(partner)) return deny();
    if (Date.now() - session.lastActivityAt.getTime() > 60 * 1000) {
      WhiteLabelCompanySession.updateOne({ _id: session._id }, { $set: { lastActivityAt: new Date() } }).catch(() => {});
    }
    req.wlCompany = { user, session, partnerId: user.partner, partner };
    next();
  } catch (err) {
    console.error(JSON.stringify({ at: "wl-company-auth-error", requestId: req.wlRequestId, error: err.message }));
    res.status(500).json({ message: "Something went wrong." });
  }
}

module.exports = { requestContext, requireClientHeader, requireCompanyUser };
