// Phase 4.2: records, visit notes, uploaded files, "Documents ready", and the house call / clinic consultation types.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
// Signed links are made locally by the AWS SDK; these values only let it sign (nothing is sent to AWS).
process.env.AWS_S3_BUCKET = process.env.AWS_S3_BUCKET || "test-bucket";
process.env.AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || "AKIATESTTESTTEST";
process.env.AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY || "test-secret-key";
process.env.AWS_REGION = process.env.AWS_REGION || "us-east-1";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const PartnerCase = require("../models/PartnerCase");
const ChatMessage = require("../models/ChatMessage");
const ClinicListing = require("../models/ClinicListing");
const WhiteLabelNotification = require("../models/WhiteLabelNotification");
const { isBlockedForWhiteLabel, RECORD_ROUTES } = require("../middleware/blockWhiteLabelSessions");
const { documentsReady, onDocumentsReady } = require("../services/whiteLabel/bookingSync");
const { CONSENT_VERSION } = require("../services/whiteLabel/bookingService");
const uploadStorage = require("../utils/uploadStorage");

const REFUSED = "not_available_in_white_label";
const TZ = "Asia/Kolkata";
const dayIn = (offset) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
};
const eventually = async (check, ms = 3000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value || Date.now() > end) return value;
    await new Promise((r) => setTimeout(r, 25));
  }
};

let env, partner, key, videoOnly, videoKey;
const open = async (p, k, claims) => {
  const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(p, k, claims) } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return { token: res.body.accessToken, userId: res.body.user.id, user: res.body.user };
};
const valid = (over = {}) => ({
  reason: "Knee pain",
  problem: "Pain in the left knee for a week.",
  date: dayIn(2),
  time: "11:00 AM",
  patientTimezone: TZ,
  locationCountry: "India",
  locationState: "Maharashtra",
  locationCity: "Pune",
  consent: { telehealth: true, version: CONSENT_VERSION },
  ...over,
});
const book = (token, body) => kit.call(env.base, "POST", "/api/white-label/appointments", { token, body });
const covered = (userId, p = partner, over = {}) =>
  Appointment.create({
    patientId: userId,
    doctorId: null,
    date: dayIn(3),
    time: "10:00 AM",
    consultationPrice: 0,
    status: "completed",
    billing: { type: "partner", partner: p._id },
    ...over,
  });

before(async () => {
  env = await kit.start({
    replSet: true,
    mount: (app) => {
      app.use("/api/medical", require("../routes/medical"));
      app.use("/api/consultation-reports", require("../routes/consultationReports"));
    },
  });
  process.env.WHITE_LABEL_ENV = "staging";
  await Promise.all([Appointment.init(), PartnerCase.init(), WhiteLabelNotification.init()]);
  ({ partner, key } = await kit.makePartner());
  ({ partner: videoOnly, key: videoKey } = await kit.makePartner({ whiteLabel: { services: ["video"] } }));
});
after(async () => {
  await env.stop();
});

describe("the guard leaves the record routes open", () => {
  test("no rule blocks a record route, in any spelling", () => {
    assert.ok(RECORD_ROUTES.length >= 9);
    for (const [method, route] of RECORD_ROUTES) {
      assert.equal(method, "GET");
      const url = route.replace(/:[A-Za-z]+/g, "abc123");
      for (const variant of [url, `${url}/`, url.toUpperCase(), `${url}?x=1`]) {
        assert.equal(isBlockedForWhiteLabel(method, variant), false, `${method} ${variant} is blocked`);
      }
    }
  });

  test("the normal patient record lists answer the white label session", async () => {
    const me = await open(partner, key, { sub: "rec-lists" });
    for (const path of ["/api/medical/my-prescriptions", "/api/medical/my-certificates", "/api/medical/my-reports", "/api/consultation-reports/mine"]) {
      const res = await kit.call(env.base, "GET", path, { token: me.token });
      assert.notEqual(res.body?.code, REFUSED, path);
      assert.equal(res.status, 200, `${path}: ${JSON.stringify(res.body)}`);
    }
  });
});

