// Phase 3: the white label booking. A covered request (Appointment + PartnerCase, ₹0, no payment), its checks, who can
// see it, and how the admin assign and the doctor confirm keep the case and the patient's bell in step.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const PartnerCase = require("../models/PartnerCase");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const actions = require("../utils/adminBookingActions");
const { confirmAppointment } = require("../controllers/appointmentController");
const { syncBooking } = require("../services/whiteLabel/bookingSync");
const { CONSENT_VERSION } = require("../services/whiteLabel/bookingService");

const TZ = "Asia/Kolkata";
const dayIn = (offset) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
};
const TOMORROW = dayIn(1);

// Waits for the work a route does after it has answered (sync, notifications).
const eventually = async (check, ms = 3000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) return value;
    await new Promise((r) => setTimeout(r, 25));
  }
};

let env, partnerA, partnerB, keyA, tokA1, tokA2, tokB1;
const openSession = async (partner, key, claims = {}) => {
  const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, claims) } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.accessToken;
};

before(async () => {
  env = await kit.start({ replSet: true });
  process.env.WHITE_LABEL_ENV = "staging";
  await Promise.all([Appointment.init(), PartnerCase.init(), WhiteLabelNotification.init()]);
  const a = await kit.makePartner({ whiteLabel: { specialties: ["General Practitioner", "Pediatrics"], priceDisplay: { amount: 599, currency: "inr" } } });
  const b = await kit.makePartner();
  partnerA = a.partner;
  keyA = a.key;
  partnerB = b.partner;
  tokA1 = await openSession(a.partner, a.key, { sub: "cust-a1", email: "a1@example.com" });
  tokA2 = await openSession(a.partner, a.key, { sub: "cust-a2", email: "a2@example.com" });
  // Same customer id as A's first customer, at another partner: a different patient.
  tokB1 = await openSession(b.partner, b.key, { sub: "cust-a1", email: "b1@example.com" });
});
after(async () => {
  await env.stop();
});
beforeEach(() => {
  process.env.WHITE_LABEL_ENV = "staging";
});

const valid = (over = {}) => ({
  reason: "Fever and body ache",
  problem: "Fever since two days, 101F, body ache.",
  date: TOMORROW,
  time: "10:00 AM",
  patientTimezone: TZ,
  locationCountry: "India",
  locationState: "Karnataka",
  locationCity: "Bengaluru",
  consent: { telehealth: true, version: CONSENT_VERSION },
  ...over,
});
const book = (token, body) => kit.call(env.base, "POST", "/api/white-label/appointments", { token, body });

describe("booking options and slots", () => {
  test("the struck-through fee is the partner's override", async () => {
    const res = await kit.call(env.base, "GET", "/api/white-label/booking/options", { token: tokA1 });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.listPrice, { amount: 599, currency: "inr" });
    assert.equal(res.body.consentVersion, CONSENT_VERSION);
    assert.equal(res.body.reasonMax, 120);
    assert.equal(res.body.problemMax, 1000);
  });

  test("slots cover the partner's window", async () => {
    const res = await kit.call(env.base, "GET", `/api/white-label/slots?date=${TOMORROW}&tz=${encodeURIComponent(TZ)}`, { token: tokA1 });
    assert.equal(res.status, 200);
    assert.equal(res.body.slots[0].time, "8:00 AM");
    assert.equal(res.body.slots.at(-1).time, "9:30 PM");
    assert.ok(res.body.slots.every((s) => s.available));
  });

  test("a past date and a bad zone are refused", async () => {
    const past = await kit.call(env.base, "GET", `/api/white-label/slots?date=${dayIn(-1)}&tz=${encodeURIComponent(TZ)}`, { token: tokA1 });
    assert.equal(past.status, 400);
    const zone = await kit.call(env.base, "GET", `/api/white-label/slots?date=${TOMORROW}&tz=Nowhere%2FCity`, { token: tokA1 });
    assert.equal(zone.status, 400);
  });

  test("no token, no slots", async () => {
    const res = await kit.call(env.base, "GET", `/api/white-label/slots?date=${TOMORROW}&tz=${encodeURIComponent(TZ)}`);
    assert.equal(res.status, 401);
  });
});

