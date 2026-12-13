const crypto = require("crypto");

// One-time tokens for "set password" (invite) and "reset password". The token is 32 random bytes; only its
// SHA-256 hash is stored, the token itself is sent once by email and never logged.
const TTL_MS = { invite: 48 * 60 * 60 * 1000, reset: 60 * 60 * 1000 };

const sha256 = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

function newToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// Writes a fresh token onto a user document (not saved here) and returns the plain token.
function issueOneTimeToken(user, purpose, now = Date.now()) {
  if (!TTL_MS[purpose]) throw new Error("Unknown token purpose");
  const token = newToken();
  user.tokenHash = sha256(token);
  user.tokenPurpose = purpose;
  user.tokenExpiresAt = new Date(now + TTL_MS[purpose]);
  user.tokenUsedAt = null;
  return token;
}

function clearOneTimeToken(user) {
  user.tokenHash = undefined;
  user.tokenPurpose = null;
  user.tokenExpiresAt = null;
}

function tokenIsUsable(user, now = Date.now()) {
  return !!(user && user.tokenHash && !user.tokenUsedAt && user.tokenExpiresAt && user.tokenExpiresAt.getTime() > now);
}

module.exports = { TTL_MS, sha256, newToken, issueOneTimeToken, clearOneTimeToken, tokenIsUsable };
