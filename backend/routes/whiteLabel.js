// Patient-facing white label API, mounted at /api/white-label.
//
//   public:   GET  /partners/:slug/public     branding for the sign-in/error screens
//             POST /session                   partner token -> signed-in session (tokens in the JSON body, never cookies)
//             POST /session/refresh           rotate the refresh token
//             POST /session/logout            end the session
//   signed in (verifyUserToken + whiteLabelOnly):
//             GET  /me                        the patient, partner and policy for this session
//             GET  /appointments/upcoming     open requests (Home)
//             GET  /booking/options           struck-through price and the booking limits
//             GET  /slots                     request slots for one day (?date=YYYY-MM-DD&tz=Area/City)
//             POST /appointments              send a covered booking request (Appointment + PartnerCase)
//             GET  /appointments              all of the patient's bookings with counts (?stage=pending|confirmed|completed)
//             GET  /notifications             the bell: latest items and the unread count
//             POST /notifications/read        mark them all read
//
// Every signed-in query is filtered by this patient (req.whiteLabel.user) and this partner (req.whiteLabel.partner).
// Documents are added in a later phase and use the same two middlewares.
const express = require("express");
const Partner = require("../models/Partner");
const WhiteLabelSession = require("../models/WhiteLabelSession");
const Appointment = require("../models/Appointment");
const { verifyUserToken } = require("../middleware/verifyToken");
const { whiteLabelOnly } = require("../middleware/whiteLabelAuth");
const { whiteLabelSessionLimiter, whiteLabelRefreshLimiter, whiteLabelPublicLimiter, whiteLabelBookingLimiter } = require("../middleware/rateLimiters");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const booking = require("../services/whiteLabel/bookingService");
const { syncBooking } = require("../services/whiteLabel/bookingSync");
const { notifyAppointmentBooked } = require("../utils/bookingNotifications");
const { notifyAdminAppointmentBooked } = require("../utils/adminNotifications");
const { logReportOutcome, reportsWarning } = require("../utils/bookingReports");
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

// ── Booking ──────────────────────────────────────────────────────────────────

const signedIn = [verifyUserToken, whiteLabelOnly];
const CARD_FIELDS = "doctorId specialty category condition problem consultationType date time status appointmentDateTimeUtc patientTimezone bookedAt createdAt";
// Only this patient's covered bookings with this partner.
const ownBookings = (req) => ({
  patientId: req.whiteLabel.user._id,
  "billing.type": "partner",
  "billing.partner": req.whiteLabel.partner._id,
});

router.get(
  "/booking/options",
  ...signedIn,
  wrap(async (req, res) => {
    const { config } = req.whiteLabel;
    return res.json({
      listPrice: await booking.listPrice(config),
      consentVersion: booking.CONSENT_VERSION,
      reasonMax: booking.REASON_MAX,
      problemMax: booking.PROBLEM_MAX,
      slotMinutes: config.booking.slotMinutes,
    });
  })
);

router.get(
  "/slots",
  ...signedIn,
  wrap(async (req, res) => {
    const { partner, config } = req.whiteLabel;
    return res.json(await booking.getSlots({ partner, config, date: String(req.query.date || ""), timezone: String(req.query.tz || "") }));
  })
);

router.post(
  "/appointments",
  ...signedIn,
  whiteLabelBookingLimiter,
  wrap(async (req, res) => {
    const { user, partner, config } = req.whiteLabel;
    const { appointment, partnerCase, checkedReports } = await booking.createBooking({ req, partner, config, user, body: req.body || {} });

    const io = req.app.get("io");
    if (io) {
      const event = { appointmentId: appointment._id, patientId: user._id, doctorId: null, status: appointment.status, date: appointment.date, time: appointment.time };
      io.to("admin_room").emit("new-appointment", event);
      io.to(`patient_${user._id}`).emit("appointment-updated", { appointmentId: appointment._id, status: appointment.status });
    }
    logReportOutcome(checkedReports, { patientId: String(user._id), bookingId: String(appointment._id), kind: "white-label" });
    const warning = reportsWarning(checkedReports);
    const created = await Appointment.findById(appointment._id).select(CARD_FIELDS).lean();
    res.status(201).json({ appointment: serializeAppointmentCard(created), caseNumber: partnerCase.caseNumber, ...(warning ? { warning } : {}) });

    // After the response; none of these can fail the booking. The patient mail is addressed to the internal login
    // address, so the Q10 gate in sendEmail decides (real address only when the partner allows patient emails).
    void syncBooking(appointment, "received");
    notifyAppointmentBooked({ appointment, patient: user.toObject(), doctor: null });
    void notifyAdminAppointmentBooked({ appointment, doctor: null });
  })
);

const STAGES = ["pending", "confirmed", "completed"];

router.get(
  "/appointments",
  ...signedIn,
  wrap(async (req, res) => {
    const rows = await Appointment.find({ ...ownBookings(req), status: { $ne: "cancelled" } })
      .select(CARD_FIELDS)
      .populate("doctorId", "name")
      .sort({ appointmentDateTimeUtc: -1, createdAt: -1 })
      .limit(200)
      .lean();
    const cards = rows.map(serializeAppointmentCard).filter((c) => STAGES.includes(c.stage));
    const counts = Object.fromEntries(STAGES.map((k) => [k, cards.filter((c) => c.stage === k).length]));
    const stage = STAGES.includes(req.query.stage) ? req.query.stage : "";
    // Open requests soonest first; completed ones newest first.
    const items = (stage ? cards.filter((c) => c.stage === stage) : cards).sort((a, b) =>
      a.stage === "completed" && b.stage === "completed" ? (b.startsAt > a.startsAt ? 1 : -1) : a.stage === "completed" ? 1 : b.stage === "completed" ? -1 : a.startsAt > b.startsAt ? 1 : -1
    );
    return res.json({ counts, items });
  })
);

// ── Bell ─────────────────────────────────────────────────────────────────────

const ownNotifications = (req) => ({ user: req.whiteLabel.user._id, partner: req.whiteLabel.partner._id });

router.get(
  "/notifications",
  ...signedIn,
  wrap(async (req, res) => {
    const [rows, unread] = await Promise.all([
      WhiteLabelNotification.find(ownNotifications(req)).sort({ createdAt: -1 }).limit(30).lean(),
      WhiteLabelNotification.countDocuments({ ...ownNotifications(req), readAt: null }),
    ]);
    return res.json({
      unread,
      items: rows.map((n) => ({ id: String(n._id), type: n.type, text: n.text, appointmentId: String(n.appointment), createdAt: n.createdAt, read: Boolean(n.readAt) })),
    });
  })
);

router.post(
  "/notifications/read",
  ...signedIn,
  wrap(async (req, res) => {
    await WhiteLabelNotification.updateMany({ ...ownNotifications(req), readAt: null }, { $set: { readAt: new Date() } });
    return res.json({ unread: 0 });
  })
);

module.exports = router;
