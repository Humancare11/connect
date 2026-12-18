import { test } from "node:test";
import assert from "node:assert/strict";
import { BACK, NEXT, STEPS, isValidZip, needsAddress, canContinue, emptyDraft, buildBookingBody, reviewRows, careTiles, dayChips, whenLabel, stepNumber, visitTypeFrom, typeOffered, modeText } from "./visitFlow.js";
import { searchCare, mappedSpecialty } from "./careSearch.js";
import { brandStyle, normalizeBrand, initials, DEFAULT_BRAND } from "./brand.js";
import { timelineFor, visitPhase, activeVisit, visitCardText, doctorLabel } from "./visitStatus.js";
import { knownState, INDIAN_STATES } from "./indianStates.js";
import { bootProgress } from "./bootProgress.js";

const filled = () => ({
  ...emptyDraft(),
  locationCountry: "India",
  locationState: "Karnataka",
  locationCity: "Bengaluru",
  specialty: "Pediatrics",
  symptoms: "Cough",
  consents: { telehealth: true },
});

test("back goes one step back, and from the first step to Home", () => {
  // Location, Symptoms ("who"), Need, When ("mode"), Review. The keys are the ones the host page has always been sent.
  assert.deepEqual(STEPS, ["location", "who", "need", "mode", "review"]);
  assert.deepEqual(BACK, { location: "home", who: "location", need: "who", mode: "need", review: "mode" });
  assert.deepEqual(NEXT, { location: "who", who: "need", need: "mode", mode: "review" });
  assert.equal(stepNumber("location"), 1);
  assert.equal(stepNumber("review"), 5);
});

test("the location starts empty: nothing is pre-filled, not even from the link", () => {
  const d = emptyDraft();
  assert.deepEqual([d.locationCountry, d.locationState, d.locationCity], ["", "", ""]);
  assert.equal(canContinue("location", d), false);
  assert.equal(knownState(" kerala "), "Kerala");
  assert.equal(INDIAN_STATES.length, 36);
});

test("each step asks for what it needs", () => {
  const d = filled();
  assert.equal(canContinue("location", { ...d, locationState: "" }), false);
  assert.equal(canContinue("location", { ...d, locationCountry: "" }), false);
  assert.equal(canContinue("location", { ...d, locationCity: "  " }), true, "video: the city is optional");
  assert.equal(canContinue("location", { ...d, locationState: "Atlantis" }), false, "India needs a listed state");
  assert.equal(canContinue("location", d), true);
  const abroad = { ...d, locationCountry: "France", locationState: "Île-de-France", locationCity: "Paris" };
  assert.equal(canContinue("location", abroad), true, "other countries take any text");
  assert.equal(canContinue("location", { ...abroad, locationState: " " }), false);
  assert.equal(canContinue("need", { ...d, specialty: "" }), false);
  assert.equal(canContinue("need", d), true);
  assert.equal(canContinue("mode", d), true, "video, as soon as possible");
  assert.equal(canContinue("mode", { ...d, when: "later" }), false, "a time must be picked");
  assert.equal(canContinue("mode", { ...d, when: "later", date: "2026-12-12", time: "10:00 AM" }), true);
  assert.equal(canContinue("mode", { ...d, consultationType: "house-call" }), true, "the address is no longer asked on this step");
});

test("house call and clinic visit need city, full address and ZIP on the Location step", () => {
  for (const consultationType of ["house-call", "in-clinic"]) {
    const d = { ...filled(), consultationType, address: " 12 MG Road ", zip: " 560038 " };
    assert.equal(canContinue("location", d), true, consultationType);
    assert.equal(canContinue("location", { ...d, locationCity: " " }), false, "city required");
    assert.equal(canContinue("location", { ...d, address: "  " }), false, "address required");
    assert.equal(canContinue("location", { ...d, zip: "" }), false, "ZIP required");
    assert.equal(canContinue("location", { ...d, zip: "12" }), false, "ZIP too short");
  }
  assert.equal(needsAddress("video"), false);
});

test("the ZIP rule: 3 to 10 letters, digits, spaces or hyphens (the same as the server)", () => {
  for (const ok of ["560", "560038", "SW1A 1AA", "10001-1234", "K1A 0B1", " 560038 "]) assert.equal(isValidZip(ok), true, ok);
  for (const bad of ["", "12", "12345678901", "56@038", "<b>", "-560", "560-", "  "]) assert.equal(isValidZip(bad), false, JSON.stringify(bad));
});

