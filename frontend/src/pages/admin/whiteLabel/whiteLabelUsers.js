// Helpers for the "Dashboard users" panel of a white label company (Super Admin).
export const MAX_USERS = 10;

export const USER_STATE = { invited: "Invited", active: "Active", disabled: "Disabled" };
export const userStateLabel = (u) => (u.locked && u.status === "active" ? "Locked" : USER_STATE[u.status] || "Unknown");

export const EMPTY_USER = { name: "", email: "" };

export function addUserProblem(form, count) {
  if (count >= MAX_USERS) return `A company can have at most ${MAX_USERS} users.`;
  if (!String(form.name || "").trim()) return "Enter the person's name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(form.email || "").trim())) return "Enter a valid email address.";
  return "";
}

export const toAddPayload = (form) => ({ name: String(form.name).trim(), email: String(form.email).trim().toLowerCase() });

// What to tell the admin after an invite or reset. Links are never shown: they are only emailed.
export function mailOutcome(kind, user, emailSent) {
  const what = kind === "reset" ? "reset link" : "invite";
  if (emailSent) return { ok: true, text: `The ${what} was emailed to ${user.email}.` };
  return {
    ok: false,
    text: `The ${what} could not be emailed to ${user.email}. Check the email settings, then use ${kind === "reset" ? "Send reset link" : "Resend invite"} to try again.`,
  };
}

// Which actions a row offers.
export function userActions(u) {
  return {
    resend: u.status === "invited",
    reset: u.status === "active",
    toggle: u.status === "disabled" ? "Enable" : "Disable",
  };
}
