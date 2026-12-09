// One white label appointment as the patient Appointments page shows it (pages/user/appointment.css classes), used by
// the Appointments list and by the booking page's Confirmed step. A pending request also shows the tracker:
// Request received → Sent to doctor → Doctor confirms.
import { Link } from "react-router-dom";
import { formatWhen } from "../../utils/whiteLabel/appointmentTime";
import { doctorInitial } from "../../utils/whiteLabel/dashboardFormat";
import { consultationTypeLabel, visitLine } from "../../utils/whiteLabel/consultationType";
import "../user/appointment.css";

const BADGE = { pending: "⏳ Pending", confirmed: "✅ Confirmed", completed: "✔ Completed" };

// Same wording as pendingNote() on the patient page: step 0 = no doctor yet, step 1 = waiting for the doctor.
const pendingNote = (item) => (item.step >= 1 ? "Awaiting doctor confirmation" : "Awaiting admin review and doctor assignment");

// item.step: 0 request received, 1 sent to a doctor, 2 doctor confirmed.
export function WhiteLabelTracker({ item }) {
  const steps = ["Request received", item.doctorName ? `Sent to ${item.doctorName}` : "Sent to doctor", "Doctor confirms"];
  return (
    <ol className="wl-track" aria-label="Booking progress">
      {steps.map((label, i) => {
        const state = i <= item.step ? "done" : i === item.step + 1 ? "now" : "";
        return (
          <li key={label} className={state ? `wl-track--${state}` : undefined} aria-current={state === "now" ? "step" : undefined}>
            <i aria-hidden="true">{state === "done" ? "✓" : ""}</i>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

// base: /white-label/:slug, for the Join link. Join is shown on a confirmed video appointment, as on the normal patient
// Appointments page; the server lets the patient into the call room only while the booking is confirmed.
export default function WhiteLabelAppointmentCard({ item, index = 0, base = "" }) {
  const tab = BADGE[item.stage] ? item.stage : "pending";
  const when = formatWhen(item);
  const type = item.consultationType || "video";
  const where = visitLine(type, item.visit);
  return (
    <div id={`appt-${item.id}`} className={`appt-card appt-card--${tab}`} style={{ animationDelay: `${index * 60}ms` }}>
      <div className="appt-card-left">
        {/* A neutral placeholder until a doctor is assigned, then the doctor's initial. */}
        {doctorInitial(item.doctorName) ? (
          <div className="appt-avatar" aria-hidden="true">{doctorInitial(item.doctorName)}</div>
        ) : (
          <div className="appt-avatar wl-avatar--pending" title="Doctor not assigned yet" aria-label="Doctor not assigned yet">
            ⏳
          </div>
        )}
        <div className={`appt-status-line status-line--${tab}`} />
      </div>

      <div className="appt-card-body">
        <div className="appt-card-top">
          <div className="appt-doctor-info">
            <h4 className="appt-doctor-name">{item.doctorName || "Doctor assignment pending"}</h4>
            <p className="appt-doctor-email">
              {[item.specialty, consultationTypeLabel(type)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className={`appt-badge appt-badge--${tab}`}>{BADGE[tab]}</span>
        </div>

        <div className="appt-meta">
          <div className="appt-meta-item">
            <span className="appt-meta-icon">📅</span>
            <span>{when.date || "—"}</span>
          </div>
          <div className="appt-meta-item">
            <span className="appt-meta-icon">🕐</span>
            <span>{when.time || "—"}</span>
          </div>
          {where && (
            <div className="appt-meta-item appt-problem">
              <span className="appt-meta-icon">{type === "in-clinic" ? "🏥" : "🏠"}</span>
              <span>{where}</span>
            </div>
          )}
          {item.reason && (
            <div className="appt-meta-item appt-problem">
              <span className="appt-meta-icon">🩺</span>
              <span>{item.reason}</span>
            </div>
          )}
          {item.problem && (
            <div className="appt-meta-item appt-problem">
              <span className="appt-meta-icon">📝</span>
              <span>{item.problem}</span>
            </div>
          )}
        </div>

        {tab === "pending" && <WhiteLabelTracker item={item} />}

        <div className="appt-card-actions">
          {tab === "pending" && <span className="appt-waiting-text">{pendingNote(item)}</span>}
          {tab === "confirmed" && type !== "video" && (
            <span className="appt-waiting-text">{type === "house-call" ? "The doctor will visit you at this address." : "Please visit the clinic at this time."}</span>
          )}
          {tab === "confirmed" && type === "video" && base && (
            <Link to={`${base}/call/${item.id}`} state={{ role: "user" }} className="appt-btn appt-btn--primary">
              Join Consultation
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
