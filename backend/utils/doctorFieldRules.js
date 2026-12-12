// Format rules for doctor enrollment fields. The same rules and messages live in
// frontend/src/pages/doctors/enrollment/fieldRules.js: change both together.
const { Country, State } = require("country-state-city");
const { parsePhoneNumberFromString } = require("libphonenumber-js");

// ---- shared rules: start (identical in the backend and frontend copies; a test enforces it) ----
const MESSAGES = {
  name: "Name can only contain letters, spaces, . ' -",
  personName: "Letters and spaces only, up to 25 characters",
  phone: "Enter a valid mobile number",
  dob: "Date of birth must be a valid date; you must be at least 18",
  gender: "Please choose from the list",
  country: "Please choose a country from the list",
  state: "Please choose a state / province of the selected country",
  city: "Enter a valid city",
  zip: "Enter a valid ZIP / postal code",
  address: "Address is too long or has invalid characters",
  languages: "Please choose languages from the list",
  council: "Use letters, digits, spaces and . , ( ) & ' / - only (2–100 characters)",
  registrationNumber: "Enter a valid registration number",
  expired: "Expiry date cannot be in the past",
  specialty: "Please choose a specialty",
  tooLong: "Too long",
  experience: "Enter years of experience between 0 and 99, and no more than your age minus 18",
  bio: "Bio is too long",
  timezone: "Choose a valid timezone",
  npi: "Enter your 10-digit NPI number (digits only)",
  usStates: "Please choose US states from the list",
  licenceCountries: "Please choose countries from the list",
  licenceDocs: "Please upload a PDF licence document for each state and country you listed",
  subSpecialization: "Letters, spaces and . , ( ) - / & only, up to 100 characters",
  duration: "Please choose a duration",
  feeMode: "Please choose how to set your price",
  fee: "Enter a valid fee",
  currency: "Please choose a currency",
  currencyRequired: "Please select a currency",
  qualification: "Letters, spaces and . , ( ) - / & only, up to 100 characters",
  accountHolder: "Enter a valid account holder name",
  accountNumber: "Enter a valid account number",
  days: "Choose the days you are available",
  hours: "Choose a valid start and end time (start before end)",
  payoutMethod: "Please choose a payment method",
  accountBank: "Enter a valid account number or IBAN (6–34 letters and digits, no spaces)",
  iban: "This IBAN is not valid. Please check it",
  accountPaypal: "Enter the email address of your PayPal account",
  accountUpi: "Enter a valid UPI ID, for example name@okaxis",
  accountWise: "Enter the email or account number of your Wise account",
  required: "This field is required",
  plainText: "Too long or has invalid characters",
  year: "Enter a valid year",
  choice: "Please choose from the list",
  swift: "Enter a valid SWIFT / BIC or IFSC code (8–11 letters and digits)",
  email: "Enter a valid email address",
  availability: "Availability is not valid. Please check the days and times.",
};

const LIMITS = {
  firstName: [2, 25], surname: [1, 25], fullName: [2, 50], accountHolderName: [1, 100],
  phoneNumber: [6, 14], e164Digits: 15, indianDigits: 10,
  age: [18, 100], city: 25, zip: [3, 10], address: 200, stateText: 100, languages: 20,
  medicalCouncilName: [2, 100], medicalRegistrationNumber: [3, 30],
  qualification: 100, specialtyText: [2, 60], experience: [0, 99], aboutDoctor: 1000,
  availabilityText: 100, bankName: 100, accountNumber: [6, 34], referralSourceOther: 100,
  email: 254, upiHandle: [2, 256], upiBank: [2, 64],
  shortText: 100, medicalSchool: 150, clinicAddress: 300, listItems: 100, firstYear: 1940, dayBlocks: 10,
};

