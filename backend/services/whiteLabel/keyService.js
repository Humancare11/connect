// Signing keys for the partner token (RS256). Partners keep their private key; we store only the public one.
// For draft/test partners we also generate a test key pair, so a Super Admin can create test links; that private key
// is stored encrypted with the existing AES helper and is deleted when the partner goes live.
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { encryptPHI, decryptPHI } = require("../../utils/phiCrypto");

const AUDIENCE = "humancare-white-label";
const MAX_ACTIVE_KEYS = 5;
const RETIRE_GRACE_MS = 10 * 60 * 1000; // tokens live 5 min; 10 min covers every token already issued
const MIN_RSA_BITS = 2048;
const TEST_TOKEN_TTL_SECONDS = 5 * 60;

// Parses and checks a public key a Super Admin pasted. Returns { pem, kid } or throws Error with a plain message.
function parsePublicKey(input) {
  const raw = String(input || "").trim();
  if (!raw || raw.length > 4000) throw new Error("Paste the partner's RSA public key in PEM format.");
  let key;
  try {
    key = crypto.createPublicKey(raw);
  } catch {
    throw new Error("That is not a valid public key. Use a PEM that starts with -----BEGIN PUBLIC KEY-----.");
  }
  if (key.asymmetricKeyType !== "rsa") throw new Error("Only RSA keys (RS256) are supported.");
  if ((key.asymmetricKeyDetails?.modulusLength || 0) < MIN_RSA_BITS) throw new Error("The RSA key must be at least 2048 bits.");
  const der = key.export({ type: "spki", format: "der" });
  return {
    pem: key.export({ type: "spki", format: "pem" }).toString().trim(),
    // The kid is a short fingerprint of the key, so the same key always gets the same kid and cannot be added twice.
    kid: `k-${crypto.createHash("sha256").update(der).digest("hex").slice(0, 12)}`,
  };
}

// The public key that may verify a token with this `kid` right now, or null. Retired keys work for a short grace.
function findVerificationKey(config, kid, now = Date.now()) {
  if (typeof kid !== "string" || !kid) return null;
  const real = config.keys.find((k) => k.kid === kid);
  if (real) {
    if (real.active) return real.publicKey;
    if (real.retiredAt && now - new Date(real.retiredAt).getTime() <= RETIRE_GRACE_MS) return real.publicKey;
    return null;
  }
  // The test key never verifies for a live partner, even if it was somehow left behind.
  if (config.status !== "live" && config.testKeyPair?.kid === kid) return config.testKeyPair.publicKey;
  return null;
}

function generateTestKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString().trim();
  const { kid } = parsePublicKey(pem);
  return {
    kid,
    publicKey: pem,
    privateKeyEnc: encryptPHI({ pem: privateKey.export({ type: "pkcs8", format: "pem" }).toString() }),
    createdAt: new Date(),
  };
}

// A signed partner token for a test link. Only possible while the partner still has a test key pair.
function signTestToken(partner, config, claims, { now = Date.now() } = {}) {
  const pair = config.testKeyPair;
  if (!pair?.privateKeyEnc) throw new Error("This partner has no test key. Generate one first.");
  const decrypted = decryptPHI(pair.privateKeyEnc);
  const iat = Math.floor(now / 1000);
  return jwt.sign(
    { ...claims, jti: crypto.randomUUID(), iat, exp: iat + TEST_TOKEN_TTL_SECONDS },
    decrypted.pem,
    { algorithm: "RS256", keyid: pair.kid, issuer: partner.slug, audience: AUDIENCE }
  );
}

module.exports = {
  AUDIENCE,
  MAX_ACTIVE_KEYS,
  RETIRE_GRACE_MS,
  TEST_TOKEN_TTL_SECONDS,
  parsePublicKey,
  findVerificationKey,
  generateTestKeyPair,
  signTestToken,
};
