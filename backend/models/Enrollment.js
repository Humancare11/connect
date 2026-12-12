const mongoose = require("mongoose");

const APPLICATION_STATUSES = ["Pending", "Approved", "Rejected"];
const normalizeApplicationStatus = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "rejected") return "Rejected";
  return "Pending";
};

const enrollmentSchema = new mongoose.Schema({
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, unique: true },

  // Section 1 - Personal Details
  // email: String,
  email: {
    type: String,
    immutable: true, // once set (from the verified Doctor account), can never be overwritten
  },
  countryCode: String,
  phoneNumber: String,
  firstName: String,
  surname: String,
  gender: String,
  dob: String,
  qualification: String,
  specialization: String,
  subSpecialization: String,
  consultantFees: Number,
  feeCurrency: { type: String, default: "USD" },
  // Other services of the wizard's "Your Service Fees" (consultantFees / feeCurrency is the online consultation).
  // No currency default: a fee is only valid with the currency the doctor chose.
  houseCallFee: Number,
  houseCallCurrency: String,
  clinicVisitFee: Number,
  clinicVisitCurrency: String,
  address: String,
  country: String,
  state: String,
  city: String,
  zip: String,
  experience: Number,
  aboutDoctor: String,
  consultationMode: String,
  languagesKnown: [String],
  referralSource: {
    type: String,
    enum: ["indeed", "facebook", "instagram", "linkedin", "ai", "google", "others", "referral", "online_search", "social_media", "colleague"],
    default: null,
  },
  referralSourceOther: { type: String, trim: true, maxlength: 100, default: "" },
  // US National Provider Identifier (v2 wizard; US doctors). The old form kept it in medicalRegistrationNumber.
  npiNumber: { type: String, trim: true, default: "" },
  licensedStates: [String],
  internationalLicenses: [String],
  // One PDF for each US state and each other country listed above. name is the code stored in the list.
  additionalLicences: [{ _id: false, kind: { type: String, enum: ["us_state", "country"] }, name: String, file: String }],
  clinicName: String,
  clinicAddress: String,

  // Section 2 - Verification + Payout
  medicalRegistrationNumber: String,
  // Private S3 key of the doctor's PNG signature used on Visit Notes (served only through /api/doctor/signature).
  signatureKey: { type: String, default: "" },
  medicalLicense: String,
  idProof: String,
  degreeFile: String,
  medicalLicenseFile: String,
  malpracticeInsuranceFile: String,
  medicalCouncilName: String,
  // registrationYear: String,
  registrationYear: {
    type: String,
    validate: {
      validator: (v) => !v || /^\d{4}$/.test(v),
      message: "Graduation year must be exactly 4 digits",
    },
  },
  idProofType: String,
  payoutEmail: String,
  paypalId: String,
  stripeAccountId: String,

  accountHolderName: String,
  bankName: String,
  accountNumber: String,
  ifscCode: String,

  // Education
  medicalSchool: String,

  // Availability
  availability: { type: mongoose.Schema.Types.Mixed },
  timezone: String,
  profilePhoto: String,

  // Flags
  hasProfilePhoto: { type: Boolean, default: false },
  hasCertification: { type: Boolean, default: false },
  verified: { type: Boolean, default: false },
  formCompleted: { type: Boolean, default: false },
  isOnline: { type: Boolean, default: false },
  lastOnlineAt: { type: Date, default: null },

  // Live onboarding progress
  completedSteps: { type: Number, default: 0, min: 0, max: 5 },
  currentStep: { type: Number, default: 1, min: 1, max: 5 },
  currentStepLabel: { type: String, default: "Identity" },
  applicationStatus: {
    type: String,
    enum: APPLICATION_STATUSES,
    default: "Pending",
    set: normalizeApplicationStatus,
  },

  // Active workflow request being handled by admin
  pendingRequestType: {
    type: String,
    enum: ["none", "new_enrollment", "profile_update", "profile_delete"],
    default: "new_enrollment",
  },
  profileUpdateRequestedAt: Date,
  profileUpdateReviewedAt: Date,
  profileUpdateRequestStatus: {
    type: String,
    enum: ["none", "pending", "approved", "rejected"],
    default: "none",
  },
  pendingProfileChanges: {
    type: [{
      field: String,
      label: String,
      previousValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed,
    }],
    default: [],
  },
  profileUpdateSnapshot: {
    type: mongoose.Schema.Types.Mixed,
    default: undefined,
  },
  // The fee an admin last refused, so the doctor can be told. Cleared by the next request or approval.
  rejectedFee: { type: { _id: false, amount: Number, currency: String }, default: undefined },
  profileDeleteReason: String,
  profileDeleteRequestedAt: Date,
  profileDeleteApprovedAt: Date,
  profileDeleteRejectedAt: Date,
  profileDeleteRequestStatus: {
    type: String,
    enum: ["none", "pending", "approved", "rejected"],
    default: "none",
  },

  // Onboarding wizard v2 (additive: older records simply lack these)
  registrationCountry: String,
  licenseExpiryDate: Date,
  consultationDuration: Number,
  availableDaysText: String,
  availableHoursText: String,
  feeInputMode: { type: String, enum: ["patient", "doctor"] },
  payoutCountry: String,
  // How the doctor is paid: bank, paypal, upi, wise or other (doctorFieldRules PAYOUT_METHODS).
  // Records saved before it was asked keep a free-text bank / method in bankName only.
  payoutMethod: String,
  onboardingVersion: { type: Number, default: 1 },
  stepsDone: {
    identity: Boolean,
    licence: Boolean,
    professional: Boolean,
    availability: Boolean,
    payout: Boolean,
  },

  // Submission dates. submittedAt is set once, on the first submission; lastSubmittedAt on every
  // submission or resubmission by a doctor who is not approved. Approved doctors' edits leave both alone.
  submittedAt: { type: Date, default: undefined },
  lastSubmittedAt: { type: Date, default: undefined },

  // Admin approval
  approvalStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
}, { timestamps: true });

module.exports = mongoose.model("Enrollment", enrollmentSchema);
