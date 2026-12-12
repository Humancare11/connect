// The v2 wizard's form state and the one place its server payloads are built:
// a step save and the final submit both use stepData().
import { amountFromPrice, feeBreakdown } from "../../../utils/doctorFee.js";
import { SPECIALTIES } from "./content.js";
import { MESSAGES, PAYOUT_MESSAGES, hasStates, isUsCountry, keepChosenLicences, missingLicenceFiles, payoutMissing, stateCode, validateEnrollmentFields } from "./fieldRules.js";
import { browserTimezone } from "../../../utils/timezones.js";

export const STEP_NAMES = ["identity", "licence", "professional", "availability", "payout"];
const DRAFT_STEPS = ["identity", "licence", "professional", "availability"];

export const STEP_FORM_KEYS = {
  identity: ["profilePhoto", "firstName", "surname", "countryCode", "phoneNumber", "gender", "dob", "country", "state", "city", "zip", "address", "languagesKnown", "referralSource", "referralSourceOther"],
  licence: ["registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "licenseExpiryDate", "medicalLicenseFile", "degreeFile", "npiNumber", "licensedStates", "internationalLicenses", "additionalLicences", "idProof", "malpracticeInsuranceFile"],
  professional: ["specialization", "specializationOther", "subSpecialization", "qualification", "experience", "aboutDoctor"],
  availability: ["timezone", "consultationDuration", "availableDaysText", "availableHoursText", "feeInputMode", "feeAmount", "feeCurrency", "houseCallFee", "houseCallCurrency", "clinicVisitFee", "clinicVisitCurrency"],
  payout: ["payoutCountry", "accountHolderName", "payoutMethod", "bankName", "accountNumber"],
};

const text = (value) => (value === undefined || value === null ? "" : String(value));
const hasValue = (value) => value !== undefined && value !== null && value !== "";
const list = (value) => (Array.isArray(value) ? value : text(value).split(",")).map((v) => String(v).trim()).filter(Boolean);
// The saved licence documents, as plain { kind, name, file } entries that have a file.
const licenceEntries = (value) => (Array.isArray(value) ? value : [])
  .filter((item) => item && item.kind && item.name && text(item.file).trim())
  .map((item) => ({ kind: item.kind, name: item.name, file: text(item.file) }));
// The old form kept a US doctor's NPI in the registration number (and the state licence number in medicalLicense).
// Offered here until the doctor saves it as the NPI.
function oldNpi(r) {
  const number = text(r.medicalRegistrationNumber).trim();
  const licence = text(r.medicalLicense).trim();
  return isUsCountry(r.registrationCountry) && /^\d{10}$/.test(number) && licence && licence !== number ? number : "";
}

export function toForm(record) {
  const r = record || {};
  const specialty = text(r.specialization);
  const isCustom = Boolean(specialty) && !SPECIALTIES.includes(specialty);
  // The form no longer offers a payout/patient-price choice: the fee the doctor types is the consultation fee.
  const feeInputMode = "patient";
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
    state: stateCode(r.country, r.state),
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
    npiNumber: text(r.npiNumber) || oldNpi(r),
    licensedStates: list(r.licensedStates),
    internationalLicenses: list(r.internationalLicenses),
    additionalLicences: licenceEntries(r.additionalLicences),
    idProof: text(r.idProof),
    malpracticeInsuranceFile: text(r.malpracticeInsuranceFile),
    specialization: isCustom ? "Other" : specialty,
    specializationOther: isCustom ? specialty : "",
    subSpecialization: text(r.subSpecialization),
    qualification: text(r.qualification),
    experience: text(r.experience),
    aboutDoctor: text(r.aboutDoctor),
    timezone: text(r.timezone) || browserTimezone(),
    consultationDuration: "15", // fixed: the duration is no longer chosen, an older 20/30/60 is saved back as 15
    availableDaysText: text(r.availableDaysText),
    availableHoursText: text(r.availableHoursText),
    feeInputMode,
    feeAmount: hasFee ? String(amountFromPrice(feeInputMode, r.consultantFees)) : "",
    feeCurrency: currencyChosen ? text(r.feeCurrency) : "",
    houseCallFee: hasValue(r.houseCallFee) ? String(r.houseCallFee) : "",
    houseCallCurrency: text(r.houseCallCurrency),
    clinicVisitFee: hasValue(r.clinicVisitFee) ? String(r.clinicVisitFee) : "",
    clinicVisitCurrency: text(r.clinicVisitCurrency),
    payoutCountry: text(r.payoutCountry),
    accountHolderName: text(r.accountHolderName),
    payoutMethod: text(r.payoutMethod),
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
  if (step === "licence") {
    data.medicalLicense = data.medicalRegistrationNumber;
    // A document stays only while its state or country is listed (also while the states are set aside for a non-US doctor).
    data.additionalLicences = keepChosenLicences(form.additionalLicences, { licensedStates: form.licensedStates, internationalLicenses: form.internationalLicenses });
    // The NPI and licensed states are asked of US doctors only; what is saved for another country is left alone.
    if (!isUsCountry(data.registrationCountry)) {
      delete data.npiNumber;
      delete data.licensedStates;
    }
  }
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
    // The other two services: a blank fee clears it, a blank currency is left out (as above).
    data.houseCallFee = numberOrNull(data.houseCallFee);
    data.clinicVisitFee = numberOrNull(data.clinicVisitFee);
    if (!data.houseCallCurrency) delete data.houseCallCurrency;
    if (!data.clinicVisitCurrency) delete data.clinicVisitCurrency;
  }
  return data;
}

