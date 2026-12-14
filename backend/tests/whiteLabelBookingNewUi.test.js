// The new white label UI's booking fields: the chosen care (specialty and what it is for), where the patient is (country,
// state or region, city: all required, nothing taken from the token), "as soon as possible", no visit for someone else,
// no report upload, the 3-character symptoms minimum, and the brand colours (main, dark, soft).
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const PartnerCase = require("../models/PartnerCase");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const { CONSENT_VERSION } = require("../services/whiteLabel/bookingService");
const { INDIAN_STATES } = require("../services/whiteLabel/indianStates");
const { brandColours, getConfig, sanitizeSettings } = require("../services/whiteLabel/partnerConfig");
const { serializePartnerPublic } = require("../services/whiteLabel/serializers");

const TZ = "Asia/Kolkata";
const tomorrow = () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

let env, partner, key, n = 0;
const open = async (claims = {}) => {
  const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, { sub: `new-ui-${++n}-${Math.random()}`, ...claims }) } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
};
// A different time each call, so no slot (3 per time) fills up across the tests.
const TIMES = ["8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM"];
let slot = 0;
const valid = (over = {}) => ({
  specialty: "Pediatrics",
  locationCountry: "India",
  locationState: "Karnataka",
  locationCity: "Bengaluru",
  problem: "Cough",
  date: tomorrow(),
  time: TIMES[slot++ % TIMES.length],
  patientTimezone: TZ,
  consent: { telehealth: true, version: CONSENT_VERSION },
  ...over,
});
const book = (token, body) => kit.call(env.base, "POST", "/api/white-label/appointments", { token, body });

before(async () => {
  env = await kit.start({ replSet: true });
  process.env.WHITE_LABEL_ENV = "staging";
  await Promise.all([Appointment.init(), PartnerCase.init(), WhiteLabelNotification.init()]);
  ({ partner, key } = await kit.makePartner({ whiteLabel: { specialties: ["General Practitioner", "Pediatrics"] } }));
});
after(async () => {
  await env.stop();
});
beforeEach(() => {
  process.env.WHITE_LABEL_ENV = "staging";
});

describe("care, place and symptoms", () => {
  test("the chosen tile is the specialty; country, state and city are saved on the appointment and the case", async () => {
    const { accessToken } = await open();
    const res = await book(accessToken, valid());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.specialty, "Pediatrics");
    assert.deepEqual(
      [res.body.appointment.locationCountry, res.body.appointment.locationState, res.body.appointment.locationCity],
      ["India", "Karnataka", "Bengaluru"]
    );
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.specialty, "Pediatrics");
    assert.equal(appt.condition, "Pediatrics", "no typed reason: the care type is the reason");
    assert.deepEqual([appt.patientCountry, appt.patientState, appt.patientCity], ["India", "Karnataka", "Bengaluru"]);
    assert.equal(appt.asap, false);
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.deepEqual([kase.location.country, kase.location.state, kase.location.city], ["India", "Karnataka", "Bengaluru"]);
    assert.match(kase.messages[0].body, /Bengaluru, Karnataka, India/);
  });

  test("a condition picked from the search: its name is the reason and its specialty is saved, even when the partner has no such tile", async () => {
    const { accessToken } = await open();
    const res = await book(accessToken, valid({ specialty: "Dermatology", reason: "Acne" }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.specialty, "Dermatology");
    assert.equal(appt.condition, "Acne");
    assert.equal(res.body.appointment.reason, "Acne");
  });

  test("another country takes any state or region text; India needs a listed state", async () => {
    const { accessToken } = await open();
    const abroad = await book(accessToken, valid({ locationCountry: "France", locationState: "Bretagne", locationCity: "Rennes" }));
    assert.equal(abroad.status, 201, JSON.stringify(abroad.body));
    const appt = await Appointment.findById(abroad.body.appointment.id).lean();
    assert.deepEqual([appt.patientCountry, appt.patientState, appt.patientCity], ["France", "Bretagne", "Rennes"]);
  });

  test("a missing country or state, a missing city (house call, clinic), an unknown Indian state and a short symptom text are refused", async () => {
    const { accessToken } = await open();
    for (const [over, code] of [
      [{ locationCountry: "" }, "invalid_country"],
      [{ locationCountry: undefined }, "invalid_country"],
      [{ locationState: "Atlantis" }, "invalid_state"],
      [{ locationState: "" }, "invalid_state"],
      [{ locationCountry: "France", locationState: "  " }, "invalid_state"],
      [{ consultationType: "house-call", address: "1 Road", locationCity: " " }, "invalid_city"],
      [{ consultationType: "in-clinic", locationCity: undefined }, "invalid_city"],
      [{ specialty: "x".repeat(121) }, "invalid_specialty"],
      [{ problem: "ab" }, "invalid_problem"],
      [{ problem: "  a " }, "invalid_problem"],
    ]) {
      const before = await Appointment.countDocuments();
      const res = await book(accessToken, valid(over));
      assert.equal(res.status, 400, JSON.stringify(res.body));
      assert.equal(res.body.code, code);
      assert.equal(await Appointment.countDocuments(), before);
    }
  });

  test("the state in the sign-in link is ignored: nothing is stored without the patient choosing it", async () => {
    const { accessToken } = await open({ state: "Kerala" });
    const res = await book(accessToken, valid({ locationState: undefined }));
    assert.equal(res.status, 400);
    assert.equal(res.body.code, "invalid_state");
  });

  test("three characters of symptoms are enough", async () => {
    const { accessToken } = await open();
    assert.equal((await book(accessToken, valid({ problem: "Flu" }))).status, 201);
  });
});

