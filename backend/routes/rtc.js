const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/verifyToken");
const { appClientMemory } = require("../utils/appClientMemory");
const { buildIceResponse } = require("../utils/iceServers");

// GET /api/rtc/ice-servers
// STUN plus short-lived TURN credentials minted for this request - see
// utils/iceServers.js. Requires any authenticated identity (doctor/user/admin);
// the credential isn't tied to a specific appointment, this is just to avoid
// handing out relay credentials to anonymous callers.
router.get("/ice-servers", verifyToken, async (req, res) => {
  try {
    appClientMemory.remember(req.user?.id, req.headers); // for the call report
    res.json(await buildIceResponse({ identifier: req.user?.id, cacheKey: `user:${req.user?.id}`, logTag: "rtc" }));
  } catch (error) {
    console.error("[rtc] ice-servers failed:", error);
    res.status(500).json({ msg: "Failed to fetch ICE server configuration." });
  }
});

module.exports = router;
