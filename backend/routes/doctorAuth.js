const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const Session = require("../models/Session");
const mongoose = require("mongoose");
const ClinicListing = require("../models/ClinicListing");
const { validateClinicListing, clinicNameKey, CLINIC_MESSAGES } = require("../utils/clinicListing");
const {
    STEP_NAMES,
    STEP_LABELS_V2,
    NAMED_STEP_ALLOWLIST,
    REQUIRED_FIELDS,
    isPresent,
    missingFields,
    isStepDone,
    countStepsDone,
} = require("../utils/enrollmentSteps");
const {
    issueAuthCookies,
    clearAuthCookies,
    verifyDoctorToken,
    signAccessToken,
    signRefreshToken,
} = require("../middleware/verifyToken");
const { createAndSendOTP, verifyOTPCode, padToMinDuration } = require("../utils/otpUtils");
const { assertPasswordAllowed, rememberPassword } = require("../utils/passwordPolicy");
const { revokeSession, revokeUserSessions } = require("../utils/tokenRevocation");
const { recordFailedLogin } = require("../utils/securityMonitor");
const { loginLimiter, otpRequestLimiter, otpVerifyLimiter, contactLimiter, emailChangeRequestLimiter, emailChangeVerifyLimiter } = require("../middleware/rateLimiters");
const { requestEmailChange, verifyEmailChange, EmailChangeError } = require("../utils/doctorEmailChange");
const { keyFromStoredValue } = require("../utils/uploadStorage");
const { validateEnrollmentFields, isValidName, isValidFee, MESSAGES, PAYOUT_MESSAGES, payoutMissing } = require("../utils/doctorFieldRules");
const { resolveDocumentFields, isSignableDoctorDocumentKey, REUPLOAD_MESSAGE } = require("../utils/doctorDocuments");
const { notifyAdminDoctorRegistered, notifyAdminEnrollmentSubmitted, notifyAdminDoctorProfileUpdated, notifyAdminDoctorDeletionRequested } = require("../utils/adminNotifications");
const { createS3PresignedGetUrl, DEFAULT_EXPIRY_SECONDS } = require("../utils/s3PresignedUrl");

// /approved and /:id are public, unauthenticated listing endpoints (used by
// the patient-facing "Find a Doctor" page), but two admin-panel pages
// (AdminAssignDoctor, AdminAssignCategoryDoctor) also happen to call them —
// via a plain axios GET that still carries the browser's adminToken cookie
// even though no Authorization header is attached for this URL prefix. Admin
// fields (internal Mongo _id, medical registration/council numbers, license
// list) are only released when that cookie proves an active admin/superadmin
// session; every anonymous/patient caller gets the trimmed public shape.
async function isPrivilegedAdminRequest(req) {
    const token = req.cookies?.adminToken ||
        (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null);
    if (!token) return false;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!["admin", "superadmin"].includes(decoded.role) || !decoded.sid) return false;
        const session = await Session.findById(decoded.sid).select("userId role revokedAt").lean();
        if (!session || session.revokedAt) return false;
        if (session.userId !== String(decoded.id) || session.role !== decoded.role) return false;
        return true;
    } catch {
        return false;
    }
}

const ADMIN_ONLY_DOCTOR_FIELDS = ["mongoId", "medicalRegistrationNumber", "medicalCouncilName", "internationalLicenses", "phoneNumber", "countryCode"];
// The public /:id route has always returned the doctor's email, so it is hidden from anonymous callers on /approved only.
const APPROVED_LIST_ADMIN_ONLY_FIELDS = [...ADMIN_ONLY_DOCTOR_FIELDS, "email"];
function stripAdminOnlyFields(doctor, fields = ADMIN_ONLY_DOCTOR_FIELDS) {
    const trimmed = { ...doctor };
    for (const field of fields) delete trimmed[field];
    return trimmed;
}

const withDoctorRole = (doctor) => ({ ...doctor.toObject(), role: "doctor" });
const buildTokenPayload = (doctor, session) => {
    const authDoctor = withDoctorRole(doctor);
    return {
        accessToken: signAccessToken(authDoctor, session._id),
        refreshToken: signRefreshToken(authDoctor, session._id),
    };
};

const STEP_LABELS = ["Identity", "Professional", "Availability", "Payout", "Submitted"];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const toStepNumber = (value, fallback) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.trunc(parsed);
};

const deriveApplicationStatus = (enrollment) => {
    if (enrollment.approvalStatus === "approved") return "Approved";
    if (enrollment.approvalStatus === "rejected") return "Rejected";
    return "Pending";
};

const applyProgress = (enrollment, nextCompletedSteps, nextCurrentStep) => {
    const requestedCompleted = clamp(toStepNumber(nextCompletedSteps, enrollment.completedSteps || 0), 0, 5);
    const requestedCurrent = clamp(toStepNumber(nextCurrentStep, enrollment.currentStep || 1), 1, 5);

    // Re-opening an already-submitted application (the "Edit Application" /
    // "Edit & Resubmit" buttons) rewinds the wizard UI to step 1, which would
    // otherwise regress these counters even though the underlying field data
    // is untouched. Once a doctor has fully submitted at least once, only
    // forward motion is allowed here — a genuine restart always goes through
    // the final-submit endpoint, which sets completedSteps to 5 directly.
    const completedSteps = enrollment.formCompleted
        ? Math.max(enrollment.completedSteps || 0, requestedCompleted)
        : requestedCompleted;
    const currentStep = enrollment.formCompleted
        ? Math.max(enrollment.currentStep || 1, requestedCurrent)
        : requestedCurrent;

    enrollment.completedSteps = completedSteps;
    enrollment.currentStep = currentStep;
    enrollment.currentStepLabel = STEP_LABELS[currentStep - 1] || "Identity";
    // v2 records count the steps that are actually done, whatever the client sends.
    if (enrollment.onboardingVersion === 2) {
        enrollment.completedSteps = countStepsDone(enrollment.stepsDone);
        enrollment.currentStepLabel = enrollment.formCompleted ? "Submitted" : STEP_LABELS_V2[currentStep - 1];
    }
    enrollment.applicationStatus = deriveApplicationStatus(enrollment);
};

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
    licensedStates: "State/Territory Licensing",
    internationalLicenses: "International Medical Licenses",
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
    if (typeof value !== "object" || Array.isArray(value)) return JSON.stringify(value);
    return "{" + Object.keys(value).sort().map((k) => JSON.stringify(k) + ":" + stableStringify(value[k])).join(",") + "}";
}

