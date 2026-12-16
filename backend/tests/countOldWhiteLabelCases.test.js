// The read-only count script: its counts are right on an in-memory database, and the script has no write calls.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { countGaps } = require("../scripts/countOldWhiteLabelCases");

describe("countOldWhiteLabelCases", () => {
  let mongod;
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });
  after(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  test("counts the gaps and nothing else", async () => {
    const oid = () => new mongoose.Types.ObjectId();
    const c = mongoose.connection;
    await c.collection("partnercases").insertMany([
      { source: "white-label", linkedAppointment: oid(), location: { postalCode: "560038" } },
      { source: "white-label", location: { postalCode: "" } }, // no appointment, empty ZIP
      { source: "white-label", linkedAppointment: null, location: {} }, // no appointment, no ZIP
      { serviceType: "teleconsultation" }, // a Partner Dashboard case: not counted
    ]);
    const partner = { billing: { type: "partner" } };
    await c.collection("appointments").insertMany([
      { ...partner, consultationType: "video" },
      { ...partner, consultationType: "house-call", visit: { zip: "560038", patientAddress: "x" } },
      { ...partner, consultationType: "house-call", visit: { zip: "560038" } }, // no address
      { ...partner, consultationType: "in-clinic", visit: { patientAddress: "y" } }, // no ZIP
      { ...partner, consultationType: "in-clinic" }, // no visit at all
      { consultationType: "house-call" }, // not a white label booking: not counted
    ]);
    assert.deepEqual(await countGaps(c), {
      casesTotal: 3,
      casesNoAppointment: 2,
      casesNoZip: 2,
      bookingsTotal: 5,
      visitsTotal: 4,
      visitsNoZip: 2,
      visitsNoAddress: 2,
      visitsNoZipOrAddress: 3,
    });
  });

  test("the script never writes", () => {
    const source = fs.readFileSync(path.join(__dirname, "..", "scripts", "countOldWhiteLabelCases.js"), "utf8");
    for (const call of ["insert", "update", "delete", "remove", "drop", "save(", "create(", "bulkWrite", "replaceOne", "findOneAnd"]) {
      assert.ok(!new RegExp(`\\.${call.replace("(", "\\(")}`, "i").test(source.replace(/\/\/.*$/gm, "")), `no ${call}`);
    }
    assert.match(source, /assertNotProductionDb/);
  });
});
