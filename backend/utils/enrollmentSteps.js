// Doctor onboarding v2: named wizard steps, their writable fields and "done" rules.
// Used by routes/doctorAuth.js and the admin doctor list.

const { hasStates, isUsCountry, missingLicenceFiles } = require("./doctorFieldRules");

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
        "npiNumber", "licensedStates", "internationalLicenses", "additionalLicences", "idProof", "malpracticeInsuranceFile",
    ],
    professional: ["specialization", "subSpecialization", "qualification", "experience", "aboutDoctor"],
    availability: [
        "timezone", "consultationDuration", "availableDaysText", "availableHoursText",
        "feeInputMode", "consultantFees", "feeCurrency",
        "houseCallFee", "houseCallCurrency", "clinicVisitFee", "clinicVisitCurrency",
    ],
    payout: ["payoutCountry", "accountHolderName", "payoutMethod", "bankName", "accountNumber"],
};

// Required fields of the mandatory steps. Optional steps have none.
const REQUIRED_FIELDS = {
    identity: {
        firstName: "First Name", surname: "Last Name", phoneNumber: "Mobile Number",
        dob: "Date of Birth", country: "Country", state: "State / Province", city: "City",
        referralSource: "How did you hear about us?",
    },
    licence: {
        registrationCountry: "Country of registration", medicalCouncilName: "Medical council / authority",
        medicalRegistrationNumber: "Registration number", medicalLicenseFile: "Registration certificate",
        npiNumber: "NPI number (US)",
    },
};

// An optional step counts as done once one of its main fields is filled.
const OPTIONAL_STEP_FIELDS = {
    professional: ["specialization", "qualification", "experience", "aboutDoctor"],
    availability: ["consultantFees", "houseCallFee", "clinicVisitFee", "availableDaysText", "availableHoursText"],
    payout: ["accountHolderName", "payoutMethod", "bankName", "accountNumber"],
};

const isPresent = (value) => {
    if (Array.isArray(value)) return value.some((item) => String(item ?? "").trim() !== "");
    return value !== undefined && value !== null && String(value).trim() !== "";
};

// The NPI is asked only of US doctors on the v2 wizard; the old form kept it in the registration number.
const npiApplies = (record) => record?.onboardingVersion === 2 && isUsCountry(record?.registrationCountry);

// Field keys of `step` that are required and missing from `record`.
const missingFields = (step, record) =>
    Object.keys(REQUIRED_FIELDS[step] || {}).filter(
        // A country without states or provinces has nothing to choose.
        (field) => !isPresent(record?.[field])
            && (field !== "state" || hasStates(record?.country))
            && (field !== "npiNumber" || npiApplies(record)),
    );

// Labels ("Licence for Texas") of the listed states and countries that have no licence document yet. Asked of the
// wizard records only, and of the licence step only.
const missingLicences = (record) =>
    (record?.onboardingVersion === 2 ? missingLicenceFiles(record).map(({ label }) => label) : []);

// What a mandatory step still lacks, as labels.
const missingLabels = (step, record) => [
    ...missingFields(step, record).map((field) => REQUIRED_FIELDS[step][field]),
    ...(step === "licence" ? missingLicences(record) : []),
];

const isStepDone = (step, record) =>
    OPTIONAL_STEP_FIELDS[step]
        ? OPTIONAL_STEP_FIELDS[step].some((field) => isPresent(record?.[field]))
        : missingLabels(step, record).length === 0;

const countStepsDone = (stepsDone) => STEP_NAMES.filter((name) => stepsDone?.[name] === true).length;

// ── Admin profile page: per-step status ────────────────────────────────────────
// "completed" | "filled" | "not_filled" for each of the five steps. Steps 1 and 2 are mandatory,
// 3 to 5 optional. Wizard (v2) records trust stepsDone; older records, which have no stepsDone,
// are judged from the data they hold, using the fields the old form collected.
const STEP_TITLES = {
    identity: "Personal & contact details",
    licence: "Medical licence verification",
    professional: "Professional profile",
    availability: "Availability & consultation fees",
    payout: "Payout details",
};
const MANDATORY_STEPS = ["identity", "licence"];

