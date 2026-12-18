// Google Tag Manager and the "a tracker is in this page" mark, behind the one guard of privatePaths.js.
//
// Tag Manager is loaded from here only, never from index.html: on a public page, once per page load. A page that
// starts on a private path never loads it. When the app then moves from a public page to a private one inside the
// same page load, the page is reloaded once (see shouldReloadForPrivacy), because a loaded tracker cannot be unloaded.
import { isPrivatePath } from "./privatePaths.js";

export const GTM_ID = "GTM-5DQTLVD4";
const GTM_SRC = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
const RELOAD_KEY = "hc:privacy-reload";
const RELOAD_GUARD_MS = 10_000;

const browserWindow = () => (typeof window === "undefined" ? null : window);

// Something third-party (Tag Manager, the LiveChat Text widget) has run in this page load.
export function markTrackerLoaded(win = browserWindow()) {
  if (win) win.__hcTrackerLoaded = true;
}

export function trackerLoaded(win = browserWindow()) {
  return Boolean(win && (win.__hcTrackerLoaded === true || win.__gtmLoaded === true));
}

// Loads Tag Manager when the page is public. Returns true when it is (or already was) loaded.
export function loadTagManager({ win = browserWindow(), pathname } = {}) {
  if (!win) return false;
  const path = pathname ?? win.location.pathname;
  if (isPrivatePath(path)) return false;
  if (win.__gtmLoaded) return true;
  win.__gtmLoaded = true;
  markTrackerLoaded(win);
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  const doc = win.document;
  const script = doc.createElement("script");
  script.async = true;
  script.src = GTM_SRC;
  doc.head.appendChild(script);
  return true;
}

// Call pages register while they are on screen, so a reload never happens during a call.
let callPagesOnScreen = 0;
export function callPageMounted() {
  callPagesOnScreen += 1;
  return () => { callPagesOnScreen = Math.max(0, callPagesOnScreen - 1); };
}
export const callPageOnScreen = () => callPagesOnScreen > 0;

// Reload when a tracker ran in this page load and the app is now on a private page, and no call page is on screen.
// A page that started private never loaded a tracker, so it is never reloaded.
export function shouldReloadForPrivacy(pathname, { win = browserWindow(), callOnScreen = callPageOnScreen() } = {}) {
  return Boolean(win) && isPrivatePath(pathname) && trackerLoaded(win) && !callOnScreen;
}

// Reloads once. Never twice for the same address within a few seconds, so a mistake can never become a loop.
export function reloadForPrivacy({ win = browserWindow(), now = Date.now() } = {}) {
  if (!win || win.__hcPrivacyReloading) return false;
  const here = win.location.pathname + win.location.search;
  try {
    const last = JSON.parse(win.sessionStorage.getItem(RELOAD_KEY) || "null");
    if (last && last.path === here && now - last.at < RELOAD_GUARD_MS) return false;
    win.sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ path: here, at: now }));
  } catch {
    /* storage unavailable: reload anyway, a fresh private page loads no tracker */
  }
  win.__hcPrivacyReloading = true;
  win.location.reload();
  return true;
}
