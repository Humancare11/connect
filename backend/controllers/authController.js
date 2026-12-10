// controllers/authController.js
const bcrypt     = require("bcryptjs");
const jwt        = require("jsonwebtoken");
const User       = require("../models/User");
const Doctor     = require("../models/Doctor");
const { generatePatientId } = require("../utils/idSequence");
const Enrollment = require("../models/Enrollment");
const Consent    = require("../models/Consent");
const { createAndSendOTP, verifyOTPCode, padToMinDuration } = require("../utils/otpUtils");
const Session    = require("../models/Session");
const {
  COOKIE_OPTS,
  REFRESH_COOKIE_OPTS,
  REFRESH_COOKIE_BY_ROLE,
  ACCESS_COOKIE_BY_ROLE,
  issueAuthCookies,
  clearAuthCookies,
  signAccessToken,
  signRefreshToken,
  INACTIVITY_TIMEOUT_MS,
  REFRESH_TOKEN_MS,
} = require("../middleware/verifyToken");
const { recordActivity, getIp }                 = require("../utils/activityLogger");
const { assertPasswordAllowed, rememberPassword, validatePasswordStrength } = require("../utils/passwordPolicy");
const { revokeSession, revokeUserSessions } = require("../utils/tokenRevocation");
const { recordFailedLogin, recordSecurityEvent } = require("../utils/securityMonitor");
const { validateMobile } = require("../utils/mobileValidation");
// Note: IP-based location detection (utils/geoIp.js) is intentionally not used
// here. Country/State/City now come only from what the user submits (see
// validateSignupLocation below). geoIp.js and the DB-IP database are left in
// place, still loaded at startup via initGeoIp() in server.js, for possible
// future reuse — just not called from signup.
const { detectRegistrationClient } = require("../utils/clientInfo");
const { sendAccountDeletionEmail } = require("../utils/accountDeletionEmail");
const deletionHistory = require("../utils/accountDeletionHistory");
const adminNotifications = require("../utils/adminNotifications");
const { shouldSkipSignupLocation } = require("../utils/legacyAppBypass");
const { Country, State } = require("country-state-city");
const { recordCountryChange } = require("../utils/countryChangeLog");
const { getClientIp } = require("../utils/clientIp");

const CONSENT_POLICY_VERSION = "privacy-hipaa-v1";
const passwordError = (res, result) => res.status(400).json({ msg: result.errors.join(" ") });
const { validateDob, isValidGender } = require("../utils/patientProfile");
const { notifyAdminsByEmailUserRegistered } = require("../utils/userRegistrationNotifications");
const { emitUserRegistered: emitAdminVoiceAlert } = require("../services/admin/adminAlertEvents");
const pendingRegistration = require("../utils/pendingRegistration");
const { isValidSignupEmail, createDoctorAccount } = require("../utils/doctorSignup");
const { isValidName, validateEnrollmentFields, MESSAGES: DOCTOR_MESSAGES } = require("../utils/doctorFieldRules");

// ── helpers ───────────────────────────────────────────

const safeUser = (user) => ({
  _id:             user._id,
  patientId:       user.patientId,
  name:            user.name,
  email:           user.email,
  role:            user.role,
  mobile:          user.mobile,
  dob:             user.dob,
  gender:          user.gender,
  country:         user.country,
  state:           user.state,
  city:            user.city,
  locationSource:  user.locationSource,
  specialty:       user.specialty,
  degree:          user.degree,
  experience:      user.experience,
  licenseNumber:   user.licenseNumber,
  hospital:        user.hospital,
  consultationFee: user.consultationFee,
  bio:             user.bio,
  phone:           user.phone,
  isVerified:      user.isVerified,
  rating:          user.rating,
  deletionRequestStatus: user.deletionRequestStatus,
  deletionRequestedAt: user.deletionRequestedAt,
  createdAt:       user.createdAt,
  // Only meaningful for role "partner"; null/undefined for everyone else.
  partner:         user.partner || null,
});

const buildTokenPayload = (user, session) => ({
  accessToken: signAccessToken(user, session._id),
  refreshToken: signRefreshToken(user, session._id),
});

const getGoogleProfile = async (accessToken) => {
  const infoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!infoRes.ok) {
    const err = new Error("Invalid Google token. Please try signing in again.");
    err.statusCode = 401;
    throw err;
  }

  const profile = await infoRes.json();
  const googleId = String(profile.sub || "").trim();
  const email = String(profile.email || "").trim().toLowerCase();
  const name = String(profile.name || email.split("@")[0] || "Google User").trim();

  if (!googleId || !email) {
    const err = new Error("Google account did not return a valid profile.");
    err.statusCode = 400;
    throw err;
  }

  if (profile.email_verified === false || profile.email_verified === "false") {
    const err = new Error("Please verify your Google email before signing in.");
    err.statusCode = 403;
    throw err;
  }

  // profileName: the name exactly as Google gave it ("" when none), unlike `name`, which falls back.
  return { googleId, email, name, profileName: String(profile.name || "").trim() };
};

const STEP_LABELS = ["Identity", "Professional", "Availability", "Payout", "Submitted"];

