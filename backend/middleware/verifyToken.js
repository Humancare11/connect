const jwt = require("jsonwebtoken");
const Session = require("../models/Session");
const RevokedToken = require("../models/RevokedToken");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Partner = require("../models/Partner");
const { recordSecurityEvent } = require("../utils/securityMonitor");
const { guardDoctorResponse } = require("../utils/doctorVisibleVisit");
const { canViewEntries } = require("../utils/bookingEntry");
const { isWhiteLabelPartner } = require("../services/whiteLabel/partnerConfig");

// Test-only override so the e2e suite can exercise the refresh flow in
// seconds instead of waiting out the real 15-minute window. Accepts a plain
// number of seconds ("60") or a shorthand ("60s"/"2m"). Gated on NODE_ENV
// explicitly (not just "unset in prod") so this can never take effect in
// production even if the env var leaks into that environment somehow.
function parseAccessTokenTtlOverride(raw) {
  if (!raw) return null;
  const match = String(raw).trim().match(/^(\d+)(s|m)?$/i);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = (match[2] || "s").toLowerCase();
  return value * (unit === "m" ? 60_000 : 1_000);
}
const ACCESS_TOKEN_MS =
  (process.env.NODE_ENV !== "production" && parseAccessTokenTtlOverride(process.env.ACCESS_TOKEN_TTL)) ||
  15 * 60 * 1000;
const REFRESH_TOKEN_MS = 8 * 60 * 60 * 1000;
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
const isSecureCookie = process.env.NODE_ENV === "production" || process.env.HTTPS === "true";

const BASE_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: isSecureCookie ? "none" : "lax",
  secure: isSecureCookie,
};

const COOKIE_OPTS = { ...BASE_COOKIE_OPTS, maxAge: ACCESS_TOKEN_MS };
const REFRESH_COOKIE_OPTS = { ...BASE_COOKIE_OPTS, maxAge: REFRESH_TOKEN_MS };

const ACCESS_COOKIE_BY_ROLE = {
  user: "userToken",
  doctor: "doctorToken",
  admin: "adminToken",
  superadmin: "adminToken",
  paymentadmin: "adminToken",
  employeeadmin: "employeeAdminToken",
  partner: "partnerToken",
};

const REFRESH_COOKIE_BY_ROLE = {
  user: "userRefreshToken",
  doctor: "doctorRefreshToken",
  admin: "adminRefreshToken",
  superadmin: "adminRefreshToken",
  paymentadmin: "adminRefreshToken",
  employeeadmin: "employeeAdminRefreshToken",
  partner: "partnerRefreshToken",
};

function extractBearerToken(req) {
  return req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.split(" ")[1]
    : null;
}

function identityId(user) {
  return String(user._id || user.id);
}

// `extraClaims` (e.g. { wl: true } for a white label session, see middleware/blockWhiteLabelSessions.js) can add
// claims but never override the core ones.
function signAccessToken(user, sessionId, extraClaims = {}) {
  return jwt.sign(
    { ...extraClaims, id: identityId(user), email: user.email, role: user.role, sid: String(sessionId) },
    process.env.JWT_SECRET,
    { expiresIn: Math.floor(ACCESS_TOKEN_MS / 1000) }
  );
}

function signRefreshToken(user, sessionId) {
  return jwt.sign(
    {
      id: identityId(user),
      email: user.email,
      role: user.role,
      sid: String(sessionId),
      type: "refresh",
    },
    process.env.JWT_SECRET,
    { expiresIn: Math.floor(REFRESH_TOKEN_MS / 1000) }
  );
}

async function issueAuthCookies(res, user) {
  const session = await Session.create({
    userId: identityId(user),
    role: user.role,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
  });
  res.cookie(ACCESS_COOKIE_BY_ROLE[user.role], signAccessToken(user, session._id), COOKIE_OPTS);
  res.cookie(REFRESH_COOKIE_BY_ROLE[user.role], signRefreshToken(user, session._id), REFRESH_COOKIE_OPTS);
  return session;
}

function clearAuthCookies(res, role = "user") {
  res.clearCookie(ACCESS_COOKIE_BY_ROLE[role] || "userToken", COOKIE_OPTS);
  res.clearCookie(REFRESH_COOKIE_BY_ROLE[role] || "userRefreshToken", REFRESH_COOKIE_OPTS);
}

async function validateDecodedSession(decoded) {
  if (!decoded?.sid || decoded.type === "refresh") return false;

  // The three reads do not depend on each other, so they go out together (one round trip to the database instead of three one after
  // the other; with a far-away database that is most of a request's time). The answer is the same as when they ran one by one.
  const isUserRole = ["user", "admin", "superadmin", "paymentadmin", "employeeadmin", "partner"].includes(decoded.role);
  const [session, revoked, account] = await Promise.all([
    Session.findById(decoded.sid),
    RevokedToken.exists({ sessionId: String(decoded.sid), userId: String(decoded.id) }),
    isUserRole ? User.findById(decoded.id).select("accountDisabled disabledAt role").lean()
      : decoded.role === "doctor" ? Doctor.findById(decoded.id).select("accountDisabled disabledAt").lean() : Promise.resolve(undefined),
  ]);
  if (!session || session.revokedAt) return false;
  if (session.userId !== String(decoded.id) || session.role !== decoded.role) return false;
  if (revoked) return false;
  if (isUserRole || decoded.role === "doctor") {
    if (!account || account.accountDisabled) return false;
  }

  if (Date.now() - session.lastActivityAt.getTime() > INACTIVITY_TIMEOUT_MS) {
    session.revokedAt = new Date();
    await session.save();
    return false;
  }

  session.lastActivityAt = new Date();
  session.expiresAt = new Date(Date.now() + REFRESH_TOKEN_MS);
  await session.save();
  return true;
}

