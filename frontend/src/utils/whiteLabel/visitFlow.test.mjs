import { test } from "node:test";
import assert from "node:assert/strict";
import { BACK, STEPS, canContinue, emptyDraft, buildBookingBody, reviewRows, careTiles, dayChips, whenLabel, stepNumber, otherIsValid } from "./visitFlow.js";
import { brandStyle, normalizeBrand, initials, DEFAULT_BRAND } from "./brand.js";
import { timelineFor, visitPhase, activeVisit, visitCardText, doctorLabel } from "./visitStatus.js";
import { knownState, INDIAN_STATES } from "./indianStates.js";
import { bootProgress } from "./bootProgress.js";

const filled = () => ({ ...emptyDraft({ state: "karnataka" }), specialty: "Pediatrics", symptoms: "Cough", consents: { telehealth: true, adult: true } });

test("back goes one step back, and from the first step to Home", () => {
  assert.deepEqual(STEPS, ["location", "need", "mode", "who", "review"]);
  assert.equal(BACK.location, "home");
  assert.equal(BACK.need, "location");
  assert.equal(BACK.review, "who");
  assert.equal(stepNumber("location"), 1);
  assert.equal(stepNumber("review"), 5);
});

test("the state from the token pre-fills only when it is a real state", () => {
  assert.equal(emptyDraft({ state: "karnataka" }).locationState, "Karnataka");
  assert.equal(emptyDraft({ state: "Atlantis" }).locationState, "");
  assert.equal(knownState(" kerala "), "Kerala");
  assert.equal(INDIAN_STATES.length, 36);
});

test("each step asks for what it needs", () => {
  const d = filled();
  assert.equal(canContinue("location", { ...d, locationState: "" }), false);
  assert.equal(canContinue("location", d), true);
  assert.equal(canContinue("need", { ...d, specialty: "" }), false);
  assert.equal(canContinue("need", d), true);
  assert.equal(canContinue("mode", d), true, "video, as soon as possible");
  assert.equal(canContinue("mode", { ...d, when: "later" }), false, "a time must be picked");
  assert.equal(canContinue("mode", { ...d, when: "later", date: "2026-12-12", time: "10:00 AM" }), true);
  assert.equal(canContinue("mode", { ...d, consultationType: "house-call" }), false);
  assert.equal(canContinue("mode", { ...d, consultationType: "house-call", address: " 12 MG Road " }), true);
  assert.equal(canContinue("mode", { ...d, consultationType: "in-clinic" }), false);
  assert.equal(canContinue("mode", { ...d, consultationType: "in-clinic", clinicId: "abc" }), true);
});

test("the patient step needs 3+ characters of symptoms, both consents and a valid other person", () => {
  const d = filled();
  assert.equal(canContinue("who", d), true);
  assert.equal(canContinue("who", { ...d, symptoms: "ab" }), false);
  assert.equal(canContinue("who", { ...d, symptoms: "  a  " }), false);
  assert.equal(canContinue("who", { ...d, consents: { telehealth: true, adult: false } }), false);
  const other = { name: "Asha", age: "8", relation: "Daughter" };
  assert.equal(canContinue("who", { ...d, forSomeone: true, other: { name: "", age: "", relation: "" } }), false);
  assert.equal(canContinue("who", { ...d, forSomeone: true, other }), true);
  assert.equal(otherIsValid({ ...other, age: "200" }), false);
  assert.equal(otherIsValid({ ...other, age: "" }), false);
  assert.equal(otherIsValid({ ...other, age: "1.5" }), false);
});

test("the booking body carries the tile, state, timing and the other person", () => {
  const body = buildBookingBody(filled(), { timezone: "Asia/Kolkata", consentVersion: "v1" });
  assert.equal(body.specialty, "Pediatrics");
  assert.equal(body.locationState, "Karnataka");
  assert.equal(body.asap, true);
  assert.ok(!("date" in body) && !("time" in body));
  assert.equal(body.consultationType, "video");
  assert.ok(!("forSomeone" in body) && !("address" in body));
  const later = buildBookingBody(
    { ...filled(), when: "later", date: "2026-12-12", time: "10:00 AM", consultationType: "house-call", address: " 1 Road ", forSomeone: true, other: { name: " Asha ", age: "8", relation: "Daughter " } },
    { timezone: "Asia/Kolkata", consentVersion: "v1", medicalReports: [{ key: "k" }] }
  );
  assert.equal(later.asap, false);
  assert.equal(later.date, "2026-12-12");
  assert.equal(later.address, "1 Road");
  assert.deepEqual(later.forSomeone, { name: "Asha", age: 8, relation: "Daughter" });
  assert.deepEqual(later.medicalReports, [{ key: "k" }]);
});

test("the review shows the cost as covered by the partner, never a dollar copay", () => {
  const rows = reviewRows(filled(), { memberName: "Rahul Mehta", partnerName: "Acko" });
  assert.deepEqual(rows.map((r) => r[0]), ["Patient", "Care", "Visit", "When", "Your location", "Your cost"]);
  assert.equal(rows.at(-1)[1], "₹0 · Covered by Acko");
  assert.equal(rows[0][1], "Rahul Mehta");
  assert.equal(rows[2][1], "Video visit");
  assert.equal(rows[3][1], "As soon as possible");
  assert.ok(!JSON.stringify(rows).includes("$"));
  const other = reviewRows({ ...filled(), forSomeone: true, other: { name: "Asha", age: "8", relation: "Daughter" }, consultationType: "in-clinic" }, { memberName: "R", partnerName: "Acko", clinicName: "City Clinic" });
  assert.equal(other[0][1], "Asha (Daughter, 8)");
  assert.ok(other.some((r) => r[0] === "Clinic" && r[1] === "City Clinic"));
});