const ensureDoctorEnrollment = async (doctor) => {
  const existingEnrollment = await Enrollment.findOne({ doctorId: doctor._id });
  if (existingEnrollment) return existingEnrollment;

  const nameParts = (doctor.name || "").trim().split(/\s+/);
  return Enrollment.create({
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
};

// ════════════════════════════════════════════
//  1. SEND OTP — user registration
// ════════════════════════════════════════════
const sendRegisterOTP = async (req, res) => {
  try {
    const { email, password, mobile, privacyConsent, hipaaConsent, name } = req.body;
    if (!email || typeof email !== "string") return res.status(400).json({ msg: "Email is required." });
    if (password !== undefined) {
      const passwordCheck = validatePasswordStrength(password);
      if (!passwordCheck.valid) return passwordError(res, passwordCheck);
    }
    // Checked here too so nobody is emailed an OTP only to fail on mobile at register.
    let mobileValue = "";
    if (mobile !== undefined) {
      const mobileCheck = validateMobile(mobile);
      if (!mobileCheck.valid) return res.status(400).json({ msg: mobileCheck.msg });
      mobileValue = mobileCheck.value;
    }
    if (privacyConsent !== undefined || hipaaConsent !== undefined) {
      if (!hasAcceptedConsent(privacyConsent) || !hasAcceptedConsent(hipaaConsent)) {
        return res.status(400).json({ msg: "Terms, Privacy Policy, and HIPAA consent must be accepted to register." });
      }
    }

    const clean = email.toLowerCase().trim();
    const exists = await User.findOne({ email: clean });
    if (exists) return res.status(409).json({ msg: "This email is already registered. Please sign in." });

    // Admin "Incomplete Profiles": keep what was entered until the OTP is verified. Best-effort
    // (never throws). An invalid location is simply not kept; it never fails this request.
    // draftId: the browser's live draft of this form (validated in the helper), taken over here.
    const { country, state, city, draftId } = req.body;
    const pendingLocation = buildLocationUpdate({ country, state, city }, { country: "", state: "", city: "" });
    await pendingRegistration.savePendingEmailRegistration(req, {
      email: clean,
      name,
      mobile: mobileValue,
      draftId,
      ...(pendingLocation.error ? {} : pendingLocation.set),
    });

    await createAndSendOTP(clean, "register", "user", name);
    return res.json({ msg: "OTP sent to your email." });
  } catch (err) {
    console.error("sendRegisterOTP error:", err);
    const status = err.statusCode || 500;
    return res.status(status).json({
      msg: "Failed to send OTP. Please try again shortly.",
      ...(err.retryAfterMs != null && { retryAfterMs: err.retryAfterMs }),
    });
  }
};

// ════════════════════════════════════════════
//  2. USER REGISTER  (requires OTP)
// ════════════════════════════════════════════
const register = async (req, res) => {
  try {
    // dob / gender in the body are ignored: they're collected later on the
    // Profile page. country / state / city ARE required here — see
    // validateSignupLocation below.
    const { name, email, password, mobile, country, state, city, otp, privacyConsent, hipaaConsent } = req.body;

    if (!name || !email || !password || !otp || !mobile)
      return res.status(400).json({ msg: "Name, email, mobile number, password and OTP are required." });
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string")
      return res.status(400).json({ msg: "Name, email, mobile number, password and OTP are required." });

    const mobileCheck = validateMobile(mobile);
    if (!mobileCheck.valid) return res.status(400).json({ msg: mobileCheck.msg });

    const location = resolveSignupLocation(req, { country, state, city });
    if (location.error) return res.status(400).json({ msg: location.error });

    if (!hasAcceptedConsent(privacyConsent) || !hasAcceptedConsent(hipaaConsent))
      return res.status(400).json({ msg: "Terms, Privacy Policy, and HIPAA consent must be accepted to register." });

    const clean = email.toLowerCase().trim();

    const exists = await User.findOne({ email: clean });
    if (exists) return res.status(409).json({ msg: "Email already registered." });

    const passwordCheck = await assertPasswordAllowed({ userType: "user", password });
    if (!passwordCheck.valid) return passwordError(res, passwordCheck);

    const check = await verifyOTPCode(clean, otp, "register", "user");
    if (!check.valid) return res.status(400).json({ msg: check.msg });

    const ip = getIp(req);

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name, email: clean, password: hashed, role: "user",
      mobile: mobileCheck.value, ...location.set, registrationIp: ip,
      signupMethod: "email",
      ...detectRegistrationClient(req),
    });
    // The signup is complete: its Incomplete Profiles record is kept, marked completed. Best-effort.
    await pendingRegistration.markPendingRegistrationCompleted(clean, user._id);
    await rememberPassword({ userId: user._id, userType: "user", passwordHash: hashed });

    await recordConsent(req, user);

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "REGISTER",
      resource: "User",
      resourceId: user._id,
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: "user",
      details: { country: user.country, state: user.state, ...(location.skipped && { locationSkipped: true }) },
    });

    // After the account exists; never awaited and never throws, so signup is unaffected.
    void notifyAdminsByEmailUserRegistered({ user });
    emitAdminVoiceAlert({ user });
    return res.status(201).json({ msg: "Registration successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    // Two concurrent signups with the same email: the unique index wins.
    if (err?.code === 11000 && err?.keyPattern?.email) {
      return res.status(409).json({ msg: "Email already registered." });
    }
    console.error("register error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  3. USER LOGIN
// ════════════════════════════════════════════
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ msg: "Email and password are required." });

    const clean = email.toLowerCase().trim();
    const user  = await User.findOne({ email: clean });

    if (!user) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "User",
        userEmail: clean,
        success: false,
        details: { reason: "Email not found" },
      });
      await recordFailedLogin(req, { email: clean, portal: "patient" });
      return res.status(400).json({ msg: "Invalid email or password." });
    }

    if (user.accountDisabled) {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Disabled account login attempt",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "patient", disabledAt: user.disabledAt },
      });
      return res.status(403).json({ msg: "This account is disabled. Contact support." });
    }

    if (user.role === "doctor") {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "User",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Wrong portal — doctor using patient login" },
      });
      await recordSecurityEvent(req, {
        type: "privilege_escalation",
        severity: "high",
        title: "Doctor account used patient login portal",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "patient" },
      });
      return res.status(403).json({ msg: "Please use the Doctor Login page." });
    }
    if (["admin", "superadmin", "paymentadmin"].includes(user.role)) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "User",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Wrong portal — admin using patient login" },
      });
      await recordSecurityEvent(req, {
        type: "privilege_escalation",
        severity: "high",
        title: "Admin account used patient login portal",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "patient" },
      });
      return res.status(403).json({ msg: "Please use the Admin login." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "User",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Incorrect password" },
      });
      await recordFailedLogin(req, { email: clean, userId: user._id, userRole: user.role, portal: "patient" });
      return res.status(400).json({ msg: "Invalid email or password." });
    }

    if (user.role === "user" && !user.patientId) {
      try {
        const pid = await generatePatientId();
        await User.collection.updateOne({ _id: user._id }, { $set: { patientId: pid } });
        user.patientId = pid;
      } catch (idErr) {
        console.error("Failed to auto-assign patientId on login:", idErr.message);
      }
    }

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "LOGIN_SUCCESS",
      resource: "User",
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({ msg: "Login successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  4. DOCTOR REGISTER (legacy — kept for old clients)
// ════════════════════════════════════════════
const VERIFY_EMAIL_FIRST = "Please verify your email first. Request a verification code and try again.";
// What the old form collected, as enrollment fields. Values the current rules refuse are left for the wizard.
const legacyDoctorProfile = ({ specialty, degree, licenseNumber, bio }) => {
  const fields = { specialization: specialty, qualification: degree, medicalRegistrationNumber: licenseNumber, aboutDoctor: bio };
  const given = Object.fromEntries(Object.entries(fields).filter(([, value]) => typeof value === "string" && value.trim()));
  const { errors } = validateEnrollmentFields(given);
  return Object.fromEntries(Object.entries(given).filter(([field]) => !errors[field]).map(([field, value]) => [field, value.trim()]));
};

const doctorRegister = async (req, res) => {
  try {
    const { name, email, password, otp, specialty, degree, licenseNumber } = req.body || {};

    if (![name, email, password].every((value) => typeof value === "string" && value.trim()))
      return res.status(400).json({ msg: "Name, email and password are required." });
    if (!specialty)     return res.status(400).json({ msg: "Specialization is required." });
    if (!degree)        return res.status(400).json({ msg: "Degree / qualification is required." });
    if (!licenseNumber) return res.status(400).json({ msg: "Medical license number is required." });
    if (!isValidSignupEmail(email)) return res.status(400).json({ msg: "Enter a valid email." });
    if (!isValidName(name)) return res.status(400).json({ msg: DOCTOR_MESSAGES.name });
    const passwordCheck = await assertPasswordAllowed({ userType: "doctor", password });
    if (!passwordCheck.valid) return passwordError(res, passwordCheck);
    // The same code as the current signup: POST /api/doctor/send-register-otp.
    if (!["string", "number"].includes(typeof otp) || !String(otp).trim())
      return res.status(400).json({ msg: VERIFY_EMAIL_FIRST });

    const clean = email.toLowerCase().trim();
    const taken = (await User.exists({ email: clean })) || (await Doctor.exists({ email: clean }));
    if (taken) return res.status(400).json({ msg: "Email already registered." });

    const check = await verifyOTPCode(clean, otp, "register", "doctor");
    if (!check.valid) return res.status(400).json({ msg: check.msg });

    const { doctor, enrollment } = await createDoctorAccount({ name, email: clean, password, profile: legacyDoctorProfile(req.body) });
    res.status(201).json({ msg: "Doctor registration successful. Please login.", user: legacyDoctorUser(doctor) });
    // After the response: never throws, deduplicated per doctor.
    void adminNotifications.notifyAdminDoctorRegistered({ doctor, enrollment });
    return;
  } catch (err) {
    if (err?.code === 11000) return res.status(400).json({ msg: "Email already registered." });
    console.error("doctorRegister error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  5. DOCTOR LOGIN (legacy)
// ════════════════════════════════════════════
const legacyDoctorUser = (doctor) => safeUser({ ...doctor.toObject(), role: "doctor" });

const doctorLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    // Text only: an object here would reach the database as a query operator.
    if (typeof email !== "string" || typeof password !== "string" || !email || !password)
      return res.status(400).json({ msg: "Email and password are required." });

    const doctor = await User.findOne({ email });
    if (!doctor) {
      // Accounts made by the current signup (and by doctor-register above) are in the doctors collection.
      const account = await Doctor.findOne({ email: email.toLowerCase().trim() });
      if (account?.password && await account.comparePassword(password)) {
        if (account.accountDisabled) return res.status(403).json({ msg: "This account is disabled. Contact support." });
        await ensureDoctorEnrollment(account);
        await issueAuthCookies(res, { ...account.toObject(), role: "doctor" });
        return res.json({ msg: "Login successful.", user: legacyDoctorUser(account) });
      }
      await recordFailedLogin(req, { email, portal: "legacy-doctor" });
      return res.status(400).json({ msg: "Invalid email or password." });
    }

    if (doctor.role !== "doctor")
      return res.status(403).json({ msg: "This account is not registered as a doctor." });

    const match = await bcrypt.compare(password, doctor.password);
    if (!match) {
      await recordFailedLogin(req, { email, userId: doctor._id, userRole: doctor.role, portal: "legacy-doctor" });
      return res.status(400).json({ msg: "Invalid email or password." });
    }

    await issueAuthCookies(res, doctor);

    return res.json({
      msg: "Login successful.",
      user: safeUser(doctor),
    });
  } catch (err) {
    console.error("doctorLogin error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  6. ADMIN LOGIN
// ════════════════════════════════════════════
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "Email and password are required." });

    const clean = email.toLowerCase().trim();
    const user  = await User.findOne({ email: clean });

    if (!user || !["admin", "superadmin"].includes(user.role)) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "Admin",
        userEmail: clean,
        success: false,
        details: { reason: "Invalid admin credentials or not an admin" },
      });
      await recordFailedLogin(req, { email: clean, portal: "admin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    if (user.accountDisabled) {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Disabled admin login attempt",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "admin", disabledAt: user.disabledAt },
      });
      return res.status(403).json({ msg: "This account is disabled. Contact support." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "Admin",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Incorrect password" },
      });
      await recordFailedLogin(req, { email: clean, userId: user._id, userRole: user.role, portal: "admin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "LOGIN_SUCCESS",
      resource: "Admin",
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({ msg: "Login successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    console.error("adminLogin error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  7. UPDATE USER PROFILE
// ════════════════════════════════════════════
// const updateProfile = async (req, res) => {
//   try {
//     const { name, email, mobile, dob, gender, country } = req.body;
//     const userId = req.user.id;
//     if (!name || !email) return res.status(400).json({ msg: "Name and email are required." });

//     const existing = await User.findOne({ email, _id: { $ne: userId } });
//     if (existing) return res.status(400).json({ msg: "Email is already in use by another account." });

//     const updated = await User.findByIdAndUpdate(
//       userId,
//       { name, email, mobile: mobile || "", dob: dob || "", gender: gender || "", country: country || "" },
//       { new: true, runValidators: true }
//     );
//     if (!updated) return res.status(404).json({ msg: "User not found." });

//     await recordActivity(req, {
//       action: "PROFILE_UPDATE",
//       resource: "User",
//       resourceId: updated._id,
//       userId: updated._id,
//       userName: updated.name,
//       userEmail: updated.email,
//       userRole: updated.role,
//       details: { updatedFields: ["name", "email", "mobile", "dob", "gender", "country"] },
//     });

//     return res.json({ msg: "Profile updated successfully.", user: safeUser(updated) });
//   } catch (err) {
//     console.error("updateProfile error:", err);
//     return res.status(500).json({ msg: "Server error. Please try again." });
//   }
// };

// ── profile helpers ─────────────────────────────────────
const PROFILE_TEXT_MAX = 100;
const VALID_GENDERS = ["Male", "Female", "Other", ""];
const ALL_COUNTRIES = Country.getAllCountries();

const cleanStr = (value) => String(value ?? "").trim();
const findCountryRecord = (value) => {
  const q = cleanStr(value).toLowerCase();
  if (!q) return null;
  return ALL_COUNTRIES.find((c) => c.name.toLowerCase() === q || c.isoCode.toLowerCase() === q) || null;
};

// Validates the country / state / city fields of a profile update, or (called
// with an all-blank `current`) of a brand-new signup, and returns the $set
// fragment for them. Only fields that actually differ from `current` are
// validated — for an update that means a legacy free-text value the user
// didn't touch never blocks saving other fields; for a signup (current is
// always blank) it means any non-blank submitted field gets validated, and a
// field left blank is simply omitted from the result rather than erroring.
// Country and state must come from the country-state-city lists (the same
// data the dropdowns use), or the free-text fallback for a state when its
// country has none; city is free text because a detected/typed city may not
// exist in that list.
const buildLocationUpdate = (body, current) => {
  const set = {};
  const has = (key) => body[key] !== undefined;

  for (const key of ["country", "state", "city"]) {
    if (has(key) && typeof body[key] !== "string") return { error: "Invalid location value." };
  }

  const countryChanged = has("country") && cleanStr(body.country) !== cleanStr(current.country);
  const stateChanged = has("state") && cleanStr(body.state) !== cleanStr(current.state);
  const cityChanged = has("city") && cleanStr(body.city) !== cleanStr(current.city);

  if (countryChanged) {
    const value = cleanStr(body.country);
    if (value) {
      const record = findCountryRecord(value);
      if (!record) return { error: "Select a valid country." };
      set.country = record.name;
    } else {
      set.country = "";
    }
    // A subdivision picked for the previous country no longer applies.
    if (!has("state")) set.state = "";
    if (!has("city")) set.city = "";
  }

  if (stateChanged) {
    const value = cleanStr(body.state);
    if (value) {
      const effectiveCountry = countryChanged ? set.country : cleanStr(current.country);
      const record = findCountryRecord(effectiveCountry);
      if (!record) return { error: "Select a country before choosing a state / province." };

      const states = State.getStatesOfCountry(record.isoCode) || [];
      if (states.length > 0) {
        const q = value.toLowerCase();
        const match = states.find((s) => s.name.toLowerCase() === q || s.isoCode.toLowerCase() === q);
        if (!match) return { error: "Select a valid state / province." };
        set.state = match.name;
      } else {
        // Country with no subdivisions in the dataset — free text.
        if (value.length > PROFILE_TEXT_MAX) return { error: "State / province is too long." };
        set.state = value;
      }
    } else {
      set.state = "";
    }
    if (!has("city")) set.city = "";
  }

  if (cityChanged) {
    const value = cleanStr(body.city);
    if (value.length > PROFILE_TEXT_MAX) return { error: "City is too long." };
    set.city = value;
  }

  if (Object.keys(set).length > 0) set.locationSource = "user";
  return { set };
};

// Shared by register and googleAuthUser's new-account path: both require a
// non-blank country; state is required too unless the submitted country has
// no subdivisions in the dataset (e.g. Guam, Gibraltar) — those stay blank.
// City is optional. Location is only ever user-submitted at signup now (no
// IP-based fallback — see the note by the imports above), so a successful
// result always has locationSource "user". Returns { error } or { set }, same
// shape as buildLocationUpdate.
const validateSignupLocation = (body) => {
  if (!cleanStr(body.country)) return { error: "Country is required." };
  const countryRecord = findCountryRecord(body.country);
  if (!countryRecord) return { error: "Select a valid country." };
  const countryHasStates = (State.getStatesOfCountry(countryRecord.isoCode) || []).length > 0;
  if (countryHasStates && !cleanStr(body.state)) return { error: "State / Province is required." };
  return buildLocationUpdate(body, { country: "", state: "", city: "" });
};

// validateSignupLocation, except that a legacy app build (one that predates the
// Country/State fields and so can't send them) may omit the location entirely
// — see utils/legacyAppBypass.js. Returns { error } or { set, skipped? }; when
// skipped, `set` is empty so nothing location-related is stored.
const resolveSignupLocation = (req, body) => {
  if (shouldSkipSignupLocation(req, body)) return { set: {}, skipped: true };
  return validateSignupLocation(body);
};

// PUT /api/auth/patient-details  { dob, gender }  - the "Complete your details" step of checkout. Both are required here (unlike the
// optional Profile page fields), validated with the shared rules, and written to the patient's own profile only.
const savePatientDetails = async (req, res) => {
  try {
    const dob = typeof req.body?.dob === "string" ? req.body.dob.trim() : "";
    const gender = typeof req.body?.gender === "string" ? req.body.gender.trim() : "";
    const dobCheck = validateDob(dob);
    if (!dobCheck.valid) return res.status(400).json({ msg: dobCheck.msg });
    if (!isValidGender(gender)) return res.status(400).json({ msg: "Please select a gender." });

    const user = await User.findByIdAndUpdate(req.user.id, { $set: { dob, gender } }, { returnDocument: "after" });
    if (!user) return res.status(404).json({ msg: "User not found." });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    console.error("savePatientDetails error:", err.message);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, email, mobile, dob, gender } = req.body;
    const userId = req.user.id;

    if (!name || !email || typeof name !== "string" || typeof email !== "string")
      return res.status(400).json({ msg: "Name and email are required." });

    const current = await User.findById(userId).select("mobile dob gender country state city").lean();
    if (!current)
      return res.status(404).json({ msg: "User not found." });

    const cleanEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: cleanEmail, _id: { $ne: userId } });
    if (existing)
      return res.status(400).json({ msg: "Email is already in use by another account." });

    // Only fields present in the request are written, so a partial update
    // can never blank data (including the IP-detected location).
    const set = { name, email: cleanEmail };

    // Date of birth is optional: blank clears it, a value must be valid.
    if (dob !== undefined) {
      if (typeof dob !== "string") return res.status(400).json({ msg: "Date of Birth must be a valid date." });
      const nextDob = dob.trim();
      if (nextDob !== cleanStr(current.dob)) {
        // Once set, the date of birth can be corrected but not removed (the bookings rely on it).
        if (!nextDob && cleanStr(current.dob)) {
          return res.status(400).json({ msg: "Date of Birth can be changed but not removed." });
        }
        if (nextDob) {
          const dobCheck = validateDob(nextDob);
          if (!dobCheck.valid) return res.status(400).json({ msg: dobCheck.msg });
        }
        set.dob = nextDob;
      }
    }

    // Gender is optional too, but must be one of the known values.
    if (gender !== undefined) {
      if (!VALID_GENDERS.includes(gender)) return res.status(400).json({ msg: "Invalid gender." });
      // Same rule as the date of birth: editable, never blanked once set.
      if (!gender && cleanStr(current.gender)) {
        return res.status(400).json({ msg: "Gender can be changed but not removed." });
      }
      set.gender = gender;
    }

    // Mobile: validated only when changed (an existing legacy number the
    // user didn't touch must not block the save). It can be replaced but not
    // removed once set.
    if (mobile !== undefined) {
      if (typeof mobile !== "string") return res.status(400).json({ msg: "Mobile number is invalid." });
      const nextMobile = mobile.trim();
      if (nextMobile !== cleanStr(current.mobile)) {
        if (!nextMobile) return res.status(400).json({ msg: "Mobile number cannot be removed." });
        const mobileCheck = validateMobile(nextMobile);
        if (!mobileCheck.valid) return res.status(400).json({ msg: mobileCheck.msg });
        set.mobile = mobileCheck.value;
      }
    }

    const location = buildLocationUpdate(req.body, current);
    if (location.error) return res.status(400).json({ msg: location.error });
    Object.assign(set, location.set);

    // Use $set explicitly so the patientId hook doesn't misfire
    const updated = await User.findOneAndUpdate(
      { _id: userId },
      { $set: set },
      { returnDocument: "after", runValidators: false }
    );

    if (!updated)
      return res.status(404).json({ msg: "User not found." });

    // Every country change is logged (old, new, who, when, from which IP) and flagged for an admin if the
    // customer already has a paid booking. A record only (the currency follows the visitor's IP, not this).
    // Best-effort: never blocks the save.
    if (set.country !== undefined && cleanStr(set.country) !== cleanStr(current.country)) {
      await recordCountryChange({
        userId: updated._id,
        oldCountry: current.country,
        newCountry: set.country,
        ip: getClientIp(req),
        changedBy: "self",
      });
    }

    await recordActivity(req, {
      action: "PROFILE_UPDATE",
      resource: "User",
      resourceId: updated._id,
      userId: updated._id,
      userName: updated.name,
      userEmail: updated.email,
      userRole: updated.role,
      details: { updatedFields: Object.keys(set) },
    });

    return res.json({ msg: "Profile updated successfully.", user: safeUser(updated) });
  } catch (err) {
    console.error("updateProfile error:", err.message, err.stack);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};


// POST /api/auth/account-delete-request — user requests admin approval to delete their own account
const requestAccountDeletion = async (req, res) => {
  try {
    const userId = req.user.id;
    const { reason } = req.body || {};

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: "User not found." });

    if (user.deletionRequestStatus === "pending") {
      return res.status(400).json({ msg: "An account deletion request is already pending admin approval." });
    }

    user.deletionReason = String(reason || "").trim();
    user.deletionRequestedAt = new Date();
    user.deletionApprovedAt = null;
    user.deletionRejectedAt = null;
    user.deletionRequestStatus = "pending";
    await user.save();

    await recordActivity(req, {
      action: "USER_REQUEST_ACCOUNT_DELETION",
      resource: "User",
      resourceId: user._id,
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      details: { reason: user.deletionReason },
    });

    // History row (survives the account being deleted). Best-effort: if it
    // can't be written the request itself still goes through, and the row is
    // created later when an admin decides (ensurePendingRecord).
    const record = await deletionHistory.openRequest(user, {
      reason: user.deletionReason,
      requestedAt: user.deletionRequestedAt,
      requestSource: deletionHistory.requestSourceFromReq(req),
    });

    // Best-effort "we received your request" email; never blocks the request.
    const { sent: requestedEmailSent } = await sendAccountDeletionEmail("requested", user.email, {
      name: user.name,
      requestedAt: user.deletionRequestedAt,
    });
    if (record) await deletionHistory.setEmailFlag(record._id, "requested", requestedEmailSent);

    res.status(201).json({
      msg: "Account deletion request sent to admin for approval.",
      user: safeUser(user),
    });
    // In-app admin notification, after the response: never throws, deduplicated per request.
    void adminNotifications.notifyAdminAccountDeletionRequested({ user });
    return;
  } catch (err) {
    console.error("requestAccountDeletion error:", err.message, err.stack);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// POST /api/auth/account-delete-request/cancel — user withdraws their own pending deletion request
const cancelAccountDeletion = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found." });

    if (user.deletionRequestStatus !== "pending") {
      return res.status(400).json({ msg: "There is no pending account deletion request to cancel." });
    }

    // Make sure the history row exists BEFORE the reason/date are cleared below
    // (a request made before the history existed has no row yet).
    await deletionHistory.ensurePendingRecord(user);

    user.deletionRequestStatus = "none";
    user.deletionReason = "";
    user.deletionRequestedAt = null;
    await user.save();

    // The history keeps the reason and date; only the live user fields reset.
    try {
      await deletionHistory.decide(user._id, "cancelled", { decidedBy: null });
    } catch (err) {
      console.error("cancelAccountDeletion: could not update the history:", err.message);
    }

    await recordActivity(req, {
      action: "USER_CANCEL_ACCOUNT_DELETION",
      resource: "User",
      resourceId: user._id,
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({ msg: "Account deletion request cancelled.", user: safeUser(user) });
  } catch (err) {
    console.error("cancelAccountDeletion error:", err.message, err.stack);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  8. GOOGLE AUTH — USER
// ════════════════════════════════════════════
const googleAuthUser = async (req, res) => {
  try {
    // dob / gender are ignored for new accounts (see register). country /
    // state / city ARE required on the completion-screen call — see
    // validateSignupLocation below.
    const { accessToken, mobile, country, state, city, privacyConsent, hipaaConsent } = req.body;
    if (!accessToken) return res.status(400).json({ msg: "Google access token is required." });

    const { googleId, email, name, profileName } = await getGoogleProfile(accessToken);

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    if (user) {
      if (user.role === "doctor") return res.status(403).json({ msg: "Please use the Doctor Login page." });
      if (user.accountDisabled) {
        return res.status(403).json({ msg: "This account is disabled. Please contact support." });
      }
      if (!user.googleId) { user.googleId = googleId; await user.save(); }
      const session = await issueAuthCookies(res, user);
      const tokens = buildTokenPayload(user, session);
      return res.json({ msg: "Login successful.", user: safeUser(user), ...tokens });
    }

    const doctor = await Doctor.findOne({ email });
    if (doctor) return res.status(403).json({ msg: "Please use the Doctor Login page." });

    // First call has no mobile yet → tell the client to show the short
    // "mobile + consents" completion step, then it calls this endpoint again.
    if (!mobile) {
      // Admin "Incomplete Profiles": signed in with Google, profile not completed yet. Best-effort.
      await pendingRegistration.savePendingGoogleRegistration(req, {
        email, googleId, profileName, fallbackName: name,
      });
      return res.status(200).json({ isNewUser: true, googleName: name, googleEmail: email });
    }
    if (!hasAcceptedConsent(privacyConsent) || !hasAcceptedConsent(hipaaConsent))
      return res.status(400).json({ msg: "Terms, Privacy Policy, and HIPAA consent must be accepted to register." });
    const mobileCheck = validateMobile(mobile);
    if (!mobileCheck.valid) return res.status(400).json({ msg: mobileCheck.msg });

    const location = resolveSignupLocation(req, { country, state, city });
    if (location.error) return res.status(400).json({ msg: location.error });

    const ip = getIp(req);

    user = await User.create({
      name, email, googleId, role: "user",
      mobile: mobileCheck.value, ...location.set, registrationIp: ip,
      signupMethod: "google",
      ...detectRegistrationClient(req),
    });
    // The signup is complete: its Incomplete Profiles record is kept, marked completed. Best-effort.
    await pendingRegistration.markPendingRegistrationCompleted(email, user._id);
    await recordConsent(req, user);
    if (location.skipped) {
      await recordActivity(req, {
        action: "REGISTER",
        resource: "User",
        resourceId: user._id,
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: "user",
        details: { signupMethod: "google", locationSkipped: true },
      });
    }
    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);
    // After the account exists; never awaited and never throws, so signup is unaffected.
    void notifyAdminsByEmailUserRegistered({ user });
    emitAdminVoiceAlert({ user });
    return res.status(201).json({ msg: "Registration successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    console.error("googleAuthUser error:", err);
    return res.status(err.statusCode || 500).json({ msg: err.message || "Google Sign-In failed. Please try again." });
  }
};

// ════════════════════════════════════════════
//  9. GOOGLE AUTH — DOCTOR
// ════════════════════════════════════════════
const googleAuthDoctor = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) return res.status(400).json({ msg: "Google access token is required." });

    const { googleId, email, name } = await getGoogleProfile(accessToken);

    const patient = await User.findOne({ email });
    if (patient && patient.role !== "doctor") {
      return res.status(403).json({ msg: "Please use the Patient Login page." });
    }

    let doctor = await Doctor.findOne({ $or: [{ googleId }, { email }] });
    const isNewUser = !doctor;

    if (doctor) {
      if (doctor.accountDisabled) {
        return res.status(403).json({ msg: "This account is disabled. Please contact support." });
      }
      if (!doctor.googleId) { doctor.googleId = googleId; await doctor.save(); }
    } else {
      doctor = await Doctor.create({ name, email, googleId });
    }

    await ensureDoctorEnrollment(doctor);

    const authUser = { ...doctor.toObject(), role: "doctor" };
    const session = await issueAuthCookies(res, authUser);
    const tokens = buildTokenPayload(authUser, session);
    return res.status(isNewUser ? 201 : 200).json({
      message: isNewUser ? "Registration successful." : "Login successful.",
      isNewUser,
      doctor: { id: doctor._id, doctorId: doctor.doctorId, name: doctor.name, email: doctor.email, isEnrolled: doctor.isEnrolled },
      ...tokens,
    });
  } catch (err) {
    console.error("googleAuthDoctor error:", err);
    return res.status(err.statusCode || 500).json({ msg: err.message || "Google Sign-In failed. Please try again." });
  }
};

// ════════════════════════════════════════════
//  10. FORGOT PASSWORD — send OTP (user)
// ════════════════════════════════════════════
const sendForgotOTP = async (req, res) => {
  const startedAt = Date.now();
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ msg: "Email is required." });

    const clean = email.toLowerCase().trim();
    const user  = await User.findOne({ email: clean });

    // Deliberately identical response whether the email is unregistered or
    // belongs to a doctor account — branching here (e.g. a 404) would let a
    // caller enumerate which emails have a patient account. Only actually
    // send an OTP when there's a real patient account to send it to.
    const genericResponse = { msg: "If an account exists for this email, a password reset OTP has been sent." };
    if (!user || user.role === "doctor") {
      // Same response body as the "OTP sent" branch below, but this path
      // skips the SMTP send — pad it up to that branch's floor so response
      // timing can't be used to tell the two cases apart (see padToMinDuration).
      await padToMinDuration(startedAt);
      return res.json(genericResponse);
    }

    await createAndSendOTP(clean, "forgot", "user");
    await padToMinDuration(startedAt);
    return res.json(genericResponse);
  } catch (err) {
    console.error("sendForgotOTP error:", err);
    const status = err.statusCode || 500;
    return res.status(status).json({
      msg: "Failed to send OTP. Please try again shortly.",
      ...(err.retryAfterMs != null && { retryAfterMs: err.retryAfterMs }),
    });
  }
};