describe("uploaded files", () => {
  let me, other, mine, theirs, doctorId;
  // The storage's answer about who uploaded each key (S3 object metadata), faked here.
  const uploadedBy = {};
  const realHead = uploadStorage.headUploadByKey;
  before(() => {
    uploadStorage.headUploadByKey = async (key) => (key in uploadedBy ? { key, uploadedBy: uploadedBy[key] } : null);
  });
  after(() => {
    uploadStorage.headUploadByKey = realHead;
  });
  before(async () => {
    me = await open(partner, key, { sub: "rec-files-1" });
    other = await open(partner, key, { sub: "rec-files-2" });
    doctorId = new mongoose.Types.ObjectId();
    mine = await covered(me.userId, partner, { doctorId, medicalReports: [{ key: "uploads/booking-report.pdf", name: "blood.pdf", type: "application/pdf" }] } /* an old booking that still holds a report: it must not be listed */);
    theirs = await covered(other.userId, partner, { medicalReports: [{ key: "uploads/other-report.pdf", name: "other.pdf" }] });
    await ChatMessage.create([
      { appointmentId: mine._id, senderId: mine.patientId, senderRole: "doctor", message: "", fileUrl: "uploads/call-photo.png", fileName: "rash.png", fileType: "image/png" },
      { appointmentId: theirs._id, senderId: theirs.patientId, senderRole: "user", message: "", fileUrl: "uploads/other-call.png", fileName: "x.png" },
      // A message from this patient that names the other patient's file: it must never get a link.
      { appointmentId: mine._id, senderId: mine.patientId, senderRole: "user", message: "", fileUrl: "uploads/other-call.png", fileName: "stolen.png" },
    ]);
    uploadedBy["uploads/call-photo.png"] = String(doctorId);
    uploadedBy["uploads/other-call.png"] = other.userId;
  });

  test("the list has the patient's call files only, never a report attached to a booking", async () => {
    const res = await kit.call(env.base, "GET", "/api/white-label/documents/uploads", { token: me.token });
    assert.equal(res.status, 200);
    const names = res.body.items.map((f) => f.name).sort();
    assert.deepEqual(names, ["rash.png", "stolen.png"]);
    const call = res.body.items.find((f) => f.name === "rash.png");
    assert.equal(call.from, "doctor");
    assert.equal(call.appointmentId, String(mine._id));
    // The storage key itself is never in the list.
    assert.ok(!JSON.stringify(res.body).includes("uploads/"));
  });

  test("a short-lived link for an own file", async () => {
    const list = await kit.call(env.base, "GET", "/api/white-label/documents/uploads", { token: me.token });
    const file = list.body.items.find((f) => f.name === "rash.png");
    const res = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${file.appointmentId}/${file.id}/url`, { token: me.token });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.match(res.body.url, /X-Amz-Expires=300/);
    assert.match(res.body.url, /call-photo\.png/);
  });

  test("another patient's file is not found, by their appointment or by guessing the key on mine", async () => {
    const otherId = Buffer.from("uploads/other-report.pdf").toString("base64url");
    const viaTheirs = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${theirs._id}/${otherId}/url`, { token: me.token });
    assert.equal(viaTheirs.status, 404);
    const viaMine = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${mine._id}/${otherId}/url`, { token: me.token });
    assert.equal(viaMine.status, 404);
    const bad = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/not-an-id/${otherId}/url`, { token: me.token });
    assert.equal(bad.status, 404);
  });

  test("a call file gets a link only when the patient or the appointment's doctor uploaded it", async () => {
    const list = await kit.call(env.base, "GET", "/api/white-label/documents/uploads", { token: me.token });
    const rash = list.body.items.find((f) => f.name === "rash.png");
    const ok = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${rash.appointmentId}/${rash.id}/url`, { token: me.token });
    assert.equal(ok.status, 200);
    const stolen = list.body.items.find((f) => f.name === "stolen.png");
    const no = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${stolen.appointmentId}/${stolen.id}/url`, { token: me.token });
    assert.equal(no.status, 404);
  });

  test("a normal patient token cannot use the white label file routes", async () => {
    const res = await kit.call(env.base, "GET", "/api/white-label/documents/uploads");
    assert.equal(res.status, 401);
  });
});

