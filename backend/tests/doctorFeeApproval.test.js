// An approved doctor's new consultation fee waits for an admin. Until then, and after a refusal, the old fee is the one
// patients see and pay. Waiting changes are not lost to a second edit or an admin edit.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Enrollment = require("../models/Enrollment");
const AdminNotification = require("../models/AdminNotification");
const { resolveDoctorFeeCents } = require("../utils/paymentVerification");

const APPROVED = {
  approvalStatus: "approved", verified: true, formCompleted: true, applicationStatus: "Approved", pendingRequestType: "none",
  consultantFees: 50, feeCurrency: "USD", city: "Chennai", specialization: "Cardiology",
};

describe("consultation fee approval", () => {
  const app = createDoctorApp();
  let admin;
  before(async () => { await app.start(); admin = await app.user("admin"); });
  after(app.stop);

  const setFee = (d, consultantFees) => app.call("PATCH", `/api/doctor/enrollment/${d.id}/consultation-fee`, { token: d.token, body: { consultantFees } });
  const edit = (d, data) => app.call("POST", "/api/doctor/enrollment", { token: d.token, body: { doctorId: d.id, ...data } });
  const open = async (d) => (await app.call("GET", `/api/admin/doctors/${d.enrollmentId}`, { token: admin.token })).body;
  const decide = async (d, decision) => app.call("PUT", `/api/admin/doctors/${d.enrollmentId}/${decision}`, { token: admin.token, body: { reviewCode: (await open(d)).reviewCode } });
  const adminEdit = (d, body) => app.call("PUT", `/api/admin/doctors/${d.enrollmentId}`, { token: admin.token, body });
  const waiting = async (d) => Object.fromEntries((await app.record(d)).pendingProfileChanges.map((c) => [c.field, c.newValue]));
  // Everywhere a patient meets the fee: public profile, doctor list, and the amount a payment is checked against.
  const assertLive = async (d, fee) => {
    assert.equal((await app.call("GET", `/api/doctor/${d.enrollmentId}`)).body.price, fee);
    const list = (await app.call("GET", "/api/doctor/approved")).body;
    assert.equal(list.find((x) => x.id === d.enrollmentId).price, fee);
    assert.equal(await resolveDoctorFeeCents(d.id), fee * 100);
  };

  test("the new fee waits, the old one stays live, and approval switches it everywhere", async () => {
    const d = await app.doctor(APPROVED);
    const res = await setFee(d, 80);
    assert.equal(res.status, 200);
    assert.equal(res.body.message, "Your new fee was sent for admin approval. Your current fee stays active until then.");
    assert.deepEqual([res.body.consultantFees, res.body.pendingConsultantFees], [50, 80]);
    await assertLive(d, 50);
    const seen = await open(d);
    assert.deepEqual(seen.pendingProfileChanges.map(({ field, previousValue, newValue }) => [field, previousValue, newValue]), [["consultantFees", 50, 80]]);
    assert.equal(seen.pendingRequestType, "profile_update");
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(await AdminNotification.countDocuments({ type: "doctor_profile_updated", refId: d.enrollmentId }), 1);

    assert.equal((await setFee(d, 80)).body.message, "This fee is already waiting for admin approval.");
    assert.equal((await decide(d, "approve")).status, 200);
    await assertLive(d, 80);
    assert.equal((await setFee(d, 80)).body.message, "This is already your current fee.");
  });

  test("a refusal keeps the old fee and remembers the refused one for the doctor", async () => {
    const d = await app.doctor(APPROVED);
    await setFee(d, 80);
    assert.equal((await decide(d, "reject")).status, 200);
    await assertLive(d, 50);
    const own = (await app.call("GET", `/api/doctor/enrollment/${d.id}`, { token: d.token })).body;
    assert.equal(own.profileUpdateRequestStatus, "rejected");
    assert.deepEqual(own.rejectedFee, { amount: 80, currency: "USD" });
    await setFee(d, 70);
    assert.equal((await app.record(d)).rejectedFee, undefined);
  });

  test("0, less than 1, too much and non-numbers are refused, before and after approval", async () => {
    for (const fields of [APPROVED, { feeCurrency: "USD" }]) {
      const d = await app.doctor(fields);
      for (const bad of [0, "0", 0.5, -5, 10001, "abc", "", null, undefined, {}, [80], true]) {
        const res = await setFee(d, bad);
        assert.equal(res.status, 400, JSON.stringify(bad));
        assert.equal(res.body.message, "Enter a valid fee");
      }
      assert.equal((await edit(d, { consultantFees: 0, feeCurrency: "USD" })).status, 400);
      assert.equal((await setFee(d, 1)).status, 200);
    }
  });

  test("before approval the fee is saved to the application", async () => {
    const d = await app.doctor();
    assert.equal((await setFee(d, 60)).body.message, "Consultation fee updated.");
    assert.equal((await app.record(d)).consultantFees, 60);
  });

  test("a fee and a profile edit wait together, whichever comes first", async () => {
    const d = await app.doctor(APPROVED);
    await setFee(d, 80);
    // A page that does not know about the waiting fee sends the live one back.
    assert.equal((await edit(d, { city: "Mumbai", consultantFees: 50, feeCurrency: "USD" })).status, 201);
    assert.deepEqual(await waiting(d), { consultantFees: 80, city: "Mumbai" });
    await setFee(d, 90);
    assert.deepEqual(await waiting(d), { city: "Mumbai", consultantFees: 90 });
    assert.equal((await decide(d, "approve")).status, 200);
    const saved = await app.record(d);
    assert.deepEqual([saved.city, saved.consultantFees, saved.pendingProfileChanges.length], ["Mumbai", 90, 0]);
  });

  test("the current profile page can take a waiting change back", async () => {
    const d = await app.doctor(APPROVED);
    await setFee(d, 80);
    await edit(d, { city: "Mumbai" });
    const one = await edit(d, { showsPendingChanges: true, city: "Mumbai", consultantFees: 50, feeCurrency: "USD" });
    assert.equal(one.status, 201);
    assert.deepEqual(await waiting(d), { city: "Mumbai" });
    assert.equal((await edit(d, { showsPendingChanges: true, city: "Mumbai" })).body.message, "No profile changes detected.");
    const all = await edit(d, { showsPendingChanges: true, city: "Chennai" });
    assert.equal(all.body.message, "Your pending changes were withdrawn.");
    const saved = await app.record(d);
    assert.deepEqual([saved.pendingRequestType, saved.profileUpdateRequestStatus, saved.pendingProfileChanges.length], ["none", "none", 0]);
  });

  test("a waiting document can be sent back with the form", async () => {
    const d = await app.doctor({ ...APPROVED, degreeFile: "doctors/x/old.pdf" });
    const { uploadToken } = require("../utils/doctorDocuments");
    const key = "doctors/x/new.pdf";
    assert.equal((await edit(d, { degreeFile: { key, uploadToken: uploadToken(d.id, key) } })).status, 201);
    assert.equal((await edit(d, { showsPendingChanges: true, degreeFile: `/api/uploads/${key}`, city: "Mumbai" })).status, 201);
    assert.deepEqual(await waiting(d), { degreeFile: key, city: "Mumbai" });
    assert.equal((await edit(d, { degreeFile: "doctors/y/foreign.pdf" })).status, 400);
  });

  test("an admin edit keeps the other waiting changes, and settles the field it touches", async () => {
    const d = await app.doctor(APPROVED);
    await setFee(d, 80);
    await edit(d, { city: "Mumbai" });
    assert.equal((await adminEdit(d, { specialization: "Dermatology" })).status, 200);
    assert.deepEqual(await waiting(d), { consultantFees: 80, city: "Mumbai" });
    assert.equal((await adminEdit(d, { consultantFees: 65 })).status, 200);
    await assertLive(d, 65);
    assert.deepEqual(await waiting(d), { city: "Mumbai" });
    assert.equal((await decide(d, "reject")).status, 200);
    const saved = await app.record(d);
    assert.deepEqual([saved.city, saved.specialization, saved.consultantFees], ["Chennai", "Dermatology", 65]);
  });

  test("a request from before this change: approve, refuse an invalid fee, and reject", async () => {
    const old = (newValue) => ({ ...APPROVED, pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending",
      pendingProfileChanges: [{ field: "consultantFees", label: "Consultation Fee", previousValue: 50, newValue }], profileUpdateSnapshot: { consultantFees: 50 } });
    const good = await app.doctor(old(75));
    assert.equal((await decide(good, "approve")).status, 200);
    await assertLive(good, 75);
    const zero = await app.doctor(old(0));
    const res = await decide(zero, "approve");
    assert.equal(res.status, 400);
    assert.equal(res.body.msg, "Cannot approve: the requested consultation fee is not valid.");
    assert.equal((await decide(zero, "reject")).status, 200);
    await assertLive(zero, 50);
  });

  test("a fee in an older currency can be changed without changing the currency", async () => {
    const d = await app.doctor({ ...APPROVED, feeCurrency: "AED" });
    assert.equal((await setFee(d, 300)).status, 200);
    assert.equal((await edit(d, { consultantFees: 320, feeCurrency: "AED" })).status, 201);
    assert.deepEqual(await waiting(d), { consultantFees: 320 });
  });

  test("not while a deletion request waits, and never for another doctor", async () => {
    const d = await app.doctor({ ...APPROVED, profileDeleteRequestStatus: "pending", pendingRequestType: "profile_delete" });
    const res = await setFee(d, 80);
    assert.equal(res.status, 409);
    assert.equal(res.body.message, "You have a profile deletion request waiting for review.");
    const other = await app.doctor();
    assert.equal((await app.call("PATCH", `/api/doctor/enrollment/${d.id}/consultation-fee`, { token: other.token, body: { consultantFees: 80 } })).status, 403);
    assert.equal((await Enrollment.findOne({ doctorId: d.id })).pendingRequestType, "profile_delete");
  });
});
