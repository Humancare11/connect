const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Doctor = require("../models/Doctor");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Ticket = require("../models/Ticket");
const UserTicket = require("../models/UserTicket");
const CategoryConsultation = require("../models/CategoryConsultation");
const { paypalFetch } = require("../utils/paypal");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const { recordActivity } = require("../utils/activityLogger");
const { sendDoctorApprovalEmail } = require("../utils/sendEmail");
const { notifyAdminDoctorDecision } = require("../utils/adminNotifications");
const { sendAccountDeletionEmail } = require("../utils/accountDeletionEmail");
const { PAYOUT_METHODS, MESSAGES, validateEnrollmentFields, isValidFee, licenceIso, licenceLabel, keepChosenLicences } = require("../utils/doctorFieldRules");
const {
  PROFILE_CHANGE_LABELS, DOCTOR_DOCUMENT_FIELDS, buildPendingProfileChanges, stableStringify,
  waitingChanges, setWaitingChanges, withLinkedFields,
} = require("../utils/doctorProfileChanges");
const deletionHistory = require("../utils/accountDeletionHistory");
const { randomInt } = require("crypto");
const { recordSecurityEvent } = require("../utils/securityMonitor");
const { revokeUserSessions } = require("../utils/tokenRevocation");
const { keyFromStoredValue } = require("../utils/uploadStorage");
const { isSignableDoctorDocumentKey, REUPLOAD_MESSAGE } = require("../utils/doctorDocuments");
const { toAdminUser } = require("../utils/signupMethod");
const { usersNeedingCountryReview } = require("../utils/countryChangeLog");
const { createS3PresignedGetUrl, DEFAULT_EXPIRY_SECONDS } = require("../utils/s3PresignedUrl");

const { countStepsDone, computeStepStatus, missingForApproval, emptiedByChanges } = require("../utils/enrollmentSteps");
const { reviewCode, REVIEW_MESSAGES } = require("../utils/doctorReviewCode");
const ClinicListing = require("../models/ClinicListing");
const AdminNotification = require("../models/AdminNotification");
const STEP_LABELS = ["Identity", "Professional", "Availability", "Payout", "Submitted"];

const inferProgressFromFields = (enrollment) => {
  if (!enrollment) return { completedSteps: 0, currentStep: 1 };
  if (enrollment.formCompleted) return { completedSteps: 5, currentStep: 5 };
  const hasStep4 = !!(enrollment.accountNumber || enrollment.paypalId || enrollment.payoutEmail);
  const hasStep3 = !!(enrollment.timezone || (enrollment.availability && Object.keys(enrollment.availability || {}).length > 0));
  const hasStep2 = !!(enrollment.specialization || enrollment.qualification);
  const hasStep1 = !!(enrollment.firstName || enrollment.phoneNumber);
  if (hasStep4) return { completedSteps: 4, currentStep: 5 };
  if (hasStep3) return { completedSteps: 3, currentStep: 4 };
  if (hasStep2) return { completedSteps: 2, currentStep: 3 };
  if (hasStep1) return { completedSteps: 1, currentStep: 2 };
  return { completedSteps: 0, currentStep: 1 };
};

// Doctor login page URL for approval emails. FRONTEND_URL may be a comma-
// separated list (see server.js origin parsing) — use the first entry.
const doctorLoginUrl = () => {
  const base = String(process.env.FRONTEND_URL || "https://humancareconnect.co")
    .split(",")[0]
    .trim()
    .replace(/\/+$/, "");
  return `${base}/doctor-login`;
};

// Fire-and-forget the "profile approved" welcome email. Never throws — an
// email failure must not break the admin approval action.
const notifyDoctorApproved = async (enrollment) => {
  try {
    const to =
      enrollment.email ||
      (enrollment.doctorId && enrollment.doctorId.email) ||
      null;
    if (!to) {
      console.warn("notifyDoctorApproved: no email for enrollment", enrollment._id?.toString());
      return;
    }
    const name =
      [enrollment.firstName, enrollment.surname].filter(Boolean).join(" ") ||
      (enrollment.doctorId && enrollment.doctorId.name) ||
      "";
    await sendDoctorApprovalEmail(to, { name, loginUrl: doctorLoginUrl() });
  } catch (err) {
    console.error("notifyDoctorApproved: failed to send approval email:", err.message);
  }
};

const deriveApplicationStatus = (enrollment) => {
  if (enrollment.approvalStatus === "approved") return "Approved";
  if (enrollment.approvalStatus === "rejected") return "Rejected";
  return "Pending";
};

const normalizeApplicationStatus = (value, enrollment) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "rejected") return "Rejected";
  if (normalized === "pending") return "Pending";
  return deriveApplicationStatus(enrollment);
};

const approvalStatusFromApplicationStatus = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "approved") return "approved";
  if (normalized === "rejected") return "rejected";
  if (normalized === "pending") return "pending";
  return null;
};

const normalizeEnrollmentWorkflow = (enrollment) => {
  const fallbackProgress = inferProgressFromFields(enrollment);
  // A fully-submitted application is always 5/5, regardless of what's
  // physically stored in completedSteps/currentStep — those can lag behind
  // (e.g. after re-opening the wizard to review/edit) even though every
  // field of data is complete. Mirrors the values the submit/approve
  // endpoints already write.
  // Onboarding v2 submissions keep the real number of finished steps (optional ones may be open).
  const isV2 = enrollment.onboardingVersion === 2 && enrollment.approvalStatus !== "approved";
  const completedSteps = isV2
    ? countStepsDone(enrollment.stepsDone)
    : enrollment.formCompleted
    ? 5
    : Number.isFinite(Number(enrollment.completedSteps))
      ? Number(enrollment.completedSteps)
      : fallbackProgress.completedSteps;
  const currentStep = enrollment.formCompleted
    ? 5
    : Number.isFinite(Number(enrollment.currentStep))
      ? Number(enrollment.currentStep)
      : fallbackProgress.currentStep;
  const applicationStatus = normalizeApplicationStatus(
    enrollment.applicationStatus,
    { ...enrollment, completedSteps }
  );
  return {
    ...enrollment,
    completedSteps,
    currentStep,
    currentStepLabel: enrollment.formCompleted ? STEP_LABELS[4] : (enrollment.currentStepLabel || STEP_LABELS[Math.min(Math.max(currentStep - 1, 0), STEP_LABELS.length - 1)]),
    applicationStatus,
    pendingRequestType: enrollment.pendingRequestType || "none",
    profileUpdateRequestStatus: enrollment.profileUpdateRequestStatus || (enrollment.pendingRequestType === "profile_update" ? "pending" : "none"),
    profileDeleteRequestStatus: enrollment.profileDeleteRequestStatus || "none",
  };
};

// ── Single-doctor admin view ─────────────────────────────────────────────────
// The View Profile page never receives the full payout account number: only the last four digits.
// Superadmins can fetch the full number on demand (getDoctorPayoutAccount).
const last4 = (value) => String(value ?? "").replace(/\s+/g, "").slice(-4);
// Payout details can be an email (PayPal, Wise) or a UPI ID: those show the first letter and the
// domain ("j•••@gmail.com", "•••@okaxis"), anything else the last four characters ("•••• 4321").
const maskAccount = (value, dots = "••••") => {
  const text = String(value ?? "").replace(/\s+/g, "");
  const at = text.lastIndexOf("@");
  if (at > 0) {
    const domain = text.slice(at + 1);
    return domain.includes(".") ? `${text[0]}•••@${domain}` : `•••@${domain}`;
  }
  return `${dots} ${last4(text)}`;
};
const maskedChange = (change) => (change && change.field === "accountNumber"
  ? { ...change, previousValue: change.previousValue ? maskAccount(change.previousValue) : change.previousValue, newValue: change.newValue ? maskAccount(change.newValue) : change.newValue }
  : change);

// Submission dates for records saved before submittedAt existed: the admin "enrollment submitted"
// notification for this doctor is created right after the submit, so its time marks it. Nothing is
// written back. Notifications expire after 90 days, so older records may have none ("—" in the page).
const submissionDatesFallback = async (enrollment) => {
  const id = String(enrollment._id);
  const first = await AdminNotification.findOne({ type: "doctor_enrollment_submitted", dedupeKey: `doctor_enrollment_submitted:${id}` }).select("createdAt").lean();
  const escaped = id.replace(/[^a-f0-9]/gi, "");
  const latest = await AdminNotification.findOne({ type: "doctor_enrollment_submitted", refId: id, dedupeKey: new RegExp(`^doctor_enrollment_submitted:${escaped}`) })
    .sort({ createdAt: -1 }).select("createdAt").lean();
  return { submittedAt: first?.createdAt || null, lastSubmittedAt: latest?.createdAt || first?.createdAt || null };
};

