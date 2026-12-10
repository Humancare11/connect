const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const adminDoctorExport = require("../routes/adminDoctorExport");
const { superAdminOnly } = require("../middleware/verifyToken");

describe("admin doctor export", () => {
  let mongod, server, base;

  // Stands in for verifyAdminToken: no header = unauthenticated. The REAL superAdminOnly runs after it.
  const fakeAuth = (req, res, next) => {
    const role = req.headers["x-test-role"];
    if (!role) return res.status(401).json({ msg: "No token provided." });
    req.user = { id: "admin1", role };
    next();
  };

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([Doctor.init(), Enrollment.init()]);
    const app = express();
    app.use("/api/admin/doctors", adminDoctorExport.create({ guard: [fakeAuth, superAdminOnly] }));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}/api/admin/doctors/export`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await Promise.all([Doctor.deleteMany({}), Enrollment.deleteMany({})]);
    const mk = async (name, createdAt, enroll, extra = {}) => {
      const d = await Doctor.create({ name, email: `${name.toLowerCase()}@x.co`, password: "SecretPw1!", googleId: "g-secret", ...extra });
      await Doctor.collection.updateOne({ _id: d._id }, { $set: { createdAt } });
      if (enroll) {
        await Enrollment.create({
          doctorId: d._id, email: `${name.toLowerCase()}@x.co`, firstName: name, surname: "Doc",
          countryCode: "+91", phoneNumber: "9876543210", state: "KL", country: "IN",
          accountNumber: "ACCT-SECRET", paypalId: "paypal-secret", payoutEmail: "pay@secret.co", ...enroll,
        });
      }
      return d;
    };
    await mk("Old", new Date("2026-01-01"), { approvalStatus: "approved", state: "Kerala", country: "India", specialization: "Dermatology" });
    await mk("Newest", new Date("2026-03-01"), { approvalStatus: "approved", specialization: "Cardiology" });
    await mk("Pending", new Date("2026-02-01"), { approvalStatus: "pending" });
    await mk("Disabled", new Date("2026-02-15"), { approvalStatus: "approved" }, { accountDisabled: true });
    await mk("Fresh", new Date("2026-02-20"), null);
  });

  const get = (qs, role = "superadmin") =>
    fetch(`${base}${qs}`, { headers: role ? { "x-test-role": role } : {} });

  async function sheet(res) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await res.arrayBuffer()));
    const ws = wb.worksheets[0];
    const rows = [];
    ws.eachRow((row) => rows.push(row.values.slice(1)));
    return { headers: rows[0], data: rows.slice(1) };
  }

  test("superadmin downloads all 3 variants as xlsx with dated filenames", async () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const [qs, name] of [
      ["?type=all&fields=full", `all_doctors_${today}.xlsx`],
      ["?type=active&fields=full", `active_doctors_full_${today}.xlsx`],
      ["?type=active&fields=basic", `active_doctors_basic_${today}.xlsx`],
    ]) {
      const res = await get(qs);
      assert.equal(res.status, 200, qs);
      assert.match(res.headers.get("content-type"), /spreadsheetml/);
      assert.ok(res.headers.get("content-disposition").includes(name), qs);
      const { data } = await sheet(res);
      assert.ok(data.length > 0);
    }
  });

  test("non-superadmin roles get 403, unauthenticated gets 401", async () => {
    for (const role of ["admin", "paymentadmin", "employeeadmin", "doctor", "user", "partner"]) {
      assert.equal((await get("?type=all&fields=full", role)).status, 403, role);
    }
    assert.equal((await get("?type=all&fields=full", null)).status, 401);
  });

  test("invalid params are rejected", async () => {
    for (const qs of ["", "?type=all", "?type=x&fields=full", "?type=active&fields=x", "?type=all&fields=basic"]) {
      assert.equal((await get(qs)).status, 400, qs);
    }
  });

  test("all export includes every account, newest first, with Enrollment Status", async () => {
    const { headers, data } = await sheet(await get("?type=all&fields=full"));
    const name = headers.indexOf("Name");
    const status = headers.indexOf("Enrollment Status");
    assert.deepEqual(data.map((r) => r[name]), ["Newest Doc", "Fresh", "Disabled Doc", "Pending Doc", "Old Doc"]);
    const byName = Object.fromEntries(data.map((r) => [r[name], r[status]]));
    assert.equal(byName.Fresh, "Not started");
    assert.equal(byName["Pending Doc"], "Pending");
    assert.equal(byName["Old Doc"], "Approved");
    const phone = headers.indexOf("Phone Number");
    // A leading + is quoted so a spreadsheet never reads the cell as a formula.
    assert.equal(data[0][phone], "'+91 9876543210");
  });

  test("cells that look like formulas are quoted", async () => {
    const d = await Doctor.create({ name: "Formula", email: "formula@x.co", password: "x" });
    await Enrollment.create({ doctorId: d._id, firstName: "=HYPERLINK(1)", city: "@cmd", address: "-2+3", zip: "12345" });
    const { headers, data } = await sheet(await get("?type=all&fields=full"));
    const row = data.find((r) => r[headers.indexOf("Email")] === "formula@x.co");
    assert.equal(row[headers.indexOf("Name")], "'=HYPERLINK(1)");
    assert.equal(row[headers.indexOf("City")], "'@cmd");
    assert.equal(row[headers.indexOf("Address")], "'-2+3");
    assert.equal(row[headers.indexOf("Zip")], "12345");
  });

  test("active export excludes pending, disabled and not-started doctors", async () => {
    const { headers, data } = await sheet(await get("?type=active&fields=full"));
    assert.deepEqual(data.map((r) => r[headers.indexOf("Name")]), ["Newest Doc", "Old Doc"]);
  });

  test("basic export has exactly the 6 columns, with full country and state names and Specialization last", async () => {
    const { headers, data } = await sheet(await get("?type=active&fields=basic"));
    assert.deepEqual(headers, ["Name", "Phone Number", "Email", "Country", "State", "Specialization"]);
    assert.ok(data.every((r) => r.length === 6));
    // "Newest" is stored as legacy codes IN / KL; "Old" as full names.
    assert.deepEqual(data[0], ["Newest Doc", "'+91 9876543210", "newest@x.co", "India", "Kerala", "Cardiology"]);
    assert.deepEqual(data[1].slice(3), ["India", "Kerala", "Dermatology"]);
  });

  test("Specialization is exported as stored (plain text) in basic and full; blank when not set; Sub-specialization stays out of basic", async () => {
    const mk = (name, extra) =>
      Doctor.create({ name, email: `${name.toLowerCase()}@spec.co`, password: "x" }).then((d) =>
        Enrollment.create({ doctorId: d._id, firstName: name, surname: "Spec", approvalStatus: "approved", ...extra }));
    await mk("Custom", { specialization: "Sports Medicine", subSpecialization: "Knee" });
    await mk("Blank", {});
    for (const qs of ["?type=active&fields=basic", "?type=active&fields=full", "?type=all&fields=full"]) {
      const { headers, data } = await sheet(await get(qs));
      const n = headers.indexOf("Name"), s = headers.indexOf("Specialization");
      assert.ok(s >= 0, `${qs} has a Specialization column`);
      const by = Object.fromEntries(data.map((r) => [r[n], r[s]]));
      assert.equal(by["Custom Spec"], "Sports Medicine", qs);
      assert.equal(by["Newest Doc"], "Cardiology", qs);
      assert.ok(by["Blank Spec"] == null || by["Blank Spec"] === "", qs);
      if (qs.includes("basic")) assert.equal(headers.includes("Sub-specialization"), false);
      else assert.equal(headers.includes("Sub-specialization"), true);
    }
    const basic = await sheet(await get("?type=active&fields=basic"));
    assert.equal(basic.headers[basic.headers.length - 1], "Specialization", "last column");
  });

  test("state codes resolve per country, names are kept, unknown values fall back to the original", async () => {
    const mk = (name, country, state) =>
      Doctor.create({ name, email: `${name.toLowerCase()}@loc.co`, password: "x" }).then((d) =>
        Enrollment.create({ doctorId: d._id, firstName: name, surname: "Loc", approvalStatus: "approved", country, state }));
    await mk("Au", "AU", "WA");
    await mk("Us", "US", "WA");
    await mk("Mh", "India", "MH");
    await mk("Nsw", "au", "nsw");
    await mk("Bad", "ZZ", "QQ");
    await mk("Badstate", "IN", "Nowhere");
    await mk("Blank", "", "");
    for (const qs of ["?type=active&fields=basic", "?type=active&fields=full", "?type=all&fields=full"]) {
      const { headers, data } = await sheet(await get(qs));
      const c = headers.indexOf("Country"), s = headers.indexOf("State"), n = headers.indexOf("Name");
      const by = Object.fromEntries(data.map((r) => [r[n], [r[c], r[s]]]));
      assert.deepEqual(by["Au Loc"], ["Australia", "Western Australia"], qs);
      assert.deepEqual(by["Us Loc"], ["United States", "Washington"], qs);
      assert.deepEqual(by["Mh Loc"], ["India", "Maharashtra"], qs);
      assert.deepEqual(by["Nsw Loc"], ["Australia", "New South Wales"], qs);
      assert.deepEqual(by["Bad Loc"], ["ZZ", "QQ"], qs);
      assert.deepEqual(by["Badstate Loc"], ["India", "Nowhere"], qs);
      assert.ok(by["Blank Loc"].every((v) => v == null || v === ""), qs);
    }
  });

  test("no sensitive data appears in any export", async () => {
    const banned = ["secret", "SecretPw1", "$2a$", "$2b$", "password", "token", "ACCT-", "paypal", "ifsc"];
    for (const qs of ["?type=all&fields=full", "?type=active&fields=full", "?type=active&fields=basic"]) {
      const { headers, data } = await sheet(await get(qs));
      const text = JSON.stringify([headers, data]).toLowerCase();
      for (const word of banned) assert.ok(!text.includes(word.toLowerCase()), `${qs} leaked "${word}"`);
    }
  });
});

// The same endpoint through the REAL admin router (real verifyAdminToken + superAdminOnly, real route order),
// the way server.js mounts it, with a real signed session cookie/bearer token.
describe("admin doctor export through the real admin router", () => {
  const cors = require("cors");
  const cookieParser = require("cookie-parser");
  const User = require("../models/User");
  const Session = require("../models/Session");
  const { signAccessToken } = require("../middleware/verifyToken");
  let mongod, server, base;

  const tokenFor = async (role) => {
    const user = await User.create({ name: role, email: `${role}@test.co`, password: "x", role });
    const session = await Session.create({ userId: String(user._id), role, expiresAt: new Date(Date.now() + 3600e3) });
    return signAccessToken(user, session._id);
  };

  before(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
    process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy"; // adminController builds a Stripe client on import
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([Doctor.init(), Enrollment.init()]);
    const app = express();
    app.use(cors({ origin: true, credentials: true }));
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/admin", require("../routes/admin"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}/api/admin/doctors/export?type=all&fields=full`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });

  test("a superadmin gets the spreadsheet, not the /doctors/:id handler; filename header is exposed to browsers", async () => {
    const token = await tokenFor("superadmin");
    await Doctor.create({ name: "Dr Real", email: "real@test.co", password: "x" });
    const res = await fetch(base, { headers: { Authorization: `Bearer ${token}`, Origin: "https://uat.example.com" } });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /spreadsheetml/);
    assert.match(res.headers.get("content-disposition"), /attachment; filename="all_doctors_/);
    assert.match(res.headers.get("access-control-expose-headers"), /Content-Disposition/);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await res.arrayBuffer()));
    assert.equal(wb.worksheets[0].rowCount, 2);
  });

  test("a plain admin is refused with 403 and unauthenticated with 401", async () => {
    const admin = await tokenFor("admin");
    assert.equal((await fetch(base, { headers: { Authorization: `Bearer ${admin}` } })).status, 403);
    assert.equal((await fetch(base)).status, 401);
  });
});
