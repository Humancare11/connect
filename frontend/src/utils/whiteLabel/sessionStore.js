// Where a white label session survives a WebView reload: sessionStorage (this tab only, gone when it closes), never a
// cookie and never localStorage. Only the refresh token is kept; the short-lived access token lives in memory.
// One entry per partner, so two partners opened in one tab cannot read each other's session.

const KEY_PREFIX = "hc.wl.session.";
const keyFor = (slug) => `${KEY_PREFIX}${String(slug || "").toLowerCase()}`;

function safeStorage() {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null; // storage blocked (some WebViews, private modes)
  }
}

export function saveRefreshToken(slug, refreshToken, storage = safeStorage()) {
  if (!storage || !refreshToken) return;
  try {
    storage.setItem(keyFor(slug), JSON.stringify({ refreshToken }));
  } catch {
    /* quota or blocked: the session then lasts until the page closes, which is acceptable */
  }
}

export function readRefreshToken(slug, storage = safeStorage()) {
  if (!storage) return "";
  try {
    const value = JSON.parse(storage.getItem(keyFor(slug)) || "null");
    return typeof value?.refreshToken === "string" ? value.refreshToken : "";
  } catch {
    return "";
  }
}

export function clearSession(slug, storage = safeStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(keyFor(slug));
  } catch {
    /* nothing to do */
  }
}
