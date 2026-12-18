// Consultation fee split shown during doctor onboarding. A display preview only:
// payouts are calculated by the backend and do not read this.
export const DOCTOR_SHARE = 0.7;

export const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// mode "patient": amount is the patient-facing price. mode "doctor": amount is the doctor's share.
// Returns null when there is nothing valid to preview.
export function feeBreakdown(mode, amount) {
  const number = amount === "" || amount === null || amount === undefined ? NaN : Number(amount);
  if (!Number.isFinite(number) || number < 0) return null;
  const patient = round2(mode === "doctor" ? number / DOCTOR_SHARE : number);
  const doctor = round2(patient * DOCTOR_SHARE);
  return { patient, doctor, platform: round2(patient - doctor) };
}

// What the amount input shows for a stored (patient-facing) price.
export const amountFromPrice = (mode, price) => (mode === "doctor" ? round2(price * DOCTOR_SHARE) : price);
