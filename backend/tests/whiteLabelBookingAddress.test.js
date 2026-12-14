// Location rules of a white label booking by visit type, the ZIP rule, WL_BOOKING_STRICT_ADDRESS off (an older page's
// body is accepted) and on (address and ZIP required), where address and ZIP are stored, and that they are never logged
// and never reach the company login DTO.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const PartnerCase = require("../models/PartnerCase");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const { CONSENT_VERSION, readBookingInput } = require("../services/whiteLabel/bookingService");
const { getConfig } = require("../services/whiteLabel/partnerConfig");
const { caseListItem, caseDetail } = require("../services/whiteLabelCompany/serializers");

const TZ = "Asia/Kolkata";
const tomorrow = () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};
const TIMES = ["8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM", "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM"];
let env, partner, key, token, slot = 0, n = 0;
const body = (over = {}) => ({
  specialty: "Pediatrics",
  locationCountry: "India",
  locationState: "Karnataka",
  locationCity: "Bengaluru",
  problem: "Cough for three days",
  date: tomorrow(),
  time: TIMES[slot++ % TIMES.length],
  patientTimezone: TZ,
  consent: { telehealth: true, version: CONSENT_VERSION },
  ...over,
});
const book = (over) => kit.call(env.base, "POST", "/api/white-label/appointments", { token, body: body(over) });
const full = (type, over = {}) => ({ consultationType: type, address: "Flat 4B, Green Apartments, Indiranagar", zip: "560038", ...over });

before(async () => {
  env = await kit.start({ replSet: true });
  await Promise.all([Appointment.init(), PartnerCase.init(), WhiteLabelNotification.init()]);
  ({ partner, key } = await kit.makePartner({ whiteLabel: { specialties: ["Pediatrics"] } }));
});
after(async () => {
  delete process.env.WL_BOOKING_STRICT_ADDRESS;
  await env.stop();
});
beforeEach(async () => {
  process.env.WHITE_LABEL_ENV = "staging";
  delete process.env.WL_BOOKING_STRICT_ADDRESS;
  const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, { sub: `addr-${++n}-${Date.now()}`, name: "Asha Verma" }) } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  token = res.body.accessToken;
});

describe("with WL_BOOKING_STRICT_ADDRESS off (the default): an older page's body is accepted", () => {
  test("video without a city; house call with an address and no ZIP; clinic with no address", async () => {
    const video = await book({ locationCity: undefined });
    assert.equal(video.status, 201, JSON.stringify(video.body));
    assert.equal(video.body.appointment.locationCity, "");
    assert.equal((await Appointment.findById(video.body.appointment.id).lean()).visit, undefined);

    const house = await book({ consultationType: "house-call", address: "12 MG Road" });
    assert.equal(house.status, 201, JSON.stringify(house.body));
    const clinic = await book({ consultationType: "in-clinic" });
    assert.equal(clinic.status, 201, JSON.stringify(clinic.body));
  });

  test("a house call still needs its address, and a city", async () => {
    assert.equal((await book({ consultationType: "house-call" })).body.code, "invalid_address");
    assert.equal((await book({ consultationType: "house-call", address: "12 MG Road", locationCity: "" })).body.code, "invalid_city");
    assert.equal((await book({ consultationType: "in-clinic", locationCity: "" })).body.code, "invalid_city");
  });

  test("a ZIP that is sent is checked even when it is not required", async () => {
    assert.equal((await book(full("house-call", { zip: "!!" }))).body.code, "invalid_zip");
  });
});