const buildPendingProfileChanges = (enrollment, updates) =>
    TRACKED_PROFILE_FIELDS
        .filter((field) => Object.prototype.hasOwnProperty.call(updates, field))
        .filter((field) => {
            const stored = enrollment.get(field);
            const submitted = updates[field];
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
        .map((field) => ({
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

const SIGNUP_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isValidSignupEmail = (email) =>
    typeof email === "string" && email.trim().length <= 254 && SIGNUP_EMAIL_RE.test(email.trim());

// Payout stays optional, but a started payout needs all four fields. Judged on the saved record with the
// new values over it. Returns { field: message } or {}.
const payoutErrors = (stored, data) => {
    const merged = { ...stored, ...data };
    return Object.fromEntries(payoutMissing(merged).map((field) => [field, PAYOUT_MESSAGES[field]]));
};

// The 400 body of a refused enrollment save, or null when everything is fine.
const invalidFields = (documentErrors, formatErrors) => {
    const errors = { ...documentErrors, ...formatErrors };
    if (!Object.keys(errors).length) return null;
    const message = Object.keys(formatErrors).length ? "Please correct the highlighted fields." : REUPLOAD_MESSAGE;
    return { message, errors };
};

// ── POST /api/doctor/send-register-otp ───────────────────────────────────────
router.post("/send-register-otp", otpRequestLimiter, async (req, res) => {
    try {
        const { email, name } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required." });
        if (!isValidSignupEmail(email))
            return res.status(400).json({ message: "Enter a valid email." });
        if (name && !isValidName(name))
            return res.status(400).json({ message: MESSAGES.name });

        const clean = email.toLowerCase().trim();
        const exists = await Doctor.findOne({ email: clean });
        if (exists)
            return res.status(409).json({ message: "This email is already registered. Please login." });

        await createAndSendOTP(clean, "register", "doctor", name);
        return res.json({ message: "OTP sent to your email." });
    } catch (err) {
        console.error("sendDoctorRegisterOTP error:", err);
        const status = err.statusCode || 500;
        return res.status(status).json({
            message: "Failed to send OTP. Please try again shortly.",
            ...(err.retryAfterMs != null && { retryAfterMs: err.retryAfterMs }),
        });
    }
});

// ── POST /api/doctor/register ─────────────────────────────────────────────────
router.post("/register", otpVerifyLimiter, async (req, res) => {
    try {
        const { name, email, password, confirmPassword, otp } = req.body;

        if (!name || !email || !password || !confirmPassword || !otp)
            return res.status(400).json({ message: "All fields are required." });
        if (!isValidSignupEmail(email))
            return res.status(400).json({ message: "Enter a valid email." });
        if (!isValidName(name))
            return res.status(400).json({ message: MESSAGES.name });
        const passwordCheck = await assertPasswordAllowed({ userType: "doctor", password });
        if (!passwordCheck.valid)
            return res.status(400).json({ message: passwordCheck.errors.join(" ") });
        if (password !== confirmPassword)
            return res.status(400).json({ message: "Passwords do not match." });

        const cleanEmail = email.toLowerCase().trim();
        const existing = await Doctor.findOne({ email: cleanEmail });
        if (existing)
            return res.status(409).json({ message: "This email is already registered. Please login." });

        const check = await verifyOTPCode(cleanEmail, otp, "register", "doctor");
        if (!check.valid) return res.status(400).json({ message: check.msg });

        const doctor = await Doctor.create({ name, email: cleanEmail, password });
        await rememberPassword({ userId: doctor._id, userType: "doctor", passwordHash: doctor.password });

        // Auto-create a minimal enrollment so the doctor can be tracked immediately
        const nameParts = name.trim().split(/\s+/);
        const minimalEnrollment = await Enrollment.create({
            doctorId: doctor._id,
            firstName: nameParts[0] || "",
            surname: nameParts.slice(1).join(" ") || "",
            email: cleanEmail,
            approvalStatus: "pending",
            formCompleted: false,
            completedSteps: 0,
            currentStep: 1,
            currentStepLabel: STEP_LABELS[0],
            applicationStatus: "Pending",
            pendingRequestType: "new_enrollment",
            profileDeleteRequestStatus: "none",
        });

        const session = await issueAuthCookies(res, withDoctorRole(doctor));
        const tokens = buildTokenPayload(doctor, session);
        res.status(201).json({
            message: "Doctor registered successfully.",
            doctor: { id: doctor._id, doctorId: doctor.doctorId, name: doctor.name, email: doctor.email, isEnrolled: doctor.isEnrolled },
            ...tokens,
        });
        // In-app admin notification, after the response: never throws, deduplicated per doctor.
        void notifyAdminDoctorRegistered({ doctor, enrollment: minimalEnrollment });
        return;
    } catch (err) {
        if (err.code === 11000)
            return res.status(409).json({ message: "This email is already registered. Please login." });
        console.error("registerDoctor error:", err);
        return res.status(500).json({ message: "Server error. Please try again." });
    }
});

// ── POST /api/doctor/login ────────────────────────────────────────────────────
router.post("/login", loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res.status(400).json({ message: "Email and password are required." });

        const cleanEmail = email.toLowerCase().trim();
        const doctor = await Doctor.findOne({ email: cleanEmail });
        if (!doctor) {
            await recordFailedLogin(req, { email: cleanEmail, portal: "doctor" });
            return res.status(401).json({ message: "Login credentials are incorrect." });
        }
        if (doctor.accountDisabled) {
            return res.status(403).json({ message: "This account is disabled. Contact support." });
        }

        const isMatch = await doctor.comparePassword(password);
        if (!isMatch) {
            await recordFailedLogin(req, { email: cleanEmail, userId: doctor._id, userRole: "doctor", portal: "doctor" });
            return res.status(401).json({ message: "Login credentials are incorrect." });
        }

        const session = await issueAuthCookies(res, withDoctorRole(doctor));
        const tokens = buildTokenPayload(doctor, session);

        // Ensure every doctor appears in Manage Doctors even if enrollment is missing.
        const existingEnrollment = await Enrollment.findOne({ doctorId: doctor._id });
        if (!existingEnrollment) {
            const nameParts = doctor.name.trim().split(/\s+/);
            await Enrollment.create({
                doctorId: doctor._id,
                firstName: nameParts[0] || "",
                surname: nameParts.slice(1).join(" ") || "",
                email: doctor.email,
                approvalStatus: "pending",
                formCompleted: false,
                completedSteps: 0,
                currentStep: 1,
                currentStepLabel: STEP_LABELS[0],
                applicationStatus: "Pending",
                pendingRequestType: "new_enrollment",
                profileDeleteRequestStatus: "none",
            });
        }

        return res.status(200).json({
            message: "Login successful.",
            doctor: { id: doctor._id, doctorId: doctor.doctorId, name: doctor.name, email: doctor.email, isEnrolled: doctor.isEnrolled },
            ...tokens,
        });
    } catch (err) {
        return res.status(500).json({ message: err.message || "Server error. Please try again." });
    }
});

// ── POST /api/doctor/send-forgot-otp ─────────────────────────────────────────
router.post("/send-forgot-otp", otpRequestLimiter, async (req, res) => {
    const startedAt = Date.now();
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required." });

        const clean = email.toLowerCase().trim();
        const doctor = await Doctor.findOne({ email: clean });

        // Deliberately identical response whether or not the email has a
        // doctor account — a 404 here would let a caller enumerate which
        // emails belong to doctors. Only actually send an OTP when there's
        // a real account to send it to.
        const genericResponse = { message: "If a doctor account exists for this email, a password reset OTP has been sent." };
        if (!doctor) {
            // Same response body as the branch below, but this path skips the
            // SMTP send — pad it up to that branch's floor so response timing
            // can't be used to tell the two cases apart (see padToMinDuration).
            await padToMinDuration(startedAt);
            return res.json(genericResponse);
        }

        await createAndSendOTP(clean, "forgot", "doctor");
        await padToMinDuration(startedAt);
        return res.json(genericResponse);
    } catch (err) {
        console.error("sendDoctorForgotOTP error:", err);
        const status = err.statusCode || 500;
        return res.status(status).json({
            message: err.statusCode ? err.message : "Failed to send OTP. Please try again.",
            ...(err.retryAfterMs != null && { retryAfterMs: err.retryAfterMs }),
        });
    }
});

// ── POST /api/doctor/verify-forgot-otp ───────────────────────────────────────
router.post("/verify-forgot-otp", otpVerifyLimiter, async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required." });

        const clean = email.toLowerCase().trim();
        const check = await verifyOTPCode(clean, otp, "forgot", "doctor");
        if (!check.valid) return res.status(400).json({ message: check.msg });

        // Short-lived reset token (15 min)
        const resetToken = jwt.sign(
            { email: clean, role: "doctor", purpose: "password-reset" },
            process.env.JWT_SECRET,
            { expiresIn: "15m" }
        );
        return res.json({ message: "OTP verified.", resetToken });
    } catch (err) {
        console.error("verifyDoctorForgotOTP error:", err);
        return res.status(500).json({ message: "Server error. Please try again." });
    }
});

