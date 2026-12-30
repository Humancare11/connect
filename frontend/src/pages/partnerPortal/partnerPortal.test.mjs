// The logic of the partner dashboard that needs no browser. Run: node --test src/pages/partnerPortal/partnerPortal.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { countNew, keepSeen, openQuestion, readSeen } from "./chat.js";
import { atStart, docParts, fromCents, fullName, initials, inText, missingText, money, onlyAmount, shortName, toCents } from "./config.js";
import { changed, EMPTY, faults, notFilled, toServer } from "./newCaseForm.js";
import { patientMessage } from "./message.js";
import { casesCsvText } from "./papers.js";
import { birthDate, COUNTRIES, joinPhone, moment, placeText, splitPhone, stamp, statesOf } from "./places.js";
import { button, status, stepNotes, steps } from "./status.js";

const good = { ...EMPTY, name: "Asha Patel", gender: "Female", day: "4", month: "5", year: "1990", dial: "IN", prefix: "91", phone: "09820000000", email: "a@x.example", problem: "High fever.", country: "IN", state: "Goa", zone: "Asia/Kolkata", agree: true };
const row = (extra) => ({ no: "HC-1", ref: "", stage: "sent", todo: null, service: "teleconsultation", urgency: "routine", problem: "", partner: "Co", patient: { name: "A", dob: "" }, place: { code: "IN", country: "India", state: "Goa", city: "", zone: "Asia/Kolkata" }, missing: [], at: 0, doctor: "", offer: null, gop: null, bill: null, more: null, link: "", linkSent: null, reported: false, spareAsked: 0, ...extra });

test("amounts are whole cents", () => {
  assert.equal(toCents("90"), 9000);
  assert.equal(toCents("19.99"), 1999);
  for (const wrong of ["", "1.999", "-5", "1e3", "abc", "."]) assert.ok(Number.isNaN(toCents(wrong)), wrong);
  assert.equal(fromCents(9050), "90.50");
  assert.equal(fromCents(9000), "90");
  assert.equal(onlyAmount("1,250.5 usd"), "1250.5");
  assert.equal(money(9000, "usd"), "$90");
  assert.equal(money(9050, "eur"), "€90.50");
});

test("form: each box is checked, and a good form passes", () => {
  assert.deepEqual(faults(good, false), {});
  assert.equal(faults(good, true).partner, "Choose the partner");
  const wrong = { name: "A", day: "", phone: "12", email: "x", problem: "..", country: "", agree: false };
  assert.deepEqual(Object.keys(faults({ ...good, ...wrong }, false)).sort(), ["agree", "birth", "country", "email", "name", "phone", "problem"]);
  assert.ok(faults({ ...good, service: "house-call" }, false).address);
  assert.ok(faults({ ...good, service: "in-clinic" }, false).city);
  assert.ok(faults({ ...good, country: "US", state: "Texas" }, false).pharmacy);
  assert.ok(!faults({ ...good, country: "US", state: "Texas", pharmacyBy: "later" }, false).pharmacy);
  assert.ok(faults({ ...good, when: "pick", date: "2020-01-01", time: "10:00" }, false).when);
  assert.equal(faults({ ...good, country: "SG", state: "" }, false).state, undefined); // no states there
});

test("form: the country follows the phone code until somebody chooses one", () => {
  assert.equal(changed(EMPTY, { name: "Nora" }).country, ""); // the form starts with +91, but nobody chose it
  assert.equal(changed(EMPTY, { dial: "IN", prefix: "91", phone: "", picked: false }).country, "");
  const again = changed(EMPTY, { dial: "IN", prefix: "91", phone: "", picked: true });
  assert.deepEqual([again.country, "picked" in again], ["IN", false]);
  let f = changed(EMPTY, { dial: "IN", phone: "98" });
  assert.deepEqual([f.country, f.state, f.city, f.countryByHand], ["IN", "", "", false]);
  assert.match(f.zone, /^Asia\/(Kolkata|Calcutta)$/); // two names for one clock
  f = changed(f, { state: "Goa" });
  f = changed(f, { dial: "IN", phone: "981" }); // typing the number changes nothing in step 3
  assert.equal(f.state, "Goa");
  f = changed(f, { dial: "DE", phone: "981" });
  assert.deepEqual([f.country, f.state], ["DE", ""]);
  f = changed(f, { dial: "AW", phone: "981" }); // not in our country list
  assert.deepEqual([f.country, f.zone], ["", ""]);
  f = changed(changed(f, { dial: "US", phone: "981" }), { country: "FR" });
  f = changed(f, { dial: "IN", phone: "981" });
  assert.deepEqual([f.country, f.countryByHand], ["FR", true]);
  const sent = toServer({ ...good, countryByHand: true }, "id", []);
  assert.deepEqual(sent, toServer(good, "id", []));
  assert.ok(!("countryByHand" in sent) && !("dial" in sent));
});

