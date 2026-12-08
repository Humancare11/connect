// Validation for the "List your clinic" form (POST /api/doctor/clinic-listing).
const { isValidName, MESSAGES } = require("./doctorFieldRules");

const SHORT_MAX = 200;
const LONG_MAX = 2000;
const CLINIC_TYPES = ["General clinic", "Specialty clinic", "Hospital", "Diagnostic centre", "Other"];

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
    additionalInfo: { label: "Additional information", required: false, max: LONG_MAX },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Digits with optional +, spaces and hyphens; 6 to 15 digits.
const isClinicPhone = (value) => /^\+?[\d -]+$/.test(value) && /^(\D*\d){6,15}\D*$/.test(value);
const NO_ANGLE_FIELDS = ["clinicName", "services", "address"];

const isWebUrl = (value) => {
    try {
        const url = new URL(value);
        return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
    } catch {
        return false;
    }
};

// Returns { data, errors }: only the known fields, trimmed; errors is keyed by field.
function validateClinicListing(body) {
    const data = {};
    const errors = {};
    for (const [field, rule] of Object.entries(CLINIC_FIELDS)) {
        const raw = body?.[field];
        if (raw !== undefined && raw !== null && typeof raw !== "string") {
            errors[field] = `${rule.label} must be text.`;
            continue;
        }
        const value = (raw || "").trim();
        data[field] = value;
        if (!value) {
            if (rule.required) errors[field] = `${rule.label} is required.`;
        } else if (value.length > rule.max) {
            errors[field] = `${rule.label} must be at most ${rule.max} characters.`;
        }
    }
    if (data.email && !errors.email && !EMAIL_RE.test(data.email)) errors.email = "Enter a valid email address.";
    if (data.website && !errors.website && !isWebUrl(data.website)) errors.website = "Enter a full web address, starting with http:// or https://.";
    if (data.clinicType && !CLINIC_TYPES.includes(data.clinicType)) errors.clinicType = "Choose a clinic type from the list.";
    if (data.phone && !errors.phone && !isClinicPhone(data.phone)) errors.phone = MESSAGES.phone;
    if (data.contactPerson && !errors.contactPerson && !isValidName(data.contactPerson, [2, SHORT_MAX])) errors.contactPerson = MESSAGES.name;
    for (const field of NO_ANGLE_FIELDS) {
        if (data[field] && !errors[field] && /[<>]/.test(data[field])) errors[field] = `${CLINIC_FIELDS[field].label} cannot contain < or >.`;
    }
    return { data, errors };
}

module.exports = { validateClinicListing, CLINIC_FIELDS, CLINIC_TYPES, SHORT_MAX, LONG_MAX };
