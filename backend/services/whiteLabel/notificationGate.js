// Q10: a white label patient gets no Humancare email or push (booking received, doctor assigned, confirmed, reminders,
// documents, ...) unless their partner turned the switch on (Partner.whiteLabel.notifications.patientEmail /
// patientPush, both off by default). Admin and doctor messages are never affected. The in-app bell always works.
//
// Applied at the two lowest points every patient message passes through, so no sender can forget it:
//   - utils/sendEmail.js sendMail(): a white label account's `email` is an internal, undeliverable login address
//     (<id>.<slug>@wl.humancareconnect.invalid). Mail to it is either re-addressed to the real `contactEmail`
//     (switch on) or dropped (switch off). Every other recipient passes through untouched.
//   - utils/pushNotifications.js sendPushToUser(): skipped for a white label account unless patientPush is on.
const User = require("../../models/User");
const Partner = require("../../models/Partner");
const { getConfig, isWhiteLabelPartner } = require("./partnerConfig");

const INTERNAL_EMAIL_DOMAIN = "wl.humancareconnect.invalid";

const isInternalAddress = (address) => String(address || "").trim().toLowerCase().endsWith(`@${INTERNAL_EMAIL_DOMAIN}`);

// "a@x, b@y" / ["a@x", {address}] -> ["a@x", "b@y"]
function splitRecipients(to) {
  const list = Array.isArray(to) ? to : String(to || "").split(",");
  return list
    .map((entry) => (entry && typeof entry === "object" ? entry.address : entry))
    .map((entry) => String(entry || "").trim())
    .filter(Boolean);
}

async function partnerSwitches(partnerId) {
  if (!partnerId) return null;
  const partner = await Partner.findById(partnerId).select("kind whiteLabel").lean();
  return partner && isWhiteLabelPartner(partner) ? getConfig(partner).notifications : null;
}

// The real address for one internal address, or "" when the patient must not be emailed.
async function deliverableAddress(internal) {
  const user = await User.findOne({ email: internal.toLowerCase() }).select("partner externalId contactEmail").lean();
  if (!user || !user.partner || !user.externalId) return "";
  const switches = await partnerSwitches(user.partner);
  return switches?.patientEmail === true && user.contactEmail ? user.contactEmail : "";
}

// The `to` to actually use: unchanged when it has no internal address; otherwise each internal address replaced by
// the real one or removed. "" means: send nothing. On a lookup error the internal address is removed (never mailed).
async function routeEmailRecipients(to) {
  const recipients = splitRecipients(to);
  if (!recipients.some(isInternalAddress)) return to;
  const out = [];
  for (const address of recipients) {
    if (!isInternalAddress(address)) out.push(address);
    else {
      try {
        const real = await deliverableAddress(address);
        if (real) out.push(real);
      } catch (err) {
        console.error("[whiteLabel] email recipient check failed:", err?.name || "Error");
      }
    }
  }
  return [...new Set(out)].join(", ");
}

// False for a white label patient whose partner has pushes off (or on any lookup error); true for everyone else.
async function pushAllowedFor(user) {
  if (!user || !user.partner || !user.externalId || user.role !== "user") return true;
  try {
    const switches = await partnerSwitches(user.partner);
    return switches?.patientPush === true;
  } catch (err) {
    console.error("[whiteLabel] push check failed:", err?.name || "Error");
    return false;
  }
}

module.exports = { INTERNAL_EMAIL_DOMAIN, isInternalAddress, routeEmailRecipients, pushAllowedFor, splitRecipients };
