// Format rules for doctor enrollment fields. The same rules and messages live in
// frontend/src/pages/doctors/enrollment/fieldRules.js: change both together.
const { Country } = require("country-state-city");
const { parsePhoneNumberFromString } = require("libphonenumber-js");

// ---- shared rules: start (identical in the backend and frontend copies; a test enforces it) ----
const MESSAGES = {
  name: "Name can only contain letters, spaces, . ' -",
  phone: "Enter a valid mobile number",
  dob: "Date of birth must be a valid date; you must be at least 18",
  gender: "Please choose from the list",
  country: "Please choose a country from the list",
  city: "Enter a valid city",
  zip: "Enter a valid ZIP / postal code",
  address: "Address is too long or has invalid characters",
  languages: "Please choose languages from the list",
  council: "Enter a valid medical council / authority",
  registrationNumber: "Enter a valid registration number",
  expired: "Your licence has expired",
  specialty: "Please choose a specialty",
  tooLong: "Too long",
  experience: "Enter years of experience between 0 and 60",
  bio: "Bio is too long",
  timezone: "Choose a valid timezone",
  duration: "Please choose a duration",
  feeMode: "Please choose how to set your price",
  fee: "Enter a valid fee",
  currency: "Please choose a currency",
  accountHolder: "Enter a valid account holder name",
  accountNumber: "Enter a valid account number",
  required: "This field is required",
};

const LIMITS = {
  firstName: [2, 50], surname: [1, 50], accountHolderName: [1, 100],
  phoneNumber: [6, 14], e164Digits: 15, indianDigits: 10,
  age: [18, 100], city: 100, zip: [3, 10], address: 500, languages: 20,
  medicalCouncilName: [2, 100], medicalRegistrationNumber: [3, 30],
  qualification: 100, specialtyText: [2, 60], experience: [0, 60], aboutDoctor: 1000,
  availabilityText: 100, bankName: 100, accountNumber: [6, 34], referralSourceOther: 100,
};

const GENDERS = ["Female", "Male", "Other", "Prefer not to say"];
const LEGACY_GENDERS = ["Others", "Non-binary"];
const LANGUAGES = [
  "English", "Spanish", "French", "German", "Arabic", "Hindi", "Portuguese", "Chinese (Mandarin)",
  "Chinese (Cantonese)", "Japanese", "Korean", "Italian", "Russian", "Dutch", "Turkish", "Urdu",
  "Bengali", "Tamil", "Telugu", "Swahili", "Other",
];
// Every list a specialty dropdown has offered: the new wizard, the profile page and the old wizard.
const SPECIALTIES = [
  "General Practice", "Internal Medicine", "Cardiology", "Dermatology", "Paediatrics", "ENT", "Other",
  "Endocrinology", "Gastroenterology", "Neurology", "Oncology", "Ophthalmology", "Orthopedics",
  "Pediatrics", "Psychiatry", "Pulmonology", "Radiology", "Surgery", "Urology", "OB/GYN",
  "Emergency Medicine", "Anesthesiology", "Pathology",
];
const DURATIONS = [15, 20, 30, 45, 60];
const FEE_CURRENCIES = ["USD", "EUR", "GBP", "INR", "SGD"];
// Highest consultation fee per currency. The second line covers currencies older profiles already use.
const FEE_CAPS = {
  USD: 10000, EUR: 10000, GBP: 10000, SGD: 10000, INR: 500000,
  AED: 40000, SAR: 40000, AUD: 15000, CAD: 15000, JPY: 1500000,
};

// Letters include combining marks, so names written in Indic and other scripts pass.
const NAME_CHARS = /^[\p{L}\p{M} .'’-]+$/u;
const HAS_LETTER = /\p{L}/u;
const NO_ANGLES = /^[^<>]*$/;

const isBlank = (value) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");
const asText = (value) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : null);
const within = (text, [min, max]) => text !== null && [...text].length >= min && [...text].length <= max;
const plainText = (value, max) => {
  const text = asText(value);
  return text !== null && text.length <= max && NO_ANGLES.test(text);
};

const isValidName = (value, limits = LIMITS.firstName) => {
  const text = asText(value);
  return within(text, limits) && NAME_CHARS.test(text) && HAS_LETTER.test(text);
};

