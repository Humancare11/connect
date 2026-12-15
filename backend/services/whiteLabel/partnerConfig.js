// The one place that knows the defaults and the rules of Partner.whiteLabel. Reading code uses getConfig(); the
// Super Admin route uses sanitizeSettings(). Nothing here touches the database.
const { fail } = require("./errors");

const SERVICES = ["video", "house-call", "in-clinic"];
const DOCUMENT_TYPES = ["prescription", "consultationReport", "certificate", "medicalReport"];
// Webhook events a partner can subscribe to (Phase 5, services/whiteLabel/webhookService.js).
const WEBHOOK_EVENTS = [
  "booking.created",
  "appointment.assigned",
  "appointment.confirmed",
  "appointment.rescheduled",
  "appointment.cancelled",
  "appointment.completed",
  "documents.ready",
];
const STATUSES = ["draft", "test", "live"];
const CURRENCIES = ["inr", "usd", "eur", "gbp"];
const SLOT_MINUTES = [15, 20, 30, 60];
const DEFAULT_SPECIALTIES = ["General Practitioner", "Pediatrics", "Dermatology"];
const MAX_ORIGINS = 10;
const MAX_SPECIALTIES = 60;
const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const DEFAULTS = Object.freeze({
  enabled: false,
  status: "draft",
  theme: { primary: "#12467A", primaryDark: "#0A2A4D", primarySoft: "#E8F0FA", logoKey: "" },
  allowedOrigins: [],
  keys: [],
  webhook: { url: "", events: [] },
  services: [...SERVICES],
  specialties: [...DEFAULT_SPECIALTIES],
  sharedDocuments: [],
  eligibility: { mode: "token", verifyUrl: "", timeoutMs: 3000, cacheSeconds: 600 },
  booking: { windowStart: "08:00", windowEnd: "22:00", slotMinutes: 30, maxPerSlot: 3 },
  notifications: { patientEmail: false, patientPush: false },
  priceDisplay: { amount: null, currency: "inr" },
  invoice: { billToName: "", address: "", taxId: "", paymentTerms: "" },
});

// WHITE_LABEL_ENV=staging marks the UAT/staging backend. Unset means production, the safe side: a test partner can
// never open a session on production just because someone forgot a variable.
const isStaging = () => String(process.env.WHITE_LABEL_ENV || "").trim().toLowerCase() === "staging";

// WL_BOOKING_STRICT_ADDRESS turns on the full location rules for house calls and clinic visits (address and ZIP both
// required). Off (the default) accepts the body an older page sends, so the backend can be deployed before the page.
// This is the only place the variable is read.
const isStrictAddress = () => /^(1|true|on|yes)$/i.test(String(process.env.WL_BOOKING_STRICT_ADDRESS || "").trim());

// The first default colour (before the brand set existed). A partner still on it, with no dark/soft colour saved,
// gets the new default blue set instead of an indigo main colour next to a blue dark/soft pair.
const LEGACY_PRIMARY = "#2B3FA3";

const toPlain = (value) => (value && typeof value.toObject === "function" ? value.toObject() : value || {});

// The three brand colours of the page (the design's --b, --bd, --bs): main, dark (gradients, headings on soft) and soft
// (tinted backgrounds). Missing dark/soft colours of a custom main colour are worked out from it so the page stays
// readable; the default blue keeps the design's exact values.
function brandColours(theme = {}) {
  const saved = (v) => (HEX_COLOUR.test(String(v || "")) ? String(v).toUpperCase() : "");
  let main = saved(theme.primary);
  let dark = saved(theme.primaryDark);
  let soft = saved(theme.primarySoft);
  if (!main || (main === LEGACY_PRIMARY && !dark && !soft)) {
    main = DEFAULTS.theme.primary;
    dark = dark || DEFAULTS.theme.primaryDark;
    soft = soft || DEFAULTS.theme.primarySoft;
  }
  return {
    main,
    dark: dark || mixHex(main, "#000000", 0.55),
    soft: soft || mixHex(main, "#FFFFFF", 0.9),
  };
}

