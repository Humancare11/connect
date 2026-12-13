// Pure model of the doctor's own "My Profile" View (no React). Rebuilds on the client what the admin API computes on the
// server (step status), and holds the wording for each doctor state. Kept apart so it can be unit tested.
import { hasStates, isUsCountry, missingLicenceFiles } from "./enrollment/fieldRules.js";
import { isFilled, formatDateTime, describeChangeValue, weeklyScheduleChips, licenceChangeRows, fileNameOf, formatMoney } from "../admin/doctorProfileViewHelpers.js";

const text = (v) => (v === undefined || v === null ? "" : String(v).trim());

// ── Step status (port of backend/utils/enrollmentSteps.js computeStepStatus) ────
export const STEP_KEYS = ["identity", "licence", "professional", "availability", "payout"];
const MANDATORY = ["identity", "licence"];

const REQUIRED = {
  identity: ["firstName", "surname", "phoneNumber", "dob", "country", "state", "city", "referralSource"],
  licence: ["registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "medicalLicenseFile", "npiNumber"],
};
const OPTIONAL_FIELDS = {
  professional: ["specialization", "qualification", "experience", "aboutDoctor"],
  availability: ["consultantFees", "houseCallFee", "clinicVisitFee", "availableDaysText", "availableHoursText"],
  payout: ["accountHolderName", "payoutMethod", "bankName", "accountNumber"],
};
const npiApplies = (r) => r?.onboardingVersion === 2 && isUsCountry(r?.registrationCountry);

const missingFields = (step, r) => (REQUIRED[step] || []).filter(
  (f) => !isFilled(r?.[f]) && (f !== "state" || hasStates(r?.country)) && (f !== "npiNumber" || npiApplies(r)),
);
const missingLicences = (r) => (r?.onboardingVersion === 2 ? missingLicenceFiles(r) : []);
const missingCount = (step, r) => missingFields(step, r).length + (step === "licence" ? missingLicences(r).length : 0);

const weekHasDay = (week) => Boolean(week && typeof week === "object" && Object.values(week).some((d) => d && d.enabled === true));
const OLD_HAS_DATA = {
  identity: (r) => ["firstName", "surname", "phoneNumber", "gender", "dob", "country"].some((f) => isFilled(r?.[f])),
  licence: (r) => ["registrationCountry", "medicalCouncilName", "medicalRegistrationNumber", "medicalLicense", "medicalLicenseFile", "degreeFile"].some((f) => isFilled(r?.[f])),
  professional: (r) => OPTIONAL_FIELDS.professional.some((f) => isFilled(r?.[f])),
  availability: (r) => weekHasDay(r?.availability) || isFilled(r?.timezone) || OPTIONAL_FIELDS.availability.some((f) => isFilled(r?.[f])),
  payout: (r) => ["accountHolderName", "payoutMethod", "bankName", "accountNumber", "paypalId", "payoutEmail", "ifscCode"].some((f) => isFilled(r?.[f])),
};
const OLD_COMPLETE = {
  identity: (r) => ["firstName", "phoneNumber", "dob", "country"].every((f) => isFilled(r?.[f])),
  licence: (r) => isFilled(r?.medicalLicenseFile) && (isFilled(r?.medicalRegistrationNumber) || isFilled(r?.medicalLicense)),
};

// { version, steps: [{ key, mandatory, status }] } with status "completed" | "filled" | "not_filled".
export function computeStepStatus(record) {
  const version = record?.onboardingVersion === 2 ? 2 : 1;
  const steps = STEP_KEYS.map((key) => {
    const mandatory = MANDATORY.includes(key);
    const needsLicences = key === "licence" && version === 2 && record?.approvalStatus !== "approved" && missingLicences(record).length > 0;
    const flagged = record?.stepsDone?.[key] === true && !needsLicences;
    let status;
    if (flagged) status = "completed";
    else if (mandatory && (version === 2
      ? missingCount(key, record) === 0 || (key === "licence" && record?.approvalStatus === "approved" && missingFields(key, record).length === 0)
      : OLD_COMPLETE[key](record))) status = "completed";
    else if (OLD_HAS_DATA[key](record)) status = "filled";
    else status = "not_filled";
    return { key, mandatory, status };
  });
  return { version, steps };
}

// ── Where the doctor is: one of "not_submitted" | "pending" | "approved" | "rejected" ──
export function doctorState(e) {
  if (e?.approvalStatus === "approved") return "approved";
  if (e?.approvalStatus === "rejected") return "rejected";
  return e?.formCompleted ? "pending" : "not_submitted";
}

export const STATE_CHIP = {
  not_submitted: { cls: "adpv3-chip--grey", label: "Not submitted" },
  pending: { cls: "adpv3-chip--amber", label: "Under review" },
  approved: { cls: "adpv3-chip--green", label: "Approved" },
  rejected: { cls: "adpv3-chip--red", label: "Rejected" },
};

export const STATE_MESSAGE = {
  not_submitted: "Your application is not submitted yet. Finish the steps below and submit it for review.",
  pending: "Your application is under review. You can keep editing; your changes are saved to the application.",
  approved: "",
  rejected: "Your application was rejected. Please update your details and resubmit.",
};

export const EDIT_NOTE = "Changes need admin approval";

// The label of the Edit button's save action, by state.
export const SAVE_LABEL = { not_submitted: "Save changes", pending: "Save changes", approved: "Save changes", rejected: "Save and resubmit" };

// ── Changes waiting for admin approval (approved doctors) ───────────────────────
export const waitingChanges = (e) => (
  e?.pendingRequestType === "profile_update" && e.profileUpdateRequestStatus === "pending" && Array.isArray(e.pendingProfileChanges)
    ? e.pendingProfileChanges.filter((c) => c?.field) : []
);
const waitingFields = (e) => new Set(waitingChanges(e).map((c) => c.field));

// What the doctor sees for each waiting change: label, current and new value as text.
const DOCUMENT_FIELDS = new Set(["profilePhoto", "idProof", "degreeFile", "medicalLicenseFile", "malpracticeInsuranceFile"]);
const changeText = (change, key) => {
  const value = change[key];
  if (DOCUMENT_FIELDS.has(change.field)) return isFilled(value) ? fileNameOf(value) : "—";
  return describeChangeValue(value);
};
export function waitingRows(e) {
  return waitingChanges(e).map((c) => {
    if (c.field === "additionalLicences") {
      const rows = licenceChangeRows(c);
      const named = (state) => rows.filter((r) => r.state === state).map((r) => r.label).join(", ");
      const parts = [named("uploaded") && `documents for ${named("uploaded")}`, named("removed") && `removed: ${named("removed")}`].filter(Boolean);
      return { field: c.field, label: c.label || "Licence documents", from: "", to: parts.join("; ") || "updated", plain: true };
    }
    return { field: c.field, label: c.label || c.field, from: changeText(c, "previousValue"), to: changeText(c, "newValue") };
  });
}

// Name of a document that only waits for approval ("" when none, or when it is the live file).
const keyOf = (value) => text(value).split("?")[0].replace(/^.*?\/api\/uploads\//, "");
export function stagedFile(e, field) {
  const change = waitingChanges(e).find((c) => c.field === field);
  const next = change ? keyOf(change.newValue) : "";
  return next && next !== keyOf(e?.[field]) ? fileNameOf(next) : "";
}
// The same for the licence document of one state or country.
export function stagedLicenceFile(e, kind, name) {
  const change = waitingChanges(e).find((c) => c.field === "additionalLicences");
  const item = (Array.isArray(change?.newValue) ? change.newValue : []).find((x) => x && x.kind === kind && x.name === name);
  const live = (Array.isArray(e?.additionalLicences) ? e.additionalLicences : []).find((x) => x && x.kind === kind && x.name === name);
  const next = keyOf(item?.file);
  return next && next !== keyOf(live?.file) ? fileNameOf(next) : "";
}

const money = (currency, amount) => formatMoney(Number(amount), text(currency) || "USD");
// "$80.00" when a new value of this fee waits for approval, otherwise "".
export function pendingAmount(e, fee) {
  const fields = waitingFields(e);
  const map = {
    video: ["consultantFees", "feeCurrency", "consultantFees", "feeCurrency"],
    house: ["houseCallFee", "houseCallCurrency", "houseCallFee", "houseCallCurrency"],
    clinic: ["clinicVisitFee", "clinicVisitCurrency", "clinicVisitFee", "clinicVisitCurrency"],
  }[fee];
  if (!map || !(fields.has(map[0]) || fields.has(map[1]))) return "";
  const changes = waitingChanges(e);
  const pick = (field, fallback) => {
    const hit = changes.find((c) => c.field === field);
    return hit ? hit.newValue : fallback;
  };
  const amount = pick(map[0], e?.[map[0]]);
  if (!isFilled(amount) || Number(amount) <= 0) return "Removed";
  return money(pick(map[1], e?.[map[1]]), amount);
}

// ── Payout ──────────────────────────────────────────────────────────────────────
// The doctor's own record carries the full number; the page only ever shows the last four digits.
export function maskAccount(value) {
  const digits = text(value).replace(/\s+/g, "");
  if (!digits) return "";
  const last4 = digits.slice(-4);
  return digits.length <= 4 ? `•••• ${last4}` : `•••• •••• ${last4}`;
}

// ── Old-form (v1) extras, shown inside the matching step, only when filled ─────
export function v1Extras(e) {
  if (e?.onboardingVersion === 2) return { clinic: [], schedule: [], payout: [] };
  const rows = (list) => list.filter((r) => isFilled(r.value));
  return {
    clinic: rows([{ label: "Clinic name", value: e?.clinicName }, { label: "Clinic address", value: e?.clinicAddress }]),
    schedule: weeklyScheduleChips(e?.availability),
    payout: rows([{ label: "SWIFT / BIC", value: e?.ifscCode }, { label: "PayPal ID", value: e?.paypalId }]),
  };
}

// ── Header ──────────────────────────────────────────────────────────────────────
export const lastUpdated = (e) => formatDateTime(e?.updatedAt) || "—";