const roleMap = {
  userToken: "user",
  doctorToken: "doctor",
  adminToken: null,
  employeeAdminToken: "employeeadmin",
  partnerToken: "partner",
};

function makeVerify(cookieName) {
  const expectedRole = roleMap[cookieName];
  return async function (req, res, next) {
    const candidates = [req.cookies?.[cookieName], extractBearerToken(req)].filter(Boolean);

    if (candidates.length === 0) {
      recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "medium",
        title: "Authenticated endpoint accessed without token",
        resource: req.originalUrl,
      });
      return res.status(401).json({ msg: "No token provided. Please login." });
    }

    for (const token of candidates) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (expectedRole && decoded.role !== expectedRole) continue;
        if (!(await validateDecodedSession(decoded))) continue;
        req.user = decoded;
        guardDoctorResponse(req, res);
        return next();
      } catch {
        // Try the next candidate.
      }
    }

    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "medium",
      title: "Authenticated endpoint accessed with invalid or revoked token",
      resource: req.originalUrl,
    });
    return res.status(401).json({ msg: "Invalid, expired, or timed out session. Please login again." });
  };
}

const verifyToken = async (req, res, next) => {
  // The role the page says it is acting as (X-Auth-Role): that role's own cookie is tried first, so a doctor working in
  // a browser that also holds an admin session is identified as the doctor. It only changes the ORDER: the token
  // still has to pass jwt.verify and the session check, and when the header is missing or unknown, or that role has
  // no (valid) token, the order below applies exactly as before. The header never makes a token valid.
  const askedCookie = ACCESS_COOKIE_BY_ROLE[String(req.headers?.["x-auth-role"] || "").toLowerCase()];
  // Try higher-privilege tokens first so an admin who also holds a userToken
  // cookie is correctly identified as admin, not as the user.
  const candidates = [...new Set([
    askedCookie ? req.cookies?.[askedCookie] : undefined,
    req.cookies?.adminToken,
    req.cookies?.doctorToken,
    req.cookies?.userToken,
    req.cookies?.employeeAdminToken,
    // Partner cookie is tried last so a stray partnerToken can never shadow a
    // higher-privilege session held in the same browser.
    req.cookies?.partnerToken,
    extractBearerToken(req),
  ].filter(Boolean))];

  if (candidates.length === 0) {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "medium",
      title: "Authenticated endpoint accessed without token",
      resource: req.originalUrl,
    });
    return res.status(401).json({ msg: "No token provided. Please login." });
  }

  for (const token of candidates) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!(await validateDecodedSession(decoded))) continue;
      req.user = decoded;
      guardDoctorResponse(req, res);
      return next();
    } catch {
      // Try the next candidate.
    }
  }

  recordSecurityEvent(req, {
    type: "unauthorized_access",
    severity: "medium",
    title: "Authenticated endpoint accessed with invalid or revoked token",
    resource: req.originalUrl,
  });
  return res.status(401).json({ msg: "Invalid, expired, or timed out session. Please login again." });
};

const verifyUserToken = makeVerify("userToken");
const verifyDoctorToken = makeVerify("doctorToken");
const verifyAdminToken = makeVerify("adminToken");
const verifyEmployeeAdminToken = makeVerify("employeeAdminToken");
const verifyPartnerToken = makeVerify("partnerToken");

const doctorOnly = (req, res, next) => {
  if (req.user?.role !== "doctor") {
    recordSecurityEvent(req, {
      type: "privilege_escalation",
      severity: "high",
      title: "Non-doctor attempted doctor-only access",
      resource: req.originalUrl,
      metadata: { requiredRole: "doctor", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Doctors only." });
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin" && req.user?.role !== "superadmin") {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Non-admin attempted admin access",
      resource: req.originalUrl,
      metadata: { requiredRole: "admin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Admins only." });
  }
  next();
};

// Live Chat agents: admin + superadmin only. employeeadmin, paymentadmin, doctors, patients and partners never
// see the inbox. Kept separate from adminOnly so the live-chat audience can change without touching other pages.
const LIVE_CHAT_AGENT_ROLES = ["admin", "superadmin"];
const liveChatAgentOnly = (req, res, next) => {
  if (!LIVE_CHAT_AGENT_ROLES.includes(req.user?.role)) {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Non-agent attempted live-chat access",
      resource: req.originalUrl,
      metadata: { requiredRole: "admin/superadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Live chat agents only." });
  }
  next();
};

const paymentAdminOnly = (req, res, next) => {
  if (!["superadmin", "paymentadmin"].includes(req.user?.role)) {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Non-payment-admin attempted payment-link access",
      resource: req.originalUrl,
      metadata: { requiredRole: "paymentadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Payment admins only." });
  }
  next();
};

