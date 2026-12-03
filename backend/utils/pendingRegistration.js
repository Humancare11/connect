// utils/pendingRegistration.js
//
// Records of patient signups that have started but not finished (models/PendingRegistration.js),
// for the admin "Incomplete Profiles" page.
//
// Every write here is best-effort: it logs and returns false on any error and never throws,
// so a signup can never fail because of it. No password is ever stored.
const PendingRegistration = require("../models/PendingRegistration");
const User = require("../models/User");
const { getIp } = require("./activityLogger");
const { detectRegistrationClient } = require("./clientInfo");

const NAME_MAX = 100;

const cleanEmail = (email) => String(email ?? "").toLowerCase().trim();
const text = (value, max = NAME_MAX) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// Where and how this attempt came in; overwritten on every attempt.
const clientFields = (req) => ({
  registrationIp: getIp(req) || "",
  ...detectRegistrationClient(req),
});

// Inserts or updates the record for `email`. `buildSet(existing)` returns the fields to
// $set, given the current record (or null). Two requests for a new email at once can both
// try to insert; the unique index rejects one, which is then retried once as an update.
async function upsertPending(email, buildSet) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await PendingRegistration.findOne({ email }).lean();
    const set = { ...buildSet(existing), lastAttemptAt: new Date() };
    try {
      await PendingRegistration.updateOne(
        { email },
        { $set: set, $inc: { attemptCount: 1 } },
        { upsert: true }
      );
      return;
    } catch (err) {
      if (err?.code === 11000 && attempt === 0) continue;
      throw err;
    }
  }
}

// An account already exists for this email: nothing is pending, so nothing is written.
const hasAccount = async (email) => Boolean(await User.exists({ email }));

// Email signup, form submitted, OTP not yet verified. Signing up again with the same email
// replaces every field with what was sent this time (a field not sent becomes "").
// `fields`: { email, name, mobile, country, state, city }.
async function savePendingEmailRegistration(req, fields = {}) {
  try {
    const email = cleanEmail(fields.email);
    if (!email) return false;
    if (await hasAccount(email)) return false;

    await upsertPending(email, () => ({
      signupMethod: "email",
      pendingStep: "otp",
      name: text(fields.name),
      mobile: text(fields.mobile, 32),
      country: text(fields.country),
      state: text(fields.state),
      city: text(fields.city),
      googleId: "",
      ...clientFields(req),
    }));
    return true;
  } catch (err) {
    console.error("[pending-registration] could not save email signup (non-fatal):", err.message);
    return false;
  }
}

// Google sign-in by someone with no account yet, completion form not yet sent.
// An existing record (e.g. an earlier email signup) keeps its mobile and location, and its
// name when Google gives none; only the method, the step and the Google ID change.
// `fields`: { email, googleId, profileName (as Google gave it, may be ""), fallbackName }.
async function savePendingGoogleRegistration(req, fields = {}) {
  try {
    const email = cleanEmail(fields.email);
    if (!email) return false;
    if (await hasAccount(email)) return false;

    const googleName = text(fields.profileName);
    await upsertPending(email, (existing) => ({
      signupMethod: "google",
      pendingStep: "profile",
      googleId: text(fields.googleId, 128),
      name: googleName || existing?.name || text(fields.fallbackName),
      ...clientFields(req),
    }));
    return true;
  } catch (err) {
    console.error("[pending-registration] could not save Google signup (non-fatal):", err.message);
    return false;
  }
}

// The account for this email now exists: the signup is no longer pending.
async function clearPendingRegistration(email) {
  try {
    const clean = cleanEmail(email);
    if (!clean) return false;
    await PendingRegistration.deleteOne({ email: clean });
    return true;
  } catch (err) {
    console.error("[pending-registration] could not delete pending signup (non-fatal):", err.message);
    return false;
  }
}

// The admin API shape of one record. `alreadyRegistered`: an account with this email exists
// (the record outlived the signup, e.g. its delete failed); the admin can delete it.
function toAdminRow(doc, alreadyRegistered = false) {
  return {
    _id: String(doc._id),
    name: doc.name || "",
    email: doc.email,
    mobile: doc.mobile || "",
    signupMethod: doc.signupMethod,
    pendingStep: doc.pendingStep,
    // Google has verified the address; an email signup has not proved it yet.
    emailVerified: doc.signupMethod === "google",
    country: doc.country || "",
    state: doc.state || "",
    city: doc.city || "",
    registrationIp: doc.registrationIp || "",
    registrationPlatform: doc.registrationPlatform || "",
    registrationSubType: doc.registrationSubType || "",
    registrationAppVersion: doc.registrationAppVersion || "",
    attemptCount: doc.attemptCount || 0,
    createdAt: doc.createdAt || null,
    lastAttemptAt: doc.lastAttemptAt || null,
    alreadyRegistered: Boolean(alreadyRegistered),
  };
}

module.exports = {
  savePendingEmailRegistration,
  savePendingGoogleRegistration,
  clearPendingRegistration,
  toAdminRow,
};
