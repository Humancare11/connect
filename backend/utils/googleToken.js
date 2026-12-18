// Google sign-in: turns an access token into a verified Google profile.
// Google answers the profile request for a token of ANY app, so the token must first be shown to have been issued to one
// of our own client ids: GOOGLE_CLIENT_ID (web) and GOOGLE_ALLOWED_CLIENT_IDS (comma-separated, the mobile apps).
const TOKEN_INFO_URL = "https://oauth2.googleapis.com/tokeninfo";
const USER_INFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const TIMEOUT_MS = 8000;

const MESSAGES = {
  unavailable: "Google sign-in is temporarily unavailable. Please sign in with your email and password.",
  invalid: "Invalid Google token. Please try signing in again.",
  otherApp: "This Google sign-in was not issued for Humancare Connect. Please try again.",
};
const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const allowedGoogleClientIds = (env = process.env) =>
  [...new Set(`${env.GOOGLE_CLIENT_ID || ""},${env.GOOGLE_ALLOWED_CLIENT_IDS || ""}`.split(",").map((id) => id.trim()).filter(Boolean))];

// Said once at startup; sign-in itself is refused while nothing is configured.
function warnIfGoogleNotConfigured(env = process.env, log = console.error) {
  if (!String(env.GOOGLE_CLIENT_ID || "").trim()) {
    log(allowedGoogleClientIds(env).length
      ? "[config] GOOGLE_CLIENT_ID is missing: Google sign-in on the website is disabled (only GOOGLE_ALLOWED_CLIENT_IDS are accepted)"
      : "[config] GOOGLE_CLIENT_ID is missing: Google sign-in is disabled");
  }
}

async function askGoogle(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.ok) return await res.json();
  } catch (err) {
    // Only the kind of error: the URL holds the token.
    console.error(`[google-sign-in] Google could not be reached: ${err?.name || "error"}`);
    throw fail(503, MESSAGES.unavailable);
  }
  if (res.status >= 500 || res.status === 429) {
    console.error(`[google-sign-in] Google answered ${res.status}`);
    throw fail(503, MESSAGES.unavailable);
  }
  throw fail(401, MESSAGES.invalid);
}

async function getGoogleProfile(accessToken) {
  const allowed = allowedGoogleClientIds();
  if (!allowed.length) {
    warnIfGoogleNotConfigured();
    throw fail(503, MESSAGES.unavailable);
  }
  if (typeof accessToken !== "string" || !accessToken.trim()) throw fail(401, MESSAGES.invalid);

  const token = await askGoogle(`${TOKEN_INFO_URL}?access_token=${encodeURIComponent(accessToken)}`);
  // aud: who the token was issued to. azp: the app that asked for it (the same for access tokens of a single app).
  if (!allowed.includes(token?.aud) && !allowed.includes(token?.azp)) {
    // A client id is not a secret; it shows which app is missing from GOOGLE_ALLOWED_CLIENT_IDS.
    console.warn(`[google-sign-in] refused a token issued to another client id: ${String(token?.aud || "none").slice(0, 120)}`);
    throw fail(401, MESSAGES.otherApp);
  }

  const profile = await askGoogle(USER_INFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  const googleId = String(profile?.sub || "").trim();
  const email = String(profile?.email || "").trim().toLowerCase();
  const name = String(profile?.name || email.split("@")[0] || "Google User").trim();

  if (!googleId || !email) throw fail(400, "Google account did not return a valid profile.");
  if (token.sub && String(token.sub) !== googleId) throw fail(401, MESSAGES.invalid);
  if (profile.email_verified === false || profile.email_verified === "false") {
    throw fail(403, "Please verify your Google email before signing in.");
  }

  // profileName: the name exactly as Google gave it ("" when none), unlike `name`, which falls back.
  return { googleId, email, name, profileName: String(profile.name || "").trim() };
}

module.exports = { getGoogleProfile, allowedGoogleClientIds, warnIfGoogleNotConfigured };
