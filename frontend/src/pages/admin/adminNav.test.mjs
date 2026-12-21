// The admin menu, per role, in order. The expected lists were recorded from the sidebar as it was drawn BEFORE the
// sidebar was redesigned (docs/ui-baseline/sidebar-items.json); the redesign must not add, remove or reorder anything.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildNav, NAV_ITEMS, pathMatches } from "./adminNav.js";
import { WHITE_LABEL_CASES_NAME } from "./caseListKinds.js";

const shape = (role, liveChat) =>
  buildNav(role, { liveChat }).map((item) =>
    item.links ? { label: item.label, children: item.links.map((l) => [l.label, l.target]) } : { label: item.label, to: item.path, newTab: Boolean(item.external) },
  );

const SHARED = [
  { label: "Dashboard", to: "/admin-dashboard", newTab: false },
  { label: "Doctors", children: [["Our Doctors", "/admin-dashboard/our-doctors"], ["Manage Doctors", "/admin-dashboard/manage-doctors"], ["Clinic Listings", "/admin-dashboard/clinic-listings"]] },
  // Incomplete Profiles was added after the redesign baseline, between Manage Users and Deletion Requests.
  { label: "Users", children: [["Manage Users", "/admin-dashboard/manage-users"], ["Incomplete Profiles", "/admin-dashboard/incomplete-profiles"], ["Deletion Requests", "/admin-dashboard/deletion-requests"]] },
  { label: "Appointments", to: "/admin-dashboard/appointments", newTab: false },
  { label: "Appointment entries", to: "/admin-dashboard/appointment-entries", newTab: false },
  { label: "Direct Video Consultation", to: "/admin-dashboard/direct-video-consultation", newTab: false },
  { label: "Documents", children: [["Manual Invoices", "/admin-dashboard/manual-invoices"], ["Guarantee of Payment", "/admin-dashboard/gop"], ["Medical Report", "/admin-dashboard/medical-reports"]] },
  { label: "Visit Notes", to: "/admin-dashboard/visit-notes", newTab: false },
  { label: "Partner Cases", to: "/admin-dashboard/partner-cases", newTab: false },
  // Added after the redesign baseline: white label bookings got their own page, a single entry under Partner Cases.
  { label: WHITE_LABEL_CASES_NAME, to: "/admin-dashboard/white-label-cases", newTab: false },
  { label: "Email", to: "/admin-dashboard/email", newTab: false },
];
const TAIL = [
  { label: "Search Analytics", to: "/admin-dashboard/search-analytics", newTab: false },
  { label: "Support Tickets", to: "/admin-dashboard/tickets", newTab: false },
];
const LIVE = { label: "Live Chat", to: "/admin-dashboard/live-chat", newTab: true };

test("admin and super admin: the same sixteen entries in the same order, Live Chat (new tab) only in live-chat builds", () => {
  for (const role of ["admin", "superadmin"]) {
    assert.deepEqual(shape(role, true), [...SHARED, LIVE, ...TAIL], role);
    assert.deepEqual(shape(role, false), [...SHARED, ...TAIL], `${role} without live chat`);
  }
});

test("Email Marketing: one new top-level item right below Email, only when the server allows it; Email itself is untouched", () => {
  const withMarketing = (role) => buildNav(role, { liveChat: false, emailMarketing: true }).map((item) => item.label);
  for (const role of ["admin", "superadmin"]) {
    const plain = buildNav(role, { liveChat: false }).map((item) => item.label);
    assert.ok(!plain.includes("Email Marketing"), `${role}: hidden unless allowed`);
    const labels = withMarketing(role);
    assert.equal(labels[labels.indexOf("Email") + 1], "Email Marketing", role);
    assert.deepEqual(labels.filter((l) => l !== "Email Marketing"), plain, `${role}: nothing else changes`);
    const item = buildNav(role, { liveChat: false, emailMarketing: true }).find((i) => i.label === "Email Marketing");
    assert.equal(item.path, "/admin-dashboard/email-marketing");
    assert.equal(item.links, undefined, "a plain link, not a group");
  }
  // Email keeps its own address and does not become a group.
  const email = buildNav("admin", { liveChat: false, emailMarketing: true }).find((i) => i.label === "Email");
  assert.equal(email.path, "/admin-dashboard/email");
  assert.equal(email.links, undefined);
  // Nobody else ever gets it, even if the flag were passed.
  assert.ok(!buildNav("paymentadmin", { emailMarketing: true }).some((i) => i.label === "Email Marketing"));
});

test("payment admin: Documents (Manual Invoices only, on its own URL), Payment Links, Payment History", () => {
  for (const liveChat of [true, false]) {
    assert.deepEqual(shape("paymentadmin", liveChat), [
      { label: "Documents", children: [["Manual Invoices", "/payment-admin/manual-invoices"]] },
      { label: "Payment Links", to: "/admin-dashboard/payment-links", newTab: false },
      { label: "Payment History", to: "/admin-dashboard/payment-link-history", newTab: false },
    ]);
  }
});

test("every entry names an icon, and no entry carries a count unless the app supplies one", () => {
  const all = NAV_ITEMS.flatMap((item) => [item, ...(item.children || [])]);
  for (const entry of all) {
    assert.equal(typeof entry.icon, "string", entry.label);
    assert.equal(entry.count, undefined, `${entry.label}: counts come from the app, not the menu list`);
  }
});

test("the menu entries the booking pages light are real, visible entries", async () => {
  const { listPathOf } = await import("./appointments/assignPageLogic.js");
  for (const role of ["admin", "superadmin"]) {
    const targets = buildNav(role, { liveChat: false }).flatMap((i) => (i.links ? i.links : [i])).map((i) => i.target || i.path);
    for (const kind of ["", "cases"]) assert.ok(targets.includes(listPathOf(kind)), `${role} ${kind || "appointments"}`);
  }
  // Each is its own entry, so only one is lit at a time.
  assert.equal(new Set(["", "cases"].map(listPathOf)).size, 2);
});

test("White Label Cases is one plain top-level entry (no group), right under Partner Cases, for admin and super admin only", () => {
  for (const role of ["admin", "superadmin"]) {
    const items = buildNav(role, { liveChat: false });
    const entry = items[items.findIndex((i) => i.label === "Partner Cases") + 1];
    assert.equal(entry.label, WHITE_LABEL_CASES_NAME, role);
    assert.equal(entry.path, "/admin-dashboard/white-label-cases", role);
    assert.equal(entry.links, undefined, `${role}: not a group`);
    assert.ok(!items.some((i) => i.label === "White Label"), `${role}: no White Label group`);
    // The list lights it by its own address; the case detail and the assign page name it through useNavActive
    // (adminNavActive.js), which AdminLayout honours because the entry is visible.
    assert.ok(pathMatches(entry.path, "/admin-dashboard/white-label-cases", false));
  }
  for (const role of ["paymentadmin", "employeeadmin"]) {
    assert.ok(!buildNav(role, { liveChat: false }).some((i) => i.label === WHITE_LABEL_CASES_NAME), role);
  }
});
