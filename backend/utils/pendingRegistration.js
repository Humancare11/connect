// utils/pendingRegistration.js
//
// Records of patient signups (models/PendingRegistration.js) for the admin
// "Incomplete Profiles" page: live drafts of the register form ("typing"), email signups
// waiting for the OTP ("otp"), Google sign-ins waiting for the profile form ("profile"),
// and signups whose account was created ("completed").
//
// Every write here is best-effort: it logs and returns false on any error and never throws,
// so a signup can never fail because of it. No password is ever stored.
const PendingRegistration = require("../models/PendingRegistration");
const User = require("../models/User");
const { getIp } = require("./activityLogger");
const { detectRegistrationClient } = require("./clientInfo");

const NAME_MAX = 100;
const EMAIL_MAX = 254;
// A draft only starts once the email looks real (the unique email index is the record key).
const DRAFT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// crypto.randomUUID() in the browser: a v4 UUID.
const DRAFT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Steps a live draft may write to. OTP and profile records are never touched by a draft; a
// completed record only when its account no longer exists (checked before every write).
const DRAFT_WRITABLE_STEPS = ["typing", "completed"];

const cleanEmail = (email) => String(email ?? "").toLowerCase().trim();
const text = (value, max = NAME_MAX) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isDraftId = (value) => typeof value === "string" && DRAFT_ID_RE.test(value);
const isDraftEmail = (email) => email.length <= EMAIL_MAX && DRAFT_EMAIL_RE.test(email);

// Where and how this attempt came in; overwritten on every attempt.
const clientFields = (req) => ({
  registrationIp: getIp(req) || "",
  ...detectRegistrationClient(req),
});

// A record that goes back to an earlier step is no longer completed.
const NOT_COMPLETED = { completedAt: null, userId: null };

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

// This browser's draft moved to another email (or was sent): its typing records for other
// emails are stale. Only "typing" records are ever removed here.
async function removeOtherDrafts(draftId, keepEmail) {
  if (!isDraftId(draftId)) return;
  const filter = { draftId, pendingStep: "typing" };
  if (keepEmail) filter.email = { $ne: keepEmail };
  await PendingRegistration.deleteMany(filter);
}

// Email signup, form submitted, OTP not yet verified. Signing up again with the same email
// replaces every field with what was sent this time (a field not sent becomes "").
// `fields`: { email, name, mobile, country, state, city, draftId }. A valid draftId takes over
// this browser's live draft: typing records it left under other emails are removed.
async function savePendingEmailRegistration(req, fields = {}) {
  try {
    const email = cleanEmail(fields.email);
    if (!email) return false;
    if (await hasAccount(email)) return false;

    const draftId = isDraftId(fields.draftId) ? fields.draftId : "";
    await upsertPending(email, (existing) => ({
      signupMethod: "email",
      pendingStep: "otp",
      name: text(fields.name),
      mobile: text(fields.mobile, 32),
      country: text(fields.country),
      state: text(fields.state),
      city: text(fields.city),
      googleId: "",
      draftId: draftId || existing?.draftId || "",
      ...NOT_COMPLETED,
      ...clientFields(req),
    }));
    if (draftId) await removeOtherDrafts(draftId, email);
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
      ...NOT_COMPLETED,
      ...clientFields(req),
    }));
    return true;
  } catch (err) {
    console.error("[pending-registration] could not save Google signup (non-fatal):", err.message);
    return false;
  }
}

