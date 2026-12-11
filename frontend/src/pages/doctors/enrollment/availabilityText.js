// The availability pickers store text: days as "Mon, Tue, Wed", hours as "09:00-17:00" (the server's
// rules in fieldRules.js). Text saved by the old free-text boxes is read where it can be.
import { WEEK_DAYS, isDaysText, isHoursText } from "./fieldRules.js";

const DAY_NAMES = [
  ["mon", "monday"], ["tue", "tues", "tuesday"], ["wed", "weds", "wednesday"], ["thu", "thur", "thurs", "thursday"],
  ["fri", "friday"], ["sat", "saturday"], ["sun", "sunday"],
];
const dayIndex = (word) => DAY_NAMES.findIndex((names) => names.includes(word.toLowerCase().replace(/\.$/, "")));

// Days in week order, written the way the server accepts them.
export const daysText = (days) => WEEK_DAYS.filter((day) => days.includes(day)).join(", ");

// The days a saved text names, or null when it cannot be read ("mornings except Sunday").
// Reads "Mon, Tue", "Monday & Friday", "Mon–Fri", "Mon to Fri" and "Sat-Mon" (wrapping past Sunday).
export function parseDays(text) {
  const value = String(text ?? "").trim();
  if (!value) return [];
  const found = new Set();
  for (const part of value.split(/\s*(?:,|&|\band\b|\/|;)\s*/i).filter(Boolean)) {
    const range = /^([a-z.]+)\s*(?:-|–|—|\bto\b)\s*([a-z.]+)$/i.exec(part);
    if (range) {
      const from = dayIndex(range[1]);
      const to = dayIndex(range[2]);
      if (from < 0 || to < 0) return null;
      for (let i = from; ; i = (i + 1) % 7) {
        found.add(WEEK_DAYS[i]);
        if (i === to) break;
      }
      continue;
    }
    const index = dayIndex(part);
    if (index < 0) return null;
    found.add(WEEK_DAYS[index]);
  }
  return WEEK_DAYS.filter((day) => found.has(day));
}

// Times every 30 minutes, as the hour selects offer them.
export const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

// "09:00" -> "09:00 AM", "17:30" -> "05:30 PM"; anything that is not a clock time comes back as it was.
export function time12(time) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? ""));
  if (!match) return String(time ?? "");
  const hour = Number(match[1]);
  return `${String(hour % 12 || 12).padStart(2, "0")}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
}

// "8 hours a day" for a start and end ("08:00 PM to 02:00 AM" counts across midnight); "" until both are chosen.
export function hoursSummary(start, end) {
  const minutes = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const a = minutes(start);
  const b = minutes(end);
  if (a === null || b === null || a === b) return "";
  const total = (b - a + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const parts = [];
  if (h) parts.push(`${h} ${h === 1 ? "hour" : "hours"}`);
  if (m) parts.push(`${m} minutes`);
  return `${parts.join(" ")} a day`;
}

export const hoursText = (start, end) => (start && end ? `${start}-${end}` : "");

// { start, end } of a saved text, or null when it cannot be read. Reads "09:00-17:00", "9:00 – 13:30"
// and "09:00 to 17:00".
export function parseHours(text) {
  const value = String(text ?? "").trim();
  if (!value) return { start: "", end: "" };
  const match = /^(\d{1,2}):(\d{2})\s*(?:-|–|—|\bto\b)\s*(\d{1,2}):(\d{2})$/i.exec(value);
  if (!match) return null;
  const pad = (n) => String(n).padStart(2, "0");
  const start = `${pad(match[1])}:${match[2]}`;
  const end = `${pad(match[3])}:${match[4]}`;
  return isHoursText(`${start}-${end}`) ? { start, end } : null;
}

// Whether the saved text is already in the pickers' own format (nothing to point out to the doctor).
export const isPickerDays = (text) => !String(text ?? "").trim() || isDaysText(text);
export const isPickerHours = (text) => !String(text ?? "").trim() || isHoursText(text);