const buildAdminDoctorView = async (rawEnrollment) => {
  const normalized = normalizeEnrollmentWorkflow(rawEnrollment);
  const stepStatus = computeStepStatus(rawEnrollment);
  const accountNumber = rawEnrollment.accountNumber;
  const view = { ...normalized, stepStatus, reviewCode: reviewCode(rawEnrollment) };
  delete view.accountNumber;
  view.hasAccountNumber = Boolean(String(accountNumber ?? "").trim());
  view.accountNumberLast4 = view.hasAccountNumber ? last4(accountNumber) : "";
  view.accountNumberMasked = view.hasAccountNumber ? maskAccount(accountNumber, "•••• ••••") : "";
  if (Array.isArray(view.pendingProfileChanges)) view.pendingProfileChanges = view.pendingProfileChanges.map(maskedChange);
  if (view.profileUpdateSnapshot && typeof view.profileUpdateSnapshot === "object" && "accountNumber" in view.profileUpdateSnapshot) {
    view.profileUpdateSnapshot = { ...view.profileUpdateSnapshot, accountNumber: maskAccount(view.profileUpdateSnapshot.accountNumber) };
  }

  // Submission dates: the stored ones, else the notification time, else null.
  let { submittedAt, lastSubmittedAt } = rawEnrollment;
  let datesFrom = submittedAt ? "record" : "none";
  if (!submittedAt) {
    try {
      const fallback = await submissionDatesFallback(rawEnrollment);
      if (fallback.submittedAt) { submittedAt = fallback.submittedAt; lastSubmittedAt = lastSubmittedAt || fallback.lastSubmittedAt; datesFrom = "notification"; }
    } catch (err) { console.warn("submission date fallback failed:", err.message); }
  }
  view.submittedAt = submittedAt || null;
  view.lastSubmittedAt = lastSubmittedAt || submittedAt || null;
  view.submissionDatesSource = datesFrom;

  // Clinic listing summary for the Step 3 box (listings are keyed by the Doctor account).
  const accountId = rawEnrollment.doctorId?._id || rawEnrollment.doctorId;
  let clinicListing = { count: 0, latest: null };
  if (accountId) {
    try {
      const filter = { submittedByDoctorId: accountId };
      const [count, latest] = await Promise.all([
        ClinicListing.countDocuments(filter),
        ClinicListing.findOne(filter).sort({ createdAt: -1 }).select("status createdAt").lean(),
      ]);
      clinicListing = { count, latest: latest ? { status: latest.status, createdAt: latest.createdAt } : null };
    } catch (err) { console.warn("clinic listing summary failed:", err.message); }
  }
  view.clinicListing = clinicListing;
  return view;
};

const getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: "user" });
    const activeUsers = await User.countDocuments({ role: "user" }); // For now, same as total users
    const totalDoctors = await Enrollment.countDocuments({ approvalStatus: "approved" });
    // Testing bookings are left out of every booking count (documents without the flag count).
    const notTesting = { isTesting: { $ne: true } };
    const totalAppointments = await Appointment.countDocuments(notTesting);
    const pendingAccountDeletionRequests = await User.countDocuments({ deletionRequestStatus: "pending" });

    // Dashboard summaries (additive): counts only, so the dashboard never has to download the ticket or appointment lists.
    const [pendingDoctorApprovals, openDoctorTickets, openPatientTickets, appointmentStatusRows] = await Promise.all([
      Enrollment.countDocuments({ approvalStatus: "pending" }),
      Ticket.countDocuments({ status: "open" }),
      UserTicket.countDocuments({ status: "open" }),
      Appointment.aggregate([{ $match: notTesting }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);
    // Same grouping the Appointments page uses: "requested" counts as upcoming, "completed" as complete.
    const appointmentsByStatus = { upcoming: 0, assigned: 0, pending: 0, confirmed: 0, complete: 0, cancelled: 0 };
    appointmentStatusRows.forEach(({ _id, count }) => {
      const key = _id === "requested" ? "upcoming" : _id === "completed" ? "complete" : _id || "upcoming";
      if (key in appointmentsByStatus) appointmentsByStatus[key] += count;
    });

    res.status(200).json({
      totalUsers, activeUsers, totalDoctors, totalAppointments, pendingAccountDeletionRequests,
      pendingDoctorApprovals,
      openTickets: { doctor: openDoctorTickets, patient: openPatientTickets },
      appointmentsByStatus,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({ msg: "Failed to fetch admin stats" });
  }
};

// GET /api/admin/doctors — all enrollments for admin review
const getAllDoctors = async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate("doctorId", "name email doctorId isEnrolled")
      .sort({ updatedAt: -1 })
      .lean();

    const normalized = enrollments.map(normalizeEnrollmentWorkflow);
    res.status(200).json(normalized);
  } catch (error) {
    console.error("getAllDoctors error:", error);
    res.status(500).json({ msg: "Failed to fetch doctors" });
  }
};

// PUT /api/admin/doctors/:id/approve
const approveDoctor = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id).populate("doctorId", "name email doctorId isEnrolled");
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    if (enrollment.profileDeleteRequestStatus === "pending") {
      return res.status(400).json({ msg: "This record has a pending delete request. Use delete approval action instead." });
    }

    // The admin approves what the page showed them, nothing newer.
    const sentCode = req.body?.reviewCode;
    if (typeof sentCode !== "string" || !sentCode) return res.status(409).json({ msg: REVIEW_MESSAGES.missing, code: "REVIEW_REQUIRED" });
    const reviewed = enrollment.toObject();
    if (sentCode !== reviewCode(reviewed)) return res.status(409).json({ msg: REVIEW_MESSAGES.changed, code: "REVIEW_CHANGED" });

    const isProfileUpdateRequest = enrollment.pendingRequestType === "profile_update";
    const wasApproved = enrollment.approvalStatus === "approved";
    const decidedFrom = enrollment.updatedAt ? new Date(enrollment.updatedAt).getTime() : 0;

    // ⛔ Guard: an application is approved only when it was submitted and its required fields are there. A doctor who
    // is already approved is not checked again, but an edit may not empty a required field.
    if (!wasApproved && !enrollment.formCompleted) {
      return res.status(400).json({ msg: "Cannot approve: the doctor has not submitted the application yet." });
    }
    const missing = wasApproved
      ? emptiedByChanges(reviewed, isProfileUpdateRequest ? reviewed.pendingProfileChanges : [])
      : missingForApproval(reviewed);
    if (missing.length) return res.status(400).json({ msg: `Cannot approve. Missing: ${missing.join(", ")}.`, missing });
    // A waiting fee goes live now, so it is judged again, in the currency it will have.
    const requested = Object.fromEntries((isProfileUpdateRequest ? reviewed.pendingProfileChanges : []).map((c) => [c.field, c.newValue]));
    if ("consultantFees" in requested && requested.consultantFees != null && requested.consultantFees !== ""
      && !isValidFee(requested.consultantFees, requested.feeCurrency || reviewed.feeCurrency)) {
      return res.status(400).json({ msg: "Cannot approve: the requested consultation fee is not valid." });
    }

    if (isProfileUpdateRequest) {
      (enrollment.pendingProfileChanges || []).forEach((change) => {
        // email is the login identity and only changes via the OTP flow.
        if (change?.field && change.field !== "email") enrollment.set(change.field, change.newValue);
      });
      enrollment.markModified("languagesKnown");
      enrollment.markModified("licensedStates");
      enrollment.markModified("internationalLicenses");
      enrollment.markModified("additionalLicences");
      enrollment.markModified("availability");
    }

    enrollment.approvalStatus = "approved";
    enrollment.verified = true;
    enrollment.formCompleted = true;
    enrollment.completedSteps = 5;
    enrollment.currentStep = 5;
    enrollment.currentStepLabel = STEP_LABELS[4];
    enrollment.applicationStatus = "Approved";
    enrollment.pendingRequestType = "none";
    enrollment.profileUpdateRequestedAt = undefined;
    enrollment.profileUpdateReviewedAt = isProfileUpdateRequest ? new Date() : undefined;
    enrollment.profileUpdateRequestStatus = isProfileUpdateRequest ? "approved" : "none";
    enrollment.rejectedFee = undefined;
    enrollment.pendingProfileChanges = [];
    enrollment.profileUpdateSnapshot = undefined;
    enrollment.profileDeleteRequestStatus = "none";
    enrollment.updatedAt = new Date();
    enrollment.markModified("pendingProfileChanges");
    enrollment.markModified("profileUpdateSnapshot");
    // Saved only if nothing was written since the check above.
    enrollment.$where = { updatedAt: reviewed.updatedAt ?? null };
    try {
      await enrollment.save();
    } catch (err) {
      if (!["DocumentNotFoundError", "VersionError"].includes(err?.name)) throw err;
      return res.status(409).json({ msg: REVIEW_MESSAGES.changed, code: "REVIEW_CHANGED" });
    }
    enrollment.$where = undefined;

    if (enrollment.doctorId) {
      await Doctor.findByIdAndUpdate(enrollment.doctorId._id || enrollment.doctorId, { isEnrolled: true });
    }

    await recordActivity(req, {
      action: "ADMIN_APPROVE_DOCTOR",
      resource: "Enrollment",
      resourceId: req.params.id,
      details: { doctorId: enrollment.doctorId?._id?.toString() || enrollment.doctorId?.toString() },
    });

    // Welcome email — only on a genuine first approval of an enrollment, not
    // on profile-update approvals or re-approving an already-approved doctor.
    if (!isProfileUpdateRequest && !wasApproved) {
      await notifyDoctorApproved(enrollment);
    }

    res.status(200).json({ msg: "Doctor approved", enrollment: await buildAdminDoctorView(enrollment.toObject()) });
    // In-app admin notification for a genuine first approval, after the response: never throws.
    if (!isProfileUpdateRequest && !wasApproved) {
      void notifyAdminDoctorDecision({ enrollment, doctor: enrollment.doctorId, decision: "approved", decidedFrom });
    }
  } catch (error) {
    console.error("approveDoctor error:", error);
    res.status(500).json({ msg: "Failed to approve doctor" });
  }
};

