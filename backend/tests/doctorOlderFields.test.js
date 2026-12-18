// Every field the step save, submit and admin edit accept is checked; values saved earlier stay acceptable.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Enrollment = require("../models/Enrollment");
const { cleanSchedule, isSchedule, validateEnrollmentFields, MESSAGES } = require("../utils/doctorFieldRules");

const day = (enabled, ...blocks) => ({ enabled, blocks: blocks.map(([start, end]) => ({ start, end })) });
const WEEK = { Monday: day(true, ["09:00", "17:00"]), Tuesday: day(true, ["20:00", "02:00"]), Sunday: day(false, ["09:00", "17:00"]) };
const BAD_SCHEDULES = [
  "junk", 5, ["Monday"], { Mon: day(true, ["09:00", "17:00"]) }, { Monday: "on" }, { Monday: { enabled: "yes", blocks: [] } },
  { Monday: { enabled: true, blocks: { not: "array" } } }, { Monday: day(true) }, { Monday: day(true, ["9", "17:00"]) },
  { Monday: day(true, ["09:00", "09:00"]) }, { Monday: day(true, ["25:00", "26:00"]) }, { Monday: { enabled: true, blocks: [null] } },
  { Monday: day(true, ...Array(11).fill(["09:00", "10:00"])) }, { Monday: { ...day(false), extra: "x".repeat(10) } },
];
const BAD = {
  subSpecialization: "y".repeat(101), medicalSchool: "y".repeat(151), clinicName: "<img src=x onerror=alert(1)>",
  clinicAddress: "y".repeat(301), registrationYear: "1800", medicalLicense: "a<b>", consultationMode: "Telepathy",
  licensedStates: ["x".repeat(101)], internationalLicenses: Array(101).fill("IN"),
};
const GOOD = {
  subSpecialization: "Paediatric cardiology", medicalSchool: "Madras Medical College", clinicName: "St. Mary's", clinicAddress: "1 Main Road",
  registrationYear: "2009", medicalLicense: "TN-99/1", consultationMode: "Both", licensedStates: ["CA", "NY"], internationalLicenses: ["IN"],
};

