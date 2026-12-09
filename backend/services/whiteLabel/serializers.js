// Allow-list serializers: each builds a new object field by field and never spreads a document, so a field added to a
// model later (or an admin-only one) cannot leak to a partner's customer by accident.
const { getConfig } = require("./partnerConfig");

// What the page may know about a partner. No keys, origins, webhook, invoice or eligibility settings.
function serializePartnerPublic(partner) {
  const c = getConfig(partner);
  return {
    slug: partner.slug,
    name: partner.companyName,
    logoKey: c.theme.logoKey || "",
    primaryColor: c.theme.primary,
    services: c.services,
    specialties: c.specialties,
  };
}

// The signed-in partner view adds the displayed price and the booking rules the page needs to build its slots.
function serializePartnerForSession(partner) {
  const c = getConfig(partner);
  return {
    ...serializePartnerPublic(partner),
    priceDisplay: { amount: c.priceDisplay.amount, currency: c.priceDisplay.currency },
    booking: { windowStart: c.booking.windowStart, windowEnd: c.booking.windowEnd, slotMinutes: c.booking.slotMinutes },
  };
}

function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name || "",
    email: user.contactEmail || "",
    phone: user.mobile || "",
    dob: user.dob || "",
    gender: user.gender || "",
    country: user.country || "",
    city: user.city || "",
  };
}

function serializePolicy(user) {
  const wl = user.whiteLabel || {};
  return { number: wl.policyNumber || "", validTo: wl.policyValidTo || "" };
}

module.exports = { serializePartnerPublic, serializePartnerForSession, serializeUser, serializePolicy };