test("the Home tile sets the visit type; house calls and clinic visits only when the partner offers them", () => {
  assert.equal(emptyDraft("house-call").consultationType, "house-call");
  assert.equal(emptyDraft("in-clinic").consultationType, "in-clinic");
  assert.equal(emptyDraft("teleport").consultationType, "video");
  assert.equal(emptyDraft().consultationType, "video");
  assert.equal(visitTypeFrom(null), "video");
  assert.equal(typeOffered("video", []), true);
  assert.equal(typeOffered("house-call", ["teleconsultation"]), false);
  assert.equal(typeOffered("house-call", ["house-call"]), true);
  assert.equal(typeOffered("in-clinic", undefined), false);
  assert.deepEqual(modeText("video", "Pune"), { heading: "When would you like to meet?", sub: "Video call with the doctor" });
  assert.equal(modeText("house-call").heading, "Where should the doctor come?");
  assert.deepEqual(modeText("in-clinic", "Pune"), { heading: "When would you like to visit?", sub: "Clinic near Pune" });
});

test("the patient step needs 3+ characters of symptoms and the consent", () => {
  const d = filled();
  assert.equal(canContinue("who", d), true);
  assert.equal(canContinue("who", { ...d, symptoms: "ab" }), false);
  assert.equal(canContinue("who", { ...d, symptoms: "  a  " }), false);
  assert.equal(canContinue("who", { ...d, consents: { telehealth: false } }), false);
});

test("the booking body carries the tile, place and timing, and nothing about someone else or reports", () => {
  const body = buildBookingBody(filled(), { timezone: "Asia/Kolkata", consentVersion: "v1" });
  assert.equal(body.specialty, "Pediatrics");
  assert.deepEqual([body.locationCountry, body.locationState, body.locationCity], ["India", "Karnataka", "Bengaluru"]);
  assert.equal(body.asap, true);
  assert.ok(!("date" in body) && !("time" in body) && !("reason" in body));
  assert.equal(body.consultationType, "video");
  assert.deepEqual(body.consent, { telehealth: true, version: "v1" });
  for (const key of ["forSomeone", "medicalReports", "address", "zip"]) assert.ok(!(key in body), key);
  const later = buildBookingBody(
    { ...filled(), reason: "Acne", when: "later", date: "2026-12-12", time: "10:00 AM", consultationType: "house-call", address: " 1 Road ", locationCountry: "France", locationState: " Bretagne ", locationCity: " Rennes " },
    { timezone: "Asia/Kolkata", consentVersion: "v1" }
  );
  assert.equal(later.asap, false);
  assert.equal(later.date, "2026-12-12");
  assert.equal(later.address, "1 Road");
  assert.ok("zip" in later, "a house call sends the ZIP");
  const noCity = buildBookingBody({ ...filled(), locationCity: " " }, { timezone: "Asia/Kolkata", consentVersion: "v1" });
  assert.equal(noCity.locationCity, "", "video: an empty city is sent as empty");
  const clinicBody = buildBookingBody({ ...filled(), consultationType: "in-clinic", address: " 5 Lake Rd ", zip: " 411001 " }, { timezone: "Asia/Kolkata", consentVersion: "v1" });
  assert.deepEqual([clinicBody.address, clinicBody.zip], ["5 Lake Rd", "411001"]);
  assert.equal(later.reason, "Acne");
  assert.deepEqual([later.locationState, later.locationCity], ["Bretagne", "Rennes"]);
});

