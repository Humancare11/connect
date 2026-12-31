// Pure helpers for the admin Clinic Listings screens (list and detail). Unit tested.
import { Country } from "country-state-city";
import { stateName } from "../doctors/enrollment/fieldRules.js";

const text = (value) => (value === undefined || value === null ? "" : String(value).trim());

// The list request for the filters kept in the page address.
export function listingQuery(filters) {
  const f = filters || {};
  const query = { page: Math.max(1, Number.parseInt(f.page, 10) || 1), limit: 20 };
  for (const key of ["q", "status", "clinicType", "country"]) if (text(f[key])) query[key] = text(f[key]);
  if (["7", "30", "90"].includes(f.range)) query.days = Number(f.range);
  if (f.range === "custom") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(text(f.from))) query.from = text(f.from);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text(f.to))) query.to = text(f.to);
  }
  return query;
}

export function showingText(page, limit, total) {
  if (!total) return "Showing 0 of 0";
  const first = (page - 1) * limit + 1;
  const last = Math.min(total, page * limit);
  return `Showing ${first}–${last} of ${total}`;
}

// Only a plain address becomes a mailto link; anything odd in older records is shown as text.
export const isMailtoSafe = (value) => /^[^\s@<>"'?&#%]+@[^\s@<>"'?&#%]+\.[^\s@<>"'?&#%]+$/.test(text(value));

// Only http(s) web addresses become links.
export function websiteHref(value) {
  const raw = text(value);
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
export const websiteLabel = (value) => text(value).replace(/^https?:\/\//i, "").replace(/\/$/, "");

export const STATUS_LABELS = { new: "New", contacted: "Contacted", approved: "Approved", closed: "Closed" };
export const statusLabel = (status) => STATUS_LABELS[status] || text(status) || "New";

// Services as chips: resolves "Other" to customSpecialty when present, and splits older text records on commas/semicolons/lines.
export function servicesOf(listing) {
  const l = listing || {};
  const raw = Array.isArray(l.serviceList) && l.serviceList.length
    ? l.serviceList.map(text).filter(Boolean)
    : text(l.services).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  const custom = text(l.customSpecialty);
  if (!custom) return raw;
  const resolved = raw.map((s) => (s.toLowerCase() === "other" ? custom : s));
  if (!resolved.some((s) => s.toLowerCase() === custom.toLowerCase())) resolved.push(custom);
  const seen = new Set();
  return resolved.filter((s) => {
    const key = s.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const phoneOf = (listing) => [text(listing?.phoneCode), text(listing?.phone)].filter(Boolean).join(" ");

export function countryOf(listing) {
  const iso = text(listing?.countryIso);
  return (iso && Country.getCountryByCode(iso)?.name) || text(listing?.country);
}
export const stateOf = (listing) => (listing?.state ? stateName(listing.countryIso || listing.country, listing.state) : "");

// "City, State, Country" for the header.
export const placeLine = (listing) => [text(listing?.city), stateOf(listing), countryOf(listing)].filter(Boolean).join(", ");

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// "Updated by doctor 10 Dec 2026", only when the doctor has changed the listing since sending it.
export function doctorUpdatedText(listing) {
  if (!listing?.doctorUpdatedAt) return "";
  const date = new Date(listing.doctorUpdatedAt);
  if (Number.isNaN(date.getTime())) return "";
  return `Updated by doctor ${date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`;
}
