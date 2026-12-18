const { isProduction } = require("./config");

const ACCESS_COOKIE = "wlc_access";
const REFRESH_COOKIE = "wlc_refresh";
const BASE = "/api/white-label-company";
const ACCESS_PATH = BASE;
const REFRESH_PATH = `${BASE}/v1/auth`;
const ACCESS_MS = 15 * 60 * 1000;
const SESSION_MS = 8 * 60 * 60 * 1000;

function opts(path, maxAge) {
  const prod = isProduction();
  return { httpOnly: true, secure: prod, sameSite: prod ? "none" : "lax", path, maxAge };
}

function setAuthCookies(res, { access, refresh, refreshMaxAge }) {
  res.cookie(ACCESS_COOKIE, access, opts(ACCESS_PATH, ACCESS_MS));
  res.cookie(REFRESH_COOKIE, refresh, opts(REFRESH_PATH, refreshMaxAge));
}

function clearAuthCookies(res) {
  const { maxAge, ...a } = opts(ACCESS_PATH);
  const { maxAge: m2, ...r } = opts(REFRESH_PATH);
  res.clearCookie(ACCESS_COOKIE, a);
  res.clearCookie(REFRESH_COOKIE, r);
}

module.exports = { ACCESS_COOKIE, REFRESH_COOKIE, ACCESS_MS, SESSION_MS, setAuthCookies, clearAuthCookies };
