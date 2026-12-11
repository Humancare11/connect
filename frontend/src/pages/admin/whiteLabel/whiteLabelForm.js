// Pure helpers for the White Label settings form: turn what the server sent into editable form values and back.
// Kept free of React so they can be unit tested.

export const SERVICE_LABELS = { video: "Video consultation", "house-call": "House call", "in-clinic": "Clinic visit" };
export const DOCUMENT_LABELS = {
  prescription: "Prescriptions",
  consultationReport: "Consultation reports",
  certificate: "Medical certificates",
  medicalReport: "Medical reports",
};

// Server settings -> form values (every input is a string, boolean or array, never undefined).
export function toForm(settings) {
  const s = settings || {};
  return {
    enabled: !!s.enabled,
    status: s.status || "draft",
    primary: s.theme?.primary || "#12467A",
    primaryDark: s.theme?.primaryDark || "#0A2A4D",
    primarySoft: s.theme?.primarySoft || "#E8F0FA",
    logoKey: s.theme?.logoKey || "",
    allowedOrigins: (s.allowedOrigins || []).join("\n"),
    services: s.services || [],
    specialties: s.specialties || [],
    sharedDocuments: s.sharedDocuments || [],
    eligibilityMode: s.eligibility?.mode || "token",
    verifyUrl: s.eligibility?.verifyUrl || "",
    windowStart: s.booking?.windowStart || "08:00",
    windowEnd: s.booking?.windowEnd || "22:00",
    slotMinutes: String(s.booking?.slotMinutes ?? 30),
    maxPerSlot: String(s.booking?.maxPerSlot ?? 3),
    patientEmail: !!s.notifications?.patientEmail,
    patientPush: !!s.notifications?.patientPush,
    priceAmount: s.priceDisplay?.amount == null ? "" : String(s.priceDisplay.amount),
    priceCurrency: s.priceDisplay?.currency || "inr",
    billToName: s.invoice?.billToName || "",
    invoiceAddress: s.invoice?.address || "",
    taxId: s.invoice?.taxId || "",
    paymentTerms: s.invoice?.paymentTerms || "",
  };
}

// Form values -> the body for PUT. The server validates again; this only shapes the data.
export function toPayload(form) {
  return {
    enabled: form.enabled,
    status: form.status,
    theme: { primary: form.primary.trim(), primaryDark: form.primaryDark.trim(), primarySoft: form.primarySoft.trim(), logoKey: form.logoKey.trim() },
    allowedOrigins: form.allowedOrigins.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean),
    services: form.services,
    specialties: form.specialties,
    sharedDocuments: form.sharedDocuments,
    eligibility: { mode: form.eligibilityMode, verifyUrl: form.verifyUrl.trim() },
    booking: {
      windowStart: form.windowStart,
      windowEnd: form.windowEnd,
      slotMinutes: Number(form.slotMinutes),
      maxPerSlot: Number(form.maxPerSlot),
    },
    notifications: { patientEmail: form.patientEmail, patientPush: form.patientPush },
    priceDisplay: { amount: form.priceAmount.trim() === "" ? null : Number(form.priceAmount), currency: form.priceCurrency },
    invoice: {
      billToName: form.billToName,
      address: form.invoiceAddress,
      taxId: form.taxId,
      paymentTerms: form.paymentTerms,
    },
  };
}

// Adds or removes one value in a list (immutable), used by the check-box groups.
export function toggleInList(list, value) {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

// A plain-language problem with the form, or "" when it can be sent. The server remains the authority.
export function firstProblem(form) {
  if (form.services.length === 0) return "Enable at least one service.";
  if (form.specialties.length === 0) return "Choose at least one specialty.";
  if (!/^#[0-9a-fA-F]{6}$/.test(form.primary.trim())) return "Main colour must look like #12467A.";
  if (!/^#[0-9a-fA-F]{6}$/.test(form.primaryDark.trim())) return "Dark colour must look like #0A2A4D.";
  if (!/^#[0-9a-fA-F]{6}$/.test(form.primarySoft.trim())) return "Soft colour must look like #E8F0FA.";
  if (form.windowStart >= form.windowEnd) return "The booking window must end after it starts.";
  if (form.eligibilityMode === "verifyUrl" && !/^https:\/\//i.test(form.verifyUrl.trim())) return "The verify URL must start with https://.";
  const amount = form.priceAmount.trim();
  if (amount !== "" && !(Number.isFinite(Number(amount)) && Number(amount) >= 0)) return "Price must be a number or empty.";
  return "";
}
