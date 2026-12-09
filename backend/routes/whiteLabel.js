// Patient-facing white label API, mounted at /api/white-label.
//
//   public:   GET  /partners/:slug/public     branding for the sign-in/error screens
//             POST /session                   partner token -> signed-in session (tokens in the JSON body, never cookies)
//             POST /session/refresh           rotate the refresh token
//             POST /session/logout            end the session
//   signed in (verifyUserToken + whiteLabelOnly):
//             GET  /me                        the patient, partner and policy for this session
//
// Booking, appointments and documents are added in later phases and use the same two middlewares.
const express = require("express");
const Partner = require("../models/Partner");
const WhiteLabelSession = require("../models/WhiteLabelSession");
const Appointment = require("../models/Appointment");
const { verifyUserToken } = require("../middleware/verifyToken");
const { whiteLabelOnly } = require("../middleware/whiteLabelAuth");
const { whiteLabelSessionLimiter, whiteLabelRefreshLimiter, whiteLabelPublicLimiter } = require("../middleware/rateLimiters");
const { WhiteLabelError } = require("../services/whiteLabel/errors");
const { getConfig } = require("../services/whiteLabel/partnerConfig");
const { verifyPartnerToken, sentFields } = require("../services/whiteLabel/tokenVerifier");
const { assertEligible } = require("../services/whiteLabel/eligibilityService");
const { consumeToken, startSession, refreshSession, endSession } = require("../services/whiteLabel/sessionService");
const { serializePartnerPublic, serializePartnerForSession, serializeUser, serializePolicy, serializeAppointmentCard } = require("../services/whiteLabel/serializers");

const router = express.Router();
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;

// One error path for the whole file. Expected failures carry a stable `code`; anything else is logged by name only
// (never the request body, a token, or a message that could contain either) and answered generically.
function respondError(res, err) {
  if (err instanceof WhiteLabelError) return res.status(err.status).json({ code: err.code, msg: err.message });
  console.error("[whiteLabel] unexpected error:", err?.name || "Error");
  return res.status(500).json({ msg: "Something went wrong. Please try again." });
}

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((err) => respondError(res, err));

router.get(
  "/partners/:slug/public",
  whiteLabelPublicLimiter,
  wrap(async (req, res) => {
    const slug = String(req.params.slug || "").toLowerCase();
    const partner = SLUG_RE.test(slug) ? await Partner.findOne({ slug, status: "active" }) : null;
    if (!partner || !getConfig(partner).enabled) return res.status(404).json({ msg: "Not found." });
    return res.json(serializePartnerPublic(partner));
  })
);

router.post(
  "/session",
  whiteLabelSessionLimiter,
  wrap(async (req, res) => {
    const verified = await verifyPartnerToken(req.body?.token);
    // Policy first, token use second: if the partner's server is briefly down the customer can retry with the same link.
    await assertEligible(verified);
    await consumeToken(verified.partner._id, verified.jti, verified.expiresAt);
    const { user, tokens } = await startSession({
      partner: verified.partner,
      claims: verified.claims,
      sentFields: sentFields(verified.claims),
    });
    return res.json({
      ...tokens,
      user: serializeUser(user),
      partner: serializePartnerForSession(verified.partner),
      policy: serializePolicy(user),
      readOnlyFields: sentFields(verified.claims),
    });
  })
);

router.post(
  "/session/refresh",
  whiteLabelRefreshLimiter,
  wrap(async (req, res) => {
    const { tokens } = await refreshSession(req.body?.refreshToken);
    return res.json(tokens);
  })
);

router.post(
  "/session/logout",
  whiteLabelRefreshLimiter,
  wrap(async (req, res) => {
    await endSession(req.body?.refreshToken);
    return res.json({ ok: true });
  })
);

router.get(
  "/me",
  verifyUserToken,
  whiteLabelOnly,
  wrap(async (req, res) => {
    const { user, partner } = req.whiteLabel;
    const record = await WhiteLabelSession.findOne({ session: req.user.sid, user: user._id }).select("sentFields").lean();
    return res.json({
      user: serializeUser(user),
      partner: serializePartnerForSession(partner),
      policy: serializePolicy(user),
      readOnlyFields: record?.sentFields || [],
    });
  })
);

// The customer's open requests (pending or confirmed), soonest first, for the Home "Upcoming" card. Scoped to this
// customer's own appointments; the full lists and filters arrive with booking.
router.get(
  "/appointments/upcoming",
  verifyUserToken,
  whiteLabelOnly,
  wrap(async (req, res) => {
    const items = await Appointment.find({ patientId: req.whiteLabel.user._id, status: { $in: ["upcoming", "pending", "requested", "assigned", "confirmed"] } })
      .select("doctorId specialty category condition problem consultationType date time status appointmentDateTimeUtc createdAt")
      .populate("doctorId", "name")
      .sort({ appointmentDateTimeUtc: 1, createdAt: -1 })
      .limit(20)
      .lean();
    return res.json({ items: items.map(serializeAppointmentCard) });
  })
);

module.exports = router;