// ── POST /api/doctor/reset-password ──────────────────────────────────────────
router.post("/reset-password", async (req, res) => {
    try {
        const { resetToken, newPassword } = req.body;
        if (!resetToken || !newPassword)
            return res.status(400).json({ message: "Reset token and new password are required." });

        let decoded;
        try {
            decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ message: "Reset link expired. Please request a new one." });
        }
        if (decoded.purpose !== "password-reset" || decoded.role !== "doctor")
            return res.status(400).json({ message: "Invalid reset token." });

        const doctor = await Doctor.findOne({ email: decoded.email });
        if (!doctor) return res.status(404).json({ message: "Doctor account not found." });

        const passwordCheck = await assertPasswordAllowed({
            userId: doctor._id,
            userType: "doctor",
            password: newPassword,
            currentHash: doctor.password,
        });
        if (!passwordCheck.valid)
            return res.status(400).json({ message: passwordCheck.errors.join(" ") });

        // Pre-save hook in Doctor model handles hashing
        doctor.password = newPassword;
        await doctor.save();
        await rememberPassword({ userId: doctor._id, userType: "doctor", passwordHash: doctor.password });
        await revokeUserSessions(doctor._id, "password_reset");

        return res.json({ message: "Password reset successfully." });
    } catch (err) {
        console.error("resetDoctorPassword error:", err);
        return res.status(500).json({ message: "Server error. Please try again." });
    }
});

// ── POST /api/doctor/logout ───────────────────────────────────────────────────
router.post("/logout", verifyDoctorToken, async (req, res) => {
    if (req.user?.sid) await revokeSession(req.user.sid, "logout");
    clearAuthCookies(res, "doctor");
    res.json({ message: "Logged out." });
});

// ── GET /api/doctor/me ────────────────────────────────────────────────────────
router.get("/me", verifyDoctorToken, async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.user.id).select("-password");
        if (!doctor) return res.status(404).json({ message: "Doctor not found." });
        return res.status(200).json({
            doctor: { id: doctor._id, doctorId: doctor.doctorId, name: doctor.name, email: doctor.email, isEnrolled: doctor.isEnrolled },
        });
    } catch {
        return res.status(401).json({ message: "Invalid or expired token." });
    }
});

// ── Doctor email change (OTP-verified) ───────────────────────────────────────
// The login email (Doctor.email) can ONLY change through these two endpoints;
// the profile/enrollment save paths ignore any "email" value. The doctor id is
// always taken from the verified token, never the request body.
function sendEmailChangeError(res, err) {
    if (err instanceof EmailChangeError) {
        return res.status(err.status).json({
            message: err.message,
            ...(err.retryAfterMs != null && { retryAfterMs: err.retryAfterMs }),
        });
    }
    console.error("doctor email change error:", err.message);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
}

router.post("/profile/email-change/request", verifyDoctorToken, emailChangeRequestLimiter, async (req, res) => {
    try {
        const result = await requestEmailChange(req, req.user.id, req.body?.newEmail);
        return res.json({
            message: "An OTP has been sent to your new email address. Verify it to complete the change.",
            ...result,
        });
    } catch (err) {
        return sendEmailChangeError(res, err);
    }
});

router.post("/profile/email-change/verify", verifyDoctorToken, emailChangeVerifyLimiter, async (req, res) => {
    try {
        const result = await verifyEmailChange(req, req.user.id, req.body?.newEmail, req.body?.otp);
        // Sessions were revoked; drop this browser's cookies so the doctor signs in again.
        clearAuthCookies(res, "doctor");
        return res.json({
            message: "Email updated. Please sign in again with your new email.",
            email: result.email,
            reauthRequired: true,
        });
    } catch (err) {
        return sendEmailChangeError(res, err);
    }
});

