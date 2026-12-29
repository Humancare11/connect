// New partner dashboard, team side: /api/admin/partner-cases/portal/*. Mounted inside routes/adminPartnerCases.js after
// its admin check, so every route here is admin and super admin only.
const express = require("express");
const { portalEnabled, videoEnabled, caseAdminEmailEnabled } = require("../services/partnerPortal/switches");

const router = express.Router();

// GET /api/admin/partner-cases/portal/config - which pages to show. Never cached.
router.get("/config", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ enabled: portalEnabled(), video: videoEnabled(), caseAdminEmail: caseAdminEmailEnabled() });
});

module.exports = router;