describe("what admins see", () => {
  test("the booking row carries where the patient is and the ASAP flag; the case carries both too", async () => {
    const { loadAdminBookingRow } = require("../utils/adminBookingList");
    const { accessToken } = await open();
    const res = await book(accessToken, valid({ asap: true, date: undefined, time: undefined, locationCountry: "France", locationState: "Bretagne", locationCity: "Rennes" }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const row = await loadAdminBookingRow("appointment", res.body.appointment.id);
    assert.deepEqual(row.covered.location, { country: "France", state: "Bretagne", city: "Rennes" });
    assert.equal(row.covered.asap, true);
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.equal(kase.asap, true);
    assert.deepEqual([kase.location.country, kase.location.state, kase.location.city], ["France", "Bretagne", "Rennes"]);
    const timed = await book(accessToken, valid());
    const timedRow = await loadAdminBookingRow("appointment", timed.body.appointment.id);
    assert.equal(timedRow.covered.asap, false);
  });
});

describe("as soon as possible", () => {
  test("no date or time needed: the earliest free slot is stored and the booking is flagged", async () => {
    const { accessToken } = await open();
    const res = await book(accessToken, valid({ asap: true, date: undefined, time: undefined }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.asap, true);
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.ok(appt.appointmentDateTimeUtc > new Date(), "a time in the future");
    assert.match(appt.time, /^\d{1,2}:\d{2} (AM|PM)$/);
  });
});

describe("one patient, no reports", () => {
  test("a visit is always for the signed-in member; someone-else details and report uploads are not read", async () => {
    const { accessToken, user } = await open({ name: "Rahul Mehta", dob: "1990-01-01", gender: "male" });
    const res = await book(accessToken, valid({ forSomeone: { name: "Asha Mehta", age: 8, relation: "Daughter" }, medicalReports: [{ key: "patients/x/report.pdf", name: "report.pdf" }] }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.ok(!("forSomeone" in res.body.appointment));
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(String(appt.patientId), user.id);
    assert.equal(appt.patientDetails.firstName, "Rahul");
    assert.equal(appt.patientDetails.dob, "1990-01-01");
    assert.ok(!appt.bookedFor?.name);
    assert.equal(appt.medicalReports.length, 0);
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.equal(kase.patient.name, "Rahul Mehta");
    assert.equal(kase.attachments.length, 0);
    assert.doesNotMatch(kase.messages[0].body, /someone else/);
  });

  test("the sign-in state claim is still returned for the member but no longer drives the booking", async () => {
    const res = await open({ state: "Kerala" });
    assert.equal(res.user.state, "Kerala");
  });
});

describe("brand colours", () => {
  test("defaults are the design's blue", () => {
    assert.deepEqual(brandColours({}), { main: "#12467A", dark: "#0A2A4D", soft: "#E8F0FA" });
    assert.deepEqual(brandColours({ primary: "#2B3FA3" }), { main: "#12467A", dark: "#0A2A4D", soft: "#E8F0FA" }, "the old default colour moves to the new default set");
  });

  test("saved colours are used; a missing dark and soft colour is worked out from the main one", () => {
    assert.deepEqual(brandColours({ primary: "#8c1d3f", primaryDark: "#4f0f23", primarySoft: "#f9e9ee" }), { main: "#8C1D3F", dark: "#4F0F23", soft: "#F9E9EE" });
    const derived = brandColours({ primary: "#0a7d5a" });
    assert.equal(derived.main, "#0A7D5A");
    assert.match(derived.dark, /^#[0-9A-F]{6}$/);
    assert.match(derived.soft, /^#[0-9A-F]{6}$/);
    assert.notEqual(derived.dark, derived.main);
  });

  test("bad values never reach the page: only 6-digit hex colours are saved", () => {
    const { patch, errors } = sanitizeSettings({ theme: { primary: "#0a7d5a", primaryDark: "#111", primarySoft: "url(x)" } });
    assert.equal(patch["theme.primary"], "#0A7D5A");
    assert.equal(errors.length, 2);
    assert.ok(!("theme.primaryDark" in patch) && !("theme.primarySoft" in patch));
    assert.equal(sanitizeSettings({ theme: { primaryDark: "" } }).patch["theme.primaryDark"], "");
  });

  test("the public partner view carries the three colours and nothing else about the theme", () => {
    const view = serializePartnerPublic({ slug: "x", companyName: "X", whiteLabel: { theme: { primary: "#8C1D3F", primaryDark: "#4F0F23", primarySoft: "#F9E9EE", logoKey: "k" } } });
    assert.deepEqual(view.brand, { main: "#8C1D3F", dark: "#4F0F23", soft: "#F9E9EE" });
    assert.equal(getConfig({ whiteLabel: {} }).brand.main, "#12467A");
  });
});

describe("the list of states", () => {
  test("is the same in the page and the server", () => {
    const text = fs.readFileSync(path.join(__dirname, "../../frontend/src/utils/whiteLabel/indianStates.js"), "utf8");
    const array = text.slice(text.indexOf("["), text.indexOf("];"));
    const listed = [...array.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(listed, INDIAN_STATES);
  });
});
