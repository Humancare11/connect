// A doctor gets the patient's home address and ZIP only for a house call, on every endpoint that returns a booking;
// patients and admins still get them.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Session = require("../models/Session");
const { signAccessToken } = require("../middleware/verifyToken");

const ADDRESS = "PATIENT-HOME-7 Baner Road";
const ZIP = "411045";

let mongod, server, base, doctor, doctorToken, adminToken, seq = 0;

async function tokenFor(account, role) {
  const session = await Session.create({ userId: String(account._id), role, expiresAt: new Date(Date.now() + 3600e3) });
  return signAccessToken({ _id: account._id, id: account._id, email: account.email, role }, session._id);
}

async function call(method, url, token) {
  const res = await fetch(`${base}${url}`, { method, headers: { authorization: `Bearer ${token}` } });
  const text = await res.text();
  return { status: res.status, text, body: JSON.parse(text) };
}

// One booking of a new patient, so the per-patient endpoints see only it.
async function booking(consultationType, status) {
  const patient = await User.create({ name: "Pat", email: `pat${++seq}@example.invalid`, password: "x", role: "user" });
  const appt = new Appointment({
    doctorId: doctor._id, patientId: patient._id, status, date: "2026-01-05", time: "10:00 AM", problem: "cough", consultationType,
    billing: { type: "partner", partnerId: new mongoose.Types.ObjectId() }, // the admin list shows `visit` for covered bookings
    visit: { clinicName: "Probe Clinic", clinicAddress: "1 FC Road", city: "Pune", patientAddress: ADDRESS, zip: ZIP },
  });
  await appt.save({ validateBeforeSave: false });
  return { appt, patient, id: String(appt._id) };
}

// Every `visit` object anywhere in a body.
function visitsIn(value, found = []) {
  if (value && typeof value === "object") {
    if (value.visit) found.push(value.visit);
    for (const child of Object.values(value)) visitsIn(child, found);
  }
  return found;
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/appointments", require("../routes/appointments"));
  app.use("/api/medical", require("../routes/medical"));
  app.use("/api/admin/bookings", require("../routes/adminBookings"));
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
  doctor = await Doctor.create({ name: "Dr Probe", email: "dr@example.invalid", password: "SecretPw1!ab", isEnrolled: true });
  doctorToken = await tokenFor(doctor, "doctor");
  adminToken = await tokenFor(await User.create({ name: "Admin", email: "admin@example.invalid", password: "x", role: "admin" }), "admin");
});
after(async () => {
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
  await mongod.stop();
});

const DOCTOR_ENDPOINTS = [
  ["GET /api/appointments/doctor", "assigned", "GET", () => "/api/appointments/doctor"],
  ["GET /api/appointments/doctor/:id", "assigned", "GET", (b) => `/api/appointments/doctor/${b.id}`],
  ["GET /api/appointments/:id", "assigned", "GET", (b) => `/api/appointments/${b.id}`],
  ["PUT /api/appointments/:id/confirm", "assigned", "PUT", (b) => `/api/appointments/${b.id}/confirm`],
  ["PUT /api/appointments/:id/complete", "confirmed", "PUT", (b) => `/api/appointments/${b.id}/complete`],
  ["PUT /api/appointments/:id/cancel", "assigned", "PUT", (b) => `/api/appointments/${b.id}/cancel`],
  ["GET /api/medical/patients", "completed", "GET", () => "/api/medical/patients"],
  ["GET /api/medical/patients/:patientId/history", "completed", "GET", (b) => `/api/medical/patients/${b.patient._id}/history`],
];

describe("doctor responses", () => {
  for (const [name, status, method, url] of DOCTOR_ENDPOINTS) {
    test(`${name}: clinic visit has no patient address or ZIP, house call keeps them`, async () => {
      for (const type of ["in-clinic", "house-call"]) {
        await Appointment.deleteMany({});
        const b = await booking(type, status);
        const res = await call(method, url(b), doctorToken);
        assert.equal(res.status, 200, res.text);
        const visits = visitsIn(res.body);
        assert.ok(visits.length, `${type}: the response carries the visit`);
        for (const visit of visits) {
          if (type === "house-call") {
            assert.equal(visit.patientAddress, ADDRESS);
            assert.equal(visit.zip, ZIP);
          } else {
            assert.equal("patientAddress" in visit, false);
            assert.equal("zip" in visit, false);
            assert.equal(visit.clinicName, "Probe Clinic");
          }
        }
        if (type === "in-clinic") assert.ok(!res.text.includes(ADDRESS) && !res.text.includes(ZIP), res.text);
        const stored = await Appointment.findById(b.id).lean();
        assert.equal(stored.visit.zip, ZIP, "the stored booking is not changed");
      }
    });
  }
});

describe("the patient and admins keep the address and ZIP of a clinic visit", () => {
  const CASES = [
    ["patient GET /api/appointments/mine", (b, t) => ["/api/appointments/mine", t.patient]],
    ["patient GET /api/appointments/patient/:id", (b, t) => [`/api/appointments/patient/${b.id}`, t.patient]],
    ["patient GET /api/appointments/:id", (b, t) => [`/api/appointments/${b.id}`, t.patient]],
    ["admin GET /api/appointments/:id", (b) => [`/api/appointments/${b.id}`, adminToken]],
    ["admin GET /api/admin/bookings", () => ["/api/admin/bookings", adminToken]],
    ["admin GET /api/admin/bookings/:id", (b) => [`/api/admin/bookings/${b.id}`, adminToken]],
  ];
  for (const [name, request] of CASES) {
    test(name, async () => {
      await Appointment.deleteMany({});
      const b = await booking("in-clinic", "assigned");
      const [url, token] = request(b, { patient: await tokenFor(b.patient, "user") });
      const res = await call("GET", url, token);
      assert.equal(res.status, 200, res.text);
      assert.ok(res.text.includes(ADDRESS) && res.text.includes(ZIP), res.text);
    });
  }
});
