// routes/auth.js
const express = require("express");
const router  = express.Router();

const {
  register, login, adminLogin, paymentAdminLogin,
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
router.post("/google",            requireMinAppVersion, loginLimiter, googleAuthUser);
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

// ── Retired doctor routes ─────────────────────────────────────────────────────
// /doctor-register and /doctor-login are gone: doctors sign up and log in through /api/doctor/* (or Google, above).
// They answer 410 and leave one log line (path and user agent only, never the body) to show whether any client still calls them.
const RETIRED_DOCTOR_ROUTE_MESSAGE = "This sign-in method is no longer available. Please use the Humancare Connect doctor login.";
const retiredDoctorRoute = (req, res) => {
  const agent = String(req.get("user-agent") || "").replace(/[^\x20-\x7e]/g, "?").slice(0, 200);
  console.warn(`[retired-doctor-route] ${req.method} ${req.baseUrl}${req.path} user-agent="${agent}"`);
  return res.status(410).json({ message: RETIRED_DOCTOR_ROUTE_MESSAGE });
};
router.all("/doctor-register", retiredDoctorRoute);
router.all("/doctor-login", retiredDoctorRoute);

// ── Protected user routes ─────────────────────────────────────────────────────
router.put("/update-profile",  authMiddleware, updateProfile);
router.put("/patient-details",  verifyUserToken, savePatientDetails);
router.put("/change-password", authMiddleware, changePassword);
router.post("/account-delete-request", authMiddleware, requestAccountDeletion);
router.post("/account-delete-request/cancel", authMiddleware, cancelAccountDeletion);

module.exports = router;
