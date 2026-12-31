// Google Tag Manager (and, through it, GA4 and Clarity) is loaded only after the visitor accepts analytics cookies,
// and at most once per page load. Before this, the GTM snippet sat in index.html and loaded for every visitor.
//
// Where it may load: public pages and the booking flow (category / service consultant, appointment booking steps,
// booking confirmation). Never on payment-link pages (/pay/<token>), the patient area (/user, /profile), login pages,
// staff dashboards or video calls: the same exclusions the live-chat visitor tracker uses, plus the superadmin price
// tool and the white label pages. Every page it may not load on counts as a private page (isPrivatePath).
//
// A loaded GTM cannot be unloaded, and it brings Clarity, which records the session. So when the app moves inside
// the same page load from a public page (GTM loaded) to a private one, the page is reloaded once, before the private
// page renders (shouldReloadForPrivacy / reloadForPrivacy, used by PrivacyReloadGate in ./PrivacyGuards.jsx). A page
// that opened private never loaded GTM, so it is never reloaded, and a call page on screen is never reloaded.

export const GTM_ID = "GTM-5DQTLVD4";
export const CONSENT_KEY = "cookieConsent";
export const CONSENT_EVENT = "hc:cookie-consent";

// Same list and matching as UNTRACKED_PREFIXES / isTrackablePath in src/features/livechat/useVisitorTracker.js
// (gtm.test.mjs fails if they drift apart). That module reads import.meta.env at load, so it is not imported here.
export const GTM_EXCLUDED_PREFIXES = [
  "/admin", "/adminauth", "/superadmin", "/payment-admin", "/employee", "/partner", "/doctor-dashboard",
  "/doctor-login", "/login", "/user", "/profile", "/pay", "/payment", "/video-call", "/direct-video-call",
];
// Also never on the white label pages (/white-label/..., /white-label-company/...): their address carries the
// customer's sign-in token and the pages show health information. index.html on main skips GTM there for the same reason.
const EXTRA_EXCLUDED = ["/services-prices", "/white-label"]; // superadmin price tool, white label apps

export function isGtmAllowedPath(pathname) {
  const lower = String(pathname || "/").toLowerCase();
  if (EXTRA_EXCLUDED.some((p) => lower === p || lower.startsWith(`${p}/`) || lower.startsWith(`${p}-`))) return false;
  return !GTM_EXCLUDED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(`${prefix}-`));
}

// Private page: anywhere GTM (and the LiveChat Text widget) may not run.
export const isPrivatePath = (pathname) => !isGtmAllowedPath(pathname);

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

// --- Public -> private moves -------------------------------------------------------------------------------------

const RELOAD_KEY = "hc:privacy-reload";
const browserWindow = () => (typeof window === "undefined" ? undefined : window);

// Call pages register while they are on screen (CallPageMark), so a reload never happens during a call.
let callPagesOnScreen = 0;
export function callPageMounted() {
  callPagesOnScreen += 1;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    callPagesOnScreen = Math.max(0, callPagesOnScreen - 1);
  };
}
export const callPageOnScreen = () => callPagesOnScreen > 0;

// Loop guard: true when this page load came from a privacy reload to this same address less than two seconds ago,
// so nothing a person did can have happened in between. GTM never loads on a private page, so this should never
// be true; it only makes sure a mistake elsewhere can never turn into a reload loop.
export function privacyReloadLooping({ win = browserWindow(), now = Date.now() } = {}) {
  if (!win) return false;
  try {
    const last = JSON.parse(win.sessionStorage.getItem(RELOAD_KEY) || "null");
    const here = `${win.location.pathname}${win.location.search}`;
    const pageStart = Number(win.performance?.timeOrigin) || 0;
    return Boolean(last && last.path === here && now - last.at < 5_000 && now - pageStart < 2_000);
  } catch {
    return false;
  }
}

// True when GTM ran in this page load, the app is now on a private page and no call page is on screen.
export function shouldReloadForPrivacy(pathname, { win = browserWindow(), callOnScreen = callPageOnScreen(), now } = {}) {
  if (!win || win.__gtmLoaded !== true || !isPrivatePath(pathname) || callOnScreen) return false;
  return win.__hcPrivacyReloading === true || !privacyReloadLooping({ win, now });
}

// Reloads the page once. Returns true when a reload is under way (asked now or already asked).
export function reloadForPrivacy({ win = browserWindow(), now = Date.now() } = {}) {
  if (!win) return false;
  if (win.__hcPrivacyReloading) return true;
  if (privacyReloadLooping({ win, now })) return false;
  try {
    win.sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ path: `${win.location.pathname}${win.location.search}`, at: now }));
  } catch {
    /* storage blocked: reload anyway, a freshly loaded private page never loads GTM */
  }
  win.__hcPrivacyReloading = true;
  win.location.reload();
  return true;
}

// The third-party LiveChat Text widget: public pages only, and only while our own chat is off.
export function showLiveChatTextWidget(pathname, liveChatEnabled) {
  return liveChatEnabled !== "true" && !isPrivatePath(pathname);
}
