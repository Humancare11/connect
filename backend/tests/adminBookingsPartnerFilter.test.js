// The admin Appointments list: the Partner and visit-type filters, the partner on each row, and the counts.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Appointment = require("../models/Appointment");
const CategoryConsultation = require("../models/CategoryConsultation");
const Partner = require("../models/Partner");
const User = require("../models/User");
const adminBookings = require("../routes/adminBookings");
const { adminOnly } = require("../middleware/verifyToken");

describe("admin bookings: partner and visit-type filters", () => {
  let mongod, server, base, patient, acko, other, n;

  const fakeAuth = (req, res, next) => {
    const role = req.headers["x-test-role"];
    if (!role) return res.status(401).json({ msg: "No token provided." });
    req.user = { id: "admin1", role };
    next();
  };
  const get = async (path = "", role = "admin") => {
    const res = await fetch(`${base}${path}`, { headers: role ? { "x-test-role": role } : {} });
    return { status: res.status, body: await res.json() };
  };
  const covered = (partner, extra = {}) => ({ billing: { type: "partner", partner: partner._id }, consultationPrice: 0, ...extra });
  const appt = (extra = {}) =>
    Appointment.create({ patientId: patient._id, date: "2026-11-01", time: "10:00 AM", bookedAt: new Date(Date.UTC(2026, 9, ++n, 10)), status: "pending", ...extra });
  const ids = (body) => body.items.map((r) => r.id);

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express();
    app.use("/api/admin/bookings", adminBookings.create({ guard: [fakeAuth, adminOnly] }));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}/api/admin/bookings`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });

  let direct, directOld, ackoVideo, ackoHouse, otherClinic, category;
  beforeEach(async () => {
    n = 0;
    await Promise.all([Appointment.deleteMany({}), CategoryConsultation.deleteMany({}), Partner.deleteMany({}), User.deleteMany({})]);
    patient = await User.create({ name: "Rachel Secemski", email: "rachel@x.co", password: "SecretPw1!", country: "US" });
    acko = await Partner.create({ partnerCode: "PTR-1", companyName: "Acko", slug: "acko", createdBy: patient._id, whiteLabel: { enabled: true, status: "test" } });
    other = await Partner.create({ partnerCode: "PTR-2", companyName: "Zeta Care", slug: "zeta", createdBy: patient._id, whiteLabel: { enabled: true, status: "test" } });
    direct = await appt({ consultationType: "video" });
    directOld = await appt(); // no consultationType at all: an old booking, counts as video
    ackoVideo = await appt(covered(acko, { consultationType: "video" }));
    ackoHouse = await appt(covered(acko, { consultationType: "house-call", visit: { address: "12 Test Road" } }));
    otherClinic = await appt(covered(other, { consultationType: "in-clinic", visit: { city: "Pune" } }));
    category = await CategoryConsultation.create({
      concern: "x", severity: "mild", supportType: "chat", urgency: "flexible", date: "2026-11-02", slot: "05:30 PM", patientId: patient._id, categoryName: "Women's Health",
    });
  });

  test("an empty consultationType counts as video", async () => {
    assert.equal(directOld.consultationType, undefined);
    const { body } = await get("?visitType=video");
    // A white label video booking (ackoVideo) is handled from Partner Cases, so it is not in the Appointments list.
    assert.deepEqual(new Set(ids(body)), new Set([direct.id, directOld.id, String(category._id)]));
    assert.equal(body.visitType, "video");
  });

  test("the Appointments (video) list leaves out every white label booking; rows, total and tab counts agree", async () => {
    const { body } = await get("?visitType=video");
    assert.ok(!ids(body).includes(ackoVideo.id));
    assert.equal(body.total, 3);
    assert.equal(body.counts.all, 3, "the counts do not include the white label video booking");
    // Normal bookings are unchanged: with the other filters the same three remain.
    assert.deepEqual(new Set(ids((await get("?visitType=video&partner=direct")).body)), new Set([direct.id, directOld.id, String(category._id)]));
    // Without a visit type (not the Appointments screen) the partner bookings are still listed.
    assert.ok(ids((await get("")).body).includes(ackoVideo.id));
  });

  test("a white label booking still loads by id (the assign page needs it), and its actions' loaders stay", async () => {
    for (const booking of [ackoVideo, ackoHouse, otherClinic]) {
      const res = await get(`/${booking.id}`);
      assert.equal(res.status, 200, booking.id);
      assert.equal(res.body.booking.id, booking.id);
      assert.ok(res.body.booking.covered, "the covered fields are still there");
    }
  });

  test("house call and clinic visit lists hold partner bookings of that type only", async () => {
    assert.deepEqual(ids((await get("?visitType=house-call")).body), [ackoHouse.id]);
    assert.deepEqual(ids((await get("?visitType=in-clinic")).body), [otherClinic.id]);
  });

  test("partner=direct, partner=<id> and partner=all", async () => {
    assert.deepEqual(new Set(ids((await get("?partner=direct")).body)), new Set([direct.id, directOld.id, String(category._id)]));
    assert.deepEqual(new Set(ids((await get(`?partner=${acko.id}`)).body)), new Set([ackoVideo.id, ackoHouse.id]));
    assert.equal((await get("?partner=all")).body.total, 6);
  });

  test("partner and visit type combine", async () => {
    assert.deepEqual(ids((await get(`?partner=${acko.id}&visitType=video`)).body), [], "a white label video booking is not in the Appointments list");
    assert.deepEqual(ids((await get(`?partner=${other.id}&visitType=house-call`)).body), []);
  });

  test("tab counts follow the partner and visit filters", async () => {
    const all = (await get("")).body.counts;
    assert.equal(all.all, 6);
    const house = (await get("?visitType=house-call")).body.counts;
    assert.equal(house.all, 1);
    assert.equal(house.pending, 1);
    const videoDirect = (await get("?visitType=video&partner=direct")).body.counts;
    assert.equal(videoDirect.all, 3); // two direct appointments + the category booking
    assert.equal((await get(`?partner=${other.id}`)).body.counts.all, 1);
  });

  test("every row says which partner it came from (or null)", async () => {
    const { body } = await get("");
    const byId = Object.fromEntries(body.items.map((r) => [r.id, r]));
    assert.deepEqual(byId[ackoVideo.id].partner, { id: acko.id, name: "Acko" });
    assert.deepEqual(byId[otherClinic.id].partner, { id: other.id, name: "Zeta Care" });
    assert.equal(byId[direct.id].partner, null);
    assert.equal(byId[String(category._id)].partner, null);
  });

  test("search finds a booking by the partner's company name", async () => {
    assert.deepEqual(new Set(ids((await get("?q=acko")).body)), new Set([ackoVideo.id, ackoHouse.id]));
  });

  test("bad values give 400", async () => {
    assert.equal((await get("?partner=not-an-id")).status, 400);
    assert.equal((await get("?visitType=hospital")).status, 400);
  });

  test("the partner list holds white label companies only: on ones, and disabled ones that have bookings", async () => {
    const mk = (code, name, extra) => Partner.create({ partnerCode: code, companyName: name, slug: code.toLowerCase(), createdBy: patient._id, ...extra });
    await mk("PTR-S1", "Plain Standard", { kind: "standard", whiteLabel: { enabled: true, status: "live" } }); // standard: never listed
    await mk("PTR-W1", "Off No Bookings", { kind: "white-label", whiteLabel: { enabled: false, status: "draft" } }); // off, no bookings: not listed
    const off = await mk("PTR-W2", "Off With Bookings", { kind: "white-label", whiteLabel: { enabled: false, status: "draft" } });
    await appt(covered(off, { consultationType: "video" }));
    const names = (await get("/partners")).body.items.map((p) => p.name);
    assert.deepEqual(names, ["Acko", "Off With Bookings", "Zeta Care"]);
  });

  test("the partner list: guarded, sorted, and not read as a booking id", async () => {
    assert.equal((await get("/partners", "")).status, 401);
    assert.equal((await get("/partners", "user")).status, 403);
    const { status, body } = await get("/partners");
    assert.equal(status, 200);
    assert.deepEqual(body.items, [{ id: acko.id, name: "Acko" }, { id: other.id, name: "Zeta Care" }]);
  });
});
