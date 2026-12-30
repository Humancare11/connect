// On/off switches for the new partner dashboard. Every switch is off unless its variable is exactly "true" (any case,
// spaces ignored): unset, empty, a typo, "1" or "yes" all mean off. Read on every call.
const isTrue = (value) => String(value ?? "").trim().toLowerCase() === "true";

const portalEnabled = () => isTrue(process.env.PARTNER_PORTAL_V2);
// Video links are part of the new dashboard, so this one does nothing while the dashboard itself is off.
const videoEnabled = () => portalEnabled() && isTrue(process.env.PARTNER_PORTAL_VIDEO);
// Independent of the dashboard switch: it also covers cases sent with the old form.
const caseAdminEmailEnabled = () => isTrue(process.env.PARTNER_CASE_ADMIN_EMAIL);
// Emails to the doctor of a case.
const doctorEmailEnabled = () => isTrue(process.env.PARTNER_CASE_DOCTOR_EMAIL);
// The email to the partner with the price to approve.
const offerEmailEnabled = () => isTrue(process.env.PARTNER_CASE_OFFER_EMAIL);
// Spoken alerts and small messages on open dashboards. Part of the new dashboard, like the video links.
const alertsEnabled = () => portalEnabled() && isTrue(process.env.PARTNER_PORTAL_ALERTS);

module.exports = { portalEnabled, videoEnabled, caseAdminEmailEnabled, doctorEmailEnabled, offerEmailEnabled, alertsEnabled };