describe("sending a booking request", () => {
  let created;

  test("creates a ₹0 covered Appointment and its PartnerCase together", async () => {
    const res = await book(tokA1, valid());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    created = res.body;
    assert.equal(res.body.appointment.stage, "pending");
    assert.equal(res.body.appointment.step, 0);
    assert.equal(res.body.appointment.reason, "Fever and body ache");
    assert.match(res.body.caseNumber, /\S/);

    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.status, "pending");
    assert.equal(appt.consultationPrice, 0);
    assert.notEqual(appt.paymentStatus, "paid");
    assert.equal(appt.billing.type, "partner");
    assert.equal(String(appt.billing.partner), String(partnerA._id));
    assert.equal(appt.condition, "Fever and body ache");
    assert.equal(appt.problem, "Fever since two days, 101F, body ache.");
    assert.ok(!appt.category && !appt.specialty, "category and specialty wait for the admin");
    assert.equal(appt.consent.version, CONSENT_VERSION);
    assert.equal(appt.consent.telehealth, true);
    assert.ok(!appt.consent.adult, "the 18+ box is gone");
    assert.deepEqual([appt.patientCountry, appt.patientState, appt.patientCity], ["India", "Karnataka", "Bengaluru"]);

    const kase = await PartnerCase.findById(appt.billing.partnerCase).lean();
    assert.ok(kase, "the case is linked from the appointment");
    assert.equal(String(kase.linkedAppointment), String(appt._id));
    assert.equal(String(kase.partner), String(partnerA._id));
    assert.equal(kase.source, "white-label");
    assert.equal(kase.status, "submitted");
    assert.equal(kase.caseNumber, res.body.caseNumber);
  });

  test("the bell says the request was received", async () => {
    const note = await eventually(() => WhiteLabelNotification.findOne({ appointment: created.appointment.id, type: "received" }).lean());
    assert.ok(note, "received notification");
    const res = await kit.call(env.base, "GET", "/api/white-label/notifications", { token: tokA1 });
    assert.equal(res.status, 200);
    assert.ok(res.body.unread >= 1);
    assert.ok(res.body.items.some((n) => n.type === "received" && n.appointmentId === created.appointment.id));
    const read = await kit.call(env.base, "POST", "/api/white-label/notifications/read", { token: tokA1, body: {} });
    assert.equal(read.status, 200);
    const after = await kit.call(env.base, "GET", "/api/white-label/notifications", { token: tokA1 });
    assert.equal(after.body.unread, 0);
  });

  test("the patient sees it under Pending", async () => {
    const res = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA1 });
    assert.equal(res.status, 200);
    assert.equal(res.body.counts.pending, 1);
    assert.equal(res.body.items[0].id, created.appointment.id);
  });

  const refusals = [
    ["no consent", { consent: { telehealth: false } }, 400, "consent_required"],
    ["consent not true", { consent: { telehealth: "yes" } }, 400, "consent_required"],
    ["no reason", { reason: "  " }, 400, "invalid_reason"],
    ["reason over 120", { reason: "x".repeat(121) }, 400, "invalid_reason"],
    ["no problem", { problem: "" }, 400, "invalid_problem"],
    ["problem over 1000", { problem: "x".repeat(1001) }, 400, "invalid_problem"],
    ["time outside the window", { time: "7:30 AM" }, 400, "invalid_time"],
    ["past date", { date: dayIn(-1) }, 400, "invalid_date"],
    ["too far ahead", { date: dayIn(61) }, 400, "invalid_date"],
    ["bad zone", { patientTimezone: "Mars/Base" }, 400, "invalid_timezone"],
  ];
  for (const [name, over, status, code] of refusals) {
    test(`refused: ${name}`, async () => {
      // Its own patient: the booking limit (10 an hour per patient) counts refused requests too.
      const token = await openSession(partnerA, keyA, { sub: `cust-refused-${code}-${Math.random()}` });
      const before = await Appointment.countDocuments();
      const res = await book(token, valid(over));
      assert.equal(res.status, status, JSON.stringify(res.body));
      assert.equal(res.body.code, code);
      assert.equal(await Appointment.countDocuments(), before, "nothing saved");
    });
  }

  test("a slot takes three requests, then it is full", async () => {
    const time = "11:00 AM";
    for (let i = 0; i < 3; i += 1) assert.equal((await book(tokA2, valid({ time }))).status, 201);
    const slots = await kit.call(env.base, "GET", `/api/white-label/slots?date=${TOMORROW}&tz=${encodeURIComponent(TZ)}`, { token: tokA1 });
    assert.equal(slots.body.slots.find((s) => s.time === time).reason, "full");
    const cases = await PartnerCase.countDocuments({ partner: partnerA._id });
    const res = await book(tokA1, valid({ time }));
    assert.equal(res.status, 409);
    assert.equal(res.body.code, "slot_unavailable");
    assert.equal(await PartnerCase.countDocuments({ partner: partnerA._id }), cases, "no case for a refused request");
    // Another partner's requests do not fill this partner's slot.
    assert.equal((await book(tokB1, valid({ time }))).status, 201);
  });

  test("a normal patient token cannot use the white label booking", async () => {
    const token = await kit.makeAdminToken("user");
    const res = await book(token, valid());
    assert.ok([401, 403].includes(res.status), `got ${res.status}`);
  });
});

