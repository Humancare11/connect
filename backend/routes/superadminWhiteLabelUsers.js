const express = require("express");
const mongoose = require("mongoose");
const CompanyUser = require("../models/WhiteLabelCompanyUser");
const { issueOneTimeToken } = require("../services/whiteLabelCompany/tokenService");
const { sendSetPasswordEmail } = require("../services/whiteLabelCompany/mailService");
const sessions = require("../services/whiteLabelCompany/sessionService");
const { audit } = require("../services/whiteLabelCompany/audit");
const { getClientIp } = require("../utils/clientIp");

// Super Admin: the people who may sign in to a white label company's read-only dashboard.
// Mounted by routes/superadminWhiteLabel.js at /partners/:id/users, after its Super Admin check and after
// `loadPartner` (a standard company never gets here: 404). No password is ever set or sent by an admin; the
// person chooses it from a one-time link. There is no delete: a user is disabled, and the audit trail stays.
const MAX_USERS = 10;
const router = express.Router({ mergeParams: true });

const fail = (res, status, msg) => res.status(status).json({ msg });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const row = (u) => ({
  id: String(u._id), name: u.name, email: u.email, status: u.status,
  locked: !!(u.lockedUntil && u.lockedUntil > new Date()),
  lastLoginAt: u.lastLoginAt, createdAt: u.createdAt,
});
const actorCtx = (req) => ({ actor: req.user?.id || req.user?._id, ip: getClientIp(req), requestId: "" });

async function loadUser(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.uid)) return fail(res, 404, "User not found.");
  const u = await CompanyUser.findOne({ _id: req.params.uid, partner: req.partner._id });
  if (!u) return fail(res, 404, "User not found.");
  req.companyUser = u;
  next();
}

router.get("/", async (req, res) => {
  const users = await CompanyUser.find({ partner: req.partner._id }).sort({ createdAt: 1 }).lean();
  res.json({ items: users.map(row), max: MAX_USERS });
});

router.post("/", async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!name || name.length > 120) return fail(res, 400, "Enter the person's name.");
    if (!EMAIL_RE.test(email) || email.length > 254) return fail(res, 400, "Enter a valid email address.");
    if ((await CompanyUser.countDocuments({ partner: req.partner._id })) >= MAX_USERS) return fail(res, 400, `A company can have at most ${MAX_USERS} users.`);
    const user = new CompanyUser({ partner: req.partner._id, name, email, status: "invited", createdBy: req.user?.id });
    const token = issueOneTimeToken(user, "invite");
    try { await user.save(); } catch (err) {
      if (err?.code === 11000) return fail(res, 409, "That email address already has a dashboard login.");
      throw err;
    }
    const mail = await sendSetPasswordEmail({ user, partnerName: req.partner.companyName, token, purpose: "invite" });
    await audit("user_created", { ...actorCtx(req), user, partner: req.partner._id });
    res.status(201).json({ user: row(user), emailSent: mail.sent });
  } catch (err) {
    console.error("[whiteLabelUsers] create failed:", err?.name);
    fail(res, 500, "Server error");
  }
});

router.post("/:uid/resend-invite", loadUser, async (req, res) => {
  const u = req.companyUser;
  if (u.status !== "invited") return fail(res, 400, "Only a user who has not set a password yet can be sent a new invite.");
  const token = issueOneTimeToken(u, "invite");
  await u.save();
  const mail = await sendSetPasswordEmail({ user: u, partnerName: req.partner.companyName, token, purpose: "invite" });
  await audit("invite_resent", { ...actorCtx(req), user: u, partner: req.partner._id });
  res.json({ user: row(u), emailSent: mail.sent });
});

router.post("/:uid/reset-password", loadUser, async (req, res) => {
  const u = req.companyUser;
  if (u.status !== "active") return fail(res, 400, "Only an active user can have the password reset.");
  const token = issueOneTimeToken(u, "reset");
  await u.save();
  await sessions.revokeUserSessions(u._id, "password_reset_by_admin");
  const mail = await sendSetPasswordEmail({ user: u, partnerName: req.partner.companyName, token, purpose: "reset" });
  await audit("password_reset_by_admin", { ...actorCtx(req), user: u, partner: req.partner._id });
  res.json({ user: row(u), emailSent: mail.sent });
});

router.put("/:uid/active", loadUser, async (req, res) => {
  if (typeof req.body?.active !== "boolean") return fail(res, 400, "active must be true or false.");
  const u = req.companyUser;
  if (req.body.active) {
    u.status = u.passwordHash ? "active" : "invited";
    u.failedLogins = 0; u.lockedUntil = null; u.lockCount = 0;
  } else {
    u.status = "disabled";
    await sessions.revokeUserSessions(u._id, "disabled");
  }
  await u.save();
  await audit(req.body.active ? "user_enabled" : "user_disabled", { ...actorCtx(req), user: u, partner: req.partner._id });
  res.json({ user: row(u) });
});

module.exports = router;
