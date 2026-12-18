// An approved doctor's changes that wait for an admin (enrollment.pendingProfileChanges). The live values stay in the
// enrollment fields until then.
const waiting = (enrollment) =>
  (enrollment?.pendingRequestType === "profile_update" && enrollment.profileUpdateRequestStatus === "pending"
    && Array.isArray(enrollment.pendingProfileChanges) ? enrollment.pendingProfileChanges : []);

export const withPendingChanges = (enrollment) => ({
  ...enrollment,
  ...Object.fromEntries(waiting(enrollment).filter((c) => c?.field).map((c) => [c.field, c.newValue])),
});

const amount = (currency, fee) => (fee ? `${currency || "USD"} ${fee}` : "");
export const feeText = (enrollment) => amount(enrollment?.feeCurrency, enrollment?.consultantFees);

// "USD 80" while a new fee or currency waits for approval, otherwise "".
export const pendingFee = (enrollment) => {
  const changed = waiting(enrollment).some((c) => c.field === "consultantFees" || c.field === "feeCurrency");
  return changed ? feeText(withPendingChanges(enrollment)) : "";
};

export const rejectedFeeText = (enrollment) => {
  const refused = amount(enrollment?.rejectedFee?.currency, enrollment?.rejectedFee?.amount);
  if (!refused) return "";
  const current = feeText(enrollment);
  return `Your new consultation fee (${refused}) was not approved.${current ? ` Your current fee is still ${current}.` : ""}`;
};
