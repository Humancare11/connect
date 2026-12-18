const bcrypt = require("bcryptjs");
const WhiteLabelCompanyUser = require("../../models/WhiteLabelCompanyUser");
const Partner = require("../../models/Partner");
const { isWhiteLabelPartner } = require("../whiteLabel/partnerConfig");
const { assertPasswordAllowed, rememberPassword } = require("../../utils/passwordPolicy");
const { sha256, issueOneTimeToken, clearOneTimeToken, tokenIsUsable } = require("./tokenService");
const sessions = require("./sessionService");
const { sendSetPasswordEmail } = require("./mailService");
const { audit } = require("./audit");

const USER_TYPE = "white-label-company";
const MAX_FAILURES = 5;
const LOCK_BASE_MS = 15 * 60 * 1000;
// A real hash, compared when the email is unknown so both paths cost the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-" + Date.now(), 10);

const normEmail = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");

function partnerAllows(partner) {
  return !!partner && partner.status === "active" && isWhiteLabelPartner(partner);
}

async function loadPartner(id) {
  return Partner.findById(id).select("status kind whiteLabel companyName").lean();
}

// Returns { user, session, access, refresh } or { error } (always the same public message for the caller).
async function login({ email, password, ctx }) {
  const e = normEmail(email);
  const user = e && typeof password === "string" ? await WhiteLabelCompanyUser.findOne({ email: e }) : null;
  const ok = await bcrypt.compare(typeof password === "string" ? password : "", user?.passwordHash || DUMMY_HASH);
  const locked = !!(user?.lockedUntil && user.lockedUntil.getTime() > Date.now());
  if (!user || locked) {
    await audit(user ? "login_locked" : "login_unknown", { user, partner: user?.partner, ip: ctx.ip, requestId: ctx.requestId });
    return { error: "invalid" };
  }
  if (!ok || !user.passwordHash || user.status !== "active") {
    if (!ok && user.status === "active") {
      user.failedLogins += 1;
      if (user.failedLogins >= MAX_FAILURES) {
        user.lockCount += 1;
        user.lockedUntil = new Date(Date.now() + LOCK_BASE_MS * Math.min(user.lockCount, 8));
        user.failedLogins = 0;
        await audit("account_locked", { user, partner: user.partner, ip: ctx.ip, requestId: ctx.requestId });
      }
      await user.save();
    }
    await audit(ok ? `login_refused_${user.status}` : "login_failed", { user, partner: user.partner, ip: ctx.ip, requestId: ctx.requestId });
    return { error: "invalid" };
  }
  const partner = await loadPartner(user.partner);
  if (!partnerAllows(partner)) {
    await audit("login_refused_company", { user, partner: user.partner, ip: ctx.ip, requestId: ctx.requestId });
    return { error: "invalid" };
  }
  user.failedLogins = 0; user.lockedUntil = null; user.lockCount = 0; user.lastLoginAt = new Date();
  await user.save();
  const made = await sessions.createSession(user, ctx);
  await audit("login_ok", { user, partner: user.partner, ip: ctx.ip, requestId: ctx.requestId });
  return { user, partner, ...made };
}

async function refresh({ token, ctx }) {
  if (typeof token !== "string" || !token) return { error: "invalid" };
  const r = await sessions.rotate(token);
  if (r.error) {
    if (r.error === "reuse") await audit("refresh_reuse", { user: r.session.user, partner: r.session.partner, ip: ctx.ip, requestId: ctx.requestId });
    return { error: "invalid" };
  }
  const user = await WhiteLabelCompanyUser.findById(r.session.user);
  const partner = user && (await loadPartner(user.partner));
  if (!user || user.status !== "active" || !partnerAllows(partner)) {
    await sessions.revokeSession(r.session._id, "account_closed");
    return { error: "invalid" };
  }
  return { user, partner, session: r.session, refresh: r.refresh, access: sessions.signAccess(user, r.session) };
}

// Sets the password from a one-time token (invite or reset). The token is consumed atomically.
async function setPassword({ token, password, ctx }) {
  if (typeof token !== "string" || token.length < 20 || token.length > 200 || typeof password !== "string") return { error: "invalid_token" };
  const hash = sha256(token);
  const user = await WhiteLabelCompanyUser.findOne({ tokenHash: hash });
  if (!tokenIsUsable(user)) {
    await audit("set_password_bad_token", { ip: ctx.ip, requestId: ctx.requestId });
    return { error: "invalid_token" };
  }
  if (user.status === "disabled") return { error: "invalid_token" };
  const partner = await loadPartner(user.partner);
  if (!partnerAllows(partner)) return { error: "invalid_token" };
  const check = await assertPasswordAllowed({ userId: user._id, userType: USER_TYPE, password, currentHash: user.passwordHash });
  if (!check.valid) return { error: "weak_password", errors: check.errors };
  const claimed = await WhiteLabelCompanyUser.findOneAndUpdate(
    { _id: user._id, tokenHash: hash, tokenUsedAt: null },
    { $set: { tokenUsedAt: new Date() } }, { new: true }
  );
  if (!claimed) return { error: "invalid_token" };
  const passwordHash = await bcrypt.hash(password, 10);
  claimed.passwordHash = passwordHash;
  claimed.status = "active";
  claimed.passwordChangedAt = new Date();
  claimed.failedLogins = 0; claimed.lockedUntil = null; claimed.lockCount = 0;
  const purpose = claimed.tokenPurpose;
  clearOneTimeToken(claimed);
  await claimed.save();
  await rememberPassword({ userId: claimed._id, userType: USER_TYPE, passwordHash });
  await sessions.revokeUserSessions(claimed._id, "password_set");
  await audit(purpose === "reset" ? "password_reset_done" : "invite_accepted", { user: claimed, partner: claimed.partner, ip: ctx.ip, requestId: ctx.requestId });
  return { ok: true };
}

// Always looks the same to the caller; only a real active user at an open company gets an email.
async function forgot({ email, ctx }) {
  const user = await WhiteLabelCompanyUser.findOne({ email: normEmail(email), status: "active" });
  if (!user) return;
  const partner = await loadPartner(user.partner);
  if (!partnerAllows(partner)) return;
  const token = issueOneTimeToken(user, "reset");
  await user.save();
  await audit("forgot_requested", { user, partner: user.partner, ip: ctx.ip, requestId: ctx.requestId });
  await sendSetPasswordEmail({ user, partnerName: partner.companyName, token, purpose: "reset" });
}

module.exports = { login, refresh, setPassword, forgot, partnerAllows, loadPartner, normEmail, USER_TYPE };
