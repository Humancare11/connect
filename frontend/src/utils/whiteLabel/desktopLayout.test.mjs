import { test } from "node:test";
import assert from "node:assert/strict";
import { DESKTOP_QUERY, DESK_NAV, DESK_STEP_LABEL, careText, isDesktopLayout, navSection, statusPill, summaryRows, visitAction, visitCare, visitTypeText } from "./desktopLayout.js";
import { STEPS, emptyDraft } from "./visitFlow.js";

test("the desktop layout needs a wide window and never applies inside an app WebView", () => {
  assert.equal(DESKTOP_QUERY, "(min-width: 900px)");
  assert.equal(isDesktopLayout(true, "none"), true);
  assert.equal(isDesktopLayout(true, "iframe"), true);
  assert.equal(isDesktopLayout(false, "none"), false);
  for (const host of ["react-native", "flutter", "ios"]) assert.equal(isDesktopLayout(true, host), false, host);
});

test("the top menu lights Home for booking, status and Visit complete", () => {
  const base = "/white-label/test";
  assert.deepEqual(DESK_NAV.map((n) => n[1]), ["Home", "Visits", "Records", "Notes"]);
  assert.equal(navSection(base, base), "home");
  assert.equal(navSection(`${base}/`, base), "home");
  assert.equal(navSection(`${base}/visit/new`, base), "home");
  assert.equal(navSection(`${base}/visit/abc`, base), "home");
  assert.equal(navSection(`${base}/complete/abc`, base), "home");
  assert.equal(navSection(`${base}/visits`, base), "visits");
  assert.equal(navSection(`${base}/records`, base), "records");
  assert.equal(navSection(`${base}/visit-notes/r1`, base), "notes");
});

test("every booking step has a step bar label", () => {
  assert.deepEqual(STEPS.map((s) => DESK_STEP_LABEL[s]), ["Location", "Symptoms", "Need", "When", "Review"]);
});

test("the summary starts with only the patient, the default time and the cost", () => {
  const rows = summaryRows(emptyDraft(), { memberName: "Rahul Mehta", partnerName: "Acko" });
  assert.deepEqual(rows, [
    ["Patient", "Rahul Mehta"],
    ["Location", ""],
    ["Care", ""],
    ["When", "As soon as possible"],
    ["Your cost", "₹0 · Covered by Acko"],
  ]);
});

test("the summary fills in as the patient goes, with the address and ZIP for a house call and a clinic visit", () => {
  const draft = { ...emptyDraft("house-call"), locationCountry: "India", locationState: "Karnataka", locationCity: " Bengaluru ", specialty: "General Physician", reason: "Fever", when: "later", address: " 12 MG Road ", zip: "560038" };
  const rows = Object.fromEntries(summaryRows(draft, { memberName: "", partnerName: "", whenLabel: "Sat 12 Dec · 10:00 AM" }));
  assert.equal(rows.Patient, "You");
  assert.equal(rows.Location, "Bengaluru, Karnataka, India");
  assert.equal(rows.Care, "Fever · General Physician");
  assert.equal(rows.When, "Sat 12 Dec · 10:00 AM");
  assert.equal(rows.Address, "12 MG Road · ZIP 560038");
  assert.equal(rows["Your cost"], "₹0 · Covered by your plan");
  assert.equal("Address" in Object.fromEntries(summaryRows(emptyDraft("in-clinic"), {})), true, "a clinic visit shows it too");
  assert.equal("Address" in Object.fromEntries(summaryRows(emptyDraft("video"), {})), false, "video has none");
  assert.equal(Object.fromEntries(summaryRows({ ...emptyDraft(), when: "later" }, {})).When, "");
});

test("care text shows the specialty alone when no condition was chosen", () => {
  assert.equal(careText({ specialty: "Pediatrics", reason: "" }), "Pediatrics");
  assert.equal(careText({ specialty: "Pediatrics", reason: "Pediatrics" }), "Pediatrics");
  assert.equal(careText({ specialty: "", reason: "" }), "");
});

test("visit rows: status pill, action and texts", () => {
  const pending = { id: "a1", stage: "pending", step: 0, doctorName: "", consultationType: "video" };
  const assigned = { ...pending, step: 1, doctorName: "Meera Iyer" };
  const confirmed = { ...assigned, stage: "confirmed" };
  const done = { ...assigned, stage: "completed" };
  assert.deepEqual(statusPill(pending), ["Matching a doctor", "p"]);
  assert.deepEqual(statusPill(assigned), ["Waiting for doctor", "p"]);
  assert.deepEqual(statusPill(confirmed), ["Confirmed", "c"]);
  assert.deepEqual(statusPill(done), ["Completed", "d"]);
  assert.deepEqual(visitAction(confirmed), { label: "Join", to: "call/a1", call: true });
  assert.deepEqual(visitAction({ ...confirmed, consultationType: "house-call" }), { label: "View", to: "visit/a1", call: false });
  assert.deepEqual(visitAction(done), { label: "Documents", to: "complete/a1", call: false });
  assert.deepEqual(visitAction(pending), { label: "View", to: "visit/a1", call: false });
  assert.equal(visitTypeText({ consultationType: "in-clinic" }), "Clinic visit");
  assert.equal(visitTypeText({}), "Virtual visit");
});

test("the care cell prefers what the patient wrote, cut to one short line", () => {
  assert.equal(visitCare({ problem: "  Back   pain ", reason: "x", specialty: "y" }), "Back pain");
  const long = visitCare({ problem: "a".repeat(80) });
  assert.equal(long.length, 48);
  assert.ok(long.endsWith("…"));
  assert.equal(visitCare({ problem: "", reason: "Fever", specialty: "General Physician" }), "Fever");
  assert.equal(visitCare({ specialty: "Dermatology" }), "Dermatology");
  assert.equal(visitCare({}), "Virtual visit");
});