test("care tiles come from the partner's specialties, searchable, each with a description", () => {
  const tiles = careTiles(["General Practitioner", "Pediatrics", "Dermatology", "Oncology"]);
  assert.equal(tiles.length, 4);
  assert.equal(tiles[1].desc, "Care for children");
  assert.ok(tiles.every((t) => t.desc && t.icon));
  assert.deepEqual(careTiles(["General Practitioner", "Dermatology"], "skin").map((t) => t.name), ["Dermatology"]);
  assert.deepEqual(careTiles(["General Practitioner"], "zzz"), []);
  assert.deepEqual(careTiles(undefined), []);
});

test("day chips start today in the patient's zone; labels read well", () => {
  const chips = dayChips("Asia/Kolkata", 4, new Date("2026-12-11T20:00:00Z")); // 01:30 on 12 Dec in India
  assert.deepEqual(chips.map((c) => c.value), ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15"]);
  assert.deepEqual(chips.slice(0, 2).map((c) => c.label), ["Today", "Tomorrow"]);
  assert.equal(chips[2].label, "Mon 14 Dec");
  assert.equal(whenLabel("2026-12-12", "10:00 AM"), "Sat 12 Dec · 10:00 AM");
  assert.equal(whenLabel("", "10:00 AM"), "");
});

test("brand colours become the design's variables, and bad values fall back to the blue", () => {
  const style = brandStyle({ main: "#8C1D3F", dark: "#4F0F23", soft: "#F9E9EE" });
  assert.equal(style["--b"], "#8c1d3f");
  assert.equal(style["--bd"], "#4f0f23");
  assert.equal(style["--bs"], "#f9e9ee");
  assert.equal(style["--bpulse"], "rgba(140,29,63,.15)");
  assert.deepEqual(normalizeBrand(undefined), DEFAULT_BRAND);
  assert.deepEqual(normalizeBrand({ main: "red", dark: "url(x)", soft: "#12" }), DEFAULT_BRAND);
  assert.equal(brandStyle(DEFAULT_BRAND)["--bpulse"], "rgba(18,70,122,.15)");
  assert.equal(initials("Dr. Priya Raman"), "PR");
  assert.equal(initials(""), "Dr");
});

const card = (over = {}) => ({ id: "a1", stage: "pending", step: 0, doctorName: "", specialty: "Pediatrics", consultationType: "video", startsAt: "2026-12-12T10:00:00.000Z", ...over });

test("the status timeline follows the request: matching, assigned, confirmed", () => {
  assert.equal(visitPhase(card()), "matching");
  const m = timelineFor(card());
  assert.equal(m.title, "Request received");
  assert.deepEqual(m.steps.map((s) => s.state), ["done", "now", ""]);
  assert.equal(m.steps[0].sub, "Pediatrics · Video visit");

  const a = card({ step: 1, doctorName: "Priya Raman" });
  assert.equal(visitPhase(a), "assigned");
  const at = timelineFor(a);
  assert.deepEqual(at.steps.map((s) => s.state), ["done", "done", "now"]);
  assert.equal(at.steps[1].sub, "Dr. Priya Raman assigned, waiting for confirmation");

  const c = card({ stage: "confirmed", step: 2, doctorName: "Dr. Priya Raman" });
  assert.equal(visitPhase(c), "confirmed");
  assert.equal(timelineFor(c, "Sat 12 Dec · 10:00 AM").steps[2].sub, "Sat 12 Dec · 10:00 AM");
  assert.equal(visitPhase(card({ stage: "completed" })), "done");
  assert.equal(doctorLabel("dr. Priya"), "Dr. Priya");
});

test("Home shows the confirmed visit first, then the pending one; nothing when none is open", () => {
  const pending = card({ id: "p", startsAt: "2026-12-12T09:00:00.000Z" });
  const confirmed = card({ id: "c", stage: "confirmed", step: 2, doctorName: "Priya Raman", startsAt: "2026-12-14T09:00:00.000Z" });
  assert.equal(activeVisit([pending, confirmed]).id, "c");
  assert.equal(activeVisit([pending]).id, "p");
  assert.equal(activeVisit([card({ stage: "completed" })]), null);
  assert.equal(activeVisit([]), null);
  assert.deepEqual(visitCardText(pending), ["Request sent", "Matching you with a licensed doctor"]);
  assert.deepEqual(visitCardText(confirmed, "Mon 14 Dec · 2:30 PM"), ["Dr. Priya Raman", "Mon 14 Dec · 2:30 PM · tap to join"]);
  assert.equal(visitCardText({ ...confirmed, consultationType: "house-call" }, "x")[1], "x · tap for details");
});

test("the opening checklist: first line runs, the second starts if the answer is slow, all done when ready", () => {
  assert.equal(bootProgress({ ready: false, waitedMs: 0 }), 0);
  assert.equal(bootProgress({ ready: false, waitedMs: 500 }), 0);
  assert.equal(bootProgress({ ready: false, waitedMs: 1100 }), 1);
  assert.equal(bootProgress({ ready: true, waitedMs: 0 }), 3);
});
