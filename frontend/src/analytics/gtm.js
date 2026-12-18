// Google Tag Manager (and, through it, GA4 and Clarity) is loaded only after the visitor accepts analytics cookies,
// and at most once per page load. Before this, the GTM snippet sat in index.html and loaded for every visitor.
//
// Where it may load: public pages and the booking flow (category / service consultant, appointment booking steps,
// booking confirmation). Never on payment-link pages (/pay/<token>), the patient area (/user), login pages, staff
// dashboards or video calls: the same exclusions the live-chat visitor tracker uses, plus the superadmin price tool.
//
// Note: once GTM is loaded, a later in-app navigation to an excluded page does not unload it. Page-view redaction
// for those paths belongs in the GTM container (see the SEO morning report).

export const GTM_ID = "GTM-5DQTLVD4";
export const CONSENT_KEY = "cookieConsent";
export const CONSENT_EVENT = "hc:cookie-consent";

// Same list and matching as UNTRACKED_PREFIXES / isTrackablePath in src/features/livechat/useVisitorTracker.js
// (gtm.test.mjs fails if they drift apart). That module reads import.meta.env at load, so it is not imported here.
export const GTM_EXCLUDED_PREFIXES = [
  "/admin", "/adminauth", "/superadmin", "/payment-admin", "/employee", "/partner", "/doctor-dashboard",
  "/doctor-login", "/login", "/user", "/pay", "/payment", "/video-call", "/direct-video-call",
];
// Also never on the white label pages (/white-label/..., /white-label-company/...): their address carries the
// customer's sign-in token and the pages show health information. index.html on main skips GTM there for the same reason.
const EXTRA_EXCLUDED = ["/services-prices", "/white-label"]; // superadmin price tool, white label apps

export function isGtmAllowedPath(pathname) {
  const lower = String(pathname || "/").toLowerCase();
  if (EXTRA_EXCLUDED.some((p) => lower === p || lower.startsWith(`${p}/`) || lower.startsWith(`${p}-`))) return false;
  return !GTM_EXCLUDED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(`${prefix}-`));
}

export function hasAnalyticsConsent(storage) {
  try {
    const store = storage || (typeof window !== "undefined" ? window.localStorage : null);
    return store?.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

// Adds the GTM script once. Returns true when it was added by this call.
export function loadGtm(win = typeof window !== "undefined" ? window : undefined) {
  try {
    if (!win || win.__gtmLoaded) return false;
    win.__gtmLoaded = true;
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    const script = win.document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    win.document.head.appendChild(script);
    return true;
  } catch {
    return false;
  }
}

// Loads GTM if the visitor has accepted analytics cookies and the page is one where it may run.
export function loadGtmIfAllowed(pathname, win) {
  const w = win || (typeof window !== "undefined" ? window : undefined);
  if (!w || !isGtmAllowedPath(pathname) || !hasAnalyticsConsent(w.localStorage)) return false;
  return loadGtm(w);
}
