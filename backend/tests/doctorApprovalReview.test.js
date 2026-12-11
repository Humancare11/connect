// Approval needs a submitted, complete application, and approves exactly what the admin was shown.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Enrollment = require("../models/Enrollment");

const PERSONAL = { firstName: "Jane", surname: "Roe", countryCode: "+91", phoneNumber: "9876543210", gender: "Female", dob: "1985-04-02", country: "IN" };
const OLD_FORM = { ...PERSONAL, formCompleted: true, completedSteps: 5, medicalLicenseFile: "doctors/x/reg.pdf", medicalLicense: "TN-1" };
const WIZARD = {
  ...PERSONAL, formCompleted: true, onboardingVersion: 2, profilePhoto: "doctors/x/p.png", state: "TN", city: "Chennai", zip: "600001", languagesKnown: ["English"],
  referralSource: "google", registrationCountry: "IN", medicalCouncilName: "TN Council", medicalRegistrationNumber: "TN-123", medicalLicenseFile: "doctors/x/reg.pdf",
};
const CHANGED = "Doctor changed details, please review again.";

describe("doctor approval", () => {
  const app = createDoctorApp();
  let admin;
  before(async () => { await app.start(); admin = await app.user("admin"); });
  after(app.stop);
  const open = async (d) => (await app.call("GET", `/api/admin/doctors/${d.enrollmentId}`, { token: admin.token })).body;
  const approve = (d, reviewCode) => app.call("PUT", `/api/admin/doctors/${d.enrollmentId}/approve`, { token: admin.token, body: { reviewCode } });
  const review = async (d) => approve(d, (await open(d)).reviewCode);

  test("progress sent by the browser cannot make an empty application look complete", async () => {
    const d = await app.doctor();
    const res = await app.call("PATCH", "/api/doctor/enrollment/progress", { token: d.token, body: { doctorId: d.id, completedSteps: 5, currentStep: 5 } });
    assert.equal(res.status, 200);
    assert.ok(res.body.enrollment.completedSteps <= 1);
    assert.notEqual(res.body.enrollment.currentStepLabel, "Submitted");
    await Enrollment.updateOne({ _id: d.enrollmentId }, { completedSteps: 5, stepsDone: { identity: true, licence: true } });
    const refused = await review(d);
    assert.equal(refused.status, 400);
    assert.equal(refused.body.msg, "Cannot approve: the doctor has not submitted the application yet.");
    assert.equal((await app.record(d)).approvalStatus, "pending");
  });

  for (const [form, fields, labels] of [
    ["old form", OLD_FORM, { firstName: "First Name", phoneNumber: "Mobile Number", dob: "Date of Birth", country: "Country", medicalLicenseFile: "Registration certificate", medicalLicense: "Registration number" }],
    ["wizard", WIZARD, {
      firstName: "First Name", surname: "Last Name", phoneNumber: "Mobile Number", dob: "Date of Birth", country: "Country", state: "State / Province",
      city: "City", referralSource: "How did you hear about us?", registrationCountry: "Country of registration",
      medicalCouncilName: "Medical council / authority", medicalRegistrationNumber: "Registration number", medicalLicenseFile: "Registration certificate",
    }],
  ]) {
    test(`${form}: each missing required field is named; a complete one is approved`, async () => {
      for (const [field, label] of Object.entries(labels)) {
        const d = await app.doctor({ ...fields, stepsDone: { identity: true, licence: true }, completedSteps: 5 });
        await Enrollment.updateOne({ _id: d.enrollmentId }, { $unset: { [field]: "" } });
        const res = await review(d);
        assert.equal(res.status, 400, field);
        if (field === "country") assert.ok(res.body.missing.includes(label));
        else assert.equal(res.body.msg, `Cannot approve. Missing: ${label}.`);
      }
      const d = await app.doctor(fields);
      assert.equal((await review(d)).status, 200);
      assert.equal((await app.record(d)).approvalStatus, "approved");
    });
  }

  test("optional since the rule change: photo, gender, ZIP and languages never block approval; an old form without last name or city is approved", async () => {
    const wizard = await app.doctor({ ...WIZARD, stepsDone: { identity: true, licence: true }, completedSteps: 5 });
    await Enrollment.updateOne({ _id: wizard.enrollmentId }, { $unset: { profilePhoto: "", gender: "", zip: "", languagesKnown: "" } });
    assert.equal((await review(wizard)).status, 200);
    const old = await app.doctor({ ...OLD_FORM, surname: "", city: "" });
    assert.equal((await review(old)).status, 200);
  });

  test("a country without states needs no state", async () => {
    const d = await app.doctor({ ...WIZARD, country: "VA", state: "" });
    assert.equal((await review(d)).status, 200);
  });

  test("approval without a review code asks for a refresh", async () => {
    const d = await app.doctor(WIZARD);
    for (const code of [undefined, "", { $ne: 1 }]) {
      const res = await approve(d, code);
      assert.equal(res.status, 409);
      assert.equal(res.body.msg, "Please refresh the page and review the details again.");
    }
  });

  test("a change after the admin opened the page is refused, until it is reviewed", async () => {
    const save = (d, step, data) => app.call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.id, step, data } });
    const d = await app.doctor(WIZARD);
    const { reviewCode } = await open(d);
    assert.equal((await save(d, "licence", { medicalRegistrationNumber: "OTHER-9" })).status, 200);
    const res = await approve(d, reviewCode);
    assert.equal(res.status, 409);
    assert.equal(res.body.msg, CHANGED);
    assert.equal((await app.record(d)).approvalStatus, "pending");
    assert.equal((await review(d)).status, 200);

    const file = await app.doctor(WIZARD);
    const before = await open(file);
    await Enrollment.updateOne({ _id: file.enrollmentId }, { medicalLicenseFile: "doctors/x/other.pdf" });
    assert.equal((await approve(file, before.reviewCode)).status, 409);
  });

  test("going online, or saving the same values, is not a change", async () => {
    const d = await app.doctor(WIZARD);
    const { reviewCode } = await open(d);
    assert.equal((await app.call("POST", "/api/doctor/toggle-online", { token: d.token, body: { doctorId: d.id } })).status, 200);
    assert.equal((await open(d)).reviewCode, reviewCode);
    assert.equal((await approve(d, reviewCode)).status, 200);
  });

  test("a write between the check and the save is caught", async () => {
    const d = await app.doctor(WIZARD);
    const { reviewCode } = await open(d);
    const save = Enrollment.prototype.save;
    Enrollment.prototype.save = async function racing(...args) {
      Enrollment.prototype.save = save;
      await Enrollment.updateOne({ _id: this._id }, { medicalRegistrationNumber: "LATE-1" });
      return save.apply(this, args);
    };
    try {
      const res = await approve(d, reviewCode);
      assert.equal(res.status, 409);
      assert.equal(res.body.msg, CHANGED);
    } finally { Enrollment.prototype.save = save; }
    assert.equal((await app.record(d)).approvalStatus, "pending");
  });

  test("the code after an admin's own edit can be used at once", async () => {
    const d = await app.doctor(WIZARD);
    const edited = await app.call("PUT", `/api/admin/doctors/${d.enrollmentId}`, { token: admin.token, body: { city: "Chennai" } });
    assert.equal((await approve(d, edited.body.enrollment.reviewCode)).status, 200);
  });

  test("an approved doctor with old gaps can still have an edit approved, but not one that empties a required field", async () => {
    const request = (changes) => ({
      firstName: "Jane", phoneNumber: "9876543210", approvalStatus: "approved", verified: true, formCompleted: true, applicationStatus: "Approved",
      pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending", pendingProfileChanges: changes,
    });
    const fine = await app.doctor(request([{ field: "city", label: "City", previousValue: "", newValue: "Pune" }]));
    assert.equal((await review(fine)).status, 200);
    assert.equal((await app.record(fine)).city, "Pune");
    const emptied = await app.doctor(request([{ field: "phoneNumber", label: "Phone", previousValue: "9876543210", newValue: "" }]));
    const res = await review(emptied);
    assert.equal(res.status, 400);
    assert.equal(res.body.msg, "Cannot approve. Missing: Mobile Number.");
  });
});
