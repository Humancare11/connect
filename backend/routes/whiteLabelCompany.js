const express = require("express");
const { requestContext, requireClientHeader, requireCompanyUser } = require("../middleware/whiteLabelCompanyAuth");
const limiters = require("../middleware/rateLimiters");
const auth = require("../services/whiteLabelCompany/authService");
const sessions = require("../services/whiteLabelCompany/sessionService");
const { setAuthCookies, clearAuthCookies, REFRESH_COOKIE, SESSION_MS } = require("../services/whiteLabelCompany/cookies");
const { audit } = require("../services/whiteLabelCompany/audit");
const cases = require("../services/whiteLabelCompany/caseService");
const { parseListQuery } = require("../services/whiteLabelCompany/validators");
const { getClientIp } = require("../utils/clientIp");

// Read-only dashboard for white label companies. Thin routes: everything real is in services/whiteLabelCompany.
const router = express.Router();
router.use(requestContext);
router.use(requireClientHeader);

const ctxOf = (req) => ({ ip: getClientIp(req), userAgent: req.get("user-agent") || "", requestId: req.wlRequestId });
const { getConfig } = require("../services/whiteLabel/partnerConfig");
// Brand colours only (three hex values the page validates again); nothing else of the company's settings.
const brandOf = (partner) => { let b = null; try { b = partner ? getConfig(partner).brand : null; } catch { b = null; } return b ? { main: b.main, dark: b.dark, soft: b.soft } : null; };
const publicUser = (u, partner) => ({ id: String(u._id), name: u.name, email: u.email, company: { name: partner?.companyName || "", brand: brandOf(partner) } });
const strField = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max;

router.post("/v1/auth/login", limiters.wlCompanyLoginIpLimiter, limiters.wlCompanyLoginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!strField(email, 254) || !strField(password, 200)) return res.status(401).json({ message: "Invalid email or password." });
    const r = await auth.login({ email, password, ctx: ctxOf(req) });
    if (r.error) return res.status(401).json({ message: "Invalid email or password." });
    setAuthCookies(res, { access: r.access, refresh: r.refresh, refreshMaxAge: SESSION_MS });
    res.json({ user: publicUser(r.user, r.partner) });
  } catch (e) { next(e); }
});

router.post("/v1/auth/refresh", limiters.wlCompanyTokenLimiter, async (req, res, next) => {
  try {
    const r = await auth.refresh({ token: req.cookies?.[REFRESH_COOKIE], ctx: ctxOf(req) });
    if (r.error) { clearAuthCookies(res); return res.status(401).json({ message: "Please sign in." }); }
    const left = Math.max(1000, r.session.expiresAt.getTime() - Date.now());
    setAuthCookies(res, { access: r.access, refresh: r.refresh, refreshMaxAge: left });
    res.json({ user: publicUser(r.user, r.partner) });
  } catch (e) { next(e); }
});

router.post("/v1/auth/logout", async (req, res, next) => {
  try {
    clearAuthCookies(res);
    const tok = req.cookies?.[REFRESH_COOKIE];
    if (tok) {
      const WhiteLabelCompanySession = require("../models/WhiteLabelCompanySession");
      const { sha256 } = require("../services/whiteLabelCompany/tokenService");
      const s = await WhiteLabelCompanySession.findOne({ refreshHash: sha256(tok), revokedAt: null });
      if (s) { await sessions.revokeSession(s._id, "logout"); await audit("logout", { user: s.user, partner: s.partner, ip: ctxOf(req).ip, requestId: req.wlRequestId }); }
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get("/v1/auth/me", requireCompanyUser, (req, res) => {
  res.json({ user: publicUser(req.wlCompany.user, req.wlCompany.partner) });
});

router.post("/v1/auth/set-password", limiters.wlCompanyTokenLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    const r = await auth.setPassword({ token, password, ctx: ctxOf(req) });
    if (r.error === "weak_password") return res.status(400).json({ message: r.errors[0] || "Password is too weak.", errors: r.errors });
    if (r.error) return res.status(400).json({ message: "This link is invalid or has expired. Ask for a new one." });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post("/v1/auth/forgot", limiters.wlCompanyForgotIpLimiter, limiters.wlCompanyForgotLimiter, async (req, res) => {
  try {
    if (strField(req.body?.email, 254)) await auth.forgot({ email: req.body.email, ctx: ctxOf(req) });
  } catch (e) {
    console.error(JSON.stringify({ at: "wl-company-forgot-error", requestId: req.wlRequestId, error: e.message }));
  }
  res.status(202).json({ message: "If that email has an account, a reset link is on its way." });
});


// ── Cases (read only) ──
router.get("/v1/cases", requireCompanyUser, limiters.wlCompanyReadLimiter, async (req, res, next) => {
  try {
    const parsed = parseListQuery(req.query);
    if (!parsed.ok) return res.status(400).json({ message: parsed.message });
    res.json(await cases.listCases(req.wlCompany.partnerId, parsed.value));
  } catch (e) { next(e); }
});

router.get("/v1/cases/:id", requireCompanyUser, limiters.wlCompanyReadLimiter, async (req, res, next) => {
  try {
    const c = await cases.getCase(req.wlCompany.partnerId, req.params.id);
    if (!c) return res.status(404).json({ message: "Case not found." });
    await audit("case_viewed", { user: req.wlCompany.user, partner: req.wlCompany.partnerId, caseId: c.id, ip: ctxOf(req).ip, requestId: req.wlRequestId });
    res.json({ case: c });
  } catch (e) { next(e); }
});

router.get("/v1/summary", requireCompanyUser, limiters.wlCompanyReadLimiter, async (req, res, next) => {
  try { res.json(await cases.summary(req.wlCompany.partnerId)); } catch (e) { next(e); }
});

router.use((err, req, res, next) => {
  console.error(JSON.stringify({ at: "wl-company-error", requestId: req.wlRequestId, error: err.message }));
  if (res.headersSent) return next(err);
  res.status(500).json({ message: "Something went wrong." });
});

module.exports = router;