// PUT /api/admin/doctors/:id/reject
const rejectDoctor = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    const isProfileUpdateRequest = enrollment.pendingRequestType === "profile_update";
    const wasRejected = enrollment.approvalStatus === "rejected";
    const decidedFrom = enrollment.updatedAt ? new Date(enrollment.updatedAt).getTime() : 0;
    if (isProfileUpdateRequest) {
      // The live profile never had the waiting values, so there is normally nothing to undo. Only a record from before
      // changes were staged holds one live; a field an admin edited meanwhile keeps the admin's value.
      const changes = enrollment.toObject().pendingProfileChanges || [];
      const same = (a, b) => stableStringify(JSON.parse(JSON.stringify(a ?? null))) === stableStringify(JSON.parse(JSON.stringify(b ?? null)));
      changes.forEach(({ field, previousValue, newValue }) => {
        if (field && field !== "email" && same(enrollment.get(field), newValue)) enrollment.set(field, previousValue);
      });
      const fee = changes.find((c) => c.field === "consultantFees")?.newValue;
      enrollment.rejectedFee = Number(fee) > 0
        ? { amount: Number(fee), currency: changes.find((c) => c.field === "feeCurrency")?.newValue || enrollment.feeCurrency || "USD" }
        : undefined;
      enrollment.approvalStatus = "approved";
      enrollment.verified = true;
      enrollment.formCompleted = true;
      enrollment.completedSteps = 5;
      enrollment.currentStep = 5;
      enrollment.currentStepLabel = STEP_LABELS[4];
      enrollment.applicationStatus = "Approved";
      enrollment.pendingRequestType = "none";
      enrollment.profileUpdateRequestedAt = undefined;
      enrollment.profileUpdateReviewedAt = new Date();
      enrollment.profileUpdateRequestStatus = "rejected";
      enrollment.pendingProfileChanges = [];
      enrollment.profileUpdateSnapshot = undefined;
      enrollment.markModified("pendingProfileChanges");
      enrollment.markModified("profileUpdateSnapshot");
      enrollment.markModified("languagesKnown");
      enrollment.markModified("licensedStates");
      enrollment.markModified("internationalLicenses");
      enrollment.markModified("additionalLicences");
      enrollment.markModified("availability");
    } else {
      enrollment.approvalStatus = "rejected";
      enrollment.verified = false;
      enrollment.applicationStatus = "Rejected";
    }
    enrollment.updatedAt = new Date();
    await enrollment.save();

    if (enrollment.doctorId) {
      await Doctor.findByIdAndUpdate(enrollment.doctorId, { isEnrolled: isProfileUpdateRequest });
    }

    await recordActivity(req, {
      action: "ADMIN_REJECT_DOCTOR",
      resource: "Enrollment",
      resourceId: req.params.id,
      details: { doctorId: enrollment.doctorId?.toString() },
    });

    res.status(200).json({
      msg: isProfileUpdateRequest ? "Profile update rejected. Previous approved profile restored." : "Doctor rejected",
      enrollment: await buildAdminDoctorView(enrollment.toObject()),
    });
    // In-app admin notification for a genuine rejection, after the response: never throws.
    if (!isProfileUpdateRequest && !wasRejected) {
      void notifyAdminDoctorDecision({ enrollment, decision: "rejected", decidedFrom });
    }
  } catch (error) {
    console.error("rejectDoctor error:", error);
    res.status(500).json({ msg: "Failed to reject doctor" });
  }
};

// PUT /api/admin/doctors/:id/delete/approve
const approveDoctorDeleteRequest = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    if (enrollment.profileDeleteRequestStatus !== "pending") {
      return res.status(400).json({ msg: "No pending delete request for this doctor." });
    }

    const doctorId = enrollment.doctorId;
    enrollment.profileDeleteRequestStatus = "approved";
    enrollment.profileDeleteApprovedAt = new Date();
    enrollment.pendingRequestType = "none";
    enrollment.applicationStatus = deriveApplicationStatus(enrollment);
    enrollment.updatedAt = new Date();
    await enrollment.save();

    await Enrollment.deleteOne({ _id: enrollment._id });
    if (doctorId) {
      await Doctor.findByIdAndDelete(doctorId);
    }

    await recordActivity(req, {
      action: "ADMIN_DELETE_DOCTOR",
      resource: "Doctor",
      resourceId: doctorId?.toString() || req.params.id,
      details: { enrollmentId: req.params.id },
    });

    return res.status(200).json({ msg: "Doctor profile deleted successfully." });
  } catch (error) {
    console.error("approveDoctorDeleteRequest error:", error);
    return res.status(500).json({ msg: "Failed to approve doctor delete request." });
  }
};

// PUT /api/admin/doctors/:id/delete/reject
const rejectDoctorDeleteRequest = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    enrollment.profileDeleteRequestStatus = "rejected";
    enrollment.profileDeleteRejectedAt = new Date();
    enrollment.pendingRequestType = "none";
    enrollment.applicationStatus = deriveApplicationStatus(enrollment);
    enrollment.updatedAt = new Date();
    await enrollment.save();

    if (enrollment.doctorId && enrollment.approvalStatus === "approved") {
      await Doctor.findByIdAndUpdate(enrollment.doctorId, { isEnrolled: true });
    }

    return res.status(200).json({
      msg: "Doctor delete request rejected.",
      enrollment: await buildAdminDoctorView(enrollment.toObject()),
    });
  } catch (error) {
    console.error("rejectDoctorDeleteRequest error:", error);
    return res.status(500).json({ msg: "Failed to reject doctor delete request." });
  }
};

// GET /api/admin/users — all users for admin management
const getAllUsers = async (req, res) => {
  try {
    // The password hash is read only to tell how each account was created
    // (see utils/signupMethod.js); toAdminUser removes it before responding.
    // Optional server-side search + paging (used by pickers such as Medical Reports): send
    // `limit` (and optionally `page`, `q`) to get { users, total, page, totalPages } with only
    // the fields a picker needs. Without `limit` the response is the full array, as before.
    if (req.query.limit !== undefined) {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const filter = { role: "user" };
      const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
      if (q) {
        const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: pattern }, { email: pattern }, { mobile: pattern }];
        if (/^\d{5}$/.test(q)) filter.$or.push({ patientId: Number(q) });
      }
      const [rows, total] = await Promise.all([
        User.find(filter).select("name email mobile patientId").sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
        User.countDocuments(filter),
      ]);
      return res.status(200).json({ users: rows, total, page, limit, totalPages: Math.ceil(total / limit) || 1 });
    }

    const users = (await User.find({ role: "user" }).sort({ createdAt: -1 }).lean()).map(toAdminUser);

    // Flag users whose profile country changed after a paid booking and has
    // not been reviewed yet (a record for the admin; it does not affect currency).
    const flagged = await usersNeedingCountryReview(users.map((u) => u._id));
    for (const u of users) u.countryChangeNeedsReview = flagged.has(String(u._id));

    if (users.length >= 100) {
      await recordSecurityEvent(req, {
        type: "large_data_export",
        severity: "medium",
        title: "Large user dataset accessed",
        resource: "User",
        metadata: { count: users.length, endpoint: req.originalUrl },
      });
    }

    res.status(200).json(users);
  } catch (error) {
    console.error("getAllUsers error:", error);
    res.status(500).json({ msg: "Failed to fetch users" });
  }
};