// Live draft of the register form, saved while the user types (POST /api/auth/register-draft).
// `fields`: { draftId, email, name, mobile, country, state, city } — anything else (a password)
// is ignored. Returns "saved", "skipped" or "error"; never throws. Rules:
//   - needs a valid draftId and a valid-looking email
//   - an email that has an account: nothing saved (and this browser's typing records go)
//   - only a "typing" record (or a completed one whose account is gone) is written: an "otp"
//     or "profile" record is never changed by a draft, even if the draft arrives late
//   - the record is taken over by this draftId; typing records it left under other emails go
//   - a draft is not a signup attempt: attemptCount and lastAttemptAt are not changed
async function saveRegistrationDraft(req, fields = {}) {
  try {
    const draftId = fields.draftId;
    const email = cleanEmail(fields.email);
    const name = text(fields.name);
    const mobile = text(fields.mobile, 32);
    const country = text(fields.country);
    const state = text(fields.state);
    const city = text(fields.city);

    if (!isDraftId(draftId)) return "skipped";
    if (email && !isDraftEmail(email)) return "skipped";
    if (!email && !name && !mobile) return "skipped";

    // Name/mobile-only draft (before email is entered): keyed by (draftId, pendingStep: "typing", email: "").
    if (!email) {
      let saved = true;
      try {
        await PendingRegistration.updateOne(
          { draftId, pendingStep: "typing", email: "" },
          {
            $set: {
              signupMethod: "email",
              pendingStep: "typing",
              draftId,
              email: "",
              name,
              mobile,
              country,
              state,
              city,
              googleId: "",
              ...NOT_COMPLETED,
              ...clientFields(req),
            },
          },
          { upsert: true }
        );
      } catch (err) {
        if (err?.code !== 11000) throw err;
        saved = false;
      }
      return saved ? "saved" : "skipped";
    }

    const [accountExists, existing] = await Promise.all([
      hasAccount(email),
      PendingRegistration.findOne({ email }).select("pendingStep").lean(),
    ]);
    if (accountExists) {
      await removeOtherDrafts(draftId, null);
      return "skipped";
    }

    // If this browser started a name-only draft (email: "") and no record exists for `email` yet,
    // upgrade that same record in-place so no duplicate is created and the _id/draftId stays intact.
    if (!existing) {
      const upgraded = await PendingRegistration.updateOne(
        { draftId, pendingStep: "typing", email: "" },
        {
          $set: {
            signupMethod: "email",
            pendingStep: "typing",
            draftId,
            email,
            name,
            mobile,
            country,
            state,
            city,
            googleId: "",
            ...NOT_COMPLETED,
            ...clientFields(req),
          },
        }
      );
      if (upgraded?.matchedCount > 0) {
        await removeOtherDrafts(draftId, email);
        return "saved";
      }
    }

    // Only allow overwriting a "completed" record if it was already "completed" with no User
    // account (e.g. admin deleted the account). Otherwise restrict to "typing" so a late
    // draft request can never revert a just-completed registration.
    const writableSteps = existing?.pendingStep === "completed" ? DRAFT_WRITABLE_STEPS : ["typing"];

    let saved = true;
    try {
      // The step condition is part of the filter, so the check and the write are one atomic
      // operation. If a record exists in a protected step (otp/profile/newly-completed), the
      // filter misses, the upsert tries to insert, and the unique email index refuses it (E11000).
      await PendingRegistration.updateOne(
        { email, pendingStep: { $in: writableSteps } },
        {
          $set: {
            signupMethod: "email",
            pendingStep: "typing",
            draftId,
            name,
            mobile,
            country,
            state,
            city,
            googleId: "",
            ...NOT_COMPLETED,
            ...clientFields(req),
          },
        },
        { upsert: true }
      );
    } catch (err) {
      if (err?.code !== 11000) throw err;
      saved = false;
    }

    await removeOtherDrafts(draftId, email);
    return saved ? "saved" : "skipped";
  } catch (err) {
    console.error("[pending-registration] could not save register draft (non-fatal):", err.message);
    return "error";
  }
}

// The account for this email now exists: the record stays, marked completed with the new
// account's id. Only an existing record is updated (nothing is created here).
async function markPendingRegistrationCompleted(email, userId) {
  try {
    const clean = cleanEmail(email);
    if (!clean) return false;
    await PendingRegistration.updateOne(
      { email: clean },
      { $set: { pendingStep: "completed", completedAt: new Date(), userId: userId || null } }
    );
    return true;
  } catch (err) {
    console.error("[pending-registration] could not mark signup completed (non-fatal):", err.message);
    return false;
  }
}

// The admin API shape of one record. `alreadyRegistered`: an account with this email exists
// while the record is not marked completed (e.g. a record from before completed records were
// kept); the admin can delete it.
function toAdminRow(doc, alreadyRegistered = false) {
  const completed = doc.pendingStep === "completed";
  return {
    _id: String(doc._id),
    name: doc.name || "",
    email: doc.email || "",
    mobile: doc.mobile || "",
    signupMethod: doc.signupMethod,
    pendingStep: doc.pendingStep,
    // Google has verified the address; an email signup has not proved it yet (until completed).
    emailVerified: doc.signupMethod === "google" || completed,
    completed,
    completedAt: doc.completedAt || null,
    userId: doc.userId ? String(doc.userId) : null,
    country: doc.country || "",
    state: doc.state || "",
    city: doc.city || "",
    registrationIp: doc.registrationIp || "",
    registrationPlatform: doc.registrationPlatform || "",
    registrationSubType: doc.registrationSubType || "",
    registrationAppVersion: doc.registrationAppVersion || "",
    attemptCount: doc.attemptCount || 0,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
    lastAttemptAt: doc.lastAttemptAt || null,
    alreadyRegistered: Boolean(alreadyRegistered) && !completed,
  };
}

module.exports = {
  savePendingEmailRegistration,
  savePendingGoogleRegistration,
  saveRegistrationDraft,
  markPendingRegistrationCompleted,
  toAdminRow,
  _internals: { isDraftId, isDraftEmail, DRAFT_WRITABLE_STEPS },
};