// ── GET /api/doctor/enrollment/:doctorId ──────────────────────────────────────
router.get("/enrollment/:doctorId", verifyDoctorToken, async (req, res) => {
    try {
        if (req.user.id !== req.params.doctorId) {
            return res.status(403).json({ message: "Access denied." });
        }
        const enrollment = await Enrollment.findOne({ doctorId: req.params.doctorId });
        res.json(enrollment);
    } catch {
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/enrollment/:doctorId/documents/:field/access-url", verifyDoctorToken, async (req, res) => {
    try {
        const { doctorId, field } = req.params;
        if (req.user.id !== doctorId) {
            return res.status(403).json({ message: "Access denied." });
        }
        if (!DOCTOR_DOCUMENT_FIELDS.has(field)) {
            return res.status(400).json({ message: "Invalid document field." });
        }

        const enrollment = await Enrollment.findOne({ doctorId }).select(field).lean();
        if (!enrollment) return res.status(404).json({ message: "Enrollment not found." });

        const key = keyFromStoredValue(enrollment[field]);
        if (!key) return res.status(404).json({ message: "Document not uploaded." });
        if (!isSignableDoctorDocumentKey(key)) {
            console.warn(`Refused to sign a non-doctor document key: doctor ${doctorId}, field ${field}`);
            return res.status(403).json({ message: "This document cannot be opened. Please upload the file again." });
        }

        const signed = await createS3PresignedGetUrl(key, { expiresIn: DEFAULT_EXPIRY_SECONDS });
        return res.json({
            field,
            key,
            url: signed.url,
            expiresIn: signed.expiresIn,
            expiresAt: signed.expiresAt,
        });
    } catch (err) {
        console.error("getDoctorOwnDocumentAccessUrl error:", err);
        return res.status(500).json({ message: "Could not generate document access URL." });
    }
});

// ── POST /api/doctor/enrollment ───────────────────────────────────────────────
router.post("/enrollment", verifyDoctorToken, async (req, res) => {
    try {
        const { doctorId, ...enrollmentDataRaw } = req.body;
        // Only wizard-data fields may come from the client — admin-controlled
        // fields like approvalStatus/verified/pendingRequestType must only ever
        // be set by this route's own logic below, never by the request body.
        const enrollmentData = pickAllowedStepFields(enrollmentDataRaw, ENROLLMENT_FIELD_ALLOWLIST);
        const referralError = normalizeReferral(enrollmentData);
        if (referralError) return res.status(400).json({ message: referralError });
        // hasProfilePhoto is derived, not client-trusted — same pattern used in
        // adminController.js — so it can't be spoofed independently of profilePhoto.
        enrollmentData.hasProfilePhoto = !!enrollmentData.profilePhoto;
        normalizeV2Fields(enrollmentData);
        if (!doctorId) return res.status(400).json({ message: "Doctor ID required" });
        if (req.user.id !== doctorId) {
            return res.status(403).json({ message: "Access denied." });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) return res.status(404).json({ message: "Doctor not found" });

        let enrollment = await Enrollment.findOne({ doctorId });
        let responseMessage = "Enrollment submitted successfully";

        // Admin notification is for a real submission only: a first final submit, or a
        // rejected doctor resubmitting. Approved doctors' edits (profile_update) and
        // re-saves of an already-pending application are not new submissions.
        const wasRejectedBefore = enrollment?.approvalStatus === "rejected";
        const notifyAsSubmission =
            !enrollment || (enrollment.approvalStatus !== "approved" && (!enrollment.formCompleted || wasRejectedBefore));
        // Set below only when an approved doctor's edit actually staged changes.
        let notifyAsProfileUpdate = false;
        const resubmittedFrom = wasRejectedBefore ? (enrollment.updatedAt ? new Date(enrollment.updatedAt).getTime() : 0) : null;

        // Wizard v2: identity + licence must be complete. Approved doctors' edits are
        // staged below exactly as before, so they are not re-validated here.
        const isApproved = enrollment?.approvalStatus === "approved";
        const isV2 = !isApproved && (req.body.onboardingVersion === 2 || enrollment?.onboardingVersion === 2);
        const saved = enrollment ? enrollment.toObject() : {};
        const documentErrors = resolveDocumentFields(enrollmentData, { doctorId, stored: saved });
        // Every doctor who is not yet approved needs both mandatory steps, whatever the request says.
        if (!isApproved) {
            const merged = { ...(enrollment ? enrollment.toObject() : {}), ...enrollmentData };
            const missing = ["identity", "licence"].flatMap((name) =>
                missingFields(name, merged).map((field) => ({ field, label: REQUIRED_FIELDS[name][field] })),
            );
            if (missing.length) {
                return res.status(400).json({
                    message: `Please complete: ${missing.map((m) => m.label).join(", ")}.`,
                    missing: missing.map((m) => m.field),
                });
            }
            if (typeof enrollmentData.zip !== "string") enrollmentData.zip = merged.zip;
        }
        if (isV2 && enrollment) keepOldLicenceNumber(enrollment, enrollmentData);

        // Format rules: everything sent, except that an approved doctor is only checked on what
        // they changed, so older data in untouched fields never blocks an edit.
        const toCheck = isApproved
            ? Object.fromEntries(buildPendingProfileChanges(enrollment, enrollmentData)
                .map(({ field }) => [field, enrollmentData[field]]))
            : enrollmentData;
        // A fee is judged with the currency sent alongside it, even when only the fee changed.
        if (isApproved && "consultantFees" in toCheck && enrollmentData.feeCurrency) toCheck.feeCurrency = enrollmentData.feeCurrency;
        // A new payment method is judged together with the account details it will be used with.
        if (isApproved && "payoutMethod" in toCheck && !("accountNumber" in toCheck)) {
            toCheck.accountNumber = "accountNumber" in enrollmentData ? enrollmentData.accountNumber : saved.accountNumber;
        }
        const invalid = invalidFields(documentErrors, {
            ...validateEnrollmentFields(toCheck, { stored: saved }).errors,
            ...(isApproved ? {} : payoutErrors(saved, enrollmentData)),
        });
        if (invalid) return res.status(400).json(invalid);

        // ZIP / Postal Code is a mandatory enrollment field. Enforce it on the
        // initial submission and on resubmission after rejection (mirrors
        // validateS1() on the frontend). Approved doctors' profile edits are
        // staged through the diff flow below and keep their existing value, so
        // they are intentionally excluded here — this guard never touches the
        // autosave, progress, or admin-approval paths.
        if (!enrollment || enrollment.approvalStatus !== "approved") {
            const submittedZip =
                typeof enrollmentData.zip === "string" ? enrollmentData.zip.trim() : "";
            if (!submittedZip) {
                return res.status(400).json({ message: "ZIP / Postal Code is required." });
            }
            enrollmentData.zip = submittedZip;
        }

        if (enrollment) {
            const wasApproved = enrollment.approvalStatus === "approved";
            const wasRejected = enrollment.approvalStatus === "rejected";
            const pendingProfileChanges = wasApproved
                ? buildPendingProfileChanges(enrollment, enrollmentData)
                : [];
            const profileUpdateSnapshot = pendingProfileChanges.reduce((snapshot, change) => {
                snapshot[change.field] = change.previousValue;
                return snapshot;
            }, {});

            if (wasApproved && pendingProfileChanges.length === 0) {
                return res.status(200).json({
                    message: "No profile changes detected.",
                    enrollment,
                });
            }

            // New enrollments and resubmissions after rejection update the live
            // record immediately and go back through full admin review. Approved
            // doctors' profile edits are staged below and applied only after admin
            // approval — their live profile must stay "approved" while pending.
            if (!wasApproved) {
                enrollment.set(enrollmentData);
                for (const field of STEP_ARRAY_OR_MIXED_FIELDS) {
                    if (Object.prototype.hasOwnProperty.call(enrollmentData, field)) {
                        enrollment.markModified(field);
                    }
                }
            }
            enrollment.formCompleted = true;
            enrollment.completedSteps = 5;
            enrollment.currentStep = 5;
            enrollment.currentStepLabel = STEP_LABELS[4];
            // Submission dates: first submission is kept; approved doctors' edits do not touch them.
            if (!wasApproved) {
                const submittedNow = new Date();
                if (!enrollment.submittedAt) enrollment.submittedAt = submittedNow;
                enrollment.lastSubmittedAt = submittedNow;
            }
            if (wasApproved) {
                enrollment.approvalStatus = "approved";
                enrollment.verified = true;
                enrollment.pendingRequestType = "profile_update";
                enrollment.profileUpdateRequestedAt = new Date();
                enrollment.profileUpdateReviewedAt = undefined;
                enrollment.profileUpdateRequestStatus = "pending";
                enrollment.pendingProfileChanges = pendingProfileChanges;
                enrollment.profileUpdateSnapshot = profileUpdateSnapshot;
                enrollment.markModified("pendingProfileChanges");
                enrollment.markModified("profileUpdateSnapshot");
                responseMessage = "Update request submitted and pending admin approval.";
                notifyAsProfileUpdate = true;
            } else if (wasRejected) {
                // A rejected doctor resubmitting must go back through full review —
                // never silently flip straight to "approved".
                enrollment.approvalStatus = "pending";
                enrollment.verified = false;
                enrollment.pendingRequestType = "new_enrollment";
                enrollment.profileUpdateRequestedAt = undefined;
                enrollment.profileUpdateReviewedAt = undefined;
                enrollment.profileUpdateRequestStatus = "none";
                enrollment.pendingProfileChanges = [];
                enrollment.profileUpdateSnapshot = undefined;
                enrollment.markModified("pendingProfileChanges");
                enrollment.markModified("profileUpdateSnapshot");
                responseMessage = "Application resubmitted and pending admin review.";
            } else {
                enrollment.pendingRequestType = enrollment.pendingRequestType || "new_enrollment";
            }
            enrollment.profileDeleteRequestStatus = "none";
            enrollment.applicationStatus = deriveApplicationStatus(enrollment);
            if (isV2) applyV2Submission(enrollment);
            enrollment.updatedAt = new Date();
            await enrollment.save();
        } else {
            enrollment = new Enrollment({
                doctorId,
                ...enrollmentData,
                formCompleted: true,
                completedSteps: 5,
                currentStep: 5,
                currentStepLabel: STEP_LABELS[4],
                applicationStatus: "Pending",
                pendingRequestType: "new_enrollment",
                profileDeleteRequestStatus: "none",
                submittedAt: new Date(),
                lastSubmittedAt: new Date(),
            });
            if (isV2) applyV2Submission(enrollment);
            await enrollment.save();
        }

        await Doctor.findByIdAndUpdate(doctorId, { isEnrolled: enrollment.approvalStatus === "approved" });

        res.status(201).json({ message: responseMessage, enrollment });
        // In-app admin notification, after the response: never throws, deduplicated per submission.
        if (notifyAsSubmission) void notifyAdminEnrollmentSubmitted({ enrollment, doctor, resubmittedFrom });
        // Same for an approved doctor's staged profile edit: deduplicated per update.
        if (notifyAsProfileUpdate) void notifyAdminDoctorProfileUpdated({ enrollment, doctor });
    } catch (err) {
        console.error(err);
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: "Some of the details are not valid. Please check them and try again." });
        }
        res.status(500).json({ message: "Server error" });
    }
});

