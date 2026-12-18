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
  npiNumber: "NPI Number (US)",
  licensedStates: "State/Territory Licensing",
  internationalLicenses: "International Medical Licenses",
  additionalLicences: "Licence documents (states and countries)",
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
  houseCallFee: "House Call Visit Fee",
  houseCallCurrency: "House Call Visit Currency",
  clinicVisitFee: "Clinical Visit Fee",
  clinicVisitCurrency: "Clinical Visit Currency",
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
// The licence documents: a list of { kind, name, file }, compared by place and file key, and kept as plain values.
const normalizeLicences = (value) => (Array.isArray(value) ? value : [])
  .filter((item) => item && item.kind && item.name)
  .map((item) => ({ kind: item.kind, name: item.name, file: keyFromStoredValue(item.file || "") }))
  .sort((a, b) => `${a.kind}:${a.name}`.localeCompare(`${b.kind}:${b.name}`));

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
      if (field === "additionalLicences") return stableStringify(normalizeLicences(stored)) !== stableStringify(normalizeLicences(submitted));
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
    .map((field) => (field === "additionalLicences" ? {
      field,
      label: PROFILE_CHANGE_LABELS[field],
      previousValue: normalizeLicences(enrollment.get(field)),
      newValue: normalizeLicences(updates[field]),
    } : {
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

// ── Staged changes of an approved doctor ─────────────────────────────────────
// pendingProfileChanges holds what waits for an admin; the live fields are untouched until then.
const isWaiting = (enrollment) => enrollment.pendingRequestType === "profile_update" && enrollment.profileUpdateRequestStatus !== "approved"
  && enrollment.profileUpdateRequestStatus !== "rejected";
const plainChange = ({ field, label, previousValue, newValue }) => ({ field, label, previousValue, newValue });
const waitingChanges = (enrollment) => (isWaiting(enrollment) ? (enrollment.pendingProfileChanges || []).map(plainChange) : []);
const waitingValues = (enrollment) => Object.fromEntries(waitingChanges(enrollment).map(({ field, newValue }) => [field, newValue]));

// The waiting changes after another edit: earlier ones stay unless the same field was changed again. A field sent
// with its live value takes back the waiting change only when `withdraw` is set, that is when the sender showed
// the doctor the waiting value; other clients send the live value simply because they do not know about it.
function mergeWaitingChanges(enrollment, data, { withdraw = false } = {}) {
  const sent = buildPendingProfileChanges(enrollment, data);
  const replaced = new Set([...sent.map(({ field }) => field), ...(withdraw ? Object.keys(data) : [])]);
  return [...waitingChanges(enrollment).filter(({ field }) => !replaced.has(field)), ...sent];
}
const sameChanges = (a, b) => {
  const text = (list) => stableStringify(JSON.parse(JSON.stringify(Object.fromEntries(list.map(({ field, newValue }) => [field, newValue ?? null])))));
  return text(a) === text(b);
};

// Writes `changes` as the request that waits for an admin, or clears the request when there are none.
function setWaitingChanges(enrollment, changes, { requestedAt = new Date() } = {}) {
  enrollment.pendingProfileChanges = changes;
  enrollment.profileUpdateSnapshot = changes.length
    ? Object.fromEntries(changes.map(({ field, previousValue }) => [field, previousValue]))
    : undefined;
  enrollment.pendingRequestType = changes.length ? "profile_update" : "none";
  enrollment.profileUpdateRequestStatus = changes.length ? "pending" : "none";
  enrollment.profileUpdateRequestedAt = changes.length ? requestedAt : undefined;
  enrollment.profileUpdateReviewedAt = undefined;
  enrollment.markModified("pendingProfileChanges");
  enrollment.markModified("profileUpdateSnapshot");
}

// Fields that only make sense together: an admin edit of one also settles a waiting change of the other.
const LINKED_FIELDS = [["consultantFees", "feeCurrency"], ["houseCallFee", "houseCallCurrency"], ["clinicVisitFee", "clinicVisitCurrency"], ["payoutMethod", "accountNumber"]];
const withLinkedFields = (fields) => new Set(fields.flatMap((field) => [field, ...LINKED_FIELDS.filter((pair) => pair.includes(field)).flat()]));

module.exports = {
  PROFILE_CHANGE_LABELS, DOCTOR_DOCUMENT_FIELDS, stableStringify, buildPendingProfileChanges,
  waitingChanges, waitingValues, mergeWaitingChanges, sameChanges, setWaitingChanges, withLinkedFields,
};
