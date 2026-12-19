// Admin Partner Cases: a white label case carries its linked appointment (specialty, visit type, status, where), read
// from the appointment and not copied. The LIST never carries the patient's address; the DETAIL does. Old cases (no
// linked appointment, no ZIP, a deleted appointment) must not break either response. In-memory MongoDB only.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const PartnerCase = require("../models/PartnerCase");
const User = require("../models/User");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const { CONSENT_VERSION } = require("../services/whiteLabel/bookingService");

const TZ = "Asia/Kolkata";
const ADDRESS = "Flat 4B, Green Apartments, Indiranagar";
const tomorrow = () => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};
const TIMES = ["8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM"];

let env, partner, key, token, admin, slot = 0;
const made = {};

const book = (over) =>
  kit.call(env.base, "POST", "/api/white-label/appointments", {
    token,
    body: {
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
    },
  });
const admins = (path) => kit.call(env.base, "GET", `/api/admin/partner-cases${path}`, { token: admin });

before(async () => {
  env = await kit.start({
    replSet: true,
    mount: (app) => {
      app.use("/api/admin/partner-cases", require("../routes/adminPartnerCases"));
      app.use("/api/admin/bookings", require("../routes/adminBookings").create());
    },
  });
  await Promise.all([Appointment.init(), PartnerCase.init(), WhiteLabelNotification.init()]);
  process.env.WHITE_LABEL_ENV = "staging";
  ({ partner, key } = await kit.makePartner({ whiteLabel: { specialties: ["Pediatrics"] } }));
  const session = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, { sub: `pc-${Date.now()}`, name: "Pat Ient" }) } });
  assert.equal(session.status, 200, JSON.stringify(session.body));
  token = session.body.accessToken;
  admin = await kit.makeAdminToken("admin");

  for (const [name, over] of Object.entries({
    video: {},
    house: { consultationType: "house-call", address: ADDRESS, zip: "560038" },
    clinic: { consultationType: "in-clinic", address: ADDRESS, zip: "560038" },
  })) {
    const res = await book(over);
    assert.equal(res.status, 201, JSON.stringify(res.body));
    made[name] = res.body.appointment.id;
  }
});
after(async () => env.stop());

const findItem = (list, appointmentId) => list.items.find((c) => String(c.linkedAppointment?._id) === String(appointmentId));

describe("list", () => {
  test("every white label visit type is listed, each with its appointment's specialty, type, status and ZIP", async () => {
    const res = await admins("");
    assert.equal(res.status, 200);
    for (const [name, type] of [["video", "video"], ["house", "house-call"], ["clinic", "in-clinic"]]) {
      const item = findItem(res.body, made[name]);
      assert.ok(item, `${name} case is listed`);
      assert.equal(item.source, "white-label");
      assert.equal(item.linkedAppointment.consultationType, type);
      assert.equal(item.linkedAppointment.specialty, "Pediatrics");
      assert.ok(item.linkedAppointment.status);
    }
    assert.equal(findItem(res.body, made.house).linkedAppointment.visit.zip, "560038");
    assert.equal(findItem(res.body, made.clinic).linkedAppointment.visit.zip, "560038");
  });

  test("the patient's address is NOT in the list response", async () => {
    const res = await admins("");
    const text = JSON.stringify(res.body);
    assert.ok(!text.includes(ADDRESS), "no full address anywhere in the list");
    assert.ok(!text.includes("patientAddress"));
    const visit = findItem(res.body, made.house).linkedAppointment.visit;
    assert.equal(visit.address, undefined);
    assert.equal(visit.patientAddress, undefined);
  });

  test("only the selected appointment fields come back (no patient, payment or billing data)", async () => {
    const res = await admins("");
    const appt = findItem(res.body, made.house).linkedAppointment;
    for (const field of ["patientId", "patientDetails", "billing", "paymentAmount", "problem", "consent"]) {
      assert.equal(appt[field], undefined, `${field} is not selected`);
    }
  });
});

describe("detail", () => {
  test("the full house call address is in the detail response (admin only)", async () => {
    const list = await admins("");
    const id = findItem(list.body, made.house)._id;
    const res = await admins(`/${id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.linkedAppointment.visit.address, ADDRESS);
    assert.equal(res.body.linkedAppointment.visit.patientAddress, ADDRESS);
    assert.equal(res.body.linkedAppointment.visit.zip, "560038");
    assert.equal(res.body.linkedAppointment.patientId, undefined);
  });

  test("the case still carries only the ZIP, not the address (unchanged)", async () => {
    const list = await admins("");
    const item = findItem(list.body, made.house);
    assert.equal(item.location.postalCode, "560038");
    assert.ok(!JSON.stringify(item.location).includes(ADDRESS));
  });
});

describe("old cases do not crash", () => {
  test("a case with no linked appointment, no ZIP and no source, and a case whose appointment is gone", async () => {
    const base = {
      partner: partner._id,
      submittedBy: new mongoose.Types.ObjectId(),
      serviceType: "teleconsultation",
      patient: { name: "Old Case" },
    };
    const none = await PartnerCase.create({ ...base, caseNumber: `OLD-${Date.now()}-1` });
    const gone = await PartnerCase.create({ ...base, caseNumber: `OLD-${Date.now()}-2`, source: "white-label", linkedAppointment: new mongoose.Types.ObjectId() });

    const list = await admins("?limit=100");
    assert.equal(list.status, 200);
    assert.equal(list.body.items.find((c) => String(c._id) === String(none._id)).linkedAppointment, null);
    assert.equal(list.body.items.find((c) => String(c._id) === String(gone._id)).linkedAppointment, null);

    for (const doc of [none, gone]) {
      const detail = await admins(`/${doc._id}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.body.linkedAppointment, null);
    }
  });
});

