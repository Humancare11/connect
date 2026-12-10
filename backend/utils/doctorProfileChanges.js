// What differs between a saved doctor record and submitted values: used to stage an approved doctor's edit for
// review, and to check only what an admin actually changed.
const { keyFromStoredValue } = require("./uploadStorage");

const PROFILE_CHANGE_LABELS = {
  firstName: "First Name",
  surname: "Surname",
  email: "Email",
  countryCode: "Country Code",
  phoneNumber: "Phone Number",
  gender: "Gender",
  dob: "Date of Birth",
  country: "Country",
  state: "State / Province",
  city: "City",
  zip: "ZIP / Postal Code",
  address: "Address",
  languagesKnown: "Languages Known",
  licensedStates: "State/Territory Licensing",
  internationalLicenses: "International Medical Licenses",
  specialization: "Specialization",
  subSpecialization: "Sub-Specialization",
  qualification: "Qualification",
  experience: "Years of Experience",
  medicalSchool: "Medical School",
  registrationYear: "Graduation Year",
  medicalCouncilName: "Medical Council",
  medicalRegistrationNumber: "Medical Registration Number",
  medicalLicense: "Medical License Number",
  consultationMode: "Consultation Mode",
  consultantFees: "Consultation Fee",
  feeCurrency: "Fee Currency",
  aboutDoctor: "Professional Bio",
  clinicName: "Clinic Name",
  clinicAddress: "Clinic Address",
  profilePhoto: "Profile Photo",
  idProof: "Government ID / Nationality Proof",
  degreeFile: "Medical Degree Certificate",
  medicalLicenseFile: "Medical License Document",
  malpracticeInsuranceFile: "Malpractice Insurance License",
  bankName: "Bank Name",
  accountHolderName: "Account Holder Name",
  accountNumber: "Account Number",
  ifscCode: "SWIFT / BIC Code",
  payoutEmail: "Payout Email",
  paypalId: "PayPal ID",
  timezone: "Timezone",
  availability: "Availability Schedule",
  registrationCountry: "Country of Registration",
  licenseExpiryDate: "Licence Expiry Date",
  consultationDuration: "Consultation Duration (minutes)",
  availableDaysText: "Available Days",
  availableHoursText: "Available Hours",
  feeInputMode: "Fee Entry Mode",
  payoutCountry: "Payout Country",
  payoutMethod: "Payment Method",
};

const TRACKED_PROFILE_FIELDS = Object.keys(PROFILE_CHANGE_LABELS);
const DOCTOR_DOCUMENT_FIELDS = new Set(["profilePhoto", "idProof", "degreeFile", "medicalLicenseFile", "malpracticeInsuranceFile"]);
// Fields whose values are complex objects — compare with stable JSON (sorted keys).
const DOCTOR_OBJECT_FIELDS = new Set(["availability"]);

// Date fields arrive as "YYYY-MM-DD" and are stored as Date: compare the day only.
const DOCTOR_DATE_FIELDS = new Set(["licenseExpiryDate"]);
const toDay = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : "";
};

const normalizeComparableValue = (value) => {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return Number.isFinite(value) ? value : "";
  if (typeof value === "string") return value.trim();
  return value;
};

const valuesEqual = (left, right) =>
  JSON.stringify(normalizeComparableValue(left)) === JSON.stringify(normalizeComparableValue(right));

// For document fields the frontend may send a normalised URL (e.g.
// "/api/uploads/uploads/doctors/…") instead of the bare S3 key stored in the
// database. Reduce both sides to their S3 key before comparing.
const normalizeDocValue = (value) => keyFromStoredValue(value || "");

// Stable JSON serialisation for complex objects (sorts keys recursively so
// that insertion-order differences don't produce false positives).
function stableStringify(value) {
  if (value === null || value === undefined) return JSON.stringify(null);
  if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
  if (typeof value !== "object") return JSON.stringify(value);
  return "{" + Object.keys(value).sort().map((k) => JSON.stringify(k) + ":" + stableStringify(value[k])).join(",") + "}";
}

const buildPendingProfileChanges = (enrollment, updates) =>
  TRACKED_PROFILE_FIELDS
    .filter((field) => Object.prototype.hasOwnProperty.call(updates, field))
    .filter((field) => {
      const stored = enrollment.get(field);
      const submitted = updates[field];
      if (DOCTOR_DOCUMENT_FIELDS.has(field)) {
        return normalizeDocValue(stored) !== normalizeDocValue(submitted);
      }
      if (DOCTOR_DATE_FIELDS.has(field)) {
        return toDay(stored) !== toDay(submitted);
      }
      if (DOCTOR_OBJECT_FIELDS.has(field)) {
        return stableStringify(stored) !== stableStringify(submitted);
      }
      return !valuesEqual(stored, submitted);
    })
    .map((field) => ({
      field,
      label: PROFILE_CHANGE_LABELS[field],
      // Always store the bare S3 key for document fields so comparisons
      // remain stable regardless of how the frontend serialises the URL.
      previousValue: DOCTOR_DOCUMENT_FIELDS.has(field)
        ? normalizeDocValue(enrollment.get(field))
        : enrollment.get(field),
      newValue: DOCTOR_DOCUMENT_FIELDS.has(field)
        ? normalizeDocValue(updates[field])
        : updates[field],
    }));

module.exports = { PROFILE_CHANGE_LABELS, DOCTOR_DOCUMENT_FIELDS, stableStringify, buildPendingProfileChanges };
