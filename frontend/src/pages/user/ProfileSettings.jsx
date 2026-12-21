import { useEffect, useState } from "react";
import { Country } from "country-state-city";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import PhoneInputField, { parseValue as parsePhoneValue } from "../../components/PhoneInputField";
import LocationSelects from "../../components/LocationSelects";
import { getMobileError } from "../../utils/phone";
import { alternateEmailError } from "../../utils/patientProfile";
import DeleteAccountSection from "../../components/DeleteAccountSection";
import Button from "../../components/ui/Button";

function getCountryName(isoCode) {
  if (!isoCode) return "";
  const country = Country.getCountryByCode(isoCode);
  return country?.name || isoCode;
}

/* ── shared glass style objects ── */
const glassCard = {
  background: "rgba(255,255,255,0.60)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.82)",
  boxShadow:
    "0 8px 32px rgba(8,58,176,0.12), 0 2px 8px rgba(8,58,176,0.06), inset 0 1px 0 rgba(255,255,255,0.95)",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "13px 14px 13px 44px",
  background: "rgba(255,255,255,0.62)",
  backdropFilter: "blur(10px)",
  WebkitBackdropFilter: "blur(10px)",
  border: "1.5px solid rgba(203,213,225,0.80)",
  borderRadius: "13px",
  outline: "none",
  color: "#0b0443",
  fontFamily: "var(--font-secondary)",
  fontSize: "14px",
  fontWeight: 400,
  transition: "all 0.2s ease",
};