// Availability is stored as text the pickers write: "Mon, Tue, Wed" and "09:00-17:00".
const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// The older weekly schedule: { Monday: { enabled, blocks: [{ start: "09:00", end: "17:00" }] }, ... }.
const SCHEDULE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const CONSULTATION_MODES = ["Video Call", "In-Person", "Both", "Phone Call"];
// Payment methods, as stored in payoutMethod, with the labels the dropdowns show.
const PAYOUT_METHODS = ["bank", "paypal", "upi", "wise", "other"];
const PAYOUT_METHOD_LABELS = { bank: "Bank transfer", paypal: "PayPal", upi: "UPI", wise: "Wise", other: "Other" };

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
// Lowest consultation fee, in the doctor's own currency.
const MIN_FEE = 1;
// Highest consultation fee per currency. The second line covers currencies older profiles already use.
const FEE_CAPS = {
  USD: 10000, EUR: 10000, GBP: 10000, SGD: 10000, INR: 500000,
  AED: 40000, SAR: 40000, AUD: 15000, CAD: 15000, JPY: 1500000,
};

// Letters include combining marks, so names written in Indic and other scripts pass.
const NAME_CHARS = /^[\p{L}\p{M} .'’-]+$/u;
const HAS_LETTER = /\p{L}/u;
// First and last name: no punctuation. Signup and account holder names use NAME_CHARS.
const PERSON_CHARS = /^[\p{L}\p{M} ]+$/u;
const NO_ANGLES = /^[^<>]*$/;
// Qualification such as "MBBS, MD" or "M.D. (Cardiology)": letters, spaces and . , ( ) - / & only.
const QUALIFICATION_CHARS = /^[\p{L}\p{M} .,()/&-]+$/u;
// Medical council such as "Medical Council of India" or "GMC (UK) - 2019": also digits and & ' /.
const COUNCIL_CHARS = /^[\p{L}\p{M}0-9 .,()&'’/-]+$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPI_ID = /^([A-Za-z0-9._-]+)@([A-Za-z][A-Za-z0-9]*)$/;
const HOURS = /^([01]\d|2[0-3]):([0-5]\d)\s*[-–]\s*([01]\d|2[0-3]):([0-5]\d)$/;

const isBlank = (value) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");
const asText = (value) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : null);
const within = (text, [min, max]) => text !== null && [...text].length >= min && [...text].length <= max;
const plainText = (value, max) => {
  const text = asText(value);
  return text !== null && text.length <= max && NO_ANGLES.test(text);
};

const isPersonName = (value, limits) => {
  const text = asText(value);
  return within(text, limits) && PERSON_CHARS.test(text) && HAS_LETTER.test(text);
};

const isValidName = (value, limits = LIMITS.fullName) => {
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

// Today still counts: a licence that runs out today has not expired yet.
const isTodayOrLater = (value, now = new Date()) => {
  const parts = dateParts((asText(value) || "").replace(/T.*$/, ""));
  if (!parts) return false;
  const [y, m, d] = todayParts(now);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]) >= Date.UTC(y, m - 1, d);
};

let countryCodes;
const isCountryCode = (value) => {
  countryCodes = countryCodes || new Set(Country.getAllCountries().map((c) => c.isoCode));
  return countryCodes.has(value);
};

// Records hold a country or state as an ISO code or, from older forms, as a name.
const sameText = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
const findByCodeOrName = (list, value) =>
  list.find((item) => sameText(item.isoCode, value)) || list.find((item) => sameText(item.name, value));
const countryIso = (country) => (isBlank(country) ? "" : findByCodeOrName(Country.getAllCountries(), country)?.isoCode || "");
const statesOf = (country) => {
  const iso = countryIso(country);
  return iso ? State.getStatesOfCountry(iso) : [];
};
const hasStates = (country) => statesOf(country).length > 0;
const isUsCountry = (country) => countryIso(country) === "US";
// The state's code, or the value unchanged when it is not a state of that country.
const stateCode = (country, state) =>
  (isBlank(state) ? "" : findByCodeOrName(statesOf(country), state)?.isoCode || String(state));
const stateName = (country, state) =>
  (isBlank(state) ? "" : findByCodeOrName(statesOf(country), state)?.name || String(state));

const isValidZip = (value, country) => {
  const text = asText(value);
  const iso = countryIso(country);
  if (text === null) return false;
  if (iso === "IN") return /^\d{6}$/.test(text);
  if (iso === "US") return /^\d{5}(-\d{4})?$/.test(text);
  return within(text, LIMITS.zip) && /^[A-Za-z0-9 -]+$/.test(text);
};