const hasAvailabilityData = (record) => {
    const week = record?.availability;
    const anyDay = week && typeof week === "object"
        && Object.values(week).some((day) => day && day.enabled === true);
    return Boolean(anyDay) || isPresent(record?.timezone) || isPresent(record?.consultantFees)
        || isPresent(record?.houseCallFee) || isPresent(record?.clinicVisitFee)
        || isPresent(record?.availableDaysText) || isPresent(record?.availableHoursText);
};
const OLD_STEP_HAS_DATA = {
    identity: (r) => ["firstName", "surname", "phoneNumber", "gender", "dob", "country"].some((f) => isPresent(r?.[f])),
    licence: (r) => ["registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "medicalLicense", "medicalLicenseFile", "degreeFile"].some((f) => isPresent(r?.[f])),
    professional: (r) => ["specialization", "qualification", "experience", "aboutDoctor"].some((f) => isPresent(r?.[f])),
    availability: hasAvailabilityData,
    payout: (r) => ["accountHolderName", "payoutMethod", "bankName", "accountNumber", "paypalId", "payoutEmail", "ifscCode"].some((f) => isPresent(r?.[f])),
};
// What the old form needed for a mandatory step to count as complete.
const OLD_STEP_COMPLETE = {
    identity: (r) => ["firstName", "phoneNumber", "dob", "country"].every((f) => isPresent(r?.[f])),
    licence: (r) => isPresent(r?.medicalLicenseFile) && (isPresent(r?.medicalRegistrationNumber) || isPresent(r?.medicalLicense)),
};

// What an admin approval needs, as labels of the missing fields. Judged from the saved values only, never from
// step counters. Records of the old form are held to what that form asked for.
const OLD_REQUIRED = {
    firstName: "First Name", phoneNumber: "Mobile Number", dob: "Date of Birth", country: "Country",
    medicalLicenseFile: "Registration certificate",
};
function missingForApproval(record) {
    if (record?.onboardingVersion === 2) {
        return MANDATORY_STEPS.flatMap((step) => missingLabels(step, record));
    }
    const missing = Object.keys(OLD_REQUIRED).filter((field) => !isPresent(record?.[field])).map((field) => OLD_REQUIRED[field]);
    if (!isPresent(record?.medicalRegistrationNumber) && !isPresent(record?.medicalLicense)) missing.push("Registration number");
    return missing;
}
// Required fields an approved doctor's staged edit would empty.
const requiredLabel = (field) => REQUIRED_FIELDS.identity[field] || REQUIRED_FIELDS.licence[field];
const emptiedByChanges = (record, changes) => (changes || [])
    .filter(({ field, newValue }) => requiredLabel(field) && isPresent(record?.[field]) && !isPresent(newValue)
        && (field !== "state" || hasStates((changes.find((c) => c.field === "country") || { newValue: record.country }).newValue))
        && (field !== "npiNumber" || npiApplies(record)))
    .map(({ field }) => requiredLabel(field));

// Steps of an unsubmitted old-form record that hold data (at most 4: only a submission completes the fifth).
const oldStepsWithData = (record) =>
    Math.min(4, computeStepStatus(record).steps.filter((step) => step.status !== "not_filled").length);

function computeStepStatus(record) {
    const version = record?.onboardingVersion === 2 ? 2 : 1;
    const steps = STEP_NAMES.map((key, index) => {
        const mandatory = MANDATORY_STEPS.includes(key);
        // A doctor already approved keeps the step as completed: the licence documents are asked when they next edit it.
        const needsLicences = key === "licence" && version === 2 && record?.approvalStatus !== "approved" && missingLicences(record).length > 0;
        const flagged = record?.stepsDone?.[key] === true && !needsLicences;
        let status;
        if (flagged) status = "completed";
        else if (mandatory && (version === 2 ? missingLabels(key, record).length === 0 || (key === "licence" && record?.approvalStatus === "approved" && missingFields(key, record).length === 0) : OLD_STEP_COMPLETE[key](record))) status = "completed";
        else if (OLD_STEP_HAS_DATA[key](record)) status = "filled";
        else status = "not_filled";
        // A mandatory step that is only partly filled is "filled", never "completed".
        return { key, number: index + 1, title: STEP_TITLES[key], mandatory, status };
    });
    return { version, steps };
}

module.exports = {
    STEP_TITLES,
    computeStepStatus,
    missingForApproval,
    emptiedByChanges,
    oldStepsWithData,
    STEP_NAMES,
    STEP_LABELS_V2,
    NAMED_STEP_ALLOWLIST,
    REQUIRED_FIELDS,
    isPresent,
    missingFields,
    missingLabels,
    missingLicences,
    OPTIONAL_STEP_FIELDS,
    isStepDone,
    countStepsDone,
};