describe("older doctor fields", () => {
  const app = createDoctorApp();
  before(app.start);
  after(app.stop);
  const step = (d, number, data) => app.call("PATCH", "/api/doctor/enrollment/step", { token: d.token, body: { doctorId: d.id, step: number, data } });
  const submit = (d, data) => app.call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.id, ...data } });

  test("schedule rules, including a night shift", () => {
    assert.ok(isSchedule(WEEK));
    assert.ok(isSchedule({}));
    for (const bad of BAD_SCHEDULES) assert.equal(isSchedule(bad), false, JSON.stringify(bad).slice(0, 80));
  });

  test("a stored schedule is always safe to show", () => {
    assert.deepEqual(cleanSchedule(WEEK), WEEK);
    for (const bad of [undefined, null, ...BAD_SCHEDULES]) {
      const clean = cleanSchedule(bad);
      assert.ok(clean === null || isSchedule({ ...clean, ...Object.fromEntries(Object.entries(clean).map(([k, d]) => [k, { ...d, enabled: false }])) }));
      for (const d of Object.values(clean || {})) assert.ok(Array.isArray(d.blocks) && d.blocks.every((b) => b.start && b.end));
    }
  });

  test("step save refuses bad values field by field and stores good ones", async () => {
    const d = await app.doctor();
    const refused = await step(d, 2, BAD);
    assert.equal(refused.status, 400);
    assert.deepEqual(Object.keys(refused.body.errors).sort(), Object.keys(BAD).sort());
    for (const bad of BAD_SCHEDULES) {
      const res = await step(d, 3, { availability: bad });
      assert.equal(res.status, 400);
      assert.equal(res.body.errors.availability, MESSAGES.availability);
    }
    const payout = await step(d, 4, { ifscCode: "x", paypalId: "<b>", payoutEmail: "nope" });
    assert.deepEqual(Object.keys(payout.body.errors).sort(), ["ifscCode", "payoutEmail", "paypalId"]);
    assert.equal((await app.record(d)).availability, undefined);

    assert.equal((await step(d, 2, GOOD)).status, 200);
    assert.equal((await step(d, 3, { availability: WEEK })).status, 200);
    assert.equal((await step(d, 4, { ifscCode: "HDFC0001234", paypalId: "jane@example.com", payoutEmail: "jane@example.com" })).status, 200);
    assert.deepEqual((await app.record(d)).availability, WEEK);
  });

  test("values saved earlier pass unchanged, also lists and schedules, and only then", () => {
    const stored = { ...BAD, availability: { Monday: { enabled: true, blocks: { b: 1, a: 2 } } }, ifscCode: "old code", countryCode: "+1-684", phoneNumber: "" };
    assert.deepEqual(validateEnrollmentFields({ ...stored, availability: { Monday: { blocks: { a: 2, b: 1 }, enabled: true } } }, { stored }).errors, {});
    const other = validateEnrollmentFields({ availability: { Monday: { enabled: true, blocks: { a: 3 } } }, licensedStates: ["z".repeat(101)] }, { stored }).errors;
    assert.deepEqual(Object.keys(other).sort(), ["availability", "licensedStates"]);
  });

  test("an approved doctor's edit is checked too; untouched bad values do not block it", async () => {
    const d = await app.doctor({ approvalStatus: "approved", verified: true, formCompleted: true, applicationStatus: "Approved", pendingRequestType: "none", clinicName: "<old>" });
    assert.equal((await submit(d, { availability: "junk" })).status, 400);
    const res = await submit(d, { clinicName: "<old>", medicalSchool: "New School" });
    assert.equal(res.status, 201);
    assert.deepEqual(res.body.enrollment.pendingProfileChanges.map((c) => c.field), ["medicalSchool"]);
  });

  test("admin edit: only changed fields are checked, and the message names them", async () => {
    const admin = await app.user("admin");
    const d = await app.doctor({ clinicName: "<old>", feeCurrency: "AED", consultantFees: 100, degreeFile: "doctors/x/old.pdf" });
    await Enrollment.collection.updateOne({ _id: (await app.record(d))._id }, { $set: { availability: "junk" } });
    const edit = (body) => app.call("PUT", `/api/admin/doctors/${d.enrollmentId}`, { token: admin.token, body });

    assert.equal((await edit({ clinicName: "<old>", feeCurrency: "AED", consultantFees: 100, city: "Chennai" })).status, 200);
    assert.equal((await edit({ consultantFees: 150 })).status, 200);
    const refused = await edit({ subSpecialization: "y".repeat(101), city: "Mumbai" });
    assert.equal(refused.status, 400);
    assert.equal(refused.body.msg, "Please correct: Sub-Specialization (Letters, spaces and . , ( ) - / & only, up to 100 characters)");
    for (const body of [
      { availability: { Monday: { enabled: true, blocks: {} } } }, { consultantFees: 0 }, { consultantFees: "abc" }, { experience: "abc" },
      { idProofType: "<b>" }, { city: { $ne: 1 } }, { clinicName: { a: 1 } }, { degreeFile: "patients/y/report.pdf" }, { registrationYear: "20" },
    ]) assert.equal((await edit(body)).status, 400, JSON.stringify(body));
    const saved = await app.record(d);
    assert.equal(saved.city, "Chennai");
    assert.equal(saved.consultantFees, 150);
    assert.equal((await edit({ availability: WEEK, ...GOOD, degreeFile: "doctors/x/new.pdf", consultantFees: "" })).status, 200);
    assert.equal((await app.record(d)).consultantFees, 150);
  });

  test("the public profile never sends a broken schedule", async () => {
    const d = await app.doctor({ approvalStatus: "approved" });
    for (const [stored, expected] of [["junk", null], [{ Monday: { enabled: true, blocks: [null, { start: "09:00", end: "10:00" }] } }, { Monday: day(true, ["09:00", "10:00"]) }], [WEEK, WEEK]]) {
      await Enrollment.collection.updateOne({ _id: (await app.record(d))._id }, { $set: { availability: stored } });
      const res = await app.call("GET", `/api/doctor/${d.enrollmentId}`);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.availability, expected);
    }
  });
});
