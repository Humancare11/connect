// New partner dashboard, partner side: /api/partner/portal/*. Mounted inside routes/partner.js after its login and
// company checks, so every route here already has req.user and req.partnerId.
const express = require("express");
const { portalEnabled, videoEnabled, alertsEnabled } = require("../services/partnerPortal/switches");
const { addCaseRoutes } = require("../services/partnerPortal/http");

const router = express.Router();

// GET /api/partner/portal/config - which pages to show. Never cached, so switching off takes effect at once.
router.get("/config", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ enabled: portalEnabled(), video: videoEnabled(), ...(alertsEnabled() ? { alerts: true } : {}) });
});

addCaseRoutes(router, (req) => ({ side: "partner", partnerId: String(req.partnerId), id: req.user.id, name: req.partnerName || "Partner", role: "partner" }));

module.exports = router;
