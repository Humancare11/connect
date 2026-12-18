import { test } from "node:test";
import assert from "node:assert/strict";
import {
  countryOf, doctorUpdatedText, isMailtoSafe, listingQuery, phoneOf, placeLine, servicesOf, showingText, stateOf, statusLabel, websiteHref, websiteLabel,
} from "./clinicListingsView.js";

test("the list request follows the filters in the address", () => {
  assert.deepEqual(listingQuery({}), { page: 1, limit: 20 });
  assert.deepEqual(listingQuery({ page: "3", q: " heart ", status: "new", clinicType: "Hospital", country: "India", range: "30" }),
    { page: 3, limit: 20, q: "heart", status: "new", clinicType: "Hospital", country: "India", days: 30 });
  assert.deepEqual(listingQuery({ range: "custom", from: "2026-12-01", to: "2026-12-09" }), { page: 1, limit: 20, from: "2026-12-01", to: "2026-12-09" });
  assert.deepEqual(listingQuery({ range: "custom", from: "1 Dec" }), { page: 1, limit: 20 });
  assert.deepEqual(listingQuery({ page: "-2", range: "365" }), { page: 1, limit: 20 });
});

test("Showing x–y of N", () => {
  assert.equal(showingText(1, 20, 24), "Showing 1–20 of 24");
  assert.equal(showingText(2, 20, 24), "Showing 21–24 of 24");
  assert.equal(showingText(1, 20, 0), "Showing 0 of 0");
});

test("links only for plain emails and http(s) sites", () => {
  assert.equal(isMailtoSafe("contact@sunrise.in"), true);
  for (const bad of ["a@b", "x@y.co?cc=evil@z.co", "<a>@b.co", "", undefined]) assert.equal(isMailtoSafe(bad), false, String(bad));
  assert.equal(websiteHref("https://sunrise.in/"), "https://sunrise.in/");
  assert.equal(websiteHref("javascript:alert(1)"), "");
  assert.equal(websiteHref("sunrise.in"), "");
  assert.equal(websiteLabel("https://sunrise.in/"), "sunrise.in");
});

test("new and older listings read the same way", () => {
  const fresh = { countryIso: "IN", country: "India", state: "MH", city: "Pune", serviceList: ["GP", "Lab"], services: "GP, Lab", phoneCode: "+91", phone: "9820011223" };
  assert.equal(placeLine(fresh), "Pune, Maharashtra, India");
  assert.deepEqual(servicesOf(fresh), ["GP", "Lab"]);
  assert.equal(phoneOf(fresh), "+91 9820011223");
  const old = { country: "India", city: "Chennai", services: "GP, ENT\nLab", phone: "1234567812345678912345678sdfgh" };
  assert.equal(countryOf(old), "India");
  assert.equal(stateOf(old), "");
  assert.deepEqual(servicesOf(old), ["GP", "ENT", "Lab"]);
  assert.equal(phoneOf(old), "1234567812345678912345678sdfgh", "shown as text, never interpreted");
  assert.deepEqual(servicesOf({}), []);
  assert.equal(statusLabel("contacted"), "Contacted");
  assert.equal(statusLabel(undefined), "New");
  assert.equal(statusLabel("approved"), "Approved");
});

test("Updated by doctor marker: only when doctorUpdatedAt exists", () => {
  assert.equal(doctorUpdatedText({ doctorUpdatedAt: "2026-12-10T10:00:00Z" }), "Updated by doctor 10 Dec 2026");
  assert.equal(doctorUpdatedText({}), "");
  assert.equal(doctorUpdatedText({ doctorUpdatedAt: null }), "");
  assert.equal(doctorUpdatedText({ doctorUpdatedAt: "nonsense" }), "");
  assert.equal(doctorUpdatedText(undefined), "");
});
