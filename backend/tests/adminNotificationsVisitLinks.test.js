// A white label house call or clinic visit notification opens its own admin list; every other booking opens its page.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const AdminNotification = require("../models/AdminNotification");
const { notifyAdminAppointmentBooked, notifyAdminAppointmentDoctorAction } = require("../utils/adminNotifications");

describe("admin notification links by visit type", () => {
  let mongod;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await AdminNotification.init();
  });
  after(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(() => AdminNotification.deleteMany({}));

  const appt = (extra = {}) => ({ _id: new mongoose.Types.ObjectId(), patientId: new mongoose.Types.ObjectId(), date: "2026-11-01", time: "10:00 AM", ...extra });
  const partner = { type: "partner", partner: new mongoose.Types.ObjectId() };
  const linkOf = async () => (await AdminNotification.findOne({}).lean()).link;

  test("house call request -> House Call Requests", async () => {
    await notifyAdminAppointmentBooked({ appointment: appt({ billing: partner, consultationType: "house-call" }), doctor: null });
    assert.equal(await linkOf(), "/admin-dashboard/house-call-requests");
  });

  test("clinic visit request -> Clinic Visit Requests", async () => {
    await notifyAdminAppointmentBooked({ appointment: appt({ billing: partner, consultationType: "in-clinic" }), doctor: null });
    assert.equal(await linkOf(), "/admin-dashboard/clinic-visit-requests");
  });

  test("video, direct and old bookings still open the booking page", async () => {
    for (const extra of [{ billing: partner, consultationType: "video" }, { consultationType: "video" }, {}]) {
      await AdminNotification.deleteMany({});
      const a = appt(extra);
      await notifyAdminAppointmentBooked({ appointment: a, doctor: null });
      assert.equal(await linkOf(), `/admin-dashboard/appointments/${a._id}`);
    }
  });

  test("a doctor confirming a house call also opens House Call Requests", async () => {
    const a = appt({ billing: partner, consultationType: "house-call" });
    await notifyAdminAppointmentDoctorAction({ appointment: a, isCategory: false, doctorId: new mongoose.Types.ObjectId(), action: "confirmed", transitionFrom: 1 });
    assert.equal(await linkOf(), "/admin-dashboard/house-call-requests");
  });
});
