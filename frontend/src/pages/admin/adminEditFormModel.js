// Pure parts of the admin edit form (no React): the form's values from a saved record, what changed, what is sent and which
// fields are wrong. Kept apart from the component so they can be unit tested.
import { Country, State } from "country-state-city";
import { SPECIALTIES, hasStates, isUsCountry, stateCode, validateEnrollmentFields } from "../doctors/enrollment/fieldRules.js";
import { splitRegistration } from "./doctorProfileViewHelpers.js";

export const ALL_COUNTRIES = Country.getAllCountries();
export const US_STATES = State.getStatesOfCountry("US");
export const sameText = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
export const blank = (value) => value === undefined || value === null || (typeof value === "string" && value.trim() === "") || (Array.isArray(value) && value.length === 0);
export const isoOf = (value) => ALL_COUNTRIES.find((c) => sameText(c.isoCode, value) || sameText(c.name, value))?.isoCode || String(value ?? "");
export const usStateIso = (value) => US_STATES.find((st) => sameText(st.isoCode, value) || sameText(st.name, value))?.isoCode || String(value ?? "");

// ── The form's values, read from the saved record ────────────────────────────────
export function buildInitial(e) {
  const { registration, npi } = splitRegistration(e);
  const specialty = e.specialization || "";
  const customSpecialty = specialty && !SPECIALTIES.includes(specialty);
  const list = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
  const fee = (value) => (value === undefined || value === null || value === "" ? "" : String(value));
  return {
    profilePhoto: e.profilePhoto || "",
    firstName: e.firstName || "",
    surname: e.surname || "",
    gender: e.gender === "Others" ? "Other" : e.gender || "",
    dob: String(e.dob || "").slice(0, 10),
    countryCode: e.countryCode || "",
    phoneNumber: e.phoneNumber || "",
    country: isoOf(e.country),
    state: e.state ? stateCode(isoOf(e.country), e.state) : "",
    city: e.city || "",
    zip: e.zip || "",
    address: e.address || "",
    languagesKnown: list(e.languagesKnown),
    referralSource: e.referralSource || "",
    referralSourceOther: e.referralSourceOther || "",
    medicalCouncilName: e.medicalCouncilName || "",
    registrationNumber: registration || "",
    npiNumber: e.npiNumber || npi || "",
    licensedStates: list(e.licensedStates).map(usStateIso),
    internationalLicenses: list(e.internationalLicenses).map(isoOf),
    additionalLicences: (Array.isArray(e.additionalLicences) ? e.additionalLicences : []).filter((x) => x && x.file).map(({ kind, name, file }) => ({ kind, name, file })),
    medicalLicenseFile: e.medicalLicenseFile || "",
    degreeFile: e.degreeFile || "",
    idProof: e.idProof || "",
    malpracticeInsuranceFile: e.malpracticeInsuranceFile || "",
    specialization: customSpecialty ? "Other" : specialty,
    customSpecialty: customSpecialty ? specialty : "",
    subSpecialization: e.subSpecialization || "",
    qualification: e.qualification || "",
    experience: e.experience ? String(e.experience) : "",
    aboutDoctor: e.aboutDoctor || "",
    timezone: e.timezone || "",
    licenseExpiryDate: e.licenseExpiryDate ? String(e.licenseExpiryDate).slice(0, 10) : "",
    availableDaysText: e.availableDaysText || "",
    availableHoursText: e.availableHoursText || "",
    feeInputMode: e.feeInputMode || "patient",
    feeCurrency: e.feeCurrency || "USD",
    consultantFees: fee(e.consultantFees),
    houseCallFee: fee(e.houseCallFee),
    houseCallCurrency: e.houseCallCurrency || "",
    clinicVisitFee: fee(e.clinicVisitFee),
    clinicVisitCurrency: e.clinicVisitCurrency || "",
    payoutCountry: e.payoutCountry ? isoOf(e.payoutCountry) : "",
    accountHolderName: e.accountHolderName || "",
    payoutMethod: e.payoutMethod || "",
    bankName: e.bankName || "",
    accountNumber: "", // never pre-filled: the page only knows the last four digits
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Groups of values that are saved together, and what each one sends.
export const GROUPS = [
  ["profilePhoto"], ["firstName"], ["surname"], ["gender"], ["dob"], ["phone", "countryCode", "phoneNumber"], ["country", "country", "state"], ["state"],
  ["city"], ["zip"], ["address"], ["languagesKnown"], ["referral", "referralSource", "referralSourceOther"], ["medicalCouncilName"],
  ["registrationNumber"], ["npiNumber"], ["licensedStates"], ["internationalLicenses"], ["additionalLicences"], ["medicalLicenseFile"], ["degreeFile"],
  ["idProof"], ["malpracticeInsuranceFile"], ["specialty", "specialization", "customSpecialty"], ["subSpecialization"], ["qualification"],
  ["experience"], ["aboutDoctor"], ["timezone"], ["licenseExpiryDate"], ["availableDaysText"], ["availableHoursText"], ["feeInputMode"], ["consultantFees", "consultantFees", "feeCurrency"],
  ["houseCallFee", "houseCallFee", "houseCallCurrency"], ["clinicVisitFee", "clinicVisitFee", "clinicVisitCurrency"], ["payoutCountry"],
  ["accountHolderName"], ["payoutMethod"], ["bankName"], ["accountNumber"],
];
export const groupKeys = (group) => (group.length === 1 ? group : group.slice(1));
export const changedGroups = (v, initial) => GROUPS.filter((g) => !groupKeys(g).every((k) => same(v[k], initial[k])));
// A group's own change means its partner moves with it (a state needs its country; a fee its currency).
export const changedKeys = (v, initial) => {
  const out = new Set();
  const groups = changedGroups(v, initial);
  for (const g of groups) for (const k of groupKeys(g)) out.add(k);
  // The state travels with its country, and a licence list with its documents.
  if (out.has("country")) out.add("state");
  if (out.has("licensedStates") || out.has("internationalLicenses")) out.add("additionalLicences");
  return out;
};

// What goes to the server: only what changed, under the names the server knows.
export function buildPayload(v, initial) {
  const keys = changedKeys(v, initial);
  const out = {};
  const put = (name, value) => { out[name] = value; };
  for (const k of keys) {
    if (["registrationNumber", "customSpecialty", "referralSourceOther"].includes(k)) continue;
    put(k, v[k]);
  }
  if (keys.has("registrationNumber")) {
    put("medicalRegistrationNumber", v.registrationNumber);
    put("medicalLicense", v.registrationNumber);
  }
  if (keys.has("specialization") || keys.has("customSpecialty")) put("specialization", v.specialization === "Other" ? v.customSpecialty || "Other" : v.specialization);
  if (keys.has("referralSource") || keys.has("referralSourceOther")) {
    put("referralSource", v.referralSource);
    put("referralSourceOther", v.referralSource === "others" ? v.referralSourceOther : "");
  }
  if (keys.has("languagesKnown")) put("languagesKnown", v.languagesKnown);
  if (keys.has("experience")) put("experience", v.experience === "" ? undefined : Number(v.experience));
  if (keys.has("accountNumber") && !String(v.accountNumber).trim()) delete out.accountNumber;
  if (keys.has("accountNumber") && out.accountNumber) out.accountNumber = String(out.accountNumber).trim();
  if (keys.has("phoneNumber") || keys.has("countryCode")) { put("countryCode", v.countryCode); put("phoneNumber", v.phoneNumber); }
  return out;
}

// Names of the form's keys the server's field errors belong to.
export const ERROR_KEY = {
  medicalRegistrationNumber: "registrationNumber", medicalLicense: "registrationNumber", countryCode: "phoneNumber",
  referralSourceOther: "referralSource",
};
export const REQUIRED = {
  firstName: "First name", surname: "Last name", dob: "Date of birth", phoneNumber: "Mobile", country: "Country", state: "State / Province",
  city: "City", referralSource: "How did you hear about us?", medicalCouncilName: "Medical council / authority", registrationNumber: "Registration number",
};

// Format errors by the shared rules, plus "X is required" for a required value the admin has emptied (a blank that was
// already blank is left alone: an older record is not blocked from saving something else).
export function computeErrors(v, initial, e) {
  const payload = buildPayload(v, initial);
  const errors = {};
  const { errors: found } = validateEnrollmentFields(payload, { stored: e });
  for (const [field, message] of Object.entries(found)) errors[ERROR_KEY[field] || field] = message;
  for (const [key, label] of Object.entries(REQUIRED)) {
    if (key === "state" && !hasStates(v.country)) continue;
    if (blank(v[key]) && !blank(initial[key])) errors[key] = `${label} is required`;
  }
  if (v.referralSource === "others" && blank(v.referralSourceOther) && !blank(initial.referralSourceOther)) errors.referralSource = "Please tell us where";
  if (isUsCountry(e.registrationCountry) && blank(v.npiNumber) && !blank(initial.npiNumber)) errors.npiNumber = "NPI number is required";
  if (v.specialization === "Other" && blank(v.customSpecialty) && !blank(initial.customSpecialty)) errors.specialization = "Please name the specialty";
  return errors;
}

