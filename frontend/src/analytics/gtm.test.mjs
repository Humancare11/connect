import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  isGtmAllowedPath, isPrivatePath, hasAnalyticsConsent, loadGtm, loadGtmIfAllowed, GTM_ID, GTM_EXCLUDED_PREFIXES,
  callPageMounted, callPageOnScreen, shouldReloadForPrivacy, reloadForPrivacy, privacyReloadLooping, showLiveChatTextWidget,
} from "./gtm.js";

test("excluded prefixes are the live-chat tracker's UNTRACKED_PREFIXES", () => {
  const src = fs.readFileSync(new URL("../features/livechat/useVisitorTracker.js", import.meta.url), "utf8");
  const block = src.match(/const UNTRACKED_PREFIXES = \[([\s\S]*?)\];/)[1];
  const theirs = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...GTM_EXCLUDED_PREFIXES].sort(), theirs.sort());
});

const fakeWindow = (consent) => {
  const added = [];
  const store = new Map(consent ? [["cookieConsent", consent]] : []);
  return {
    added,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null) },
    document: {
      createElement: () => ({}),
      head: { appendChild: (el) => added.push(el) },
    },
  };
};

test("allowed: public pages and the booking flow", () => {
  for (const p of [
    "/", "/about-us", "/mental-health/psychiatry/ocd", "/blogs", "/doctors/123-dr-x",
    "/category-consultant", "/service-consultant", "/appointment-booking", "/appointment-booking/general/family/cold",
    "/appointment-booking/category-confirm", "/book-appointment",
  ]) assert.equal(isGtmAllowedPath(p), true, p);
});

test("not allowed: payment links, patient area, login pages, staff dashboards, video calls", () => {
  for (const p of [
    "/pay/abc123token", "/profile", "/Profile", "/profile/edit", "/user/dashboard", "/user/appointments", "/login", "/doctor-login", "/adminauth", "/admin-auth",
    "/employee-login", "/partner-login", "/payment-admin-login", "/admin-dashboard", "/superadmin-dashboard",
    "/doctor-dashboard/patients", "/employee-dashboard", "/partner-dashboard/cases", "/payment-admin",
    "/video-call/room1", "/direct-video-call/x", "/services-prices",
    "/white-label", "/white-label/acme/home", "/White-Label/acme", "/white-label-company", "/white-label-company/cases/1",
  ]) assert.equal(isGtmAllowedPath(p), false, p);
});

test("consent is read from localStorage and only 'accepted' counts", () => {
  assert.equal(hasAnalyticsConsent(fakeWindow("accepted").localStorage), true);
  assert.equal(hasAnalyticsConsent(fakeWindow("rejected").localStorage), false);
  assert.equal(hasAnalyticsConsent(fakeWindow(null).localStorage), false);
  assert.equal(hasAnalyticsConsent({ getItem() { throw new Error("blocked"); } }), false);
});

test("GTM is added exactly once", () => {
  const w = fakeWindow("accepted");
  assert.equal(loadGtm(w), true);
  assert.equal(loadGtm(w), false);
  assert.equal(w.added.length, 1);
  assert.equal(w.added[0].src, `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`);
  assert.equal(w.dataLayer.filter((e) => e.event === "gtm.js").length, 1);
});

test("loadGtmIfAllowed needs both consent and an allowed page", () => {
  const none = fakeWindow(null);
  assert.equal(loadGtmIfAllowed("/", none), false);
  const rejected = fakeWindow("rejected");
  assert.equal(loadGtmIfAllowed("/", rejected), false);
  const accepted = fakeWindow("accepted");
  assert.equal(loadGtmIfAllowed("/pay/tok", accepted), false);
  assert.equal(loadGtmIfAllowed("/white-label/acme/home", accepted), false);
  assert.equal(accepted.added.length, 0);
  assert.equal(loadGtmIfAllowed("/about-us", accepted), true);
  assert.equal(loadGtmIfAllowed("/faq", accepted), false); // already loaded
  assert.equal(accepted.added.length, 1);
});

test("the backend visitor tracker skips the same pages", () => {
  const src = fs.readFileSync(new URL("../../../backend/services/liveChat/visitorNamespace.js", import.meta.url), "utf8");
  const block = src.match(/const UNTRACKED_PREFIXES = \[([\s\S]*?)\];/)[1];
  const theirs = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...GTM_EXCLUDED_PREFIXES].sort(), theirs.sort());
});

// --- Private pages: reload once on a public -> private move ---------------------------------------------------------

const PRIVATE_PAGES = [
  "/profile", "/user/dashboard", "/user/my-records", "/video-call/appt1", "/direct-video-call/room1",
  "/doctor-dashboard", "/doctor-dashboard/appointments", "/admin-dashboard", "/superadmin-dashboard",
  "/payment-admin", "/employee-dashboard", "/partner-dashboard", "/white-label/acme/home", "/white-label-company",
];
const PUBLIC_PAGES = ["/", "/about-us", "/doctors/123-dr-x", "/appointment-booking", "/blogs", "/profiles-of-doctors"];

