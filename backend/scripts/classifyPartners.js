// Sets `kind` on partners saved before the field existed. DRY RUN by default: it prints the database and host, lists every
// partner with the kind it would get, and writes nothing. Nothing is ever demoted, reset or deleted.
//
//   node scripts/classifyPartners.js            dry run
//   node scripts/classifyPartners.js --apply    writes kind on partners that have none (review the dry run first)
//
// Rules (same as isWhiteLabelPartner in services/whiteLabel/partnerConfig.js):
//   already has a kind              -> left as it is
//   no kind, has a whiteLabel object -> "white-label" (even if it was never switched on; flagged REVIEW when it looks unused)
//   no kind, no whiteLabel object    -> "standard"
// Refuses to run against the production cluster (utils/dbGuard.js, PRODUCTION_MONGO_HOSTS in the env file).
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", process.env.NODE_ENV === "production" ? ".env.production" : process.env.NODE_ENV === "uat" ? ".env.uat" : ".env"),
});

// What one partner (a plain object from the collection) would become, and why. Pure: no database access.
function classify(p, { bookings = 0, logins = 0 } = {}) {
  const wl = p.whiteLabel && typeof p.whiteLabel === "object" ? p.whiteLabel : null;
  const keys = Array.isArray(wl?.keys) ? wl.keys.filter((k) => k && k.active).length : 0;
  const hasWebhook = !!wl?.webhook?.url;
  if (p.kind === "white-label" || p.kind === "standard") {
    const odd = p.kind === "standard" && wl ? "standard but has a whiteLabel object: left standard, REVIEW" : "";
    return { current: p.kind, next: p.kind, change: false, note: odd };
  }
  if (wl) {
    const unused = wl.enabled !== true && !keys && !hasWebhook && !bookings;
    const note = unused
      ? "REVIEW: white label object but never switched on, no key, no webhook, no bookings"
      : [wl.enabled === true ? "" : "not switched on", logins ? `${logins} login account(s)` : ""].filter(Boolean).join(", ");
    return { current: "(none)", next: "white-label", change: true, note };
  }
  return { current: "(none)", next: "standard", change: true, note: "" };
}

function target(uri) {
  const noQuery = String(uri || "").split("?")[0];
  const db = noQuery.slice(noQuery.lastIndexOf("/") + 1) || "(default)";
  const hosts = noQuery.replace(/^mongodb(\+srv)?:\/\//, "").replace(/^.*@/, "").split("/")[0];
  return { db, hosts };
}

async function main() {
  const apply = process.argv.includes("--apply");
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
  console.log(apply ? "mode:     APPLY (writes kind on partners that have none)" : "mode:     DRY RUN (nothing is written)");

  const mongoose = require("mongoose");
  await mongoose.connect(process.env.MONGO_URI);
  const partners = mongoose.connection.collection("partners");
  const rows = await partners.find({}, { projection: { companyName: 1, slug: 1, partnerCode: 1, status: 1, kind: 1, whiteLabel: 1 } }).sort({ createdAt: 1 }).toArray();
  const bookingRows = await mongoose.connection.collection("appointments").aggregate([
    { $match: { "billing.type": "partner" } },
    { $group: { _id: "$billing.partner", n: { $sum: 1 } } },
  ]).toArray();
  const loginRows = await mongoose.connection.collection("users").aggregate([
    { $match: { role: "partner" } },
    { $group: { _id: "$partner", n: { $sum: 1 } } },
  ]).toArray();
  const bookingsOf = Object.fromEntries(bookingRows.map((r) => [String(r._id), r.n]));
  const loginsOf = Object.fromEntries(loginRows.map((r) => [String(r._id), r.n]));

  const plan = rows.map((p) => ({ p, ...classify(p, { bookings: bookingsOf[String(p._id)] || 0, logins: loginsOf[String(p._id)] || 0 }) }));
  console.log(`\n${plan.length} partner(s):\n`);
  for (const r of plan) {
    const wl = r.p.whiteLabel;
    const facts = wl ? `wl enabled=${wl.enabled === true} status=${wl.status || "draft"} keys=${(wl.keys || []).filter((k) => k.active).length} webhook=${wl.webhook?.url ? "yes" : "no"}` : "no whiteLabel object";
    console.log(`- ${r.p.partnerCode || "?"}  ${r.p.companyName}  [slug ${r.p.slug}]  status=${r.p.status}  bookings=${bookingsOf[String(r.p._id)] || 0}`);
    console.log(`    ${facts}`);
    console.log(`    kind: ${r.current} -> ${r.next}${r.change ? "" : " (no change)"}${r.note ? `   ${r.note}` : ""}`);
  }
  const todo = plan.filter((r) => r.change);
  console.log(`\nwould set: ${todo.filter((r) => r.next === "white-label").length} white-label, ${todo.filter((r) => r.next === "standard").length} standard; ${plan.length - todo.length} already have a kind.`);

  if (!apply) {
    console.log("Dry run only. Nothing was written. Review the list, then run again with --apply.");
  } else {
    for (const r of todo) {
      // Only where there is still no kind, so a concurrent change is never overwritten.
      await partners.updateOne({ _id: r.p._id, $or: [{ kind: { $exists: false } }, { kind: null }] }, { $set: { kind: r.next } });
    }
    console.log(`Applied: ${todo.length} partner(s) updated.`);
  }
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { classify };