test("the review shows the cost as covered by the partner, never a dollar copay", () => {
  const rows = reviewRows(filled(), { memberName: "Rahul Mehta", partnerName: "Acko" });
  assert.deepEqual(rows.map((r) => r[0]), ["Patient", "Care", "Visit", "When", "Your location", "Your cost"]);
  assert.equal(rows.at(-1)[1], "₹0 · Covered by Acko");
  assert.equal(rows[0][1], "Rahul Mehta");
  assert.equal(rows[2][1], "Virtual visit");
  assert.equal(rows[3][1], "As soon as possible");
  assert.ok(!JSON.stringify(rows).includes("$"));
  assert.equal(rows[4][1], "Bengaluru, Karnataka, India");
  const house = reviewRows({ ...filled(), consultationType: "house-call", address: "12 MG Road", zip: "560038" }, { memberName: "R", partnerName: "Acko" });
  assert.ok(house.some((r) => r[0] === "Address" && r[1] === "12 MG Road · ZIP 560038"), "address and ZIP on one line");
  const clinic = reviewRows({ ...filled(), reason: "Acne", consultationType: "in-clinic", address: "5 Lake Rd", zip: "411001" }, { memberName: "R", partnerName: "Acko" });
  assert.ok(clinic.some((r) => r[0] === "Address" && r[1] === "5 Lake Rd · ZIP 411001"));
  assert.ok(clinic.some((r) => r[0] === "Clinic" && r[1] === "Near Bengaluru · our care team confirms it with you"));
  const body = buildBookingBody({ ...filled(), consultationType: "in-clinic", clinicId: "abc" }, { timezone: "Asia/Kolkata", consentVersion: "v1" });
  assert.ok(!("clinicId" in body), "the patient never sends a clinic");
  assert.ok(clinic.some((r) => r[0] === "Consultation for" && r[1] === "Acne"));
});

test("care tiles come from the partner's specialties, each with a description", () => {
  const tiles = careTiles(["General Practitioner", "Pediatrics", "Dermatology", "Oncology"]);
  assert.equal(tiles.length, 4);
  assert.equal(tiles[1].desc, "Care for children");
  assert.ok(tiles.every((t) => t.desc && t.icon));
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
  assert.equal(m.title, "Request sent");
  assert.deepEqual(m.steps.map((s) => s.state), ["done", "now", ""]);
  assert.equal(m.steps[0].sub, "Pediatrics · Virtual visit");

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

const DATA = {
  categories: [
    { id: "skin-and-hair-care", title: "Skin & Hair Care", type: "category", keywords: ["skin", "rash"] },
    { id: "women-health", title: "Women's Health", type: "category", keywords: ["period"] },
  ],
  specialties: [
    { id: "dermatology", title: "Dermatology", type: "specialty", category: "skin-and-hair-care", keywords: ["skin doctor"] },
    { id: "gynecology", title: "Gynecology", type: "specialty", category: "women-health", keywords: [] },
  ],
  conditions: [
    { id: "acne", title: "Acne", type: "condition", category: "skin-and-hair-care", specialty: "dermatology", keywords: ["pimples"] },
    { id: "pcos", title: "PCOS", type: "condition", category: "women-health", specialty: "unknown-id", keywords: [] },
  ],
};

test("search covers specialties, categories and conditions, any case, part of a word", () => {
  const groups = searchCare(DATA, "  SKIN ");
  assert.deepEqual(groups.map((g) => g.label), ["Specialties", "Categories"], "keywords match too");
  assert.deepEqual(searchCare(DATA, "pimp").map((g) => g.label), ["Conditions"]);
  assert.deepEqual(searchCare(DATA, "ACN")[0].items[0].name, "Acne");
  assert.deepEqual(searchCare(DATA, ""), []);
  assert.deepEqual(searchCare(DATA, "zzz"), []);
  assert.deepEqual(searchCare(null, "a"), []);
  const many = { ...DATA, conditions: Array.from({ length: 12 }, (_, i) => ({ id: "c" + i, title: "Cond " + i, type: "condition", category: "women-health", specialty: "gynecology" })) };
  const g = searchCare(many, "cond")[0];
  assert.equal(g.items.length, 8);
  assert.equal(g.more, 4);
});

test("picking a condition or category maps to a specialty and sets what the visit is for", () => {
  const acne = searchCare(DATA, "acne")[0].items[0];
  assert.deepEqual([acne.specialty, acne.reason], ["Dermatology", "Acne"]);
  const pcos = searchCare(DATA, "pcos")[0].items[0];
  assert.deepEqual([pcos.specialty, pcos.reason], ["Women's Health", "PCOS"], "unknown specialty falls back to the category");
  const cat = searchCare(DATA, "women")[0];
  assert.equal(cat.label, "Categories");
  assert.deepEqual([cat.items[0].specialty, cat.items[0].reason], ["Gynecology", "Women's Health"], "first specialty of the category");
  const spec = searchCare(DATA, "dermat")[0].items[0];
  assert.deepEqual([spec.specialty, spec.reason], ["Dermatology", ""]);
  assert.equal(mappedSpecialty({ type: "category", id: "x", title: "X" }, { categories: [], specialties: [] }), "X");
});
