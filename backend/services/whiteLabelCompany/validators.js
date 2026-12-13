const mongoose = require("mongoose");

// Allow-lists for every query field of the case endpoints. Anything not listed is ignored; bad values are a 400.
const STATUSES = ["submitted", "assigned", "in-progress", "completed", "invoiced", "cancelled"];
const VISIT_TYPES = { video: "teleconsultation", "house-call": "house-call", "in-clinic": "in-clinic" };
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;
const MAX_PAGE = 1000;

const one = (v) => (Array.isArray(v) ? undefined : v); // ?status=a&status=b is not accepted

function parseDate(v, endOfDay) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Returns { ok: true, value } or { ok: false, message }.
function parseListQuery(q = {}) {
  const out = { page: 1, limit: DEFAULT_LIMIT };
  const status = one(q.status), visit = one(q.visitType), from = one(q.from), to = one(q.to), text = one(q.q);
  if (q.status !== undefined) { if (!STATUSES.includes(status)) return { ok: false, message: "Unknown status." }; out.status = status; }
  if (q.visitType !== undefined) { if (!Object.hasOwn(VISIT_TYPES, visit)) return { ok: false, message: "Unknown visit type." }; out.serviceType = VISIT_TYPES[visit]; }
  if (q.from !== undefined) { out.from = typeof from === "string" ? parseDate(from, false) : null; if (!out.from) return { ok: false, message: "Invalid from date." }; }
  if (q.to !== undefined) { out.to = typeof to === "string" ? parseDate(to, true) : null; if (!out.to) return { ok: false, message: "Invalid to date." }; }
  if (out.from && out.to && out.from > out.to) return { ok: false, message: "From date is after to date." };
  if (q.q !== undefined) {
    if (typeof text !== "string" || text.length > 60) return { ok: false, message: "Search text is too long." };
    out.text = text.trim();
  }
  if (q.page !== undefined) {
    const p = Number(one(q.page));
    if (!Number.isInteger(p) || p < 1 || p > MAX_PAGE) return { ok: false, message: "Invalid page." };
    out.page = p;
  }
  if (q.limit !== undefined) {
    const l = Number(one(q.limit));
    if (!Number.isInteger(l) || l < 1 || l > MAX_LIMIT) return { ok: false, message: `Limit must be 1 to ${MAX_LIMIT}.` };
    out.limit = l;
  }
  return { ok: true, value: out };
}

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v) && mongoose.isValidObjectId(v);

module.exports = { parseListQuery, isObjectId, escapeRegex, STATUSES, VISIT_TYPES, MAX_LIMIT, DEFAULT_LIMIT };
