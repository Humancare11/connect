// Part A1 (Q10): a white label patient gets no Humancare email or push unless the partner's switch is on. Mail goes
// through the real mailer (utils/sendEmail.js) with nodemailer's transport stubbed, so every sender is covered.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.SMTP_USER = process.env.SMTP_USER || "test-smtp-user";
process.env.EMAIL_USER = process.env.EMAIL_USER || "alert@example.com";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Stub the SMTP transport before the mailer is loaded; sendMail() builds a transporter per message.
const sent = [];
nodemailer.createTransport = () => ({ sendMail: async (message) => { sent.push(message); return { messageId: "x" }; } });

const User = require("../models/User");
const Partner = require("../models/Partner");
const mailer = require("../utils/sendEmail");
const { notifyPatientDoctorChanged } = require("../utils/bookingNotifications");
const { routeEmailRecipients, pushAllowedFor } = require("../services/whiteLabel/notificationGate");

let mongod, partner, wlUser, normalUser;
before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const creator = await User.create({ name: "SA", email: `sa${Date.now()}@example.com`, password: "x", role: "superadmin" });
  partner = await Partner.create({
    partnerCode: `PTR-N${Date.now()}`, companyName: "Notify Partner", slug: `notify-${Date.now()}`, createdBy: creator._id,
    whiteLabel: { enabled: true, status: "test" },
  });
  wlUser = await User.create({
    name: "Asha Verma", email: `cust-1.${partner.slug}@wl.humancareconnect.invalid`, password: "x", role: "user",
    partner: partner._id, externalId: "cust-1", contactEmail: "asha.real@example.com",
  });
  normalUser = await User.create({ name: "Normal", email: "normal.patient@example.com", password: "x", role: "user" });
});
after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
beforeEach(() => {
  sent.length = 0;
});

const setSwitches = (notifications) => Partner.updateOne({ _id: partner._id }, { $set: { "whiteLabel.notifications": notifications } });
const booking = (patientId) => ({ patientId, date: "2026-12-20", time: "10:00 AM", patientTimezone: "Asia/Kolkata" });

describe("patient emails", () => {
  test("default (switch off): the white label patient gets no email", async () => {
    await Partner.updateOne({ _id: partner._id }, { $unset: { "whiteLabel.notifications": "" } });
    await notifyPatientDoctorChanged({ booking: booking(wlUser._id), isCategory: false, doctorName: "Meera Rao", reassigned: false });
    assert.equal(sent.length, 0);
  });

  test("switch on: the email goes to the real contact address, never the internal one", async () => {
    await setSwitches({ patientEmail: true, patientPush: false });
    await notifyPatientDoctorChanged({ booking: booking(wlUser._id), isCategory: false, doctorName: "Meera Rao", reassigned: false });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "asha.real@example.com");
    assert.ok(!JSON.stringify(sent[0].to).includes("wl.humancareconnect.invalid"));
  });

  test("switch off again: nothing", async () => {
    await setSwitches({ patientEmail: false, patientPush: false });
    await mailer.sendEmail({ to: wlUser.email, subject: "Documents ready", text: "x", html: "x" });
    assert.equal(sent.length, 0);
  });

  test("a normal patient is never affected", async () => {
    await notifyPatientDoctorChanged({ booking: booking(normalUser._id), isCategory: false, doctorName: "Meera Rao", reassigned: false });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "normal.patient@example.com");
  });

  test("admin and doctor addresses in the same message still go out", async () => {
    const to = await routeEmailRecipients(`admin@example.com, ${wlUser.email}, doctor@example.com`);
    assert.equal(to, "admin@example.com, doctor@example.com");
  });

  test("an internal address with no matching account is dropped", async () => {
    assert.equal(await routeEmailRecipients("ghost.x@wl.humancareconnect.invalid"), "");
  });
});

describe("patient pushes", () => {
  test("off by default for a white label patient, on when the partner allows", async () => {
    await Partner.updateOne({ _id: partner._id }, { $unset: { "whiteLabel.notifications": "" } });
    assert.equal(await pushAllowedFor(wlUser.toObject()), false);
    await setSwitches({ patientEmail: false, patientPush: true });
    assert.equal(await pushAllowedFor(wlUser.toObject()), true);
  });

  test("a normal patient, a doctor and an admin are never stopped", async () => {
    assert.equal(await pushAllowedFor(normalUser.toObject()), true);
    assert.equal(await pushAllowedFor({ role: "doctor" }), true);
    assert.equal(await pushAllowedFor(null), true);
  });
});
