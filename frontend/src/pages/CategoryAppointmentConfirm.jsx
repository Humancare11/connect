import { useState, useEffect, useRef } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import api from "../api";
import { withBookingSource } from "../utils/bookingSource";
import HealthcareIcon from "../components/HealthcareIcon";
import { PaymentStep } from "./AppointmentBookingForm";
import { useAuth } from "../context/AuthContext";
import { useSiteCurrency } from "../context/CurrencyContext";
import { usePrices, usePricingMeta } from "../context/PricingContext";
import PriceText from "../components/PriceText";
import { selectionPriceInfo } from "../utils/currencyDisplay";
import { useServiceRecord } from "../hooks/useServicePrice";
import { uploadFileDirectToS3 } from "../utils/directUpload";
import {
  readPendingBooking,
  savePendingBooking,
  clearPendingBooking,
  BOOKING_RESUME_KEY,
  getClientTimezone,
  toAppointmentUtc,
  formatDisplayDate,
  formatPrice,
  paymentFields,
} from "../utils/booking";
import "./Appointment.css";
import useModalA11y from "../hooks/useModalA11y";
import ReportFileList from "../components/ReportFileList";
import PatientDetailsStep from "../components/booking/PatientDetailsStep";
import { profileIsComplete } from "../utils/patientProfile";
import { track, bookingServiceType } from "../analytics/track";

// The title of the "Next Availability" option on the intake's timing step (CategoryConsultant).
const NEXT_AVAILABILITY_LABEL = "Next Availability";

