// Email to every admin and superadmin when a partner sends a NEW case. Follows userRegistrationNotifications.js: one message
// per admin, the normal mailer, never throws, and called after the response, so a failed email cannot stop or slow a case.
// No patient name, complaint or other health detail. Never for white label bookings or cases that our own team adds.
//
// Switch: PARTNER_CASE_ADMIN_EMAIL. OFF unless it is exactly true.
const mailer = require("./sendEmail");
const bookingNotifications = require("./bookingNotifications");
const Partner = require("../models/Partner");
const PartnerCase = require("../models/PartnerCase");
const { caseAdminEmailEnabled } = require("../services/partnerPortal/switches");
const { serviceName } = require("../services/partnerPortal/services");

const URGENCY = { routine: "Routine", urgent: "Urgent", emergency: "Emergency" };
const frontendBase = () => String(process.env.FRONTEND_URL || "https://humancareconnect.co").split(",")[0].trim().replace(/\/+$/, "");
// Single line, no control characters, capped: safe for the subject and the table.
const oneLine = (value, max = 80) =>
  // eslint-disable-next-line no-control-regex
  String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

async function emailAdminsPartnerCase({ partnerCase } = {}) {
  try {
    if (!caseAdminEmailEnabled() || !partnerCase?._id || partnerCase.source === "white-label" || partnerCase.portal?.addedByTeam) return;

    const recipients = await bookingNotifications._internals.adminRecipients();
    if (!recipients.length) {
      console.warn("[partner-case-email] No active admin with an email found; skipping.");
      return;
    }
    // Whoever writes the time first sends the emails: a repeated request sends nothing.
    const claim = await PartnerCase.updateOne({ _id: partnerCase._id, adminEmailedAt: null }, { $set: { adminEmailedAt: new Date() } }, { timestamps: false });
    if (claim.modifiedCount !== 1) return;

    const partner = await Partner.findById(partnerCase.partner).select("companyName").lean();
    const company = oneLine(partner?.companyName) || "A partner", urgency = URGENCY[partnerCase.urgency] || "Routine";
    const payload = {
      subject: `New partner case ${partnerCase.caseNumber}${urgency === "Routine" ? "" : ` (${urgency})`}`,
      badge: "New Partner Case",
      greeting: "Hello Admin,",
      intro: `${company} sent a new case.`,
      rows: [
        ["Case number", partnerCase.caseNumber],
        ["Partner", company],
        ["Service", serviceName(partnerCase.serviceType)],
        ["Urgency", urgency],
      ],
      ctaUrl: `${frontendBase()}/admin-dashboard/partner-cases/${encodeURIComponent(String(partnerCase._id))}`,
      ctaLabel: "Open the case",
    };
    for (const to of recipients) {
      try {
        await mailer.sendBookingNotificationEmail(to, payload);
      } catch (err) {
        console.error("[partner-case-email] one email failed (non-fatal):", err.message);
      }
    }
  } catch (err) {
    console.error("[partner-case-email] could not send the new case email (non-fatal):", err.message);
  }
}

module.exports = { emailAdminsPartnerCase };