test("private pages are every page GTM may not load on", () => {
  for (const p of PRIVATE_PAGES) assert.equal(isPrivatePath(p), true, p);
  for (const p of PUBLIC_PAGES) assert.equal(isPrivatePath(p), false, p);
});

const browserWin = ({ path = "/", gtm = false, pageAgeMs = 60_000, now = 1_000_000, stored = null } = {}) => {
  const session = new Map(stored ? [["hc:privacy-reload", JSON.stringify(stored)]] : []);
  const win = {
    reloads: 0,
    __gtmLoaded: gtm,
    location: { pathname: path, search: "", reload() { win.reloads += 1; } },
    performance: { timeOrigin: now - pageAgeMs },
    sessionStorage: { getItem: (k) => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, v) },
    session,
  };
  return win;
};

test("public -> private with GTM loaded: reload", () => {
  for (const p of PRIVATE_PAGES) {
    assert.equal(shouldReloadForPrivacy(p, { win: browserWin({ path: p, gtm: true }), callOnScreen: false }), true, p);
  }
});

test("a page that opened private never loaded GTM, so it is never reloaded", () => {
  for (const p of PRIVATE_PAGES) {
    assert.equal(shouldReloadForPrivacy(p, { win: browserWin({ path: p, gtm: false }), callOnScreen: false }), false, p);
  }
});

test("public pages are never reloaded, GTM or not", () => {
  for (const p of PUBLIC_PAGES) {
    assert.equal(shouldReloadForPrivacy(p, { win: browserWin({ path: p, gtm: true }), callOnScreen: false }), false, p);
  }
});

test("never while a call page is on screen", () => {
  const win = browserWin({ path: "/user/dashboard", gtm: true });
  assert.equal(shouldReloadForPrivacy("/user/dashboard", { win, callOnScreen: true }), false);
  assert.equal(callPageOnScreen(), false);
  const leave = callPageMounted();
  assert.equal(callPageOnScreen(), true);
  assert.equal(shouldReloadForPrivacy("/user/dashboard", { win }), false, "the registered call page blocks the reload");
  leave();
  leave(); // a second cleanup (React strict mode) does not unregister another call page
  assert.equal(callPageOnScreen(), false);
  assert.equal(shouldReloadForPrivacy("/user/dashboard", { win }), true);
});

test("the reload happens once per page load", () => {
  const win = browserWin({ path: "/profile", gtm: true });
  assert.equal(reloadForPrivacy({ win, now: 1_000_000 }), true);
  assert.equal(reloadForPrivacy({ win, now: 1_000_001 }), true, "already under way");
  assert.equal(win.reloads, 1);
  assert.equal(shouldReloadForPrivacy("/profile", { win, callOnScreen: false, now: 1_000_001 }), true, "keeps the page hidden until it reloads");
});

test("loop guard: no second reload right after a privacy reload to the same page", () => {
  const stored = { path: "/user/dashboard", at: 1_000_000 - 800 };
  // The page that came from the reload, 500 ms old, somehow has GTM: never reload again.
  const fresh = browserWin({ path: "/user/dashboard", gtm: true, pageAgeMs: 500, stored });
  assert.equal(privacyReloadLooping({ win: fresh, now: 1_000_000 }), true);
  assert.equal(shouldReloadForPrivacy("/user/dashboard", { win: fresh, callOnScreen: false, now: 1_000_000 }), false);
  assert.equal(reloadForPrivacy({ win: fresh, now: 1_000_000 }), false);
  assert.equal(fresh.reloads, 0);
  // A person went back to a public page and returned a little later: reload again as normal.
  const later = browserWin({ path: "/user/dashboard", gtm: true, pageAgeMs: 4_000, stored });
  assert.equal(privacyReloadLooping({ win: later, now: 1_000_000 }), false);
  assert.equal(reloadForPrivacy({ win: later, now: 1_000_000 }), true);
  assert.equal(later.reloads, 1);
  // Another page: not a loop.
  const other = browserWin({ path: "/profile", gtm: true, pageAgeMs: 500, stored });
  assert.equal(privacyReloadLooping({ win: other, now: 1_000_000 }), false);
});

test("storage blocked: still reloads", () => {
  const win = browserWin({ path: "/profile", gtm: true });
  win.sessionStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(reloadForPrivacy({ win }), true);
  assert.equal(win.reloads, 1);
});

test("no window (prerender): nothing to reload", () => {
  assert.equal(shouldReloadForPrivacy("/profile", { win: undefined, callOnScreen: false }), false);
  assert.equal(reloadForPrivacy({ win: undefined }), false);
});

test("LiveChat Text widget: public pages only, and never when our own chat is on", () => {
  for (const flag of [undefined, "", "false"]) {
    for (const p of PUBLIC_PAGES) assert.equal(showLiveChatTextWidget(p, flag), true, `${p} ${flag}`);
    for (const p of [...PRIVATE_PAGES, "/login", "/doctor-login", "/pay/tok"]) assert.equal(showLiveChatTextWidget(p, flag), false, `${p} ${flag}`);
  }
  for (const p of PUBLIC_PAGES) assert.equal(showLiveChatTextWidget(p, "true"), false, p);
});
