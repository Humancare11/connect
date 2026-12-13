const { test, describe, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const kit = require("./helpers/whiteLabelKit");
const Partner = require("../models/Partner");
const { verifyPartnerToken, normalizeClaims, policyIsActive } = require("../services/whiteLabel/tokenVerifier");
const { generateTestKeyPair } = require("../services/whiteLabel/keyService");

let env;
before(async () => { env = await kit.start(); });
after(async () => { await env.stop(); });

const code = async (promise) => {
  try { await promise; } catch (err) { return err.code; }
  return "none";
};

describe("partner token verification", () => {
  const prevEnv = process.env.WHITE_LABEL_ENV;
  beforeEach(() => { process.env.WHITE_LABEL_ENV = "staging"; });
  afterEach(() => { if (prevEnv === undefined) delete process.env.WHITE_LABEL_ENV; else process.env.WHITE_LABEL_ENV = prevEnv; });

  test("a valid token verifies and the claims are normalised", async () => {
    const { partner, key } = await kit.makePartner();
    const out = await verifyPartnerToken(kit.signPartnerToken(partner, key));
    assert.equal(out.claims.externalId, "cust-1001");
    assert.equal(out.claims.gender, "Female");
    assert.equal(out.claims.email, "asha@example.com");
    assert.equal(out.partner.slug, partner.slug);
  });

  test("an expired token is token_expired", async () => {
    const { partner, key } = await kit.makePartner();
    const past = Math.floor(Date.now() / 1000) - 3600;
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, { iat: past, exp: past + 120 }))), "token_expired");
  });

  test("a tampered payload is token_invalid", async () => {
    const { partner, key } = await kit.makePartner();
    const [h, p, s] = kit.signPartnerToken(partner, key).split(".");
    const payload = JSON.parse(Buffer.from(p, "base64url").toString());
    payload.sub = "someone-else";
    const forged = `${h}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${s}`;
    assert.equal(await code(verifyPartnerToken(forged)), "token_invalid");
  });

  test("a token signed with another private key is token_invalid", async () => {
    const { partner, key } = await kit.makePartner();
    const other = kit.newKeyPair();
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, {}, { privateKey: other.privateKey }))), "token_invalid");
  });

  test("an unknown kid and an unknown partner look the same as a bad signature", async () => {
    const { partner, key } = await kit.makePartner();
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, {}, { kid: "k-nope" }))), "token_invalid");
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, {}, { issuer: "no-such-partner" }))), "token_invalid");
  });

  test("HS256 signed with the public key (algorithm confusion) is refused", async () => {
    const { partner, key } = await kit.makePartner();
    const now = Math.floor(Date.now() / 1000);
    const forged = jwt.sign(
      { sub: "x", name: "X", email: "x@example.com", iat: now, exp: now + 60, jti: "a", policy: { number: "P", status: "active" } },
      key.publicPem,
      { algorithm: "HS256", keyid: key.kid, issuer: partner.slug, audience: kit.AUDIENCE }
    );
    assert.equal(await code(verifyPartnerToken(forged)), "token_invalid");
  });

  test("alg none is refused", async () => {
    const { partner } = await kit.makePartner();
    const head = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT", kid: "k" })).toString("base64url");
    const body = Buffer.from(JSON.stringify({ iss: partner.slug, aud: kit.AUDIENCE })).toString("base64url");
    assert.equal(await code(verifyPartnerToken(`${head}.${body}.`)), "token_invalid");
  });

  test("wrong audience, missing jti and over-long lifetime are refused", async () => {
    const { partner, key } = await kit.makePartner();
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, {}, { audience: "someone-else" }))), "token_invalid");
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, { jti: undefined }))), "token_invalid");
    const now = Math.floor(Date.now() / 1000);
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, { iat: now, exp: now + 3600 }))), "token_invalid");
  });

  test("missing or malformed required claims are refused", async () => {
    const { partner, key } = await kit.makePartner();
    for (const over of [{ sub: "has space" }, { sub: undefined }, { name: "" }, { email: "not-an-email" }, { email: undefined }]) {
      assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(partner, key, over))), "token_invalid", JSON.stringify(over));
    }
  });

  test("nothing, a non-string and a huge string are refused without a database call", async () => {
    assert.equal(await code(verifyPartnerToken(undefined)), "token_missing");
    assert.equal(await code(verifyPartnerToken({})), "token_missing");
    assert.equal(await code(verifyPartnerToken("a".repeat(9000))), "token_invalid");
    assert.equal(await code(verifyPartnerToken("not.a.jwt")), "token_invalid");
  });

  test("a disabled white label, a deactivated partner and a draft partner are refused", async () => {
    const a = await kit.makePartner({ enabled: false });
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(a.partner, a.key))), "partner_disabled");
    const b = await kit.makePartner();
    await Partner.updateOne({ _id: b.partner._id }, { status: "inactive" });
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(b.partner, b.key))), "partner_disabled");
    const c = await kit.makePartner({ status: "draft" });
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(c.partner, c.key))), "partner_not_live");
  });

  test("a test partner works on staging only; a live partner works everywhere", async () => {
    const t = await kit.makePartner({ status: "test" });
    const l = await kit.makePartner({ status: "live" });
    process.env.WHITE_LABEL_ENV = "production";
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(t.partner, t.key))), "partner_not_live");
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(l.partner, l.key))), "none");
    delete process.env.WHITE_LABEL_ENV; // unset means production
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(t.partner, t.key))), "partner_not_live");
    process.env.WHITE_LABEL_ENV = "staging";
    assert.equal(await code(verifyPartnerToken(kit.signPartnerToken(t.partner, t.key))), "none");
  });

  test("a retired key still verifies for the grace period, then stops", async () => {
    const { partner, key } = await kit.makePartner();
    const token = kit.signPartnerToken(partner, key);
    await Partner.updateOne({ _id: partner._id, "whiteLabel.keys.kid": key.kid }, { $set: { "whiteLabel.keys.$.active": false, "whiteLabel.keys.$.retiredAt": new Date() } });
    assert.equal(await code(verifyPartnerToken(token)), "none");
    await Partner.updateOne({ _id: partner._id, "whiteLabel.keys.kid": key.kid }, { $set: { "whiteLabel.keys.$.retiredAt": new Date(Date.now() - 11 * 60 * 1000) } });
    assert.equal(await code(verifyPartnerToken(token)), "token_invalid");
  });

  test("the test key never verifies for a live partner", async () => {
    const { partner } = await kit.makePartner({ status: "live", withKey: false });
    const pair = generateTestKeyPair();
    await Partner.updateOne({ _id: partner._id }, { $set: { "whiteLabel.testKeyPair": pair } });
    const { decryptPHI } = require("../utils/phiCrypto");
    const pem = decryptPHI(pair.privateKeyEnc).pem;
    const now = Math.floor(Date.now() / 1000);
    const token = jwt.sign(
      { sub: "c1", name: "N", email: "n@example.com", jti: "j1", iat: now, exp: now + 60, policy: { number: "P", status: "active" } },
      pem,
      { algorithm: "RS256", keyid: pair.kid, issuer: partner.slug, audience: kit.AUDIENCE }
    );
    assert.equal(await code(verifyPartnerToken(token)), "token_invalid");
  });
});

