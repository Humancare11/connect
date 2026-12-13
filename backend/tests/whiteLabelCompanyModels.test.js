const { sha256, issueOneTimeToken, clearOneTimeToken, tokenIsUsable, TTL_MS } = require("../services/whiteLabelCompany/tokenService");
const config = require("../services/whiteLabelCompany/config");
const WhiteLabelCompanyUser = require("../models/WhiteLabelCompanyUser");
const PasswordHistory = require("../models/PasswordHistory");

describe("white label company one-time tokens", () => {
  test("stores only the hash; invite 48h, reset 1h; single use", () => {
    const u = new WhiteLabelCompanyUser({ partner: new (require("mongoose").Types.ObjectId)(), name: "A", email: "a@x.com" });
    const t = issueOneTimeToken(u, "invite", 1000);
    expect(u.tokenHash).toBe(sha256(t));
    expect(u.tokenHash).not.toContain(t);
    expect(u.tokenExpiresAt.getTime()).toBe(1000 + TTL_MS.invite);
    expect(tokenIsUsable(u, 2000)).toBe(true);
    expect(tokenIsUsable(u, 1000 + TTL_MS.invite + 1)).toBe(false);
    u.tokenUsedAt = new Date();
    expect(tokenIsUsable(u, 2000)).toBe(false);
    const r = issueOneTimeToken(u, "reset", 1000);
    expect(r).not.toBe(t);
    expect(u.tokenExpiresAt.getTime()).toBe(1000 + TTL_MS.reset);
    clearOneTimeToken(u);
    expect(tokenIsUsable(u, 2000)).toBe(false);
  });
});

describe("WL_COMPANY_JWT_SECRET", () => {
  const saved = { ...process.env };
  afterEach(() => { process.env = { ...saved }; });
  test("production without the key refuses", () => {
    process.env.NODE_ENV = "production"; delete process.env.WL_COMPANY_JWT_SECRET; process.env.JWT_SECRET = "x".repeat(40);
    expect(() => config.getCompanySecret()).toThrow(/required in production/);
  });
  test("non-production derives a key that differs from JWT_SECRET", () => {
    process.env.NODE_ENV = "test"; delete process.env.WL_COMPANY_JWT_SECRET; process.env.JWT_SECRET = "y".repeat(40);
    const k = config.getCompanySecret();
    expect(k).not.toBe(process.env.JWT_SECRET);
    expect(k).toBe(config.getCompanySecret());
  });
  test("explicit key must be long and different", () => {
    process.env.JWT_SECRET = "z".repeat(40);
    process.env.WL_COMPANY_JWT_SECRET = "short";
    expect(() => config.getCompanySecret()).toThrow();
    process.env.WL_COMPANY_JWT_SECRET = process.env.JWT_SECRET;
    expect(() => config.getCompanySecret()).toThrow();
    process.env.WL_COMPANY_JWT_SECRET = "k".repeat(40);
    expect(config.getCompanySecret()).toBe("k".repeat(40));
  });
});

test("PasswordHistory accepts the company user type", () => {
  const d = new PasswordHistory({ userId: "1", userType: "white-label-company", passwordHash: "h" });
  expect(d.validateSync()).toBeUndefined();
});