describe("with WL_BOOKING_STRICT_ADDRESS on: the new rules", () => {
  beforeEach(() => {
    process.env.WL_BOOKING_STRICT_ADDRESS = "true";
  });

  test("video: country and state required, city optional, no address or ZIP stored", async () => {
    const res = await book({ locationCity: "", address: "ignored", zip: "ignored" });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.visit, undefined);
    assert.equal((await book({ locationState: "" })).body.code, "invalid_state");
    assert.equal((await book({ locationCountry: "" })).body.code, "invalid_country");
  });

  for (const type of ["house-call", "in-clinic"]) {
    test(`${type}: city, address and ZIP are all required`, async () => {
      assert.equal((await book(full(type, { locationCity: " " }))).body.code, "invalid_city");
      assert.equal((await book(full(type, { address: " " }))).body.code, "invalid_address");
      assert.equal((await book(full(type, { address: undefined }))).body.code, "invalid_address");
      assert.equal((await book(full(type, { zip: "" }))).body.code, "invalid_zip");
      assert.equal((await book(full(type, { zip: undefined }))).body.code, "invalid_zip");
      assert.equal((await book(full(type, { address: "x".repeat(301) }))).body.code, "invalid_address");
    });

    test(`${type}: address and ZIP are stored on the appointment; the case gets the ZIP`, async () => {
      const res = await book(full(type));
      assert.equal(res.status, 201, JSON.stringify(res.body));
      const appt = await Appointment.findById(res.body.appointment.id).lean();
      assert.equal(appt.visit.patientAddress, "Flat 4B, Green Apartments, Indiranagar");
      assert.equal(appt.visit.zip, "560038");
      assert.equal(appt.visit.address, type === "house-call" ? "Flat 4B, Green Apartments, Indiranagar" : "", "house calls keep the mirror for older readers");
      assert.equal(res.body.appointment.visit.patientAddress, "Flat 4B, Green Apartments, Indiranagar");
      assert.equal(res.body.appointment.visit.zip, "560038");
      const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
      assert.equal(kase.location.postalCode, "560038");
      assert.equal(kase.location.address, "", "the patient's house address is not copied to the case");
    });
  }

  test("the ZIP rule: 3 to 10 letters, digits, spaces or hyphens", () => {
    // The rule table is checked on the validator itself (no HTTP), so the booking rate limit is not involved.
    const config = getConfig(partner);
    const read = (zip) => readBookingInput(body(full("house-call", { zip })), config);
    for (const ok of ["560", "560038", "SW1A 1AA", "10001-1234", "K1A 0B1", "abc", "12-34", "A1 B2", "1234567890"]) {
      assert.equal(read(ok).zip, ok, ok);
    }
    for (const bad of ["12", "1", "12345678901", "56 0038 123", "56@038", "<b>1</b>", "560038!", "-560", "560-", " ", "", "\u0000\u0001"]) {
      assert.throws(() => read(bad), (e) => e.code === "invalid_zip", `${JSON.stringify(bad)} should be refused`);
    }
  });

  test("the patient's card returns the address and ZIP; an older booking returns empty values", async () => {
    const res = await book(full("in-clinic"));
    const old = await book({ consultationType: "in-clinic", address: undefined, zip: undefined });
    assert.equal(old.status, 400, "strict: not accepted any more");
    await Appointment.updateOne({ _id: res.body.appointment.id }, { $unset: { "visit.patientAddress": "", "visit.zip": "" } });
    const list = await kit.call(env.base, "GET", "/api/white-label/appointments", { token });
    const card = list.body.items.find((i) => i.id === res.body.appointment.id);
    assert.equal(card.visit.patientAddress, "");
    assert.equal(card.visit.zip, "");
  });
});

describe("privacy", () => {
  test("no request body, address or ZIP reaches the server log", async () => {
    process.env.WL_BOOKING_STRICT_ADDRESS = "true";
    const marker = "ZZ-LOGCHECK-ADDR-77";
    const seen = [];
    const original = {};
    for (const m of ["log", "info", "warn", "error", "debug"]) {
      original[m] = console[m];
      console[m] = (...args) => seen.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
    }
    try {
      assert.equal((await book(full("house-call", { address: `${marker} street`, zip: "ZZ99 9ZZ" }))).status, 201);
      await book(full("house-call", { address: `${marker} street`, zip: "!!" }));
    } finally {
      Object.assign(console, original);
    }
    const all = seen.join("\n");
    assert.ok(!all.includes(marker) && !all.includes("ZZ99 9ZZ"), "address and ZIP must not be logged");
  });

  test("the company login DTO has no address, ZIP or location", async () => {
    const res = await book(full("house-call"));
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.equal(kase.location.postalCode, "560038");
    const text = JSON.stringify([caseListItem(kase), caseDetail(kase)]);
    for (const secret of ["Green Apartments", "560038", "Indiranagar", "postalCode", "location", "Bengaluru", "address"]) {
      assert.ok(!text.includes(secret), `the company DTO leaks ${secret}`);
    }
  });
});