describe("claims and policy rules", () => {
  test("only known claims are kept, with limits", () => {
    const c = normalizeClaims({ sub: "a-1", name: "  Jo  ", email: "JO@Example.com", dob: "1990-02-30", gender: "x", isAdmin: true, role: "admin", policy: { number: "P1", status: "ACTIVE" } });
    assert.deepEqual(Object.keys(c).sort(), ["address", "city", "country", "dob", "email", "externalId", "gender", "name", "phone", "policy", "state"]);
    assert.equal(c.dob, "");
    assert.equal(c.email, "jo@example.com");
    assert.equal(c.policy.status, "active");
  });

  test("policy: needs a number, status active and today inside the dates", () => {
    const now = Date.parse("2026-06-15T12:00:00Z");
    const base = { number: "P1", status: "active", validFrom: "", validTo: "" };
    assert.equal(policyIsActive(base, now), true);
    assert.equal(policyIsActive({ ...base, number: "" }, now), false);
    assert.equal(policyIsActive({ ...base, status: "cancelled" }, now), false);
    assert.equal(policyIsActive({ ...base, validFrom: "2026-06-16" }, now), false);
    assert.equal(policyIsActive({ ...base, validTo: "2026-06-14" }, now), false);
    assert.equal(policyIsActive({ ...base, validTo: "2026-06-15" }, now), true);
  });
});