// DELETE /api/admin/users/:id — delete a user
//
// Recorded in the deletion history first (and the delete is refused if it can't
// be): "approved" if the user had a pending request, otherwise "deleted_by_admin".
// Only patient accounts are tracked; other roles are deleted as before.
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    let undo = null;
    if (user.role === "user") {
      const decidedBy = await deletionHistory.adminSnapshot(req);
      if (user.deletionRequestStatus === "pending") {
        const pending = await deletionHistory.ensurePendingRecord(user);
        let decided = null;
        try {
          decided = pending && (await deletionHistory.decide(user._id, "approved", { decidedBy, via: "direct_delete" }));
        } catch (err) {
          console.error("deleteUser: history write failed:", err.message);
        }
        if (!decided) return res.status(500).json({ msg: "Could not record the deletion, so nothing was deleted. Please try again." });
        undo = () => deletionHistory.revertToPending(decided._id);
      } else {
        const record = await deletionHistory.recordDirectDelete(user, decidedBy);
        if (!record) return res.status(500).json({ msg: "Could not record the deletion, so nothing was deleted. Please try again." });
        undo = () => deletionHistory.removeRecord(record._id);
      }
    }

    try {
      await User.findByIdAndDelete(user._id);
    } catch (err) {
      if (undo) await undo();
      throw err;
    }
    await revokeUserSessions(user._id, "account_deleted");

    await recordActivity(req, {
      action: "ADMIN_DELETE_USER",
      resource: "User",
      resourceId: req.params.id,
      details: { deletedUserEmail: user.email, deletedUserName: user.name, deletedUserRole: user.role },
    });

    res.status(200).json({ msg: "User deleted successfully" });
  } catch (error) {
    console.error("deleteUser error:", error);
    res.status(500).json({ msg: "Failed to delete user" });
  }
};

// PUT /api/admin/users/:id/delete-request/approve — approve a user's self-requested account deletion (hard-deletes the account)
const approveUserDeleteRequest = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    if (user.deletionRequestStatus !== "pending") {
      return res.status(400).json({ msg: "No pending deletion request for this user." });
    }

    // 1. Claim the request in the history. Atomic, so two admins clicking at
    //    once can't both approve; and if the history can't be written nothing
    //    is deleted (we'd lose the only record of who asked).
    const decidedBy = await deletionHistory.adminSnapshot(req);
    const pending = await deletionHistory.ensurePendingRecord(user);
    let decided = null;
    if (pending) {
      try {
        decided = await deletionHistory.decide(user._id, "approved", { decidedBy });
      } catch (err) {
        console.error("approveUserDeleteRequest: history write failed:", err.message);
        return res.status(500).json({ msg: "Could not record the decision, so nothing was deleted. Please try again." });
      }
    }
    if (!decided) {
      return res.status(pending ? 409 : 500).json({
        msg: pending
          ? "This request has already been decided."
          : "Could not record the decision, so nothing was deleted. Please try again.",
      });
    }

    // 2. Notify BEFORE the user record is removed, while the address is still on
    //    file. Best-effort: a mail failure never blocks the decision.
    const { sent: emailSent } = await sendAccountDeletionEmail("approved", user.email, {
      name: user.name,
      requestedAt: user.deletionRequestedAt,
    });
    await deletionHistory.setEmailFlag(decided._id, "decision", emailSent);

    // 3. Delete. If that fails, put the request back to pending.
    try {
      await User.findByIdAndDelete(user._id);
    } catch (err) {
      await deletionHistory.revertToPending(decided._id);
      throw err;
    }
    await revokeUserSessions(user._id, "account_deleted");

    return res.status(200).json({ msg: "Account deletion approved and account deleted." });
  } catch (error) {
    console.error("approveUserDeleteRequest error:", error);
    return res.status(500).json({ msg: "Failed to approve account deletion request." });
  }
};

// PUT /api/admin/users/:id/delete-request/reject — reject a user's self-requested account deletion
const rejectUserDeleteRequest = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    if (user.deletionRequestStatus !== "pending") {
      return res.status(400).json({ msg: "No pending deletion request for this user." });
    }

    const decidedBy = await deletionHistory.adminSnapshot(req);
    const pending = await deletionHistory.ensurePendingRecord(user);
    let decided = null;
    if (pending) {
      try {
        decided = await deletionHistory.decide(user._id, "rejected", { decidedBy });
      } catch (err) {
        console.error("rejectUserDeleteRequest: history write failed:", err.message);
      }
    }
    if (!decided) {
      return res.status(pending ? 409 : 500).json({
        msg: pending
          ? "This request has already been decided."
          : "Could not record the decision. Please try again.",
      });
    }

    try {
      user.deletionRequestStatus = "rejected";
      user.deletionRejectedAt = decided.decidedAt;
      await user.save();
    } catch (err) {
      await deletionHistory.revertToPending(decided._id);
      throw err;
    }

    const { sent: emailSent } = await sendAccountDeletionEmail("rejected", user.email, {
      name: user.name,
      requestedAt: user.deletionRequestedAt,
    });
    await deletionHistory.setEmailFlag(decided._id, "decision", emailSent);

    const { password, ...safeUser } = user.toObject();

    return res.status(200).json({
      msg: "Account deletion request rejected.",
      user: safeUser,
    });
  } catch (error) {
    console.error("rejectUserDeleteRequest error:", error);
    return res.status(500).json({ msg: "Failed to reject account deletion request." });
  }
};

// GET /api/admin/users/:id — get user details
const getUserDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "User not found" });
    const found = await User.findById(req.params.id);
    if (!found) return res.status(404).json({ msg: "User not found" });
    const user = toAdminUser(found);

    await recordActivity(req, {
      action: "ADMIN_VIEW_USER",
      resource: "User",
      resourceId: req.params.id,
      patientId: user.role === "user" ? req.params.id : null,
      details: { viewedUserEmail: user.email, viewedUserRole: user.role },
    });

    res.status(200).json(user);
  } catch (error) {
    console.error("getUserDetails error:", error);
    res.status(500).json({ msg: "Failed to fetch user details" });
  }
};

// GET /api/admin/users/:id/consultations?page=1&limit=10&status=all
// A patient's consultations from both booking collections (Appointment =
// doctor consultations, CategoryConsultation = category consultations), merged
// newest-booked-first — the same order as the patient's own list — with page
// numbers. `status` is one of the admin Appointments page's filter values
// (upcoming | assigned | pending | confirmed | complete | cancelled) or "all".
// `total` is the number of bookings matching that status, so the UI's count
// and its pagination both come from here. Nothing is stored on the user.
//
// Status mapping (case-insensitive; the two collections spell them differently,
// and it matches the Appointments page: requested → upcoming, completed → complete):
//   upcoming  → Appointment: upcoming, requested            (CategoryConsultation has none)
//   assigned  → assigned            pending   → pending
//   confirmed → confirmed           cancelled → cancelled
//   complete  → complete, completed
const CONSULTATION_LIST_MAX_LIMIT = 50;

const CONSULTATION_STATUS_VARIANTS = {
  upcoming: { appointment: ["upcoming", "requested"], category: [] },
  assigned: { appointment: ["assigned"], category: ["Assigned"] },
  pending: { appointment: ["pending"], category: ["Pending"] },
  confirmed: { appointment: ["confirmed"], category: ["Confirmed"] },
  complete: { appointment: ["complete", "completed"], category: ["Completed", "Complete"] },
  cancelled: { appointment: ["cancelled"], category: ["Cancelled"] },
};

const canonicalConsultationStatus = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "requested") return "upcoming";
  if (value === "completed") return "complete";
  return value || "upcoming";
};

const consultationFee = (doc) => {
  const price = Number(doc.consultationPrice);
  if (Number.isFinite(price) && price > 0) return price;
  const paid = Number(doc.paymentAmount);
  return Number.isFinite(paid) && paid > 0 ? paid / 100 : 0;
};

// No human-readable booking number exists on either model, so admins get a
// short form of the _id (same convention as the medical certificate ids).
const shortBookingId = (id) => String(id).slice(-8).toUpperCase();