// ════════════════════════════════════════════
//  13. FORGOT PASSWORD — verify OTP (user)
// ════════════════════════════════════════════
const verifyForgotOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ msg: "Email and OTP are required." });

    const clean = email.toLowerCase().trim();
    const check = await verifyOTPCode(clean, otp, "forgot", "user");
    if (!check.valid) return res.status(400).json({ msg: check.msg });

    // Issue a short-lived reset token (15 min)
    const resetToken = jwt.sign(
      { email: clean, role: "user", purpose: "password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    return res.json({ msg: "OTP verified.", resetToken });
  } catch (err) {
    console.error("verifyForgotOTP error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  14. FORGOT PASSWORD — reset (user)
// ════════════════════════════════════════════
const resetPasswordHandler = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword)
      return res.status(400).json({ msg: "Reset token and new password are required." });

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ msg: "Reset link expired. Please request a new one." });
    }
    if (decoded.purpose !== "password-reset" || decoded.role !== "user")
      return res.status(400).json({ msg: "Invalid reset token." });

    const user = await User.findOne({ email: decoded.email });
    if (!user) return res.status(404).json({ msg: "Account not found." });

    const passwordCheck = await assertPasswordAllowed({
      userId: user._id,
      userType: "user",
      password: newPassword,
      currentHash: user.password,
    });
    if (!passwordCheck.valid) return passwordError(res, passwordCheck);

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await rememberPassword({ userId: user._id, userType: "user", passwordHash: user.password });
    await revokeUserSessions(user._id, "password_reset");
    return res.json({ msg: "Password reset successfully." });
  } catch (err) {
    console.error("resetPasswordHandler error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  15. CHANGE PASSWORD (authenticated)
// ════════════════════════════════════════════
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword)
      return res.status(400).json({ msg: "Current password and new password are required." });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: "User not found." });
    if (!user.password)
      return res.status(400).json({ msg: "Your account uses social Sign-In. Password cannot be changed here." });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ msg: "Current password is incorrect." });

    const passwordCheck = await assertPasswordAllowed({
      userId: user._id,
      userType: "user",
      password: newPassword,
      currentHash: user.password,
    });
    if (!passwordCheck.valid) return passwordError(res, passwordCheck);

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await rememberPassword({ userId: user._id, userType: "user", passwordHash: user.password });
    await revokeUserSessions(user._id, "password_change");

    await recordActivity(req, {
      action: "PASSWORD_CHANGE",
      resource: "User",
      resourceId: user._id,
    });

    return res.json({ msg: "Password changed successfully." });
  } catch (err) {
    console.error("changePassword error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

// ════════════════════════════════════════════
//  16. /ME  /ADMIN-ME  LOGOUT
// ════════════════════════════════════════════
const me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ msg: "User not found." });

    if (user.role === "user" && !user.patientId) {
      try {
        const pid = await generatePatientId();
        await User.collection.updateOne({ _id: user._id }, { $set: { patientId: pid } });
        user.patientId = pid;
      } catch (idErr) {
        console.error("Failed to auto-assign patientId:", idErr.message);
      }
    }

    return res.json({ user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ msg: "Server error." });
  }
};

const adminMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user || !["admin", "superadmin", "paymentadmin"].includes(user.role))
      return res.status(404).json({ msg: "Admin not found." });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ msg: "Server error." });
  }
};

const paymentAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "Email and password are required." });

    const clean = email.toLowerCase().trim();
    const user = await User.findOne({ email: clean });

    if (!user || user.role !== "paymentadmin") {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "PaymentAdmin",
        userEmail: clean,
        success: false,
        details: { reason: "Invalid payment admin credentials" },
      });
      await recordFailedLogin(req, { email: clean, portal: "paymentadmin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    if (user.accountDisabled) {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Disabled payment admin login attempt",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "paymentadmin", disabledAt: user.disabledAt },
      });
      return res.status(403).json({ msg: "This account is disabled. Contact support." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "PaymentAdmin",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Incorrect password" },
      });
      await recordFailedLogin(req, { email: clean, userId: user._id, userRole: user.role, portal: "paymentadmin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "LOGIN_SUCCESS",
      resource: "PaymentAdmin",
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({ msg: "Login successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    console.error("paymentAdminLogin error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

const hasAcceptedConsent = (value) => value === true || value === "true" || value === "accepted";

const recordConsent = async (req, user) => {
  const ipAddress = getIp(req);
  const acceptedAt = new Date();

  await Consent.create({
    userId: user._id,
    status: "accepted",
    policyVersion: CONSENT_POLICY_VERSION,
    acceptedAt,
    ipAddress,
    userAgent: req.headers["user-agent"] || "",
  });

  user.privacyConsent = {
    accepted: true,
    acceptedAt,
    policyVersion: CONSENT_POLICY_VERSION,
    ipAddress,
  };
  await user.save();

  await recordActivity(req, {
    action: "PATIENT_CONSENT_ACCEPTED",
    resource: "Consent",
    resourceId: user._id,
    userId: user._id,
    userName: user.name,
    userEmail: user.email,
    userRole: user.role,
    patientId: user._id,
    details: { policyVersion: CONSENT_POLICY_VERSION },
  });
};

const refresh = async (req, res) => {
  const requestedRole = String(req.get("X-Auth-Role") || req.body?.role || req.query?.role || "").toLowerCase();
  const requestedRoles =
    requestedRole === "admin"
      ? new Set(["admin", "superadmin", "paymentadmin"])
      : requestedRole
        ? new Set([requestedRole])
        : null;
  let candidates = Object.entries(REFRESH_COOKIE_BY_ROLE)
    .map(([role, name]) => ({ role, token: req.cookies?.[name] }))
    .filter((item) => item.token);
  const bearerToken = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.split(" ")[1]
    : null;
  if (bearerToken) candidates.push({ role: null, token: bearerToken });

  if (requestedRoles) {
    candidates = candidates.sort((left, right) => {
      const leftMatches = requestedRoles.has(left.role) ? 0 : 1;
      const rightMatches = requestedRoles.has(right.role) ? 0 : 1;
      return leftMatches - rightMatches;
    });
  }

  for (const candidate of candidates) {
    const { role, token } = candidate;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type !== "refresh") continue;
      const refreshRole = role || decoded.role;
      if (decoded.role !== refreshRole) continue;
      if (requestedRoles && !requestedRoles.has(refreshRole)) continue;

      const session = await Session.findById(decoded.sid);
      if (!session || session.revokedAt) continue;
      if (session.userId !== String(decoded.id) || session.role !== decoded.role) continue;

      if (Date.now() - session.lastActivityAt.getTime() > INACTIVITY_TIMEOUT_MS) {
        session.revokedAt = new Date();
        await session.save();
        clearAuthCookies(res, decoded.role);
        return res.status(401).json({ msg: "Session timed out." });
      }

      session.lastActivityAt = new Date();
      session.expiresAt = new Date(Date.now() + REFRESH_TOKEN_MS);
      await session.save();

      const identity = { id: decoded.id, _id: decoded.id, email: decoded.email, role: decoded.role };
      res.cookie(ACCESS_COOKIE_BY_ROLE[decoded.role], signAccessToken(identity, session._id), COOKIE_OPTS);
      res.cookie(REFRESH_COOKIE_BY_ROLE[decoded.role], signRefreshToken(identity, session._id), REFRESH_COOKIE_OPTS);
      const tokens = buildTokenPayload(identity, session);
      return res.json({ msg: "Session refreshed.", ...tokens });
    } catch {
      // Try the next refresh token.
    }
  }

  return res.status(401).json({ msg: "No valid refresh session." });
};

// Identifies the caller's session from ANY token it holds: access or refresh
// token, as a cookie, a Bearer header or a `refreshToken` body field. An
// expired access token still proves which session it belonged to (the
// signature is verified), so expiry is deliberately ignored here. Access and
// refresh tokens are both signed with JWT_SECRET (middleware/verifyToken.js).
const sessionFromRequest = (req) => {
  const bearer = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.split(" ")[1]
    : null;
  const candidates = [
    bearer,
    req.body?.refreshToken,
    req.cookies?.userToken,
    req.cookies?.userRefreshToken,
  ].filter(Boolean);

  for (const token of candidates) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });
      if (decoded?.sid && decoded.role === "user") return decoded;
    } catch {
      // Bad signature or malformed token: try the next candidate.
    }
  }
  return null;
};

