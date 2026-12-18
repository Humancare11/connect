// White label sessions are normal "user" sessions (so the doctor, the video call and the patient's own records keep
// working), but they belong to a partner's customer and must never reach the account and money endpoints of the normal
// app: payments and paid bookings, email/profile edits, password flows, account deletion, social login.
//
// A session is marked by the signed `wl: true` claim in its access token, set only in
// services/whiteLabel/sessionService.js. This guard is mounted once, early, for all of /api (server.js), so a route
// added later is not silently open: tests/whiteLabelScope.test.js fails if a state-changing route in the guarded
// routers is neither blocked here nor reviewed and listed there.
//
// Reading the customer's own data through the normal APIs stays allowed.
const jwt = require("jsonwebtoken");

const READ_ONLY = ["GET", "HEAD", "OPTIONS"];

// prefix: the path and everything below it. exact: only that path. `methods`: only these; `exceptMethods`: all but these.
const RULES = [
  // Payments: Stripe (/payments), Razorpay, PayPal, payment links.
  { prefix: "/api/payments", exceptMethods: READ_ONLY },
  { prefix: "/api/razorpay" },
  { prefix: "/api/paypal" },
  // Paid bookings of the normal app. White label has its own booking endpoint.
  { exact: "/api/appointments", methods: ["POST"] },
  { exact: "/api/category-consultation", methods: ["POST"] },
  // Account: the profile (email, name) is the partner's data, the login has no password, deletion is the partner's call.
  { exact: "/api/auth/update-profile" },
  { exact: "/api/auth/patient-details" },
  { exact: "/api/auth/change-password" },
  { prefix: "/api/auth/account-delete-request" },
  { exact: "/api/auth/send-forgot-otp" },
  { exact: "/api/auth/verify-forgot-otp" },
  { exact: "/api/auth/reset-password" },
  { exact: "/api/auth/google" },
  { exact: "/api/auth/google-doctor" },
  // Support tickets would carry the internal login address; the partner handles its customers' support.
  { prefix: "/api/tickets/user", exceptMethods: READ_ONLY },
];

// What a white label patient's video consultation uses (frontend pages/VideoCall.jsx in exitMode "white-label"). None
// of these may ever match a rule above: tests/whiteLabelCall.test.js fails if one does. Each route checks its own
// access: the appointment is read only by its own patient, the call room (Socket.IO "join-appointment-room", not an
// HTTP route) admits only that patient while the booking is confirmed (utils/appointmentRoomAccess.js).
const CALL_ROUTES = [
  ["GET", "/api/appointments/patient/:id"], // the appointment the patient is joining
  ["GET", "/api/rtc/ice-servers"], // STUN/TURN credentials
  ["POST", "/api/upload/presign"], // a file shared in the call chat
  ["POST", "/api/upload"], // the same, when the direct upload fails
];

// What the white label My Records and Visit Notes pages read through the normal patient API (Phase 4.2). Read-only and
// scoped to the signed-in patient by each route; tests/whiteLabelRecords.test.js fails if a rule above ever matches one.
// The white label-only routes (/api/white-label/documents/uploads..., /clinics) are not listed: the guard never
// touches /api/white-label.
const RECORD_ROUTES = [
  ["GET", "/api/medical/my-prescriptions"],
  ["GET", "/api/medical/my-prescriptions/:id/signature"],
  ["GET", "/api/medical/my-certificates"],
  ["GET", "/api/medical/my-certificates/:id/signature"],
  ["GET", "/api/medical/my-reports"],
  ["GET", "/api/medical/my-reports/:id/download"],
  ["GET", "/api/consultation-reports/mine"],
  ["GET", "/api/consultation-reports/mine/:id"],
  ["GET", "/api/consultation-reports/mine/:id/signature"],
];

const COOKIES = ["userToken", "adminToken", "doctorToken", "employeeAdminToken", "partnerToken"];

// Express matches routes case-insensitively and ignores a trailing slash, so the rules must too.
function normalizePath(url) {
  const path = String(url || "").split("?")[0].split("#")[0].toLowerCase();
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

function isBlockedForWhiteLabel(method, url) {
  const m = String(method || "").toUpperCase();
  const path = normalizePath(url);
  return RULES.some((rule) => {
    const pathMatches = rule.exact ? path === rule.exact : path === rule.prefix || path.startsWith(`${rule.prefix}/`);
    if (!pathMatches) return false;
    if (rule.methods) return rule.methods.includes(m);
    if (rule.exceptMethods) return !rule.exceptMethods.includes(m);
    return true;
  });
}

// True when any token the request carries is a validly signed white label access token.
function carriesWhiteLabelToken(req) {
  const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  const candidates = [bearer, ...COOKIES.map((name) => req.cookies?.[name])].filter(Boolean);
  return candidates.some((token) => {
    try {
      return jwt.verify(token, process.env.JWT_SECRET).wl === true;
    } catch {
      return false; // expired or invalid: the route's own auth answers for it
    }
  });
}

function blockWhiteLabelSessions(req, res, next) {
  if (!isBlockedForWhiteLabel(req.method, req.originalUrl)) return next();
  if (!carriesWhiteLabelToken(req)) return next();
  return res.status(403).json({ code: "not_available_in_white_label", msg: "This action is not available here." });
}

module.exports = { blockWhiteLabelSessions, isBlockedForWhiteLabel, RULES, CALL_ROUTES, RECORD_ROUTES };
