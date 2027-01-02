import { useState, useRef, useEffect } from "react";
import { safeInternalPath } from "../utils/callReturn";
import { useNavigate, useLocation } from "react-router-dom";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import GoogleScope from "../components/GoogleScope";
import { googleEnabled } from "../utils/googleAuth";
import "./Login.css";

function EyeIcon({ open }) {
  return open ? (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

const PASSWORD_REQUIREMENTS =
  "8+ chars, uppercase, lowercase, number & symbol.";
const VISUALLY_HIDDEN = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};
const COMMON_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "12345678",
  "123456789",
  "qwerty123",
  "admin123",
  "admin1234",
  "welcome1",
  "welcome123",
  "letmein1",
  "iloveyou1",
  "humancare",
  "humancare123",
  "doctor123",
  "patient123",
]);
function getPasswordError(password) {
  const value = String(password || "");
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(value))
    return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(value))
    return "Password must include at least one lowercase letter.";
  if (!/[0-9]/.test(value)) return "Password must include at least one number.";
  if (!/[^A-Za-z0-9]/.test(value))
    return "Password must include at least one special character.";
  if (COMMON_PASSWORDS.has(value.toLowerCase()))
    return "Password is too common. Choose a stronger password.";
  return "";
}

import api, { setUserAuthToken, getUserAuthToken } from "../api";
import { useAuth } from "../context/AuthContext";
import { Country, State } from "country-state-city";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../components/PhoneInputField";
import { getMobileError } from "../utils/phone";
import LocationSelects from "../components/LocationSelects";
import { clearDraftId, clearLocalDraft, createRegisterDraftAutosave, getDraftId, loadLocalDraft, saveLocalDraft } from "../utils/registerDraft";
import {
  FALLBACK_COUNTRY,
  applyDetectedCountry,
  createCountryDefaultGuard,
  fetchVisitorCountry,
  pickDetectedCountry,
} from "../utils/visitorCountry";
import { track } from "../analytics/track";

// Live draft of the register form (admin Incomplete Profiles): saved this long after typing stops.
const DRAFT_DEBOUNCE_MS = 1500;

// Keeps the Mobile field's country code and the Country dropdown in sync.
// Joined by ISO2 code (never by name or dial digits) because several
// countries share one dial code (+1 US/Canada, +7 Russia/Kazakhstan, +44
// UK/Guernsey/Isle of Man/Jersey, +61 Australia/Cocos/Christmas Island, +262
// Réunion/Mayotte, +590 St. Barthélemy/Guadeloupe/St. Martin, +599 Caribbean
// Netherlands/Curaçao) and country-state-city's names don't always match the
// phone widget's names (e.g. "Turkey" vs "Türkiye").
const isoToCountryName = (iso) => Country.getCountryByCode(iso)?.name || "";
const countryNameToIso = (name) =>
  Country.getAllCountries().find((c) => c.name === name)?.isoCode || "";

// A handful of countries (mostly small territories — Guam, Gibraltar, Isle of
// Man, ...) have no subdivisions in the dataset LocationSelects' State
// dropdown is built from, so it's shown disabled there and isn't required.
const countryHasStates = (name) => {
  const iso = countryNameToIso(name);
  return iso ? State.getStatesOfCountry(iso).length > 0 : true;
};

// Plain style objects, not a className, because LocationSelects applies
// `style` directly to its <select>/<input> elements (no className hook).
// These replicate .hc-input / .hc-select from Login.css so the three location
// fields match every other field on this card.
const LOCATION_INPUT_STYLE = {
  boxSizing: "border-box",
  background: "#fff",
  border: "1.5px solid #d9e2f2",
  borderRadius: 12,
  padding: "12px 12px",
  marginBottom: 10,
  width: "100%",
  fontSize: 14,
  fontWeight: 500,
  fontFamily: "var(--font-primary)",
  color: "#1e293b",
  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  transition: "all 0.2s ease-in-out",
};
const LOCATION_SELECT_STYLE = {
  ...LOCATION_INPUT_STYLE,
  height: 48,
  padding: "0 36px 0 16px",
  appearance: "none",
  WebkitAppearance: "none",
  cursor: "pointer",
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2394a3b8' stroke-width='1.6' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 14px center",
};
const onLocationFocus = (e) => {
  e.target.style.borderColor = "#2563eb";
  e.target.style.boxShadow = "0 0 0 4px rgba(37, 99, 235, 0.1)";
};
const onLocationBlur = (e) => {
  e.target.style.borderColor = "#d9e2f2";
  e.target.style.boxShadow = "0 1px 2px rgba(15, 23, 42, 0.04)";
};
// LocationSelects' own <select>/<input> elements carry fixed ids
// "country" / "state" / "city" (shared with its other caller, ProfileSettings) —
// mapped here only so the visually-hidden <label> can point at the right one.
const LOCATION_FIELD_IDS = { Country: "country", "State / Province": "state", City: "city" };
function LocationFieldWrap({ label, children }) {
  return (
    <div className="hc-field-wrap">
      <label htmlFor={LOCATION_FIELD_IDS[label]} style={VISUALLY_HIDDEN}>
        {label}
      </label>
      {children}
    </div>
  );
}

/* ─── Google icon ────────────────────────────────────────────── */
function GoogleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

