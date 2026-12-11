// The new white label UI's booking fields: the chosen care tile (specialty), the state the patient is in, "as soon as
// possible", a visit for someone else, the 3-character symptoms minimum, the state claim of the token, and the brand
// colours (main, dark, soft).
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
const valid = (over = {}) => ({
  specialty: "Pediatrics",
  locationState: "Karnataka",
  problem: "Cough",
  date: tomorrow(),
  time: "10:00 AM",
  patientTimezone: TZ,
  consent: { telehealth: true, adult: true, version: CONSENT_VERSION },
  medicalReports: [],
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

describe("care tile, state and symptoms", () => {
  test("the chosen tile is the specialty, the state is saved on the appointment and the case", async () => {
    const { accessToken } = await open();
    const res = await book(accessToken, valid());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.specialty, "Pediatrics");
    assert.equal(res.body.appointment.locationState, "Karnataka");
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.specialty, "Pediatrics");
    assert.equal(appt.condition, "Pediatrics", "no typed reason: the care type is the reason");
    assert.equal(appt.patientState, "Karnataka");
    assert.equal(appt.asap, false);
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.equal(kase.location.state, "Karnataka");
  });

  test("a specialty the partner does not offer, an unknown state and a 2-character symptom text are refused", async () => {
    const { accessToken } = await open();
    for (const [over, code] of [
      [{ specialty: "Neurosurgery" }, "invalid_specialty"],
      [{ locationState: "Atlantis" }, "invalid_state"],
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

  test("three characters of symptoms are enough", async () => {
    const { accessToken } = await open();
    assert.equal((await book(accessToken, valid({ problem: "Flu" }))).status, 201);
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

describe("a visit for someone else", () => {
  test("the patient on the appointment and the case is the other person; the member stays the booker", async () => {
    const { accessToken, user } = await open({ name: "Rahul Mehta", dob: "1990-01-01", gender: "male" });
    const res = await book(accessToken, valid({ forSomeone: { name: "Asha Mehta", age: 8, relation: "Daughter" } }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.deepEqual(res.body.appointment.forSomeone, { name: "Asha Mehta", relation: "Daughter" });
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(String(appt.patientId), user.id);
    assert.equal(appt.patientDetails.firstName, "Asha");
    assert.equal(appt.patientDetails.lastName, "Mehta");
    assert.equal(appt.patientDetails.dob, "");
    assert.equal(appt.patientAgeAtBooking, 8);
    assert.equal(appt.bookedFor.relation, "Daughter");
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.equal(kase.patient.name, "Asha Mehta");
    assert.match(kase.messages[0].body, /someone else.*Daughter, age 8/);
  });

  test("name, age and relation are required and checked", async () => {
    const { accessToken } = await open();
    for (const other of [{ name: "", age: 8, relation: "Son" }, { name: "A", age: -1, relation: "Son" }, { name: "A", age: 200, relation: "Son" }, { name: "A", age: 8, relation: "" }, { name: "A", age: "x", relation: "Son" }]) {
      const res = await book(accessToken, valid({ forSomeone: other }));
      assert.equal(res.status, 400, JSON.stringify(other));
      assert.equal(res.body.code, "invalid_patient");
    }
  });
});

describe("the state in the partner's token", () => {
  test("is returned as the member's state and listed as sent by the partner", async () => {
    const res = await open({ state: "Kerala" });
    assert.equal(res.user.state, "Kerala");
    assert.ok(res.readOnlyFields.includes("state"));
    const without = await open();
    assert.ok(!without.readOnlyFields.includes("state"));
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