// `amount` of `towards` mixed into `hex` (0 = hex, 1 = towards), as "#RRGGBB".
function mixHex(hex, towards, amount) {
  const read = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [read(hex), read(towards)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

// The partner's white label settings with every default filled in. Never returns the Mongoose subdocument itself.
function getConfig(partner) {
  const wl = toPlain(partner?.whiteLabel);
  const pick = (key) => ({ ...DEFAULTS[key], ...toPlain(wl[key]) });
  return {
    enabled: wl.enabled === true,
    status: STATUSES.includes(wl.status) ? wl.status : DEFAULTS.status,
    theme: pick("theme"),
    brand: brandColours(toPlain(wl.theme)),
    allowedOrigins: Array.isArray(wl.allowedOrigins) ? wl.allowedOrigins : [],
    keys: Array.isArray(wl.keys) ? wl.keys : [],
    testKeyPair: wl.testKeyPair || null,
    webhook: { ...DEFAULTS.webhook, ...toPlain(wl.webhook) },
    services: Array.isArray(wl.services) && wl.services.length ? wl.services : [...DEFAULTS.services],
    specialties: Array.isArray(wl.specialties) && wl.specialties.length ? wl.specialties : [...DEFAULTS.specialties],
    sharedDocuments: Array.isArray(wl.sharedDocuments) ? wl.sharedDocuments : [],
    eligibility: pick("eligibility"),
    booking: pick("booking"),
    notifications: pick("notifications"),
    priceDisplay: pick("priceDisplay"),
    invoice: pick("invoice"),
  };
}

// True for a white label company: kind "white-label", or no kind at all but a whiteLabel object (a partner saved before
// `kind` existed). A partner marked "standard" is never one, whatever its whiteLabel object says. Keep in step with
// WHITE_LABEL_FILTER (models/Partner.js).
function isWhiteLabelPartner(partner) {
  if (!partner) return false;
  if (partner.kind === "white-label") return true;
  return (partner.kind === undefined || partner.kind === null) && partner.whiteLabel != null;
}

// Throws unless this partner may open sessions right now. A standard partner never may, even with whiteLabel.enabled set.
function assertPartnerOpen(partner, config = getConfig(partner)) {
  if (!isWhiteLabelPartner(partner) || partner.status !== "active" || !config.enabled) throw fail("partner_disabled", 403);
  if (config.status === "live") return config;
  if (config.status === "test" && isStaging()) return config;
  throw fail("partner_not_live", 403);
}

const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

// Only https origins (http://localhost outside production, for development), as plain origins with no path.
function cleanOrigin(value, { production }) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && !production && url.protocol === "http:")) return null;
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

function cleanHttpsUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    if (url.protocol !== "https:" || url.username || url.password || url.hash) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const text = (value, max) =>
  String(value == null ? "" : value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);

const has = (obj, key) => obj && typeof obj === "object" && Object.prototype.hasOwnProperty.call(obj, key);