// ── PATCH /api/doctor/enrollment/:doctorId/consultation-fee ──────────────────

router.patch("/enrollment/progress", verifyDoctorToken, async (req, res) => {
    try {
        const { doctorId, completedSteps, currentStep } = req.body;
        if (!doctorId) return res.status(400).json({ message: "Doctor ID required" });
        if (req.user.id !== doctorId) return res.status(403).json({ message: "Access denied." });

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) return res.status(404).json({ message: "Doctor not found" });

        let enrollment = await Enrollment.findOne({ doctorId });
        if (!enrollment) {
            const nameParts = doctor.name.trim().split(/\s+/);
            enrollment = new Enrollment({
                doctorId,
                firstName: nameParts[0] || "",
                surname: nameParts.slice(1).join(" ") || "",
                email: doctor.email,
                approvalStatus: "pending",
                formCompleted: false,
                pendingRequestType: "new_enrollment",
            });
        }

        applyProgress(enrollment, completedSteps, currentStep);
        enrollment.updatedAt = new Date();
        await enrollment.save();

        return res.json({
            message: "Progress saved",
            enrollment: {
                completedSteps: enrollment.completedSteps,
                currentStep: enrollment.currentStep,
                currentStepLabel: enrollment.currentStepLabel,
                applicationStatus: enrollment.applicationStatus,
            },
        });
    } catch (err) {
        console.error("update enrollment progress error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// Fields each wizard step is allowed to write. Mirrors buildStepPayload()
// on the frontend. An explicit allow-list (rather than trusting req.body.data
// wholesale) stops a doctor from smuggling protected fields — e.g.
// approvalStatus, verified, doctorId — into a step-save call.
const STEP_FIELD_ALLOWLIST = {
    1: [
        "firstName", "surname", "countryCode", "phoneNumber", "gender",
        "dob", "country", "state", "city", "zip", "address", "languagesKnown",
        "profilePhoto", "referralSource", "referralSourceOther",
    ],
    2: [
        "specialization", "subSpecialization", "qualification", "experience",
        "medicalSchool", "registrationYear", "medicalCouncilName",
        "medicalRegistrationNumber", "medicalLicense", "consultationMode",
        "consultantFees", "feeCurrency", "clinicName", "clinicAddress",
        "aboutDoctor", "licensedStates", "internationalLicenses", "idProof",
        "degreeFile", "medicalLicenseFile", "malpracticeInsuranceFile",
    ],
    3: ["availability", "timezone"],
    4: [
        "accountHolderName", "payoutEmail", "payoutFrequency", "bankName",
        "accountNumber", "ifscCode", "paypalId", "payoutMethod",
    ],
};
// Array / Mixed-type schema fields need markModified() after .set(), since
// Mongoose doesn't always detect in-place changes to these on its own.
const STEP_ARRAY_OR_MIXED_FIELDS = new Set([
    "languagesKnown", "licensedStates", "internationalLicenses", "availability",
]);

// Union of every step's allowed fields — used by POST /enrollment (full
// wizard submit), which receives all steps' data in one payload instead of
// one step at a time. Deriving from STEP_FIELD_ALLOWLIST instead of
// duplicating the field list prevents the two from drifting apart.
const ENROLLMENT_FIELD_ALLOWLIST = Array.from(
    new Set([...Object.values(STEP_FIELD_ALLOWLIST), ...Object.values(NAMED_STEP_ALLOWLIST)].flat())
);

// An unset select arrives as "", which the enum would reject.
function normalizeV2Fields(data) {
    if (data.feeInputMode === "" || data.feeInputMode === null) delete data.feeInputMode;
}

// The v2 wizard copies the registration number into medicalLicense. A v1 record can
// hold a different licence number there (US: NPI + licence), so that one is kept.
function keepOldLicenceNumber(enrollment, data) {
    const license = String(enrollment.medicalLicense || "").trim();
    const number = String(enrollment.medicalRegistrationNumber || "").trim();
    if (license && license !== number) delete data.medicalLicense;
}

function applyV2Submission(enrollment) {
    enrollment.onboardingVersion = 2;
    const filled = {
        professional: [enrollment.specialization, enrollment.qualification, enrollment.experience, enrollment.aboutDoctor],
        availability: [enrollment.consultantFees, enrollment.availableDaysText, enrollment.availableHoursText],
        payout: [enrollment.accountHolderName, enrollment.payoutMethod, enrollment.bankName, enrollment.accountNumber],
    };
    enrollment.stepsDone.identity = true;
    enrollment.stepsDone.licence = true;
    for (const [name, values] of Object.entries(filled)) {
        if (values.some(isPresent)) enrollment.stepsDone[name] = true;
    }
    enrollment.completedSteps = countStepsDone(enrollment.stepsDone);
    enrollment.currentStep = 5;
    enrollment.currentStepLabel = "Submitted";
}

function pickAllowedStepFields(data, allowedKeys) {
    const out = {};
    if (!data || typeof data !== "object") return out;
    for (const key of allowedKeys) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
            out[key] = data[key];
        }
    }
    return out;
}

// "How did you hear about us?" (wizard step 1). Normalises the two referral keys
// in place when present: empty → null, anything outside the list is rejected,
// and the free text is kept (trimmed, max 100) only for "others".
// Returns an error message, or null when fine. Keys that are absent are left alone.
const REFERRAL_SOURCES = ["indeed", "facebook", "instagram", "linkedin", "ai", "google", "others", "referral", "online_search", "social_media", "colleague"];
function normalizeReferral(data) {
    if (Object.prototype.hasOwnProperty.call(data, "referralSource")) {
        const raw = data.referralSource;
        if (raw === "" || raw === null || raw === undefined) {
            data.referralSource = null;
        } else if (typeof raw !== "string" || !REFERRAL_SOURCES.includes(raw.trim().toLowerCase())) {
            return "Invalid value for how you heard about us.";
        } else {
            data.referralSource = raw.trim().toLowerCase();
        }
        if (data.referralSource !== "others") data.referralSourceOther = "";
    }
    if (Object.prototype.hasOwnProperty.call(data, "referralSourceOther")) {
        const other = data.referralSourceOther;
        data.referralSourceOther = typeof other === "string" ? other.trim().slice(0, 100) : "";
    }
    return null;
}

// ── PATCH /api/doctor/enrollment/step ─────────────────────────────────────────
// Autosave: persists ONE wizard step's field data immediately (on "Save" or
// on Continue), separate from /enrollment/progress above which only tracks
// *which* step the doctor is on. Upserts the Enrollment record so data shows
// up on the admin dashboard right away, even if the doctor never reaches the
// final submit.
router.patch("/enrollment/step", verifyDoctorToken, async (req, res) => {
    try {
        const { doctorId, step, data, final } = req.body;
        if (!doctorId) return res.status(400).json({ message: "Doctor ID required" });
        if (req.user.id !== doctorId) return res.status(403).json({ message: "Access denied." });

        // v2 sends a step name; older open tabs still send 1-4.
        const stepName = typeof step === "string" && STEP_NAMES.includes(step) ? step : null;
        const stepNum = stepName ? null : Number(step);
        if (!stepName && (!Number.isInteger(stepNum) || stepNum < 1 || stepNum > 4)) {
            return res.status(400).json({ message: `step must be one of ${STEP_NAMES.join(", ")} (or 1 to 4).` });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) return res.status(404).json({ message: "Doctor not found" });

        let enrollment = await Enrollment.findOne({ doctorId });
        if (!enrollment) {
            // Shouldn't normally happen — register/login already auto-create a
            // minimal Enrollment — but handled defensively in case this route is
            // ever hit first.
            const nameParts = doctor.name.trim().split(/\s+/);
            enrollment = new Enrollment({
                doctorId,
                firstName: nameParts[0] || "",
                surname: nameParts.slice(1).join(" ") || "",
                email: doctor.email,
                approvalStatus: "pending",
                formCompleted: false,
                pendingRequestType: "new_enrollment",
            });
        }

        // An approved/rejected doctor editing via the wizard shouldn't have
        // their live, admin-approved profile silently overwritten field-by-field
        // on every autosave — that path already goes through POST /enrollment,
        // which stages changes for admin review. Autosave here is only for the
        // initial onboarding draft, so skip writing step data once a decision
        // has already been made.
        if (enrollment.approvalStatus === "approved" || enrollment.approvalStatus === "rejected") {
            return res.status(200).json({
                message: "Profile already decided — use the edit/resubmit flow to change it.",
                enrollment,
            });
        }

        const safeData = pickAllowedStepFields(data, stepName ? NAMED_STEP_ALLOWLIST[stepName] : STEP_FIELD_ALLOWLIST[stepNum]);
        normalizeV2Fields(safeData);
        if (stepName) {
            keepOldLicenceNumber(enrollment, safeData);
            if (Object.prototype.hasOwnProperty.call(safeData, "profilePhoto")) {
                safeData.hasProfilePhoto = !!safeData.profilePhoto;
            }
        }
        const referralError = normalizeReferral(safeData);
        if (referralError) return res.status(400).json({ message: referralError });
        const saved = enrollment.toObject();
        const documentErrors = resolveDocumentFields(safeData, { doctorId, stored: saved });
        // "Save" and "Continue" send final: true and need a complete payout; autosave saves field by field.
        const invalid = invalidFields(documentErrors, {
            ...validateEnrollmentFields(safeData, { partial: true, stored: saved }).errors,
            ...(final === true && stepName === "payout" ? payoutErrors(saved, safeData) : {}),
        });
        if (invalid) return res.status(400).json(invalid);
        enrollment.set(safeData);
        for (const key of Object.keys(safeData)) {
            if (STEP_ARRAY_OR_MIXED_FIELDS.has(key)) enrollment.markModified(key);
        }
        if (stepName) {
            enrollment.onboardingVersion = 2;
            enrollment.stepsDone[stepName] = isStepDone(stepName, enrollment);
            // A change (such as a new country) can leave a mandatory step incomplete again.
            for (const name of ["identity", "licence"]) {
                if (enrollment.stepsDone[name] && missingFields(name, enrollment).length) enrollment.stepsDone[name] = false;
            }
            enrollment.completedSteps = countStepsDone(enrollment.stepsDone);
            enrollment.currentStep = STEP_NAMES.indexOf(stepName) + 1;
            enrollment.currentStepLabel = enrollment.formCompleted ? "Submitted" : STEP_LABELS_V2[enrollment.currentStep - 1];
        }
        enrollment.updatedAt = new Date();
        await enrollment.save();

        return res.status(200).json({ message: "Step saved", enrollment });
    } catch (err) {
        console.error("saveEnrollmentStep error:", err);
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: "Some of the details are not valid. Please check them and try again." });
        }
        return res.status(500).json({ message: "Server error." });
    }
});