/* ─── 6-digit OTP input ──────────────────────────────────────── */
function OTPInput({
  value,
  onChange,
  boxClass = "hc-otp-box",
  idPrefix = "patient-otp",
  namePrefix = "patientOtp",
}) {
  const inputs = useRef([]);
  const digits = (value + "      ").slice(0, 6).split("");

  const move = (i) => inputs.current[i]?.focus();

  const handleChange = (i, e) => {
    const ch = e.target.value.replace(/\D/g, "").slice(-1);
    const arr = [...digits];
    arr[i] = ch || " ";
    onChange(arr.join("").trimEnd().replace(/ /g, ""));
    if (ch && i < 5) move(i + 1);
  };

  const handleKey = (i, e) => {
    if (e.key === "Backspace") {
      const arr = [...digits];
      if (arr[i].trim()) {
        arr[i] = " ";
        onChange(arr.join("").trimEnd().replace(/ /g, ""));
      } else if (i > 0) {
        arr[i - 1] = " ";
        onChange(arr.join("").trimEnd().replace(/ /g, ""));
        move(i - 1);
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(text);
    move(Math.min(text.length, 5));
  };

  return (
    <div className="hc-otp-boxes">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <input autoComplete="one-time-code"
          id={`${idPrefix}-${i + 1}`}
          name={`${namePrefix}${i + 1}`}
          aria-label={`OTP digit ${i + 1}`}
          key={i}
          ref={(el) => {
            inputs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i].trim()}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          className={boxClass}
          autoFocus={i === 0}
        />
      ))}
    </div>
  );
}