export default function CategoryAppointmentConfirm() {
  const { user, loading: authLoading } = useAuth();
  const { currency: siteCurrency, loading: currencyLoading } = useSiteCurrency();
  const prices = usePrices();
  const { loading: pricesLoading } = usePricingMeta();
  const navigate = useNavigate();
  const pending = readPendingBooking();

  const [selection, setSelection] = useState(pending?.selection || null);
  const [livePrice, setLivePrice] = useState(pending?.selection?.cost ?? null);
  const [notes] = useState(
    pending?.formData?.notes || pending?.formData?.concern || "",
  );
  const [time] = useState(
    pending?.formData?.time || pending?.formData?.slot || "",
  );
  // "Next Availability" bookings never had a slot picked — show that
  // explicitly (on the details step and the payment summary) instead of a blank "—" time row.
  const isNextAvailability = !time && pending?.formData?.urgency !== "flexible";
  const displayTime = time || (isNextAvailability ? NEXT_AVAILABILITY_LABEL : "");
  const [date, setDate] = useState(pending?.formData?.date || "");
  const [stage, setStage] = useState("form"); // form | details | payment | confirming | success
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);
  const [reports, setReports] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const [confirmErr, setConfirmErr] = useState("");
  // Why the last upload failed, shown under the upload box on the details step (confirmErr is only shown from the payment step on).
  const [uploadErr, setUploadErr] = useState("");
  // Set by the server when some attached files could not be attached to the (created, paid) booking.
  const [reportsWarning, setReportsWarning] = useState("");
  const [showConsentModal, setShowConsentModal] = useState(false);
  const consentModalRef = useRef(null);
  useModalA11y(consentModalRef, showConsentModal, () => setShowConsentModal(false));
  const [consents, setConsents] = useState({
    agree: false,
    age: false,
  });
  const allConsentsChecked = Object.values(consents).every(Boolean);
  const toggleConsent = (key) =>
    setConsents((prev) => ({ ...prev, [key]: !prev[key] }));

  // Resume flow if user had to log in mid-way
  useEffect(() => {
    if (authLoading || !user) return;
    if (sessionStorage.getItem(BOOKING_RESUME_KEY) !== "1") return;
    sessionStorage.removeItem(BOOKING_RESUME_KEY);
    const p = readPendingBooking();
    if (p?.selection) setSelection(p.selection);
    if (p?.formData?.date) setDate(p.formData.date);
    track("booking_step", { step_name: profileIsComplete(user) ? "payment" : "details", service_type: bookingServiceType(p?.selection) });
    setStage(profileIsComplete(user) ? "payment" : "details");
  }, [authLoading, user]);

  // The price shown, in the currency the server decided for this visitor (display only: the server prices the payment itself).
  // A service booking is priced from the service's own record (its EUR / GBP / INR price), like a category from the price table.
  const service = useServiceRecord(selection?.isServiceBooking ? selection.catId : "");
  const priceInfo = selectionPriceInfo({
    selection: selection ? { ...selection, cost: livePrice } : null,
    prices,
    currency: siteCurrency,
    currencyLoading,
    pricesLoading,
    serviceRecord: service.record,
    serviceLoading: service.loading,
  });

  // Always confirm the price against the DB before charging the patient
  useEffect(() => {
    if (!selection?.catLabel) return;
    const fetchLivePrice = async () => {
      try {
        const response = await api.get("/api/appointment-tree");
        const category = response.data.find(
          (item) => item.name === selection.catLabel,
        );
        if (category && category.price !== undefined) {
          setLivePrice(category.price);
        }
      } catch (error) {
        console.error("Failed to refresh pricing:", error);
      }
    };
    fetchLivePrice();
  }, [selection?.catLabel]);

  if (authLoading) {
    return (
      <div className="ap-page">
        <div className="ap-card">
          <div className="ap-confirming">
            <span className="ap-spinner ap-spinner--lg" />
            <p>Loading…</p>
          </div>
        </div>
      </div>
    );
  }

  if (!selection) return <Navigate to="/category-consultant" replace />;
  if (!user && stage !== "form") {
    return (
      <Navigate
        to="/login"
        state={{ from: "/appointment-booking/category-confirm" }}
        replace
      />
    );
  }

  const handleProceedClick = () => {
    setConsents({ agree: false, age: false });
    setShowConsentModal(true);
  };

  const uploadFiles = async (fileList) => {
    setUploading(true);
    setUploadErr("");
    const results = [];
    const failed = [];
    for (const file of Array.from(fileList)) {
      try {
        const uploaded = await uploadFileDirectToS3(file);
        results.push({
          url: uploaded.url,
          key: uploaded.key,
          // the name the patient picked, even if the storage answer carries none
          name: uploaded.name || file.name,
          type: uploaded.type || file.type,
          size: uploaded.size || file.size,
        });
      } catch {
        failed.push(file.name);
      }
    }
    if (failed.length) setUploadErr(`Failed to upload ${failed.map((n) => `"${n}"`).join(", ")}. Max 10 MB.`);
    setReports((prev) => [...prev, ...results]);
    setUploading(false);
  };
  const handleFileChange = (e) => {
    if (e.target.files?.length) uploadFiles(e.target.files);
    e.target.value = "";
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  };
  const removeReport = (idx) =>
    setReports((prev) => prev.filter((_, i) => i !== idx));

  const handleConsentConfirm = () => {
    setShowConsentModal(false);
    if (!user) {
      savePendingBooking({ selection, formData: { notes, date, time } });
      sessionStorage.setItem(BOOKING_RESUME_KEY, "1");
      navigate("/login", {
        state: {
          from: "/appointment-booking/category-confirm",
          resumeBooking: true,
        },
        replace: true,
      });
      return;
    }
    track("booking_step", { step_name: profileIsComplete(user) ? "payment" : "details", service_type: bookingServiceType(selection) });
    setStage(profileIsComplete(user) ? "payment" : "details");
  };

  const createAppointment = async (paymentRef, gateway) => {
    track("booking_step", { step_name: "confirming", service_type: bookingServiceType(selection) });
    setStage("confirming");
    setConfirmErr("");
    try {
      if (selection?.isCategoryBooking || selection?.isServiceBooking) {
        const body = {
          concern: pending.formData.concern,
          duration: pending.formData.duration,
          severity: pending.formData.severity,
          supportType: pending.formData.supportType,
          urgency: pending.formData.urgency,
          timeWindow: pending.formData.timeWindow,
          slot: pending.formData.slot,
          date: pending.formData.date,
          medicalReports: reports,
          consultationPrice: Number(livePrice),
          categoryName: selection.categoryName || "",
          categoryId: selection.catId || "",
          specialtyName: selection.specialtyName || "",
          conditionName: selection.conditionName || "",
          serviceName: selection.serviceName || "",
          pcpName: selection.pcpName || "",
        };
        Object.assign(body, paymentFields(gateway, paymentRef));
        const created = await api.post("/api/category-consultation", withBookingSource(body));
        setReportsWarning(created.data?.warning || "");
      } else {
        const body = {
          category: selection.catLabel,
          categoryId: selection.catId || "",
          specialty: selection.specName,
          condition: selection.condName,
          consultationPrice: Number(livePrice),
          date,
          time,
          appointmentDateTimeUtc: toAppointmentUtc(date, time),
          patientTimezone: getClientTimezone(),
          problem: notes,
          medicalReports: reports,
        };
        Object.assign(body, paymentFields(gateway, paymentRef));
        const created = await api.post("/api/appointments", withBookingSource(body));
        setReportsWarning(created.data?.warning || "");
      }
      clearPendingBooking();
      track("booking_complete", { payment_provider: gateway, service_type: bookingServiceType(selection) });
      setStage("success");
    } catch (err) {
      setConfirmErr(
        err?.response?.data?.msg ||
          "Appointment creation failed after payment. Please contact support.",
      );
      setStage("payment");
    }
  };

  const stageIndex = stage === "form" || stage === "details" ? 0 : stage === "payment" ? 1 : 2;

  return (
    <div className="ap-page">
      {stage === "form" && (
        <div className="ap-page-title">
          <h1>Confirm Your Appointment</h1>
          <p>Just pick a date — we've saved the rest from your intake.</p>
        </div>
      )}

      <div className="ap-card">
        <div className="ap-hero">
          <div className="ap-hero-avatar">
            <HealthcareIcon name={selection.specIco} size={30} />
          </div>
          <div className="ap-hero-body">
            <span className="ap-hero-eyebrow">{selection.catLabel}</span>
            <h2 className="ap-hero-name">
              {selection.specName || selection.catLabel}
            </h2>
            {selection.condName && (
              <span className="ap-hero-spec">
                <HealthcareIcon name={selection.condIco} size={16} />{" "}
                {selection.condName}
              </span>
            )}
          </div>
          {stage === "form" && (
            <div className="ap-hero-fee">
              <span className="ap-hero-fee-label">Fee</span>
              <span className="ap-hero-fee-amount">
                <PriceText info={priceInfo} />
              </span>
            </div>
          )}
        </div>

        {stage !== "success" && (
          <div className="ap-progress">
            {["Details", "Payment", "Confirmed"].map((label, i) => (
              <div
                key={label}
                className={`ap-progress-step ${i < stageIndex ? "ap-progress-step--done" : ""} ${i === stageIndex ? "ap-progress-step--active" : ""}`}
              >
                <div className="ap-progress-dot">
                  {i < stageIndex ? "✓" : i + 1}
                </div>
                <span>{label}</span>
                {i < 2 && (
                  <div
                    className={`ap-progress-line ${i < stageIndex ? "ap-progress-line--done" : ""}`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {stage === "form" && (
          <div className="ap-form">
            {/* Read-only summary of what the intake already captured */}
            <div className="ap-step">
              <div className="ap-step-title" style={{ marginBottom: 8 }}>
                What you told us
              </div>
              <div className="ap-pay-summary" style={{ padding: 16 }}>
                <div className="ap-pay-summary-row">
                  <span>Concern</span>
                  <strong>{notes.split("\n")[0]}</strong>
                </div>
                <div className="ap-pay-summary-row">
                  <span>Date</span>
                  <strong>{date ? formatDisplayDate(date) : "—"}</strong>
                </div>
                <div className="ap-pay-summary-row">
                  <span>Preferred time</span>
                  <strong>{displayTime || "—"}</strong>
                </div>
              </div>
            </div>

            <div className="ap-step">
              <div className="ap-step-header">
                <span className="ap-step-num">1</span>
                <div>
                  <div className="ap-step-title">Medical Reports</div>
                  <div className="ap-step-meta">
                    Optional — PDF, Images, Word, Excel · max 10 MB each
                  </div>
                </div>
              </div>
              <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => !uploading && fileInputRef.current?.click())(e); } }}
                className={`ap-upload-zone ${dragOver ? "ap-upload-zone--over" : ""} ${uploading ? "ap-upload-zone--busy" : ""}`}
                onClick={() => !uploading && fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.txt"
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                />
                {uploading ? (
                  <div className="ap-upload-busy">
                    <span className="ap-spinner" /> Uploading…
                  </div>
                ) : (
                  <>
                    <span className="ap-upload-icon">📂</span>
                    <p className="ap-upload-text">
                      Drag & drop or{" "}
                      <span className="ap-upload-link">browse files</span>
                    </p>
                    <p className="ap-upload-sub">Max 10 MB per file</p>
                  </>
                )}
              </div>
              {uploadErr && (
                <p role="alert" className="ap-error">
                  {uploadErr}
                </p>
              )}
              <ReportFileList files={reports} onRemove={removeReport} uploaded />
            </div>

            <button
              className="ap-submit"
              type="button"
              onClick={handleProceedClick}
              disabled={priceInfo.loading}
            >
              Proceed to Payment - {priceInfo.loading ? "…" : formatPrice(priceInfo.amount, priceInfo.currency)} →
            </button>
          </div>
        )}

        {stage === "confirming" && (
          <div className="ap-confirming">
            <span className="ap-spinner ap-spinner--lg" />
            <p>Creating your appointment…</p>
          </div>
        )}

        {stage === "details" && (
          <PatientDetailsStep
            onSaved={() => {
              track("booking_step", { step_name: "payment", service_type: bookingServiceType(selection) });
              setStage("payment");
            }}
            onBack={() => {
              setStage("form");
              setConfirmErr("");
            }}
          />
        )}

        {stage === "payment" && (
          <PaymentStep
            priceInfo={priceInfo}
            selection={selection}
            formData={{ notes, date, time: displayTime }}
            uploadedReports={reports}
            onBack={() => {
              setStage("form");
              setConfirmErr("");
            }}
            onProfileIncomplete={() => {
              track("booking_step", { step_name: "details", service_type: bookingServiceType(selection) });
              setStage("details");
            }}
            onComplete={(paymentRef, gateway) =>
              createAppointment(paymentRef, gateway)
            }
          />
        )}

        {confirmErr && stage !== "form" && (
          <p role="alert" className="ap-error" style={{ margin: "0 28px 20px" }}>
            {confirmErr}
          </p>
        )}

        {stage === "success" && (
          <div className="ap-success">
            <div className="ap-success-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="ap-success-title">Appointment Requested!</h3>
            <p className="ap-success-sub">
              Payment confirmed. Our team will review and assign a doctor
              shortly.
            </p>
            {reportsWarning && (
              <p role="alert" className="ap-error" data-testid="reports-warning">
                {reportsWarning}
              </p>
            )}
            <Link
              to="/user/appointments"
              className="ap-submit"
              style={{
                display: "block",
                textAlign: "center",
                textDecoration: "none",
              }}
            >
              View My Appointments
            </Link>
          </div>
        )}
        {showConsentModal && (
          <div
            className="ap-modal-overlay"
            onClick={() => setShowConsentModal(false)}
          >
            <div
              className="ap-modal"
              ref={consentModalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ap-consent-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ap-modal-header">
                <div className="ap-modal-title" id="ap-consent-title">Patient Informed Consent</div>
                <button
                  type="button"
                  className="ap-modal-close"
                  onClick={() => setShowConsentModal(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="ap-modal-body">
                <div className="ap-consent-scroll">
                  <p className="ap-consent-text">
                    <strong>Patient Informed Consent:</strong> By booking this
                    appointment, you consent to receive telehealth services from
                    licensed physicians through Humancare Connect. You
                    understand that (1) telehealth is not a substitute for
                    in-person care in all situations; (2) physicians on this
                    platform are independent contractors; (3) in a medical
                    emergency, call 911 immediately. You have read and agree to
                    our Telehealth Informed Consent policy.
                  </p>
                </div>
                <div className="ap-consent-checks" style={{ marginTop: 12 }}>
                  {[
                    {
                      key: "agree",
                      label: "I agree to the ",
                      parts: [
                        {
                          text: "Telehealth Informed Consent",
                          href: "/telehealth-informed-consent",
                        },
                        { text: ", " },
                        { text: "Terms of Service", href: "/terms-of-service" },
                        { text: ", " },
                        { text: "Privacy Policy", href: "/privacy-policy" },
                        { text: ", and " },
                        {
                          text: "HIPAA Notice of Privacy Practices",
                          href: "/hipaa-notice-of-privacy-practices",
                        },
                      ],
                    },
                    {
                      key: "age",
                      label: "I confirm I am 18 years of age or older",
                    },
                  ].map(({ key, label, parts }) => (
                    <label
                      key={key}
                      htmlFor={`consent-${key}`}
                      className="ap-consent-row"
                    >
                      <input
                        type="checkbox"
                        id={`consent-${key}`}
                        name={`consent-${key}`}
                        className="ap-consent-checkbox"
                        checked={consents[key]}
                        onChange={() => toggleConsent(key)}
                      />

                      <span className="ap-consent-label">
                        {label}
                        {parts?.map((part, idx) =>
                          part.href ? (
                            <a
                              key={idx}
                              href={part.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ap-consent-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {part.text}
                            </a>
                          ) : (
                            <span key={idx}>{part.text}</span>
                          ),
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="ap-modal-footer">
                <button
                  type="button"
                  className="ap-btn-outline"
                  onClick={() => setShowConsentModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="ap-submit"
                  style={{ marginTop: 0, flex: 1 }}
                  disabled={!allConsentsChecked}
                  onClick={handleConsentConfirm}
                >
                  Confirm & Continue →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