describe("documents ready", () => {
  test("a document on a covered appointment adds a bell item and calls the hooks with the type only", async () => {
    const me = await open(partner, key, { sub: "rec-docs-1" });
    const appt = await covered(me.userId);
    const seen = [];
    onDocumentsReady(async ({ appointment, type }) => seen.push([String(appointment._id), type]));
    await documentsReady({ appointmentId: appt._id, type: "prescription" });
    const note = await WhiteLabelNotification.findOne({ user: me.userId, type: "documents" }).lean();
    assert.ok(note);
    assert.match(note.text, /prescription is ready/);
    assert.deepEqual(seen.at(-1), [String(appt._id), "prescription"]);

    const bell = await kit.call(env.base, "GET", "/api/white-label/notifications", { token: me.token });
    assert.equal(bell.body.items[0].type, "documents");
  });

  test("a normal booking gets nothing, and an unknown type is ignored", async () => {
    const userId = new mongoose.Types.ObjectId();
    const normal = await Appointment.create({ patientId: userId, doctorId: null, date: dayIn(3), time: "10:00 AM", consultationPrice: 10, status: "completed" });
    await documentsReady({ appointmentId: normal._id, type: "certificate" });
    await documentsReady({ appointmentId: normal._id, type: "diagnosis" });
    assert.equal(await WhiteLabelNotification.countDocuments({ appointment: normal._id }), 0);
  });

  test("a medical report without an appointment goes on the latest covered booking", async () => {
    const me = await open(partner, key, { sub: "rec-docs-2" });
    const appt = await covered(me.userId);
    await documentsReady({ patientId: me.userId, type: "medicalReport" });
    const note = await WhiteLabelNotification.findOne({ user: me.userId, type: "documents" }).lean();
    assert.equal(String(note.appointment), String(appt._id));
  });
});

