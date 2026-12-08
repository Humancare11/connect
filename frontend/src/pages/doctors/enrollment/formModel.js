// The v2 wizard's form state and the one place its server payloads are built:
// a step save and the final submit both use stepData().
import { amountFromPrice, feeBreakdown } from "../../../utils/doctorFee";
import { SPECIALTIES } from "./content";
import { MESSAGES, validateEnrollmentFields } from "./fieldRules";

export const STEP_NAMES = ["identity", "licence", "professional", "availability", "payout"];
const DRAFT_STEPS = ["identity", "licence", "professional", "availability"];

const STEP_FORM_KEYS = {
  identity: ["profilePhoto", "firstName", "surname", "countryCode", "phoneNumber", "gender", "dob", "country", "city", "zip", "address", "languagesKnown", "referralSource", "referralSourceOther"],
  licence: ["registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "licenseExpiryDate", "medicalLicenseFile", "degreeFile"],
  professional: ["specialization", "specializationOther", "qualification", "experience", "languagesKnown", "aboutDoctor"],
  availability: ["timezone", "consultationDuration", "availableDaysText", "availableHoursText", "feeInputMode", "feeAmount", "feeCurrency"],
  payout: ["payoutCountry", "accountHolderName", "bankName", "accountNumber"],
};

const text = (value) => (value === undefined || value === null ? "" : String(value));
const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

export function toForm(record) {
  const r = record || {};
  const specialty = text(r.specialization);
  const isCustom = Boolean(specialty) && !SPECIALTIES.includes(specialty);
  const feeInputMode = r.feeInputMode === "doctor" ? "doctor" : "patient";
  const hasFee = r.consultantFees !== undefined && r.consultantFees !== null;
  const languages = Array.isArray(r.languagesKnown) ? r.languagesKnown : text(r.languagesKnown).split(",");
  // The schema defaults feeCurrency to USD, so only show it once the doctor has dealt with fees.
  const currencyChosen = hasFee || r.stepsDone?.availability || (r.feeCurrency && r.feeCurrency !== "USD");
  return {
    profilePhoto: text(r.profilePhoto),
    firstName: text(r.firstName),
    surname: text(r.surname),
    countryCode: text(r.countryCode),
    phoneNumber: text(r.phoneNumber),
    gender: r.gender === "Others" ? "Other" : text(r.gender),
    dob: text(r.dob).slice(0, 10),
    country: text(r.country),
    city: text(r.city),
    zip: text(r.zip),
    address: text(r.address),
    languagesKnown: languages.map((l) => String(l).trim()).filter(Boolean),
    referralSource: text(r.referralSource),
    referralSourceOther: text(r.referralSourceOther),
    registrationCountry: text(r.registrationCountry),
    medicalCouncilName: text(r.medicalCouncilName),
    medicalRegistrationNumber: text(r.medicalRegistrationNumber),
    licenseExpiryDate: text(r.licenseExpiryDate).slice(0, 10),
    medicalLicenseFile: text(r.medicalLicenseFile),
    degreeFile: text(r.degreeFile),
    specialization: isCustom ? "Other" : specialty,
    specializationOther: isCustom ? specialty : "",
    qualification: text(r.qualification),
    experience: text(r.experience),
    aboutDoctor: text(r.aboutDoctor),
    timezone: text(r.timezone) || browserTimezone(),
    consultationDuration: text(r.consultationDuration) || "15",
    availableDaysText: text(r.availableDaysText),
    availableHoursText: text(r.availableHoursText),
    feeInputMode,
    feeAmount: hasFee ? String(amountFromPrice(feeInputMode, r.consultantFees)) : "",
    feeCurrency: currencyChosen ? text(r.feeCurrency) : "",
    payoutCountry: text(r.payoutCountry),
    accountHolderName: text(r.accountHolderName),
    bankName: text(r.bankName),
    accountNumber: text(r.accountNumber),
  };
}

const trimmed = (form, keys) =>
  Object.fromEntries(keys.map((k) => [k, typeof form[k] === "string" ? form[k].trim() : form[k]]));
const numberOrNull = (value) => (String(value).trim() === "" ? null : Number(value));

export function stepData(step, form) {
  const data = trimmed(form, STEP_FORM_KEYS[step]);
  if (step === "identity" && data.referralSource !== "others") data.referralSourceOther = "";
  if (step === "licence") data.medicalLicense = data.medicalRegistrationNumber;
  if (step === "professional") {
    if (data.specialization === "Other") data.specialization = data.specializationOther || "Other";
    delete data.specializationOther;
    data.experience = numberOrNull(data.experience);
  }
  if (step === "availability") {
    const breakdown = feeBreakdown(data.feeInputMode, data.feeAmount);
    data.consultantFees = breakdown ? breakdown.patient : null;
    data.consultationDuration = numberOrNull(data.consultationDuration);
    delete data.feeAmount;
    if (!data.feeCurrency) delete data.feeCurrency;
  }
  return data;
}

export const submitData = (form) => Object.assign({}, ...STEP_NAMES.map((step) => stepData(step, form)));

// Required fields of the two mandatory steps (the server checks the same list).
const REQUIRED = {
  identity: {
    profilePhoto: "Profile photo is required", firstName: "First name is required", phoneNumber: "Mobile number is required",
    gender: "Please select your gender", dob: "Date of birth is required", country: "Please select your country",
    zip: "ZIP / Postal code is required", languagesKnown: "Select at least one language", referralSource: "Please select how you heard about us",
  },
  licence: {
    registrationCountry: "Please select the country of registration", medicalCouncilName: "Medical council / authority is required",
    medicalRegistrationNumber: "Registration number is required", medicalLicenseFile: "Please upload your registration certificate",
  },
};

// The mandatory fields of a step that are still empty.
export function requiredErrors(step, values) {
  const errors = {};
  for (const [field, message] of Object.entries(REQUIRED[step] || {})) {
    const value = values?.[field];
    const empty = Array.isArray(value) ? value.length === 0 : !String(value ?? "").trim();
    if (empty) errors[field] = message;
  }
  return errors;
}

// Server field names that the wizard shows under a different form field.
const FORM_FIELD = { consultantFees: "feeAmount", medicalLicense: "medicalRegistrationNumber" };
export const formErrors = (serverErrors) =>
  Object.fromEntries(Object.entries(serverErrors || {}).map(([field, message]) => [FORM_FIELD[field] || field, message]));

// Format errors of one step's values, as the server would judge them.
export function formatErrors(step, form, record) {
  const data = stepData(step, form);
  const { errors } = validateEnrollmentFields(data, { stored: { ...record, dob: form.dob } });
  // A negative or unreadable fee never reaches stepData's consultantFees: report it here.
  if (step === "availability" && String(form.feeAmount ?? "").trim() && data.consultantFees === null) {
    errors.consultantFees = MESSAGES.fee;
  }
  return formErrors(errors);
}

// Everything that stops "Continue": missing mandatory fields, then wrong formats.
export function stepErrors(step, values, record) {
  return { ...formatErrors(step, values, record), ...requiredErrors(step, values) };
}

// "Completed" as shown in the progress panel and checklist: judged from the saved record.
export function isStepComplete(step, record) {
  if (!record) return false;
  if (REQUIRED[step]) return Object.keys(requiredErrors(step, record)).length === 0;
  const keys = {
    professional: ["specialization", "qualification", "experience", "aboutDoctor"],
    availability: ["consultantFees", "availableDaysText", "availableHoursText"],
    payout: ["accountHolderName", "bankName", "accountNumber"],
  }[step];
  return keys.some((k) => String(record[k] ?? "").trim() !== "");
}

// ── Local draft: steps 1-4 only. Payout values never reach localStorage. ──
const draftKey = (doctorId) => `hc_enroll_draft_v2_${doctorId}`;
const draftFields = [...new Set(DRAFT_STEPS.flatMap((step) => STEP_FORM_KEYS[step]))];

export function writeDraft(doctorId, form, serverUpdatedAt) {
  try {
    const kept = Object.fromEntries(draftFields.map((k) => [k, form[k]]));
    localStorage.setItem(draftKey(doctorId), JSON.stringify({ base: serverUpdatedAt || null, form: kept }));
  } catch { /* storage unavailable */ }
}

export function clearDraft(doctorId) {
  try {
    localStorage.removeItem(draftKey(doctorId));
  } catch { /* storage unavailable */ }
}

// The server copy wins when it changed after the draft was based on it.
export function readDraft(doctorId, serverUpdatedAt) {
  try {
    localStorage.removeItem(`hc_enroll_draft_${doctorId}`); // old wizard draft (held bank details)
    const draft = JSON.parse(localStorage.getItem(draftKey(doctorId)) || "null");
    if (!draft?.form) return null;
    if (serverUpdatedAt && !(draft.base && new Date(serverUpdatedAt) <= new Date(draft.base))) return null;
    return Object.fromEntries(draftFields.filter((k) => k in draft.form).map((k) => [k, draft.form[k]]));
  } catch {
    return null;
  }
}