// Validates a Super Admin edit. Returns { patch, errors }: `patch` holds only the fields that were sent and are valid,
// as { "dotted.path": value } ready for doc.set(); `errors` lists what was refused. Status and keys are NOT handled
// here (they have their own checks in the route, because they depend on stored state).
function sanitizeSettings(body, { production = process.env.NODE_ENV === "production" } = {}) {
  const patch = {};
  const errors = [];
  const src = body && typeof body === "object" ? body : {};

  if (has(src, "enabled")) {
    if (typeof src.enabled === "boolean") patch.enabled = src.enabled;
    else errors.push("enabled must be true or false.");
  }

  if (has(src, "theme")) {
    const t = src.theme || {};
    if (has(t, "primary")) {
      if (HEX_COLOUR.test(String(t.primary))) patch["theme.primary"] = String(t.primary).toUpperCase();
      else errors.push("Primary colour must look like #2B3FA3.");
    }
    for (const [field, label] of [["primaryDark", "Dark colour"], ["primarySoft", "Soft colour"]]) {
      if (!has(t, field)) continue;
      // Empty means "work it out from the main colour".
      if (t[field] === "" || t[field] === null) patch[`theme.${field}`] = "";
      else if (HEX_COLOUR.test(String(t[field]))) patch[`theme.${field}`] = String(t[field]).toUpperCase();
      else errors.push(`${label} must look like #0A2A4D.`);
    }
    if (has(t, "logoKey")) patch["theme.logoKey"] = text(t.logoKey, 500);
  }

  if (has(src, "allowedOrigins")) {
    const list = Array.isArray(src.allowedOrigins) ? src.allowedOrigins : null;
    if (!list || list.length > MAX_ORIGINS) {
      errors.push(`Allowed origins must be a list of at most ${MAX_ORIGINS}.`);
    } else {
      const cleaned = list.map((o) => cleanOrigin(o, { production }));
      if (cleaned.includes(null)) errors.push("Every allowed origin must be a plain https origin, e.g. https://www.example.com.");
      else patch.allowedOrigins = [...new Set(cleaned)];
    }
  }

  if (has(src, "services")) {
    const list = Array.isArray(src.services) ? [...new Set(src.services)] : null;
    if (!list || !list.length || list.some((s) => !SERVICES.includes(s))) {
      errors.push(`Enable at least one service of: ${SERVICES.join(", ")}.`);
    } else patch.services = list;
  }

  if (has(src, "specialties")) {
    const list = Array.isArray(src.specialties) ? [...new Set(src.specialties.map((s) => text(s, 120)))] : null;
    if (!list || !list.length || list.length > MAX_SPECIALTIES || list.some((s) => !s)) {
      errors.push(`Choose between 1 and ${MAX_SPECIALTIES} specialties.`);
    } else patch.specialties = list;
  }

  if (has(src, "sharedDocuments")) {
    const list = Array.isArray(src.sharedDocuments) ? [...new Set(src.sharedDocuments)] : null;
    if (!list || list.some((d) => !DOCUMENT_TYPES.includes(d))) errors.push("Unknown document type in sharedDocuments.");
    else patch.sharedDocuments = list;
  }

  if (has(src, "eligibility")) {
    const e = src.eligibility || {};
    if (has(e, "mode")) {
      if (["token", "verifyUrl"].includes(e.mode)) patch["eligibility.mode"] = e.mode;
      else errors.push("Eligibility mode must be token or verifyUrl.");
    }
    if (has(e, "verifyUrl")) {
      const raw = text(e.verifyUrl, 1000);
      if (!raw) patch["eligibility.verifyUrl"] = "";
      else {
        const url = cleanHttpsUrl(raw);
        if (url) patch["eligibility.verifyUrl"] = url;
        else errors.push("The verify URL must be a https address.");
      }
    }
  }

  if (has(src, "booking")) {
    const b = src.booking || {};
    const next = {};
    if (has(b, "windowStart")) next.windowStart = String(b.windowStart);
    if (has(b, "windowEnd")) next.windowEnd = String(b.windowEnd);
    if (has(b, "slotMinutes")) next.slotMinutes = Number(b.slotMinutes);
    if (has(b, "maxPerSlot")) next.maxPerSlot = Number(b.maxPerSlot);
    let ok = true;
    for (const k of ["windowStart", "windowEnd"]) {
      if (has(next, k) && !HHMM.test(next[k])) {
        errors.push(`${k} must look like 08:00.`);
        ok = false;
      }
    }
    if (has(next, "slotMinutes") && !SLOT_MINUTES.includes(next.slotMinutes)) {
      errors.push(`slotMinutes must be one of ${SLOT_MINUTES.join(", ")}.`);
      ok = false;
    }
    if (has(next, "maxPerSlot") && !(Number.isInteger(next.maxPerSlot) && next.maxPerSlot >= 1 && next.maxPerSlot <= 50)) {
      errors.push("maxPerSlot must be a whole number from 1 to 50.");
      ok = false;
    }
    if (ok) for (const [k, v] of Object.entries(next)) patch[`booking.${k}`] = v;
  }

  if (has(src, "notifications")) {
    const n = src.notifications || {};
    for (const k of ["patientEmail", "patientPush"]) {
      if (!has(n, k)) continue;
      if (typeof n[k] === "boolean") patch[`notifications.${k}`] = n[k];
      else errors.push(`${k} must be true or false.`);
    }
  }

  if (has(src, "priceDisplay")) {
    const p = src.priceDisplay || {};
    if (has(p, "amount")) {
      if (p.amount === null || p.amount === "") patch["priceDisplay.amount"] = null;
      else if (Number.isFinite(Number(p.amount)) && Number(p.amount) >= 0 && Number(p.amount) <= 10_000_000) {
        patch["priceDisplay.amount"] = Number(p.amount);
      } else errors.push("Price must be a number of 0 or more, or empty to use the specialty price.");
    }
    if (has(p, "currency")) {
      if (CURRENCIES.includes(String(p.currency).toLowerCase())) patch["priceDisplay.currency"] = String(p.currency).toLowerCase();
      else errors.push(`Currency must be one of ${CURRENCIES.join(", ")}.`);
    }
  }

  if (has(src, "webhook")) {
    const w = src.webhook || {};
    if (has(w, "url")) {
      const raw = text(w.url, 1000);
      if (!raw) patch["webhook.url"] = "";
      else {
        const url = cleanHttpsUrl(raw);
        if (url) patch["webhook.url"] = url;
        else errors.push("The webhook URL must be a https address.");
      }
    }
    if (has(w, "events")) {
      const list = Array.isArray(w.events) ? [...new Set(w.events)] : null;
      if (!list || list.some((e) => !WEBHOOK_EVENTS.includes(e))) errors.push(`Webhook events must be from: ${WEBHOOK_EVENTS.join(", ")}.`);
      else patch["webhook.events"] = list;
    }
  }

  if (has(src, "invoice")) {
    const i = src.invoice || {};
    const limits = { billToName: 200, address: 500, taxId: 100, paymentTerms: 300 };
    for (const [k, max] of Object.entries(limits)) if (has(i, k)) patch[`invoice.${k}`] = text(i[k], max);
  }

  return { patch, errors };
}

module.exports = {
  SERVICES,
  DOCUMENT_TYPES,
  WEBHOOK_EVENTS,
  STATUSES,
  CURRENCIES,
  DEFAULTS,
  DEFAULT_SPECIALTIES,
  getConfig,
  brandColours,
  assertPartnerOpen,
  isWhiteLabelPartner,
  isStrictAddress,
  sanitizeSettings,
  cleanOrigin,
  cleanHttpsUrl,
  isStaging,
  minutes,
};