const toAppointmentRow = (a) => ({
  id: String(a._id),
  shortId: shortBookingId(a._id),
  kind: "appointment",
  bookedAt: a.createdAt,
  date: a.date || "",
  time: a.time || "",
  timezone: a.patientTimezone || "",
  doctorName: a.doctorId?.name || "",
  title: a.category || "",
  subtitle: a.specialty || "",
  type: "Doctor consultation",
  typeDetail: "",
  status: canonicalConsultationStatus(a.status),
  paymentStatus: a.paymentStatus || "unpaid",
  paymentGateway: a.paymentGateway || "",
  fee: consultationFee(a),
});

const toCategoryRow = (c) => {
  const flexible = (c.appointmentType || (c.urgency === "flexible" ? "FLEXIBLE_TIME" : "NEXT_AVAILABLE")) === "FLEXIBLE_TIME";
  const enrollmentName = `${c.assignedDoctorId?.firstName || ""} ${c.assignedDoctorId?.surname || ""}`.trim();
  return {
    id: String(c._id),
    shortId: shortBookingId(c._id),
    kind: "category",
    bookedAt: c.createdAt,
    date: c.date || "",
    time: (flexible ? c.slot : c.assignedSlot) || (flexible ? "" : "Next Available"),
    timezone: "",
    doctorName: enrollmentName || c.assignedDoctorName || "",
    title: c.categoryName || "Category Consultation",
    subtitle: c.specialtyName || c.supportType || "",
    type: "Category consultation",
    typeDetail: flexible ? "Flexible time" : "Next available",
    status: canonicalConsultationStatus(c.status),
    paymentStatus: c.paymentStatus || "unpaid",
    paymentGateway: c.paymentGateway || "",
    fee: consultationFee(c),
  };
};

const getUserConsultations = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ msg: "Invalid user id" });

    const requestedStatus = String(req.query.status || "all").toLowerCase();
    if (requestedStatus !== "all" && !CONSULTATION_STATUS_VARIANTS[requestedStatus]) {
      return res.status(400).json({ msg: "Invalid status filter" });
    }

    if (!(await User.exists({ _id: id }))) return res.status(404).json({ msg: "User not found" });

    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 1000);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), CONSULTATION_LIST_MAX_LIMIT);
    const start = (page - 1) * limit;
    const patientId = new mongoose.Types.ObjectId(id);

    const variants = requestedStatus === "all" ? null : CONSULTATION_STATUS_VARIANTS[requestedStatus];
    const appointmentFilter = { patientId, ...(variants ? { status: { $in: variants.appointment } } : {}) };
    const categoryFilter = { patientId, ...(variants ? { status: { $in: variants.category } } : {}) };
    const searchesCategory = !variants || variants.category.length > 0;
    const searchesAppointment = !variants || variants.appointment.length > 0;

    // Enough from each side to fill this page.
    const need = start + limit;
    const newestFirst = { createdAt: -1, _id: -1 };
    const [appointmentCount, categoryCount, appointmentKeys, categoryKeys] = await Promise.all([
      searchesAppointment ? Appointment.countDocuments(appointmentFilter) : 0,
      searchesCategory ? CategoryConsultation.countDocuments(categoryFilter) : 0,
      searchesAppointment ? Appointment.find(appointmentFilter).select("_id createdAt").sort(newestFirst).limit(need).lean() : [],
      searchesCategory ? CategoryConsultation.find(categoryFilter).select("_id createdAt").sort(newestFirst).limit(need).lean() : [],
    ]);
    const total = appointmentCount + categoryCount;

    const time = (row) => (row.createdAt ? new Date(row.createdAt).getTime() : 0);
    const merged = [
      ...appointmentKeys.map((row) => ({ ...row, kind: "appointment" })),
      ...categoryKeys.map((row) => ({ ...row, kind: "category" })),
    ].sort((x, y) => time(y) - time(x) || String(y._id).localeCompare(String(x._id)));

    const pageKeys = merged.slice(start, start + limit);

    const idsOf = (kind) => pageKeys.filter((k) => k.kind === kind).map((k) => k._id);
    const [appointments, categories] = await Promise.all([
      idsOf("appointment").length
        ? Appointment.find({ _id: { $in: idsOf("appointment") } })
            .select("date time patientTimezone category specialty consultationPrice paymentAmount paymentStatus paymentGateway status doctorId createdAt")
            .populate("doctorId", "name")
            .lean()
        : [],
      idsOf("category").length
        ? CategoryConsultation.find({ _id: { $in: idsOf("category") } })
            .select("date slot assignedSlot appointmentType urgency supportType categoryName specialtyName consultationPrice paymentAmount paymentStatus paymentGateway status assignedDoctorId assignedDoctorName createdAt")
            .populate("assignedDoctorId", "firstName surname")
            .lean()
        : [],
    ]);

    const rows = new Map([
      ...appointments.map((a) => [`appointment:${a._id}`, toAppointmentRow(a)]),
      ...categories.map((c) => [`category:${c._id}`, toCategoryRow(c)]),
    ]);
    const items = pageKeys.map((k) => rows.get(`${k.kind}:${k._id}`)).filter(Boolean);

    res.status(200).json({
      items,
      page,
      limit,
      status: requestedStatus,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("getUserConsultations error:", error);
    res.status(500).json({ msg: "Failed to fetch consultations" });
  }
};

const forceLogoutUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("email name role");
    if (!user) return res.status(404).json({ msg: "User not found" });
    const revokedCount = await revokeUserSessions(user._id, "forced_logout");
    await recordActivity(req, {
      action: "ADMIN_FORCE_LOGOUT_USER",
      resource: "User",
      resourceId: user._id,
      details: { email: user.email, revokedCount },
    });
    res.json({ msg: "Active sessions revoked.", revokedCount });
  } catch (error) {
    console.error("forceLogoutUser error:", error);
    res.status(500).json({ msg: "Failed to force logout user" });
  }
};

const disableUser = async (req, res) => {
  try {
    const { reason = "Administrative security action" } = req.body || {};
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { accountDisabled: true, disabledAt: new Date(), disabledReason: reason },
      { returnDocument: 'after' }
    ).select("-password");
    if (!user) return res.status(404).json({ msg: "User not found" });
    const revokedCount = await revokeUserSessions(user._id, "account_disabled");
    await recordActivity(req, {
      action: "ADMIN_DISABLE_USER",
      resource: "User",
      resourceId: user._id,
      details: { email: user.email, reason, revokedCount },
    });
    res.json({ msg: "Account disabled and active sessions revoked.", user, revokedCount });
  } catch (error) {
    console.error("disableUser error:", error);
    res.status(500).json({ msg: "Failed to disable user" });
  }
};

// POST /api/admin/migrate/doctor-ids — one-time migration to assign 5-digit IDs to existing doctors
const migrateDoctorIds = async (req, res) => {
  try {
    const doctors = await Doctor.find({ doctorId: { $exists: false } });
    let updated = 0;

    for (const doctor of doctors) {
      let id;
      let exists = true;
      while (exists) {
        id = randomInt(10000, 100000);
        exists = await Doctor.exists({ doctorId: id });
      }
      await Doctor.findByIdAndUpdate(doctor._id, { doctorId: id });
      updated++;
    }

    res.status(200).json({ msg: `Migration complete. ${updated} doctor(s) assigned a new ID.` });
  } catch (error) {
    console.error("migrateDoctorIds error:", error);
    res.status(500).json({ msg: "Migration failed." });
  }
};

// GET /api/admin/approved-doctors — approved doctors with phone for "Our Doctors" table
const getApprovedDoctors = async (req, res) => {
  try {
    // Payout, identity document and personal details never leave the server from this list.
    // pendingProfileChanges / profileUpdateSnapshot can repeat any of them, so they are dropped too.
    const enrollments = await Enrollment.find({ approvalStatus: "approved" })
      .select(
        "-accountNumber -bankName -accountHolderName -ifscCode -stripeAccountId -paypalId -payoutEmail " +
        "-idProof -degreeFile -medicalLicense -medicalLicenseFile -malpracticeInsuranceFile -signatureKey " +
        "-dob -address -pendingProfileChanges -profileUpdateSnapshot",
      )
      .populate("doctorId", "name email doctorId isEnrolled")
      .sort({ updatedAt: -1 })
      .lean();
    res.status(200).json(enrollments);
  } catch (error) {
    console.error("getApprovedDoctors error:", error);
    res.status(500).json({ msg: "Failed to fetch approved doctors" });
  }
};

