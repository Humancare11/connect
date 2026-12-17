// A white label booking (video, house call or clinic visit) opens its Partner Case; every other booking opens its page.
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
  const caseId = new mongoose.Types.ObjectId();
  const partner = { type: "partner", partner: new mongoose.Types.ObjectId(), partnerCase: caseId };
  const linkOf = async () => (await AdminNotification.findOne({}).lean()).link;
  const caseLink = `/admin-dashboard/partner-cases/${caseId}`;

  test("white label house call, clinic visit and video all open the Partner Case", async () => {
    for (const consultationType of ["house-call", "in-clinic", "video"]) {
      await AdminNotification.deleteMany({});
      await notifyAdminAppointmentBooked({ appointment: appt({ billing: partner, consultationType }), doctor: null });
      assert.equal(await linkOf(), caseLink, consultationType);
    }
  });

  test("direct and old bookings still open the booking page; a white label booking with no case id does too", async () => {
    for (const extra of [{ consultationType: "video" }, {}, { billing: { type: "partner", partner: partner.partner }, consultationType: "house-call" }]) {
      await AdminNotification.deleteMany({});
      const a = appt(extra);
      await notifyAdminAppointmentBooked({ appointment: a, doctor: null });
      assert.equal(await linkOf(), `/admin-dashboard/appointments/${a._id}`);
    }
  });

  test("a doctor confirming a white label house call also opens the Partner Case", async () => {
    const a = appt({ billing: partner, consultationType: "house-call" });
    await notifyAdminAppointmentDoctorAction({ appointment: a, isCategory: false, doctorId: new mongoose.Types.ObjectId(), action: "confirmed", transitionFrom: 1 });
    assert.equal(await linkOf(), caseLink);
  });
});
