const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Isolated in-memory MongoDB only: never MONGO_URI, UAT or production. No mail, no S3.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
const mailer = require("../utils/sendEmail");
for (const name of Object.keys(mailer)) if (typeof mailer[name] === "function") mailer[name] = async () => {};

const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const ClinicListing = require("../models/ClinicListing");
const Session = require("../models/Session");
const User = require("../models/User");
const { signAccessToken } = require("../middleware/verifyToken");
const { validateClinicListing, clinicNameKey } = require("../utils/clinicListing");

let seq = 0;
const unique = () => `${Date.now().toString(36)}${++seq}`;
const VALID = () => ({
  clinicName: "Sunrise Family Clinic", clinicType: "General clinic", serviceList: ["General Practice", "Paediatrics"], website: "https://sunrise.example",
  contactPerson: "Meera Joshi", email: `front${unique()}@sunrise.example`, phoneCode: "+91", phone: "9820011223",
  countryIso: "IN", state: "MH", city: "Pune", zip: "411001", street: "Shop 4, Lane 7, Koregaon Park", additionalInfo: "Open Mon to Sat.",
});

describe("clinic listing validation (shared rules)", () => {
  test("a complete listing passes and gets the text the older screens read", () => {
    const { data, errors } = validateClinicListing(VALID());
    assert.deepEqual(errors, {});
    assert.equal(data.country, "India");
    assert.equal(data.address, "Shop 4, Lane 7, Koregaon Park, Pune, Maharashtra 411001, India");
    assert.equal(data.services, "General Practice, Paediatrics");
    assert.equal(data.clinicNameKey, "sunrise family clinic");
  });

  test("the junk seen on UAT is refused", () => {
    const { errors } = validateClinicListing({ ...VALID(), clinicName: "folower grow1234!@#$", phone: "1234567812345678912345678sdfgh" });
    assert.ok(errors.clinicName);
    assert.ok(errors.phone);
  });

  test("every field is checked", () => {
    const bad = {
      clinicName: "A", clinicType: "Spa", serviceList: ["x", "<b>"], website: "javascript:alert(1)", contactPerson: "Dr. M3era",
      email: "not-an-email", phoneCode: "91", phone: "98-200", countryIso: "XX", state: "", city: "Pune<1>", zip: "a!", street: "1 <b> Rd",
      additionalInfo: "a".repeat(1001),
    };
    const { errors } = validateClinicListing(bad);
    for (const field of ["clinicName", "clinicType", "serviceList", "website", "contactPerson", "email", "phoneCode", "phone", "countryIso", "city", "zip", "street", "additionalInfo"]) {
      assert.ok(errors[field], `${field} refused`);
    }
  });

  test("state is required where the country has states, ZIP and phone follow the country", () => {
    assert.equal(validateClinicListing({ ...VALID(), state: "" }).errors.state, "This field is required");
    assert.ok(validateClinicListing({ ...VALID(), state: "TX" }).errors.state, "a state of another country");
    assert.ok(validateClinicListing({ ...VALID(), zip: "4110" }).errors.zip, "India needs 6 digits");
    assert.ok(validateClinicListing({ ...VALID(), phone: "98200112" }).errors.phone, "India needs 10 digits");
    const uk = { ...VALID(), countryIso: "GB", state: "ENG", zip: "SW1A 1AA", phoneCode: "+44", phone: "2079460958" };
    assert.deepEqual(validateClinicListing(uk).errors, {});
    // A country without states needs none (Aruba has none in the country-state-city lists).
    const aruba = { ...VALID(), countryIso: "AW", state: "", zip: "00000", phoneCode: "+297", phone: "5601234" };
    assert.equal(validateClinicListing(aruba).errors.state, undefined);
  });

  test("names in other scripts pass; types other than text are refused; services are de-duplicated", () => {
    const ok = validateClinicListing({ ...VALID(), clinicName: "शिवम क्लिनिक", contactPerson: "प्रिया शर्मा", serviceList: ["ENT", "ent", " ENT "] });
    assert.deepEqual(ok.errors, {});
    assert.deepEqual(ok.data.serviceList, ["ENT"]);
    const typed = validateClinicListing({ ...VALID(), clinicName: { $ne: "" }, serviceList: "GP" });
    assert.ok(typed.errors.clinicName && typed.errors.serviceList);
    assert.ok(validateClinicListing({ ...VALID(), serviceList: [] }).errors.serviceList);
    assert.ok(validateClinicListing({ ...VALID(), serviceList: Array.from({ length: 21 }, (_, i) => `Service ${String.fromCharCode(65 + i)}`) }).errors.serviceList);
  });

  test("services: only the specialties of the list, and Other needs its own text", () => {
    const check = (serviceList, customSpecialty) => validateClinicListing({ ...VALID(), serviceList, ...(customSpecialty === undefined ? {} : { customSpecialty }) });
    assert.equal(check(["Cardiology", "ENT"]).errors.serviceList, undefined);
    for (const bad of ["X-ray", "Ear nose throat", "GP", "A", "a".repeat(61)]) assert.ok(check([bad]).errors.serviceList, bad);
    assert.ok(check(["Other"]).errors.customSpecialty, "Other without a text");
    assert.ok(check(["Other"], "Lab <b>").errors.customSpecialty, "no markup");
    const other = check(["Cardiology", "Other"], "Women's health, X-ray");
    assert.deepEqual(other.errors, {});
    assert.equal(other.data.services, "Cardiology, Women's health, X-ray");
    assert.equal(check(["Cardiology"], "left over").data.customSpecialty, "", "dropped when Other is not chosen");
  });

  test("map pin: both numbers in range or neither; strings and half pins are refused", () => {
    const check = (pin) => validateClinicListing({ ...VALID(), ...pin });
    assert.deepEqual(check({ latitude: 19.0760, longitude: 72.8777 }).errors, {});
    assert.deepEqual(check({ latitude: -90, longitude: 180 }).errors, {});
    assert.deepEqual(check({ latitude: 0, longitude: 0 }).data.latitude, 0);
    assert.deepEqual(check({ latitude: null, longitude: null }).errors, {});
    assert.equal("latitude" in check({}).data, false, "no keys sent: nothing to change");
    for (const bad of [
      { latitude: 19 }, { longitude: 72 }, { latitude: 19, longitude: null }, { latitude: null, longitude: 72 },
      { latitude: 90.001, longitude: 0 }, { latitude: 0, longitude: -180.001 }, { latitude: "19", longitude: "72" },
      { latitude: NaN, longitude: 0 }, { latitude: Infinity, longitude: 0 }, { latitude: {}, longitude: [] },
    ]) {
      const r = check(bad);
      assert.ok(r.errors.pin, JSON.stringify(bad));
      assert.equal("latitude" in r.data, false);
    }
  });

  test("clinic name key ignores case and spacing", () => {
    assert.equal(clinicNameKey("  City   Heart  Centre "), clinicNameKey("city heart centre"));
  });

  test("the frontend copy of the clinic rules cannot drift from the backend", () => {
    const shared = (file) => {
      const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      return text.slice(text.indexOf("// ---- shared clinic rules: start"), text.indexOf("// ---- shared clinic rules: end"));
    };
    const backend = shared(path.join(__dirname, "../utils/clinicListing.js"));
    assert.ok(backend.length > 2000);
    assert.equal(shared(path.join(__dirname, "../../frontend/src/pages/doctors/enrollment/clinicRules.js")), backend);
  });
});