export const submitData = (form) => Object.assign({}, ...STEP_NAMES.map((step) => stepData(step, form)));

// Required fields of the two mandatory steps (the server checks the same list).
const REQUIRED = {
  identity: {
    firstName: "First name is required", surname: "Last name is required", phoneNumber: "Mobile number is required",
    dob: "Date of birth is required", country: "Please select your country",
    state: "Please select your state / province", city: "City is required", referralSource: "Please select how you heard about us",
  },
  licence: {
    registrationCountry: "Please select the country of registration", medicalCouncilName: "Medical council / authority is required",
    medicalRegistrationNumber: "Registration number is required", medicalLicenseFile: "Please upload your registration certificate",
    npiNumber: "NPI number is required for doctors registered in the United States",
  },
};

// The mandatory fields of a step that are still empty.
export function requiredErrors(step, values) {
  const errors = {};
  for (const [field, message] of Object.entries(REQUIRED[step] || {})) {
    if (field === "state" && !hasStates(values?.country)) continue;
    if (field === "npiNumber" && !isUsCountry(values?.registrationCountry)) continue;
    const value = values?.[field];
    const empty = Array.isArray(value) ? value.length === 0 : !String(value ?? "").trim();
    if (empty) errors[field] = message;
  }
  // A licence document for each listed state and country.
  if (step === "licence") {
    const missing = missingLicenceFiles(values);
    if (missing.length) errors.additionalLicences = `${missing[0].label} is required`;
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
  const payout = step === "payout" ? Object.fromEntries(payoutMissing(values).map((f) => [f, PAYOUT_MESSAGES[f]])) : {};
  return { ...formatErrors(step, values, record), ...requiredErrors(step, values), ...payout };
}

// Fields that are only meaningful together: sent together, and held back together.
const LINKS = [
  ["country", "state"],
  ["countryCode", "phoneNumber"],
  ["feeAmount", "feeInputMode", "feeCurrency"],
  ["houseCallFee", "houseCallCurrency"],
  ["clinicVisitFee", "clinicVisitCurrency"],
  ["specialization", "specializationOther"],
  ["referralSource", "referralSourceOther"],
  ["registrationCountry", "npiNumber"],
  // A half-typed NPI number must not hold back the list of licensed states.
  ["registrationCountry", "licensedStates"],
  // A licence document is saved together with the lists it belongs to, so the server never sees one without the other.
  ["licensedStates", "additionalLicences"],
  ["internationalLicenses", "additionalLicences"],
  // The account details are judged by the payment method they belong to.
  ["payoutMethod", "accountNumber"],
];
const linked = (key) => {
  const groups = LINKS.filter((group) => group.includes(key));
  return groups.length ? [...new Set(groups.flat())] : [key];
};
// The names stepData() uses for a form field, where they differ.
const SERVER_KEYS = {
  feeAmount: ["consultantFees"], specializationOther: ["specialization"],
  medicalRegistrationNumber: ["medicalRegistrationNumber", "medicalLicense"],
};

// The form keys that the server's field errors are about.
export function rejectedKeys(serverErrors, sentKeys) {
  const bad = Object.keys(formErrors(serverErrors)).flatMap(linked);
  return sentKeys.filter((key) => bad.includes(key));
}

// An autosave payload for the changed `keys` of one step: the valid ones with their linked
// fields. `invalid` lists the changed keys left out because of a format error.
export function patchData(step, keys, form, record) {
  const wanted = [...new Set(keys.flatMap(linked))].filter((key) => STEP_FORM_KEYS[step].includes(key));
  const errors = formatErrors(step, form, record);
  const isBad = (key) => linked(key).some((k) => errors[k]);
  const sent = wanted.filter((key) => !isBad(key));
  const all = stepData(step, form);
  const data = {};
  for (const name of sent.flatMap((key) => SERVER_KEYS[key] || [key])) {
    if (name in all) data[name] = all[name];
  }
  // stepData() leaves an unchosen currency out; send the blank only when the doctor cleared it.
  if (keys.includes("feeCurrency") && sent.includes("feeCurrency") && !form.feeCurrency) data.feeCurrency = "";
  for (const key of ["houseCallCurrency", "clinicVisitCurrency"]) {
    if (keys.includes(key) && sent.includes(key) && !form[key]) data[key] = "";
  }
  return { data, keys: sent, invalid: keys.filter(isBad) };
}

// "Completed" as shown in the progress panel and checklist: judged from the saved record.
export function isStepComplete(step, record) {
  if (!record) return false;
  if (REQUIRED[step]) return Object.keys(requiredErrors(step, record)).length === 0;
  const keys = {
    professional: ["specialization", "qualification", "experience", "aboutDoctor"],
    availability: ["consultantFees", "houseCallFee", "clinicVisitFee", "availableDaysText", "availableHoursText"],
    payout: ["accountHolderName", "payoutMethod", "bankName", "accountNumber"],
  }[step];
  return keys.some((k) => String(record[k] ?? "").trim() !== "");
}

// ── Local draft: steps 1-4 only. Payout values never reach localStorage. ──
const draftKey = (doctorId) => `hc_enroll_draft_v2_${doctorId}`;
const draftFields = [...new Set(DRAFT_STEPS.flatMap((step) => STEP_FORM_KEYS[step]))];

// Only fields the server has not confirmed are kept, each with the saved value it was typed over.
export function writeDraft(doctorId, form, record, keys) {
  try {
    const saved = toForm(record);
    const fields = Object.fromEntries(
      keys.filter((k) => draftFields.includes(k)).map((k) => [k, { v: form[k], was: saved[k] }]),
    );
    if (Object.keys(fields).length) localStorage.setItem(draftKey(doctorId), JSON.stringify({ fields }));
    else localStorage.removeItem(draftKey(doctorId));
  } catch { /* storage unavailable */ }
}

export function clearDraft(doctorId) {
  try {
    localStorage.removeItem(draftKey(doctorId));
  } catch { /* storage unavailable */ }
}

// The unsaved values to put back over the saved record. A field the server has changed since
// is left alone.
export function readDraft(doctorId, record) {
  try {
    localStorage.removeItem(`hc_enroll_draft_${doctorId}`); // old wizard draft (held bank details)
    const draft = JSON.parse(localStorage.getItem(draftKey(doctorId)) || "null");
    const saved = toForm(record);
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    let kept = [];
    if (draft?.fields) {
      kept = Object.entries(draft.fields).filter(([k, f]) => same(f.was, saved[k])).map(([k, f]) => [k, f.v]);
    } else if (draft?.form) {
      // A draft written before autosave: the whole form, usable only if the record is not newer.
      const stale = record?.updatedAt && !(draft.base && new Date(record.updatedAt) <= new Date(draft.base));
      if (!stale) kept = Object.entries(draft.form);
    }
    return Object.fromEntries(kept.filter(([k, v]) => draftFields.includes(k) && !same(v, saved[k])));
  } catch {
    return {};
  }
}
