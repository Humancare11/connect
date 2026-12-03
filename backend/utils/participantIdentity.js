const jwt = require("jsonwebtoken");

// A browser can hold several logins at once (e.g. a doctor cookie and a different patient's cookie). verifyToken picks ONE
// identity for the whole request, which may not be the one that belongs to the appointment. For the call-transcript routes the
// right identity is "the one that is a participant of THIS appointment", the same rule the call room uses. This helper collects
// every valid patient / doctor identity of the request and returns the first that the access check accepts.
//
// Security: identities only ever come from verified, session-checked tokens in the request. The optional `hint` (the role the
// screen says it is acting as) only changes the ORDER in which identities are tried; it can never add or invent an identity.

const PARTICIPANT_COOKIES = [
  ["userToken", "user"],
  ["doctorToken", "doctor"],
];

async function collectParticipantIdentities(req, validate) {
  const out = [];
  const seen = new Set();
  const add = (decoded) => {
    if (!decoded || (decoded.role !== "user" && decoded.role !== "doctor") || !decoded.id) return;
    const key = `${decoded.role}:${decoded.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ userId: String(decoded.id), role: decoded.role, decoded });
  };

  add(req.user); // already verified by the route's auth middleware
  // The login that verifyToken just checked in THIS request is not checked again (same session id and person): a second check of the
  // same session is a second round trip to the database for the same answer. Any OTHER login in the browser is still checked, and the
  // checks for those go out together; the order of the identities stays the order of PARTICIPANT_COOKIES.
  const checked = req.user && req.user.sid ? { sid: String(req.user.sid), id: String(req.user.id), role: req.user.role } : null;
  const found = await Promise.all(PARTICIPANT_COOKIES.map(async ([cookie, role]) => {
    const token = req.cookies?.[cookie];
    if (!token) return null;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.role !== role) return null;
      if (checked && String(decoded.sid) === checked.sid && String(decoded.id) === checked.id && decoded.role === checked.role) return decoded;
      return (await validate(decoded)) ? decoded : null;
    } catch {
      return null; // invalid / expired cookie: ignore
    }
  }));
  for (const decoded of found) add(decoded);
  return out;
}

// Returns { identity, access } where access is the first allowed result; if none is allowed, the most informative denial
// (anything but not_participant wins over not_participant); identity null when the request has no patient / doctor identity.
async function resolveParticipantAccess(req, appointmentId, decide, { validate, hint } = {}) {
  const validator = validate || require("../middleware/verifyToken").validateDecodedSession;
  let identities = await collectParticipantIdentities(req, validator);
  const wanted = hint === "doctor" || hint === "patient" || hint === "user" ? (hint === "doctor" ? "doctor" : "user") : null;
  if (wanted) identities = [...identities.filter((i) => i.role === wanted), ...identities.filter((i) => i.role !== wanted)];
  if (identities.length === 0) return { identity: null, access: null };

  let best = null;
  for (const identity of identities) {
    const access = await decide({ userId: identity.userId, role: identity.role }, appointmentId);
    if (access.allowed) return { identity, access };
    if (!best || (best.access.reason === "not_participant" && access.reason !== "not_participant")) best = { identity, access };
  }
  return best;
}

function hintFrom(req) {
  const raw = req.query?.as ?? req.body?.as;
  return typeof raw === "string" ? raw : undefined;
}

module.exports = { collectParticipantIdentities, resolveParticipantAccess, hintFrom };
