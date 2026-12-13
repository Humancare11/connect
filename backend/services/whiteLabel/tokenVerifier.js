// Verifies the token a partner signs for one customer. Pure checks plus one Partner lookup; nothing is written here
// (the one-time jti is consumed later, in sessionService, once every check has passed).
// The token itself is never logged and never put in an error message.
const jwt = require("jsonwebtoken");
const Partner = require("../../models/Partner");
const { fail } = require("./errors");
const { getConfig, assertPartnerOpen, isWhiteLabelPartner } = require("./partnerConfig");
const { findVerificationKey, AUDIENCE } = require("./keyService");

const MAX_TOKEN_CHARS = 8192;
const MAX_LIFETIME_SECONDS = 5 * 60;
const CLOCK_TOLERANCE_SECONDS = 30;
const SUB_RE = /^[A-Za-z0-9._-]{1,80}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v, max) =>
  typeof v === "string"
    // eslint-disable-next-line no-control-regex
    ? v.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max)
    : "";

const isRealDate = (value) => {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const normalizeGender = (v) => {
  const g = String(v || "").trim().toLowerCase();
  return { male: "Male", female: "Female", other: "Other" }[g] || "";
};

// Turns the verified payload into the small, clean set of facts the rest of the code may use. Anything the partner
// sent that is not listed here is dropped. Throws token_invalid when a required claim is missing or malformed.
function normalizeClaims(payload) {
  const externalId = typeof payload.sub === "string" ? payload.sub : "";
  const name = str(payload.name, 120);
  const email = str(payload.email, 254).toLowerCase();
  if (!SUB_RE.test(externalId) || !name || !EMAIL_RE.test(email)) throw fail("token_invalid", 401);

  const dob = str(payload.dob, 10);
  const policy = payload.policy && typeof payload.policy === "object" ? payload.policy : {};
  const policyDate = (v) => (isRealDate(str(v, 10)) ? str(v, 10) : "");

  return {
    externalId,
    name,
    email,
    phone: str(payload.phone, 30),
    dob: isRealDate(dob) ? dob : "",
    gender: normalizeGender(payload.gender),
    country: str(payload.country, 100),
    city: str(payload.city, 100),
    // Optional: the state the customer is in right now (the Location step offers it first).
    state: str(payload.state, 100),
    address: str(payload.address, 300),
    policy: {
      number: str(policy.number, 100),
      status: str(policy.status, 30).toLowerCase(),
      validFrom: policyDate(policy.validFrom),
      validTo: policyDate(policy.validTo),
    },
  };
}

// Which fields the partner actually sent, so the page can show them read-only ("Shared by <Partner>").
function sentFields(claims) {
  const map = { name: "name", email: "email", phone: "phone", dob: "dob", gender: "gender", country: "country", city: "city", state: "state" };
  return Object.entries(map).filter(([k]) => claims[k]).map(([, v]) => v);
}

// Policy check for "trust the token" mode: active, and today inside the validity dates when they were sent.
function policyIsActive(policy, now = Date.now()) {
  if (!policy.number || policy.status !== "active") return false;
  const day = new Date(now).toISOString().slice(0, 10);
  if (policy.validFrom && day < policy.validFrom) return false;
  if (policy.validTo && day > policy.validTo) return false;
  return true;
}

// token -> { partner, config, claims, jti, expiresAt }. Throws WhiteLabelError with a stable code on any problem.
async function verifyPartnerToken(token, { now = Date.now() } = {}) {
  if (typeof token !== "string" || !token) throw fail("token_missing", 400);
  if (token.length > MAX_TOKEN_CHARS) throw fail("token_invalid", 401);

  const decoded = jwt.decode(token, { complete: true });
  const header = decoded?.header;
  const issuer = decoded?.payload?.iss;
  if (!header || header.alg !== "RS256" || typeof header.kid !== "string" || typeof issuer !== "string") {
    throw fail("token_invalid", 401);
  }

  // An unknown partner and a wrong key look the same to the caller, so partner slugs cannot be probed.
  const partner = await Partner.findOne({ slug: issuer.toLowerCase().slice(0, 100) });
  if (!partner || !isWhiteLabelPartner(partner)) throw fail("token_invalid", 401);
  const config = getConfig(partner);
  const publicKey = findVerificationKey(config, header.kid, now);
  if (!publicKey) throw fail("token_invalid", 401);

  let payload;
  try {
    payload = jwt.verify(token, publicKey, {
      algorithms: ["RS256"],
      audience: AUDIENCE,
      issuer: partner.slug,
      clockTolerance: CLOCK_TOLERANCE_SECONDS,
      clockTimestamp: Math.floor(now / 1000),
    });
  } catch (err) {
    throw fail(err?.name === "TokenExpiredError" ? "token_expired" : "token_invalid", 401);
  }

  const { exp, iat, jti } = payload;
  const nowSec = Math.floor(now / 1000);
  if (!Number.isInteger(exp) || !Number.isInteger(iat) || typeof jti !== "string" || !jti || jti.length > 200) {
    throw fail("token_invalid", 401);
  }
  // A token must be short-lived by construction, not only by what the partner happened to choose.
  if (exp - iat > MAX_LIFETIME_SECONDS || exp - nowSec > MAX_LIFETIME_SECONDS + CLOCK_TOLERANCE_SECONDS) {
    throw fail("token_invalid", 401);
  }
  if (iat - nowSec > CLOCK_TOLERANCE_SECONDS) throw fail("token_invalid", 401);

  const claims = normalizeClaims(payload);
  assertPartnerOpen(partner, config);
  return { partner, config, claims, jti, expiresAt: new Date(exp * 1000) };
}

module.exports = { verifyPartnerToken, normalizeClaims, sentFields, policyIsActive, isRealDate };