describe("tenant isolation", () => {
  test("another customer of the same partner sees none of A1's bookings or notifications", async () => {
    const mine = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA1 });
    const ids = new Set(mine.body.items.map((i) => i.id));
    const other = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA2 });
    assert.equal(other.status, 200);
    assert.ok(other.body.items.every((i) => !ids.has(i.id)));
    const notes = await kit.call(env.base, "GET", "/api/white-label/notifications", { token: tokA2 });
    assert.ok(notes.body.items.every((n) => !ids.has(n.appointmentId)));
  });

  test("the same customer id at another partner is another patient", async () => {
    const mine = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA1 });
    const ids = new Set(mine.body.items.map((i) => i.id));
    const other = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokB1 });
    assert.equal(other.status, 200);
    assert.ok(other.body.items.length >= 1, "B1 has its own booking");
    assert.ok(other.body.items.every((i) => !ids.has(i.id)));
    const appts = await Appointment.find({ _id: { $in: other.body.items.map((i) => i.id) } }).lean();
    assert.ok(appts.every((a) => String(a.billing.partner) === String(partnerB._id)));
    const notes = await kit.call(env.base, "GET", "/api/white-label/notifications", { token: tokB1 });
    assert.ok(notes.body.items.every((n) => !ids.has(n.appointmentId)));
  });

  test("marking read only touches the caller's own notifications", async () => {
    await eventually(() => WhiteLabelNotification.countDocuments({ partner: partnerA._id, readAt: null }).then((n) => n > 0));
    const unreadA = await WhiteLabelNotification.countDocuments({ partner: partnerA._id, readAt: null });
    await kit.call(env.base, "POST", "/api/white-label/notifications/read", { token: tokB1, body: {} });
    assert.equal(await WhiteLabelNotification.countDocuments({ partner: partnerA._id, readAt: null }), unreadA);
  });
});

