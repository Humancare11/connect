// The tracker guard: one list of private pages; Google Tag Manager only on public pages; a reload only for a move from a
// public page (tracker loaded) to a private page, never for a page that started private and never while a call is on screen.
// Run from frontend/:  node --test tests/trackerGuard.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { isPrivatePath, PRIVATE_PATH_PREFIXES, PRIVATE_PATH_REGEX } from "../src/privacy/privatePaths.js";
import { callPageMounted, loadTagManager, reloadForPrivacy, shouldReloadForPrivacy, trackerLoaded } from "../src/privacy/trackers.js";
import fs from "node:fs";

const PRIVATE = [
  "/video-call/6560f0c2a1b2c3d4e5f60718", "/VIDEO-CALL/abc", "/video-call", "/direct-video-call/room1",
  "/doctor-dashboard", "/doctor-dashboard/appointments", "/user/dashboard", "/user/my-visit-notes/1", "/profile",
  "/admin-dashboard/x", "/admin-auth", "/superadmin-dashboard", "/payment-admin/links", "/services-prices",
  "/employee-dashboard", "/partner-dashboard/a", "/partner-login", "/white-label/acme/visit", "/white-label-company/home",
  // sign-in and payment (one list since the uat tracker fix was brought in)
  "/doctor-login", "/login", "/adminauth", "/pay/abc", "/payment-admin-login",
];
const PUBLIC = [
  "/", "/about-us", "/doctor/123", "/doctor-register", "/appointment-booking", "/cookies", "/payments-info-page-is-not-a-route",
  "/urinary-symptoms-in-men", "/users-guide", "/administration", "/video-calling-tips", "/partnership", "/whitelabel",
];

test("the shared list: call pages, dashboards, the white label app, sign-in and payment are private", () => {
  for (const p of PRIVATE) assert.equal(isPrivatePath(p), true, p);
  for (const p of PUBLIC) assert.equal(isPrivatePath(p), false, p);
});

test("the regular expression for the Tag Manager container is the same rule", () => {
  for (const p of [...PRIVATE, ...PUBLIC]) assert.equal(PRIVATE_PATH_REGEX.test(p), isPrivatePath(p), p);
  assert.ok(PRIVATE_PATH_PREFIXES.length >= 12);
});

test("the LiveChat visitor tracker builds its list from the shared one", () => {
  // (the tracker module reads import.meta.env, so it is checked as text here)
  const src = fs.readFileSync(new URL("../src/features/livechat/useVisitorTracker.js", import.meta.url), "utf8");
  assert.match(src, /const UNTRACKED_PREFIXES = PRIVATE_PATH_PREFIXES;/, "exactly the shared list, nothing added beside it");
  const wl = fs.readFileSync(new URL("../src/pages/whiteLabel/WhiteLabelCall.jsx", import.meta.url), "utf8");
  assert.match(wl, /<CallPageMark>[\s\S]*<VideoCall[\s\S]*<\/CallPageMark>/, "the white label call page is marked: never reloaded during a call");
});

function fakeWindow(pathname) {
  const appended = [];
  const store = new Map();
  let reloads = 0;
  return {
    appended,
    get reloads() { return reloads; },
    location: { pathname, search: "", reload: () => { reloads += 1; } },
    sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    document: { createElement: () => ({}), head: { appendChild: (el) => appended.push(el) } },
  };
}

test("Tag Manager loads on a public page, once", () => {
  const win = fakeWindow("/about-us");
  assert.equal(loadTagManager({ win }), true);
  assert.equal(loadTagManager({ win }), true);
  assert.equal(win.appended.length, 1);
  assert.match(win.appended[0].src, /^https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=GTM-/);
  assert.equal(trackerLoaded(win), true);
});

test("Tag Manager never loads on a private page, also when the cookie banner asks", () => {
  for (const p of PRIVATE) {
    const win = fakeWindow(p);
    assert.equal(loadTagManager({ win }), false, p);
    assert.equal(win.appended.length, 0, p);
    assert.equal(win.dataLayer, undefined, p);
    assert.equal(trackerLoaded(win), false, p);
  }
});

test("a page that started private is never reloaded", () => {
  const win = fakeWindow("/video-call/abc");
  loadTagManager({ win });
  for (const p of ["/video-call/abc", "/user/dashboard", "/doctor-dashboard"]) {
    assert.equal(shouldReloadForPrivacy(p, { win, callOnScreen: false }), false, p);
  }
});

test("a move from a public page to a private page reloads, and only then", () => {
  const win = fakeWindow("/");
  loadTagManager({ win });
  assert.equal(shouldReloadForPrivacy("/about-us", { win, callOnScreen: false }), false);
  assert.equal(shouldReloadForPrivacy("/video-call/abc", { win, callOnScreen: false }), true);
  assert.equal(shouldReloadForPrivacy("/user/dashboard", { win, callOnScreen: false }), true);
});

test("never while a call page is on screen", () => {
  const win = fakeWindow("/");
  loadTagManager({ win });
  const unmount = callPageMounted();
  try {
    assert.equal(shouldReloadForPrivacy("/video-call/abc", { win }), false);
  } finally {
    unmount();
  }
  assert.equal(shouldReloadForPrivacy("/video-call/abc", { win }), true);
});

test("the reload happens once, and never twice for the same address within seconds", () => {
  const win = fakeWindow("/video-call/abc");
  assert.equal(reloadForPrivacy({ win, now: 1000 }), true);
  assert.equal(reloadForPrivacy({ win, now: 1100 }), false, "the same page load does not reload twice");
  assert.equal(win.reloads, 1);
  const next = fakeWindow("/video-call/abc");
  next.sessionStorage = win.sessionStorage;
  assert.equal(reloadForPrivacy({ win: next, now: 5000 }), false, "no loop after the reload");
  assert.equal(next.reloads, 0);
});
