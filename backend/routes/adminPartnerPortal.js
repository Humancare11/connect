// New partner dashboard, team side: /api/admin/partner-cases/portal/*. Mounted inside routes/adminPartnerCases.js after
// its admin check, so every route here is admin and super admin only.
const express = require("express");
const { portalEnabled, videoEnabled, caseAdminEmailEnabled, doctorEmailEnabled } = require("../services/partnerPortal/switches");
const { withAlerts } = require("../services/partnerPortal/alerts");
const { markPaid, listBills } = require("../services/partnerPortal/bills");
const { addCaseRoutes, handle } = require("../services/partnerPortal/http");
const User = require("../models/User");
const { listPartners, listLinks, liveIn } = require("../services/partnerPortal/cases");

const router = express.Router();
router.use(withAlerts);

// GET /api/admin/partner-cases/portal/config - which pages to show. Never cached.
router.get("/config", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ enabled: portalEnabled(), video: videoEnabled(), caseAdminEmail: caseAdminEmailEnabled(), doctorEmail: doctorEmailEnabled() });
});

// The login token has no name, and the history of a case needs one: who did it.
router.use(async (req, res, next) => {
  if (req.method === "POST" && !/\/(search|files)$/.test(req.path) && portalEnabled()) {
    const user = await User.findById(req.user.id).select("name").lean().catch(() => null);
    req.adminName = user?.name;
  }
  next();
});
addCaseRoutes(router, (req) => ({ side: "team", id: req.user.id, name: req.adminName || req.user.email || "Admin", role: req.user.role }));

// For the form: active companies that use the partner dashboard (never white label).
router.get("/partners", handle("partners", async (req, res) => res.json(await listPartners())));

// The Video links page, and who is in the rooms now.
const team = (req) => ({ side: "team", id: req.user.id });
router.post("/links/search", handle("links", async (req, res) => {
  const { skip, limit } = req.body || {}, whole = (v, max, usual) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : usual);
  res.json(await listLinks(team(req), { skip: whole(skip, 1e6, 0), limit: whole(limit, 1000, 20) }, req.app));
}));
router.post("/links/live/search", handle("live", async (req, res) => res.json(await liveIn(team(req), req.app, req.body?.ids))));

// A bill on the Bills page, with or without a case.
router.post("/bills/:id/paid", handle("paid", async (req, res) => {
  const who = { side: "team", id: req.user.id, name: req.adminName || req.user.email || "Admin", role: req.user.role };
  await markPaid(who, req.params.id);
  res.json(await listBills(who));
}));

module.exports = router;
