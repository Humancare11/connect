// The partner puts the customer's sign-in token after the # of the address: /white-label/<slug>#token=<jwt>.
// A fragment is never sent to a server and never appears in a request log. The page reads it once and removes it from
// the address bar (and so from the history entry) before doing anything else.

// Pure: the token in a hash string such as "#token=abc", or "". Accepts "#a=1&token=abc" too.
export function parseTokenFromHash(hash) {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw) return "";
  try {
    return new URLSearchParams(raw).get("token") || "";
  } catch {
    return "";
  }
}

// Reads the token from the current address and strips the hash. Returns "" when there is none.
export function takeTokenFromLocation(loc = window.location, hist = window.history) {
  const token = parseTokenFromHash(loc.hash);
  if (loc.hash) {
    try {
      hist.replaceState(hist.state, "", loc.pathname + loc.search);
    } catch {
      /* a sandboxed frame may refuse; the token is already in memory */
    }
  }
  return token;
}
