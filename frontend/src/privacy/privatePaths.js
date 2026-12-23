// The one list of private pages: pages that show health information, belong to a signed-in area, or sign in / take a
// payment. No third-party tracker (Google Tag Manager and everything it loads, the LiveChat Text widget) and not our own
// visitor tracker may run on them. Everything uses THIS list: Tag Manager, the Text widget and the reload gate
// (trackers.js, TrackerGuards.jsx), the visitor tracker (features/livechat/useVisitorTracker.js) and the server's copy in
// backend/services/liveChat/visitorNamespace.js (a backend test fails if the two differ).
//
// A prefix matches the path itself, anything under it ("/user/..."), and names that continue with a hyphen
// ("/admin-dashboard", "/white-label-company"). Case is ignored. When in doubt a path counts as private.
//
// The same rule, as one regular expression, belongs in every tag inside the Google Tag Manager container as an
// exception (see PRIVATE_PATH_REGEX below), so a tag added there later cannot fire on these pages either.
export const PRIVATE_PATH_PREFIXES = Object.freeze([
  "/video-call", // appointment call
  "/direct-video-call", // direct (link) call
  "/doctor-dashboard",
  "/user", // patient dashboard
  "/profile", // redirects to the patient dashboard
  "/admin", // also /admin-dashboard, /admin-auth
  "/superadmin", // also /superadmin-dashboard
  "/payment-admin",
  "/services-prices", // admin price editor
  "/employee", // also /employee-dashboard
  "/partner", // also /partner-dashboard, /partner-login
  "/white-label", // also /white-label-company
  // signing in and paying (fix/uat-tracker-private-pages: Tag Manager never ran on these in uat either)
  "/adminauth",
  "/doctor-login",
  "/login",
  "/pay", // also /pay/:token
  "/payment",
]);

export const PRIVATE_PATH_REGEX = new RegExp(
  `^(${PRIVATE_PATH_PREFIXES.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})([/-]|$)`,
  "i",
);

export function isPrivatePath(pathname) {
  if (typeof pathname !== "string" || pathname === "") return false;
  return PRIVATE_PATH_REGEX.test(pathname);
}

export const isPublicPath = (pathname) => !isPrivatePath(pathname);