const isValidPhone = (countryCode, phoneNumber) => {
  const number = asText(phoneNumber);
  const code = asText(countryCode ?? "");
  if (number === null || code === null || !/^\d+$/.test(number) || !/^(\+?\d{1,4})?$/.test(code)) return false;
  const dial = code.replace("+", "");
  if (!within(number, LIMITS.phoneNumber) || dial.length + number.length > LIMITS.e164Digits) return false;
  if (!dial) return true;
  if (dial === "91" && number.length !== LIMITS.indianDigits) return false;
  const parsed = parsePhoneNumberFromString(`+${dial}${number}`);
  return parsed ? parsed.isValid() : true;
};

// A real calendar date written as YYYY-MM-DD, as [year, month, day]; otherwise null.
const dateParts = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asText(value) || "");
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const same = date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1] - 1 && date.getUTCDate() === parts[2];
  return same ? parts : null;
};
const todayParts = (now) => [now.getFullYear(), now.getMonth() + 1, now.getDate()];

// Completed years on `now`, or null when the value is not a date.
const ageOn = (dob, now = new Date()) => {
  const birth = dateParts(dob);
  if (!birth) return null;
  const [y, m, d] = todayParts(now);
  const hadBirthday = m > birth[1] || (m === birth[1] && d >= birth[2]);
  return y - birth[0] - (hadBirthday ? 0 : 1);
};
const isAdultDob = (value, now = new Date()) => {
  const age = ageOn(value, now);
  return age !== null && age >= LIMITS.age[0] && age <= LIMITS.age[1];
};

const isFutureDate = (value, now = new Date()) => {
  const text = (asText(value) || "").replace(/T.*$/, "");
  const parts = dateParts(text);
  if (!parts) return false;
  const [y, m, d] = todayParts(now);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]) > Date.UTC(y, m - 1, d);
};

let countryCodes;
const isCountryCode = (value) => {
  countryCodes = countryCodes || new Set(Country.getAllCountries().map((c) => c.isoCode));
  return countryCodes.has(value);
};