describe("admin assign and doctor confirm keep the case in step", () => {
  const app = { get: () => null };
  const actor = { id: "000000000000000000000001", name: "Admin", role: "admin" };
  let apptId, doctor, enrollment;

  before(async () => {
    const res = await book(tokA1, valid({ time: "4:00 PM", reason: "Child cough" }));
    assert.equal(res.status, 201);
    apptId = res.body.appointment.id;
    // A testing booking sends no email or push from the admin and doctor actions.
    await Appointment.updateOne({ _id: apptId }, { $set: { isTesting: true } });
    doctor = await Doctor.create({ name: "Dr Meera Rao", email: `meera${Date.now()}@x.co`, password: "SecretPw1!" });
    enrollment = await Enrollment.create({
      firstName: "Meera", surname: "Rao", doctorId: doctor._id, email: `meera${Date.now()}@enroll.co`, approvalStatus: "approved", timezone: TZ,
    });
  });

  test("assigning needs a specialty the partner offers", async () => {
    await assert.rejects(actions.assignDoctor(app, apptId, { doctorId: String(enrollment._id) }, actor), (e) => e.code === "specialty_required");
    await assert.rejects(
      actions.assignDoctor(app, apptId, { doctorId: String(enrollment._id), specialty: "Dermatology" }, actor),
      (e) => e.code === "specialty_invalid"
    );
    assert.equal((await Appointment.findById(apptId).lean()).status, "pending");
  });

  test("assign sets the specialty and doctor, moves the case to assigned and tells the patient", async () => {
    await actions.assignDoctor(app, apptId, { doctorId: String(enrollment._id), specialty: "Pediatrics" }, actor);
    const appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.status, "assigned");
    assert.equal(appt.specialty, "Pediatrics");
    assert.equal(String(appt.doctorId), String(doctor._id));
    const kase = await eventually(() => PartnerCase.findOne({ _id: appt.billing.partnerCase, status: "assigned" }).lean());
    assert.ok(kase, "case assigned");
    assert.equal(String(kase.assignedDoctor), String(doctor._id));
    const note = await eventually(() => WhiteLabelNotification.findOne({ appointment: apptId, type: "assigned" }).lean());
    assert.match(note.text, /Dr Meera Rao/);

    const list = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA1 });
    const card = list.body.items.find((i) => i.id === apptId);
    assert.equal(card.step, 1);
    assert.equal(card.doctorName, "Dr Meera Rao");
    assert.equal(card.specialty, "Pediatrics");
  });

  test("the doctor's confirm moves the case to in-progress and tells the patient", async () => {
    const req = { params: { id: apptId }, user: { id: String(doctor._id) }, app };
    const res = { code: 0, status(c) { this.code = c; return this; }, json() { return this; } };
    await confirmAppointment(req, res);
    assert.equal(res.code, 200);
    const appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.status, "confirmed");
    const kase = await eventually(() => PartnerCase.findOne({ _id: appt.billing.partnerCase, status: "in-progress" }).lean());
    assert.ok(kase, "case in progress");
    assert.ok(await eventually(() => WhiteLabelNotification.findOne({ appointment: apptId, type: "confirmed" }).lean()));
    const list = await kit.call(env.base, "GET", "/api/white-label/appointments?stage=confirmed", { token: tokA1 });
    assert.ok(list.body.items.some((i) => i.id === apptId));
  });

  test("complete shows under Completed and closes the case", async () => {
    await Appointment.updateOne({ _id: apptId }, { $set: { status: "complete" } });
    await syncBooking(await Appointment.findById(apptId), "completed", actor);
    const appt = await Appointment.findById(apptId).lean();
    assert.equal((await PartnerCase.findById(appt.billing.partnerCase).lean()).status, "completed");
    const list = await kit.call(env.base, "GET", "/api/white-label/appointments", { token: tokA1 });
    assert.equal(list.body.counts.completed, 1);
    assert.ok(list.body.items.some((i) => i.id === apptId && i.stage === "completed"));
  });

  test("a normal booking is never touched by the sync", async () => {
    const plain = await Appointment.create({ patientId: doctor._id, date: TOMORROW, time: "10:00 AM", status: "pending" });
    const notesBefore = await WhiteLabelNotification.countDocuments();
    const casesBefore = await PartnerCase.countDocuments();
    await syncBooking(plain, "assigned", actor);
    await syncBooking(plain, "confirmed", actor);
    assert.equal(await WhiteLabelNotification.countDocuments(), notesBefore);
    assert.equal(await PartnerCase.countDocuments(), casesBefore);
  });
});
