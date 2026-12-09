// White label Book Appointment: the normal booking form (pages/AppointmentBookingForm.jsx, Appointment.css) with the
// payment step taken out. The partner covers the fee, so the patient types what the consultation is for instead of
// picking a category, chooses a date and time, describes the problem, may attach reports, ticks the two consent
// boxes and sends the request. Steps: 1 Details, 2 Confirmed.
//
// No payment code is imported here (no Stripe, Razorpay or PayPal). The only calls are /api/white-label and the
// report upload (/api/upload/presign), both with the white label session.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { createBooking, fetchBookingOptions, fetchClinics, fetchSlots } from "../../api/whiteLabelApi";
import { consultationTypeLabel } from "../../utils/whiteLabel/consultationType";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { uploadFileDirectToS3 } from "../../utils/directUpload";
import ReportFileList from "../../components/ReportFileList";
import WhiteLabelAppointmentCard from "./WhiteLabelAppointmentCard";
import "../Appointment.css";
import "./whiteLabelBook.css";

const REASON_MAX = 120;
const PROBLEM_MAX = 1000;
const MAX_DAYS_AHEAD = 60;
const ALLOWED_FILE = /\.(pdf|docx?|xlsx?|jpe?g|png|gif|webp)$/i;
// Must match CONSENT_VERSION in backend/services/whiteLabel/bookingService.js when this wording changes.
const CONSENT_VERSION = "wl-booking-consent-2026-12";

const CONSENTS = [
  {
    key: "telehealth",
    label: "I agree to the ",
    parts: [
      { text: "Telehealth Informed Consent", href: "/telehealth-informed-consent" },
      { text: ", " },
      { text: "Terms of Service", href: "/terms-of-service" },
      { text: ", " },
      { text: "Privacy Policy", href: "/privacy-policy" },
      { text: ", and " },
      { text: "HIPAA Notice of Privacy Practices", href: "/hipaa-notice-of-privacy-practices" },
    ],
  },
  { key: "adult", label: "I confirm I am 18 years of age or older, or the parent or legal guardian of the patient" },
];

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

// "YYYY-MM-DD" in the patient's zone, `days` from today.
function dayFromToday(tz, days = 0) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// The same date text the normal form shows: MM/DD/YYYY.
function formatDisplayDate(dateStr) {
  const [year, month, day] = String(dateStr || "").split("-");
  return year && month && day ? `${month}/${day}/${year}` : dateStr || "";
}