// The profile page stores labels such as "Asia/Kolkata (IST)": the zone is the part before the label.
const isValidTimezone = (value) => {
  const zone = (asText(value) || "").replace(/\s+\([^()]*\)$/, "");
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

const isValidFee = (value, currency) => {
  const text = asText(value);
  const amount = text === null || text === "" ? NaN : Number(text);
  const cap = FEE_CAPS[currency] || FEE_CAPS.USD;
  return Number.isFinite(amount) && amount > 0 && amount <= cap && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
};

const check = (ok, message) => (ok ? "" : message);

// field -> (value, context) => message, or "" when valid. context: { data, stored, now }.
const RULES = {
  firstName: (v) => check(isValidName(v, LIMITS.firstName), MESSAGES.name),
  surname: (v) => check(isValidName(v, LIMITS.surname), MESSAGES.name),
  gender: (v, { stored }) => check(GENDERS.includes(v) || (LEGACY_GENDERS.includes(v) && stored.gender === v), MESSAGES.gender),
  dob: (v, { now }) => check(isAdultDob(v, now), MESSAGES.dob),
  country: (v) => check(isCountryCode(v), MESSAGES.country),
  registrationCountry: (v) => check(isCountryCode(v), MESSAGES.country),
  payoutCountry: (v) => check(isCountryCode(v), MESSAGES.country),
  city: (v) => check(typeof v === "string" && v.trim().length <= LIMITS.city && NAME_CHARS.test(v.trim()), MESSAGES.city),
  zip: (v) => check(within(asText(v), LIMITS.zip) && /^[A-Za-z0-9 -]+$/.test(asText(v)), MESSAGES.zip),
  address: (v) => check(plainText(v, LIMITS.address), MESSAGES.address),
  languagesKnown: (v, { stored }) => {
    // Languages already on the record stay acceptable; only new ones must come from the list.
    const known = new Set([...LANGUAGES, ...[].concat(stored.languagesKnown || [])].map((l) => String(l).trim().toLowerCase()));
    const ok = Array.isArray(v) && v.length <= LIMITS.languages && v.every((l) => typeof l === "string" && known.has(l.trim().toLowerCase()));
    return check(ok, MESSAGES.languages);
  },
  medicalCouncilName: (v) => check(
    within(asText(v), LIMITS.medicalCouncilName) && HAS_LETTER.test(asText(v)) && NO_ANGLES.test(asText(v)), MESSAGES.council),
  medicalRegistrationNumber: (v) => check(
    within(asText(v), LIMITS.medicalRegistrationNumber) && /^[A-Za-z0-9 ./-]+$/.test(asText(v)), MESSAGES.registrationNumber),
  licenseExpiryDate: (v, { now }) => check(isFutureDate(v, now), MESSAGES.expired),
  specialization: (v) => check(
    SPECIALTIES.includes(v) || (within(asText(v), LIMITS.specialtyText) && /^[\p{L}\p{M} ]+$/u.test(asText(v))), MESSAGES.specialty),
  qualification: (v) => check(plainText(v, LIMITS.qualification), MESSAGES.tooLong),
  experience: (v, { data, stored, now }) => {
    const years = Number(asText(v) ?? NaN);
    const age = ageOn(isBlank(data.dob) ? stored.dob : data.dob, now);
    const max = age === null ? LIMITS.experience[1] : Math.min(LIMITS.experience[1], Math.max(0, age - LIMITS.age[0]));
    return check(Number.isInteger(years) && years >= LIMITS.experience[0] && years <= max, MESSAGES.experience);
  },
  aboutDoctor: (v) => check(plainText(v, LIMITS.aboutDoctor), MESSAGES.bio),
  timezone: (v) => check(isValidTimezone(v), MESSAGES.timezone),
  consultationDuration: (v) => check(DURATIONS.includes(Number(asText(v))), MESSAGES.duration),
  feeInputMode: (v) => check(v === "patient" || v === "doctor", MESSAGES.feeMode),
  consultantFees: (v, { data, stored }) => check(isValidFee(v, data.feeCurrency || stored.feeCurrency || "USD"), MESSAGES.fee),
  feeCurrency: (v) => check(FEE_CURRENCIES.includes(v), MESSAGES.currency),
  availableDaysText: (v) => check(plainText(v, LIMITS.availabilityText), MESSAGES.tooLong),
  availableHoursText: (v) => check(plainText(v, LIMITS.availabilityText), MESSAGES.tooLong),
  accountHolderName: (v) => check(isValidName(v, LIMITS.accountHolderName), MESSAGES.accountHolder),
  bankName: (v) => check(plainText(v, LIMITS.bankName), MESSAGES.tooLong),
  accountNumber: (v) => check(within(asText(v), LIMITS.accountNumber) && /^[A-Za-z0-9]+$/.test(asText(v)), MESSAGES.accountNumber),
  referralSourceOther: (v) => check(typeof v === "string" && v.trim().length <= LIMITS.referralSourceOther, MESSAGES.tooLong),
};

// Format errors for the fields present in `data`. Empty values are always allowed here:
// required-ness is decided elsewhere. `stored` is the saved record, for values a rule reads
// that are not being sent. With partial: false, the fields in `required` must also be filled.
const validateEnrollmentFields = (data, { partial = true, stored = {}, now = new Date(), required = [] } = {}) => {
  const errors = {};
  const context = { data: data || {}, stored: stored || {}, now };
  for (const [field, value] of Object.entries(context.data)) {
    if (!Object.prototype.hasOwnProperty.call(RULES, field) || isBlank(value)) continue;
    const message = RULES[field](value, context);
    if (message) errors[field] = message;
  }
  const { data: sent, stored: saved } = context;
  if (Object.prototype.hasOwnProperty.call(sent, "phoneNumber") || Object.prototype.hasOwnProperty.call(sent, "countryCode")) {
    const number = sent.phoneNumber !== undefined ? sent.phoneNumber : saved.phoneNumber;
    const code = sent.countryCode !== undefined ? sent.countryCode : saved.countryCode;
    if (!isBlank(number) && !isValidPhone(code, number)) errors.phoneNumber = MESSAGES.phone;
  }
  if (!partial) {
    for (const field of required) if (isBlank(sent[field])) errors[field] = MESSAGES.required;
  }
  return { errors };
};
// ---- shared rules: end ----

module.exports = {
  MESSAGES, LIMITS, GENDERS, LEGACY_GENDERS, LANGUAGES, SPECIALTIES, DURATIONS, FEE_CURRENCIES, FEE_CAPS, RULES,
  isValidName, isValidPhone, isAdultDob, ageOn, isFutureDate, isValidTimezone, isValidFee, validateEnrollmentFields,
};