// GET /api/admin/doctor-workflow-stats â€” counters for doctors dashboard cards
const getDoctorWorkflowStats = async (req, res) => {
  try {
    const [totalDoctors, updateRequests, deleteRequests] = await Promise.all([
      Enrollment.countDocuments({ approvalStatus: "approved" }),
      Enrollment.countDocuments({ pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending" }),
      Enrollment.countDocuments({ profileDeleteRequestStatus: "pending" }),
    ]);

    res.status(200).json({
      totalDoctors,
      profileUpdateRequests: updateRequests,
      profileDeleteRequests: deleteRequests,
    });
  } catch (error) {
    console.error("getDoctorWorkflowStats error:", error);
    res.status(500).json({ msg: "Failed to fetch doctor workflow stats" });
  }
};

// GET /api/admin/doctor-payments — all paid appointments grouped with payout info
const getDoctorPayments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      paymentStatus: "paid",
    })
      .populate("patientId", "patientId name email")
      .populate("doctorId", "name email doctorId")
      .sort({ createdAt: -1 })
      .lean();

    const PLATFORM_RATE = 0.25;

    const result = appointments.map(a => {
      const consultationAmount = a.paymentAmount || 0;
      const platformFee = Math.round(consultationAmount * PLATFORM_RATE);
      const baseDoctorShare = Math.max(0, consultationAmount - platformFee);
      const hasOverride = Number.isFinite(Number(a.doctorPayoutOverrideAmount));
      const doctorShare = hasOverride
        ? Math.max(0, Math.round(Number(a.doctorPayoutOverrideAmount)))
        : baseDoctorShare;

      return {
        _id: a._id,
        appointmentId: a._id,
        doctorId: a.doctorId,
        patientId: a.patientId,
        date: a.date,
        time: a.time,
        consultationAmount,
        platformFee,
        baseDoctorPayable: baseDoctorShare,
        doctorPayable: doctorShare,
        doctorPayoutOverrideAmount: hasOverride ? doctorShare : null,
        paymentStatus: a.paymentStatus,
        doctorPayoutStatus: a.doctorPayoutStatus || "pending",
        doctorPayoutDate: a.doctorPayoutDate,
        doctorPayoutRef: a.doctorPayoutRef,
        paymentGateway: a.paymentGateway || "stripe",
        paymentDate: a.createdAt,
        transactionReference: a.paymentIntentId || "",
      };
    });

    if (result.length >= 100) {
      await recordSecurityEvent(req, {
        type: "large_data_export",
        severity: "medium",
        title: "Large doctor payment dataset accessed",
        resource: "Appointment",
        metadata: { count: result.length, endpoint: req.originalUrl },
      });
    }

    res.status(200).json(result);
  } catch (error) {
    console.error("getDoctorPayments error:", error);
    res.status(500).json({ msg: "Failed to fetch doctor payments" });
  }
};

// PUT /api/admin/doctor-payments/:id/mark-paid — superadmin marks a payout as paid
const markDoctorPayout = async (req, res) => {
  try {
    const { payoutRef } = req.body;
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      {
        doctorPayoutStatus: "paid",
        doctorPayoutDate: new Date(),
        doctorPayoutRef: payoutRef || "",
      },
      { returnDocument: 'after' }
    );
    if (!appointment) return res.status(404).json({ msg: "Appointment not found" });
    res.status(200).json({ msg: "Payout marked as paid", appointment });
  } catch (error) {
    console.error("markDoctorPayout error:", error);
    res.status(500).json({ msg: "Failed to update payout" });
  }
};

// PUT /api/admin/doctor-payments/:id — superadmin edits payout amount/ref
const editDoctorPayout = async (req, res) => {
  try {
    const { doctorPayoutStatus, doctorPayoutDate, doctorPayoutRef, doctorPayoutOverrideAmount } = req.body;
    const update = {};
    if (doctorPayoutStatus !== undefined) update.doctorPayoutStatus = doctorPayoutStatus;
    if (doctorPayoutDate !== undefined) update.doctorPayoutDate = doctorPayoutDate;
    if (doctorPayoutRef !== undefined) update.doctorPayoutRef = doctorPayoutRef;
    if (doctorPayoutOverrideAmount !== undefined) {
      if (doctorPayoutOverrideAmount === null || doctorPayoutOverrideAmount === "") {
        update.doctorPayoutOverrideAmount = null;
      } else {
        const parsed = Number(doctorPayoutOverrideAmount);
        if (!Number.isFinite(parsed) || parsed < 0) {
          return res.status(400).json({ msg: "Invalid payout override amount." });
        }
        update.doctorPayoutOverrideAmount = Math.round(parsed);
      }
    }

    const appointment = await Appointment.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
    if (!appointment) return res.status(404).json({ msg: "Appointment not found" });
    res.status(200).json({ msg: "Payout updated", appointment });
  } catch (error) {
    console.error("editDoctorPayout error:", error);
    res.status(500).json({ msg: "Failed to update payout" });
  }
};

// POST /api/admin/doctor-payments/:id/process-payout — process real payout via PayPal/Stripe
const processDoctorPayout = async (req, res) => {
  try {
    const { method } = req.body; // "paypal" or "stripe"
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ msg: "Appointment not found" });

    // Calculate payable (including overrides) from the same amount used by the admin ledger.
    const consultationAmount = Number(appointment.paymentAmount || 0);
    const platformFee = Math.round(consultationAmount * 0.25);
    const basePayable = consultationAmount - platformFee;
    const finalPayable = Number.isFinite(Number(appointment.doctorPayoutOverrideAmount))
      ? Number(appointment.doctorPayoutOverrideAmount)
      : basePayable;

    if (finalPayable <= 0) {
      return res.status(400).json({ msg: "Invalid payout amount (zero or negative)" });
    }

    const enrollment = await Enrollment.findOne({ doctorId: appointment.doctorId });
    if (!enrollment) return res.status(404).json({ msg: "Doctor enrollment not found" });

    let payoutRef = "";
    const amountVal = (finalPayable / 100).toFixed(2);

    if (method === "paypal") {
      const recipient = enrollment.paypalId || enrollment.payoutEmail;
      if (!recipient) return res.status(400).json({ msg: "Doctor has no PayPal ID or Payout Email" });

      const payload = {
        sender_batch_header: {
          sender_batch_id: `batch_${appointment._id}_${Date.now()}`,
          email_subject: "Doctor Consultation Payout",
          email_message: "You have received a payout for your consultation. Thank you!",
        },
        items: [{
          recipient_type: "EMAIL",
          amount: { value: amountVal, currency: enrollment.feeCurrency || "USD" },
          note: `Consultation payout for appointment ${appointment._id}`,
          sender_item_id: `item_${appointment._id}`,
          receiver: recipient,
        }],
      };

      const result = await paypalFetch("POST", "/v1/payments/payouts", payload);

      if (result.batch_header && result.batch_header.payout_batch_id) {
        payoutRef = result.batch_header.payout_batch_id;
      } else {
        console.error("PayPal Payout Error:", result);
        return res.status(500).json({ msg: "PayPal payout failed", error: result });
      }
    }
    else if (method === "stripe") {
      const stripeId = enrollment.stripeAccountId;
      if (!stripeId) return res.status(400).json({ msg: "Doctor has no Stripe Account ID" });

      try {
        const transfer = await stripe.transfers.create({
          amount: finalPayable,
          currency: (enrollment.feeCurrency || "USD").toLowerCase(),
          destination: stripeId,
          description: `Payout for appointment ${appointment._id}`,
          metadata: { appointmentId: String(appointment._id) },
        });
        payoutRef = transfer.id;
      } catch (stErr) {
        console.error("Stripe Transfer Error:", stErr);
        return res.status(500).json({ msg: "Stripe transfer failed", error: stErr.message });
      }
    }
    else {
      return res.status(400).json({ msg: "Unsupported payout method" });
    }

    appointment.doctorPayoutStatus = "paid";
    appointment.doctorPayoutDate = new Date();
    appointment.doctorPayoutRef = payoutRef;
    await appointment.save();

    res.status(200).json({
      msg: `Payout successfully processed via ${method.toUpperCase()}`,
      payoutRef,
      appointment
    });

  } catch (error) {
    console.error("processDoctorPayout error:", error);
    res.status(500).json({ msg: "Internal server error during payout processing" });
  }
};

