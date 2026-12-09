// White label Appointments: the patient Appointments page (pages/user/Appointments.jsx, appointment.css) fed from
// /api/white-label/appointments/upcoming. That endpoint returns pending and confirmed bookings only, so the Completed
// tab stays empty until completed bookings are shared on white label pages.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchUpcoming } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { formatWhen } from "../../utils/whiteLabel/appointmentTime";
import "../user/appointment.css";

const TABS = ["pending", "confirmed", "completed"];
const MODE = { video: "Video consultation", house_call: "House call", clinic: "Clinic visit" };
const BADGE = { pending: "⏳ Pending", confirmed: "✅ Confirmed", completed: "✔ Completed" };
const EMPTY = {
  pending: ["⏳", "You have no appointments awaiting confirmation."],
  confirmed: ["✅", "No confirmed appointments right now."],
  completed: ["📋", "Your completed consultations will appear here."],
};

// Same wording as pendingNote() on the patient page: step 0 = no doctor yet, step 1 = waiting for the doctor.
const pendingNote = (item) => (item.step >= 1 ? "Awaiting doctor confirmation" : "Awaiting admin review and doctor assignment");

export default function WhiteLabelAppointments({ base }) {
  const { version } = useWhiteLabel();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("");

  useEffect(() => {
    let live = true;
    fetchUpcoming()
      .then((rows) => live && setItems(rows), () => live && setItems([]))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [version]);

  const groups = { pending: [], confirmed: [], completed: [] };
  for (const item of items) (groups[item.stage] || groups.pending).push(item);
  // Open on Confirmed (as the patient page does) when there is something to join, else on Pending.
  const tab = activeTab || (groups.confirmed.length ? "confirmed" : "pending");
  const list = groups[tab];
  const bookTo = `${base}/book`;

  return (
    <div className="appt-page">
      <div className="appt-header">
        <div className="appt-header-text">
          <p className="appt-eyebrow">Humancare connect</p>
          <h1 className="appt-title">My Appointments</h1>
          <p className="appt-subtitle">Track, manage and connect with your doctors</p>
        </div>
        <Link to={bookTo} className="appt-book-btn">
          <span className="appt-book-icon">+</span>
          Book Appointment
        </Link>
      </div>

      <div className="appt-stats">
        {TABS.map((key, i) => (
          <div key={key} style={{ display: "contents" }}>
            {i > 0 && <div className="appt-stat-divider" />}
            <div className="appt-stat-card">
              <span className="appt-stat-num">{groups[key].length}</span>
              <span className="appt-stat-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
              <div className={`appt-stat-dot ${key}-dot`} />
            </div>
          </div>
        ))}
      </div>

      <div className="appt-tabs">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            className={`appt-tab ${tab === key ? "active" : ""} tab-${key}`}
            onClick={() => setActiveTab(key)}
            aria-pressed={tab === key}
          >
            <span className="tab-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
            <span className="tab-count">{groups[key].length}</span>
          </button>
        ))}
      </div>

      <div className="appt-content">
        {loading ? (
          <div className="appt-loading">
            <div className="appt-spinner" />
            <p>Fetching your appointments…</p>
          </div>
        ) : list.length === 0 ? (
          <div className="appt-empty">
            <div className="appt-empty-icon">{EMPTY[tab][0]}</div>
            <h3>No {tab} appointments</h3>
            <p>{EMPTY[tab][1]}</p>
            {tab !== "completed" ? (
              <Link to={bookTo} className="appt-empty-cta">Book Appointment</Link>
            ) : (
              <Link to={`${base}/records`} className="appt-empty-cta">View Medical Records</Link>
            )}
          </div>
        ) : (
          <div className="appt-list">
            {list.map((item, i) => {
              const when = formatWhen(item);
              return (
                <div id={`appt-${item.id}`} className={`appt-card appt-card--${tab}`} key={item.id} style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="appt-card-left">
                    <div className="appt-avatar">{item.doctorName ? item.doctorName.trim().charAt(0).toUpperCase() : "D"}</div>
                    <div className={`appt-status-line status-line--${tab}`} />
                  </div>

                  <div className="appt-card-body">
                    <div className="appt-card-top">
                      <div className="appt-doctor-info">
                        <h4 className="appt-doctor-name">{item.doctorName || "Doctor assignment pending"}</h4>
                        <p className="appt-doctor-email">
                          {[item.specialty, MODE[item.consultationType] || MODE.video].filter(Boolean).join(" · ")}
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
                      {(item.problem || item.reason) && (
                        <div className="appt-meta-item appt-problem">
                          <span className="appt-meta-icon">📝</span>
                          <span>{item.problem || item.reason}</span>
                        </div>
                      )}
                    </div>

                    <div className="appt-card-actions">
                      {tab === "pending" && <span className="appt-waiting-text">{pendingNote(item)}</span>}
                      {tab === "confirmed" && (
                        // The white label call screen is a later phase; until then the button is shown but inactive.
                        <button type="button" className="appt-btn appt-btn--primary" disabled aria-disabled="true" title="Coming next">
                          Join Consultation
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