const logout = async (req, res) => {
  const decoded = sessionFromRequest(req);
  if (decoded) {
    // Revoke first: nothing below may prevent the session from being ended.
    try {
      await revokeSession(decoded.sid, "logout");
    } catch (err) {
      console.error("logout: revokeSession failed", err);
    }
    try {
      req.user = req.user || decoded; // lets recordActivity attribute the entry
      await recordActivity(req, { action: "LOGOUT", resource: "User" });
    } catch (err) {
      console.error("logout: recordActivity failed", err);
    }
  }
  clearAuthCookies(res, "user");
  res.json({ msg: "Logged out." });
};

const adminLogout = async (req, res) => {
  await recordActivity(req, { action: "LOGOUT", resource: "Admin" });
  if (req.user?.sid) await revokeSession(req.user.sid, "logout");
  clearAuthCookies(res, req.user?.role === "superadmin" ? "superadmin" : "admin");
  res.json({ msg: "Logged out." });
};

const employeeAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "Email and password are required." });

    const clean = email.toLowerCase().trim();
    const user = await User.findOne({ email: clean });

    if (!user || user.role !== "employeeadmin") {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "EmployeeAdmin",
        userEmail: clean,
        success: false,
        details: { reason: "Invalid employee admin credentials" },
      });
      await recordFailedLogin(req, { email: clean, portal: "employeeadmin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    if (user.accountDisabled) {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Disabled employee admin login attempt",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "employeeadmin", disabledAt: user.disabledAt },
      });
      return res.status(403).json({ msg: "This account is disabled. Please contact your Super Admin." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "EmployeeAdmin",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Incorrect password" },
      });
      await recordFailedLogin(req, { email: clean, userId: user._id, userRole: user.role, portal: "employeeadmin" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "LOGIN_SUCCESS",
      resource: "EmployeeAdmin",
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({ msg: "Login successful.", user: safeUser(user), ...tokens });
  } catch (err) {
    console.error("employeeAdminLogin error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

const employeeAdminMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user || user.role !== "employeeadmin")
      return res.status(404).json({ msg: "Employee Admin not found." });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ msg: "Server error." });
  }
};

