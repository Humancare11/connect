const crypto = require("crypto");

// Signing key for company-login tokens. It is deliberately separate from JWT_SECRET so that a token of any
// other kind can never verify here. In production the key MUST be set; only outside production a key derived
// from JWT_SECRET is used so local runs and tests need no extra setup.
const AUDIENCE = "humancare-wl-company";
const TOKEN_TYPE = "wl-company";
const MIN_SECRET_LENGTH = 32;

function isProduction() {
  return process.env.NODE_ENV === "production";
}

function getCompanySecret() {
  const own = String(process.env.WL_COMPANY_JWT_SECRET || "");
  if (own) {
    if (own.length < MIN_SECRET_LENGTH) throw new Error("WL_COMPANY_JWT_SECRET must be at least 32 characters");
    if (own === process.env.JWT_SECRET) throw new Error("WL_COMPANY_JWT_SECRET must differ from JWT_SECRET");
    return own;
  }
  if (isProduction()) throw new Error("WL_COMPANY_JWT_SECRET is required in production");
  const base = String(process.env.JWT_SECRET || "");
  if (!base) throw new Error("JWT_SECRET is not set");
  return crypto.createHmac("sha256", base).update("wl-company-login-v1").digest("hex");
}

// Called at start-up: production refuses to start without the key.
function assertCompanyLoginConfigured() {
  getCompanySecret();
}

module.exports = { AUDIENCE, TOKEN_TYPE, getCompanySecret, assertCompanyLoginConfigured, isProduction };