describe("source filter (Partner Cases and White Label Cases pages)", () => {
  let portal;
  before(async () => {
    // A Partner Dashboard case has no source; one saved as "partner-portal" is standard too.
    const base = { partner: partner._id, submittedBy: new mongoose.Types.ObjectId(), serviceType: "teleconsultation", patient: { name: "Portal Patient" } };
    portal = [
      await PartnerCase.create({ ...base, caseNumber: `STD-${Date.now()}-1` }),
      await PartnerCase.create({ ...base, caseNumber: `STD-${Date.now()}-2`, source: "partner-portal", status: "cancelled" }),
    ];
  });

  const ids = (res) => res.body.items.map((c) => String(c._id));

  test("white-label lists only white label cases, standard lists every other case, and the two add up to all", async () => {
    const [all, wl, standard] = await Promise.all(["", "&source=white-label", "&source=standard"].map((q) => admins(`?limit=100${q}`)));
    assert.ok(wl.body.items.length >= 3 && wl.body.items.every((c) => c.source === "white-label"));
    assert.ok(standard.body.items.every((c) => c.source !== "white-label"));
    for (const doc of portal) {
      assert.ok(ids(standard).includes(String(doc._id)));
      assert.ok(!ids(wl).includes(String(doc._id)));
    }
    assert.equal(wl.body.total + standard.body.total, all.body.total);
  });

  test("it combines with search and pagination, and an unknown value means all", async () => {
    const searched = await admins("?source=white-label&q=Portal%20Patient");
    assert.equal(searched.body.total, 0);
    const paged = await admins("?source=standard&q=Portal%20Patient&limit=1");
    assert.equal(paged.body.total, 2);
    assert.equal(paged.body.pages, 2);
    const [all, unknown] = await Promise.all([admins(""), admins("?source=toString")]);
    assert.equal(unknown.body.total, all.body.total);
  });

  test("stats follow the same filter", async () => {
    const [all, wl, standard] = await Promise.all(["", "?source=white-label", "?source=standard"].map((q) => admins(`/stats${q}`)));
    for (const status of PartnerCase.CASE_STATUSES) assert.equal(wl.body[status] + standard.body[status], all.body[status], status);
    assert.ok(standard.body.cancelled >= 1);
    assert.equal(wl.body.cancelled, 0);
  });
});

describe("white label list fields: patient email, original doctor, case link", () => {
  test("the list carries the patient's contact email (never the internal login address or the user record)", async () => {
    const res = await admins("");
    const item = findItem(res.body, made.house);
    assert.equal(item.patientEmail, "asha@example.com");
    const internal = (await User.findOne({ _id: (await Appointment.findById(made.house).lean()).patientId }).lean()).email;
    assert.notEqual(internal, "asha@example.com", "the user's own email is the internal address");
    assert.ok(!JSON.stringify(res.body).includes(internal), "the internal login address is not in the response");
    assert.equal(item.linkedAppointment.patientId, undefined);
    // A case with no appointment still answers, with an empty email.
    const none = res.body.items.find((c) => !c.linkedAppointment);
    if (none) assert.equal(none.patientEmail, "");
  });

  test("the detail response has no patient email field", async () => {
    const list = await admins("");
    const res = await admins(`/${findItem(list.body, made.house)._id}`);
    assert.equal(res.body.patientEmail, undefined);
    assert.equal(res.body.linkedAppointment.patientId, undefined);
  });

  test("originalDoctorName comes back once an admin swapped the doctor, empty before", async () => {
    assert.equal(findItem((await admins("")).body, made.video).linkedAppointment.originalDoctorName || "", "");
    await Appointment.updateOne({ _id: made.video }, { $set: { originalDoctorName: "Dr. Previous" } });
    assert.equal(findItem((await admins("")).body, made.video).linkedAppointment.originalDoctorName, "Dr. Previous");
  });

  test("the single-booking row names the partner case id and number (admin only)", async () => {
    const res = await kit.call(env.base, "GET", `/api/admin/bookings/${made.house}`, { token: admin });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const item = findItem((await admins("")).body, made.house);
    assert.equal(res.body.booking.covered.partnerCaseId, String(item._id));
    assert.equal(res.body.booking.covered.caseNumber, item.caseNumber);
    const anon = await kit.call(env.base, "GET", `/api/admin/bookings/${made.house}`, {});
    assert.ok([401, 403].includes(anon.status));
  });
});
