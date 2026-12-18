// Gives the people who used the OLD partner login of a white label company a login on the new white label company
// dashboard. DRY RUN by default: it prints the database and host, lists what it would create, and writes nothing.
//
//   node scripts/migrateWhiteLabelPartnerLogins.js            dry run
//   node scripts/migrateWhiteLabelPartnerLogins.js --apply    creates the invited dashboard users listed (review the dry run first)
//
// What it does and never does:
//   - for each old account (role "partner") of a white label company, it plans one dashboard user: same name and email,
//     status "invited", NO password. The old password hash is never read into the plan or copied.
//   - the old account is never changed, disabled or deleted (the old partner portal already refuses white label companies).
//   - it sends no email. After --apply, use Super Admin > White Label > the company > Dashboard users > "Resend invite".
//   - it skips an email that already has a dashboard login (anywhere), and stops at 10 users per company.
//   - refuses to run against the production cluster (utils/dbGuard.js, PRODUCTION_MONGO_HOSTS in the env file).
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", process.env.NODE_ENV === "production" ? ".env.production" : process.env.NODE_ENV === "uat" ? ".env.uat" : ".env"),
});

const MAX_USERS = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Pure: decides what to do for each old account. `existingEmails` are all dashboard-user emails already in the database;
// `countByPartner` is how many dashboard users each company already has. Returns [{ ...account, action, reason }].
function plan(accounts, existingEmails, countByPartner = {}) {
  const taken = new Set(existingEmails.map((e) => String(e).toLowerCase()));
  const counts = { ...countByPartner };
  return accounts.map((a) => {
    const email = String(a.email || "").trim().toLowerCase();
    const base = { partner: String(a.partner), partnerName: a.partnerName, name: String(a.name || "").trim() || email, email };
    if (!EMAIL_RE.test(email)) return { ...base, action: "skip", reason: "no valid email address" };
    if (taken.has(email)) return { ...base, action: "skip", reason: "this email already has a dashboard login" };
    if ((counts[base.partner] || 0) >= MAX_USERS) return { ...base, action: "skip", reason: `company already has ${MAX_USERS} users` };
    taken.add(email);
    counts[base.partner] = (counts[base.partner] || 0) + 1;
    return { ...base, action: "create", reason: "" };
  });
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
  console.log(apply ? "mode:     APPLY (creates invited dashboard users)" : "mode:     DRY RUN (nothing is written)");

  const mongoose = require("mongoose");
  await mongoose.connect(process.env.MONGO_URI);
  const partnersCol = mongoose.connection.collection("partners");
  const usersCol = mongoose.connection.collection("users");
  const dashCol = mongoose.connection.collection("whitelabelcompanyusers");

  // White label companies: kind "white-label", or no kind and a whiteLabel object (same rule as isWhiteLabelPartner).
  const companies = await partnersCol.find({ $or: [{ kind: "white-label" }, { kind: { $in: [null] }, whiteLabel: { $ne: null } }] }, { projection: { companyName: 1, partnerCode: 1 } }).toArray();
  const byId = Object.fromEntries(companies.map((c) => [String(c._id), c]));
  // Projection leaves the password out: it is never read.
  const old = await usersCol.find({ role: "partner", partner: { $in: companies.map((c) => c._id) } }, { projection: { name: 1, email: 1, partner: 1 } }).sort({ createdAt: 1 }).toArray();
  const existing = await dashCol.find({}, { projection: { email: 1, partner: 1 } }).toArray();
  const countByPartner = {};
  for (const e of existing) countByPartner[String(e.partner)] = (countByPartner[String(e.partner)] || 0) + 1;

  const rows = plan(old.map((u) => ({ ...u, partnerName: byId[String(u.partner)]?.companyName })), existing.map((e) => e.email), countByPartner);
  console.log(`\n${companies.length} white label company(ies), ${old.length} old partner login(s):\n`);
  for (const r of rows) {
    console.log(`- ${r.partnerName}: ${r.email} (${r.name})  ->  ${r.action === "create" ? "WOULD CREATE invited dashboard user" : `skip: ${r.reason}`}`);
  }
  const todo = rows.filter((r) => r.action === "create");
  console.log(`\nwould create: ${todo.length}; skipped: ${rows.length - todo.length}. Old accounts are not changed. No passwords are copied. No email is sent.`);

  if (!apply) {
    console.log("Dry run only. Nothing was written. Review the list, then run again with --apply.");
  } else {
    const now = new Date();
    let made = 0;
    for (const r of todo) {
      try {
        await dashCol.insertOne({ partner: new mongoose.Types.ObjectId(r.partner), name: r.name.slice(0, 120), email: r.email, passwordHash: "", status: "invited", failedLogins: 0, lockCount: 0, lockedUntil: null, lastLoginAt: null, passwordChangedAt: null, tokenPurpose: null, tokenExpiresAt: null, tokenUsedAt: null, createdAt: now, updatedAt: now, __v: 0 });
        made += 1;
      } catch (err) {
        console.log(`  could not create ${r.email}: ${err.code === 11000 ? "email already exists" : err.message}`);
      }
    }
    console.log(`Applied: ${made} dashboard user(s) created. Use "Resend invite" in Super Admin to email each one.`);
  }
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { plan, MAX_USERS };
