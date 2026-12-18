import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Country } from "country-state-city";
import api from "../../api";
import AdminAppointmentStatusActions from "../../components/AdminAppointmentStatusActions";
import { useAdmin } from "../../context/AdminContext";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { useToast } from "../../components/ui/Toast";
import useBookingActions from "./appointments/useBookingActions";
import BookingActionModals from "./appointments/BookingActionModals";
import RescheduleHistory from "./appointments/RescheduleHistory";
import * as bookingApi from "./appointments/bookingApi";
import { listKindOf, listLabelOf, listPathOf, listUrlFor } from "./appointments/assignPageLogic";
import { useNavActive } from "./adminNavActive";
import { canReschedule } from "./appointments/bookingFormat";
import { caseHrefOf, COVERED_FEE, doctorActionOf, originallyWith, patientHrefOf, whiteLabelPanelFields } from "./whiteLabelDetails";
import "./AdminAppointments.css";
import "./WhiteLabelDetails.css";

function getCountryName(isoCode) {
  if (!isoCode) return "";
  const country = Country.getCountryByCode(isoCode);
  return country?.name || isoCode;
}

// `currency` is the booking paymentCurrency ("usd" / "eur" / "gbp" / "inr"); a booking without one is USD.
function formatMoney(value, currency = "usd") {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "-";
  const code = String(currency || "usd").toUpperCase();
  const shown = ["USD", "EUR", "GBP", "INR"].includes(code) ? code : "USD";
  return new Intl.NumberFormat(shown === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency: shown,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatBytes(value) {
  const size = Number(value);
  if (!Number.isFinite(size) || size <= 0) return "";
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getLocalTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function legacyAppointmentInstant(appointment) {
  if (!appointment?.date || !appointment?.time) return null;
  const match = String(appointment.time)
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  const date = new Date(`${appointment.date}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
}

function appointmentInstant(appointment) {
  const utc = appointment?.appointmentDateTimeUtc
    ? new Date(appointment.appointmentDateTimeUtc)
    : null;
  if (utc && !Number.isNaN(utc.getTime())) return utc;
  return legacyAppointmentInstant(appointment);
}

function formatInTimezone(date, timezone) {
  if (!date) return "-";
  const timeZone = timezone || "UTC";
  const options = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone,
    timeZoneName: "short",
  };
  try {
    return new Intl.DateTimeFormat("en-IN", options).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-IN", {
      ...options,
      timeZone: "UTC",
    }).format(date);
  }
}

function InfoTile({ label, value }) {
  return (
    <div className="adp-info-tile">
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  );
}

function formatPatientId(value) {
  if (value === undefined || value === null || value === "") return "";
  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) {
    return String(numeric).padStart(5, "0");
  }
  return String(value);
}

const FLOW = [
  { key: "upcoming", label: "Upcoming" },
  { key: "assigned", label: "Assigned" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "complete", label: "Complete" },
];

function canonicalStatus(status) {
  if (status === "requested") return "upcoming";
  if (status === "completed") return "complete";
  return status || "upcoming";
}

function statusLabel(status) {
  const key = canonicalStatus(status);
  return FLOW.find((item) => item.key === key)?.label || status || "-";
}

function Section({ title, children }) {
  return (
    <section className="adp-detail-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default function AdminAppointmentDetails() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { admin } = useAdmin();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  // The booking as an Appointments-list row (status, doctor, reschedule count) for the Reschedule dialog; `tick` reloads
  // everything after a reschedule.
  const [row, setRow] = useState(null);
  const [tick, setTick] = useState(0);
  // A white label house call or clinic visit belongs to its own request list: that is where Back goes and which menu entry stays lit.
  const listBooking = row || appointment;
  // Back returns to the list as the admin left it: its status, page and search travel in ?from (assignPageLogic.js).
  const [searchParams] = useSearchParams();
  const from = searchParams.get("from") || "";
  const backToList = listUrlFor(from, listBooking);
  const whiteLabel = Boolean(row?.covered || appointment?.billing?.type === "partner");
  useNavActive(listBooking ? listPathOf(listKindOf(listBooking)) : "");
  const actions = useBookingActions({ reload: () => setTick((n) => n + 1) });

  useEffect(() => {
    let alive = true;

    async function loadAppointment() {
      if (tick === 0) setLoading(true);
      setError("");
      try {
        const [res, rowRes] = await Promise.all([
          api.get(`/api/appointments/${id}`),
          bookingApi.getBookingRow(id).catch(() => null),
        ]);
        if (alive) {
          setAppointment(res.data);
          setRow(rowRes?.data?.booking || null);
        }
      } catch (err) {
        console.error("Failed to load appointment", err);
        if (alive)
          setError(err.response?.data?.msg || "Failed to load appointment.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadAppointment();
    return () => {
      alive = false;
    };
  }, [id, tick]);

  // Super admin only, and only for a category consultation (a regular appointment is cancelled, never deleted).
  const deleteBooking = async () => {
    const ok = await confirm({
      title: "Delete this consultation?",
      message:
        "It is removed for good. Nothing is refunded and nobody is notified. To keep a record, cancel it from the Appointments list instead.",
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/bookings/${id}`);
      toast.success("Consultation deleted.");
      navigate("/admin-dashboard/appointments?tab=all", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.msg || "Could not delete the consultation.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="adp-page">
        <div className="adp-loading">
          <div className="adp-spinner" />
          <p>Loading appointment...</p>
        </div>
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="adp-page">
        <div className="adp-empty">
          <h3>Appointment unavailable</h3>
          <p>{error || "The appointment could not be found."}</p>
          <Link className="adp-view-btn" to={backToList}>
            Back to appointments
          </Link>
        </div>
      </div>
    );
  }

  const patientDetails = appointment.patientDetails || {};
  const reports = Array.isArray(appointment.medicalReports)
    ? appointment.medicalReports
    : [];
  const currentStatus = canonicalStatus(appointment.status);
  const currentStepIndex = FLOW.findIndex((step) => step.key === currentStatus);
  const instant = appointmentInstant(appointment);
  const patientTimezone = appointment.patientTimezone || "UTC";
  const doctorTimezone =
    appointment.doctorTimezone || appointment.doctorMeta?.timezone || "UTC";
  const adminTimezone = getLocalTimezone();
  const userId =
    formatPatientId(appointment.patientId?.patientId) ||
    appointment.patientId?._id ||
    appointment.patientId ||
    "-";
  const doctorId =
    appointment.doctorId?.doctorId ||
    appointment.doctorId?._id ||
    appointment.doctorId ||
    "-";
  // A white label booking stores where the patient said they are (city, state, country as typed or chosen).
  const userLocation = appointment.patientCountry
    ? [appointment.patientCity, appointment.patientState, appointment.patientCountry].filter(Boolean).join(", ")
    : [
    appointment.patientDetails?.city || appointment.patientId?.city,
    getCountryName(
      appointment.patientDetails?.country || appointment.patientId?.country,
    ),
  ]
    .filter(Boolean)
    .join(", ");
  const doctorLocation = [
    appointment.doctorMeta?.city,
    getCountryName(appointment.doctorMeta?.country),
  ]
    .filter(Boolean)
    .join(", ");
  const doctorPhone = [
    appointment.doctorMeta?.countryCode,
    appointment.doctorMeta?.phoneNumber,
  ]
    .filter(Boolean)
    .join(" ");

  // White label bookings only: the case and patient buttons, the assign / alternate action and the case panel.
  const closedStatus = ["complete", "completed"].includes(appointment.status) ? "complete" : appointment.status === "cancelled" ? "cancelled" : "";
  const doctorAction = whiteLabel ? doctorActionOf(row && closedStatus ? { ...row, status: closedStatus } : row, appointment._id, from) : null;
  const caseHref = whiteLabel ? caseHrefOf(row, appointment) : "";
  const patientHref = whiteLabel ? patientHrefOf(appointment) : "";
  const originalDoctor = whiteLabel && !closedStatus ? originallyWith(row) : "";

  return (
    <div className="adp-page">
      {whiteLabel && (caseHref || patientHref) && (
        <div className="adp-wl-primary">
          {caseHref && (
            <Link className="adp-alt-btn adp-wl-primary__btn" to={caseHref}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Partner case &amp; messages
            </Link>
          )}
          {patientHref && (
            <Link className="adp-alt-btn adp-wl-primary__btn" to={patientHref}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              Patient details
            </Link>
          )}
        </div>
      )}
      <div className="adp-detail-hero">
        {/* <div>
          <span className="adp-eyebrow">Appointment Details</span>
          <h1 className="adp-title">Appointment Information</h1>
          <p className="adp-sub">{appointment.patientId?.name || "Patient"} - {appointment.category || "General care"} - {appointment.specialty || "Specialty pending"}</p>
        </div> */}
        <div className="adp-detail-actions">
          <Link className="adp-back-button" to={backToList}>
            Back to {listLabelOf(listKindOf(listBooking))}
          </Link>
          <Link
            className="adp-alt-btn"
            to={`/admin-dashboard/appointments/${appointment._id}/call-report`}
          >
            View call report
          </Link>
          {/* A normal booking is assigned from the Appointments list; a white label one also here, with the same rules. */}
          {doctorAction && (
            <Link className="adp-back-button" to={doctorAction.href}>
              {doctorAction.label}
            </Link>
          )}
          {row && canReschedule(row) && (
            <button type="button" className="adp-alt-btn" onClick={() => actions.handlers.reschedule(row)}>
              Reschedule
            </button>
          )}
          {admin?.role === "superadmin" && appointment.isCategoryConsultation && (
            <button type="button" className="adp-alt-btn" disabled={deleting} onClick={deleteBooking}>
              {deleting ? "Deleting..." : "Delete"}
            </button>
          )}
          <AdminAppointmentStatusActions
            appointmentId={appointment._id}
            status={appointment.status}
            onChanged={(status) => setAppointment((current) => ({ ...current, status }))}
          />
        </div>
      </div>

      {/* <div className="adp-detail-summary">
        <InfoTile label="Status" value={statusLabel(appointment.status)} />
        <InfoTile label="UTC Appointment Time" value={instant ? instant.toISOString() : "-"} />
        <InfoTile label="Patient Timezone" value={patientTimezone} />
        <InfoTile label="Fee" value={formatMoney(appointment.consultationPrice || appointment.paymentAmount / 100)} />
      </div> */}

      <div className="adp-detail-grid">
        <Section title="Appointment Details">
          <div className="adp-info-grid">
            <InfoTile label="Patient ID" value={userId} />
            <InfoTile label="User Name" value={appointment.patientId?.name} />
            <InfoTile label="Doctor ID" value={doctorId} />
            <InfoTile label="Appointment ID" value={appointment._id} />
            <InfoTile
              label="Doctor Name"
              value={
                originalDoctor ? (
                  <>
                    {appointment.doctorId?.name || "Unassigned"}
                    <span className="adp-wl-sub">{originalDoctor}</span>
                  </>
                ) : (
                  appointment.doctorId?.name || "Unassigned"
                )
              }
            />
            <InfoTile
              label="Doctor Specialty"
              value={appointment.doctorMeta?.specialty || appointment.specialty}
            />
            <InfoTile
              label="Patient Problem / Condition"
              value={appointment.problem || appointment.condition}
            />
            <InfoTile
              label="User Consultation Date & Time"
              value={
                <>
                  {formatInTimezone(instant, patientTimezone)}
                  {appointment.asap && <span className="adp-asap-badge" title="Asked for the earliest time">ASAP</span>}
                </>
              }
            />
            <InfoTile
              label="Doctor Consultation Date & Time"
              value={formatInTimezone(instant, doctorTimezone)}
            />
            <InfoTile
              label="Admin Consultation Date & Time"
              value={formatInTimezone(instant, adminTimezone)}
            />
            <InfoTile label="Status" value={statusLabel(appointment.status)} />
            <InfoTile
              label="Consultation Fee"
              value={
                whiteLabel
                  ? COVERED_FEE
                  : formatMoney(
                      appointment.consultationPrice ||
                      appointment.paymentAmount / 100,
                      appointment.paymentCurrency,
                    )
              }
            />
          </div>
          {/* <div className="adp-detail-note">
            <span>Timezone Handling</span>
            <p>Appointments are stored as a UTC timestamp and rendered in the patient, doctor, and admin timezones to avoid cross-country scheduling drift.</p>
          </div> */}
        </Section>

        {whiteLabel && (
          <Section title="White Label Case">
            <div className="adp-info-grid">
              {whiteLabelPanelFields(row, appointment).map((f) => (
                <InfoTile key={f.label} label={f.label} value={f.value} />
              ))}
            </div>
          </Section>
        )}

        <Section title="User Details">
          <div className="adp-info-grid">
            <InfoTile
              label="Gender"
              value={patientDetails.gender || appointment.patientId?.gender}
            />
            <InfoTile
              label="Date of Birth"
              value={patientDetails.dob || appointment.patientId?.dob}
            />
            <InfoTile label="Location" value={userLocation} />
            <InfoTile
              label="State / Province"
              value={appointment.patientState || patientDetails.state || appointment.patientId?.state}
            />
            <InfoTile
              label="Phone Number"
              value={appointment.patientId?.mobile || patientDetails.phone}
            />
            <InfoTile
              label="Email ID"
              value={appointment.patientId?.email || patientDetails.email}
            />
            <InfoTile label="Timezone" value={patientTimezone} />
          </div>
        </Section>

        <Section title="Doctor Details">
          <div className="adp-info-grid">
            <InfoTile
              label="Doctor Name"
              value={appointment.doctorId?.name || "Unassigned"}
            />
            <InfoTile
              label="Specialization"
              value={appointment.doctorMeta?.specialty || appointment.specialty}
            />
            <InfoTile label="Location" value={doctorLocation} />
            <InfoTile
              label="Doctor Email ID"
              value={appointment.doctorId?.email}
            />
            <InfoTile label="Doctor Phone Number" value={doctorPhone} />
            <InfoTile label="Timezone" value={doctorTimezone} />
          </div>
        </Section>

        {/* <Section title="Timeline">
          <div className="adp-timeline">
            {FLOW.map((step, index) => {
              const done = currentStepIndex >= index;
              const active = currentStepIndex === index;
              return (
                <div key={step.key} className={`adp-timeline-step ${done ? "adp-timeline-step--done" : ""} ${active ? "adp-timeline-step--active" : ""}`}>
                  <span>{index + 1}</span>
                  <strong>{step.label}</strong>
                </div>
              );
            })}
          </div>
          {appointment.assignedBy?.assignedAt && (
            <p className="adp-muted">
              Assigned by {appointment.assignedBy?.name || appointment.assignedBy?.email || "Admin"} on {new Date(appointment.assignedBy.assignedAt).toLocaleString("en-IN")}
            </p>
          )}
        </Section> */}

        <Section title={`Reschedule history${row?.rescheduleCount ? ` (${row.rescheduleCount})` : ""}`}>
          <RescheduleHistory id={id} reloadKey={tick} />
        </Section>

        <Section title="Medical Reports">
          {reports.length === 0 ? (
            <p className="adp-muted">No medical reports attached.</p>
          ) : (
            <div className="adp-report-grid">
              {reports.map((report, index) => (
                <a
                  key={`${report.url}-${index}`}
                  href={report.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="adp-report-card"
                >
                  <strong>{report.name || `Report ${index + 1}`}</strong>
                  <span>
                    {report.type || "File"} {formatBytes(report.size)}
                  </span>
                </a>
              ))}
            </div>
          )}
        </Section>
      </div>
      <BookingActionModals actions={actions} />
    </div>
  );
}