function formatMoney(amount, currency = "inr") {
  const code = String(currency || "inr").toUpperCase();
  try {
    return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount} ${code}`;
  }
}

const emptyForm = { reason: "", date: "", time: "", problem: "", files: [], consultationType: "video", address: "", clinicId: "" };
const ADDRESS_MAX = 300;
const TYPE_ICON = { video: "🎥", "house-call": "🏠", "in-clinic": "🏥" };
const TYPE_HINT = {
  video: "Talk to a doctor by video call.",
  "house-call": "A doctor visits you at home. We confirm the visit with you.",
  "in-clinic": "Visit a clinic near you. We confirm the visit with you.",
};

export default function WhiteLabelBook({ base }) {
  const { session } = useWhiteLabel();
  const partnerName = session?.partner?.name || "your insurer";
  const timezone = useMemo(browserZone, []);
  const today = dayFromToday(timezone);
  const lastDay = dayFromToday(timezone, MAX_DAYS_AHEAD);

  const [options, setOptions] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [consents, setConsents] = useState({ telehealth: false, adult: false });
  const [errors, setErrors] = useState({});
  const [slotState, setSlotState] = useState({ key: "", slots: [], error: "" });
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [result, setResult] = useState(null);
  const [clinicCity, setClinicCity] = useState(session?.user?.city || "");
  const [clinicState, setClinicState] = useState({ key: "", city: "", items: [], error: "" });
  const fileInputRef = useRef(null);
  const types = options?.consultationTypes?.length ? options.consultationTypes : ["video"];
  // The house call address starts as the one the partner sent, if any; the patient can change it.
  const partnerAddress = session?.user?.address || "";

  useEffect(() => {
    let live = true;
    fetchBookingOptions().then(
      (data) => live && setOptions(data),
      () => live && setOptions({ listPrice: { amount: null, currency: "inr" } })
    );
    return () => {
      live = false;
    };
  }, []);

  // Slots for the chosen date. Keyed by date + refresh so a stale answer never shows under a new date.
  const slotKey = form.date ? `${form.date}|${slotsRefresh}` : "";
  useEffect(() => {
    if (!slotKey) return undefined;
    let live = true;
    fetchSlots(form.date, timezone).then(
      (data) => live && setSlotState({ key: slotKey, slots: data.slots || [], error: "" }),
      (err) => live && setSlotState({ key: slotKey, slots: [], error: err?.response?.data?.msg || "Could not load time slots. Please try again." })
    );
    return () => {
      live = false;
    };
  }, [slotKey, form.date, timezone]);

  // Clinics, only once "Clinic" is picked. Keyed by city so a late answer for another city never shows.
  const clinicKey = form.consultationType === "in-clinic" ? `city:${clinicCity.trim().toLowerCase()}` : "";
  useEffect(() => {
    if (!clinicKey) return undefined;
    let live = true;
    fetchClinics(clinicCity.trim()).then(
      (data) => live && setClinicState({ key: clinicKey, city: data.city || "", items: data.items || [], error: "" }),
      (err) => live && setClinicState({ key: clinicKey, city: "", items: [], error: err?.response?.data?.msg || "Could not load clinics. Please try again." })
    );
    return () => {
      live = false;
    };
    // clinicCity is part of clinicKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicKey]);
  const clinicsLoading = Boolean(clinicKey) && clinicState.key !== clinicKey;
  const clinics = clinicState.key === clinicKey ? clinicState.items : [];

  const chooseType = (type) => {
    setForm((f) => ({ ...f, consultationType: type, address: type === "house-call" && !f.address ? partnerAddress : f.address }));
    setErrors((prev) => ({ ...prev, address: "", clinicId: "" }));
  };

  const slotsLoading = Boolean(slotKey) && slotState.key !== slotKey;
  const slots = slotState.key === slotKey ? slotState.slots : [];
  const availableCount = slots.filter((s) => s.available).length;

  const clearError = (key) => errors[key] && setErrors((prev) => ({ ...prev, [key]: "" }));
  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key);
  };

  const handleDateChange = (value) => {
    setForm((f) => ({ ...f, date: value, time: "" }));
    setErrors((prev) => ({ ...prev, date: "", time: "" }));
  };

  const addFiles = (list) => {
    const picked = Array.from(list || []);
    const bad = picked.find((f) => !ALLOWED_FILE.test(f.name) || f.size > 10 * 1024 * 1024);
    if (bad) setErrors((prev) => ({ ...prev, files: `"${bad.name}" is not a PDF, image, Word or Excel file under 10 MB.` }));
    const good = picked.filter((f) => ALLOWED_FILE.test(f.name) && f.size <= 10 * 1024 * 1024);
    if (good.length) setForm((f) => ({ ...f, files: [...f.files, ...good].slice(0, 10) }));
    if (!bad) clearError("files");
  };
  const removeFile = (index) => setForm((f) => ({ ...f, files: f.files.filter((_, i) => i !== index) }));

  const validate = () => {
    const next = {};
    const reason = form.reason.trim();
    if (!reason) next.reason = "Tell us what the consultation is for.";
    else if (reason.length > REASON_MAX) next.reason = `Keep this to ${REASON_MAX} characters.`;
    if (!form.date) next.date = "Please choose a date.";
    else if (form.date < today || form.date > lastDay) next.date = `Choose a date within the next ${MAX_DAYS_AHEAD} days.`;
    if (form.date && !form.time) next.time = "Please choose a time slot.";
    if (!form.problem.trim()) next.problem = "Please describe your problem.";
    if (form.consultationType === "house-call" && !form.address.trim()) next.address = "Enter the address for the house call.";
    if (form.consultationType === "in-clinic" && !form.clinicId) next.clinicId = "Choose a clinic.";
    if (!consents.telehealth || !consents.adult) next.consent = "Please tick both boxes to continue.";
    setErrors(next);
    return Object.values(next).every((v) => !v);
  };

  const send = async () => {
    if (sending || !validate()) return;
    setSending(true);
    setSendError("");
    try {
      const medicalReports = [];
      for (const file of form.files) {
        medicalReports.push(await uploadFileDirectToS3(file, { authRole: "whitelabel", purpose: "wl-booking-report" }));
      }
      const data = await createBooking({
        reason: form.reason.trim(),
        problem: form.problem.trim(),
        date: form.date,
        time: form.time,
        patientTimezone: timezone,
        consent: { telehealth: true, adult: true, version: CONSENT_VERSION },
        medicalReports,
        consultationType: form.consultationType,
        ...(form.consultationType === "house-call" ? { address: form.address.trim() } : {}),
        ...(form.consultationType === "in-clinic" ? { clinicId: form.clinicId } : {}),
      });
      setResult(data);
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    } catch (err) {
      const code = err?.response?.data?.code;
      setSendError(err?.response?.data?.msg || err?.message || "Could not send your booking request. Please try again.");
      // Someone took the last place in that slot: show the fresh slots and ask for another time.
      if (code === "invalid_clinic") setForm((f) => ({ ...f, clinicId: "" }));
      if (code === "slot_unavailable" || code === "invalid_time") {
        setForm((f) => ({ ...f, time: "" }));
        setSlotsRefresh((n) => n + 1);
      }
    } finally {
      setSending(false);
    }
  };

  const bookAnother = () => {
    setResult(null);
    setForm(emptyForm);
    setConsents({ telehealth: false, adult: false });
    setErrors({});
    setSendError("");
  };

  const price = options?.listPrice;
  const stageIndex = result ? 1 : 0;

  return (
    <div className="ap-page wl-book">
      <div className="ap-page-title">
        <h1>Book Appointment</h1>
        <p>Covered by {partnerName} · you pay ₹0</p>
      </div>

      <div className="ap-card">
        {/* ── Hero: what the consultation is for, and the fee the partner covers ── */}
        <div className="ap-hero wl-book__hero">
          <div className="ap-hero-avatar" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 3v6a5 5 0 0 0 10 0V3" />
              <path d="M10 14v2a5 5 0 0 0 10 0v-3" />
              <circle cx="20" cy="11" r="2" />
            </svg>
          </div>
          <div className="ap-hero-body wl-book__reason">
            {result ? (
              <>
                <span className="ap-hero-eyebrow">Consultation for</span>
                <h2 className="ap-hero-name">{result.appointment.reason}</h2>
              </>
            ) : (
              <>
                <label className="ap-hero-eyebrow" htmlFor="wl-book-reason">
                  Consultation for <span style={{ color: "#e11d48" }}>*</span>
                </label>
                <input
                  id="wl-book-reason"
                  className={`wl-book__reason-input${errors.reason ? " wl-book__reason-input--err" : ""}`}
                  type="text"
                  value={form.reason}
                  maxLength={REASON_MAX}
                  required
                  autoComplete="off"
                  placeholder="e.g. Fever and body ache, skin rash, child cough"
                  aria-invalid={errors.reason ? "true" : undefined}
                  aria-describedby={errors.reason ? "wl-book-reason-error" : undefined}
                  onChange={(e) => setField("reason", e.target.value)}
                />
                {errors.reason && (
                  <p className="ap-error" id="wl-book-reason-error" role="alert">
                    {errors.reason}
                  </p>
                )}
              </>
            )}
          </div>
          <div className="ap-hero-fee wl-book__fee">
            <span className="ap-hero-fee-label">Fee</span>
            <span className="ap-hero-fee-amount">
              {Number.isFinite(price?.amount) && (
                <s className="wl-book__was" aria-label={`Usual fee ${formatMoney(price.amount, price.currency)}`}>
                  {formatMoney(price.amount, price.currency)}
                </s>
              )}{" "}
              ₹0
            </span>
            <span className="wl-book__covered">Covered by {partnerName}</span>
          </div>
        </div>

        {/* ── Progress: 1 Details — 2 Confirmed ── */}
        <div className="ap-progress">
          {["Details", "Confirmed"].map((label, i) => (
            <div
              key={label}
              className={`ap-progress-step ${i < stageIndex ? "ap-progress-step--done" : ""} ${i === stageIndex ? "ap-progress-step--active" : ""}`}
            >
              <div className="ap-progress-dot">{i < stageIndex ? "✓" : i + 1}</div>
              <span>{label}</span>
              {i < 1 && <div className={`ap-progress-line ${i < stageIndex ? "ap-progress-line--done" : ""}`} />}
            </div>
          ))}
        </div>

        {!result ? (
          <div className="ap-form">
            {/* ── Consultation type (Q7): Video, plus House call / Clinic when the partner offers them ── */}
            {types.length > 1 && (
              <>
                <div className="ap-step">
                  <div className="ap-step-header">
                    <span className="ap-step-num">✦</span>
                    <div className="ap-step-title" id="wl-type-label">
                      Consultation Type <span style={{ color: "#e11d48" }}>*</span>
                    </div>
                  </div>
                  <div className="wl-type" role="radiogroup" aria-labelledby="wl-type-label">
                    {types.map((type) => (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={form.consultationType === type}
                        className={`wl-type__opt${form.consultationType === type ? " wl-type__opt--on" : ""}`}
                        onClick={() => chooseType(type)}
                      >
                        <span className="wl-type__icon" aria-hidden="true">{TYPE_ICON[type]}</span>
                        <span className="wl-type__name">{consultationTypeLabel(type)}</span>
                        <small>{TYPE_HINT[type]}</small>
                      </button>
                    ))}
                  </div>

                  {form.consultationType === "house-call" && (
                    <div className="wl-type__more">
                      <label className="ap-step-title" htmlFor="wl-book-address">Address for the visit</label>
                      <textarea
                        id="wl-book-address"
                        className="ap-textarea"
                        rows={2}
                        maxLength={ADDRESS_MAX}
                        value={form.address}
                        placeholder="House / flat, street, area, city, PIN"
                        aria-invalid={errors.address ? "true" : undefined}
                        aria-describedby={errors.address ? "wl-address-error" : undefined}
                        onChange={(e) => setField("address", e.target.value)}
                      />
                      {errors.address && <p className="ap-error" id="wl-address-error" role="alert">{errors.address}</p>}
                    </div>
                  )}

                  {form.consultationType === "in-clinic" && (
                    <div className="wl-type__more">
                      <label className="ap-step-title" htmlFor="wl-book-city">City</label>
                      <input
                        id="wl-book-city"
                        className="ap-date-input"
                        value={clinicCity}
                        maxLength={100}
                        placeholder="Your city"
                        onChange={(e) => {
                          setClinicCity(e.target.value);
                          setField("clinicId", "");
                        }}
                      />
                      {clinicsLoading ? (
                        <p className="ap-step-meta">Loading clinics…</p>
                      ) : clinicState.error ? (
                        <p className="ap-error" role="alert">{clinicState.error}</p>
                      ) : clinics.length === 0 ? (
                        <p className="ap-step-meta">{clinicCity.trim() ? `No clinics listed in ${clinicCity.trim()} yet. Try another city or choose video.` : "Enter your city to see clinics."}</p>
                      ) : (
                        <div className="wl-type__clinics" role="radiogroup" aria-label="Clinics">
                          {clinics.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              role="radio"
                              aria-checked={form.clinicId === c.id}
                              className={`wl-type__clinic${form.clinicId === c.id ? " wl-type__clinic--on" : ""}`}
                              onClick={() => setField("clinicId", c.id)}
                            >
                              <strong>{c.name}</strong>
                              <small>{c.address}</small>
                            </button>
                          ))}
                        </div>
                      )}
                      {errors.clinicId && <p className="ap-error" role="alert">{errors.clinicId}</p>}
                    </div>
                  )}
                </div>
                <div className="ap-divider" />
              </>
            )}

            {/* ── Step 1: Date ── */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">1</span>
                <div>
                  <div className="ap-step-title">
                    Appointment Date <span style={{ color: "#e11d48" }}>*</span>
                  </div>
                  {form.date && <div className="ap-step-meta">{formatDisplayDate(form.date)}</div>}
                </div>
              </div>
              <input
                aria-label="Appointment date"
                aria-invalid={errors.date ? "true" : undefined}
                aria-describedby={errors.date ? "ap-date-error" : undefined}
                className={`ap-date-input${errors.date ? " ap-date-input--err" : ""}`}
                type="date"
                lang="en-US"
                value={form.date}
                min={today}
                max={lastDay}
                onChange={(e) => handleDateChange(e.target.value)}
              />
              {errors.date && (
                <p className="ap-error" id="ap-date-error" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            {/* ── Step 2: Time slots ── */}
            {form.date ? (
              <div className="ap-step">
                <div className="ap-step-header">
                  <span className="ap-step-num">2</span>
                  <div>
                    <div className="ap-step-title">
                      Preferred Time Slot <span style={{ color: "#e11d48" }}>*</span>
                    </div>
                    <div className="ap-step-meta">
                      {slotsLoading ? "Loading slots…" : `${availableCount} of ${slots.length} slots available`}
                    </div>
                  </div>
                </div>

                {slotsLoading ? (
                  <div className="ap-step-meta">
                    <span className="ap-spinner" /> Loading…
                  </div>
                ) : slotState.error ? (
                  <p className="ap-error" role="alert">
                    {slotState.error}
                  </p>
                ) : (
                  <div className="ap-slots-grid">
                    {slots.map((slot) => {
                      const selected = form.time === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          className={`ap-slot ap-slot--${slot.available ? "available" : "past"} ${selected ? "ap-slot--selected" : ""}`}
                          onClick={() => slot.available && setField("time", slot.time)}
                          disabled={!slot.available}
                          aria-pressed={selected}
                        >
                          {slot.time}
                          {slot.reason === "passed" && <span className="ap-slot-tag">Passed</span>}
                          {slot.reason === "full" && <span className="ap-slot-tag">Full</span>}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="ap-slots-legend">
                  <span className="ap-legend-item ap-legend--avail">Available</span>
                  <span className="ap-legend-item ap-legend--sel">Selected</span>
                  <span className="ap-legend-item ap-legend--na">Unavailable</span>
                </div>
                {errors.time && (
                  <p className="ap-error" id="ap-time-error" role="alert">
                    {errors.time}
                  </p>
                )}
              </div>
            ) : (
              <div className="ap-step ap-step--locked">
                <div className="ap-step-header">
                  <span className="ap-step-num ap-step-num--inactive">2</span>
                  <div>
                    <div className="ap-step-title" style={{ color: "#9ca3af" }}>
                      Preferred Time Slot
                    </div>
                    <div className="ap-step-meta" style={{ color: "#f59e0b" }}>
                      ⚠ Select a date above to see available slots
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="ap-divider" />

            {/* ── Step 3: Problem description ── */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">3</span>
                <label className="ap-step-title" htmlFor="wl-book-problem">
                  Describe Your Problem <span style={{ color: "#e11d48" }}>*</span>
                </label>
              </div>
              <textarea
                id="wl-book-problem"
                aria-invalid={errors.problem ? "true" : undefined}
                aria-describedby={errors.problem ? "ap-notes-error" : undefined}
                className="ap-textarea"
                rows={4}
                placeholder="Briefly describe your symptoms or reason for visit…"
                value={form.problem}
                required
                maxLength={PROBLEM_MAX}
                onChange={(e) => setField("problem", e.target.value)}
              />
              <div className="ap-char-count">
                {form.problem.length}/{PROBLEM_MAX} characters
              </div>
              {errors.problem && (
                <p className="ap-error" id="ap-notes-error" role="alert">
                  {errors.problem}
                </p>
              )}
            </div>

            {/* ── Step 4: Medical reports ── */}
            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">4</span>
                <div>
                  <div className="ap-step-title">Medical Reports</div>
                  <div className="ap-step-meta">Optional — PDF, Images, Word, Excel · max 10 MB each</div>
                </div>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-label="Add medical reports"
                className={`ap-upload-zone ${dragOver ? "ap-upload-zone--over" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files?.length) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <span className="ap-upload-icon">📂</span>
                <p className="ap-upload-text">
                  Drag &amp; drop or <span className="ap-upload-link">browse files</span>
                </p>
                <p className="ap-upload-sub">Max 10 MB per file</p>
              </div>

              <ReportFileList files={form.files} onRemove={removeFile} />
              {errors.files && (
                <p className="ap-error" role="alert">
                  {errors.files}
                </p>
              )}
            </div>

            {/* ── Consent: both boxes are required ── */}
            <div className="ap-consent-checks wl-book__consent">
              {CONSENTS.map(({ key, label, parts }) => (
                <label key={key} htmlFor={`wl-consent-${key}`} className="ap-consent-row">
                  <input
                    type="checkbox"
                    id={`wl-consent-${key}`}
                    name={`wl-consent-${key}`}
                    className="ap-consent-checkbox"
                    checked={consents[key]}
                    required
                    onChange={() => {
                      setConsents((c) => ({ ...c, [key]: !c[key] }));
                      clearError("consent");
                    }}
                  />
                  <span className="ap-consent-label">
                    {label}
                    {parts?.map((part, idx) =>
                      part.href ? (
                        <a key={idx} href={part.href} target="_blank" rel="noopener noreferrer" className="ap-consent-link" onClick={(e) => e.stopPropagation()}>
                          {part.text}
                        </a>
                      ) : (
                        <span key={idx}>{part.text}</span>
                      )
                    )}
                  </span>
                </label>
              ))}
            </div>
            {errors.consent && (
              <p className="ap-error" role="alert">
                {errors.consent}
              </p>
            )}

            {sendError && (
              <p role="alert" className="ap-error">
                {sendError}
              </p>
            )}

            <button className="ap-submit" type="button" disabled={sending} onClick={send}>
              {sending ? (
                <>
                  <span className="ap-spinner ap-spinner--white" /> Sending…
                </>
              ) : (
                "Send Booking Request - ₹0 ->"
              )}
            </button>
          </div>
        ) : (
          <div className="ap-success wl-book__done">
            <div className="ap-success-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="ap-success-title">Booking request sent</h3>
            <p className="ap-success-sub">
              Covered by {partnerName}, you pay ₹0. Our team will pick a doctor for you, and you will see it here when the doctor
              confirms your time.
            </p>
            {result.warning && (
              <p role="alert" className="ap-error" data-testid="reports-warning">
                {result.warning}
              </p>
            )}

            <div className="wl-book__card">
              <WhiteLabelAppointmentCard item={result.appointment} />
            </div>

            <Link to={`${base}/appointments`} className="ap-submit" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
              View My Appointments
            </Link>
            <button type="button" className="ap-btn-outline" style={{ marginTop: 10 }} onClick={bookAnother}>
              Book Another Appointment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
