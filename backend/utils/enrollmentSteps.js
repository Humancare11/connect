// Doctor onboarding v2: named wizard steps, their writable fields and "done" rules.
// Used by routes/doctorAuth.js and the admin doctor list.

const { hasStates } = require("./doctorFieldRules");

const STEP_NAMES = ["identity", "licence", "professional", "availability", "payout"];
const STEP_LABELS_V2 = ["Identity", "Medical Licence", "Professional", "Availability", "Payout", "Submitted"];

const NAMED_STEP_ALLOWLIST = {
    identity: [
        "profilePhoto", "firstName", "surname", "countryCode", "phoneNumber", "gender", "dob",
        "country", "state", "city", "zip", "address", "languagesKnown", "referralSource", "referralSourceOther",
    ],
    licence: [
        "registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "medicalLicense",
        "licenseExpiryDate", "medicalLicenseFile", "degreeFile",
    ],
    professional: ["specialization", "qualification", "experience", "aboutDoctor"],
    availability: [
        "timezone", "consultationDuration", "availableDaysText", "availableHoursText",
        "feeInputMode", "consultantFees", "feeCurrency",
    ],
    payout: ["payoutCountry", "accountHolderName", "bankName", "accountNumber"],
};

// Required fields of the mandatory steps. Optional steps have none.
const REQUIRED_FIELDS = {
    identity: {
        profilePhoto: "Profile Photo", firstName: "First Name", phoneNumber: "Mobile Number",
        gender: "Gender", dob: "Date of Birth", country: "Country", state: "State / Province", zip: "ZIP / Postal Code",
        languagesKnown: "Languages Known", referralSource: "How did you hear about us?",
    },
    licence: {
        registrationCountry: "Country of registration", medicalCouncilName: "Medical council / authority",
        medicalRegistrationNumber: "Registration number", medicalLicenseFile: "Registration certificate",
    },
};

// An optional step counts as done once one of its main fields is filled.
const OPTIONAL_STEP_FIELDS = {
    professional: ["specialization", "qualification", "experience", "aboutDoctor"],
    availability: ["consultantFees", "availableDaysText", "availableHoursText"],
    payout: ["accountHolderName", "bankName", "accountNumber"],
};

const isPresent = (value) => {
    if (Array.isArray(value)) return value.some((item) => String(item ?? "").trim() !== "");
    return value !== undefined && value !== null && String(value).trim() !== "";
};

// Field keys of `step` that are required and missing from `record`.
const missingFields = (step, record) =>
    Object.keys(REQUIRED_FIELDS[step] || {}).filter(
        // A country without states or provinces has nothing to choose.
        (field) => !isPresent(record?.[field]) && (field !== "state" || hasStates(record?.country)),
    );

const isStepDone = (step, record) =>
    OPTIONAL_STEP_FIELDS[step]
        ? OPTIONAL_STEP_FIELDS[step].some((field) => isPresent(record?.[field]))
        : missingFields(step, record).length === 0;

const countStepsDone = (stepsDone) => STEP_NAMES.filter((name) => stepsDone?.[name] === true).length;

module.exports = {
    STEP_NAMES,
    STEP_LABELS_V2,
    NAMED_STEP_ALLOWLIST,
    REQUIRED_FIELDS,
    isPresent,
    missingFields,
    OPTIONAL_STEP_FIELDS,
    isStepDone,
    countStepsDone,
};
