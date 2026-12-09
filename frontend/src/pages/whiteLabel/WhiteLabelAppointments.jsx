// White label Appointments: the patient Appointments page (pages/user/Appointments.jsx, appointment.css) fed from
// GET /api/white-label/appointments, which returns this patient's covered bookings (pending, confirmed and completed).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAppointments } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import WhiteLabelAppointmentCard from "./WhiteLabelAppointmentCard";
import "../user/appointment.css";

const TABS = ["pending", "confirmed", "completed"];
const EMPTY = {
  pending: ["⏳", "You have no appointments awaiting confirmation."],
  confirmed: ["✅", "No confirmed appointments right now."],
  completed: ["📋", "Your completed consultations will appear here."],
};

export default function WhiteLabelAppointments({ base }) {
  const { version } = useWhiteLabel();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("");

  useEffect(() => {
    let live = true;
    fetchAppointments()
      .then((data) => live && setItems(data.items || []), () => live && setItems([]))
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
            {list.map((item, i) => (
              <WhiteLabelAppointmentCard key={item.id} item={item} index={i} base={base} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
