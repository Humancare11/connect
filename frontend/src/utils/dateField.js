// Plain-date helpers for the date field. A date is "YYYY-MM-DD" text; nothing here goes through a time zone.
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n) => String(n).padStart(2, "0");
export const toIso = (y, m, d) => `${String(y).padStart(4, "0")}-${pad(m)}-${pad(d)}`;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m is 1-12

// { y, m, d } of a real calendar date written YYYY-MM-DD, else null.
export function parseIso(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? "").trim());
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? { y, m, d } : null;
}

// "03 Dec 1984" for display; "" when the value is not a date.
export function displayDate(iso) {
  const p = parseIso(iso);
  return p ? `${pad(p.d)} ${MONTHS[p.m - 1]} ${p.y}` : "";
}

// What a person may type: 03/12/1984, 3-12-1984, 3.12.1984, 03 Dec 1984 or 1984-12-03. Returns YYYY-MM-DD or null.
export function parseTyped(text) {
  const value = String(text ?? "").trim();
  if (!value) return null;
  let y; let m; let d;
  let match = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})$/.exec(value);
  if (match) [d, m, y] = match.slice(1).map(Number);
  else if ((match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value))) [y, m, d] = match.slice(1).map(Number);
  else if ((match = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(value))) {
    d = Number(match[1]);
    y = Number(match[3]);
    m = MONTHS.findIndex((name) => match[2].toLowerCase().startsWith(name.toLowerCase())) + 1;
    if (!m) return null;
  } else return null;
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? toIso(y, m, d) : null;
}

// Moves a date by whole days or months (months keep the day where the month is long enough).
export function addDays(iso, days) {
  const p = parseIso(iso);
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return toIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export function addMonths(iso, months) {
  const p = parseIso(iso);
  const index = p.y * 12 + (p.m - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return toIso(y, m, Math.min(p.d, daysInMonth(y, m)));
}

// Keeps a date inside [min, max] (either may be empty). Dates compare as text.
export const clampDate = (iso, min, max) => (min && iso < min ? min : max && iso > max ? max : iso);
export const inRange = (iso, min, max) => (!min || iso >= min) && (!max || iso <= max);

// Today in the doctor's own calendar, and a date some years away from it.
export function todayIso(now = new Date()) {
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
export function yearsFromToday(years, now = new Date()) {
  const y = now.getFullYear() + years;
  const m = now.getMonth() + 1;
  return toIso(y, m, Math.min(now.getDate(), daysInMonth(y, m)));
}

// What leaving the box does with its text. `typed` is true only when the person typed in it: text that was
// merely copied from the date on focus is never committed, so it cannot clear or revert the date.
// Returns "keep" (nothing to do), "clear", "problem", or { set: "YYYY-MM-DD" }.
export function commitAction({ text, typed }) {
  if (text === null || text === undefined || !typed) return "keep";
  if (!String(text).trim()) return "clear";
  const iso = parseTyped(text);
  return iso ? { set: iso } : "problem";
}

// The text the box takes on focus: null when nothing changes (the focus came from picking a day, or the
// person is already typing), else the date as shown.
export function textOnFocus({ picking, text, value }) {
  if (picking || text !== null) return null;
  return displayDate(value) || String(value || "");
}
