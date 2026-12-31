// Turns a verified partner token into a signed-in patient session, and keeps that session alive.
//
// - The patient is a normal `User` (role "user") owned by the partner, found or created by (partner, externalId).
// - The access token is the normal user access token (bound to a `Session`), returned in the JSON body only. No cookies.
// - The refresh token is random, stored only as a SHA-256 hash, rotates on every use, and dies with the 8 h Session.
const crypto = require("crypto");
const User = require("../../models/User");
const Session = require("../../models/Session");
const WhiteLabelTokenUse = require("../../models/WhiteLabelTokenUse");
const WhiteLabelSession = require("../../models/WhiteLabelSession");
const Partner = require("../../models/Partner");
const { signAccessToken, ACCESS_TOKEN_MS, REFRESH_TOKEN_MS } = require("../../middleware/verifyToken");
const { revokeSession } = require("../../utils/tokenRevocation");
const { fail } = require("./errors");
const { getConfig, assertPartnerOpen } = require("./partnerConfig");
const { assertEligible } = require("./eligibilityService");

const INTERNAL_EMAIL_DOMAIN = "wl.humancareconnect.invalid";
const REFRESH_REUSE_GRACE_MS = 10 * 1000;

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
const isDuplicateKey = (err) => err?.code === 11000;

// The login address a white label account is stored under. It is unique per partner customer, is never emailed, and
// cannot be typed into the normal login (there is no password). The real address lives in `contactEmail`.
function internalEmail(externalId, slug) {
  const lower = externalId.toLowerCase();
  // Ids that differ only by case must not collide on the unique email, so a case-sensitive id gets a short suffix.
  const suffix = lower === externalId ? "" : `-${sha256(externalId).slice(0, 6)}`;
  return `${lower}${suffix}.${slug}@${INTERNAL_EMAIL_DOMAIN}`;
}

// Marks the token used. A second use of the same token (any time before it would have expired anyway) is refused.
async function consumeToken(partnerId, jti, expiresAt) {
  try {
    await WhiteLabelTokenUse.create({ partner: partnerId, jti, expiresAt });
  } catch (err) {
    if (isDuplicateKey(err)) throw fail("token_reused", 401);
    throw err;
  }
}

// Finds or creates the patient. Facts the partner sent are kept up to date (the partner is the source of truth for
// them); the user's own country/city are only filled when empty, because they mean "where I am now".
async function upsertPatient({ partner, claims }) {
  const incomingNumber = claims.policy?.number || "";
  const incomingValidTo = claims.policy?.validTo || "";
  const incomingAddress = claims.address || "";
  const policyFacts = {
    policyNumber: incomingNumber,
    policyValidTo: incomingValidTo,
    lastSessionAt: new Date(),
    address: incomingAddress,
  };

  let user = await User.findOne({ partner: partner._id, externalId: claims.externalId });
  if (!user) {
    try {
      user = await User.create({
        name: claims.name,
        email: internalEmail(claims.externalId, partner.slug),
        contactEmail: claims.email,
        password: "",
        role: "user",
        partner: partner._id,
        externalId: claims.externalId,
        mobile: claims.phone,
        dob: claims.dob,
        gender: claims.gender,
        country: claims.country,
        city: claims.city,
        state: claims.state,
        signupMethod: "",
        registrationSubType: "white-label",
        whiteLabel: policyFacts,
      });
      return user;
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      // Two first sessions for the same customer at once: the other one won, so use its account.
      user = await User.findOne({ partner: partner._id, externalId: claims.externalId });
      if (!user) throw err;
    }
  }

  if (user.accountDisabled) throw fail("account_disabled", 403);
  user.name = claims.name;
  user.contactEmail = claims.email;
  if (claims.phone) user.mobile = claims.phone;
  if (claims.dob) user.dob = claims.dob;
  if (claims.gender) user.gender = claims.gender;
  if (!user.country && claims.country) user.country = claims.country;
  if (!user.city && claims.city) user.city = claims.city;
  // The state means "where I am now", so a new session with a state replaces the old one.
  if (claims.state) user.state = claims.state;
  const existingWl = user.whiteLabel || {};
  user.whiteLabel = {
    policyNumber: incomingNumber || existingWl.policyNumber || "",
    policyValidTo: incomingValidTo || existingWl.policyValidTo || "",
    lastSessionAt: new Date(),
    address: incomingAddress || existingWl.address || "",
  };
  await user.save();
  return user;
}

function newRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// The `wl` claim marks this as a white label session (see middleware/blockWhiteLabelSessions.js). Set here and only here.
const whiteLabelAccessToken = (user, sessionId) => signAccessToken(user, sessionId, { wl: true });

const tokenPayload = ({ accessToken, refreshToken }) => ({
  accessToken,
  refreshToken,
  expiresIn: Math.floor(ACCESS_TOKEN_MS / 1000),
});