router.post("/profile-delete-request", verifyDoctorToken, async (req, res) => {
    try {
        const doctorId = req.user.id;
        const { reason } = req.body || {};

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) return res.status(404).json({ message: "Doctor not found." });

        const enrollment = await Enrollment.findOne({ doctorId });
        if (!enrollment) return res.status(404).json({ message: "Enrollment not found." });

        if (enrollment.profileDeleteRequestStatus === "pending") {
            return res.status(400).json({ message: "A delete request is already pending admin approval." });
        }

        enrollment.profileDeleteReason = String(reason || "").trim();
        enrollment.profileDeleteRequestedAt = new Date();
        enrollment.profileDeleteRejectedAt = undefined;
        enrollment.profileDeleteApprovedAt = undefined;
        enrollment.profileDeleteRequestStatus = "pending";
        enrollment.pendingRequestType = "profile_delete";
        enrollment.applicationStatus = "Pending";
        enrollment.updatedAt = new Date();
        await enrollment.save();

        res.status(201).json({
            message: "Profile delete request sent to admin for approval.",
            enrollment,
        });
        // In-app admin notification, after the response: never throws, deduplicated per request.
        void notifyAdminDoctorDeletionRequested({ enrollment, doctor });
        return;
    } catch (err) {
        console.error("profile delete request error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

router.patch("/enrollment/:doctorId/consultation-fee", verifyDoctorToken, async (req, res) => {
    try {
        if (req.user.id !== req.params.doctorId) {
            return res.status(403).json({ message: "Access denied." });
        }
        const { consultantFees } = req.body;
        const fee = Number(consultantFees);
        if (isNaN(fee) || fee < 0)
            return res.status(400).json({ message: "Invalid fee amount." });
        const current = await Enrollment.findOne({ doctorId: req.params.doctorId }).select("feeCurrency").lean();
        if (fee > 0 && !isValidFee(fee, current?.feeCurrency))
            return res.status(400).json({ message: MESSAGES.fee });

        const enrollment = await Enrollment.findOneAndUpdate(
            { doctorId: req.params.doctorId },
            { consultantFees: fee, updatedAt: new Date() },
            { returnDocument: 'after' }
        );
        if (!enrollment)
            return res.status(404).json({ message: "Enrollment not found." });

        return res.json({ message: "Consultation fee updated.", consultantFees: enrollment.consultantFees });
    } catch (err) {
        console.error("update consultation fee error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// ── GET /api/doctor/profile/:doctorId (lookup by 5-digit doctorId) ───────────
router.get("/profile/:doctorId", async (req, res) => {
    try {
        const numericId = parseInt(req.params.doctorId, 10);
        if (isNaN(numericId) || numericId < 10000 || numericId > 99999) {
            return res.status(400).json({ message: "Invalid doctor ID" });
        }

        const doctorDoc = await Doctor.findOne({ doctorId: numericId });
        if (!doctorDoc) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const enrollment = await Enrollment.findOne({ doctorId: doctorDoc._id })
            .populate("doctorId", "name email doctorId")
            .lean();

        if (!enrollment || enrollment.approvalStatus !== "approved") {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const e = enrollment;
        let doctorPayload = {
            id: e._id,
            doctorId: e.doctorId?.doctorId,
            mongoId: e.doctorId?._id,
            name: `${e.firstName || ""} ${e.surname || ""}`.trim() || e.doctorId?.name || "Unknown",
            email: e.email || e.doctorId?.email || "",
            specialty: e.specialization || "",
            subSpecialty: e.subSpecialization || "",
            degree: e.qualification || "",
            experience: e.experience || 0,
            price: e.consultantFees || 0,
            feeCurrency: e.feeCurrency || "USD",
            city: e.city || "",
            state: e.state || "",
            country: e.country || "",
            location: [e.city, e.state].filter(Boolean).join(", "),
            languages: e.languagesKnown || [],
            gender: e.gender || "",
            about: e.aboutDoctor || "",
            verified: e.verified || false,
            rating: 4.8,
            medicalSchool: e.medicalSchool || "",
            registrationYear: e.registrationYear || "",
            clinicName: e.clinicName || "",
            clinicAddress: e.clinicAddress || "",
            consultationMode: e.consultationMode || "",
            medicalRegistrationNumber: e.medicalRegistrationNumber || "",
            medicalCouncilName: e.medicalCouncilName || "",
            availability: e.availability || null,
            timezone: e.timezone || "",
        };

        if (!(await isPrivilegedAdminRequest(req))) {
            doctorPayload = stripAdminOnlyFields(doctorPayload);
        }

        return res.json(doctorPayload);
    } catch (err) {
        console.error("getDoctorByNumericId error:", err);
        return res.status(500).json({ message: "Server error" });
    }
});

// ── Clinic listing ("List your clinic") ──────────────────────────────────────
// One listing per clinic per doctor: a second listing with the same clinic name (any case or spacing)
// is refused with 409 and the id of the existing one, which the doctor can edit instead.
// What the doctor may see of a listing: never the admin's internal note.
const DOCTOR_LISTING_FIELDS = "-internalNote -statusUpdatedBy -clinicNameKey";

async function ownDuplicateListing(doctorId, key, exceptId) {
    const notThis = exceptId ? { _id: { $ne: exceptId } } : {};
    const keyed = await ClinicListing.findOne({ submittedByDoctorId: doctorId, clinicNameKey: key, ...notThis }).select("_id").lean();
    if (keyed) return keyed._id;
    // Older listings were saved without the key.
    const older = await ClinicListing.find({ submittedByDoctorId: doctorId, clinicNameKey: { $exists: false }, ...notThis }).select("clinicName").lean();
    return older.find((l) => clinicNameKey(l.clinicName) === key)?._id || null;
}
const duplicateReply = (res, existingId) =>
    res.status(409).json({ message: CLINIC_MESSAGES.duplicate, code: "DUPLICATE_CLINIC", existingId: String(existingId) });
const invalidReply = (res, errors) =>
    res.status(400).json({ message: "Please correct the highlighted fields.", errors });

router.post("/clinic-listing", verifyDoctorToken, contactLimiter, async (req, res) => {
    try {
        const { data, errors } = validateClinicListing(req.body);
        if (Object.keys(errors).length) return invalidReply(res, errors);
        const existing = await ownDuplicateListing(req.user.id, data.clinicNameKey);
        if (existing) return duplicateReply(res, existing);
        const created = await ClinicListing.create({ ...data, submittedByDoctorId: req.user.id });
        const listing = await ClinicListing.findById(created._id).select(DOCTOR_LISTING_FIELDS).lean();
        return res.status(201).json({ message: "Clinic listing submitted.", listing });
    } catch (err) {
        // Two submits at the same moment: the unique index lets only one through.
        if (err?.code === 11000) {
            const existing = await ownDuplicateListing(req.user.id, clinicNameKey(req.body?.clinicName)).catch(() => null);
            return duplicateReply(res, existing || "");
        }
        console.error("createClinicListing error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// The doctor's latest listing (the form opens it for editing).
router.get("/clinic-listing", verifyDoctorToken, async (req, res) => {
    try {
        const listing = await ClinicListing.findOne({ submittedByDoctorId: req.user.id }).sort({ createdAt: -1 }).select(DOCTOR_LISTING_FIELDS).lean();
        return res.json({ listing });
    } catch (err) {
        console.error("getClinicListing error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// One of the doctor's own listings. Someone else's answers 404, like a missing one.
router.get("/clinic-listing/:id", verifyDoctorToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Listing not found." });
        const listing = await ClinicListing.findOne({ _id: req.params.id, submittedByDoctorId: req.user.id }).select(DOCTOR_LISTING_FIELDS).lean();
        if (!listing) return res.status(404).json({ message: "Listing not found." });
        return res.json({ listing });
    } catch (err) {
        console.error("getClinicListingById error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// Edit one of the doctor's own listings. The admin status and note are kept.
router.put("/clinic-listing/:id", verifyDoctorToken, contactLimiter, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Listing not found." });
        const listing = await ClinicListing.findOne({ _id: req.params.id, submittedByDoctorId: req.user.id });
        if (!listing) return res.status(404).json({ message: "Listing not found." });
        const { data, errors } = validateClinicListing(req.body);
        if (Object.keys(errors).length) return invalidReply(res, errors);
        const existing = await ownDuplicateListing(req.user.id, data.clinicNameKey, listing._id);
        if (existing) return duplicateReply(res, existing);
        listing.set({ ...data, doctorUpdatedAt: new Date() });
        await listing.save();
        const saved = await ClinicListing.findById(listing._id).select(DOCTOR_LISTING_FIELDS).lean();
        return res.json({ message: "Clinic listing updated.", listing: saved });
    } catch (err) {
        if (err?.code === 11000) return duplicateReply(res, "");
        console.error("updateClinicListing error:", err);
        return res.status(500).json({ message: "Server error." });
    }
});

// ── GET /api/doctor/approved ──────────────────────────────────────────────────
router.get("/approved", async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ approvalStatus: "approved" })
            .populate("doctorId", "name email doctorId")
            .lean();

        let doctors = enrollments.map((e) => ({
            id: e._id,
            doctorId: e.doctorId?.doctorId,
            mongoId: e.doctorId?._id,
            name: `Dr. ${e.firstName || ""} ${e.surname || ""}`.trim(),
            // Same sources as the admin "Our Doctors" page. Admin-only (stripped below for everyone else).
            email: e.email || e.doctorId?.email || "",
            countryCode: e.countryCode || "",
            phoneNumber: e.phoneNumber || "",
            degree: e.qualification || "",
            specialty: e.specialization || "",
            subSpecialty: e.subSpecialization || "",
            languages: e.languagesKnown || [],
            city: e.city || "",
            state: e.state || "",
            country: e.country || "",
            location: [e.city, e.state, e.country].filter(Boolean).join(", "),
            about: e.aboutDoctor || "",
            internationalLicenses: e.internationalLicenses || [],
            medicalRegistrationNumber: e.medicalRegistrationNumber || "",
            medicalCouncilName: e.medicalCouncilName || "",
            price: e.consultantFees || 0,
            feeCurrency: e.feeCurrency || "USD",
            experience: e.experience || 0,
            gender: e.gender || "",
            rating: 0,
            initials: `${(e.firstName || " ")[0]}${(e.surname || " ")[0]}`.toUpperCase(),
            color: "#2563eb",
            source: "enrollment",
        }));

        if (!(await isPrivilegedAdminRequest(req))) {
            doctors = doctors.map((d) => stripAdminOnlyFields(d, APPROVED_LIST_ADMIN_ONLY_FIELDS));
        }

        return res.json(doctors);
    } catch (err) {
        console.error("approved doctors error:", err);
        return res.status(500).json({ message: "Server error" });
    }
});

// ── GET /api/doctor/:id ───────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
    try {
        const enrollment = await Enrollment.findById(req.params.id)
            .populate("doctorId", "name email doctorId")
            .lean();

        if (!enrollment || enrollment.approvalStatus !== "approved") {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const e = enrollment;
        let doctorPayload = {
            id: e._id,
            doctorId: e.doctorId?.doctorId,
            mongoId: e.doctorId?._id,
            name: `${e.firstName || ""} ${e.surname || ""}`.trim() || e.doctorId?.name || "Unknown",
            email: e.email || e.doctorId?.email || "",
            specialty: e.specialization || "",
            subSpecialty: e.subSpecialization || "",
            degree: e.qualification || "",
            experience: e.experience || 0,
            price: e.consultantFees || 0,
            feeCurrency: e.feeCurrency || "USD",
            city: e.city || "",
            state: e.state || "",
            country: e.country || "",
            location: [e.city, e.state].filter(Boolean).join(", "),
            languages: e.languagesKnown || [],
            gender: e.gender || "",
            about: e.aboutDoctor || "",
            verified: e.verified || false,
            rating: 4.8,
            medicalSchool: e.medicalSchool || "",
            registrationYear: e.registrationYear || "",
            clinicName: e.clinicName || "",
            clinicAddress: e.clinicAddress || "",
            consultationMode: e.consultationMode || "",
            medicalRegistrationNumber: e.medicalRegistrationNumber || "",
            medicalCouncilName: e.medicalCouncilName || "",
            availability: e.availability || null,
            timezone: e.timezone || "",
        };

        if (!(await isPrivilegedAdminRequest(req))) {
            doctorPayload = stripAdminOnlyFields(doctorPayload);
        }

        return res.json(doctorPayload);
    } catch (err) {
        console.error("getDoctorById error:", err);
        if (err.name === "CastError") {
            return res.status(404).json({ message: "Doctor not found" });
        }
        return res.status(500).json({ message: "Server error" });
    }
});

// ── POST /api/doctor/toggle-online ────────────────────────────────────────────
router.post("/toggle-online", verifyDoctorToken, async (req, res) => {
    try {
        const { doctorId } = req.body;

        if (!doctorId) {
            return res.status(400).json({ message: "Doctor ID required" });
        }

        // Verify the doctor can only toggle their own status
        if (req.user.id !== doctorId) {
            return res.status(403).json({ message: "Access denied." });
        }

        const enrollment = await Enrollment.findOne({ doctorId });
        if (!enrollment) {
            return res.status(404).json({ message: "Enrollment not found" });
        }

        // Toggle the online status
        enrollment.isOnline = !enrollment.isOnline;
        enrollment.lastOnlineAt = enrollment.isOnline ? new Date() : enrollment.lastOnlineAt;
        await enrollment.save();

        res.status(200).json({
            message: `Doctor is now ${enrollment.isOnline ? "online" : "offline"}`,
            isOnline: enrollment.isOnline,
            lastOnlineAt: enrollment.lastOnlineAt,
        });
    } catch (err) {
        console.error("toggleOnlineStatus error:", err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

module.exports = router;