test("form: nothing about the patient is required, and the last step says what is missing", () => {
  const empty = { ...good, name: "", gender: "", day: "", month: "", year: "", phone: "", email: "" };
  assert.deepEqual(faults(empty, false), {});
  assert.deepEqual(Object.keys(faults(empty, true)), ["partner"]);
  assert.deepEqual(notFilled(empty), ["name", "gender", "date of birth", "phone", "email"]);
  assert.deepEqual(notFilled({ ...good, country: "US", pharmacyBy: "later" }), ["pharmacy"]);
  assert.deepEqual(notFilled(good), []);
  const sent = toServer(empty, "id", []);
  assert.deepEqual([sent.name, sent.gender, sent.dob, sent.phone, sent.phoneCountry, sent.email], ["", "", "", "", "", ""]);
});

test("a case without a name reads well everywhere", () => {
  const c = row({ no: "HC-7", patient: { name: "", dob: "" }, link: "https://x.example", offer: { doctor: "Dr. Rao", at: 0, fee: 1, currency: "usd" } });
  assert.deepEqual([fullName(c), shortName(c), inText(c), atStart(c)], ["No name given", "No name given, HC-7", "the patient", "The patient"]);
  assert.match(patientMessage(c), /^Hello, your video visit \(case HC-7\) with Dr\. Rao is on /);
  assert.match(patientMessage({ ...c, patient: { name: "Asha Patel" } }), /^Hello Asha, your video visit with Dr\. Rao/);
  assert.match(casesCsvText([c], "partner").split("\r\n")[1], /^HC-7,,No name given,/);
});

test("documents are split by the side that the server saved, never by a name", () => {
  const docs = [{ id: "a", side: "partner", by: "Humancare", see: true }, { id: "b", side: "team", by: "Partner Co", see: true }, { id: "c", side: "team", see: false }, { id: "d", side: "partner", kind: "receipt", see: true }, { id: "e", side: "team", see: false, draft: true }];
  const ids = (x) => Object.fromEntries(Object.entries(x).map(([k, l]) => [k, l.map((d) => d.id).join("")]));
  assert.deepEqual(ids(docParts(docs, "team")), { received: "ad", sent: "b", own: "ce" });
  assert.deepEqual(ids(docParts(docs.filter((d) => d.see), "partner")), { received: "b", sent: "ad", own: "" });
});

test("the credit for the place names is on the Terms page, not on the form", () => {
  const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
  assert.ok(!read("./NewCase.jsx").includes("GeoNames"));
  const terms = read("../PrivacyPolicies/TermsOfService1.jsx");
  for (const x of ["Place names:", "https://www.geonames.org/", "https://creativecommons.org/licenses/by/4.0/"]) assert.ok(terms.includes(x), x);
});

test("form: what the server gets", () => {
  const out = toServer({ ...good, when: "pick", date: "2030-01-31", time: "16:00" }, "id", []);
  assert.equal(out.at, Date.UTC(2030, 0, 31, 10, 30));
  assert.equal(out.dob, "1990-05-04");
  assert.deepEqual([out.phone, out.phoneCountry], ["+91 9820000000", "IN"]);
  assert.equal(toServer({ ...good, phone: "" }, "id", []).phone, ""); // only a code is no phone
  assert.equal(toServer({ ...good, country: "US", pharmacyBy: "later", pharmacy: "typed before" }, "id", []).pharmacy, "");
});