// Creates the Session, the access token and the refresh record. Returns { user, tokens }.
async function startSession({ partner, claims, sentFields = [] }) {
  const user = await upsertPatient({ partner, claims });
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_MS);
  const session = await Session.create({ userId: String(user._id), role: "user", lastActivityAt: new Date(), expiresAt });
  const refreshToken = newRefreshToken();
  await WhiteLabelSession.create({
    session: session._id,
    user: user._id,
    partner: partner._id,
    sentFields,
    refreshHash: sha256(refreshToken),
    expiresAt,
  });
  return { user, tokens: tokenPayload({ accessToken: whiteLabelAccessToken(user, session._id), refreshToken }) };
}

// The policy can end while a session is open. Checked on every refresh, i.e. at least every 15 minutes:
//   - the validity date the partner sent has passed: ended, the session is revoked;
//   - verifyUrl partners: asked again once the 10 minute cached answer has expired; "inactive" ends the session, while
//     "could not ask" (partner down) answers 503 and leaves the session and its refresh token untouched.
async function assertPolicyStillActive({ user, partner, config }, { now, post }, record) {
  const wl = user.whiteLabel || {};
  try {
    if (wl.policyValidTo && new Date(now).toISOString().slice(0, 10) > wl.policyValidTo) throw fail("policy_inactive", 403);
    if (config.eligibility.mode === "verifyUrl") {
      await assertEligible({ partner, config, claims: { externalId: user.externalId, policy: { number: wl.policyNumber || "" } } }, { now, post });
    }
  } catch (err) {
    if (err.code === "policy_inactive") {
      await revokeSession(record.session, "white_label_policy_inactive");
      await WhiteLabelSession.deleteOne({ _id: record._id });
    }
    throw err;
  }
}

// Rotates the refresh token and issues a new access token. The session keeps its original end time.
// Throws refresh_invalid (unknown, expired, revoked, or the partner/user is no longer allowed), or refresh_in_progress
// when the previous token is presented again within a few seconds (a retry or two tabs), without revoking anything.
async function refreshSession(refreshToken, { now = Date.now(), post } = {}) {
  if (typeof refreshToken !== "string" || refreshToken.length < 20 || refreshToken.length > 200) throw fail("refresh_invalid", 401);
  const hash = sha256(refreshToken);

  const current = await WhiteLabelSession.findOne({ refreshHash: hash });
  if (!current) {
    const replayed = await WhiteLabelSession.findOne({ prevRefreshHash: hash });
    if (replayed) {
      if (replayed.rotatedAt && Date.now() - replayed.rotatedAt.getTime() <= REFRESH_REUSE_GRACE_MS) {
        throw fail("refresh_in_progress", 409);
      }
      // An old token came back after the session moved on: it was copied. End the whole session.
      await revokeSession(replayed.session, "white_label_refresh_reuse");
      await WhiteLabelSession.deleteOne({ _id: replayed._id });
    }
    throw fail("refresh_invalid", 401);
  }

  const [session, user, partner] = await Promise.all([
    Session.findById(current.session),
    User.findById(current.user),
    Partner.findById(current.partner),
  ]);
  if (!session || session.revokedAt || session.expiresAt <= new Date() || !user || user.accountDisabled) {
    throw fail("refresh_invalid", 401);
  }
  let config;
  try {
    config = assertPartnerOpen(partner);
  } catch {
    throw fail("refresh_invalid", 401);
  }
  await assertPolicyStillActive({ user, partner, config }, { now, post }, current);

  const next = newRefreshToken();
  // Conditional on the hash still being current, so two simultaneous refreshes cannot both succeed.
  const rotated = await WhiteLabelSession.findOneAndUpdate(
    { _id: current._id, refreshHash: hash },
    { $set: { refreshHash: sha256(next), prevRefreshHash: hash, rotatedAt: new Date() } }
  );
  if (!rotated) throw fail("refresh_in_progress", 409);

  return { user, partner, tokens: tokenPayload({ accessToken: whiteLabelAccessToken(user, session._id), refreshToken: next }) };
}

// Ends the session (the page's "close"/sign-out). Idempotent: an unknown or already-ended token is fine.
async function endSession(refreshToken) {
  if (typeof refreshToken !== "string" || !refreshToken) return;
  const record = await WhiteLabelSession.findOne({ $or: [{ refreshHash: sha256(refreshToken) }, { prevRefreshHash: sha256(refreshToken) }] });
  if (!record) return;
  await revokeSession(record.session, "white_label_logout");
  await WhiteLabelSession.deleteOne({ _id: record._id });
}

module.exports = {
  internalEmail,
  consumeToken,
  upsertPatient,
  startSession,
  refreshSession,
  endSession,
  getConfig,
};
