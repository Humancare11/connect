// Validation for the "List your clinic" form (POST/PUT /api/doctor/clinic-listing). The same rules live in
// frontend/src/pages/doctors/enrollment/clinicRules.js: the block between the markers is identical in both
// files (a test enforces it). It reuses the doctor enrollment field rules for phone, country, state, city,
// ZIP and address.
const { Country } = require("country-state-city");
const { validateEnrollmentFields, hasStates, stateName } = require("./doctorFieldRules");

// ---- shared clinic rules: start (identical in the backend and frontend copies; a test enforces it) ----
const CLINIC_TYPES = ["General clinic", "Specialty clinic", "Hospital", "Diagnostic centre", "Other"];
const CLINIC_SPECIALTIES = ["General Practice", "Internal Medicine", "Cardiology", "Dermatology", "Paediatrics", "ENT", "Other"];
const CLINIC_LIMITS = {
  clinicName: [2, 100], contactPerson: [2, 50], email: 100, website: 200,
  service: [2, 60], customSpecialty: [2, 200], services: 20, additionalInfo: 1000, phoneCode: 5,
};
const CLINIC_MESSAGES = {
  required: "This field is required",
  clinicName: "Letters, numbers, spaces and . , & ' - only (2 to 100 characters)",
  clinicType: "Please choose a clinic type",
  services: "Select at least one specialty",
  service: "Choose valid specialties from the list",
  customSpecialty: "Letters, spaces, commas and . & ' - / ( ) only (2 to 200 characters)",
  tooManyServices: "Up to 20 services",
  website: "Enter a full web address, starting with http:// or https://",
  contactPerson: "Letters and spaces only",
  email: "Enter a valid email address",
  phoneCode: "Choose a country code",
  phone: "Digits only, as per the selected country",
  additionalInfo: "Up to 1000 characters, without < or >",
  text: "Must be text",
  pin: "The map pin is not valid. Place it again or remove it.",
  duplicate: "You have already listed this clinic. Edit your existing listing instead of submitting it again.",
};
// The text fields a submission may carry, and the one list.
const CLINIC_TEXT_FIELDS = [
  "clinicName", "clinicType", "customSpecialty", "website", "contactPerson", "email", "phoneCode", "phone",
  "countryIso", "state", "city", "zip", "street", "additionalInfo",
];
const CLINIC_REQUIRED = ["clinicName", "clinicType", "contactPerson", "email", "phoneCode", "phone", "countryIso", "city", "zip", "street"];

const CLINIC_NAME_CHARS = /^[\p{L}\p{M}\d .,&'’-]+$/u;
const SERVICE_CHARS = /^[\p{L}\p{M} ]+$/u;
const CUSTOM_SPECIALTY_CHARS = /^[\p{L}\p{M} ,.&'’/()-]+$/u;
const CONTACT_CHARS = /^[\p{L}\p{M} ]+$/u;
const HAS_A_LETTER = /\p{L}/u;
const CLINIC_EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const lengthOf = (text) => [...text].length;
const between = (text, [min, max]) => lengthOf(text) >= min && lengthOf(text) <= max;

const isWebUrl = (value) => {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
  } catch {
    return false;
  }
};

// The same clinic name, whatever its case or spacing: one listing per clinic per doctor.
const clinicNameKey = (value) => String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

// Chips: trimmed, duplicates (any case) dropped.
const cleanServices = (list) => {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const text = String(item).trim().replace(/\s+/g, " ");
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    out.push(text);
  }
  return out;
};

// The exact location pin: two real numbers in range. Strings are not numbers here.
const isPin = (latitude, longitude) =>
  Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

const countryNameOf = (iso) => Country.getCountryByCode(iso)?.name || iso;

