// Coming back to an appointment call after signing in (a phone that scanned the
// gate's QR code is usually signed out).

// A path on this site, or "". Anything a browser could read as another site
// ("https://…", "//host", "/\host", control characters) is refused.
export function safeInternalPath(value) {
  if (typeof value !== "string" || value[0] !== "/" || value[1] === "/") return "";
  // eslint-disable-next-line no-control-regex
  return /[\\\u0000-\u001f\u007f]/.test(value) ? "" : value;
}

const asRole = (role) => (role === "doctor" ? "doctor" : "user");

export const callPath = (appointmentId, role) =>
  `/video-call/${encodeURIComponent(String(appointmentId))}?role=${asRole(role)}`;

// The login page for that role, told where to come back to.
export const signInFor = (appointmentId, role) => ({
  to: asRole(role) === "doctor" ? "/doctor-login" : "/login",
  state: { from: callPath(appointmentId, role) },
});
