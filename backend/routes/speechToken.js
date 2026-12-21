const express = require("express");
const mongoose = require("mongoose");
const { verifyToken } = require("../middleware/verifyToken");
const { speechTokenLimiter } = require("../middleware/rateLimiters");
const { decideAppointmentAccess } = require("../utils/appointmentRoomAccess");
const { resolveParticipantAccess, hintFrom } = require("../utils/participantIdentity");
const { recordSecurityEvent } = require("../utils/securityMonitor");
const { isTranscriptionEnabled, getMaxTokensPerAppointment, getTranscriptMode, getTokenBudgetPerHour } = require("../utils/speech/config");
const { consentAllowsTranscription } = require("../utils/speech/transcriptNotice");
const { createSpeechTokenService, SpeechTokenError } = require("../utils/speech/speechTokenService");
const { callReport } = require("../utils/speech/callReport");

// GET /api/speech-token?appointmentId=<id>
//
// Gives a participant of a live (confirmed, not finished) appointment a 10-minute Azure Speech token for the call's live
// transcript / translation. Only the booking's own patient and doctor get one; admins and everyone else are refused, so a
// token can only be minted for a real consultation. Feature flag: TRANSCRIPTION_ENABLED (default off, answers 404).
// Nothing here ever logs or returns the Azure key, and a token is never logged.

const DENIED = {
  invalid_appointment: [400, "A valid appointmentId is required."],
  appointment_not_found: [404, "Appointment not found."],
  not_participant: [403, "You are not a participant of this appointment."],
  appointment_ended: [403, "This appointment has ended."],
  not_confirmed: [403, "This appointment is not confirmed yet."],
  server_error: [503, "Could not check the appointment. Please try again."],
};

function createSpeechTokenRouter({
  auth = verifyToken,
  limiter = speechTokenLimiter,
  service = createSpeechTokenService(),
  decideAccess = decideAppointmentAccess,
  isEnabled = isTranscriptionEnabled,
  maxPerAppointment = getMaxTokensPerAppointment,
  budgetPerHour = getTokenBudgetPerHour,
  mode = getTranscriptMode,
  consentAllows = consentAllowsTranscription,
  report = callReport,
  warn = (line) => console.warn(line),
} = {}) {
  const router = express.Router();
  const apptOf = (req) => (typeof req.query.appointmentId === "string" && mongoose.isValidObjectId(req.query.appointmentId) ? req.query.appointmentId : "invalid");
  const roleOf = (role) => (role === "doctor" ? "doctor" : role === "user" ? "patient" : "other");

  // Every refusal by the rate limiter (it answers before the handler) is logged: codes and counts only, never a token.
  const watchLimiter = (req, res, next) => {
    res.on("finish", () => {
      if (res.statusCode !== 429 || res.locals.speechToken429Logged) return;
      const appointmentId = apptOf(req);
      warn(`[speech-token] 429 code=rate_limited appt=${appointmentId} role=${roleOf(req.user && req.user.role)} limit=20/10min`);
      try { report.tokenRefused(appointmentId, req.user && req.user.role, "rate_limited"); } catch { /* logging only */ }
    });
    next();
  };

  // Feature off: behave exactly like a route that does not exist.
  const gate = (req, res, next) => (isEnabled() ? next() : res.status(404).json({ msg: "Not found." }));

  router.get("/", gate, auth, watchLimiter, limiter, async (req, res) => {
    res.set("Cache-Control", "no-store");
    const appointmentId = typeof req.query.appointmentId === "string" ? req.query.appointmentId : "";
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({ msg: DENIED.invalid_appointment[1], code: "invalid_appointment" });
    }

    // The browser may hold several logins (doctor + another patient): use the identity that belongs to THIS appointment.
    const resolved = await resolveParticipantAccess(req, appointmentId, decideAccess, { hint: hintFrom(req) });
    if (!resolved.identity) {
      return res.status(403).json({ msg: DENIED.not_participant[1], code: "not_participant" });
    }
    const { userId } = resolved.identity;
    const access = resolved.access;
    if (!access.allowed) {
      const [status, msg] = DENIED[access.reason] || DENIED.server_error;
      if (access.reason === "not_participant") {
        recordSecurityEvent(req, {
          type: "unauthorized_access",
          severity: "medium",
          title: "Speech token requested for an appointment the user is not part of",
          resource: "SpeechToken",
          resourceId: appointmentId,
        });
      }
      return res.status(status).json({ msg, code: access.reason });
    }

    // consent mode: no token (so nothing can reach Azure) until both people have said yes and neither has turned it off since
    if (mode() === "consent") {
      let agreed = false;
      try {
        agreed = await consentAllows({ kind: access.kind, appointmentId, current: true });
      } catch (err) {
        console.error("[speech-token] could not check consent:", err?.name || "error");
        return res.status(503).json({ msg: DENIED.server_error[1], code: "server_error" });
      }
      if (!agreed) return res.status(403).json({ msg: "Both people must agree to the live translation first.", code: "consent_required" });
    }

    // SPEECH_TOKEN_BUDGET_PER_HOUR (default 60): a rolling hourly budget, refused with Retry-After so the browser pauses and tries again.
    const perHour = budgetPerHour();
    if (perHour > 0 && typeof service.allowInBudget === "function") {
      const b = service.allowInBudget(appointmentId, userId, perHour);
      if (!b.ok) {
        res.locals.speechToken429Logged = true;
        warn(`[speech-token] 429 code=hourly_budget appt=${appointmentId} role=${roleOf(resolved.identity.role)} count=${b.count} budget=${perHour}/h retryAfterSec=${b.retryAfterSec}`);
        try { report.tokenRefused(appointmentId, resolved.identity.role, "hourly_budget"); } catch { /* logging only */ }
        res.set("Retry-After", String(b.retryAfterSec));
        return res.status(429).json({ msg: "Live translation is paused for a moment. It will try again by itself.", code: "hourly_budget", retryAfterSeconds: b.retryAfterSec });
      }
    } else if (!service.allowForAppointment(appointmentId, userId, maxPerAppointment())) {
      res.locals.speechToken429Logged = true;
      const count = typeof service.countFor === "function" ? service.countFor(appointmentId, userId) : -1;
      warn(`[speech-token] 429 code=appointment_cap appt=${appointmentId} role=${roleOf(resolved.identity.role)} count=${count} cap=${maxPerAppointment()}`);
      try { report.tokenRefused(appointmentId, resolved.identity.role, "appointment_cap"); } catch { /* logging only */ }
      return res.status(429).json({ msg: "The live translation limit for this appointment has been reached.", code: "appointment_cap" });
    }

    try {
      const { token, region, expiresInSeconds } = await service.getToken();
      try { report.tokenIssued(appointmentId, resolved.identity.role); } catch { /* logging only */ }
      return res.json({ token, region, expiresInSeconds });
    } catch (err) {
      if (err instanceof SpeechTokenError) {
        const msg = err.code === "not_configured" ? "Live translation is not configured." : "The speech service is unavailable. Please try again.";
        return res.status(err.httpStatus).json({ msg, code: err.code });
      }
      console.error("[speech-token] unexpected error:", err?.name || "error");
      return res.status(500).json({ msg: "Could not issue a speech token." });
    }
  });

  return router;
}

module.exports = createSpeechTokenRouter();
module.exports.createSpeechTokenRouter = createSpeechTokenRouter;