describe("clinic listings: routes (real routes, in-memory MongoDB)", () => {
  let mongod, server, base;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/doctor", require("../routes/doctorAuth"));
    app.use("/api/admin", require("../routes/admin"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await Doctor.init();
    // Rebuilt after the drop, as the server builds them on start (Mongoose autoIndex).
    await ClinicListing.createIndexes();
  });

  const call = async (method, route, { token, body } = {}) => {
    const res = await fetch(base + route, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* CSV */ }
    return { status: res.status, body: json, text, headers: res.headers };
  };
  async function doctor(name = "Satish Dalvi", enrollment = {}) {
    const d = await Doctor.create({ name, email: `doc${unique()}@example.com`, password: "Passw0rd!x" });
    const e = await Enrollment.create({ doctorId: d._id, email: d.email, firstName: name.split(" ")[0], surname: name.split(" ")[1] || "", specialization: "Cardiology", city: "Mumbai", ...enrollment });
    const session = await Session.create({ userId: String(d._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
    return { id: String(d._id), enrollmentId: String(e._id), email: d.email, token: signAccessToken({ _id: d._id, id: d._id, email: d.email, role: "doctor" }, session._id) };
  }
  async function staff(role) {
    const user = await User.create({ name: `${role} person`, email: `${role}${unique()}@test.co`, password: "x", role });
    const session = await Session.create({ userId: String(user._id), role, expiresAt: new Date(Date.now() + 3600e3) });
    return signAccessToken(user, session._id);
  }
  const submit = (d, body) => call("POST", "/api/doctor/clinic-listing", { token: d.token, body });

  test("submit: stored with structured and text fields; the doctor never sees the internal note", async () => {
    const d = await doctor();
    const res = await submit(d, { ...VALID(), status: "closed", internalNote: "x", submittedByDoctorId: "nope" });
    assert.equal(res.status, 201, res.text);
    const stored = await ClinicListing.findById(res.body.listing._id).lean();
    assert.equal(stored.status, "new");
    assert.equal(stored.internalNote, "");
    assert.equal(String(stored.submittedByDoctorId), d.id);
    assert.equal(stored.countryIso, "IN");
    assert.equal(stored.country, "India");
    assert.deepEqual(stored.serviceList, ["General Practice", "Paediatrics"]);
    await ClinicListing.updateOne({ _id: stored._id }, { internalNote: "secret admin note" });
    const mine = await call("GET", "/api/doctor/clinic-listing", { token: d.token });
    assert.equal(mine.body.listing.internalNote, undefined);
    assert.ok(!mine.text.includes("secret admin note"));
  });

  test("junk is refused by the server and nothing is stored", async () => {
    const d = await doctor();
    const res = await submit(d, { ...VALID(), clinicName: "folower grow1234!@#$", phone: "1234567812345678912345678sdfgh" });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.clinicName && res.body.errors.phone);
    assert.equal(await ClinicListing.countDocuments(), 0);
  });

  test("duplicates: the same clinic twice (any case or spacing) is refused with the existing id", async () => {
    const d = await doctor();
    const first = await submit(d, VALID());
    assert.equal(first.status, 201);
    const again = await submit(d, { ...VALID(), clinicName: "  sunrise   FAMILY clinic " });
    assert.equal(again.status, 409);
    assert.equal(again.body.code, "DUPLICATE_CLINIC");
    assert.equal(again.body.existingId, String(first.body.listing._id));
    assert.match(again.body.message, /Edit your existing listing/);
    // Another clinic, or the same name by another doctor, is fine.
    assert.equal((await submit(d, { ...VALID(), clinicName: "Sunrise Diagnostics" })).status, 201);
    assert.equal((await submit(await doctor("Other Doc"), VALID())).status, 201);
    assert.equal(await ClinicListing.countDocuments(), 3);
  });

  test("duplicates: three submits at the same moment store one listing", async () => {
    const d = await doctor();
    const results = await Promise.all([1, 2, 3].map(() => submit(d, VALID())));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
    assert.equal(await ClinicListing.countDocuments(), 1);
  });

  test("duplicates: an older listing without the key still counts", async () => {
    const d = await doctor();
    const old = await ClinicListing.collection.insertOne({
      clinicName: "City Heart Centre", contactPerson: "R", email: "x@y.co", phone: "1", country: "India", city: "Pune", address: "A",
      services: "Cardiology", submittedByDoctorId: new mongoose.Types.ObjectId(d.id), status: "new", createdAt: new Date(), updatedAt: new Date(),
    });
    const res = await submit(d, { ...VALID(), clinicName: "city heart centre" });
    assert.equal(res.status, 409);
    assert.equal(res.body.existingId, String(old.insertedId));
  });

  test("edit: the doctor edits their own listing; status and note are kept; renaming onto another own clinic is refused", async () => {
    const d = await doctor();
    const a = (await submit(d, VALID())).body.listing;
    const b = (await submit(d, { ...VALID(), clinicName: "Second Clinic" })).body.listing;
    await ClinicListing.updateOne({ _id: a._id }, { status: "contacted", internalNote: "called" });
    const edited = await call("PUT", `/api/doctor/clinic-listing/${a._id}`, { token: d.token, body: { ...VALID(), city: "Mumbai", zip: "400001", status: "closed" } });
    assert.equal(edited.status, 200, edited.text);
    const stored = await ClinicListing.findById(a._id).lean();
    assert.equal(stored.city, "Mumbai");
    assert.equal(stored.status, "contacted");
    assert.equal(stored.internalNote, "called");
    assert.ok(stored.doctorUpdatedAt);
    const clash = await call("PUT", `/api/doctor/clinic-listing/${b._id}`, { token: d.token, body: VALID() });
    assert.equal(clash.status, 409);
    assert.equal(clash.body.existingId, String(a._id));
    // Another doctor's listing is not found, for reading and for editing.
    const other = await doctor("Other Doc");
    assert.equal((await call("GET", `/api/doctor/clinic-listing/${a._id}`, { token: other.token })).status, 404);
    assert.equal((await call("PUT", `/api/doctor/clinic-listing/${a._id}`, { token: other.token, body: VALID() })).status, 404);
    assert.equal((await call("GET", `/api/doctor/clinic-listing/${a._id}`, { token: d.token })).body.listing.city, "Mumbai");
    assert.equal((await call("GET", "/api/doctor/clinic-listing/not-an-id", { token: d.token })).status, 404);
  });

  test("my clinics: the list holds only the doctor's own listings, newest first, with no admin-only fields", async () => {
    const d = await doctor();
    const other = await doctor("Other Doc");
    const first = (await submit(d, VALID())).body.listing;
    const second = (await submit(d, { ...VALID(), clinicName: "Second Clinic" })).body.listing;
    await submit(other, { ...VALID(), clinicName: "Not Mine Clinic" });
    await ClinicListing.updateOne({ _id: first._id }, { internalNote: "secret", statusUpdatedBy: new mongoose.Types.ObjectId(), status: "contacted" });
    const res = await call("GET", "/api/doctor/clinic-listings", { token: d.token });
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.body.listings.map((l) => l._id), [second._id, first._id]);
    assert.equal(res.body.listings[1].status, "contacted");
    for (const l of res.body.listings) {
      for (const hidden of ["internalNote", "statusUpdatedBy", "clinicNameKey", "submittedByDoctorId"]) assert.equal(hidden in l, false, hidden);
    }
    assert.doesNotMatch(res.text, /secret|Not Mine/);
    assert.equal((await call("GET", "/api/doctor/clinic-listings")).status, 401);
    const none = await doctor("No Clinics");
    assert.deepEqual((await call("GET", "/api/doctor/clinic-listings", { token: none.token })).body.listings, []);
  });

  test("edit: a closed listing goes back to new; new, contacted and approved keep their status", async () => {
    const d = await doctor();
    const a = (await submit(d, VALID())).body.listing;
    const adminId = new mongoose.Types.ObjectId();
    const before = new Date(Date.now() - 86400e3);
    await ClinicListing.updateOne({ _id: a._id }, { status: "closed", internalNote: "done", statusUpdatedAt: before, statusUpdatedBy: adminId });
    const edited = await call("PUT", `/api/doctor/clinic-listing/${a._id}`, { token: d.token, body: { ...VALID(), city: "Mumbai", zip: "400001" } });
    assert.equal(edited.status, 200, edited.text);
    assert.equal(edited.body.listing.status, "new");
    const stored = await ClinicListing.findById(a._id).lean();
    assert.equal(stored.status, "new");
    assert.ok(stored.statusUpdatedAt > before);
    assert.equal(stored.statusUpdatedBy, undefined);
    assert.ok(stored.doctorUpdatedAt);
    assert.equal(stored.internalNote, "done");
    for (const status of ["new", "contacted", "approved"]) {
      await ClinicListing.updateOne({ _id: a._id }, { status, statusUpdatedAt: before });
      const again = await call("PUT", `/api/doctor/clinic-listing/${a._id}`, { token: d.token, body: { ...VALID(), city: "Pune" } });
      assert.equal(again.status, 200, again.text);
      const kept = await ClinicListing.findById(a._id).lean();
      assert.equal(kept.status, status);
      assert.equal(kept.statusUpdatedAt.getTime(), before.getTime());
      assert.ok(kept.doctorUpdatedAt);
    }
  });

  test("edit: a refused edit (duplicate name or bad services) leaves a closed listing closed", async () => {
    const d = await doctor();
    const a = (await submit(d, VALID())).body.listing;
    const b = (await submit(d, { ...VALID(), clinicName: "Second Clinic" })).body.listing;
    await ClinicListing.updateOne({ _id: b._id }, { status: "closed" });
    const clash = await call("PUT", `/api/doctor/clinic-listing/${b._id}`, { token: d.token, body: VALID() });
    assert.equal(clash.status, 409);
    assert.equal(clash.body.existingId, String(a._id));
    const bad = await call("PUT", `/api/doctor/clinic-listing/${b._id}`, { token: d.token, body: { ...VALID(), clinicName: "Second Clinic", serviceList: ["Cardio 24/7"] } });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.serviceList);
    const stored = await ClinicListing.findById(b._id).lean();
    assert.equal(stored.status, "closed");
    assert.equal(stored.doctorUpdatedAt, undefined);
  });

  test("edit: an older listing (services text only, no key) is upgraded on save", async () => {
    const d = await doctor();
    const old = await ClinicListing.collection.insertOne({
      clinicName: "Old Town Clinic", contactPerson: "Ravi", email: "old@town.example", phone: "+91 98200 11223", country: "India", city: "Pune",
      address: "1 Old Road, Pune", services: "Cardiology, ENT", submittedByDoctorId: new mongoose.Types.ObjectId(d.id), status: "closed", createdAt: new Date(), updatedAt: new Date(),
    });
    const listed = (await call("GET", "/api/doctor/clinic-listings", { token: d.token })).body.listings;
    assert.equal(listed.length, 1);
    assert.equal(listed[0].services, "Cardiology, ENT");
    assert.equal(listed[0].serviceList, undefined);
    const edited = await call("PUT", `/api/doctor/clinic-listing/${old.insertedId}`, { token: d.token, body: { ...VALID(), clinicName: "Old Town Clinic" } });
    assert.equal(edited.status, 200, edited.text);
    const stored = await ClinicListing.findById(old.insertedId).lean();
    assert.deepEqual(stored.serviceList, ["General Practice", "Paediatrics"]);
    assert.equal(stored.clinicNameKey, "old town clinic");
    assert.equal(stored.status, "new");
  });

  test("map pin: saved, returned to the doctor, kept when not sent, cleared by Remove pin", async () => {
    const d = await doctor();
    const put = (id, extra) => call("PUT", `/api/doctor/clinic-listing/${id}`, { token: d.token, body: { ...VALID(), ...extra } });
    const made = await submit(d, { ...VALID(), latitude: 19.076, longitude: 72.8777 });
    assert.equal(made.status, 201, made.text);
    const id = made.body.listing._id;
    assert.equal(made.body.listing.latitude, 19.076);
    for (const route of [`/api/doctor/clinic-listing/${id}`, "/api/doctor/clinic-listing"]) {
      assert.equal((await call("GET", route, { token: d.token })).body.listing.longitude, 72.8777);
    }
    const [listed] = (await call("GET", "/api/doctor/clinic-listings", { token: d.token })).body.listings;
    assert.deepEqual([listed.latitude, listed.longitude], [19.076, 72.8777]);
    assert.equal("internalNote" in listed, false);
    // A form that does not know about pins leaves the saved one alone.
    assert.equal((await put(id, {})).status, 200);
    assert.equal((await ClinicListing.findById(id).lean()).latitude, 19.076);
    // A bad pin is refused and nothing changes.
    for (const bad of [{ latitude: 19 }, { latitude: "1", longitude: "2" }, { latitude: 91, longitude: 0 }]) {
      const res = await put(id, bad);
      assert.equal(res.status, 400, JSON.stringify(bad));
      assert.ok(res.body.errors.pin);
    }
    assert.equal((await ClinicListing.findById(id).lean()).longitude, 72.8777);
    const removed = await put(id, { latitude: null, longitude: null });
    assert.equal(removed.status, 200, removed.text);
    const stored = await ClinicListing.collection.findOne({ _id: new mongoose.Types.ObjectId(id) });
    assert.equal("latitude" in stored, false);
    assert.equal("longitude" in stored, false);
  });

  test("map pin: a listing without one still saves; two nulls on submit store no pin; admin detail shows a saved pin", async () => {
    const d = await doctor();
    const made = (await submit(d, { ...VALID(), latitude: null, longitude: null })).body.listing;
    assert.equal("latitude" in made, false);
    const edited = await call("PUT", `/api/doctor/clinic-listing/${made._id}`, { token: d.token, body: { ...VALID(), city: "Mumbai", zip: "400001" } });
    assert.equal(edited.status, 200, edited.text);
    assert.equal("latitude" in edited.body.listing, false);
    await call("PUT", `/api/doctor/clinic-listing/${made._id}`, { token: d.token, body: { ...VALID(), latitude: 18.52, longitude: 73.85 } });
    const detail = await call("GET", `/api/admin/clinic-listings/${made._id}`, { token: await staff("admin") });
    assert.equal(detail.status, 200, detail.text);
    assert.equal(detail.body.listing.latitude, 18.52);
  });

  describe("admin", () => {
    async function seed() {
      const satish = await doctor("Satish Dalvi");
      const priya = await doctor("Priya Nair");
      const make = (d, data, createdAt) => ClinicListing.create({ ...validateClinicListing({ ...VALID(), ...data }).data, submittedByDoctorId: d.id, ...(createdAt ? { createdAt } : {}) });
      const listings = {
        sunrise: await make(satish, { clinicName: "Sunrise Family Clinic" }),
        heart: await make(satish, { clinicName: "City Heart Centre", clinicType: "Specialty clinic" }),
        harley: await make(priya, { clinicName: "Harley Skin Care", countryIso: "GB", state: "ENG", zip: "W1G 9PF", phoneCode: "+44", phone: "2079460958" }, new Date(Date.now() - 40 * 86400000)),
        lab: await make(priya, { clinicName: "Green Valley Diagnostics", clinicType: "Diagnostic centre", contactPerson: "Asha Nair" }),
      };
      // An older duplicate of City Heart Centre (no key, other spacing), as UAT produced.
      await ClinicListing.collection.insertOne({
        clinicName: "City  Heart Centre", contactPerson: "R", email: "dup@x.co", phone: "1", country: "India", city: "Pune", address: "A",
        services: "Cardiology", submittedByDoctorId: new mongoose.Types.ObjectId(satish.id), status: "new", createdAt: new Date(Date.now() - 1000), updatedAt: new Date(),
      });
      await ClinicListing.updateOne({ _id: listings.lab._id }, { status: "contacted" });
      await ClinicListing.updateOne({ _id: listings.harley._id }, { status: "closed" });
      return { satish, priya, listings };
    }

    test("roles: admin and superadmin only (list, detail, status, export)", async () => {
      const { listings } = await seed();
      const routes = [
        ["GET", "/api/admin/clinic-listings?page=1"], ["GET", `/api/admin/clinic-listings/${listings.sunrise._id}`],
        ["PATCH", `/api/admin/clinic-listings/${listings.sunrise._id}`], ["GET", "/api/admin/clinic-listings/export.csv"],
      ];
      const d = await doctor("Nosy Doc");
      for (const [method, route] of routes) {
        const body = method === "PATCH" ? { status: "closed" } : undefined;
        assert.equal((await call(method, route, { body })).status, 401, `${route} without a token`);
        assert.ok([401, 403].includes((await call(method, route, { token: d.token, body })).status), `${route} as a doctor`);
        for (const role of ["paymentadmin", "employeeadmin", "user"]) {
          assert.ok([401, 403].includes((await call(method, route, { token: await staff(role), body })).status), `${route} as ${role}`);
        }
        for (const role of ["admin", "superadmin"]) {
          assert.equal((await call(method, route, { token: await staff(role), body })).status, 200, `${route} as ${role}`);
        }
      }
      assert.equal((await ClinicListing.findById(listings.sunrise._id).lean()).status, "closed");
    });

    test("list: counts, duplicates, pagination", async () => {
      await seed();
      const admin = await staff("admin");
      const page1 = await call("GET", "/api/admin/clinic-listings?page=1&limit=10", { token: admin });
      assert.equal(page1.status, 200);
      assert.equal(page1.body.total, 5);
      assert.deepEqual(page1.body.counts, { all: 5, new: 3, contacted: 1, approved: 0, closed: 1 });
      const heart = page1.body.items.filter((i) => clinicNameKey(i.clinicName) === "city heart centre");
      assert.equal(heart.length, 2);
      assert.ok(heart.every((i) => i.duplicateCount === 2));
      assert.equal(page1.body.items.find((i) => i.clinicName === "Sunrise Family Clinic").duplicateCount, 1);
      assert.deepEqual(Object.keys(page1.body.items[0]).sort().filter((k) => ["internalNote", "address", "zip", "street"].includes(k)), [], "the list carries no detail fields");
      assert.ok(page1.body.items.every((i) => i.phoneCode && i.phone || i.clinicName === "City  Heart Centre"), "the mobile number, with its code");
      assert.ok(page1.body.countries.includes("India") && page1.body.countries.includes("United Kingdom"));

      // 5 listings, 2 per page... the smallest page size is 10, so add more.
      const d = await doctor("Many Clinics");
      for (let i = 0; i < 18; i++) await ClinicListing.create({ ...validateClinicListing({ ...VALID(), clinicName: `Clinic ${String.fromCharCode(65 + i)}` }).data, submittedByDoctorId: d.id });
      const p1 = await call("GET", "/api/admin/clinic-listings?page=1&limit=10", { token: admin });
      const p3 = await call("GET", "/api/admin/clinic-listings?page=3&limit=10", { token: admin });
      assert.equal(p1.body.total, 23);
      assert.equal(p1.body.items.length, 10);
      assert.equal(p3.body.items.length, 3);
      const ids = new Set([...p1.body.items, ...(await call("GET", "/api/admin/clinic-listings?page=2&limit=10", { token: admin })).body.items, ...p3.body.items].map((i) => i._id));
      assert.equal(ids.size, 23, "no listing on two pages");
      // Odd values fall back to safe defaults.
      const odd = await call("GET", "/api/admin/clinic-listings?page=-5&limit=99999", { token: admin });
      assert.equal(odd.body.page, 1);
      assert.equal(odd.body.limit, 20);
    });

    test("list: search and filters", async () => {
      await seed();
      const admin = await staff("admin");
      const names = async (query) => (await call("GET", `/api/admin/clinic-listings?page=1&${query}`, { token: admin })).body.items.map((i) => i.clinicName).sort();
      assert.deepEqual(await names("q=harley"), ["Harley Skin Care"]);
      assert.deepEqual(await names("q=asha"), ["Green Valley Diagnostics"], "contact name");
      assert.deepEqual(await names("q=dup%40x.co"), ["City  Heart Centre"], "email");
      assert.deepEqual(await names("q=priya"), ["Green Valley Diagnostics", "Harley Skin Care"], "doctor name");
      assert.deepEqual(await names("q=.*"), [], "the search is literal text, not a pattern");
      assert.deepEqual(await names("status=contacted"), ["Green Valley Diagnostics"]);
      assert.deepEqual(await names("clinicType=Specialty%20clinic"), ["City Heart Centre"]);
      assert.deepEqual(await names("country=united%20kingdom"), ["Harley Skin Care"]);
      assert.equal((await names("days=30")).length, 4, "the 40-day-old listing is left out");
      const today = new Date().toISOString().slice(0, 10);
      const old = new Date(Date.now() - 40 * 86400000).toISOString().slice(0, 10);
      assert.deepEqual(await names(`from=${old}&to=${old}`), ["Harley Skin Care"]);
      assert.equal((await names(`from=${today}`)).length, 4);
      // The cards count every status within the other filters.
      const counts = (await call("GET", "/api/admin/clinic-listings?page=1&status=new&q=priya", { token: admin })).body.counts;
      assert.deepEqual(counts, { all: 2, new: 0, contacted: 1, approved: 0, closed: 1 });
    });

    test("approve: only an admin can set it; the doctor cannot, and editing keeps it", async () => {
      const { satish, listings } = await seed();
      const id = String(listings.sunrise._id);
      const user = await User.create({ name: "Approving Admin", email: `approve${unique()}@test.co`, password: "x", role: "admin" });
      const session = await Session.create({ userId: String(user._id), role: "admin", expiresAt: new Date(Date.now() + 3600e3) });
      const admin = signAccessToken(user, session._id);

      // The doctor's own endpoints ignore a status, on submit and on edit; the admin endpoint refuses a doctor.
      const made = await submit(satish, { ...VALID(), clinicName: "Approve Me Not", status: "approved" });
      assert.equal(made.body.listing.status, "new");
      const tried = await call("PUT", `/api/doctor/clinic-listing/${id}`, { token: satish.token, body: { ...VALID(), clinicName: "Sunrise Family Clinic", status: "approved" } });
      assert.equal(tried.status, 200, tried.text);
      assert.equal(tried.body.listing.status, "new");
      assert.ok([401, 403].includes((await call("PATCH", `/api/admin/clinic-listings/${id}`, { token: satish.token, body: { status: "approved" } })).status));
      assert.equal((await ClinicListing.findById(id).lean()).status, "new");

      const before = Date.now();
      const res = await call("PATCH", `/api/admin/clinic-listings/${id}`, { token: admin, body: { status: "approved" } });
      assert.equal(res.status, 200, res.text);
      const stored = await ClinicListing.findById(id).lean();
      assert.equal(stored.status, "approved");
      assert.ok(stored.statusUpdatedAt.getTime() >= before);
      assert.equal(String(stored.statusUpdatedBy), String(user._id));
      const list = await call("GET", "/api/admin/clinic-listings?page=1&status=approved", { token: admin });
      assert.deepEqual(list.body.items.map((i) => i._id), [id]);
      assert.equal(list.body.counts.approved, 1);

      const edited = await call("PUT", `/api/doctor/clinic-listing/${id}`, { token: satish.token, body: { ...VALID(), clinicName: "Sunrise Family Clinic", city: "Pune", status: "new" } });
      assert.equal(edited.status, 200, edited.text);
      assert.equal(edited.body.listing.status, "approved");
      assert.equal("internalNote" in edited.body.listing, false);
      const kept = await ClinicListing.findById(id).lean();
      assert.equal(kept.status, "approved");
      assert.equal(kept.statusUpdatedAt.getTime(), stored.statusUpdatedAt.getTime());
      assert.ok(kept.doctorUpdatedAt > stored.doctorUpdatedAt);
    });

    test("list without ?page keeps the earlier answer (an array)", async () => {
      await seed();
      const res = await call("GET", "/api/admin/clinic-listings", { token: await staff("admin") });
      assert.ok(Array.isArray(res.body));
      assert.equal(res.body.length, 5);
      assert.ok(res.body[0].submittedByDoctorId.name);
    });

    test("detail: the listing with the submitting doctor's enrollment; 404 for unknown ids", async () => {
      const { satish, listings } = await seed();
      const admin = await staff("admin");
      const res = await call("GET", `/api/admin/clinic-listings/${listings.heart._id}`, { token: admin });
      assert.equal(res.status, 200);
      assert.equal(res.body.listing.clinicName, "City Heart Centre");
      assert.equal(res.body.listing.duplicateCount, 2);
      assert.equal(res.body.enrollment._id, satish.enrollmentId);
      assert.equal(res.body.enrollment.specialization, "Cardiology");
      assert.equal(res.body.listing.submittedByDoctorId.name, "Satish Dalvi");
      assert.equal((await call("GET", `/api/admin/clinic-listings/${new mongoose.Types.ObjectId()}`, { token: admin })).status, 404);
      assert.equal((await call("GET", "/api/admin/clinic-listings/nope", { token: admin })).status, 404);
    });

    test("status and note: saved with who and when; bad values refused", async () => {
      const { listings } = await seed();
      const admin = await staff("admin");
      const url = `/api/admin/clinic-listings/${listings.sunrise._id}`;
      const ok = await call("PATCH", url, { token: admin, body: { status: "contacted", internalNote: "  Called on 10 Dec  " } });
      assert.equal(ok.status, 200, ok.text);
      assert.equal(ok.body.listing.status, "contacted");
      assert.equal(ok.body.listing.internalNote, "Called on 10 Dec");
      assert.equal(ok.body.listing.statusUpdatedBy.name, "admin person");
      assert.ok(ok.body.listing.statusUpdatedAt);
      for (const body of [{ status: "rejected" }, { internalNote: "x".repeat(1001) }, { internalNote: 5 }, {}]) {
        assert.equal((await call("PATCH", url, { token: admin, body })).status, 400, JSON.stringify(body).slice(0, 40));
      }
      // The doctor's own fields are untouched by an admin save.
      const stored = await ClinicListing.findById(listings.sunrise._id).lean();
      assert.equal(stored.clinicName, "Sunrise Family Clinic");
      assert.equal((await call("PATCH", `/api/admin/clinic-listings/${new mongoose.Types.ObjectId()}`, { token: admin, body: { status: "new" } })).status, 404);
    });

    test("export: CSV of the filtered list, with the spreadsheet formula guard", async () => {
      const { priya } = await seed();
      await ClinicListing.collection.insertOne({
        clinicName: "=HYPERLINK(\"x\")", contactPerson: "+cmd", email: "a@b.co", phone: "1", country: "India", city: "Pune", address: "A, \"quoted\"",
        services: "GP", submittedByDoctorId: new mongoose.Types.ObjectId(priya.id), status: "new", createdAt: new Date(), updatedAt: new Date(),
      });
      const res = await call("GET", "/api/admin/clinic-listings/export.csv?status=new", { token: await staff("admin") });
      assert.equal(res.status, 200);
      assert.match(res.headers.get("content-type"), /text\/csv/);
      const lines = res.text.replace(/^﻿/, "").trim().split("\r\n");
      assert.equal(lines.length, 1 + 4, "header and the four New listings");
      assert.ok(res.text.includes("'=HYPERLINK"));
      assert.ok(res.text.includes("'+cmd"));
      assert.ok(res.text.includes('"A, ""quoted"""'));
    });
  });
});
