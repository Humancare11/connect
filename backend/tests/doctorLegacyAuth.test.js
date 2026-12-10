// The older /api/auth/doctor-register and /doctor-login routes: text input only, and the same email code
// as the current signup. The current login must be unaffected.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");

describe("older doctor signup and login routes", () => {
  const app = createDoctorApp();
  const { call, PASSWORD } = app;
  before(app.start);
  after(app.stop);

  const form = (email, extra = {}) => ({
    name: "Asha Rao", email, password: PASSWORD, specialty: "Cardiology", degree: "MBBS, MD", licenseNumber: "TN-12345", ...extra,
  });
  const register = (body) => call("POST", "/api/auth/doctor-register", { body });
  const login = (email, password = PASSWORD) => call("POST", "/api/auth/doctor-login", { body: { email, password } });

  test("login refuses anything that is not text, and says nothing about which accounts exist", async () => {
    const admin = await app.user("admin");
    const hit = await login({ $regex: `^${admin.email.slice(0, 4)}` });
    const miss = await login({ $regex: "^nobody" });
    assert.equal(hit.status, 400);
    assert.deepEqual(hit.body, { msg: "Email and password are required." });
    assert.deepEqual([miss.status, miss.body], [hit.status, hit.body]);
    for (const bad of [{ $ne: null }, ["a"], 5, true]) {
      assert.equal((await login(bad)).status, 400);
      assert.equal((await login(admin.email, bad)).status, 400);
    }
  });

  test("register without a code creates nothing", async () => {
    const email = app.email("nocode");
    for (const otp of [undefined, "", "  ", { $ne: 1 }]) {
      const res = await register(form(email, { otp }));
      assert.equal(res.status, 400);
      assert.equal(res.body.msg, "Please verify your email first. Request a verification code and try again.");
    }
    assert.equal((await register(form({ $ne: null }, { otp: "123456" }))).status, 400);
    assert.equal(await User.countDocuments({ email }), 0);
    assert.equal(await Doctor.countDocuments({ email }), 0);
  });

  test("with the emailed code it creates a normal doctor who can log in on both routes", async () => {
    const email = app.email("legacy");
    assert.equal((await call("POST", "/api/doctor/send-register-otp", { body: { email, name: "Asha Rao" } })).status, 200);
    const otp = app.codeFor(email);
    const wrong = await register(form(email, { otp: otp === "111111" ? "222222" : "111111" }));
    assert.equal(wrong.status, 400);
    assert.equal(wrong.body.msg, "Invalid OTP. Please try again.");

    const res = await register(form(email, { otp, approvalStatus: "approved", bio: "<b>no</b>" }));
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, "doctor");
    assert.equal(res.body.user.password, undefined);
    assert.equal(await User.countDocuments({ email }), 0);
    const doctor = await Doctor.findOne({ email });
    const record = await Enrollment.findOne({ doctorId: doctor._id }).lean();
    assert.equal(record.approvalStatus, "pending");
    assert.equal(record.specialization, "Cardiology");
    assert.equal(record.medicalRegistrationNumber, "TN-12345");
    assert.equal(record.aboutDoctor, undefined);

    const old = await login(email);
    assert.equal(old.status, 200);
    assert.equal((await call("GET", "/api/doctor/me", { cookie: old.cookie })).status, 200);
    const current = await call("POST", "/api/doctor/login", { body: { email, password: PASSWORD } });
    assert.equal(current.status, 200);
    assert.ok(current.body.accessToken);

    const again = await register(form(email, { otp }));
    assert.equal(again.status, 400);
    assert.equal(again.body.msg, "Email already registered.");
  });

  test("a patient's email cannot be taken, even with a code", async () => {
    const patient = await app.user("user");
    await call("POST", "/api/doctor/send-register-otp", { body: { email: patient.email } });
    const res = await register(form(patient.email, { otp: app.codeFor(patient.email) }));
    assert.equal(res.status, 400);
    assert.equal(await Doctor.countDocuments({ email: patient.email }), 0);
  });

  test("login answers for existing accounts are unchanged", async () => {
    const doctor = await app.doctor();
    const oldDoctor = await app.user("doctor");
    const patient = await app.user("user");
    assert.equal((await login(oldDoctor.email)).status, 200);
    assert.deepEqual((await login(oldDoctor.email, "wrong")).body, { msg: "Invalid email or password." });
    assert.deepEqual((await login(doctor.email, "wrong")).body, { msg: "Invalid email or password." });
    assert.equal((await login(patient.email)).status, 403);
    await Doctor.updateOne({ _id: doctor.id }, { accountDisabled: true });
    assert.equal((await login(doctor.email)).status, 403);
    assert.equal((await login(doctor.email, "wrong")).status, 400);
  });
});