/* ─── Flow card wrapper (OTP / Forgot PW screens) ───────────── */
function FlowCard({ icon, title, subtitle, formError, onBack, children }) {
  return (
    <div className="hc-page-bg">
      <div className="hc-card hc-card--flow">
        <div className="hc-flow-card">
          <div className="hc-flow-icon">{icon}</div>
          <h1 className="hc-heading">{title}</h1>
          <p
            className="hc-subtext"
            style={{ marginTop: 8, marginBottom: formError ? 4 : 16 }}
          >
            {subtitle}
          </p>
          {formError && <p className="hc-form-error" id="hc-flow-error" role="alert">{formError}</p>}
          {children}
          <button type="button" onClick={onBack} className="hc-back-btn">
            ← Back
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main auth component ────────────────────────────────────── */
// Google's script loads only while a login page is open (see GoogleScope).
export default function AuthPage() {
  return (
    <GoogleScope>
      <AuthPageContent />
    </GoogleScope>
  );
}

function AuthPageContent() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [view, setView] = useState("auth");
  const [isRegister, setIsRegister] = useState(false);

  const [restoredDraft] = useState(() => loadLocalDraft());
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState(() => ({
    name: "",
    email: "",
    mobile: "",
    password: "",
    country: FALLBACK_COUNTRY.name,
    state: "",
    city: "",
    terms: false,
    privacyConsent: false,
    hipaaConsent: false,
    ...(restoredDraft || {}),
  }));

  const emptyGoogleProfile = () => ({
    mobile: "",
    country: FALLBACK_COUNTRY.name,
    state: "",
    city: "",
    terms: false,
    privacyConsent: false,
    hipaaConsent: false,
  });

  const [googlePending, setGooglePending] = useState(null);
  const [googleProfile, setGoogleProfile] = useState(emptyGoogleProfile);

  /* ── Default country (register + Google complete-profile) ──
     Both forms start on United States (+1). Once per page load our own server is asked which country
     the visitor's IP is in; an answer within 2 s that is in both the Country dropdown and the phone-code
     list switches each form the user has not touched (country, state, city, phone code, mobile) to it.
     Otherwise United States stays. See utils/visitorCountry.js. */
  const [registerCountryGuard] = useState(() => {
    const guard = createCountryDefaultGuard();
    if (restoredDraft?.country) guard.markTouched();
    return guard;
  });
  const [googleCountryGuard] = useState(createCountryDefaultGuard);
  useEffect(() => {
    let active = true;
    fetchVisitorCountry().then((iso) => {
      if (!active) return;
      const detected = pickDetectedCountry(iso, { countryName: isoToCountryName, phoneCodes: PHONE_COUNTRIES });
      if (!detected) return;
      applyDetectedCountry(registerCountryGuard, setRegisterForm, detected);
      applyDetectedCountry(googleCountryGuard, setGoogleProfile, detected);
    });
    return () => {
      active = false;
    };
  }, [registerCountryGuard, googleCountryGuard]);

  // Country / State / City picked by the user: from now on the detected country never overwrites the form.
  const onRegisterLocationChange = (next) => {
    registerCountryGuard.markTouched();
    setRegisterForm((p) => ({ ...p, ...next }));
  };
  const onGoogleLocationChange = (next) => {
    googleCountryGuard.markTouched();
    setGoogleProfile((p) => ({ ...p, ...next }));
  };

  const [otpValue, setOtpValue] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const timerRef = useRef(null);

  /* ── Live draft of the register form (admin Incomplete Profiles) ──
     While the register form is open, what is typed (name, email, mobile, location; never the
     password) is saved 1.5 s after typing stops, when a field loses focus, when the register
     view closes or the page unmounts (in-app navigation), and on pagehide. Best-effort and
     fire-and-forget: the form never waits for it. See utils/registerDraft.js. */
  const draftActive = view === "auth" && isRegister && !googlePending;
  const [draftAutosave] = useState(() => createRegisterDraftAutosave({ delayMs: DRAFT_DEBOUNCE_MS }));

  // Every change while the register form is open restarts the 1.5 s wait and saves locally (non-sensitive fields only).
  useEffect(() => {
    if (!draftActive) return;
    saveLocalDraft(registerForm);
    draftAutosave.update(registerForm);
  }, [draftActive, registerForm, draftAutosave]);

  // While the form is open: pagehide sends what is pending as a beacon, and online retries failed saves.
  // When it closes (switching to Sign in, Google, or another page): the pending change is sent now.
  useEffect(() => {
    if (!draftActive || typeof window === "undefined") return undefined;
    const onPageHide = () => draftAutosave.flush({ beacon: true });
    const onOnline = () => draftAutosave.retry();
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("online", onOnline);
      draftAutosave.flush();
    };
  }, [draftActive, draftAutosave]);

  // The account exists: the next signup in this browser starts a new draft.
  const finishDraft = () => {
    draftAutosave.reset();
    clearLocalDraft();
    clearDraftId();
  };

  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPasswords, setShowPasswords] = useState({
    register: false,
    login: false,
    newPass: false,
    confirmPass: false,
  });

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState(
    location.state?.sessionExpired
      ? "Your session has expired. Please log in again."
      : "",
  );
  const [formSuccess, setFormSuccess] = useState(
    location.state?.registered
      ? "Account created successfully! Please sign in."
      : "",
  );
  const registerPasswordError = registerForm.password
    ? getPasswordError(registerForm.password)
    : "";
  const clrErr = () => {
    setFormError("");
    setFormSuccess("");
  };
  const saveUserToken = ({ accessToken, refreshToken } = {}) => {
    setUserAuthToken(accessToken, refreshToken);
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setOtpTimer(60);
    timerRef.current = setInterval(() => {
      setOtpTimer((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const goTo = (v) => {
    setView(v);
    setFormError("");
    setOtpValue("");
  };

  function afterLogin(user) {
    login(user);
    void import("../socket").then(({ default: socket }) => {
      if (!socket.connected) socket.connect();
      // Explicit, role-scoped token — this is exactly the moment a stale
      // identity from an earlier role on the same live socket connection
      // would otherwise linger (e.g. the browser was previously used for a
      // doctor session). See the server's resolveSocketIdentity for why.
      socket.emit("user-online", {
        userId: user._id,
        role: user.role,
        token: getUserAuthToken(user.role),
      });
    });
    const from = safeInternalPath(location.state?.from);
    const doctor = location.state?.doctor;
    if (from) {
      // Replace the login page in the history: Back from the page we return to must not land on the login (or sign-up) form again.
      navigate(from, { replace: true, ...(doctor ? { state: { doctor } } : {}) });
    } else {
      navigate("/user/dashboard");
    }
  }

  /* ── Google ──────────────────────────────────────────────── */
  const initiateGoogleLogin = useGoogleSignIn({
    onSuccess: async (tokenResponse) => {
      clrErr();
      try {
        const res = await api.post("/api/auth/google", {
          accessToken: tokenResponse.access_token,
        });
        if (res.data.isNewUser) {
          setGooglePending({
            accessToken: tokenResponse.access_token,
            name: res.data.googleName,
            email: res.data.googleEmail,
          });
          setIsRegister(true);
          return;
        }
        saveUserToken(res.data);
        track("login", { method: "google" });
        afterLogin(res.data.user);
      } catch (err) {
        setFormError(err.response?.data?.msg || "Google Sign-In failed.");
      }
    },
    onError: () => setFormError("Google Sign-In failed."),
  });

  const handleGoogleComplete = async (e) => {
    e.preventDefault();
    const googleMobileError = getMobileError(googleProfile.mobile);
    if (googleMobileError) return setFormError(googleMobileError);
    if (!googleProfile.country.trim()) return setFormError("Select your country");
    if (!googleProfile.state.trim() && countryHasStates(googleProfile.country))
      return setFormError("Select your state / province");
    if (
      !googleProfile.terms ||
      !googleProfile.privacyConsent ||
      !googleProfile.hipaaConsent
    ) {
      return setFormError(
        "Accept Terms, Privacy Policy, and HIPAA consent requirements",
      );
    }
    setLoading(true);
    clrErr();
    try {
      const res = await api.post("/api/auth/google", {
        accessToken: googlePending.accessToken,
        mobile: googleProfile.mobile,
        country: googleProfile.country,
        state: googleProfile.state,
        city: googleProfile.city,
        privacyConsent: googleProfile.privacyConsent,
        hipaaConsent: googleProfile.hipaaConsent,
      });
      saveUserToken(res.data);
      finishDraft();
      track("sign_up", { method: "google" });
      afterLogin(res.data.user);
    } catch (err) {
      setFormError(err.response?.data?.msg || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Login ───────────────────────────────────────────────── */
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    clrErr();
    try {
      const res = await api.post("/api/auth/login", loginForm);
      saveUserToken(res.data);
      track("login", { method: "email" });
      afterLogin(res.data.user);
    } catch (err) {
      setFormError(err.response?.data?.msg || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Register → send OTP ─────────────────────────────────── */
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    clrErr();

    if (!/^[a-zA-Z\s]+$/.test(registerForm.name.trim())) {
      return setFormError("Name must contain only letters.");
    }
    if (registerForm.name.trim().length < 2) {
      return setFormError("Please enter your full name.");
    }

    if (
      !registerForm.terms ||
      !registerForm.privacyConsent ||
      !registerForm.hipaaConsent
    ) {
      return setFormError(
        "Accept Terms, Privacy Policy, and HIPAA consent requirements",
      );
    }
    const passwordError = getPasswordError(registerForm.password);
    if (passwordError) return setFormError(passwordError);
    const mobileError = getMobileError(registerForm.mobile);
    if (mobileError) return setFormError(mobileError);
    if (!registerForm.country.trim()) return setFormError("Select your country");
    if (!registerForm.state.trim() && countryHasStates(registerForm.country))
      return setFormError("Select your state / province");
    setLoading(true);
    // "Send OTP" saves the whole form itself: a pending live draft would only be stale.
    draftAutosave.cancel();
    try {
      await api.post("/api/auth/send-register-otp", {
        email: registerForm.email,
        password: registerForm.password,
        mobile: registerForm.mobile,
        name: registerForm.name,
        country: registerForm.country,
        state: registerForm.state,
        city: registerForm.city,
        // This browser's live draft, so the server turns that same record into the OTP step.
        draftId: getDraftId(),
        privacyConsent: registerForm.privacyConsent,
        hipaaConsent: registerForm.hipaaConsent,
      });
      goTo("register-otp");
      startTimer();
    } catch (err) {
      setFormError(err.response?.data?.msg || "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  /* ── OTP submit → create account ────────────────────────── */
  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    if (otpValue.length < 6)
      return setFormError("Enter the complete 6-digit OTP");
    setLoading(true);
    clrErr();
    try {
      const { terms: _terms, ...data } = registerForm;
      const res = await api.post("/api/auth/register", {
        ...data,
        otp: otpValue,
      });
      saveUserToken(res.data);
      finishDraft();
      if (timerRef.current) clearInterval(timerRef.current);
      setOtpValue("");
      setRegisterForm({
        name: "",
        email: "",
        mobile: "",
        password: "",
        country: "",
        state: "",
        city: "",
        terms: false,
        privacyConsent: false,
        hipaaConsent: false,
      });
      track("sign_up", { method: "email" });
      afterLogin(res.data.user);
    } catch (err) {
      setOtpValue("");
      setFormError(err.response?.data?.msg || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendRegisterOTP = async () => {
    clrErr();
    try {
      await api.post("/api/auth/send-register-otp", {
        email: registerForm.email,
        password: registerForm.password,
        mobile: registerForm.mobile,
        name: registerForm.name,
        country: registerForm.country,
        state: registerForm.state,
        city: registerForm.city,
        // This browser's live draft, so the server turns that same record into the OTP step.
        draftId: getDraftId(),
        privacyConsent: registerForm.privacyConsent,
        hipaaConsent: registerForm.hipaaConsent,
      });
      startTimer();
    } catch {
      setFormError("Could not resend OTP.");
    }
  };

  /* ── Forgot password ─────────────────────────────────────── */
  const handleForgotSend = async (e) => {
    e.preventDefault();
    if (!forgotEmail) return setFormError("Enter your email address");
    setLoading(true);
    clrErr();
    try {
      await api.post("/api/auth/send-forgot-otp", { email: forgotEmail });
      goTo("forgot-otp");
      startTimer();
    } catch (err) {
      setFormError(err.response?.data?.msg || "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotVerify = async (e) => {
    e.preventDefault();
    if (otpValue.length < 6)
      return setFormError("Enter the complete 6-digit OTP");
    setLoading(true);
    clrErr();
    try {
      const res = await api.post("/api/auth/verify-forgot-otp", {
        email: forgotEmail,
        otp: otpValue,
      });
      setResetToken(res.data.resetToken);
      goTo("forgot-reset");
      if (timerRef.current) clearInterval(timerRef.current);
    } catch (err) {
      setOtpValue("");
      setFormError(err.response?.data?.msg || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotResend = async () => {
    clrErr();
    try {
      await api.post("/api/auth/send-forgot-otp", { email: forgotEmail });
      startTimer();
    } catch {
      setFormError("Could not resend OTP.");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const passwordError = getPasswordError(newPass);
    if (passwordError) return setFormError(passwordError);
    if (newPass !== confirmPass) return setFormError("Passwords do not match");
    setLoading(true);
    clrErr();
    try {
      await api.post("/api/auth/reset-password", {
        resetToken,
        newPassword: newPass,
      });
      setView("auth");
      setIsRegister(false);
      setForgotEmail("");
      setResetToken("");
      setNewPass("");
      setConfirmPass("");
      setFormSuccess("Password reset successfully! Please sign in.");
    } catch (err) {
      setFormError(err.response?.data?.msg || "Reset failed.");
    } finally {
      setLoading(false);
    }
  };

  /* ══════════════════════════════════════════
     RENDER PRIORITY
  ══════════════════════════════════════════ */

  /* Google profile completion */
  if (googlePending) {
    return (
      <div className="hc-page-bg">
        <div className="hc-card hc-card--flow">
          <form onSubmit={handleGoogleComplete} className="hc-flow-card">
            <div className="hc-flow-icon">🩺</div>
            <h1 className="hc-heading" style={{ marginBottom: 0 }}>
              Complete Your Profile
            </h1>
            <p
              className="hc-subtext"
              style={{ marginTop: 8, marginBottom: formError ? 4 : 16 }}
            >
              Welcome,{" "}
              <strong style={{ color: "#2563eb" }}>{googlePending.name}</strong>
              ! Just add your mobile number to finish.
            </p>
            {formError && <p className="hc-form-error" id="hc-google-error" role="alert">{formError}</p>}
            <label htmlFor="google-profile-name" style={VISUALLY_HIDDEN}>
              Full Name
            </label>
            <input aria-invalid={formError ? "true" : undefined} aria-describedby={formError ? "hc-google-error" : undefined} autoComplete="name"
              id="google-profile-name"
              name="googleProfileName"
              className="hc-input"
              type="text"
              value={googlePending.name}
              disabled
              style={{ opacity: 0.55, cursor: "not-allowed" }}
            />
            <label htmlFor="google-profile-email" style={VISUALLY_HIDDEN}>
              Email Address
            </label>
            <input aria-invalid={formError ? "true" : undefined} aria-describedby={formError ? "hc-google-error" : undefined} autoComplete="email"
              id="google-profile-email"
              name="googleProfileEmail"
              className="hc-input"
              type="email"
              value={googlePending.email}
              disabled
              style={{ opacity: 0.55, cursor: "not-allowed" }}
            />
            <LocationSelects
              layout="countryState"
              country={googleProfile.country}
              state={googleProfile.state}
              city={googleProfile.city}
              onChange={onGoogleLocationChange}
              fieldComponent={LocationFieldWrap}
              inputStyle={LOCATION_INPUT_STYLE}
              selectStyle={LOCATION_SELECT_STYLE}
              onFocus={onLocationFocus}
              onBlur={onLocationBlur}
            />
            <div className="hc-row hc-reg-row hc-country-mobile-row">
              <LocationSelects
                layout="cityOnly"
                country={googleProfile.country}
                state={googleProfile.state}
                city={googleProfile.city}
                onChange={onGoogleLocationChange}
                fieldComponent={LocationFieldWrap}
                inputStyle={LOCATION_INPUT_STYLE}
                selectStyle={LOCATION_SELECT_STYLE}
                onFocus={onLocationFocus}
                onBlur={onLocationBlur}
              />
              <div className="hc-field-wrap hc-mobile-field">
                <label htmlFor="google-profile-mobile" style={VISUALLY_HIDDEN}>
                  Phone
                </label>
                <PhoneInputField
                  inputId="google-profile-mobile"
                  inputName="googleProfileMobile"
                  searchInputId="google-profile-mobile-country-search"
                  searchInputName="googleProfileMobileCountrySearch"
                  value={googleProfile.mobile}
                  onChange={(ph, meta) => {
                    const mobile = googleCountryGuard.mobileChanged(ph, meta?.dial);
                    setGoogleProfile((p) => ({ ...p, mobile }));
                  }}
                  onCountryChange={({ code }) => {
                    googleCountryGuard.phoneCountryChanged(code);
                    const name = isoToCountryName(code);
                    if (!name) return;
                    setGoogleProfile((p) =>
                      p.country === name ? p : { ...p, country: name, state: "", city: "" },
                    );
                  }}
                  forceCountryCode={countryNameToIso(googleProfile.country)}
                  defaultCountry={countryNameToIso(googleProfile.country) || FALLBACK_COUNTRY.iso}
                  placeholder="Phone"
                  required
                  maxLength={15}
                  limitIndianNumber
                />
              </div>
            </div>
            <div className="hc-consent-row">
              <label
                htmlFor="google-profile-terms"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="google-profile-terms"
                  name="googleProfileTerms"
                  type="checkbox"
                  checked={googleProfile.terms}
                  onChange={(e) =>
                    setGoogleProfile((p) => ({
                      ...p,
                      terms: e.target.checked,
                    }))
                  }
                  required
                />
                <a href="/terms-of-service" target="_blank" rel="noreferrer">
                  Terms & Conditions
                </a>
              </label>
              <label
                htmlFor="google-profile-privacy-consent"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="google-profile-privacy-consent"
                  name="googleProfilePrivacyConsent"
                  type="checkbox"
                  checked={googleProfile.privacyConsent}
                  onChange={(e) =>
                    setGoogleProfile((p) => ({
                      ...p,
                      privacyConsent: e.target.checked,
                    }))
                  }
                  required
                />
                <a href="/privacy-policy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>
              </label>
              <label
                htmlFor="google-profile-hipaa-consent"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="google-profile-hipaa-consent"
                  name="googleProfileHipaaConsent"
                  type="checkbox"
                  checked={googleProfile.hipaaConsent}
                  onChange={(e) =>
                    setGoogleProfile((p) => ({
                      ...p,
                      hipaaConsent: e.target.checked,
                    }))
                  }
                  required
                />
                <a
                  href="/hipaa-notice-of-privacy-practices"
                  target="_blank"
                  rel="noreferrer"
                >
                  HIPAA Consent
                </a>
              </label>
            </div>
            <button
              type="submit"
              className="hc-btn hc-btn--primary"
              disabled={loading}
              style={{ marginTop: 16, width: "100%" }}
            >
              {loading ? "Creating..." : "Create Account"}
            </button>
            <button
              type="button"
              className="hc-back-btn"
              onClick={() => {
                setGooglePending(null);
                setGoogleProfile(emptyGoogleProfile());
                setIsRegister(false);
                clrErr();
              }}
            >
              Cancel
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* Registration OTP */
  if (view === "register-otp")
    return (
      <FlowCard
        icon="📧"
        title="Verify Your Email"
        subtitle={
          <>
            We sent a 6-digit security code to{" "}
            <strong style={{ color: "#2563eb" }}>{registerForm.email}</strong>
          </>
        }
        formError={formError}
        onBack={() => {
          goTo("auth");
          setIsRegister(true);
        }}
      >
        <form onSubmit={handleOTPSubmit} style={{ width: "100%" }}>
          <OTPInput
            idPrefix="patient-register-otp"
            namePrefix="patientRegisterOtp"
            value={otpValue}
            onChange={(v) => {
              setOtpValue(v);
              clrErr();
            }}
          />
          <p className="hc-otp-resend">
            {otpTimer > 0 ? (
              <>
                Resend in <strong>{otpTimer}s</strong>
              </>
            ) : (
              <>
                Didn't receive it?{" "}
                <button
                  type="button"
                  className="hc-otp-resend-btn"
                  onClick={handleResendRegisterOTP}
                >
                  Resend OTP
                </button>
              </>
            )}
          </p>
          <button
            type="submit"
            className="hc-btn hc-btn--primary"
            disabled={loading || otpValue.length < 6}
            style={{ width: "100%", marginTop: 16 }}
          >
            {loading ? "Verifying..." : "Verify & Create Account"}
          </button>
        </form>
      </FlowCard>
    );

  /* Forgot — enter email */
  if (view === "forgot-email")
    return (
      <FlowCard
        icon="🔒"
        title="Forgot Password"
        subtitle="Enter your registered email and we'll send a reset OTP."
        formError={formError}
        onBack={() => goTo("auth")}
      >
        <form onSubmit={handleForgotSend} style={{ width: "100%" }}>
          <label htmlFor="patient-forgot-email" style={VISUALLY_HIDDEN}>
            Registered Email
          </label>
          <input aria-invalid={formError ? "true" : undefined} aria-describedby={formError ? "hc-flow-error" : undefined} autoComplete="email"
            id="patient-forgot-email"
            name="patientForgotEmail"
            className="hc-input"
            type="email"
            placeholder="Your registered email"
            value={forgotEmail}
            onChange={(e) => {
              setForgotEmail(e.target.value);
              clrErr();
            }}
            required
            style={{ marginBottom: 16 }}
          />
          <button
            type="submit"
            className="hc-btn hc-btn--primary"
            disabled={loading}
            style={{ width: "100%" }}
          >
            {loading ? "Sending..." : "Send Reset OTP"}
          </button>
        </form>
      </FlowCard>
    );

  /* Forgot — enter OTP */
  if (view === "forgot-otp")
    return (
      <FlowCard
        icon="🔑"
        title="Enter OTP"
        subtitle={
          <>
            OTP sent to{" "}
            <strong style={{ color: "#2563eb" }}>{forgotEmail}</strong>
          </>
        }
        formError={formError}
        onBack={() => goTo("forgot-email")}
      >
        <form onSubmit={handleForgotVerify} style={{ width: "100%" }}>
          <OTPInput
            idPrefix="patient-forgot-otp"
            namePrefix="patientForgotOtp"
            value={otpValue}
            onChange={(v) => {
              setOtpValue(v);
              clrErr();
            }}
          />
          <p className="hc-otp-resend">
            {otpTimer > 0 ? (
              <>
                Resend in <strong>{otpTimer}s</strong>
              </>
            ) : (
              <>
                Didn't receive it?{" "}
                <button
                  type="button"
                  className="hc-otp-resend-btn"
                  onClick={handleForgotResend}
                >
                  Resend OTP
                </button>
              </>
            )}
          </p>
          <button
            type="submit"
            className="hc-btn hc-btn--primary"
            disabled={loading || otpValue.length < 6}
            style={{ width: "100%", marginTop: 16 }}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>
      </FlowCard>
    );

  /* Forgot — new password */
  if (view === "forgot-reset")
    return (
      <FlowCard
        icon="🔐"
        title="Set New Password"
        subtitle="Choose a strong password for your account."
        formError={formError}
        onBack={() => goTo("forgot-otp")}
      >
        <form onSubmit={handleResetPassword} style={{ width: "100%" }}>
          <div className="hc-pw-wrapper">
            <label htmlFor="patient-new-password" style={VISUALLY_HIDDEN}>
              New Password
            </label>
            <input aria-invalid={formError ? "true" : undefined} aria-describedby={formError ? "hc-flow-error" : undefined} autoComplete="new-password"
              id="patient-new-password"
              name="patientNewPassword"
              className="hc-input"
              type={showPasswords.newPass ? "text" : "password"}
              placeholder="Example: MySecurePass@123!"
              value={newPass}
              onChange={(e) => {
                setNewPass(e.target.value);
                clrErr();
              }}
              required
            />
            <button
              type="button"
              className="hc-pw-toggle"
              onClick={() =>
                setShowPasswords((p) => ({ ...p, newPass: !p.newPass }))
              }
              tabIndex={-1}
            >
              <EyeIcon open={showPasswords.newPass} />
            </button>
          </div>
          <div className="hc-pw-wrapper">
            <label
              htmlFor="patient-confirm-new-password"
              style={VISUALLY_HIDDEN}
            >
              Confirm New Password
            </label>
            <input aria-invalid={formError ? "true" : undefined} aria-describedby={formError ? "hc-flow-error" : undefined} autoComplete="new-password"
              id="patient-confirm-new-password"
              name="patientConfirmNewPassword"
              className="hc-input"
              type={showPasswords.confirmPass ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPass}
              onChange={(e) => {
                setConfirmPass(e.target.value);
                clrErr();
              }}
              required
            />
            <button
              type="button"
              className="hc-pw-toggle"
              onClick={() =>
                setShowPasswords((p) => ({ ...p, confirmPass: !p.confirmPass }))
              }
              tabIndex={-1}
            >
              <EyeIcon open={showPasswords.confirmPass} />
            </button>
          </div>
          <button
            type="submit"
            className="hc-btn hc-btn--primary"
            disabled={loading}
            style={{ width: "100%", marginTop: 8 }}
          >
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </FlowCard>
    );

  /* ── Main auth UI ────────────────────────────────────────── */
  // Both forms stay mounted (they slide); only the visible one carries the page's single <h1>.
  const RegisterHeading = isRegister ? "h1" : "h2";
  const LoginHeading = isRegister ? "h2" : "h1";
  return (
    <div className="hc-page-bg">
      <div
        className={`hc-card ${isRegister ? "hc-card--register-active" : ""}`}
      >
        {/* ── REGISTER FORM ─────────────────────────────────── */}
        <div className="hc-form-box hc-form-box--register">
          <form
            onSubmit={handleRegisterSubmit}
            // A field losing focus saves the live draft straight away.
            onBlur={() => draftAutosave.flush()}
            className="hc-form hc-register-form"
          >
            <RegisterHeading className="hc-heading">Create Account</RegisterHeading>
            <p className="hc-form-subtitle">
              Join Humancare Connect and take charge of your health
            </p>

            {googleEnabled && (
              <div className="hc-social-links">
                <button
                  type="button"
                  className="hc-google-btn"
                  onClick={() => initiateGoogleLogin()}
                >
                  <GoogleIcon /> Continue with Google
                </button>
              </div>
            )}

            {formError && <p className="hc-form-error" id="hc-register-error" role={isRegister ? "alert" : undefined}>{formError}</p>}

            <label htmlFor="patient-register-name" style={VISUALLY_HIDDEN}>
              Full Name
            </label>
            <input aria-invalid={formError && isRegister ? "true" : undefined} aria-describedby={formError && isRegister ? "hc-register-error" : undefined} autoComplete="name"
              id="patient-register-name"
              name="patientRegisterName"
              className="hc-input"
              type="text"
              placeholder="Full Name"
              value={registerForm.name}
              onChange={(e) => {
                const value = e.target.value.replace(/[^a-zA-Z\s]/g, "");
                setRegisterForm((p) => ({ ...p, name: value }));
              }}
              required
            />

            <label htmlFor="patient-register-email" style={VISUALLY_HIDDEN}>
              Email Address
            </label>
            <input aria-invalid={formError && isRegister ? "true" : undefined} aria-describedby={formError && isRegister ? "hc-register-error" : undefined} autoComplete="email"
              id="patient-register-email"
              name="patientRegisterEmail"
              className="hc-input"
              type="email"
              placeholder="Email Address"
              value={registerForm.email}
              onChange={(e) =>
                setRegisterForm((p) => ({ ...p, email: e.target.value }))
              }
              required
              style={{ width: "100%" }}
            />

            <LocationSelects
              layout="countryState"
              country={registerForm.country}
              state={registerForm.state}
              city={registerForm.city}
              onChange={onRegisterLocationChange}
              fieldComponent={LocationFieldWrap}
              inputStyle={LOCATION_INPUT_STYLE}
              selectStyle={LOCATION_SELECT_STYLE}
              onFocus={onLocationFocus}
              onBlur={onLocationBlur}
            />

            <div className="hc-row hc-reg-row hc-country-mobile-row">
              <LocationSelects
                layout="cityOnly"
                country={registerForm.country}
                state={registerForm.state}
                city={registerForm.city}
                onChange={onRegisterLocationChange}
                fieldComponent={LocationFieldWrap}
                inputStyle={LOCATION_INPUT_STYLE}
                selectStyle={LOCATION_SELECT_STYLE}
                onFocus={onLocationFocus}
                onBlur={onLocationBlur}
              />
              <div className="hc-field-wrap hc-mobile-field">
                <label htmlFor="patient-register-mobile" style={VISUALLY_HIDDEN}>
                  Phone
                </label>
                <PhoneInputField
                  inputId="patient-register-mobile"
                  inputName="patientRegisterMobile"
                  searchInputId="patient-register-mobile-country-search"
                  searchInputName="patientRegisterMobileCountrySearch"
                  value={registerForm.mobile}
                  onChange={(ph, meta) => {
                    const mobile = registerCountryGuard.mobileChanged(ph, meta?.dial);
                    setRegisterForm((p) => ({ ...p, mobile }));
                  }}
                  onCountryChange={({ code }) => {
                    registerCountryGuard.phoneCountryChanged(code);
                    const name = isoToCountryName(code);
                    if (!name) return;
                    setRegisterForm((p) =>
                      p.country === name ? p : { ...p, country: name, state: "", city: "" },
                    );
                  }}
                  forceCountryCode={countryNameToIso(registerForm.country)}
                  defaultCountry={countryNameToIso(registerForm.country) || FALLBACK_COUNTRY.iso}
                  placeholder="Phone"
                  required
                  maxLength={15}
                  limitIndianNumber
                />
              </div>
            </div>

            <div className="hc-pw-wrapper">
              <label
                htmlFor="patient-register-password"
                style={VISUALLY_HIDDEN}
              >
                Password
              </label>
              <input aria-invalid={formError && isRegister ? "true" : undefined} aria-describedby={formError && isRegister ? "hc-register-error" : undefined} autoComplete="new-password"
                id="patient-register-password"
                name="patientRegisterPassword"
                className="hc-input"
                type={showPasswords.register ? "text" : "password"}
                placeholder="Example: MySecurePass@123!"
                value={registerForm.password}
                onChange={(e) =>
                  setRegisterForm((p) => ({ ...p, password: e.target.value }))
                }
                required
              />
              <button
                type="button"
                className="hc-pw-toggle"
                onClick={() =>
                  setShowPasswords((p) => ({ ...p, register: !p.register }))
                }
                tabIndex={-1}
              >
                <EyeIcon open={showPasswords.register} />
              </button>
            </div>
            <p
              className={`hc-pw-requirements${registerPasswordError ? " hc-pw-requirements--error" : ""}`}
            >
              {registerPasswordError || PASSWORD_REQUIREMENTS}
            </p>

            <div className="hc-consent-row">
              <label
                htmlFor="patient-register-terms"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="patient-register-terms"
                  name="patientRegisterTerms"
                  type="checkbox"
                  checked={registerForm.terms}
                  onChange={(e) =>
                    setRegisterForm((p) => ({
                      ...p,
                      terms: e.target.checked,
                    }))
                  }
                  required
                />
                <a href="/terms-of-service" target="_blank" rel="noreferrer">
                  Terms of Service
                </a>
              </label>
              <label
                htmlFor="patient-register-privacy-consent"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="patient-register-privacy-consent"
                  name="patientRegisterPrivacyConsent"
                  type="checkbox"
                  checked={registerForm.privacyConsent}
                  onChange={(e) =>
                    setRegisterForm((p) => ({
                      ...p,
                      privacyConsent: e.target.checked,
                    }))
                  }
                  required
                />
                <a href="/privacy-policy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>
              </label>
              <label
                htmlFor="patient-register-hipaa-consent"
                className="hc-terms hc-consent-terms"
              >
                <input
                  id="patient-register-hipaa-consent"
                  name="patientRegisterHipaaConsent"
                  type="checkbox"
                  checked={registerForm.hipaaConsent}
                  onChange={(e) =>
                    setRegisterForm((p) => ({
                      ...p,
                      hipaaConsent: e.target.checked,
                    }))
                  }
                  required
                />
                <a
                  href="/hipaa-notice-of-privacy-practices"
                  target="_blank"
                  rel="noreferrer"
                >
                  HIPAA Consent
                </a>
              </label>
            </div>

            <button
              type="submit"
              className="hc-btn hc-btn--primary hc-btn--full"
              disabled={loading}
            >
              {loading ? "Sending OTP…" : "Create Account"}
            </button>

            <div className="hc-mobile-switch">
              <p>Already have an account?</p>
              <button
                type="button"
                className="hc-btn hc-btn--outline"
                onClick={() => {
                  setIsRegister(false);
                  clrErr();
                }}
              >
                Sign In
              </button>
            </div>
          </form>
        </div>

        {/* ── LOGIN FORM ───────────────────────────────────────── */}
        <div className="hc-form-box hc-form-box--login">
          <form onSubmit={handleLoginSubmit} className="hc-form hc-login-form">
            <LoginHeading className="hc-heading">Welcome Back</LoginHeading>
            <p className="hc-form-subtitle">
              Sign in to continue your healthcare journey
            </p>

            {googleEnabled && (
              <div className="hc-social-links">
                <button
                  type="button"
                  className="hc-google-btn"
                  onClick={() => initiateGoogleLogin()}
                >
                  <GoogleIcon /> Continue with Google
                </button>
              </div>
            )}

            {formSuccess && (
              <div className="hc-success-msg">
                <span>&#10003;</span> {formSuccess}
              </div>
            )}
            {formError && <p className="hc-form-error" id="hc-login-error" role={isRegister ? undefined : "alert"}>{formError}</p>}
            {googleEnabled && <span className="hc-divider-text">or use your email</span>}

            <label htmlFor="patient-login-email" style={VISUALLY_HIDDEN}>
              Email Address
            </label>
            <input aria-invalid={formError && !isRegister ? "true" : undefined} aria-describedby={formError && !isRegister ? "hc-login-error" : undefined} autoComplete="email"
              id="patient-login-email"
              name="patientLoginEmail"
              className="hc-input"
              type="email"
              placeholder="Email Address"
              value={loginForm.email}
              onChange={(e) =>
                setLoginForm((p) => ({ ...p, email: e.target.value }))
              }
              required
            />
            <div className="hc-pw-wrapper">
              <label htmlFor="patient-login-password" style={VISUALLY_HIDDEN}>
                Password
              </label>
              <input aria-invalid={formError && !isRegister ? "true" : undefined} aria-describedby={formError && !isRegister ? "hc-login-error" : undefined} autoComplete="current-password"
                id="patient-login-password"
                name="patientLoginPassword"
                className="hc-input"
                type={showPasswords.login ? "text" : "password"}
                placeholder="Password"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm((p) => ({ ...p, password: e.target.value }))
                }
                required
              />
              <button
                type="button"
                className="hc-pw-toggle"
                onClick={() =>
                  setShowPasswords((p) => ({ ...p, login: !p.login }))
                }
                tabIndex={-1}
              >
                <EyeIcon open={showPasswords.login} />
              </button>
            </div>

            <button
              type="button"
              className="hc-forgot-link"
              onClick={() => {
                setView("forgot-email");
                clrErr();
              }}
            >
              Forgot your password?
            </button>

            <button
              type="submit"
              className="hc-btn hc-btn--primary"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>

            <div className="hc-mobile-switch">
              <p>Don't have an account?</p>
              <button
                type="button"
                className="hc-btn hc-btn--outline"
                onClick={() => {
                  setIsRegister(true);
                  clrErr();
                }}
              >
                Sign Up
              </button>
            </div>
          </form>
        </div>

        {/* ── SLIDING PANEL ─────────────────────────────────────── */}
        <div className="hc-panel-wrapper">
          <div className="hc-panel">
            <div className="hc-panel-content hc-panel-content--left">
              <div className="hc-panel-badge">👋</div>
              <h2 className="hc-panel-heading">Welcome Back!</h2>
              <p className="hc-panel-text">
                Stay connected — log in with your credentials and continue your
                healthcare experience.
              </p>
              <button
                className="hc-btn hc-btn--ghost"
                onClick={() => setIsRegister(false)}
              >
                Sign In
              </button>
            </div>
            <div className="hc-panel-content hc-panel-content--right">
              <div className="hc-panel-badge">🩺</div>
              <h2 className="hc-panel-heading">Join Humancare Connect</h2>
              <p className="hc-panel-text">
                Connect with top doctors, manage appointments, and take control
                of your health today.
              </p>
              <button
                className="hc-btn hc-btn--ghost"
                onClick={() => setIsRegister(true)}
              >
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
