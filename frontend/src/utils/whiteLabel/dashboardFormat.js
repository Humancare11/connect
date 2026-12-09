// Small display helpers for the white label dashboard pages. Plain functions (no React) so they can be tested with
// `node --test` (see dashboardFormat.test.mjs).

// "Good morning" / "Good afternoon" / "Good evening", like the patient dashboard.
export function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// "2026-12-31" -> "31 Dec 2026". The policy date is a calendar day, so it is read as UTC and never shifts a day.
// Returns "" for anything that is not a real YYYY-MM-DD date.
export function formatPolicyDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCDate() !== Number(m[3])) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(d);
}

// "5m ago", "3h ago", "2d ago", or for a time still ahead "in 5m", "in 3h", "in 2d". "" when there is no valid time.
export function timeAgo(value, now = Date.now()) {
  const stamp = new Date(value || "").getTime();
  if (!value || Number.isNaN(stamp)) return "";
  const diff = now - stamp;
  const ahead = diff < 0;
  const m = Math.floor(Math.abs(diff) / 60000);
  if (m < 1) return "Just now";
  const span = m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
  return ahead ? `in ${span}` : `${span} ago`;
}

// The appointment card avatar: "Dr Meera Rao" -> "M" (a leading "Dr"/"Dr." is skipped); "" when no doctor is assigned
// yet, so the card shows a neutral placeholder instead of a letter.
export function doctorInitial(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  const first = /^dr\.?$/i.test(words[0] || "") ? words[1] : words[0];
  return first ? first.charAt(0).toUpperCase() : "";
}
