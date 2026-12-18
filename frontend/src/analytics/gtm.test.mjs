import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { isGtmAllowedPath, hasAnalyticsConsent, loadGtm, loadGtmIfAllowed, GTM_ID, GTM_EXCLUDED_PREFIXES } from "./gtm.js";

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
    "/pay/abc123token", "/user/dashboard", "/user/appointments", "/login", "/doctor-login", "/adminauth", "/admin-auth",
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