test("dates, clocks and phone numbers", () => {
  assert.equal(birthDate({ day: "31", month: "2", year: "1990" }), "");
  assert.equal(moment("2030-07-01", "09:00", "America/New_York"), Date.UTC(2030, 6, 1, 13));
  assert.equal(moment("2030-01-01", "09:00", "America/New_York"), Date.UTC(2030, 0, 1, 14));
  assert.ok(COUNTRIES.length > 180 && COUNTRIES.every((c) => c.name));
  assert.ok(statesOf("IN").includes("Goa"));
  assert.equal(placeText({ code: "", country: "Somewhere", state: "", city: "Town" }), "Town, Somewhere");
});

test("phone numbers: the country comes from the code, and a chosen country stays when several share it", () => {
  const list = [["AG", "1268"], ["AX", "358"], ["CA", "1"], ["DE", "49"], ["FI", "358"], ["IN", "91"], ["KZ", "7"], ["RU", "7"], ["US", "1"]].map(([code, dial]) => ({ code, dial }));
  const split = (text, now) => { const p = splitPhone(text, now, list); return p && `${p.dial} ${p.prefix} ${p.phone}`; };
  assert.equal(split("+91 98200 00000", ""), "IN 91 9820000000");
  assert.equal(split("0049 151 0000000", "IN"), "DE 49 1510000000");
  assert.equal(split("+1 416 555 0100", "CA"), "CA 1 4165550100");
  assert.equal(split("+1 416 555 0100", "IN"), "US 1 4165550100");
  assert.equal(split("+1 268 464 1234", ""), "AG 1268 4641234");
  assert.equal(split("+1 268 464 1234", "US"), "US 1 2684641234");
  assert.deepEqual([split("+7 900", ""), split("+358 40", "")], ["RU 7 900", "FI 358 40"]);
  assert.deepEqual([split("98200 00000", "IN"), split("", ""), split("+000", "")], [null, null, null]);
  assert.equal(joinPhone({ dial: "IT", prefix: "39", phone: "061234" }), "+39 061234");
  assert.equal(joinPhone({ dial: "IN", prefix: "91", phone: "" }), "");
});

test("words and buttons, also for old cases", () => {
  assert.equal(status(row({ stage: "billed" }), "partner").text, "Finished"); // an old bill that is not linked
  assert.equal(status(row({ stage: "done" }), "partner").text, "Visit finished");
  assert.equal(status(row({ stage: "done", reported: true }), "partner").text, "Report ready");
  assert.equal(status(row({ stage: "billed", bill: {} }), "partner").text, "Bill to pay");
  assert.equal(button(row({ stage: "billed", bill: {} }), "partner").text, "View bill");
  assert.equal(button(row({ stage: "ready", link: "https://x" }), "partner").text, "Send link");
  assert.equal(button(row({ stage: "ready" }), "partner").text, "Open");
  assert.equal(status(row({ stage: "ready", spareAsked: 5 }), "team").text, "Link not working");
  assert.equal(missingText(row({ missing: ["pharmacy", "email"] })), "pharmacy, email");
});

test("I have paid: the words while our team checks, and after the answer", () => {
  const said = row({ stage: "billed", bill: {}, payment: { state: "said" } }), no = { ...said, payment: { state: "no" } }, todo = { ...said, todo: { id: "payment" } };
  assert.deepEqual(status(said, "partner"), { text: "Payment sent", color: "blue" });
  assert.deepEqual(status(todo, "team"), { text: "Partner says paid", color: "amber" });
  assert.deepEqual(button(todo, "team"), { text: "Check the payment", main: true });
  assert.equal(button(said, "partner").main, false); // nobody asks them to pay again
  assert.deepEqual([status(no, "partner").text, button(no, "partner").text, status(no, "team").text], ["Bill to pay", "View bill", "Waiting for payment"]);
  assert.equal(status({ ...said, stage: "paid" }, "partner").text, "Finished");
});