// Returns { data, errors }. data holds the structured fields and the text fields older screens read
// (country name, one-line address, services text). errors is keyed by field.
function validateClinicListing(body) {
  const errors = {};
  const data = {};
  for (const field of CLINIC_TEXT_FIELDS) {
    const raw = body?.[field];
    if (raw !== undefined && raw !== null && typeof raw !== "string") {
      errors[field] = CLINIC_MESSAGES.text;
      data[field] = "";
    } else {
      data[field] = (raw || "").trim();
    }
  }
  const rawServices = body?.serviceList;
  if (rawServices !== undefined && rawServices !== null && (!Array.isArray(rawServices) || rawServices.some((s) => typeof s !== "string"))) {
    errors.serviceList = CLINIC_MESSAGES.text;
  }
  data.serviceList = Array.isArray(rawServices) && !errors.serviceList ? cleanServices(rawServices) : [];

  for (const field of CLINIC_REQUIRED) {
    if (!errors[field] && !data[field]) errors[field] = CLINIC_MESSAGES.required;
  }
  if (!errors.state && !data.state && data.countryIso && hasStates(data.countryIso)) errors.state = CLINIC_MESSAGES.required;
  if (!errors.serviceList && data.serviceList.length === 0) errors.serviceList = CLINIC_MESSAGES.services;

  const fresh = (field) => data[field] && !errors[field];
  if (fresh("clinicName") && !(between(data.clinicName, CLINIC_LIMITS.clinicName) && CLINIC_NAME_CHARS.test(data.clinicName) && HAS_A_LETTER.test(data.clinicName))) {
    errors.clinicName = CLINIC_MESSAGES.clinicName;
  }
  if (fresh("clinicType") && !CLINIC_TYPES.includes(data.clinicType)) errors.clinicType = CLINIC_MESSAGES.clinicType;
  if (!errors.serviceList) {
    if (data.serviceList.length > CLINIC_LIMITS.services) errors.serviceList = CLINIC_MESSAGES.tooManyServices;
    else if (data.serviceList.some((s) => !CLINIC_SPECIALTIES.includes(s))) errors.serviceList = CLINIC_MESSAGES.service;
  }
  const hasOtherSpecialty = data.serviceList.includes("Other");
  if (hasOtherSpecialty) {
    if (!errors.customSpecialty && !data.customSpecialty) errors.customSpecialty = CLINIC_MESSAGES.required;
    else if (fresh("customSpecialty") && !(between(data.customSpecialty, CLINIC_LIMITS.customSpecialty) && CUSTOM_SPECIALTY_CHARS.test(data.customSpecialty) && HAS_A_LETTER.test(data.customSpecialty))) {
      errors.customSpecialty = CLINIC_MESSAGES.customSpecialty;
    }
  } else {
    data.customSpecialty = "";
    delete errors.customSpecialty;
  }
  if (fresh("website") && !(lengthOf(data.website) <= CLINIC_LIMITS.website && isWebUrl(data.website))) errors.website = CLINIC_MESSAGES.website;
  if (fresh("contactPerson") && !(between(data.contactPerson, CLINIC_LIMITS.contactPerson) && CONTACT_CHARS.test(data.contactPerson) && HAS_A_LETTER.test(data.contactPerson))) {
    errors.contactPerson = CLINIC_MESSAGES.contactPerson;
  }
  if (fresh("email") && !(lengthOf(data.email) <= CLINIC_LIMITS.email && CLINIC_EMAIL.test(data.email))) errors.email = CLINIC_MESSAGES.email;
  if (fresh("phoneCode") && !(/^\+\d{1,4}$/.test(data.phoneCode))) errors.phoneCode = CLINIC_MESSAGES.phoneCode;
  if (fresh("phone") && !(/^\d+$/.test(data.phone) && !validateEnrollmentFields({ countryCode: data.phoneCode, phoneNumber: data.phone }).errors.phoneNumber)) {
    errors.phone = CLINIC_MESSAGES.phone;
  }
  // Location: the enrollment rules (country code, state of that country, city, ZIP per country, address 200 without < >).
  const location = validateEnrollmentFields({ country: data.countryIso, state: data.state, city: data.city, zip: data.zip, address: data.street }).errors;
  for (const [from, to] of [["country", "countryIso"], ["state", "state"], ["city", "city"], ["zip", "zip"], ["address", "street"]]) {
    if (location[from] && !errors[to]) errors[to] = location[from];
  }
  if (fresh("additionalInfo") && !(lengthOf(data.additionalInfo) <= CLINIC_LIMITS.additionalInfo && !/[<>]/.test(data.additionalInfo))) {
    errors.additionalInfo = CLINIC_MESSAGES.additionalInfo;
  }

  // Map pin (optional). Neither key sent: a saved pin stays as it is. Both null: it is removed. Otherwise both numbers.
  const { latitude, longitude } = body || {};
  if (latitude !== undefined || longitude !== undefined) {
    if ((latitude === null && longitude === null) || isPin(latitude, longitude)) {
      data.latitude = latitude;
      data.longitude = longitude;
    } else {
      errors.pin = CLINIC_MESSAGES.pin;
    }
  }

  // Text the older screens and exports read.
  const country = data.countryIso ? countryNameOf(data.countryIso) : "";
  const region = data.state ? stateName(data.countryIso, data.state) : "";
  data.country = country;
  data.address = [data.street, data.city, [region, data.zip].filter(Boolean).join(" "), country].filter(Boolean).join(", ");
  data.services = data.serviceList.map((s) => (s === "Other" ? data.customSpecialty : s)).filter(Boolean).join(", ");
  data.clinicNameKey = clinicNameKey(data.clinicName);
  return { data, errors };
}
// ---- shared clinic rules: end ----

// Kept for callers of the earlier module. LONG_MAX / SHORT_MAX are the old text limits (model field lengths).
const SHORT_MAX = 200;
const LONG_MAX = 2000;
// Stored text fields of a listing: old ones (always filled, also for new records) and the structured ones.
const CLINIC_FIELDS = {
  clinicName: { label: "Clinic / facility name", required: true, max: SHORT_MAX },
  contactPerson: { label: "Contact person", required: true, max: SHORT_MAX },
  email: { label: "Email address", required: true, max: SHORT_MAX },
  phone: { label: "Phone / WhatsApp", required: true, max: SHORT_MAX },
  country: { label: "Country", required: true, max: SHORT_MAX },
  city: { label: "City", required: true, max: SHORT_MAX },
  address: { label: "Full clinic address", required: true, max: LONG_MAX },
  website: { label: "Website", required: false, max: SHORT_MAX },
  clinicType: { label: "Clinic type", required: false, max: SHORT_MAX },
  services: { label: "Specialties and services", required: true, max: LONG_MAX },
  customSpecialty: { label: "Your speciality", required: false, max: SHORT_MAX },
  additionalInfo: { label: "Additional information", required: false, max: LONG_MAX },
  phoneCode: { label: "Country code", required: false, max: 10 },
  countryIso: { label: "Country code", required: false, max: 10 },
  state: { label: "State / Province", required: false, max: SHORT_MAX },
  zip: { label: "ZIP / Postal code", required: false, max: 20 },
  street: { label: "Street address", required: false, max: SHORT_MAX },
  clinicNameKey: { label: "Clinic name key", required: false, max: SHORT_MAX },
};
module.exports = {
  validateClinicListing, clinicNameKey, CLINIC_FIELDS, CLINIC_TYPES, CLINIC_SPECIALTIES, CLINIC_LIMITS, CLINIC_MESSAGES, SHORT_MAX, LONG_MAX,
};