// A timezone is an IANA name written the standard way ("Asia/Kolkata", "UTC"). The profile pages also store labels
// such as "Asia/Kolkata (IST)": the zone is the part before the label. Aliases such as "Asia/Calcutta" and the
// all-capital short names ("EST") are not accepted as new values; a saved value sent back unchanged always passes.
const ZONE_SHAPE = /^(UTC|[A-Z][A-Za-z_]*(\/[A-Za-z0-9_+-]+)+)$/;
const isValidTimezone = (value) => {
  const zone = (asText(value) || "").replace(/\s+\([^()]*\)$/, "");
  if (!ZONE_SHAPE.test(zone)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

// A US National Provider Identifier: 10 digits whose last digit is the Luhn check digit of "80840" + the first nine.
const isValidNpi = (value) => {
  const text = asText(value) || "";
  if (!/^\d{10}$/.test(text)) return false;
  let sum = 0;
  [...`80840${text}`].reverse().forEach((digit, index) => {
    let n = Number(digit);
    if (index % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  });
  return sum % 10 === 0;
};
const isUsStateList = (value) => {
  const states = State.getStatesOfCountry("US");
  return Array.isArray(value) && value.length <= LIMITS.listItems && value.every((s) => typeof s === "string" && Boolean(findByCodeOrName(states, s)));
};
const isCountryList = (value) => {
  const countries = Country.getAllCountries();
  return Array.isArray(value) && value.length <= LIMITS.listItems && value.every((c) => typeof c === "string" && Boolean(findByCodeOrName(countries, c)));
};

// ---- Licence documents: one PDF for each US state and each other country the doctor lists ----
const LICENCE_KINDS = ["us_state", "country"];
const licenceList = (kind) => (kind === "us_state" ? State.getStatesOfCountry("US") : Country.getAllCountries());
// The ISO code of a listed place (the list may hold a code or, in older data, a name); "" when it is no real place.
const licenceIso = (kind, value) => (typeof value !== "string" || isBlank(value) || !LICENCE_KINDS.includes(kind)
  ? "" : findByCodeOrName(licenceList(kind), value)?.isoCode || "");
const licenceLabel = (kind, iso) => `Licence for ${findByCodeOrName(licenceList(kind), iso)?.name || iso}`;
// The places the doctor lists. US states count only for a US registration, unless `anyCountry` asks for all of them.
const licencePlaces = (record, { anyCountry = false } = {}) => {
  const seen = new Set();
  const places = [];
  const add = (kind, values) => (Array.isArray(values) ? values : []).forEach((value) => {
    const iso = licenceIso(kind, value);
    if (iso && !seen.has(`${kind}:${iso}`)) { seen.add(`${kind}:${iso}`); places.push({ kind, name: iso }); }
  });
  if (anyCountry || isUsCountry(record?.registrationCountry)) add("us_state", record?.licensedStates);
  add("country", record?.internationalLicenses);
  return places;
};
const licenceFile = (record, kind, iso) => {
  const entry = (Array.isArray(record?.additionalLicences) ? record.additionalLicences : [])
    .find((item) => item && item.kind === kind && licenceIso(kind, item.name) === iso);
  return entry && typeof entry.file === "string" ? entry.file.trim() : "";
};
// The listed places that have no file yet: [{ kind, name, label: "Licence for Texas" }].
const missingLicenceFiles = (record) => licencePlaces(record)
  .filter(({ kind, name }) => !licenceFile(record, kind, name))
  .map(({ kind, name }) => ({ kind, name, label: licenceLabel(kind, name) }));
// The entries whose place is still listed, one per place, with the ISO code as its name.
const keepChosenLicences = (entries, record) => {
  const chosen = new Set(licencePlaces(record, { anyCountry: true }).map(({ kind, name }) => `${kind}:${name}`));
  const byPlace = new Map();
  (Array.isArray(entries) ? entries : []).forEach((item) => {
    const iso = item && licenceIso(item.kind, item.name);
    if (iso && chosen.has(`${item.kind}:${iso}`)) byPlace.set(`${item.kind}:${iso}`, { kind: item.kind, name: iso, file: item.file });
  });
  return [...byPlace.values()];
};
const isLicenceList = (value) => Array.isArray(value) && value.length <= LIMITS.listItems * 2 && value.every((item) =>
  isRecord(item) && Boolean(licenceIso(item.kind, item.name)) && typeof item.file === "string" && item.file.trim() !== "" && item.file.length <= 300);

const isValidFee = (value, currency) => {
  const text = asText(value);
  const amount = text === null || text === "" ? NaN : Number(text);
  const cap = FEE_CAPS[currency] || FEE_CAPS.USD;
  return Number.isFinite(amount) && amount >= MIN_FEE && amount <= cap && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
};

const check = (ok, message) => (ok ? "" : message);

// "Mon, Tue, Wed": days of the week, each once.
const isDaysText = (value) => {
  const parts = (asText(value) || "").split(/\s*,\s*/);
  return parts.every((day) => WEEK_DAYS.includes(day)) && new Set(parts).size === parts.length;
};
// "09:00-17:00": two real times, the start before the end.
const isHoursText = (value) => {
  const match = HOURS.exec(asText(value) || "");
  if (!match) return false;
  const [, h1, m1, h2, m2] = match.map(Number);
  return h1 * 60 + m1 < h2 * 60 + m2;
};

const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const onlyKeys = (value, keys) => Object.keys(value).every((key) => keys.includes(key));
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
// A block may run past midnight (20:00 to 02:00), so the end can be before the start but not equal to it.
const isTimeBlock = (block) => isRecord(block) && CLOCK_TIME.test(block.start) && CLOCK_TIME.test(block.end) && block.start !== block.end;
// A day that is off may keep unfinished times; a day that is on needs at least one complete block.
const isScheduleDay = (day) => {
  if (!isRecord(day) || !onlyKeys(day, ["enabled", "blocks"]) || typeof day.enabled !== "boolean") return false;
  const blocks = day.blocks === undefined ? [] : day.blocks;
  if (!Array.isArray(blocks) || blocks.length > LIMITS.dayBlocks) return false;
  const shaped = blocks.every((b) => isRecord(b) && onlyKeys(b, ["start", "end"])
    && [b.start, b.end].every((time) => time === undefined || time === "" || (typeof time === "string" && CLOCK_TIME.test(time))));
  return shaped && (!day.enabled || (blocks.length > 0 && blocks.every(isTimeBlock)));
};
const isSchedule = (value) => isRecord(value) && onlyKeys(value, SCHEDULE_DAYS) && Object.values(value).every(isScheduleDay);
// What can safely be shown of a stored schedule, whatever is in it: known days with complete blocks, or null.
const cleanSchedule = (value) => {
  if (!isRecord(value)) return null;
  const days = SCHEDULE_DAYS.filter((day) => isRecord(value[day])).map((day) => [day, {
    enabled: value[day].enabled === true,
    blocks: (Array.isArray(value[day].blocks) ? value[day].blocks : []).filter(isTimeBlock)
      .slice(0, LIMITS.dayBlocks).map(({ start, end }) => ({ start, end })),
  }]);
  return days.length ? Object.fromEntries(days) : null;
};
const isTextList = (value) =>
  Array.isArray(value) && value.length <= LIMITS.listItems && value.every((item) => typeof item === "string" && plainText(item, LIMITS.shortText));

const isEmail = (text) => text.length <= LIMITS.email && EMAIL.test(text);
// An IBAN: country, check digits and account; the ISO 13616 mod-97 check must give 1.
const isIban = (value) => {
  const text = String(value || "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(text)) return false;
  let rest = 0;
  for (const char of text.slice(4) + text.slice(0, 4)) {
    const digits = /[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of digits) rest = (rest * 10 + Number(digit)) % 97;
  }
  return rest === 1;
};
// Bank account: 6-34 letters and digits; one that starts with two letters is an IBAN and must be valid.
const bankAccountError = (text) => {
  if (!within(text, LIMITS.accountNumber) || !/^[A-Za-z0-9]+$/.test(text)) return MESSAGES.accountBank;
  return /^[A-Za-z]{2}/.test(text) && !isIban(text) ? MESSAGES.iban : "";
};
const isUpiId = (text) => {
  const match = UPI_ID.exec(text);
  return Boolean(match) && within(match[1], LIMITS.upiHandle) && within(match[2], LIMITS.upiBank);
};
// The method the account details belong to: the one sent with them, otherwise the saved one.
const methodOf = ({ data, stored }) =>
  (Object.prototype.hasOwnProperty.call(data, "payoutMethod") ? data.payoutMethod : stored.payoutMethod);
const accountError = (value, context) => {
  const text = asText(value) || "";
  switch (methodOf(context)) {
    case "bank": return bankAccountError(text);
    case "paypal": return check(isEmail(text), MESSAGES.accountPaypal);
    case "upi": return check(isUpiId(text), MESSAGES.accountUpi);
    case "wise": return check(isEmail(text) || !bankAccountError(text), MESSAGES.accountWise);
    // "Other", and records saved before the method was asked.
    default: return check(within(text, LIMITS.accountNumber) && /^[A-Za-z0-9]+$/.test(text), MESSAGES.accountNumber);
  }
};

// Payout is fully optional: no payout field is required, started or not. What is typed is still checked for
// format. payoutStarted only tells whether the doctor has begun to fill it.
const PAYOUT_FIELDS = ["payoutCountry", "accountHolderName", "payoutMethod", "accountNumber"];
const PAYOUT_MESSAGES = {
  payoutCountry: "Please select the payout country", accountHolderName: "Account holder name is required",
  payoutMethod: "Please choose a payment method", accountNumber: "Account / payout details are required",
};
const payoutStarted = (values) => {
  const filled = (field) => !isBlank(values?.[field]);
  const details = ["accountHolderName", "payoutMethod", "bankName", "accountNumber"].some(filled);
  return details || (filled("payoutCountry") && values.payoutCountry !== values.country);
};
// A record saved before the method was asked has a free-text bank / method instead: that counts as chosen.
const payoutFieldEmpty = (values, field) =>
  isBlank(values?.[field]) && !(field === "payoutMethod" && !isBlank(values?.bankName));
// No payout field is mandatory, so nothing is ever missing. Kept so callers and exports stay the same.
const payoutMissing = () => [];
const countryOf = ({ data, stored }) => (isBlank(data.country) ? stored.country : data.country);

// field -> (value, context) => message, or "" when valid. context: { data, stored, now }.
const RULES = {
  firstName: (v) => check(isPersonName(v, LIMITS.firstName), MESSAGES.personName),
  surname: (v) => check(isPersonName(v, LIMITS.surname), MESSAGES.personName),
  state: (v, context) => {
    const states = statesOf(countryOf(context));
    const ok = states.length ? Boolean(findByCodeOrName(states, v)) : plainText(v, LIMITS.stateText);
    return check(ok, MESSAGES.state);
  },
  gender: (v, { stored }) => check(GENDERS.includes(v) || (LEGACY_GENDERS.includes(v) && stored.gender === v), MESSAGES.gender),
  dob: (v, { now }) => check(isAdultDob(v, now), MESSAGES.dob),
  country: (v) => check(isCountryCode(v), MESSAGES.country),
  registrationCountry: (v) => check(isCountryCode(v), MESSAGES.country),
  payoutCountry: (v) => check(isCountryCode(v), MESSAGES.country),
  city: (v) => check(
    typeof v === "string" && v.trim().length <= LIMITS.city && NAME_CHARS.test(v.trim()) && HAS_LETTER.test(v), MESSAGES.city),
  zip: (v, context) => check(isValidZip(v, countryOf(context)), MESSAGES.zip),
  address: (v) => check(plainText(v, LIMITS.address), MESSAGES.address),
  languagesKnown: (v, { stored }) => {
    // Languages already on the record stay acceptable; only new ones must come from the list.
    const known = new Set([...LANGUAGES, ...[].concat(stored.languagesKnown || [])].map((l) => String(l).trim().toLowerCase()));
    const ok = Array.isArray(v) && v.length <= LIMITS.languages && v.every((l) => typeof l === "string" && known.has(l.trim().toLowerCase()));
    return check(ok, MESSAGES.languages);
  },
  medicalCouncilName: (v) => check(
    within(asText(v), LIMITS.medicalCouncilName) && HAS_LETTER.test(asText(v)) && COUNCIL_CHARS.test(asText(v)), MESSAGES.council),
  medicalRegistrationNumber: (v) => check(
    within(asText(v), LIMITS.medicalRegistrationNumber) && /^[A-Za-z0-9 ./-]+$/.test(asText(v)), MESSAGES.registrationNumber),
  licenseExpiryDate: (v, { now }) => check(isTodayOrLater(v, now), MESSAGES.expired),
  specialization: (v) => check(
    SPECIALTIES.includes(v) || (within(asText(v), LIMITS.specialtyText) && /^[\p{L}\p{M} ]+$/u.test(asText(v))), MESSAGES.specialty),
  qualification: (v) => {
    const text = asText(v);
    return check(text !== null && text.length <= LIMITS.qualification && QUALIFICATION_CHARS.test(text), MESSAGES.qualification);
  },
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
  // The other two services of "Your Service Fees": each fee is judged with its own currency.
  houseCallFee: (v, { data, stored }) => check(isValidFee(v, data.houseCallCurrency || stored.houseCallCurrency || "USD"), MESSAGES.fee),
  houseCallCurrency: (v) => check(FEE_CURRENCIES.includes(v), MESSAGES.currency),
  clinicVisitFee: (v, { data, stored }) => check(isValidFee(v, data.clinicVisitCurrency || stored.clinicVisitCurrency || "USD"), MESSAGES.fee),
  clinicVisitCurrency: (v) => check(FEE_CURRENCIES.includes(v), MESSAGES.currency),
  availableDaysText: (v) => check(isDaysText(v), MESSAGES.days),
  availableHoursText: (v) => check(isHoursText(v), MESSAGES.hours),
  accountHolderName: (v) => check(isValidName(v, LIMITS.accountHolderName), MESSAGES.accountHolder),
  payoutMethod: (v) => check(PAYOUT_METHODS.includes(v), MESSAGES.payoutMethod),
  bankName: (v) => check(plainText(v, LIMITS.bankName), MESSAGES.tooLong),
  accountNumber: accountError,
  // Fields of the older form, the profile page and the admin edit page.
  countryCode: (v) => check(/^\+?\d{1,4}$/.test(asText(v) || ""), MESSAGES.phone),
  subSpecialization: (v) => {
    const text = asText(v);
    return check(text !== null && text.length <= LIMITS.shortText && QUALIFICATION_CHARS.test(text), MESSAGES.subSpecialization);
  },
  npiNumber: (v) => check(isValidNpi(v), MESSAGES.npi),
  medicalSchool: (v) => check(plainText(v, LIMITS.medicalSchool), MESSAGES.plainText),
  registrationYear: (v, { now }) => check(
    /^\d{4}$/.test(asText(v) || "") && Number(v) >= LIMITS.firstYear && Number(v) <= now.getFullYear(), MESSAGES.year),
  medicalLicense: (v) => check(
    within(asText(v), LIMITS.medicalRegistrationNumber) && /^[A-Za-z0-9 ./-]+$/.test(asText(v)), MESSAGES.registrationNumber),
  consultationMode: (v) => check(CONSULTATION_MODES.includes(v), MESSAGES.choice),
  clinicName: (v) => check(plainText(v, LIMITS.shortText), MESSAGES.plainText),
  clinicAddress: (v) => check(plainText(v, LIMITS.clinicAddress), MESSAGES.plainText),
  idProofType: (v) => check(plainText(v, LIMITS.shortText), MESSAGES.plainText),
  licensedStates: (v) => check(isUsStateList(v), MESSAGES.usStates),
  internationalLicenses: (v) => check(isCountryList(v), MESSAGES.licenceCountries),
  additionalLicences: (v) => check(isLicenceList(v), MESSAGES.licenceDocs),
  ifscCode: (v) => check(/^[A-Za-z0-9]{8,11}$/.test(asText(v) || ""), MESSAGES.swift),
  paypalId: (v) => check(plainText(v, LIMITS.email), MESSAGES.plainText),
  payoutEmail: (v) => check(isEmail(asText(v) || ""), MESSAGES.email),
  stripeAccountId: (v) => check(plainText(v, LIMITS.shortText), MESSAGES.plainText),
  availability: (v) => check(isSchedule(v), MESSAGES.availability),
  referralSourceOther: (v) => check(typeof v === "string" && v.trim().length <= LIMITS.referralSourceOther, MESSAGES.tooLong),
};

// A saved value that is sent back unchanged always passes: the rules judge new and edited values.
const KEPT_AS_STORED = [
  "firstName", "surname", "city", "zip", "address", "state", "experience", "qualification",
  "medicalCouncilName", "availableDaysText", "availableHoursText", "bankName", "accountNumber",
  "countryCode", "subSpecialization", "timezone", "npiNumber", "medicalSchool", "registrationYear", "medicalLicense", "consultationMode",
  "clinicName", "clinicAddress", "idProofType", "licensedStates", "internationalLicenses", "additionalLicences", "ifscCode", "paypalId",
  "payoutEmail", "stripeAccountId", "availability", "licenseExpiryDate",
];
// Lists and schedules are compared by content, whatever the order of their keys.
const contentOf = (value) => JSON.stringify(value, (key, item) =>
  (isRecord(item) ? Object.fromEntries(Object.keys(item).sort().map((k) => [k, item[k]])) : item));
const sameValue = (a, b) => ([a, b].some((v) => v && typeof v === "object") ? contentOf(a) === contentOf(b) : asText(a) === asText(b));
// These are only unchanged while the field they depend on is: ZIP and state on the country, the
// account details on the payment method.
const BOUND_TO = { zip: "country", state: "country", accountNumber: "payoutMethod" };
const isUnchanged = (field, value, { data, stored }) => {
  const bound = BOUND_TO[field];
  return KEPT_AS_STORED.includes(field) && !isBlank(stored[field]) && sameValue(value, stored[field])
    && (!bound || isBlank(data[bound]) || data[bound] === stored[bound]);
};

// Format errors for the fields present in `data`. Empty values are always allowed here:
// required-ness is decided elsewhere. `stored` is the saved record, for values a rule reads
// that are not being sent. With partial: false, the fields in `required` must also be filled.
const validateEnrollmentFields = (data, { partial = true, stored = {}, now = new Date(), required = [] } = {}) => {
  const errors = {};
  const context = { data: data || {}, stored: stored || {}, now };
  for (const [field, value] of Object.entries(context.data)) {
    if (!Object.prototype.hasOwnProperty.call(RULES, field) || isBlank(value) || isUnchanged(field, value, context)) continue;
    const message = RULES[field](value, context);
    if (message) errors[field] = message;
  }
  const { data: sent, stored: saved } = context;
  if (Object.prototype.hasOwnProperty.call(sent, "phoneNumber") || Object.prototype.hasOwnProperty.call(sent, "countryCode")) {
    const number = sent.phoneNumber !== undefined ? sent.phoneNumber : saved.phoneNumber;
    const code = sent.countryCode !== undefined ? sent.countryCode : saved.countryCode;
    if (!isBlank(number) && !isValidPhone(code, number)) errors.phoneNumber = MESSAGES.phone;
  }
  // A fee needs the currency it is in: never assumed.
  if (!isBlank(sent.consultantFees) && isBlank(sent.feeCurrency)) {
    errors.feeCurrency = MESSAGES.currencyRequired;
  }
  if (!isBlank(sent.houseCallFee) && isBlank(sent.houseCallCurrency)) errors.houseCallCurrency = MESSAGES.currencyRequired;
  if (!isBlank(sent.clinicVisitFee) && isBlank(sent.clinicVisitCurrency)) errors.clinicVisitCurrency = MESSAGES.currencyRequired;
  if (!partial) {
    for (const field of required) if (isBlank(sent[field])) errors[field] = MESSAGES.required;
  }
  return { errors };
};
// ---- shared rules: end ----

module.exports = {
  MESSAGES, LIMITS, GENDERS, LEGACY_GENDERS, LANGUAGES, SPECIALTIES, DURATIONS, FEE_CURRENCIES, FEE_CAPS, MIN_FEE, RULES,
  isUsCountry, isValidNpi, isValidName, isValidZip, hasStates, stateCode, stateName, isValidPhone, isAdultDob, ageOn, isFutureDate, isTodayOrLater, isValidTimezone, isValidFee, validateEnrollmentFields,
  PAYOUT_FIELDS, PAYOUT_MESSAGES, payoutStarted, payoutMissing,
  WEEK_DAYS, PAYOUT_METHODS, PAYOUT_METHOD_LABELS, isIban, isDaysText, isHoursText,
  SCHEDULE_DAYS, CONSULTATION_MODES, isSchedule, cleanSchedule,
  LICENCE_KINDS, licenceIso, licenceLabel, licencePlaces, missingLicenceFiles, keepChosenLicences,
};