// Manual Invoices: superadmin + paymentadmin (same as paymentAdminOnly, the
// gate this feature originally launched with) plus plain "admin" — kept as
// its own middleware rather than widening paymentAdminOnly itself, so this
// change can't also open up the unrelated Payment Links feature to admins.
const manualInvoiceAccess = (req, res, next) => {
  if (!["superadmin", "admin", "paymentadmin"].includes(req.user?.role)) {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Unauthorized role attempted manual-invoice access",
      resource: req.originalUrl,
      metadata: { requiredRole: "admin/paymentadmin/superadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied." });
  }
  next();
};

// Appointment entries (doctor fee and payout record): admin and superadmin only, and both can edit. The payment admin
// gets 403 on every entries route. The roles live in utils/bookingEntry.js.
const entriesViewAccess = (req, res, next) => {
  if (!canViewEntries(req.user?.role)) {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Unauthorized role attempted appointment-entries access",
      resource: req.originalUrl,
      metadata: { requiredRole: "admin/superadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied." });
  }
  next();
};

const employeeAdminOnly = (req, res, next) => {
  if (req.user?.role !== "employeeadmin") {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Non-employee-admin attempted employee-admin access",
      resource: req.originalUrl,
      metadata: { requiredRole: "employeeadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Employee Admins only." });
  }
  next();
};

const partnerOnly = (req, res, next) => {
  if (req.user?.role !== "partner") {
    recordSecurityEvent(req, {
      type: "unauthorized_access",
      severity: "high",
      title: "Non-partner attempted partner access",
      resource: req.originalUrl,
      metadata: { requiredRole: "partner", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Partners only." });
  }
  next();
};

// Resolves the caller's Partner Company from the DB (never from the token or
// request body) and rejects the request if the company is missing or
// inactive. Sets req.partnerId for downstream ownership filters. Kept out of
// the JWT so a company deactivation / re-link takes effect on the very next
// request without re-issuing tokens.
const attachPartnerCompany = async (req, res, next) => {
  try {
    const account = await User.findById(req.user.id).select("partner accountDisabled name").lean();
    if (!account || account.accountDisabled || !account.partner) {
      return res.status(403).json({ msg: "Partner account is not linked to an active company." });
    }
    const company = await Partner.findById(account.partner).select("status companyName kind whiteLabel").lean();
    // A white label company never uses the partner portal (it can submit, cancel and message): it has its own
    // read-only login, routes/whiteLabelCompany.js. Checked on every request, so an old session stops at once.
    if (company && isWhiteLabelPartner(company)) {
      recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "medium",
        title: "White label company account reached the partner portal",
        resource: req.originalUrl,
        metadata: { partnerId: String(account.partner) },
      });
      return res.status(403).json({ msg: "This account must use the white label company login." });
    }
    if (!company || company.status !== "active") {
      recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "medium",
        title: "Partner request against inactive/missing company",
        resource: req.originalUrl,
        metadata: { partnerId: String(account.partner) },
      });
      return res.status(403).json({ msg: "Partner company is inactive. Please contact support." });
    }
    req.partnerId = String(account.partner);
    req.partnerName = account.name || company.companyName || "Partner";
    next();
  } catch (err) {
    console.error("attachPartnerCompany error:", err);
    return res.status(500).json({ msg: "Server error." });
  }
};

const superAdminOnly = (req, res, next) => {
  if (req.user?.role !== "superadmin") {
    recordSecurityEvent(req, {
      type: "privilege_escalation",
      severity: "critical",
      title: "Non-superadmin attempted superadmin access",
      resource: req.originalUrl,
      metadata: { requiredRole: "superadmin", actualRole: req.user?.role || "anonymous" },
    });
    return res.status(403).json({ msg: "Access denied. Super Admins only." });
  }
  next();
};

module.exports = {
  COOKIE_OPTS,
  REFRESH_COOKIE_OPTS,
  ACCESS_TOKEN_MS,
  REFRESH_TOKEN_MS,
  INACTIVITY_TIMEOUT_MS,
  ACCESS_COOKIE_BY_ROLE,
  REFRESH_COOKIE_BY_ROLE,
  issueAuthCookies,
  clearAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyToken,
  validateDecodedSession,
  verifyUserToken,
  verifyDoctorToken,
  verifyAdminToken,
  verifyEmployeeAdminToken,
  verifyPartnerToken,
  doctorOnly,
  adminOnly,
  liveChatAgentOnly,
  LIVE_CHAT_AGENT_ROLES,
  paymentAdminOnly,
  manualInvoiceAccess,
  entriesViewAccess,
  employeeAdminOnly,
  partnerOnly,
  attachPartnerCompany,
  superAdminOnly,
};
