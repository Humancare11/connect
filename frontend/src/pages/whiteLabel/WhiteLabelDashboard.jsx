// White label Dashboard: the patient dashboard (pages/user/Dashboard.jsx, dashboard.css) with the Support Tickets card
// replaced by "Covered by <Partner>". Data comes only from /api/white-label, scoped to this patient and partner.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchAppointments } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { formatWhen } from "../../utils/whiteLabel/appointmentTime";
import { formatPolicyDate, greeting, timeAgo } from "../../utils/whiteLabel/dashboardFormat";
import "../user/dashboard.css";

const ACTIVITY_PAGE_SIZE = 8;

// One appointment as a Recent Activity row, in the patient dashboard's wording.
function toActivity(item) {
  const when = formatWhen(item);
  const confirmed = item.stage === "confirmed";
  const completed = item.stage === "completed";
  return {
    id: item.id,
    icon: completed ? "✔" : confirmed ? "✅" : "⏳",
    title: item.doctorName ? `Appointment with ${item.doctorName}` : `${item.reason || item.specialty || "Consultation"} request`,
    detail: [when.date, when.time].filter(Boolean).join(" · ") || "Time to be confirmed",
    status: completed ? "completed" : confirmed ? "confirmed" : "pending",
    // When the request was made, so "2 hours ago" means the booking, not the consultation.
    createdAt: item.bookedAt || item.startsAt || "",
  };
}

function RecordCard({ icon, title, dot, empty, to, cta }) {
  // Prescriptions and certificates are not shared on white label pages yet, so both lists are empty for now.
  return (
    <div className="hc-dash__record-card">
      <div className="hc-dash__record-header">
        <span className="hc-dash__record-icon">{icon}</span>
        <div>
          <h4 className="hc-dash__record-title">{title}</h4>
          <p className="hc-dash__record-count">0 total</p>
        </div>
      </div>
      <div className="hc-dash__record-list">
        <div className="hc-dash__record-item wl-dash__none">
          <div className={`hc-dash__record-item-dot hc-dash__record-item-dot--${dot}`} />
          <div className="hc-dash__record-item-body">
            <span className="hc-dash__record-item-meta">{empty}</span>
          </div>
        </div>
      </div>
      <Link to={to} className="hc-dash__record-cta">{cta}</Link>
    </div>
  );
}

