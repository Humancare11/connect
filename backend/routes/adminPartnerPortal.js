// New partner dashboard, team side: /api/admin/partner-cases/portal/*. Mounted inside routes/adminPartnerCases.js after
// its admin check, so every route here is admin and super admin only.
const express = require("express");
const { portalEnabled, videoEnabled, caseAdminEmailEnabled } = require("../services/partnerPortal/switches");
const { markPaid, listBills } = require("../services/partnerPortal/bills");
const { addCaseRoutes, handle } = require("../services/partnerPortal/http");
const User = require("../models/User");
const { listDoctors, listPartners } = require("../services/partnerPortal/cases");

const router = express.Router();

// GET /api/admin/partner-cases/portal/config - which pages to show. Never cached.
router.get("/config", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ enabled: portalEnabled(), video: videoEnabled(), caseAdminEmail: caseAdminEmailEnabled() });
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

// For the forms: approved doctors, and active companies that use the partner dashboard (never white label).
router.get("/doctors", handle("doctors", async (req, res) => res.json(await listDoctors())));
router.get("/partners", handle("partners", async (req, res) => res.json(await listPartners())));

// A bill on the Bills page, with or without a case.
router.post("/bills/:id/paid", handle("paid", async (req, res) => {
  const who = { side: "team", id: req.user.id, name: req.adminName || req.user.email || "Admin", role: req.user.role };
  await markPaid(who, req.params.id);
  res.json(await listBills(who));
}));

module.exports = router;
