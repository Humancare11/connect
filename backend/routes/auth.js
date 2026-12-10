// routes/auth.js
const express = require("express");
const router  = express.Router();

const {
  register, login, doctorRegister, doctorLogin, adminLogin, paymentAdminLogin,
  updateProfile, savePatientDetails, googleAuthUser, googleAuthDoctor,
  sendRegisterOTP, sendForgotOTP, verifyForgotOTP, resetPasswordHandler,
  changePassword, me, adminMe, refresh, logout, adminLogout,
  employeeAdminLogin, employeeAdminMe, employeeAdminLogout,
  partnerLogin, partnerMe, partnerLogout,
  requestAccountDeletion, cancelAccountDeletion,
} = require("../controllers/authController");

const { registerDraft } = require("../controllers/registerDraftController");
const requireMinAppVersion                                              = require("../middleware/requireMinAppVersion");
const authMiddleware                                                    = require("../middleware/authMiddleware");
const { verifyUserToken, verifyAdminToken, verifyEmployeeAdminToken, verifyPartnerToken } = require("../middleware/verifyToken");
const {
  registrationLimiter,
  loginLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  passwordResetLimiter,
  registerDraftLimiter,
} = require("../middleware/rateLimiters");

// ── User auth ─────────────────────────────────────────────────────────────────
router.post("/send-register-otp", requireMinAppVersion, otpRequestLimiter, sendRegisterOTP);
router.post("/register",          requireMinAppVersion, otpVerifyLimiter, registrationLimiter, register);
// Live draft of the register form for admin Incomplete Profiles. Public, best-effort, always 204.
router.post("/register-draft",    registerDraftLimiter, registerDraft);
router.post("/login",             loginLimiter, login);
router.post("/refresh",           refresh);
router.post("/logout",            logout);
router.get ("/me",                verifyUserToken, me);

// ── Forgot password ───────────────────────────────────────────────────────────
router.post("/send-forgot-otp",   otpRequestLimiter, sendForgotOTP);
router.post("/verify-forgot-otp", otpVerifyLimiter, verifyForgotOTP);
router.post("/reset-password",    passwordResetLimiter, resetPasswordHandler);

// ── Google OAuth ──────────────────────────────────────────────────────────────
router.post("/google",            requireMinAppVersion, googleAuthUser);
router.post("/google-doctor",     googleAuthDoctor);

// ── Admin auth ────────────────────────────────────────────────────────────────
router.post("/admin-login",  loginLimiter, adminLogin);
router.post("/payment-admin-login", loginLimiter, paymentAdminLogin);
router.post("/admin-logout", adminLogout);
router.get ("/admin-me",     verifyAdminToken, adminMe);

// ── Employee Admin auth ───────────────────────────────────────────────────────
router.post("/employee-admin-login",  loginLimiter, employeeAdminLogin);
router.post("/employee-admin-logout", verifyEmployeeAdminToken, employeeAdminLogout);
router.get ("/employee-admin-me",     verifyEmployeeAdminToken, employeeAdminMe);

// ── Partner auth ──────────────────────────────────────────────────────────────
router.post("/partner-login",  loginLimiter, partnerLogin);
router.post("/partner-logout", verifyPartnerToken, partnerLogout);
router.get ("/partner-me",     verifyPartnerToken, partnerMe);

// ── Doctor auth (legacy via authController) ───────────────────────────────────
router.post("/doctor-register", otpVerifyLimiter, registrationLimiter, doctorRegister);
router.post("/doctor-login",    loginLimiter, doctorLogin);

// ── Protected user routes ─────────────────────────────────────────────────────
router.put("/update-profile",  authMiddleware, updateProfile);
router.put("/patient-details",  verifyUserToken, savePatientDetails);
router.put("/change-password", authMiddleware, changePassword);
router.post("/account-delete-request", authMiddleware, requestAccountDeletion);
router.post("/account-delete-request/cancel", authMiddleware, cancelAccountDeletion);

module.exports = router;