test("the report is a step only when there is one", () => {
  const at = (x, side = "partner") => { const s = steps(row(x), side); return `${s.done}/${s.names.length}${s.names.includes("Report") ? " report" : ""}`; };
  assert.equal(at({ stage: "ready" }), "3/5");
  assert.equal(at({ stage: "report" }), "4/5");
  assert.equal(at({ stage: "check" }, "team"), "4/6 report");
  assert.equal(at({ stage: "done", reported: true }), "5/6 report");
  assert.equal(at({ stage: "billed", bill: {} }), "4/5");
  assert.equal(at({ stage: "billed", bill: {}, reported: true }), "5/6 report");
  assert.equal(at({ stage: "paid", bill: {} }), "5/5");
  assert.equal(at({ stage: "billed" }), "5/5"); // an old bill that is not linked
  assert.deepEqual(["partner", "team"].map((side) => status(row({ stage: "report" }), side).text), ["Visit finished", "Visit finished"]);
  assert.equal(status(row({ stage: "report", more: { state: "asked" } }), "partner").text, "Please approve");
});

test("Excel list: no formulas, quotes kept, and doctor pay only for the team", () => {
  const list = [row({ patient: { name: "=HYPERLINK(\"x\")", dob: "" }, ref: "-1+1", problem: "a, \"b\"", offer: { at: 0, fee: 9000, cost: 5500, currency: "usd" }, gop: { limit: 9000, currency: "usd" } })];
  const partner = casesCsvText(list, "partner"), team = casesCsvText(list, "team");
  assert.ok(partner.includes("\"'=HYPERLINK(\"\"x\"\")\""));
  assert.ok(partner.includes("'-1+1"));
  assert.ok(!partner.includes("55") && !partner.includes("Doctor cost"));
  assert.ok(team.includes("Doctor cost") && team.includes(",55,"));
});

test("under a step: a time only when the case has it, and never a guess", () => {
  const log = [[1, "Sent the case"], [2, "Found Dr. A for $90"], [3, "Approved up to $90"], [9, "Approved $120"]].map(([at, text]) => ({ at, text }));
  const notes = (x, side = "partner") => stepNotes(row({ at: 1, log, ...x }), side);
  assert.deepEqual(notes({ stage: "sent" }), [1, "", "", "", "After the visit"]);
  assert.deepEqual(notes({ stage: "ready", offer: { at: 5 } }), [1, 2, 3, 5, "After the visit"]);
  assert.deepEqual(notes({ stage: "report", offer: { at: 5 } }, "team"), [1, 2, 3, 5, "Send it now"]);
  assert.deepEqual(notes({ stage: "report", offer: { at: 5 }, more: { state: "asked" } }), [1, 2, 3, 5, ""]);
  assert.deepEqual(notes({ stage: "paid", offer: { at: 5 }, reported: true, report: { sentAt: 7 }, bill: { at: 8 } }), [1, 2, 3, 5, 7, 8]);
  assert.deepEqual(notes({ stage: "billed", log: [{ at: 4, text: "The bill was sent" }] }), [1, "", "", "", ""]); // an old case
});

test("initials and short times", () => {
  assert.deepEqual(["Rita Ann Sample", "Rita", "", "édith piaf"].map((name) => initials({ patient: { name } })), ["RS", "R", "", "ÉP"]);
  const now = Date.UTC(2026, 11, 30, 6), at = (...x) => stamp(Date.UTC(...x), "UTC", now).replace(/\u00a0/g, " ");
  assert.deepEqual([at(2026, 11, 30, 8), at(2026, 11, 28, 9, 10), at(2025, 0, 2, 13)], ["Today, 8 am", "28 Dec, 9:10 am", "2 Jan 2025, 1 pm"]);
});

test("new chat messages: only from the other side, not above my own answer, and no storage is no problem", () => {
  const m = (side, who, ask) => ({ side, who, ask }), ours = m("team", "Humancare"), mine = m("partner", "Meera");
  const count = (list, seen = 0) => countNew(list, "partner", "Meera", seen);
  assert.deepEqual([count([]), count([ours, ours]), count([ours, ours], 1), count([ours, ours], 5)], [0, 2, 1, 0]);
  assert.deepEqual([count([ours, mine]), count([ours, mine, ours]), count([ours, m("partner", "Another person")])], [0, 1, 1]);
  assert.equal(readSeen({ id: "a" }, { id: "c" }), 0); keepSeen({ id: "a" }, { id: "c" }, 2);
  assert.deepEqual([[], [m("team", "x", true)], [m("team", "x", true), mine], [ours]].map((messages) => openQuestion({ messages })), [false, true, false, false]);
});
