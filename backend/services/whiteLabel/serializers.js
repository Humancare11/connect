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
    primaryColor: c.brand.main,
    // The design's --b / --bd / --bs.
    brand: { main: c.brand.main, dark: c.brand.dark, soft: c.brand.soft },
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
    state: user.state || "",
    address: user.whiteLabel?.address || "",
  };
}

function serializePolicy(user) {
  const wl = user.whiteLabel || {};
  return { number: wl.policyNumber || "", validTo: wl.policyValidTo || "" };
}

// How the page groups an appointment. "pending" covers everything before the doctor confirms (new request, doctor
// assigned, legacy "upcoming"/"requested"); only a doctor's confirm makes it "confirmed".
const STAGE_BY_STATUS = {
  pending: "pending", upcoming: "pending", requested: "pending", assigned: "pending",
  confirmed: "confirmed", complete: "completed", completed: "completed", cancelled: "cancelled",
};

// Tracker position for a pending request: 0 request received, 1 sent to a doctor, 2 doctor confirmed.
function trackerStep(status, hasDoctor) {
  if (STAGE_BY_STATUS[status] !== "pending") return 2;
  return hasDoctor ? 1 : 0;
}

// One appointment as the page's card. Only these fields; never payment, admin, entry, source or doctor-contact data.
// `doctorId` may be populated ({ name }) or a bare id.
function serializeAppointmentCard(appt) {
  const doctor = appt.doctorId && typeof appt.doctorId === "object" && appt.doctorId.name ? appt.doctorId : null;
  const stage = STAGE_BY_STATUS[appt.status];
  return {
    id: String(appt._id),
    stage: stage || "pending",
    step: trackerStep(appt.status, !!appt.doctorId),
    specialty: appt.specialty || appt.category || "",
    reason: appt.condition || "",
    problem: appt.problem || "",
    consultationType: appt.consultationType || "video",
    // Where a house call or clinic visit happens; empty for video. The clinic is chosen by the care team and only shown
    // once the doctor has confirmed the visit; until then the patient sees just the city it will be near.
    visit: appt.visit
      ? {
          address: appt.visit.address || "",
          // The patient's own address and ZIP (house call and clinic visit); "" on older bookings.
          patientAddress: appt.visit.patientAddress || appt.visit.address || "",
          zip: appt.visit.zip || "",
          clinicName: stage === "confirmed" || stage === "completed" ? appt.visit.clinicName || "" : "",
          clinicAddress: stage === "confirmed" || stage === "completed" ? appt.visit.clinicAddress || "" : "",
          city: appt.visit.city || "",
        }
      : null,
    // Where the patient said they are, and whether they asked for the earliest time.
    locationCountry: appt.patientCountry || "",
    locationState: appt.patientState || "",
    locationCity: appt.patientCity || "",
    asap: appt.asap === true,
    date: appt.date || "",
    time: appt.time || "",
    // The exact instant and the patient's zone, so the page shows the time as the patient sees it.
    startsAt: appt.appointmentDateTimeUtc ? new Date(appt.appointmentDateTimeUtc).toISOString() : "",
    timezone: appt.patientTimezone || "",
    doctorName: doctor ? doctor.name : "",
    // When the request was made (Recent Activity), never the payment or admin timestamps.
    bookedAt: appt.bookedAt ? new Date(appt.bookedAt).toISOString() : appt.createdAt ? new Date(appt.createdAt).toISOString() : "",
  };
}

module.exports = {
  STAGE_BY_STATUS,
  serializeAppointmentCard, serializePartnerPublic, serializePartnerForSession, serializeUser, serializePolicy };
