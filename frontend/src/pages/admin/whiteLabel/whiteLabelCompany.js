// Pure helpers for the White Label companies screen (create form and list). No React, so they are tested with node --test.

export const CURRENCIES = ["inr", "usd", "eur", "gbp"];

export const EMPTY_COMPANY = {
  companyName: "",
  slug: "",
  contactPersonName: "",
  contactEmail: "",
  contactPhone: "",
  country: "",
  address: "",
  billingCurrency: "inr",
};

// "Acko General" -> "acko-general": the address name suggested from the company name (the same rule as the server).
export const slugFromName = (name) =>
  String(name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;

// The address name the form will send: what was typed, or the suggestion while it has not been edited by hand.
export const effectiveSlug = (form, slugEdited) => (slugEdited ? String(form.slug || "").trim().toLowerCase() : slugFromName(form.companyName));

// The first thing wrong with the create form, or "" when it can be sent.
export function createProblem(form, slugEdited = false) {
  if (!String(form.companyName || "").trim()) return "Enter the company name.";
  const slug = effectiveSlug(form, slugEdited);
  if (!SLUG_RE.test(slug)) return "The address name may only have lower-case letters, numbers and hyphens, and must start with a letter or number.";
  const email = String(form.contactEmail || "").trim();
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid contact email.";
  if (!CURRENCIES.includes(String(form.billingCurrency || "").toLowerCase())) return "Choose a billing currency.";
  return "";
}

// What is sent to POST /api/superadmin/white-label/partners. Never includes a login, a kind or any settings.
export function toCreatePayload(form, slugEdited = false) {
  return {
    companyName: String(form.companyName).trim(),
    slug: effectiveSlug(form, slugEdited),
    contactPersonName: String(form.contactPersonName || "").trim(),
    contactEmail: String(form.contactEmail || "").trim(),
    contactPhone: String(form.contactPhone || "").trim(),
    country: String(form.country || "").trim(),
    address: String(form.address || "").trim(),
    billingCurrency: String(form.billingCurrency || "inr").toLowerCase(),
  };
}

// The address of the company's booking page, shown in the list.
export const pagePath = (slug) => `/white-label/${slug}`;

// A one-line state for the list: "Live", "Test", "Draft", or "Disabled" when the company is switched off as a whole.
export function stateLabel(row) {
  if (!row.active) return "Disabled";
  if (!row.enabled) return "Draft";
  return row.status === "live" ? "Live" : row.status === "test" ? "Test" : "Draft";
}
