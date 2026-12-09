// White label Dashboard: the patient dashboard (pages/user/Dashboard.jsx, dashboard.css) with the Support Tickets card
// replaced by "Covered by <Partner>". Appointments come from /api/white-label; prescriptions and certificates from the
// normal patient routes read with the white label session (the same data as My Records), all scoped to this patient.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api";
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
    tag: "appointment",
    tagText: "Appointment",
    to: "appointments",
    // When the request was made, so "2 hours ago" means the booking, not the consultation.
    createdAt: item.bookedAt || item.startsAt || "",
  };
}

const AS_WL = { authRole: "whitelabel" };
const shortDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
};
const drName = (doc) => (doc?.doctorId?.name ? `Dr. ${String(doc.doctorId.name).replace(/^dr\.?\s*/i, "")}` : "Doctor");

// A prescription or certificate as a Recent Activity row, as the patient dashboard shows them.
function toRecordActivity(doc, kind) {
  return {
    id: `${kind}-${doc._id}`,
    icon: kind === "prescription" ? "💊" : "📄",
    title: kind === "prescription" ? `Prescription from ${drName(doc)}` : `Medical certificate from ${drName(doc)}`,
    detail: doc.diagnosis || "",
    tag: "record",
    tagText: kind === "prescription" ? "Prescription" : "Certificate",
    status: "completed",
    createdAt: doc.createdAt || "",
    to: kind === "prescription" ? "records" : "records?tab=certificates",
  };
}

function RecordCard({ icon, title, dot, empty, to, cta, list, meta }) {
  return (
    <div className="hc-dash__record-card">
      <div className="hc-dash__record-header">
        <span className="hc-dash__record-icon">{icon}</span>
        <div>
          <h4 className="hc-dash__record-title">{title}</h4>
          <p className="hc-dash__record-count">{list.length} total</p>
        </div>
      </div>
      <div className="hc-dash__record-list">
        {list.length === 0 ? (
          <div className="hc-dash__record-item wl-dash__none">
            <div className={`hc-dash__record-item-dot hc-dash__record-item-dot--${dot}`} />
            <div className="hc-dash__record-item-body">
              <span className="hc-dash__record-item-meta">{empty}</span>
            </div>
          </div>
        ) : (
          list.slice(0, 3).map((doc) => (
            <div key={doc._id} className="hc-dash__record-item">
              <div className={`hc-dash__record-item-dot hc-dash__record-item-dot--${dot}`} />
              <div className="hc-dash__record-item-body">
                <span className="hc-dash__record-item-title">{doc.diagnosis}</span>
                <span className="hc-dash__record-item-meta">{meta(doc)}</span>
              </div>
            </div>
          ))
        )}
      </div>
      <Link to={to} className="hc-dash__record-cta">{cta}</Link>
    </div>
  );
}

export default function WhiteLabelDashboard({ base }) {
  const { session, version } = useWhiteLabel();
  const { user, partner, policy } = session;
  const [items, setItems] = useState([]);
  const [records, setRecords] = useState({ prescriptions: [], certificates: [] });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const openActivity = (act) => navigate(`${base}/${act.to}`);

  useEffect(() => {
    let live = true;
    const list = (url) => api.get(url, AS_WL).then((r) => (Array.isArray(r.data) ? r.data : []), () => []);
    Promise.all([
      fetchAppointments().then((data) => data.items || [], () => []),
      list("/api/medical/my-prescriptions"),
      list("/api/medical/my-certificates"),
    ]).then(([appointments, prescriptions, certificates]) => {
      if (!live) return;
      setItems(appointments);
      setRecords({ prescriptions, certificates });
      setLoading(false);
    });
    return () => { live = false; };
  }, [version]);

  const pendingCount = items.filter((i) => i.stage === "pending").length;
  const confirmedCount = items.filter((i) => i.stage === "confirmed").length;
  const completedCount = items.filter((i) => i.stage === "completed").length;

  // Newest request first.
  const activities = [
    ...items.map(toActivity),
    ...records.prescriptions.map((d) => toRecordActivity(d, "prescription")),
    ...records.certificates.map((d) => toRecordActivity(d, "certificate")),
  ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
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
          <RecordCard
            icon="💊"
            title="Prescriptions"
            dot="rx"
            empty="No prescriptions yet"
            to={`${base}/records`}
            cta="View prescriptions →"
            list={records.prescriptions}
            meta={(rx) => `${drName(rx)} · ${shortDate(rx.createdAt)}`}
          />
          <RecordCard
            icon="📄"
            title="Medical Certificates"
            dot="cert"
            empty="No certificates yet"
            to={`${base}/records?tab=certificates`}
            cta="View certificates →"
            list={records.certificates}
            meta={(cert) => `${drName(cert)} · Issued ${shortDate(cert.issuedDate || cert.createdAt)}`}
          />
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
            <p>Your appointments and records will appear here once you book one.</p>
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
                onClick={() => openActivity(act)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openActivity(act);
                  }
                }}
              >
                <div className={`hc-dash__activity-dot hc-dash__activity-dot--${act.status}`} />
                <div className="hc-dash__activity-icon">{act.icon}</div>
                <div className="hc-dash__activity-body">
                  <span className="hc-dash__activity-title">{act.title}</span>
                  <span className="hc-dash__activity-meta">
                    <span className={`hc-dash__activity-tag hc-dash__activity-tag--${act.tag}`}>{act.tagText}</span>
                    {act.detail && <>&nbsp;· {act.detail}</>}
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
