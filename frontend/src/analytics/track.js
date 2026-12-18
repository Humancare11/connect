// Analytics events for Google Tag Manager, pushed to window.dataLayer only (no gtag, no direct GA4/Clarity calls).
//
// Privacy rule: an event carries ONLY the allow-listed parameters below, and only short machine values (codes,
// numbers, currency codes). Names, emails, phone numbers, symptoms, condition names, free text typed by the
// patient, appointment ids, payment ids and any other personal or health data are never sent: anything that is
// not on the allow-list, or does not look like a short code, is dropped here before it reaches the dataLayer.
//
// track() never throws, so a call placed next to a booking, payment or login step can never change what that
// step does. Events pushed before Google Tag Manager is loaded stay in window.dataLayer and are only sent if the
// visitor accepts analytics cookies (see src/analytics/gtm.js).

export const ANALYTICS_EVENTS = new Set([
  "booking_start",
  "booking_step",
  "booking_complete",
  "payment_start",
  "payment_success",
  "payment_failed",
  "sign_up",
  "login",
]);

const CODE = /^[A-Za-z0-9_.-]{1,40}$/;
const PARAM_RULES = {
  service_type: (v) => ["consultation", "service", "pcp"].includes(v),
  value: (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
  currency: (v) => typeof v === "string" && /^[A-Z]{3}$/.test(v),
  payment_provider: (v) => ["stripe", "paypal", "razorpay"].includes(v),
  method: (v) => ["email", "google", "apple"].includes(v),
  step_name: (v) => typeof v === "string" && CODE.test(v),
  reason_code: (v) => typeof v === "string" && CODE.test(v),
};

// Keeps only allow-listed parameters whose values pass their rule.
export function sanitizeParams(params) {
  const out = {};
  if (!params || typeof params !== "object") return out;
  for (const [key, rule] of Object.entries(PARAM_RULES)) {
    let value = params[key];
    if (key === "value" && typeof value === "string" && value.trim() !== "") value = Number(value);
    if (key === "currency" && typeof value === "string") value = value.toUpperCase();
    if (value !== undefined && value !== null && rule(value)) out[key] = value;
  }
  return out;
}

// Coarse booking flow type for service_type: never the medical category, specialty or condition.
export function bookingServiceType(selection) {
  if (selection?.isServiceBooking) return "service";
  if (selection?.isPcpBooking) return "pcp";
  return "consultation";
}

export function track(event, params) {
  try {
    if (typeof window === "undefined" || !ANALYTICS_EVENTS.has(event)) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...sanitizeParams(params) });
  } catch {
    // Analytics must never break the page.
  }
}
