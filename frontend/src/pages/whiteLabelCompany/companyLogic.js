// Pure helpers for the white label company dashboard (no React, no network), so they can be tested on their own.

export const BASE = "/white-label-company";
export const PAGE_SIZE = 20;

// The case statuses as a company sees them. "invoiced" is shown as Completed: invoices are not part of this dashboard.
export const STATUS_LABELS = {
  submitted: "Submitted",
  assigned: "Doctor assigned",
  "in-progress": "In progress",
  completed: "Completed",
  invoiced: "Completed",
  cancelled: "Cancelled",
};
export const STATUS_ORDER = ["submitted", "assigned", "in-progress", "completed", "cancelled"];
export const STATUS_FILTERS = ["submitted", "assigned", "in-progress", "completed", "invoiced", "cancelled"];
export const VISIT_LABELS = { video: "Video visit", "house-call": "House call", "in-clinic": "Clinic visit" };

export const statusLabel = (s) => STATUS_LABELS[s] || "Unknown";
export const visitLabel = (v) => VISIT_LABELS[v] || "Visit";

// Calls whose own 401 means "wrong details" or "no session", not "refresh and retry".
const AUTH_URL_RE = /\/v1\/auth\/(login|refresh|logout|set-password|forgot)\b/;
export const isAuthUrl = (url) => AUTH_URL_RE.test(String(url || ""));

export const EMPTY_FILTERS = Object.freeze({ status: "", visitType: "", from: "", to: "", q: "", page: 1 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// The filters held in the address (?status=...&page=2), checked against the same allow-lists the server uses.
export function filtersFromSearch(search) {
  const p = new URLSearchParams(String(search || ""));
  const out = { ...EMPTY_FILTERS };
  const status = p.get("status") || "";
  if (STATUS_FILTERS.includes(status)) out.status = status;
  const visit = p.get("visitType") || "";
  if (Object.hasOwn(VISIT_LABELS, visit)) out.visitType = visit;
  for (const k of ["from", "to"]) { const v = p.get(k) || ""; if (DATE_RE.test(v)) out[k] = v; }
  out.q = (p.get("q") || "").trim().slice(0, 60);
  const page = Number(p.get("page"));
  if (Number.isInteger(page) && page >= 1 && page <= 1000) out.page = page;
  return out;
}

// Only non-empty values go into the address / the request.
export function searchFromFilters(f) {
  const p = new URLSearchParams();
  for (const k of ["status", "visitType", "from", "to", "q"]) if (f[k]) p.set(k, f[k]);
  if (f.page > 1) p.set("page", String(f.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const requestParams = (f) => ({ ...Object.fromEntries(new URLSearchParams(searchFromFilters(f))), limit: PAGE_SIZE });

export const hasFilters = (f) => !!(f.status || f.visitType || f.from || f.to || f.q);

export function dateProblem(f) {
  if (f.from && f.to && f.from > f.to) return "The From date is after the To date.";
  return "";
}

// Shown date: "12 Dec 2026, 14:05" in the browser's time zone; "" for a missing or bad value.
export function formatWhen(iso, withTime = true) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  const opt = withTime ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" };
  return d.toLocaleString("en-GB", opt);
}

// "2026-12-20" + "10:00" -> readable; plain text when it cannot be parsed.
export function formatPreferred(date, time, asap) {
  if (asap) return "As soon as possible";
  return [formatWhen(`${date}T00:00:00`, false) || date, time].filter(Boolean).join(", ");
}

export function newPasswordProblem(password, confirm) {
  if (!password || password.length < 8) return "Use at least 8 characters.";
  if (password !== confirm) return "The two passwords do not match.";
  return "";
}

export const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());

// A readable message for a failed request. Never shows server internals.
export function errorMessage(err, fallback = "Something went wrong. Please try again.") {
  const status = err?.response?.status;
  if (!err?.response) return "Could not reach the server. Check your connection and try again.";
  if (status === 429) return err.response.data?.message || "Too many attempts. Please wait a few minutes and try again.";
  const msg = err.response.data?.message;
  return typeof msg === "string" && msg && status < 500 ? msg : fallback;
}

// The one-time token from the email link, held in memory only (never storage, never the address bar) until it is used.
export const tokenHolder = (() => {
  let token = "";
  return { get: () => token, set: (v) => { token = String(v || ""); }, clear: () => { token = ""; } };
})();