const selectStyle = {
  ...inputStyle,
  cursor: "pointer",
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236b7ca3' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 14px center",
  paddingRight: "36px",
  appearance: "none",
  WebkitAppearance: "none",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

// "+91" with no digits after it is what the phone widget holds while empty.
const isBlankMobile = (value) => !value || parsePhoneValue(value).local === "";

/* ── Field wrapper ── */
function Field({ label, required, icon, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <label
        style={{
          fontSize: "11px",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#6b7ca3",
          fontFamily: "var(--font-secondary)",
        }}
      >
        {label}
        {required && (
          <span style={{ color: "#3b82f6", marginLeft: "3px" }}>*</span>
        )}
      </label>
      <div style={{ position: "relative" }}>
        {icon && (
          <span
            style={{
              position: "absolute",
              left: "15px",
              top: "50%",
              transform: "translateY(-50%)",
              fontSize: "15px",
              pointerEvents: "none",
              zIndex: 1,
            }}
          >
            {icon}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}

/* ── Meta info row ── */
function MetaRow({ icon, label, value }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
        padding: "9px 12px",
        background: "rgba(255,255,255,0.45)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,0.65)",
        borderRadius: "10px",
      }}
    >
      <span style={{ fontSize: "16px", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
      <div>
        <p
          style={{
            fontSize: "10px",
            color: "#6b7ca3",
            fontWeight: 700,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
            margin: "0 0 2px",
            fontFamily: "var(--font-secondary)",
          }}
        >
          {label}
        </p>
        <p style={{ fontSize: "13px", color: "#0b0443", margin: 0, fontWeight: 500 }}>
          {value}
        </p>
      </div>
    </div>
  );
}

function formatPatientId(value) {
  if (value === undefined || value === null || value === "") return "—";
  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) {
    return String(numeric).padStart(5, "0");
  }
  return String(value);
}

/* ══════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════ */
export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);
  const [error, setError]   = useState("");
  const [formData, setFormData] = useState({
    name: "", email: "", alternateEmail: "", mobile: "", gender: "", dob: "", country: "", state: "", city: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name:           user.name           || "",
        email:          user.email          || "",
        alternateEmail: user.alternateEmail || "",
        mobile:         user.mobile         || "",
        gender:         user.gender         || "",
        dob:            user.dob            || "",
        country:        user.country        || "",
        state:          user.state          || "",
        city:           user.city           || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setSaved(false);
    setError("");
  };

  const handleReset = () => {
    if (user) {
      setFormData({
        name:           user.name           || "",
        email:          user.email          || "",
        alternateEmail: user.alternateEmail || "",
        mobile:         user.mobile         || "",
        gender:         user.gender         || "",
        dob:            user.dob            || "",
        country:        user.country        || "",
        state:          user.state          || "",
        city:           user.city           || "",
      });
    }
    setSaved(false);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const altEmailErr = alternateEmailError(formData.alternateEmail, user.email);
      if (altEmailErr) throw new Error(altEmailErr);

      // Mobile is only re-validated when the user changed it, so a legacy
      // number they didn't touch never blocks saving other fields. Once a
      // number exists it can be replaced but not removed (the server agrees).
      const storedMobile = String(user.mobile || "").trim();
      if (formData.mobile.trim() !== storedMobile) {
        if (isBlankMobile(formData.mobile)) {
          if (storedMobile) throw new Error("Mobile number cannot be removed.");
        } else {
          const mobileError = getMobileError(formData.mobile);
          if (mobileError) throw new Error(mobileError);
        }
      }

      const { email: _registeredEmail, ...rest } = formData;
      const payload = {
        ...rest,
        alternateEmail: formData.alternateEmail.trim().toLowerCase(),
      };
      if (isBlankMobile(payload.mobile) && !storedMobile) payload.mobile = "";
      const res = await api.put("/api/auth/update-profile", payload);
      // Use the server's copy so normalised values (mobile, state names,
      // locationSource) show exactly as stored.
      updateUser({ ...user, ...(res.data?.user || formData) });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Failed to update profile:", err);
      setError(
        err?.response?.data?.msg || err?.message || "Failed to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const getMemberSince = () => {
    if (!user?.createdAt) return "—";
    return new Date(user.createdAt).toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
    });
  };

  const getAge = () => {
    if (!formData.dob) return null;
    const diff = Date.now() - new Date(formData.dob).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  };

  if (!user) return null;

  /* ── focus handler for inputs ── */
  const onFocus = (e) => {
    e.target.style.borderColor = "rgba(59,130,246,0.65)";
    e.target.style.background  = "rgba(255,255,255,0.88)";
    e.target.style.boxShadow   = "0 0 0 3px rgba(59,130,246,0.13)";
  };
  const onBlur = (e) => {
    e.target.style.borderColor = "rgba(203,213,225,0.80)";
    e.target.style.background  = "rgba(255,255,255,0.62)";
    e.target.style.boxShadow   = "none";
  };

  return (
    <>
      <style>{`
        
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: #94a3b8 !important; }
        select option { background: #fff; color: #0b0443; }
        @keyframes ps-fadein { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        @keyframes ps-spin   { to { transform: rotate(360deg); } }
        .ps-fadein { animation: ps-fadein 0.25s ease; }
        .ps-phone .pif-control { height: 47px; min-height: 47px; border-radius: 13px; background: rgba(255,255,255,0.62); border: 1.5px solid rgba(203,213,225,0.80); }
        .ps-phone .pif-control.is-active { border-color: rgba(59,130,246,0.65); background: rgba(255,255,255,0.88); box-shadow: 0 0 0 3px rgba(59,130,246,0.13); }
        .ps-phone .pif-input { font-family: var(--font-secondary); color: #0b0443; }
        .ps-page { width: 100%; min-width: 0; }
        .ps-form-row > * { min-width: 0; }
        .ps-phone { width: 100%; min-width: 0; }
        .ps-phone .pif-input { min-width: 0; }
        @media (max-width: 760px) {
          .ps-form-row { grid-template-columns: minmax(0, 1fr) !important; }
        }
        @media (max-width: 580px) {
          /* 16px stops iOS Safari zooming in when the field is focused */
          .ps-form-row select,
          .ps-form-row input,
          .ps-phone .pif-input { font-size: 16px !important; }
          .ps-form-row select { height: 47px; text-overflow: ellipsis; }
          .ps-phone .pif-country-trigger { min-width: 64px; padding: 0 8px; }
        }
        @media (max-width: 860px) {
          .ps-body   { grid-template-columns: 1fr !important; }
          .ps-body   { gap: 16px !important; }
          .ps-avatar-card { flex-direction: row !important; flex-wrap: wrap !important; padding: 22px 24px !important; }
          .ps-avatar-card-center { align-items: flex-start !important; text-align: left !important; }
          .ps-avatar-divider { display: none !important; }
          .ps-meta-grid { flex-direction: row !important; flex-wrap: wrap !important; }
          .ps-meta-grid > div { flex: 1 1 150px; min-width: 0; }
          .ps-sticky { position: static !important; }
        }
        @media (max-width: 580px) {
          .ps-page { padding: 0 2px; }
          .ps-body { gap: 14px !important; }
          .ps-avatar-card { padding: 16px 14px !important; gap: 12px !important; }
          .ps-avatar-card-center {
            display: grid !important;
            grid-template-columns: 64px minmax(0, 1fr);
            align-items: center !important;
            column-gap: 12px;
            row-gap: 3px;
            min-width: 0;
            flex: 1 1 100%;
          }
          .ps-avatar-card-center > div:first-child {
            grid-column: 1;
            grid-row: 1 / span 3;
            width: 64px !important;
            height: 64px !important;
            margin: 0 !important;
            border-radius: 18px !important;
          }
          .ps-avatar-card-center > div:first-child > div {
            width: 52px !important;
            height: 52px !important;
            border-radius: 15px !important;
            font-size: 24px !important;
          }
          .ps-avatar-card-center > p,
          .ps-avatar-card-center > span {
            grid-column: 2;
            text-align: left !important;
            overflow-wrap: anywhere;
          }
          .ps-avatar-card-center > h3 { grid-column: 2; grid-row: 1; text-align: left !important; overflow-wrap: anywhere; }
          .ps-avatar-card-center > p { grid-row: 2; }
          .ps-avatar-card-center > span { grid-row: 3; justify-self: start; margin-top: 2px !important; }
          .ps-meta-grid > div { flex-basis: 135px; }
          .ps-meta-grid > div > div { min-width: 0; }
          .ps-meta-grid > div p:last-child { overflow-wrap: anywhere; }
          .ps-form-row { grid-template-columns: 1fr !important; }
          .ps-form-row-half { max-width: 100% !important; }
          .ps-form-body { padding: 20px 18px 24px !important; }
          .ps-card-head { padding: 20px 18px 16px !important; }
          .ps-fadein { margin-left: 18px !important; margin-right: 18px !important; }
          .ps-actions { flex-direction: column-reverse !important; }
          .ps-actions > button { width: 100% !important; justify-content: center !important; }
        }
        @media (max-width: 320px) {
          .ps-page { padding: 0 !important; }
          .ps-avatar-card { padding: 14px 10px !important; }
          .ps-avatar-card-center { grid-template-columns: 52px minmax(0, 1fr); column-gap: 8px; }
          .ps-avatar-card-center > div:first-child { width: 52px !important; height: 52px !important; border-radius: 14px !important; }
          .ps-avatar-card-center > div:first-child > div { width: 42px !important; height: 42px !important; font-size: 20px !important; }
          .ps-meta-grid > div { flex-basis: 100%; }
          .ps-form-body { padding: 16px 12px 20px !important; }
          .ps-card-head { padding: 16px 12px 14px !important; }
          .ps-fadein { margin-left: 12px !important; margin-right: 12px !important; }
        }
      `}</style>

      <div className="ps-page" style={{ fontFamily: "var(--font-secondary)", color: "#0b0443", maxWidth: "980px", margin: "0 auto" }}>

        {/* ══ TWO-COLUMN BODY ══ */}
        <div
          className="ps-body"
          style={{ display: "grid", gridTemplateColumns: "268px 1fr", gap: "24px", alignItems: "start" }}
        >

          {/* ── LEFT: Avatar Card ── */}
          <div className="ps-sticky" style={{ position: "sticky", top: "88px" }}>
            <div
              className="ps-avatar-card"
              style={{
                ...glassCard,
                borderRadius: "22px",
                padding: "32px 24px 26px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "6px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Blue accent strip */}
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: "#01164a", borderRadius: "22px 22px 0 0" }} />
              {/* Shine */}
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "1px", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)", pointerEvents: "none" }} />

              {/* Avatar ring */}
              <div
                className="ps-avatar-card-center"
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", marginTop: "8px" }}
              >
                <div style={{
                  width: "84px", height: "84px", borderRadius: "22px",
                  background: "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(8,58,176,0.10))",
                  backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
                  border: "1.5px solid rgba(59,130,246,0.28)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: "12px",
                  boxShadow: "0 4px 20px rgba(59,130,246,0.16)",
                }}>
                  <div style={{
                    width: "68px", height: "68px", borderRadius: "18px",
                    background: "rgba(59,130,246,0.14)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "28px", fontWeight: 800, color: "#1d4ed8",
                  }}>
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                </div>

                <h3 style={{ fontFamily: "var(--font-primary)", fontSize: "15px", fontWeight: 700, color: "#0b0443", margin: 0, textAlign: "center" }}>
                  {user?.name}
                </h3>
                <p style={{ fontSize: "12px", color: "#6b7ca3", margin: 0, textAlign: "center", wordBreak: "break-all" }}>
                  {user?.email}
                </p>

                {/* Patient badge */}
                <span style={{
                  marginTop: "8px", padding: "3px 14px", borderRadius: "50px",
                  background: "rgba(59,130,246,0.10)",
                  backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
                  color: "#1d4ed8", border: "1px solid rgba(59,130,246,0.24)",
                  fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase",
                }}>
                  Patient
                </span>
              </div>

              {/* Divider */}
              <div className="ps-avatar-divider" style={{ width: "100%", height: "1px", background: "rgba(255,255,255,0.65)", margin: "14px 0 8px" }} />

              {/* Meta rows */}
              <div className="ps-meta-grid" style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
                <MetaRow icon="🆔" label="Patient ID" value={formatPatientId(user.patientId)} />
                {formData.gender && (
                  <MetaRow icon="👤" label="Gender" value={formData.gender} />
                )}
                {getAge() && (
                  <MetaRow icon="🎂" label="Age" value={`${getAge()} years old`} />
                )}
                {formData.mobile && (
                  <MetaRow icon="📞" label="Mobile" value={formData.mobile} />
                )}
                {formData.country && (
                  <MetaRow icon="🌍" label="Country" value={getCountryName(formData.country)} />
                )}
                {formData.state && (
                  <MetaRow icon="📍" label="State / Province" value={formData.state} />
                )}
                {formData.city && (
                  <MetaRow icon="🏙️" label="City" value={formData.city} />
                )}
              </div>
            </div>
          </div>

          {/* ── RIGHT: Form Card + Delete account ── */}
          <div style={{ minWidth: 0 }}>
          <div style={{ ...glassCard, borderRadius: "22px", overflow: "hidden", position: "relative" }}>
            {/* Blue accent strip */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: "linear-gradient(90deg, #083ab0, #3b82f6)" }} />
            {/* Shine */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "1px", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)", pointerEvents: "none", zIndex: 1 }} />

            {/* Card header */}
            <div
              className="ps-card-head"
              style={{ padding: "28px 28px 22px", borderBottom: "1px solid rgba(255,255,255,0.65)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div style={{
                  width: "46px", height: "46px", borderRadius: "14px",
                  background: "linear-gradient(135deg, rgba(59,130,246,0.14), rgba(8,58,176,0.09))",
                  border: "1px solid rgba(59,130,246,0.22)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#1d4ed8", flexShrink: 0,
                  boxShadow: "0 2px 10px rgba(59,130,246,0.12)",
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                </div>
                <div>
                  <h2 style={{ fontFamily: "var(--font-primary)", fontSize: "17px", fontWeight: 700, color: "#0b0443", margin: "0 0 3px" }}>
                    Personal Information
                  </h2>
                  <p style={{ fontSize: "13px", color: "#6b7ca3", margin: 0 }}>
                    Update your details below and save
                  </p>
                </div>
              </div>
            </div>

            {/* Toasts */}
            {saved && (
              <div className="ps-fadein" style={{ margin: "20px 28px 0", padding: "13px 18px", borderRadius: "12px", background: "rgba(239,246,255,0.92)", border: "1px solid rgba(147,197,253,0.70)", color: "#1d4ed8", fontSize: "13px", fontWeight: 600, backdropFilter: "blur(8px)" }}>
                ✅ Profile updated successfully!
              </div>
            )}
            {error && (
              <div role="alert" className="ps-fadein" style={{ margin: "20px 28px 0", padding: "13px 18px", borderRadius: "12px", background: "rgba(254,242,242,0.92)", border: "1px solid rgba(252,165,165,0.70)", color: "#dc2626", fontSize: "13px", fontWeight: 600, backdropFilter: "blur(8px)" }}>
                ⚠️ {error}
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="ps-form-body"
              style={{ padding: "26px 28px 28px", display: "flex", flexDirection: "column", gap: "20px" }}
            >

              {/* Row 1: Name + Registered Email (read-only) */}
              <div className="ps-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                <Field label="Full Name" required icon="👤">
                  <input autoComplete="name"
                    style={inputStyle} type="text" id="name" name="name"
                    value={formData.name} onChange={handleChange}
                    placeholder="Your full name" required
                    onFocus={onFocus} onBlur={onBlur}
                  />
                </Field>
                <Field label="Registered Email Address" required icon="✉️">
                  <input autoComplete="email"
                    style={{ ...inputStyle, opacity: 0.78, cursor: "not-allowed" }} type="email" id="email" name="email"
                    value={formData.email} readOnly disabled
                    title="Registered email address cannot be changed"
                  />
                </Field>
              </div>

              {/* Row 1b: Alternate Email (optional) */}
              <div className="ps-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                <Field label="Alternate Email Address (optional)" icon="📧">
                  <input autoComplete="email"
                    style={inputStyle} type="email" id="alternateEmail" name="alternateEmail"
                    value={formData.alternateEmail} onChange={handleChange}
                    placeholder="alternate@email.com" maxLength={254}
                    onFocus={onFocus} onBlur={onBlur}
                  />
                </Field>
              </div>

              {/* Row 2: Mobile + Gender */}
              <div className="ps-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                <Field label="Mobile Number" required={Boolean(user.mobile)}>
                  <div className="ps-phone">
                    <PhoneInputField
                      inputId="mobile"
                      inputName="mobile"
                      searchInputId="mobile-country-search"
                      searchInputName="mobileCountrySearch"
                      value={formData.mobile}
                      onChange={(ph) => {
                        setFormData((prev) => ({ ...prev, mobile: ph }));
                        setSaved(false);
                        setError("");
                      }}
                      defaultCountry="IN"
                      placeholder="Mobile number"
                      required={Boolean(user.mobile)}
                      maxLength={15}
                      limitIndianNumber
                    />
                  </div>
                </Field>
                <Field label={user.gender ? "Gender" : "Gender (optional)"} icon="⚧">
                  <select autoComplete="sex"
                    style={selectStyle}
                    id="gender" name="gender"
                    value={formData.gender} onChange={handleChange}
                    required={Boolean(user.gender)}
                    onFocus={onFocus} onBlur={onBlur}
                  >
                    {/* Once saved, gender can be changed but not removed (bookings rely on it). */}
                    {!user.gender && <option value="">Select gender</option>}
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
              </div>

              {/* Row 3: DOB (optional) */}
              <div className="ps-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
                <Field label={user.dob ? "Date of Birth" : "Date of Birth (optional)"} icon="🎂">
                  <input autoComplete="bday"
                    style={inputStyle} type="date" id="dob" name="dob"
                    value={formData.dob} onChange={handleChange}
                    required={Boolean(user.dob)}
                    min="1900-01-01" max={todayISO()}
                    onFocus={onFocus} onBlur={onBlur}
                  />
                </Field>
              </div>

              {/* Rows 4-5: Country → State / Province → City */}
              <LocationSelects
                country={formData.country}
                state={formData.state}
                city={formData.city}
                onChange={(loc) => {
                  setFormData((prev) => ({ ...prev, ...loc }));
                  setSaved(false);
                  setError("");
                }}
                fieldComponent={Field}
                inputStyle={inputStyle}
                selectStyle={selectStyle}
                onFocus={onFocus}
                onBlur={onBlur}
              />
              {user.locationSource === "ip" && (
                <p style={{ fontSize: "12px", color: "#6b7ca3", margin: "-8px 0 0" }}>
                  📍 We estimated your location from your internet connection. Please confirm or correct it.
                </p>
              )}

              {/* Actions */}
              <div
                className="ps-actions"
                style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px", paddingTop: "14px", marginTop: "4px", borderTop: "1px solid rgba(255,255,255,0.65)" }}
              >
                {/* Ghost reset */}
                <Button variant="secondary"
                  type="button"
                  onClick={handleReset}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.5"/>
                  </svg>
                  Reset
                </Button>

                {/* Primary save */}
                <Button variant="primary" loading={saving}
                  type="submit"
                >
                  {saving ? "Saving…" : saved ? "✅ Saved!" : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                        <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
                      </svg>
                      Save Changes
                    </>
                  )}
                </Button>
              </div>

            </form>
          </div>

          <DeleteAccountSection />
          </div>

        </div>
      </div>
    </>
  );
}
