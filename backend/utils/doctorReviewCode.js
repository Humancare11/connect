// The review code: a mark of exactly what an admin was shown of an application. Approve sends it back, and is refused
// when the doctor changed something in between. updatedAt would not do: going online changes it too.
const crypto = require("crypto");
const { PROFILE_CHANGE_LABELS, stableStringify } = require("./doctorProfileChanges");

const REVIEWED_FIELDS = [
  ...Object.keys(PROFILE_CHANGE_LABELS), "idProofType", "stripeAccountId", "referralSource", "referralSourceOther",
  "approvalStatus", "formCompleted", "pendingRequestType", "profileDeleteRequestStatus",
];
const isEmpty = (value) => value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);

// `record`: a plain object, from lean() or toObject() (the two differ only in empty values and the default currency).
function reviewCode(record) {
  const shown = Object.fromEntries(REVIEWED_FIELDS.filter((field) => !isEmpty(record[field])).map((field) => [field, record[field]]));
  shown.feeCurrency = record.feeCurrency || "USD";
  shown.staged = (record.pendingProfileChanges || []).map(({ field, newValue }) => ({ field, newValue }));
  // Dates become text first. Keyed, because the record holds the account number.
  const text = stableStringify(JSON.parse(JSON.stringify(shown)));
  return crypto.createHmac("sha256", process.env.JWT_SECRET).update(`doctor-review:${record._id}:${text}`).digest("hex");
}

const REVIEW_MESSAGES = {
  changed: "Doctor changed details, please review again.",
  missing: "Please refresh the page and review the details again.",
};

module.exports = { reviewCode, REVIEW_MESSAGES };
