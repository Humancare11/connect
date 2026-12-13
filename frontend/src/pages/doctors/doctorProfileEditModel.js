// Pure parts of the doctor's own edit form (no React): the starting values, what is sent, and which fields are wrong.
// It reuses the admin form's model (same fields, same shared rules) and adds the doctor's save rules.
import { hasStates, isUsCountry, missingLicenceFiles, validateEnrollmentFields } from "./enrollment/fieldRules.js";
import {
  REQUIRED, ERROR_KEY, blank, buildInitial, buildPayload, changedGroups, computeErrors, groupKeys, isoOf,
} from "../admin/adminEditFormModel.js";
import { withPendingChanges } from "./pendingChanges.js";

export { ERROR_KEY, blank, changedGroups, groupKeys };

// How a save behaves: "staged" (approved: waits for an admin), "resubmit" (rejected: full form, back to review),
// "live" (not approved yet: saved straight into the application).
export function saveMode(e) {
  if (e?.approvalStatus === "approved") return "staged";
  if (e?.approvalStatus === "rejected") return "resubmit";
  return "live";
}
export const SAVE_TEXT = { staged: "Save changes", resubmit: "Save and resubmit", live: "Save changes" };
export const MODE_NOTE = {
  staged: "Changes need admin approval. Your current profile stays active until they are approved.",
  resubmit: "Your application goes back to review when you resubmit. Fields with * are required.",
  live: "Your changes are saved to your application. Fields with * are required.",
};

// Old-form (version 1) records also keep these; the wizard (version 2) does not ask for them.
export const V1_FIELDS = ["clinicName", "clinicAddress", "ifscCode", "paypalId"];
export const isV1 = (e) => e?.onboardingVersion !== 2;

// A stored file as its storage key, whether it came back as a key or as an /api/uploads/<key> link.
export const fileKey = (value) => String(value || "").split("?")[0].replace(/^.*?\/api\/uploads\//, "");
// True when `current` is a file that only waits for approval: it differs from the live one.
export const isStagedFile = (live, current) => Boolean(current) && fileKey(current) !== fileKey(live);

// Starts from the changes already waiting for approval, so a second edit adds to them.
export function initialValues(e) {
  const base = withPendingChanges(e || {});
  const v1 = isV1(base) ? Object.fromEntries(V1_FIELDS.map((f) => [f, base[f] || ""])) : {};
  return { ...buildInitial(base), registrationCountry: base.registrationCountry ? isoOf(base.registrationCountry) : "", ...v1 };
}

// What goes to the server. Approved and under-review doctors send only what changed (the server checks only those);
// a rejected doctor sends the whole form, because it is a resubmission. The email is never part of it.
export function buildDoctorPayload(v, initial, mode) {
  const full = mode === "resubmit";
  const out = buildPayload(v, full ? {} : initial);
  if (full || v.registrationCountry !== initial.registrationCountry) out.registrationCountry = v.registrationCountry;
  for (const field of V1_FIELDS) {
    if (field in initial && (full || v[field] !== initial[field])) out[field] = v[field];
  }
  delete out.email;
  return out;
}

const asRecord = (e, v) => ({ ...e, registrationCountry: v.registrationCountry });

// Format errors by the shared rules; for a resubmission also what the server asks of every application.
export function doctorErrors(v, initial, e, mode) {
  const strict = mode === "resubmit";
  const record = asRecord(e, v);
  const errors = computeErrors(v, strict ? {} : initial, record);
  // Old-form fields: the shared rules (length, SWIFT / BIC shape); an empty one is never an error.
  const v1Sent = Object.fromEntries(V1_FIELDS.filter((f) => f in initial && !blank(v[f]) && (strict || v[f] !== initial[f])).map((f) => [f, v[f]]));
  Object.assign(errors, validateEnrollmentFields(v1Sent, { stored: record }).errors);
  if (mode !== "staged") {
    // The country of registration is asked of every application.
    if (blank(v.registrationCountry) && (strict || !blank(initial.registrationCountry))) errors.registrationCountry = "Country of registration is required";
  }
  if (!strict) return errors;
  for (const [key, label] of Object.entries(REQUIRED)) {
    if (key === "state" && !hasStates(v.country)) continue;
    if (blank(v[key])) errors[key] = `${label} is required`;
  }
  if (v.referralSource === "others" && blank(v.referralSourceOther)) errors.referralSource = "Please tell us where";
  if (isUsCountry(v.registrationCountry) && e?.onboardingVersion === 2 && blank(v.npiNumber)) errors.npiNumber = "NPI number is required";
  if (v.specialization === "Other" && blank(v.customSpecialty)) errors.specialization = "Please name the specialty";
  if (blank(v.medicalLicenseFile)) errors.medicalLicenseFile = "Registration certificate is required";
  if (e?.onboardingVersion === 2) {
    const lacking = missingLicenceFiles({ ...record, licensedStates: v.licensedStates, internationalLicenses: v.internationalLicenses, additionalLicences: v.additionalLicences });
    if (lacking.length) errors.additionalLicences = `Please upload: ${lacking.map((m) => m.label).join(", ")}`;
  } else if (blank(v.zip)) {
    errors.zip = "ZIP / Postal code is required";
  }
  return errors;
}

// Server field errors under the form's own keys.
export function mapServerErrors(found) {
  const mapped = {};
  for (const [field, message] of Object.entries(found || {})) mapped[ERROR_KEY[field] || field] = message;
  return mapped;
}
