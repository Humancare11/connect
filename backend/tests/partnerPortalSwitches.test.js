// The new partner dashboard's switches: off by default, off on any unclear value, and readable only by the right login.
// In-memory MongoDB only.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { startPartnerApi } = require("./helpers/partnerApi");

const NAMES = ["PARTNER_PORTAL_V2", "PARTNER_PORTAL_VIDEO", "PARTNER_CASE_ADMIN_EMAIL", "PARTNER_CASE_DOCTOR_EMAIL"];
const setAll = (value) => NAMES.forEach((name) => { if (value === undefined) delete process.env[name]; else process.env[name] = value; });
const saved = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));

const PARTNER_URL = "/api/partner/portal/config";
const ADMIN_URL = "/api/admin/partner-cases/portal/config";
const PARTNER_OFF = { enabled: false, video: false };
const ADMIN_OFF = { enabled: false, video: false, caseAdminEmail: false, doctorEmail: false };

describe("partner dashboard switches", () => {
  let api, partner, admin;
  before(async () => {
    api = await startPartnerApi();
    partner = (await api.company("SW-1")).token;
    admin = await api.staff("admin");
  });
  after(async () => {
    for (const name of NAMES) { if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name]; }
    await api.stop();
  });
  beforeEach(() => setAll(undefined));

  const read = async () => [(await api.call("GET", PARTNER_URL, { token: partner })).body, (await api.call("GET", ADMIN_URL, { token: admin })).body];

  test("all off when nothing is set", async () => {
    assert.deepEqual(await read(), [PARTNER_OFF, ADMIN_OFF]);
  });

  test("any value other than true is off", async () => {
    for (const value of ["", " ", "false", "0", "1", "yes", "on", "tru", "true;", "enabled", "null", "undefined"]) {
      setAll(value);
      assert.deepEqual(await read(), [PARTNER_OFF, ADMIN_OFF], JSON.stringify(value));
    }
  });

  test("true turns them on, in any case and with spaces, without a restart", async () => {
    setAll(" True ");
    assert.deepEqual(await read(), [{ enabled: true, video: true }, { enabled: true, video: true, caseAdminEmail: true, doctorEmail: true }]);
    setAll(undefined);
    assert.deepEqual(await read(), [PARTNER_OFF, ADMIN_OFF]);
  });

  test("video stays off while the dashboard is off", async () => {
    process.env.PARTNER_PORTAL_VIDEO = "true";
    assert.deepEqual(await read(), [PARTNER_OFF, ADMIN_OFF]);
  });

  test("the admin email switch works on its own, and partners are not told about it", async () => {
    process.env.PARTNER_CASE_ADMIN_EMAIL = "true";
    assert.deepEqual(await read(), [PARTNER_OFF, { ...ADMIN_OFF, caseAdminEmail: true }]);
    process.env.PARTNER_CASE_ADMIN_EMAIL = "";
    process.env.PARTNER_CASE_DOCTOR_EMAIL = "true";
    assert.deepEqual(await read(), [PARTNER_OFF, { ...ADMIN_OFF, doctorEmail: true }]);
  });

  test("the answer is never cached", async () => {
    for (const [url, token] of [[PARTNER_URL, partner], [ADMIN_URL, admin]]) {
      assert.equal((await api.call("GET", url, { token })).headers.get("cache-control"), "no-store");
    }
  });

  test("no login is 401; the wrong kind of login is refused", async () => {
    for (const url of [PARTNER_URL, ADMIN_URL]) assert.equal((await api.call("GET", url)).status, 401);
    assert.equal((await api.call("GET", ADMIN_URL, { token: partner })).status, 403);
    assert.equal((await api.call("GET", PARTNER_URL, { token: admin })).status, 401);
    assert.equal((await api.call("GET", ADMIN_URL, { token: await api.staff("employeeadmin") })).status, 403);
  });

  test("the admin case routes around it still answer as before", async () => {
    assert.equal((await api.call("GET", "/api/admin/partner-cases/portal", { token: admin })).status, 404);
    assert.equal((await api.call("GET", "/api/admin/partner-cases/stats", { token: admin })).status, 200);
  });
});