// The 400 body for an admin edit with invalid values, or null. Only fields the admin changed are checked, so older
// values in untouched fields never block a save.
const ADMIN_ONLY_EDIT_LABELS = { idProofType: "ID Proof Type", stripeAccountId: "Stripe Account ID" };
const adminEditErrors = (enrollment, updates) => {
  const stored = enrollment.toObject();
  const changed = Object.fromEntries(buildPendingProfileChanges(enrollment, updates).map(({ field }) => [field, updates[field]]));
  for (const field of Object.keys(ADMIN_ONLY_EDIT_LABELS)) {
    if (updates[field] !== undefined && String(updates[field] ?? "") !== String(stored[field] ?? "")) changed[field] = updates[field];
  }
  const toCheck = { ...changed };
  // A fee is judged in its currency, also when only the fee changed.
  if ("consultantFees" in toCheck) toCheck.feeCurrency = updates.feeCurrency || stored.feeCurrency || "USD";
  for (const [fee, currency] of [["houseCallFee", "houseCallCurrency"], ["clinicVisitFee", "clinicVisitCurrency"]]) {
    if (fee in toCheck) toCheck[currency] = updates[currency] || stored[currency] || "USD";
  }
  const { errors } = validateEnrollmentFields(toCheck, { stored });
  if (!("feeCurrency" in changed)) delete errors.feeCurrency;
  for (const currency of ["houseCallCurrency", "clinicVisitCurrency"]) if (!(currency in changed)) delete errors[currency];
  for (const field of DOCTOR_DOCUMENT_FIELDS) {
    if (changed[field] && !isSignableDoctorDocumentKey(changed[field])) errors[field] = REUPLOAD_MESSAGE;
  }
  // Every text field must be text: an object would be stored as "[object Object]" or fail in the database.
  for (const [field, value] of Object.entries(changed)) {
    if (!errors[field] && value && typeof value === "object" && !["availability", "languagesKnown", "licensedStates", "internationalLicenses", "additionalLicences"].includes(field)) {
      errors[field] = MESSAGES.plainText;
    }
  }
  if (!Object.keys(errors).length) return null;
  const labels = { ...PROFILE_CHANGE_LABELS, ...ADMIN_ONLY_EDIT_LABELS };
  return { msg: `Please correct: ${Object.entries(errors).map(([field, message]) => `${labels[field] || field} (${message})`).join("; ")}`, errors };
};

// The licence documents an admin sends: [{ kind, name, file }]. The admin session is trusted (like the other document
// fields), so a file is checked for what it is, not for an upload token: a PDF key inside the doctors folder. Places
// that are not listed are dropped; a place without a file is simply not stored. Returns { entries } or { error }.
const PDF_KEY = /\.pdf$/i;
const adminLicenceEntries = (sent, listed) => {
  if (!Array.isArray(sent)) return { error: "Licence documents must be a list." };
  const byPlace = new Map();
  for (const item of sent) {
    const kind = item && item.kind;
    const iso = licenceIso(kind, item && item.name);
    if (!iso) return { error: "A licence document is for a place that does not exist." };
    const file = item.file === undefined || item.file === null ? "" : item.file;
    if (file === "") continue;
    const key = typeof file === "string" ? keyFromStoredValue(file) : typeof file === "object" && typeof file.key === "string" ? keyFromStoredValue(file.key) : "";
    if (!key || key.length > 300 || !PDF_KEY.test(key) || !isSignableDoctorDocumentKey(key)) {
      return { error: `${licenceLabel(kind, iso)}: only a PDF can be used. Please upload the file again.` };
    }
    byPlace.set(`${kind}:${iso}`, { kind, name: iso, file: key });
  }
  return { entries: keepChosenLicences([...byPlace.values()], listed) };
};

// PUT /api/admin/doctors/:id — admin edits a doctor's enrollment record (all fields)
const updateDoctorByAdmin = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id).populate("doctorId", "name email doctorId isEnrolled");
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    const wasApprovedBeforeUpdate = enrollment.approvalStatus === "approved";

    const {
      // Personal
      firstName, surname, email, countryCode, phoneNumber, gender, dob,
      // Location
      country, state, city, zip, address,
      // Professional
      specialization, subSpecialization, qualification, experience,
      medicalSchool, registrationYear, medicalCouncilName,
      medicalRegistrationNumber, medicalLicense, idProofType, npiNumber,
      consultationMode, consultantFees, feeCurrency,
      clinicName, clinicAddress, aboutDoctor,
      // Languages (array or CSV string)
      languagesKnown,
      licensedStates,
      internationalLicenses,
      // File URLs (uploaded separately by admin)
      profilePhoto, idProof, degreeFile, medicalLicenseFile, malpracticeInsuranceFile,
      // Payout
      bankName, accountNumber, accountHolderName, ifscCode,
      paypalId, payoutEmail, stripeAccountId, payoutMethod,
      // Availability
      timezone, availability,
      // Licence documents, service fees and the payout country (the same rules as the doctor's own form)
      additionalLicences, houseCallFee, houseCallCurrency, clinicVisitFee, clinicVisitCurrency, feeInputMode, payoutCountry,
      // Licence expiry and the available days and hours (checked by the shared rules, like the doctor's own form)
      licenseExpiryDate, availableDaysText, availableHoursText,
    } = req.body;

    const updates = {};
    if (payoutMethod !== undefined && payoutMethod !== "" && !PAYOUT_METHODS.includes(payoutMethod)) {
      return res.status(400).json({ msg: "Choose a valid payment method." });
    }
    const textOrEmpty = (value) => value === undefined || value === null || ["string", "number"].includes(typeof value);
    const normalizedFileFields = {
      profilePhoto: profilePhoto === undefined || profilePhoto === "" ? profilePhoto : keyFromStoredValue(profilePhoto),
      idProof: idProof === undefined || idProof === "" ? idProof : keyFromStoredValue(idProof),
      degreeFile: degreeFile === undefined || degreeFile === "" ? degreeFile : keyFromStoredValue(degreeFile),
      medicalLicenseFile: medicalLicenseFile === undefined || medicalLicenseFile === "" ? medicalLicenseFile : keyFromStoredValue(medicalLicenseFile),
      malpracticeInsuranceFile: malpracticeInsuranceFile === undefined || malpracticeInsuranceFile === "" ? malpracticeInsuranceFile : keyFromStoredValue(malpracticeInsuranceFile),
    };

    // ── Scalar string fields ──────────────────────────────────────────
    const strings = {
      firstName, surname, email, countryCode, phoneNumber, gender, dob,
      country, state, city, zip, address,
      specialization, subSpecialization, qualification,
      medicalSchool, registrationYear, medicalCouncilName,
      medicalRegistrationNumber, medicalLicense, idProofType, npiNumber,
      consultationMode, feeCurrency,
      clinicName, clinicAddress, aboutDoctor,
      bankName, accountNumber, accountHolderName, ifscCode,
      paypalId, payoutEmail, stripeAccountId, payoutMethod,
      // File URL strings
      ...normalizedFileFields,
      // Availability
      timezone,
      houseCallCurrency, clinicVisitCurrency, feeInputMode, payoutCountry,
      licenseExpiryDate, availableDaysText, availableHoursText,
    };
    // A blank fee mode keeps the stored one.
    if (strings.feeInputMode === "") delete strings.feeInputMode;
    // A blank account number means "keep the stored one": the page never receives the full number.
    if (typeof strings.accountNumber === "string" && !strings.accountNumber.trim()) delete strings.accountNumber;
    Object.entries(strings).forEach(([k, v]) => { if (v !== undefined) updates[k] = v; });

    // ── Numeric fields ────────────────────────────────────────────────
    // An empty fee keeps the stored one; text that is not a number is refused by the checks below.
    const toNumber = (value) => (textOrEmpty(value) && Number.isFinite(Number(value)) ? Number(value) : String(value));
    if (experience !== undefined) updates.experience = toNumber(experience);
    if (consultantFees !== undefined && consultantFees !== null && consultantFees !== "") updates.consultantFees = toNumber(consultantFees);

    // A service fee: blank means "not offered" (cleared); anything else is judged below, in its currency.
    for (const [name, value] of [["houseCallFee", houseCallFee], ["clinicVisitFee", clinicVisitFee]]) {
      if (value === undefined) continue;
      updates[name] = value === null || value === "" ? null : toNumber(value);
    }

    // ── Languages — accept array or comma-separated string ────────────
    if (languagesKnown !== undefined) {
      updates.languagesKnown = Array.isArray(languagesKnown)
        ? languagesKnown.filter(Boolean)
        : String(languagesKnown).split(",").map(l => l.trim()).filter(Boolean);
    }

    if (licensedStates !== undefined) {
      updates.licensedStates = Array.isArray(licensedStates)
        ? licensedStates.filter(Boolean)
        : String(licensedStates).split(",").map(s => s.trim()).filter(Boolean);
    }

    if (internationalLicenses !== undefined) {
      updates.internationalLicenses = Array.isArray(internationalLicenses)
        ? internationalLicenses.filter(Boolean)
        : String(internationalLicenses).split(",").map(s => s.trim()).filter(Boolean);
    }

    // ── Availability (Mixed) ──────────────────────────────────────────
    if (availability !== undefined && availability !== null) {
      updates.availability = availability;
    }

    const invalid = adminEditErrors(enrollment, updates);
    if (invalid) return res.status(400).json(invalid);

    // Licence documents: only for places that are listed after this save.
    if (additionalLicences !== undefined) {
      const listed = {
        licensedStates: updates.licensedStates !== undefined ? updates.licensedStates : enrollment.licensedStates,
        internationalLicenses: updates.internationalLicenses !== undefined ? updates.internationalLicenses : enrollment.internationalLicenses,
      };
      const licences = adminLicenceEntries(additionalLicences, listed);
      if (licences.error) return res.status(400).json({ msg: `Please correct: Licence documents (${licences.error})`, errors: { additionalLicences: licences.error } });
      updates.additionalLicences = licences.entries;
    } else if (updates.licensedStates !== undefined || updates.internationalLicenses !== undefined) {
      // A place taken off a list takes its document with it.
      updates.additionalLicences = keepChosenLicences(enrollment.additionalLicences, {
        licensedStates: updates.licensedStates !== undefined ? updates.licensedStates : enrollment.licensedStates,
        internationalLicenses: updates.internationalLicenses !== undefined ? updates.internationalLicenses : enrollment.internationalLicenses,
      });
    }

    // ── Derived boolean flags ─────────────────────────────────────────
    if (profilePhoto !== undefined) {
      updates.hasProfilePhoto = !!normalizedFileFields.profilePhoto;
    }
    if (degreeFile !== undefined || medicalLicenseFile !== undefined) {
      const cert = (degreeFile !== undefined ? normalizedFileFields.degreeFile : enrollment.degreeFile) ||
        (medicalLicenseFile !== undefined ? normalizedFileFields.medicalLicenseFile : enrollment.medicalLicenseFile);
      updates.hasCertification = !!cert;
    }

    updates.updatedAt = new Date();

    // Changes the doctor has waiting for review stay, except those the admin has just settled by editing the field.
    const settled = withLinkedFields(buildPendingProfileChanges(enrollment, updates).map(({ field }) => field));
    const stillWaiting = waitingChanges(enrollment).filter(({ field }) => !settled.has(field));
    const requestedAt = enrollment.profileUpdateRequestedAt;

    enrollment.set(updates);
    enrollment.markModified("languagesKnown");
    if (licensedStates !== undefined) enrollment.markModified("licensedStates");
    if (internationalLicenses !== undefined) enrollment.markModified("internationalLicenses");
    if (availability !== undefined) enrollment.markModified("availability");
    if (updates.additionalLicences !== undefined) enrollment.markModified("additionalLicences");
    const syncedApprovalStatus = approvalStatusFromApplicationStatus(enrollment.applicationStatus);
    if (syncedApprovalStatus) {
      enrollment.approvalStatus = syncedApprovalStatus;
      enrollment.verified = syncedApprovalStatus === "approved";
      if (syncedApprovalStatus === "approved") {
        enrollment.formCompleted = true;
        enrollment.completedSteps = 5;
        enrollment.currentStep = 5;
        enrollment.currentStepLabel = STEP_LABELS[4];
        setWaitingChanges(enrollment, stillWaiting, { requestedAt });
      }
    }
    enrollment.applicationStatus = deriveApplicationStatus(enrollment);
    await enrollment.save();

    if (enrollment.doctorId && ["approved", "rejected"].includes(enrollment.approvalStatus)) {
      await Doctor.findByIdAndUpdate(enrollment.doctorId._id || enrollment.doctorId, { isEnrolled: enrollment.approvalStatus === "approved" });
    }

    // Send the welcome email only if this update actually flipped the doctor
    // from not-approved to approved (mirrors the /approve endpoint).
    if (!wasApprovedBeforeUpdate && enrollment.approvalStatus === "approved") {
      await notifyDoctorApproved(enrollment);
    }

    return res.status(200).json({
      msg: "Doctor profile updated successfully.",
      enrollment: await buildAdminDoctorView(enrollment.toObject()),
    });
  } catch (error) {
    console.error("updateDoctorByAdmin error:", error);
    return res.status(500).json({ msg: "Failed to update doctor profile." });
  }
};

