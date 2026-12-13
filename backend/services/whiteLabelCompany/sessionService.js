const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const WhiteLabelCompanySession = require("../../models/WhiteLabelCompanySession");
const { getCompanySecret, AUDIENCE, TOKEN_TYPE } = require("./config");
const { sha256, newToken } = require("./tokenService");
const { ACCESS_MS, SESSION_MS } = require("./cookies");

const INACTIVITY_MS = 30 * 60 * 1000;
const GRACE_MS = 10 * 1000;

function signAccess(user, session) {
  return jwt.sign({ typ: TOKEN_TYPE, sid: String(session._id) }, getCompanySecret(), {
    algorithm: "HS256", audience: AUDIENCE, subject: String(user._id), expiresIn: Math.floor(ACCESS_MS / 1000),
  });
}

function verifyAccess(token) {
  const d = jwt.verify(token, getCompanySecret(), { algorithms: ["HS256"], audience: AUDIENCE });
  if (d.typ !== TOKEN_TYPE || !d.sub || !d.sid) throw new Error("wrong token type");
  return d;
}

async function createSession(user, { ip, userAgent }) {
  const refresh = newToken();
  const session = await WhiteLabelCompanySession.create({
    user: user._id, partner: user.partner, refreshHash: sha256(refresh),
    ip: ip || "", userAgent: String(userAgent || "").slice(0, 300),
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
  return { session, refresh, access: signAccess(user, session) };
}

// Rotates the refresh token. Returns { session, refresh } or { error: "invalid" | "reuse" }.
async function rotate(presented) {
  const h = sha256(presented);
  const now = Date.now();
  const session = await WhiteLabelCompanySession.findOne({ $or: [{ refreshHash: h }, { prevRefreshHash: h }] });
  if (!session || session.revokedAt || session.expiresAt.getTime() <= now) return { error: "invalid" };
  if (now - session.lastActivityAt.getTime() > INACTIVITY_MS) {
    session.revokedAt = new Date(); session.revokedReason = "inactive"; await session.save();
    return { error: "invalid" };
  }
  if (session.refreshHash !== h) {
    // An older token came back. Inside the grace window it is a parallel request; later it is a copy.
    if (session.rotatedAt && now - session.rotatedAt.getTime() <= GRACE_MS) return { error: "invalid" };
    session.revokedAt = new Date(); session.revokedReason = "refresh_reuse"; await session.save();
    return { error: "reuse", session };
  }
  const refresh = newToken();
  const upd = await WhiteLabelCompanySession.findOneAndUpdate(
    { _id: session._id, refreshHash: h, revokedAt: null },
    { $set: { refreshHash: sha256(refresh), prevRefreshHash: h, rotatedAt: new Date(now), lastActivityAt: new Date(now) } },
    { new: true }
  );
  if (!upd) return { error: "invalid" };
  return { session: upd, refresh };
}

async function revokeSession(id, reason) {
  await WhiteLabelCompanySession.updateOne({ _id: id, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } });
}

async function revokeUserSessions(userId, reason) {
  await WhiteLabelCompanySession.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } });
}

async function revokePartnerSessions(partnerId, reason) {
  await WhiteLabelCompanySession.updateMany({ partner: partnerId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } });
}

module.exports = { signAccess, verifyAccess, createSession, rotate, revokeSession, revokeUserSessions, revokePartnerSessions, INACTIVITY_MS, GRACE_MS };
