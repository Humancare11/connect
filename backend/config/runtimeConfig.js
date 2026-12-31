// Fail-fast checks of required environment variables, run once at boot. Moved unchanged from server.js.
const { warnIfGoogleNotConfigured } = require("../utils/googleToken");
const { turnProviderWarning } = require("../utils/cloudflareTurn");
const { allowedOrigins } = require("./corsOrigins");

// A missing JWT_SECRET must never silently degrade into a hardcoded/weak
// fallback — every access/refresh token in this app (verifyToken.js,
// server.js's socket auth) is signed and verified with this single secret,
// so an absent or guessable value means anyone can forge an admin token.
// Same fail-fast requirement as the TURN vars below, for the same reason:
// this failure mode is otherwise invisible until it's actively exploited.
const MIN_JWT_SECRET_LENGTH = 32;
const WEAK_JWT_SECRETS = new Set([
  "secret",
  "password",
  "123456",
  "jwt_secret",
  "fallback_secret_not_secure",
  "default",
  "test",
  "changeme",
]);

function validateRuntimeConfig() {
  const required = ["JWT_SECRET", "MONGO_URI"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`[config] FATAL: Missing required environment variable(s): ${missing.join(", ")}`);
    process.exit(1);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    console.error(
      `[config] FATAL: JWT_SECRET is too short (${jwtSecret.length} chars, minimum ${MIN_JWT_SECRET_LENGTH}). ` +
        "Generate one with: openssl rand -base64 64"
    );
    process.exit(1);
  }
  if (WEAK_JWT_SECRETS.has(jwtSecret.toLowerCase())) {
    console.error("[config] FATAL: JWT_SECRET is a well-known weak/default value. Generate a strong secret with: openssl rand -base64 64");
    process.exit(1);
  }

  // Not fatal: everything except Google sign-in works without it.
  warnIfGoogleNotConfigured();

  // The white label company login signs with its own key. Production refuses to start without it.
  try {
    require("../services/whiteLabelCompany/config").assertCompanyLoginConfigured();
  } catch (err) {
    console.error(`[config] FATAL: ${err.message}. Generate one with: openssl rand -base64 64`);
    process.exit(1);
  }

  // TURN is required (not just STUN) because STUN alone cannot relay media
  // for peers behind symmetric/restrictive NAT — see backend/routes/rtc.js
  // and backend/utils/turnCredentials.js for how these are consumed. Unlike
  // JWT_SECRET/MONGO_URI above, missing TURN config doesn't crash on its own
  // request path (it silently degrades to STUN-only ICE servers, logged once
  // as a console.warn deep in routes/rtc.js), so a misconfiguration here
  // would otherwise stay invisible until a real user's call fails on a
  // restrictive network. Fail fast at boot instead.
  const requiredTurn = ["RTC_TURN_URLS", "TURN_STATIC_AUTH_SECRET"];
  const missingTurn = requiredTurn.filter((key) => !process.env[key]);
  if (missingTurn.length) {
    console.error(
      `[config] Missing required TURN environment variable(s): ${missingTurn.join(", ")}. ` +
        "The primary TURN region needs both RTC_TURN_URLS (relay URL(s), comma-separated) and " +
        "TURN_STATIC_AUTH_SECRET (must match the coturn server's static-auth-secret) to mint " +
        "working ICE credentials. Set them in the environment (see backend/.env) before starting."
    );
    process.exit(1);
  }

  // The optional 2nd TURN region (see backend/.env.production) is only
  // useful if both of its vars are set together — one without the other is
  // almost certainly a partial/forgotten config rather than an intentional
  // single-var setup, so warn (not fail) to surface it without blocking boot.
  const turnRegion2Urls = Boolean(process.env.RTC_TURN_URLS_2);
  const turnRegion2Secret = Boolean(process.env.TURN_STATIC_AUTH_SECRET_2);
  if (turnRegion2Urls !== turnRegion2Secret) {
    console.warn(
      "[config] RTC_TURN_URLS_2 and TURN_STATIC_AUTH_SECRET_2 must both be set to enable the " +
        "secondary TURN region; only one is set, so it will be ignored."
    );
  }

  // Cloudflare TURN is optional extra relay capacity: a bad setting only warns.
  const providerWarning = turnProviderWarning();
  if (providerWarning) console.warn(`[config] ${providerWarning}`);

  if (process.env.NODE_ENV === "uat" && !process.env.HTTPS) {
    console.warn("[config] UAT should set HTTPS=true so auth cookies use SameSite=None; Secure.");
  }

  if (!process.env.FRONTEND_URL && !process.env.CORS_ALLOWED_ORIGINS) {
    console.warn("[config] FRONTEND_URL/CORS_ALLOWED_ORIGINS not set; using built-in origin fallbacks only.");
  }

  console.info("[config] Runtime", {
    nodeEnv: process.env.NODE_ENV || "development",
    https: process.env.HTTPS || "false",
    allowedOrigins,
  });
}

module.exports = { validateRuntimeConfig, MIN_JWT_SECRET_LENGTH, WEAK_JWT_SECRETS };
