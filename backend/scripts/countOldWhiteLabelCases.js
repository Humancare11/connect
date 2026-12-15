// READ-ONLY. Prints counts only (no names, no addresses, no ids) of older white label cases and bookings that lack the
// fields the Partner Cases page reads: a linked appointment, the case's ZIP, and the visit's ZIP or address. It never
// writes: it only counts. It prints the database and host first and refuses to run against the production cluster
// (utils/dbGuard.js, PRODUCTION_MONGO_HOSTS in the env file), the same as scripts/classifyPartners.js.
//
//   node scripts/countOldWhiteLabelCases.js
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", process.env.NODE_ENV === "production" ? ".env.production" : process.env.NODE_ENV === "uat" ? ".env.uat" : ".env"),
});

// "Missing" is an absent field, null or an empty string.
const missing = (field) => ({ $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: "" }] });
const PLACE_TYPES = { consultationType: { $in: ["house-call", "in-clinic"] } };

// The count of each kind of gap. `db` is a mongoose connection (or anything with .collection(name).countDocuments).
async function countGaps(db) {
  const cases = db.collection("partnercases");
  const appointments = db.collection("appointments");
  const wlCase = { source: "white-label" };
  const wlVisit = { "billing.type": "partner", ...PLACE_TYPES };
  const [casesTotal, casesNoAppointment, casesNoZip, bookingsTotal, visitsTotal, visitsNoZip, visitsNoAddress, visitsNoZipOrAddress] = await Promise.all([
    cases.countDocuments(wlCase),
    cases.countDocuments({ ...wlCase, ...missing("linkedAppointment") }),
    cases.countDocuments({ ...wlCase, ...missing("location.postalCode") }),
    appointments.countDocuments({ "billing.type": "partner" }),
    appointments.countDocuments(wlVisit),
    appointments.countDocuments({ ...wlVisit, ...missing("visit.zip") }),
    appointments.countDocuments({ ...wlVisit, ...missing("visit.patientAddress") }),
    appointments.countDocuments({ ...wlVisit, $or: [...missing("visit.zip").$or, ...missing("visit.patientAddress").$or] }),
  ]);
  return { casesTotal, casesNoAppointment, casesNoZip, bookingsTotal, visitsTotal, visitsNoZip, visitsNoAddress, visitsNoZipOrAddress };
}

function target(uri) {
  const noQuery = String(uri || "").split("?")[0];
  const dbName = noQuery.slice(noQuery.lastIndexOf("/") + 1) || "(default)";
  const hosts = noQuery.replace(/^mongodb(\+srv)?:\/\//, "").replace(/^.*@/, "").split("/")[0];
  return { db: dbName, hosts };
}

async function main() {
  const { assertNotProductionDb } = require("../utils/dbGuard");
  try {
    assertNotProductionDb({ uri: process.env.MONGO_URI });
  } catch (err) {
    console.error(`STOPPED: ${err.message}`);
    process.exit(1);
  }
  const { db, hosts } = target(process.env.MONGO_URI);
  console.log(`database: ${db}`);
  console.log(`host:     ${hosts}`);
  console.log("mode:     READ ONLY (counts only, nothing is written)\n");

  const mongoose = require("mongoose");
  await mongoose.connect(process.env.MONGO_URI);
  const n = await countGaps(mongoose.connection);
  console.log(`white label cases:                                   ${n.casesTotal}`);
  console.log(`  without a linked appointment:                      ${n.casesNoAppointment}`);
  console.log(`  without a ZIP (location.postalCode):               ${n.casesNoZip}`);
  console.log(`white label bookings (appointments):                 ${n.bookingsTotal}`);
  console.log(`  house call and clinic visit bookings:              ${n.visitsTotal}`);
  console.log(`    without visit.zip:                               ${n.visitsNoZip}`);
  console.log(`    without visit.patientAddress:                    ${n.visitsNoAddress}`);
  console.log(`    without visit.zip or without visit.patientAddress: ${n.visitsNoZipOrAddress}`);
  console.log("\nCounts only. Nothing was written.");
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { countGaps };
