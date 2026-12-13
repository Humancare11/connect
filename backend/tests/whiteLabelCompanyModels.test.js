const { test, describe, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { sha256, issueOneTimeToken, clearOneTimeToken, tokenIsUsable, TTL_MS } = require("../services/whiteLabelCompany/tokenService");
const config = require("../services/whiteLabelCompany/config");
const WhiteLabelCompanyUser = require("../models/WhiteLabelCompanyUser");
const PasswordHistory = require("../models/PasswordHistory");

describe("white label company one-time tokens", () => {
  test("stores only the hash; invite 48h, reset 1h; single use", () => {
    const u = new WhiteLabelCompanyUser({ partner: new (require("mongoose").Types.ObjectId)(), name: "A", email: "a@x.com" });
    const t = issueOneTimeToken(u, "invite", 1000);
    assert.equal(u.tokenHash, sha256(t));
    assert.ok(!u.tokenHash.includes(t));
    assert.equal(u.tokenExpiresAt.getTime(), 1000 + TTL_MS.invite);
    assert.equal(tokenIsUsable(u, 2000), true);
    assert.equal(tokenIsUsable(u, 1000 + TTL_MS.invite + 1), false);
    u.tokenUsedAt = new Date();
    assert.equal(tokenIsUsable(u, 2000), false);
    const r = issueOneTimeToken(u, "reset", 1000);
    assert.notEqual(r, t);
    assert.equal(u.tokenExpiresAt.getTime(), 1000 + TTL_MS.reset);
    clearOneTimeToken(u);
    assert.equal(tokenIsUsable(u, 2000), false);
  });
});

describe("WL_COMPANY_JWT_SECRET", () => {
  const saved = { ...process.env };
  afterEach(() => { process.env = { ...saved }; });
  test("production without the key refuses", () => {
    process.env.NODE_ENV = "production"; delete process.env.WL_COMPANY_JWT_SECRET; process.env.JWT_SECRET = "x".repeat(40);
    assert.throws(() => config.getCompanySecret(), /required in production/);
  });
  test("non-production derives a key that differs from JWT_SECRET", () => {
    process.env.NODE_ENV = "test"; delete process.env.WL_COMPANY_JWT_SECRET; process.env.JWT_SECRET = "y".repeat(40);
    const k = config.getCompanySecret();
    assert.notEqual(k, process.env.JWT_SECRET);
    assert.equal(k, config.getCompanySecret());
  });
  test("explicit key must be long and different", () => {
    process.env.JWT_SECRET = "z".repeat(40);
    process.env.WL_COMPANY_JWT_SECRET = "short";
    assert.throws(() => config.getCompanySecret());
    process.env.WL_COMPANY_JWT_SECRET = process.env.JWT_SECRET;
    assert.throws(() => config.getCompanySecret());
    process.env.WL_COMPANY_JWT_SECRET = "k".repeat(40);
    assert.equal(config.getCompanySecret(), "k".repeat(40));
  });
});

test("PasswordHistory accepts the company user type", () => {
  const d = new PasswordHistory({ userId: "1", userType: "white-label-company", passwordHash: "h" });
  assert.equal(d.validateSync(), undefined);
});