describe("consultation type (Q7)", () => {
  test("options list the partner's types, video first", async () => {
    const all = await open(partner, key, { sub: "rec-type-opt" });
    const res = await kit.call(env.base, "GET", "/api/white-label/booking/options", { token: all.token });
    assert.deepEqual(res.body.consultationTypes, ["video", "house-call", "in-clinic"]);
    const only = await open(videoOnly, videoKey, { sub: "rec-type-opt2" });
    const res2 = await kit.call(env.base, "GET", "/api/white-label/booking/options", { token: only.token });
    assert.deepEqual(res2.body.consultationTypes, ["video"]);
  });

  test("no type means video", async () => {
    const me = await open(partner, key, { sub: "rec-type-video" });
    const res = await book(me.token, valid());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.consultationType, "video");
    assert.equal(res.body.appointment.visit, null);
  });

  test("a house call needs an address and is stored on the appointment and the case", async () => {
    const me = await open(partner, key, { sub: "rec-type-house", address: "12 MG Road, Pune" });
    assert.equal(me.user.address, "12 MG Road, Pune", "the token address is offered for prefill");
    const missing = await book(me.token, valid({ consultationType: "house-call" }));
    assert.equal(missing.status, 400);
    assert.equal(missing.body.code, "invalid_address");
    const res = await book(me.token, valid({ consultationType: "house-call", address: "12 MG Road, Pune" }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.consultationType, "house-call");
    assert.equal(res.body.appointment.visit.address, "12 MG Road, Pune");
    const pc = await PartnerCase.findOne({ caseNumber: res.body.caseNumber }).lean();
    assert.equal(pc.serviceType, "house-call");
    assert.equal(pc.location.address, "", "the patient's house address is not copied to the case (only the ZIP is)");
  });

  test("a type the partner has not enabled is refused", async () => {
    const me = await open(videoOnly, videoKey, { sub: "rec-type-off" });
    const res = await book(me.token, valid({ consultationType: "house-call", address: "Somewhere 1" }));
    assert.equal(res.status, 400);
    assert.equal(res.body.code, "invalid_consultation_type");
    const odd = await book(me.token, valid({ consultationType: "teleport" }));
    assert.equal(odd.body.code, "invalid_consultation_type");
  });

  test("a clinic visit is booked without a clinic: the patient never picks one", async () => {
    const me = await open(partner, key, { sub: "rec-clinic", city: "PUNE" });
    const res = await book(me.token, valid({ consultationType: "in-clinic", clinicId: String(new mongoose.Types.ObjectId()), time: "12:00 PM" }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.appointment.consultationType, "in-clinic");
    assert.deepEqual(res.body.appointment.visit, { address: "", patientAddress: "", zip: "", clinicName: "", clinicAddress: "", city: "Pune" });
    const appt = await Appointment.findById(res.body.appointment.id).lean();
    assert.equal(appt.visit.clinicId, null, "a clinicId sent by the page is ignored");
    const pc = await PartnerCase.findOne({ caseNumber: res.body.caseNumber }).lean();
    assert.equal(pc.serviceType, "in-clinic");
    assert.equal(pc.location.clinicName, "");

    const old = await kit.call(env.base, "GET", "/api/white-label/clinics", { token: me.token });
    assert.notEqual(old.status, 200, "the patient clinic list is gone");
  });
});

describe("the admin picks the clinic of a clinic visit", () => {
  const actions = require("../utils/adminBookingActions");
  const Doctor = require("../models/Doctor");
  const Enrollment = require("../models/Enrollment");
  const { getConfig } = require("../services/whiteLabel/partnerConfig");
  const app = { get: () => null };
  const actor = { id: "000000000000000000000001", name: "Admin", role: "admin" };
  let me, apptId, pune, enrollment, specialty;

  before(async () => {
    const doc = new mongoose.Types.ObjectId();
    const base = { contactPerson: "Owner", email: "c@example.com", phone: "+91 98765 43210", country: "India", services: "GP", submittedByDoctorId: doc };
    [pune] = await ClinicListing.create([
      { ...base, clinicName: "Pune Care", city: "Pune", address: "1 FC Road" },
      { ...base, clinicName: "Closed Pune", city: "pune", address: "2 FC Road", status: "closed" },
      { ...base, clinicName: "Mumbai Care", city: "Mumbai", address: "3 Link Road" },
    ]);
    me = await open(partner, key, { sub: "rec-admin-clinic" });
    const res = await book(me.token, valid({ consultationType: "in-clinic", time: "1:00 PM" }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    apptId = res.body.appointment.id;
    await Appointment.updateOne({ _id: apptId }, { $set: { isTesting: true } });
    specialty = getConfig(partner).specialties[0];
    const doctor = await Doctor.create({ name: "Dr Clinic Rao", email: `clinic${Date.now()}@x.co`, password: "SecretPw1!" });
    enrollment = await Enrollment.create({
      firstName: "Clinic", surname: "Rao", doctorId: doctor._id, email: `clinic${Date.now()}@enroll.co`, approvalStatus: "approved", timezone: TZ,
    });
  });

  test("the admin list is the patient's city, open clinics only, without the listing's contact details", async () => {
    const res = await actions.clinicsForBooking(apptId, "");
    assert.equal(res.city, "Pune");
    assert.deepEqual(res.items, [{ id: String(pune._id), name: "Pune Care", city: "Pune", address: "1 FC Road" }]);
    assert.equal((await actions.clinicsForBooking(apptId, "mumbai")).items[0].name, "Mumbai Care");
    const video = await book(me.token, valid({ time: "1:30 PM" }));
    await assert.rejects(actions.clinicsForBooking(video.body.appointment.id, ""), (e) => e.code === "not_clinic_visit");
  });

  test("assigning needs a clinic: a listed one, or a typed name and address", async () => {
    const doctorId = String(enrollment._id);
    await assert.rejects(actions.assignDoctor(app, apptId, { doctorId, specialty }, actor), (e) => e.code === "clinic_required");
    await assert.rejects(actions.assignDoctor(app, apptId, { doctorId, specialty, clinic: { clinicName: "City Clinic" } }, actor), (e) => e.code === "clinic_invalid");
    await assert.rejects(actions.assignDoctor(app, apptId, { doctorId, specialty, clinic: { clinicId: "nope" } }, actor), (e) => e.code === "clinic_invalid");
    const closed = await ClinicListing.findOne({ clinicName: "Closed Pune" }).lean();
    await assert.rejects(actions.assignDoctor(app, apptId, { doctorId, specialty, clinic: { clinicId: String(closed._id) } }, actor), (e) => e.code === "clinic_invalid");
    assert.equal((await Appointment.findById(apptId).lean()).status, "pending");
  });

  test("the picked clinic is saved on the appointment and the case; the patient sees it once the doctor confirms", async () => {
    await actions.assignDoctor(app, apptId, { doctorId: String(enrollment._id), specialty, clinic: { clinicId: String(pune._id) } }, actor);
    const appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.status, "assigned");
    assert.equal(appt.visit.clinicName, "Pune Care");
    assert.equal(appt.visit.clinicAddress, "1 FC Road");
    assert.equal(String(appt.visit.clinicId), String(pune._id));
    const kase = await eventually(() => PartnerCase.findOne({ _id: appt.billing.partnerCase, "location.clinicName": "Pune Care" }).lean());
    assert.ok(kase, "case carries the clinic");
    assert.equal(kase.location.address, "1 FC Road");

    const card = async () => (await kit.call(env.base, "GET", "/api/white-label/appointments", { token: me.token })).body.items.find((i) => i.id === apptId);
    assert.equal((await card()).visit.clinicName, "", "hidden until the doctor confirms");
    await Appointment.updateOne({ _id: apptId }, { $set: { status: "confirmed" } });
    const shown = await card();
    assert.equal(shown.visit.clinicName, "Pune Care");
    assert.equal(shown.visit.clinicAddress, "1 FC Road");
  });

  test("the patient's address and ZIP survive the admin assigning a clinic (and changing it)", async () => {
    await Appointment.updateOne({ _id: apptId }, { $set: { "visit.patientAddress": "12 MG Road, Camp", "visit.zip": "411001" } });
    // The picked clinic was saved by the test before; both clinic writes (listed, then typed) must keep the patient's fields.
    let appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.visit.clinicName, "Pune Care");
    assert.equal(appt.visit.patientAddress, "12 MG Road, Camp");
    assert.equal(appt.visit.zip, "411001");
    const other = await Enrollment.create({
      firstName: "Keep", surname: "Rao", doctorId: (await Doctor.create({ name: "Dr Keep", email: `keep${Date.now()}@x.co`, password: "SecretPw1!" }))._id,
      email: `keep${Date.now()}@enroll.co`, approvalStatus: "approved", timezone: TZ,
    });
    await actions.alternateDoctor(app, apptId, { doctorId: String(other._id), clinic: { clinicName: "Typed Clinic", clinicAddress: "9 Typed St" } }, actor);
    appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.visit.clinicName, "Typed Clinic");
    assert.equal(appt.visit.patientAddress, "12 MG Road, Camp");
    assert.equal(appt.visit.zip, "411001");
    await actions.alternateDoctor(app, apptId, { doctorId: String(enrollment._id), clinic: { clinicId: String(pune._id) } }, actor);
    appt = await Appointment.findById(apptId).lean();
    assert.equal(appt.visit.clinicName, "Pune Care");
    assert.equal(appt.visit.patientAddress, "12 MG Road, Camp");
    assert.equal(appt.visit.zip, "411001");
    // The patient's own card shows them (address and ZIP only; the clinic stays hidden until confirmed).
    const card = (await kit.call(env.base, "GET", "/api/white-label/appointments", { token: me.token })).body.items.find((i) => i.id === apptId);
    assert.equal(card.visit.patientAddress, "12 MG Road, Camp");
    assert.equal(card.visit.zip, "411001");
  });

  test("a typed clinic replaces it when the doctor is changed", async () => {
    const other = await Enrollment.create({
      firstName: "Other", surname: "Rao", doctorId: (await Doctor.create({ name: "Dr Other", email: `other${Date.now()}@x.co`, password: "SecretPw1!" }))._id,
      email: `other${Date.now()}@enroll.co`, approvalStatus: "approved", timezone: TZ,
    });
    await actions.alternateDoctor(app, apptId, { doctorId: String(other._id), clinic: { clinicName: " City  Clinic ", clinicAddress: "2 MG Road, Pune" } }, actor);
    const appt = await Appointment.findById(apptId).lean();
    assert.deepEqual([appt.visit.clinicName, appt.visit.clinicAddress, appt.visit.clinicId], ["City Clinic", "2 MG Road, Pune", null]);
    assert.ok(await eventually(() => PartnerCase.findOne({ _id: appt.billing.partnerCase, "location.clinicName": "City Clinic" }).lean()));
  });
});

describe("rate limits (Phase 6)", () => {
  test("file links are limited per patient", async () => {
    const me = await open(partner, key, { sub: "rec-limit" });
    const id = String(new mongoose.Types.ObjectId());
    const codes = [];
    for (let i = 0; i < 32; i += 1) {
      const res = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${id}/abc/url`, { token: me.token });
      codes.push(res.status);
    }
    assert.ok(codes.slice(0, 30).every((c) => c === 404), codes.join(","));
    assert.equal(codes.at(-1), 429);
    // Another patient is not affected.
    const other = await open(partner, key, { sub: "rec-limit-2" });
    const res = await kit.call(env.base, "GET", `/api/white-label/documents/uploads/${id}/abc/url`, { token: other.token });
    assert.equal(res.status, 404);
  });
});