export default function WhiteLabelDashboard({ base }) {
  const { session, version } = useWhiteLabel();
  const { user, partner, policy } = session;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const openAppointments = () => navigate(`${base}/appointments`);

  useEffect(() => {
    let live = true;
    fetchAppointments()
      .then((data) => live && setItems(data.items || []), () => live && setItems([]))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [version]);

  const pendingCount = items.filter((i) => i.stage === "pending").length;
  const confirmedCount = items.filter((i) => i.stage === "confirmed").length;
  const completedCount = items.filter((i) => i.stage === "completed").length;

  // Newest request first.
  const activities = items.map(toActivity).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const totalPages = Math.max(1, Math.ceil(activities.length / ACTIVITY_PAGE_SIZE));
  const shown = activities.slice((Math.min(page, totalPages) - 1) * ACTIVITY_PAGE_SIZE, Math.min(page, totalPages) * ACTIVITY_PAGE_SIZE);
  const validTo = formatPolicyDate(policy.validTo);
  const bookTo = `${base}/book`;

  return (
    <div className="hc-dash__page">
      <div className="hc-dash__header">
        <div className="hc-dash__header-text">
          <p className="hc-dash__eyebrow">Humancare Connect</p>
          <h1 className="hc-dash__title">
            {greeting()}, {String(user.name || "").trim().split(/\s+/)[0] || "there"} 👋
          </h1>
          <p className="hc-dash__subtitle">Here's your health overview for today</p>
        </div>
        <Link to={bookTo} className="hc-dash__book-btn">
          <span>+</span> Book Appointment
        </Link>
      </div>

      <div className="hc-dash__overview hc-dash__overview--two">
        <div className="hc-dash__ov-card hc-dash__ov-card--appt">
          <div className="hc-dash__ov-left">
            <span className="hc-dash__ov-icon">🗓️</span>
          </div>
          <div className="hc-dash__ov-right">
            <span className="hc-dash__ov-num">{items.length}</span>
            <span className="hc-dash__ov-label">Total Appointments</span>
            <span className="hc-dash__ov-sub">
              <span>{pendingCount} pending</span>
              <span>{confirmedCount} confirmed</span>
              <span>{completedCount} completed</span>
            </span>
          </div>
        </div>

        <div className="hc-dash__ov-card hc-dash__ov-card--ticket">
          <div className="hc-dash__ov-left">
            <span className="hc-dash__ov-icon">🛡️</span>
          </div>
          <div className="hc-dash__ov-right">
            <span className="hc-dash__ov-num">₹0</span>
            <span className="hc-dash__ov-label">Covered by {partner.name}</span>
            <span className="hc-dash__ov-sub">
              {[policy.number && `Policy ${policy.number}`, validTo && `valid till ${validTo}`].filter(Boolean).join(" · ") || "You pay nothing for consultations"}
            </span>
          </div>
        </div>
      </div>

      <div className="hc-dash__section">
        <div className="hc-dash__section-header">
          <div>
            <h2 className="hc-dash__section-title">Medical Records</h2>
            <p className="hc-dash__section-sub">Prescriptions and certificates from your consultations</p>
          </div>
          <Link to={`${base}/records`} className="hc-dash__section-link">View all →</Link>
        </div>
        <div className="hc-dash__records-grid">
          <RecordCard icon="💊" title="Prescriptions" dot="rx" empty="No prescriptions yet" to={`${base}/records`} cta="View prescriptions →" />
          <RecordCard icon="📄" title="Medical Certificates" dot="cert" empty="No certificates yet" to={`${base}/records?tab=certificates`} cta="View certificates →" />
        </div>
      </div>

      <div className="hc-dash__section">
        <div className="hc-dash__section-header">
          <div>
            <h2 className="hc-dash__section-title">Recent Activity</h2>
            <p className="hc-dash__section-sub">Your latest actions across appointments and records</p>
          </div>
        </div>

        {loading ? (
          <div className="hc-dash__loading">
            <div className="hc-dash__spinner" />
            <p>Loading activity…</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="hc-dash__empty">
            <div className="hc-dash__empty-icon">📋</div>
            <h3>No activity yet</h3>
            <p>Your appointments will appear here once you book one.</p>
            <Link to={bookTo} className="hc-dash__empty-cta">Book Appointment</Link>
          </div>
        ) : (
          <ul className="hc-dash__activity-list">
            {shown.map((act) => (
              <li
                key={act.id}
                className="hc-dash__activity-item hc-dash__activity-item--clickable"
                role="button"
                tabIndex={0}
                onClick={openAppointments}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openAppointments();
                  }
                }}
              >
                <div className={`hc-dash__activity-dot hc-dash__activity-dot--${act.status}`} />
                <div className="hc-dash__activity-icon">{act.icon}</div>
                <div className="hc-dash__activity-body">
                  <span className="hc-dash__activity-title">{act.title}</span>
                  <span className="hc-dash__activity-meta">
                    <span className="hc-dash__activity-tag hc-dash__activity-tag--appointment">Appointment</span>
                    &nbsp;· {act.detail}
                  </span>
                </div>
                <span className="hc-dash__activity-time">{timeAgo(act.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}

        {!loading && totalPages > 1 && (
          <div className="hc-dash__pagination">
            <button type="button" className="hc-dash__page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              Previous
            </button>
            <div className="hc-dash__page-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`hc-dash__page-btn hc-dash__page-btn--num ${page === n ? "hc-dash__page-btn--active" : ""}`}
                  onClick={() => setPage(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <button type="button" className="hc-dash__page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
