// Email to the partner when our team sends a doctor, a time and a price: open the case and approve.
//
// planOfferEmail runs inside the change of the case: only an offer with a new id gets an email, so a second press sends
// nothing. sendOfferEmail runs after the answer and never throws.
//
// Never in it: who the patient is, what is wrong, what we pay the doctor, notes of our team, or the free-text note.
//
// Switch: PARTNER_CASE_OFFER_EMAIL. OFF unless it is exactly true.
const mailer = require("./sendEmail");
const Partner = require("../models/Partner");
const User = require("../models/User");
const { offerEmailEnabled } = require("../services/partnerPortal/switches");
const { serviceName } = require("../services/partnerPortal/services");
const { money } = require("../services/partnerPortal/flow");
const { visitTime } = require("./partnerCaseDoctorEmail")._internals;

const OUR_ROLES = ["admin", "superadmin", "paymentadmin", "employeeadmin"];
const frontendBase = () => String(process.env.FRONTEND_URL || "https://humancareconnect.co").split(",")[0].trim().replace(/\/+$/, "");

// `before` is the offer's id before the action. Returns the email to send, or null.
function planOfferEmail(doc, action, { before }) {
  const { offer, stage } = doc.portal;
  if (!offerEmailEnabled() || action !== "offer" || offer.id === before) return null;
  return { covered: stage === "approved" }; // the price is inside what the partner already approved
}

// The person who sent the case. When our team added it, or the login is not in use any more: the company's own address.
async function recipientOf(doc, partner) {
  const user = await User.findById(doc.submittedBy).select("email role partner accountDisabled").lean();
  if (user?.email && user.role === "partner" && !user.accountDisabled && String(user.partner) === String(doc.partner)) return user.email;
  const to = partner?.contactEmail || "";
  return to && !(await User.exists({ email: to, role: { $in: OUR_ROLES } })) ? to : "";
}

function payloadOf(doc, { covered }, company) {
  const o = doc.portal.offer;
  return {
    subject: covered ? `Case ${doc.caseNumber}: a doctor is assigned` : `Case ${doc.caseNumber}: please approve the price`,
    badge: covered ? "Doctor assigned" : "Price to approve",
    greeting: `Hello ${company || "Partner"},`,
    intro: covered
      ? "We assigned a doctor to your case. The price is inside the amount that you already approved, so you do not have to approve anything."
      : "We found a doctor for your case. Please open the case and approve the price. The visit is not booked before that.",
    rows: [
      ["Case number", doc.caseNumber],
      ["Service", serviceName(doc.serviceType)],
      ["Doctor", o.doctor],
      ["Visit", visitTime(o.at, doc.portal.zone)],
      ["Price", money(o.feeCents, o.currency)],
    ],
    ctaUrl: `${frontendBase()}/partner-dashboard/cases/${encodeURIComponent(String(doc._id))}`,
    ctaLabel: covered ? "Open the case" : "Open and approve",
  };
}

async function sendOfferEmail(doc, plan) {
  try {
    const partner = await Partner.findById(doc.partner).select("companyName contactEmail").lean();
    const to = await recipientOf(doc, partner);
    if (to) await mailer.sendBookingNotificationEmail(to, payloadOf(doc, plan, partner?.companyName));
    else console.warn("[partner-case-offer-email] this partner has no email address; skipping.");
  } catch (err) {
    console.error("[partner-case-offer-email] the email failed (non-fatal):", err.message);
  }
}

module.exports = { planOfferEmail, sendOfferEmail };