const getDoctorDocumentAccessUrl = async (req, res) => {
  try {
    const { id, field } = req.params;
    // The licence document of one state or country: ?kind=us_state|country&name=TX[&source=pending]. "pending" is
    // the file of a change that waits for approval, the default is the live one.
    const isLicence = field === "additionalLicences";
    if (!isLicence && !DOCTOR_DOCUMENT_FIELDS.has(field)) {
      return res.status(400).json({ msg: "Invalid document field." });
    }

    const enrollment = await Enrollment.findById(id)
      .select(isLicence ? "additionalLicences pendingRequestType pendingProfileChanges doctorId" : `${field} doctorId email firstName surname`).lean();
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });

    let stored = enrollment[field];
    if (isLicence) {
      const kind = String(req.query.kind || "");
      const place = licenceIso(kind, String(req.query.name || ""));
      const waiting = req.query.source === "pending"
        ? (enrollment.pendingRequestType === "profile_update"
          ? (enrollment.pendingProfileChanges || []).find((change) => change.field === "additionalLicences")?.newValue
          : null)
        : enrollment.additionalLicences;
      stored = place && Array.isArray(waiting)
        ? (waiting.find((item) => item && item.kind === kind && licenceIso(kind, item.name) === place) || {}).file
        : "";
    }
    const key = keyFromStoredValue(stored);
    if (!key) return res.status(404).json({ msg: "Document not uploaded." });
    if (!isSignableDoctorDocumentKey(key)) {
      console.warn(`Refused to sign a non-doctor document key: doctor ${enrollment.doctorId}, field ${field}`);
      return res.status(403).json({ msg: "This document cannot be opened. Ask the doctor to upload it again." });
    }

    const signed = await createS3PresignedGetUrl(key, { expiresIn: DEFAULT_EXPIRY_SECONDS });
    await recordActivity(req, {
      action: "ADMIN_DOCUMENT_ACCESS_URL_CREATED",
      resource: "DoctorDocument",
      resourceId: id,
      userId: req.user?.id,
      userEmail: req.user?.email || "",
      userRole: req.user?.role || "admin",
      details: { field, key, expiresIn: signed.expiresIn },
    });

    return res.json({
      field,
      key,
      url: signed.url,
      expiresIn: signed.expiresIn,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ msg: "Enrollment not found" });
    console.error("getDoctorDocumentAccessUrl error:", error);
    return res.status(500).json({ msg: "Could not generate document access URL." });
  }
};

// Superadmin only (route guard). Returns the full payout account number and logs who asked.
const getDoctorPayoutAccount = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id).select("accountNumber doctorId").lean();
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });
    await recordActivity(req, {
      action: "ADMIN_PAYOUT_ACCOUNT_REVEALED",
      resource: "Enrollment",
      resourceId: req.params.id,
      userId: req.user?.id,
      userEmail: req.user?.email || "",
      userRole: req.user?.role || "superadmin",
      details: { doctorId: String(enrollment.doctorId || "") },
    });
    // recordActivity is a deliberate no-op in this project (see utils/activityLogger.js), so also
    // leave a line in the server log. The account number itself is never logged.
    console.info(`[audit] payout account revealed: enrollment=${req.params.id} by=${req.user?.id} role=${req.user?.role}`);
    res.set("Cache-Control", "no-store");
    return res.json({ accountNumber: enrollment.accountNumber || "" });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ msg: "Enrollment not found" });
    console.error("getDoctorPayoutAccount error:", error);
    return res.status(500).json({ msg: "Could not load the account number." });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id)
      .populate("doctorId", "name email doctorId isEnrolled")
      .lean();
    if (!enrollment) return res.status(404).json({ msg: "Enrollment not found" });
    res.status(200).json(await buildAdminDoctorView(enrollment));
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ msg: "Enrollment not found" });
    console.error("getDoctorById error:", error);
    res.status(500).json({ msg: "Failed to fetch doctor" });
  }
};

module.exports = {
  buildAdminDoctorView,
  getAdminStats,
  getAllDoctors,
  getDoctorById,
  getDoctorPayoutAccount,
  getDoctorDocumentAccessUrl,
  updateDoctorByAdmin,
  approveDoctor,
  rejectDoctor,
  approveDoctorDeleteRequest,
  rejectDoctorDeleteRequest,
  getAllUsers,
  deleteUser,
  approveUserDeleteRequest,
  rejectUserDeleteRequest,
  getUserDetails,
  getUserConsultations,
  forceLogoutUser,
  disableUser,
  migrateDoctorIds,
  getApprovedDoctors,
  getDoctorWorkflowStats,
  getDoctorPayments,
  markDoctorPayout,
  editDoctorPayout,
  processDoctorPayout,
};