const employeeAdminLogout = async (req, res) => {
  await recordActivity(req, { action: "LOGOUT", resource: "EmployeeAdmin" });
  if (req.user?.sid) await revokeSession(req.user.sid, "logout");
  clearAuthCookies(res, "employeeadmin");
  res.json({ msg: "Logged out." });
};

// ── Partner (Partner Company) auth ───────────────────────────────────────────
const Partner = require("../models/Partner");

const partnerCompanySummary = (company) =>
  company
    ? {
        _id: company._id,
        partnerCode: company.partnerCode,
        companyName: company.companyName,
        status: company.status,
        billingCurrency: company.billingCurrency,
      }
    : null;

const partnerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "Email and password are required." });

    const clean = email.toLowerCase().trim();
    const user = await User.findOne({ email: clean });

    if (!user || user.role !== "partner") {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "Partner",
        userEmail: clean,
        success: false,
        details: { reason: "Invalid partner credentials" },
      });
      await recordFailedLogin(req, { email: clean, portal: "partner" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    if (user.accountDisabled) {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Disabled partner login attempt",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { portal: "partner", disabledAt: user.disabledAt },
      });
      return res.status(403).json({ msg: "This account is disabled. Please contact your Super Admin." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await recordActivity(req, {
        action: "LOGIN_FAILED",
        resource: "Partner",
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        success: false,
        details: { reason: "Incorrect password" },
      });
      await recordFailedLogin(req, { email: clean, userId: user._id, userRole: user.role, portal: "partner" });
      return res.status(401).json({ msg: "Invalid email or password." });
    }

    const company = user.partner ? await Partner.findById(user.partner).lean() : null;
    if (!company || company.status !== "active") {
      await recordSecurityEvent(req, {
        type: "unauthorized_access",
        severity: "high",
        title: "Partner login against inactive/missing company",
        userId: user._id,
        userEmail: user.email,
        userRole: user.role,
        metadata: { partnerId: user.partner ? String(user.partner) : null },
      });
      return res.status(403).json({ msg: "Your Partner Company is inactive. Please contact support." });
    }

    const session = await issueAuthCookies(res, user);
    const tokens = buildTokenPayload(user, session);

    await recordActivity(req, {
      action: "LOGIN_SUCCESS",
      resource: "Partner",
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
    });

    return res.json({
      msg: "Login successful.",
      user: safeUser(user),
      partner: partnerCompanySummary(company),
      ...tokens,
    });
  } catch (err) {
    console.error("partnerLogin error:", err);
    return res.status(500).json({ msg: "Server error. Please try again." });
  }
};

const partnerMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user || user.role !== "partner") return res.status(404).json({ msg: "Partner account not found." });

    const company = user.partner ? await Partner.findById(user.partner).lean() : null;
    if (!company || company.status !== "active") {
      return res.status(403).json({ msg: "Your Partner Company is inactive. Please contact support." });
    }

    return res.json({ user: safeUser(user), partner: partnerCompanySummary(company) });
  } catch (err) {
    console.error("partnerMe error:", err);
    return res.status(500).json({ msg: "Server error." });
  }
};

const partnerLogout = async (req, res) => {
  await recordActivity(req, { action: "LOGOUT", resource: "Partner" });
  if (req.user?.sid) await revokeSession(req.user.sid, "logout");
  clearAuthCookies(res, "partner");
  res.json({ msg: "Logged out." });
};

module.exports = {
  savePatientDetails,
  register, login, doctorRegister, doctorLogin, adminLogin, paymentAdminLogin,
  updateProfile, googleAuthUser, googleAuthDoctor,
  sendRegisterOTP, sendForgotOTP, verifyForgotOTP, resetPasswordHandler,
  changePassword, me, adminMe, refresh, logout, adminLogout,
  employeeAdminLogin, employeeAdminMe, employeeAdminLogout,
  partnerLogin, partnerMe, partnerLogout,
  requestAccountDeletion, cancelAccountDeletion,
  resolveSignupLocation, // exported for tests
};
