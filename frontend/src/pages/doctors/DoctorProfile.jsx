import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { useDoctorAuth } from "../../context/DoctorAuthContext";
import { rejectedFeeText } from "./pendingChanges";
import { stateName } from "./enrollment/fieldRules";
import DoctorProfileView from "./DoctorProfileView";
import DoctorProfileEditForm from "./DoctorProfileEditForm";
import "./DoctorEnrollments.css";
import "./DoctorProfile.css";
import SignaturePanel from "../../components/SignaturePanel";
import useDoctorSignature from "../../hooks/useDoctorSignature";

// The record holds a state code, or a name from older forms.
const getStateName = (state, country) => stateName(country, state);


const DOCUMENT_FIELDS = new Set([
  "profilePhoto",
  "idProof",
  "degreeFile",
  "medicalLicenseFile",
  "malpracticeInsuranceFile",
]);

const REQUEST_META = {
  pending: {
    label: "Profile Update Pending",
    bg: "#fffbeb",
    border: "#fde68a",
    color: "#92400e",
    text: "Your submitted profile changes are waiting for admin review. Your dashboard access remains active.",
  },
  approved: {
    label: "Profile Update Approved",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    color: "#166534",
    text: "Your latest profile update request was approved.",
  },
  rejected: {
    label: "Profile Update Rejected",
    bg: "#fff1f2",
    border: "#fecdd3",
    color: "#991b1b",
    text: "Your latest profile update request was rejected. Your previously approved profile remains active.",
  },
};

// ─── Unique prefix: drprofile__  (prevents any global CSS collision) ───
const CSS = `
/* ════ SCOPE: drprofile__ ════ */

/* Page shell */
.drprofile__wrap { max-width:980px; margin:0 auto; padding-bottom:40px; }
.drprofile__topnav { display:flex; align-items:center; justify-content:space-between; gap:14px; margin-bottom:24px; }
.drprofile__kicker { font-size:12px; color:#94a3b8; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
.drprofile__title  { margin:0; font-size:20px; font-weight:800; color:#0f172a; }

/* Hero banner */
.drprofile__hero { background:linear-gradient(135deg,#1e3a5f 0%,#1d4ed8 100%); border-radius:16px; padding:24px 28px; margin-bottom:20px; display:flex; align-items:flex-start; gap:20px; flex-wrap:wrap; }
.drprofile__avatar { width:72px; height:72px; border-radius:50%; overflow:hidden; border:2.5px solid rgba(255,255,255,.5); flex-shrink:0; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.18); color:#fff; font-size:26px; font-weight:800; }
.drprofile__avatar img { width:100%; height:100%; object-fit:cover; display:block; }
.drprofile__hero-main { flex:1; min-width:200px; }
.drprofile__hero-name { font-size:22px; font-weight:800; color:#fff; margin:0 0 4px; }
.drprofile__hero-meta { font-size:14px; color:rgba(255,255,255,.85); margin:0 0 4px; }
.drprofile__chipbox { display:flex; flex-direction:column; gap:8px; align-items:flex-end; }
.drprofile__chip { display:inline-flex; align-items:center; justify-content:center; border-radius:50px; padding:5px 14px; font-size:12px; font-weight:700; white-space:nowrap; }
.drprofile__chip-ghost { background:rgba(255,255,255,.15); color:#fff; border:1px solid rgba(255,255,255,.3); }

/* Section card: icon+title header at top, content below */
.drprofile__card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 16px;
}
.drprofile__card-head {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid #f1f5f9;
}
.drprofile__card-head-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}
.drprofile__card-head-title {
  font-size: 15px;
  font-weight: 800;
  color: #1e293b;
  margin: 0;
}
.drprofile__card-body { padding: 24px; }

/* Edit section card — same top-header look */
.drprofile__edit-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 16px;
}
.drprofile__edit-card-head {
  padding: 16px 24px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
}
.drprofile__edit-card-head h4 { margin:0; font-size:15px; font-weight:800; color:#1e293b; }
.drprofile__edit-card-body { padding: 24px; }

/* 4-column read grid */
.drprofile__grid-read {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

/* Edit grids */
.drprofile__grid      { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:16px 24px; }
.drprofile__grid-wide { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px 20px; }

/* Read field */
.drprofile__read { display:flex; flex-direction:column; gap:4px; min-width:0; }
.drprofile__read label { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:.05em; }
.drprofile__read span  { font-size:14px; color:#0f172a; line-height:1.5; word-break:break-word; }
.drprofile__read span.drprofile__empty { color:#cbd5e1; font-style:italic; }

/* Edit field */
.drprofile__field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.drprofile__field label { display:block; font-size:12px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.04em; margin-bottom:5px; }
.drprofile__field input,
.drprofile__field select,
.drprofile__field textarea {
  width:100%; box-sizing:border-box; border:1.5px solid #e2e8f0; border-radius:8px;
  padding:9px 12px; font:inherit; font-size:14px; color:#0f172a; background:#fff;
  outline:none; transition:border-color .2s;
}
.drprofile__field select {
  appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 12px center; padding-right:32px; cursor:pointer;
}
.drprofile__field textarea { min-height:110px; resize:vertical; line-height:1.55; }
.drprofile__field input:focus,
.drprofile__field select:focus,
.drprofile__field textarea:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.1); }

/* Buttons */
.drprofile__actions { display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap; }
.drprofile__btn { border:none; border-radius:8px; padding:9px 16px; font:inherit; font-size:13px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:7px; }
.drprofile__btn:disabled { opacity:.6; cursor:not-allowed; }
.drprofile__btn-primary   { background:#2563eb; color:#fff; }
.drprofile__btn-soft      { background:#eff6ff; color:#1d4ed8; border:1.5px solid #bfdbfe; }
.drprofile__btn-secondary { background:#fff; color:#334155; border:1.5px solid #e2e8f0; }

/* Notice banners */
.drprofile__notice       { border:1px solid; border-radius:12px; padding:14px 18px; margin-bottom:18px; }
.drprofile__notice-title { margin:0 0 4px; font-size:14px; font-weight:800; }
.drprofile__notice-text  { margin:0; font-size:13px; line-height:1.55; }

/* Document cards */
.drprofile__doc          { display:flex; flex-direction:column; gap:12px; padding:16px 18px; border-radius:12px; border:1.5px solid #e2e8f0; background:#fafafa; }
.drprofile__doc-has-file { border-color:#86efac !important; background:#f0fdf4 !important; }
.drprofile__doc-label    { font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:.05em; margin-bottom:4px; }
.drprofile__doc-name     { font-size:13px; color:#1e293b; word-break:break-all; line-height:1.45; }

/* Photo upload row */
.drprofile__upload-row   { display:flex; align-items:center; gap:18px; padding:16px; border:1.5px solid #e2e8f0; background:#f8fafc; border-radius:12px; flex-wrap:wrap; }
.drprofile__photo-circle { width:92px; height:92px; border-radius:50%; overflow:hidden; border:2.5px solid #bfdbfe; background:#e2e8f0; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0; }
.drprofile__photo-circle img { width:100%; height:100%; object-fit:cover; display:block; }

/* Change diff */
.drprofile__change      { border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; background:#fff; margin-top:10px; }
.drprofile__change-head { padding:9px 12px; background:#f8fafc; border-bottom:1px solid #f1f5f9; font-size:13px; font-weight:800; color:#334155; }
.drprofile__change-cols { display:grid; grid-template-columns:1fr 1fr; }
.drprofile__change-col  { padding:11px 12px; min-width:0; }
.drprofile__change-col + .drprofile__change-col { border-left:1px solid #f1f5f9; background:#f0fdf4; }

/* Clinic subsection label */
.drprofile__subsec {
  font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase;
  letter-spacing:.06em; padding-top:18px; margin-top:4px; margin-bottom:14px;
  border-top:1px solid #f1f5f9;
}

/* Availability editor */
.drprofile__avail-day { background:#f8fafc; border-radius:10px; padding:14px 16px; margin-bottom:10px; border:1.5px solid #e2e8f0; }
.drprofile__avail-day-on { border-color:#bfdbfe !important; background:#eff6ff !important; }
.drprofile__avail-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.drprofile__avail-name { font-size:14px; font-weight:700; color:#1e293b; }
.drprofile__avail-toggle { position:relative; width:40px; height:22px; background:#cbd5e1; border-radius:11px; cursor:pointer; border:none; flex-shrink:0; transition:background .2s; }
.drprofile__avail-toggle.on { background:#2563eb; }
.drprofile__avail-toggle::after { content:''; position:absolute; top:2px; left:2px; width:18px; height:18px; background:#fff; border-radius:50%; transition:left .2s; }
.drprofile__avail-toggle.on::after { left:20px; }
.drprofile__time-block { display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap; }
.drprofile__time-input { padding:7px 10px; border:1.5px solid #e2e8f0; border-radius:8px; font:inherit; font-size:13px; outline:none; transition:border-color .2s; width:115px; }
.drprofile__time-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
.drprofile__time-sep { font-size:12px; font-weight:700; color:#94a3b8; }

/* Spinner */
.drprofile__spinner { width:36px; height:36px; border-radius:50%; border:3px solid #e2e8f0; border-top-color:#2563eb; animation:drprofileSpin .8s linear infinite; }
@keyframes drprofileSpin { to { transform:rotate(360deg); } }

/* Responsive */
@media (max-width:900px) {
  .drprofile__grid-read { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width:760px) {
  .drprofile__topnav { flex-direction:column; align-items:flex-start; gap:10px; }
  .drprofile__actions { width:100%; justify-content:flex-start; }
  .drprofile__hero { align-items:stretch; }
  .drprofile__chipbox { align-items:flex-start; flex-direction:row; flex-wrap:wrap; margin-top:10px; width:100%; }
  .drprofile__grid-wide, .drprofile__change-cols { grid-template-columns:1fr; }
  .drprofile__change-col + .drprofile__change-col { border-left:0; border-top:1px solid #f1f5f9; }
  .drprofile__card-body, .drprofile__edit-card-body { padding:18px; }
  .drprofile__grid-read { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width:450px) {
  .drprofile__wrap { padding-bottom:24px; }
  .drprofile__title { font-size:18px; line-height:1.3; }
  .drprofile__kicker { font-size:11px; }
  .drprofile__grid-read { grid-template-columns: 1fr; gap:14px; }
  .drprofile__grid { grid-template-columns: 1fr; }
  .drprofile__card-body, .drprofile__edit-card-body { padding:14px; }
  .drprofile__read span { overflow-wrap:anywhere; word-break:break-word; }
  .drprofile__hero { padding:18px 16px; gap:14px; }
  .drprofile__hero-name { font-size:18px; }
  .drprofile__hero-meta { font-size:13px; }
  .drprofile__actions > .drprofile__btn { flex:1 1 100%; }
}

.drprofile__wrap,
.drprofile__hero,
.drprofile__hero-main,
.drprofile__card,
.drprofile__edit-card,
.drprofile__field,
.drprofile__grid,
.drprofile__grid-wide {
  min-width:0;
  max-width:100%;
}

.drprofile__field input,
.drprofile__field select,
.drprofile__field textarea {
  width:100%;
  min-width:0;
  max-width:100%;
}

@media (max-width:760px) {
  .drprofile__wrap { width:100%; }
  .drprofile__hero-meta,
  .drprofile__read span { overflow-wrap:anywhere; }
}

/* MultiSelect */
.ms-wrapper { position: relative; }
.ms-trigger {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px;
  border: 1.5px solid #e2e8f0; border-radius: 8px;
  min-height: 44px; align-items: center; cursor: pointer;
  background: #fff; box-sizing: border-box; width: 100%;
}
.ms-trigger:hover { border-color: #cbd5e1; }
.ms-trigger.open { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.ms-placeholder { font-size: 14px; color: #94a3b8; }
.ms-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px; background: rgba(37,99,235,0.1);
  color: #2563eb; border-radius: 6px; font-size: 12px; font-weight: 600;
}
.ms-tag button {
  background: none; border: none; color: #2563eb;
  cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px;
}
.ms-tag button:hover { color: #dc2626; }
.ms-overflow {
  font-size: 11px; font-weight: 600; color: #2563eb;
  background: rgba(37,99,235,0.08); padding: 3px 8px; border-radius: 50px;
}

/* Pulse animation for online status indicator */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
`;


/* ─── helpers ─── */
function displayValue(value) {
  if (value === undefined || value === null || value === "") return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
/* ─── Section: header at top, content below ─── */
function Section({ icon, title, children }) {
  return (
    <section className="drprofile__card">
      <div className="drprofile__card-head">
        <div className="drprofile__card-head-icon">{icon}</div>
        <h4 className="drprofile__card-head-title">{title}</h4>
      </div>
      <div className="drprofile__card-body">{children}</div>
    </section>
  );
}

/* ─── My Signature: set once, reused on Prescriptions, Medical Certificates and Visit Notes.
   Independent of the profile edit form: it saves on its own and works in both read and edit mode. ─── */
function MySignatureCard() {
  const signature = useDoctorSignature();
  return (
    <Section icon="✍️" title="My Signature">
      <SignaturePanel
        sig={signature}
        prompt="You have not saved a signature yet. Upload a PNG or JPG, or draw one, to sign your prescriptions, medical certificates and visit notes."
      />
    </Section>
  );
}


async function getDoctorDocumentUrl(doctorId, field) {
  const { data } = await api.get(
    `/api/doctor/enrollment/${doctorId}/documents/${field}/access-url`,
  );
  return data.url;
}

function SignedImage({ doctorId, field, alt, fallback, className }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setSrc("");
    setFailed(false);
    if (!doctorId || !DOCUMENT_FIELDS.has(field)) return undefined;
    getDoctorDocumentUrl(doctorId, field)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [doctorId, field]);
  if (failed || !src) return fallback || null;
  return (
    <img decoding="async"
      className={className}
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}


// ─── UNCHANGED: ProfileUpdateStatus component ───────────────────────────────
function ProfileUpdateStatus({ enrollment }) {
  const status =
    enrollment.profileUpdateRequestStatus ||
    (enrollment.pendingRequestType === "profile_update" ? "pending" : "none");
  const meta = REQUEST_META[status];
  if (!meta) return null;
  const changes = Array.isArray(enrollment.pendingProfileChanges)
    ? enrollment.pendingProfileChanges
    : [];
  return (
    <div
      className="drprofile__notice"
      style={{
        background: meta.bg,
        borderColor: meta.border,
        color: meta.color,
      }}
    >
      <p className="drprofile__notice-title">{meta.label}</p>
      <p className="drprofile__notice-text">{meta.text}</p>
      {status === "rejected" && rejectedFeeText(enrollment) && (
        <p className="drprofile__notice-text" style={{ marginTop: 4 }}>{rejectedFeeText(enrollment)}</p>
      )}
      {enrollment.profileUpdateRequestedAt && (
        <p className="drprofile__notice-text" style={{ marginTop: 4 }}>
          Submitted{" "}
          {new Date(enrollment.profileUpdateRequestedAt).toLocaleString()}
        </p>
      )}
      {status === "pending" &&
        (() => {
          const AVAIL_FIELDS = new Set(["availability", "timezone"]);
          const docChanges = changes.filter((c) =>
            DOCUMENT_FIELDS.has(c.field),
          );
          const availChanges = changes.filter((c) => AVAIL_FIELDS.has(c.field));
          const textChanges = changes.filter(
            (c) => !DOCUMENT_FIELDS.has(c.field) && !AVAIL_FIELDS.has(c.field),
          );
          // A state change is shown by name, under the new country when that changed too.
          const countries = changes.find((c) => c.field === "country");
          const shown = (change, key) => displayValue(change.field === "state"
            ? getStateName(change[key], countries?.[key] || enrollment.country)
            : change[key]);
          return (
            <>
              {textChanges.map((change) => (
                <div key={change.field} className="drprofile__change">
                  <div className="drprofile__change-head">
                    {change.label || change.field}
                  </div>
                  <div className="drprofile__change-cols">
                    <div className="drprofile__change-col">
                      <div className="drprofile__doc-label">
                        Current approved
                      </div>
                      <div className="drprofile__doc-name">
                        {shown(change, "previousValue") || "-"}
                      </div>
                    </div>
                    <div className="drprofile__change-col">
                      <div className="drprofile__doc-label">
                        Submitted update
                      </div>
                      <div className="drprofile__doc-name">
                        {shown(change, "newValue") || "-"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {availChanges.length > 0 && (
                <div className="drprofile__change">
                  <div className="drprofile__change-head">
                    Availability Schedule Updated
                  </div>
                  <div
                    style={{
                      padding: "10px 12px",
                      fontSize: 13,
                      color: "#475569",
                    }}
                  >
                    {availChanges.map((c) => c.label || c.field).join(", ")}{" "}
                    updated. Your new schedule is pending admin review.
                  </div>
                </div>
              )}
              {docChanges.length > 0 && (
                <div className="drprofile__change">
                  <div className="drprofile__change-head">
                    Uploaded Files Edited
                  </div>
                  <div
                    style={{
                      padding: "10px 12px",
                      fontSize: 13,
                      color: "#475569",
                    }}
                  >
                    {docChanges.map((c) => c.label || c.field).join(", ")}{" "}
                    updated. The new file(s) are pending admin review.
                  </div>
                </div>
              )}
            </>
          );
        })()}
    </div>
  );
}


/* ═══════════════════ MAIN COMPONENT ═══════════════════ */
export default function DoctorProfile() {
  const { doctor } = useDoctorAuth();
  const navigate = useNavigate();
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [toast, setToast] = useState(null);
  // The localStorage key of the last approved / rejected banner the doctor has already seen.
  const doctorId = doctor?._id || doctor?.id;
  const [, setDismissed] = useState(0); // re-renders once a banner is dismissed (the key itself lives in localStorage)
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (!doctorId) return;
    api
      .get(`/api/doctor/enrollment/${doctorId}`)
      .then((res) => setEnrollment(res.data || null))
      .catch(() => setEnrollment(null))
      .finally(() => setLoading(false));
  }, [doctorId]);

  // View mode keeps itself fresh: about every 15 s and when the tab gets focus. Never while editing.
  useEffect(() => {
    if (!doctorId || editMode) return undefined;
    const reload = () => {
      if (document.hidden) return;
      api.get(`/api/doctor/enrollment/${doctorId}`)
        .then((res) => { if (res.data) setEnrollment(res.data); })
        .catch(() => {});
    };
    const timer = setInterval(reload, 15000);
    document.addEventListener("visibilitychange", reload);
    window.addEventListener("focus", reload);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", reload);
      window.removeEventListener("focus", reload);
    };
  }, [doctorId, editMode]);

  if (loading)
    return (
      <>
        <style>{CSS}</style>
        <div style={{ minHeight: 300, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div className="drprofile__spinner" />
        </div>
      </>
    );

  if (!enrollment)
    return (
      <>
        <style>{CSS}</style>
        <div style={{ padding: 60, textAlign: "center", color: "#64748b" }}>
          No profile found. Complete your enrollment first.
        </div>
      </>
    );

  const e = enrollment;
  const fullName = `Dr. ${e.firstName || ""} ${e.surname || ""}`.trim() || doctor?.name || "Doctor";
  const initials = `${(e.firstName || "D")[0]}${(e.surname || "R")[0]}`.toUpperCase();

  // An approved / rejected update is announced once: its key is status + submission time, kept in localStorage once dismissed.
  const currentStatusEventKey = (() => {
    const status = e.profileUpdateRequestStatus;
    if (!status || status === "none" || status === "pending") return null;
    return `profile-status-${doctorId}-${status}-${e.profileUpdateRequestedAt || "unknown"}`;
  })();
  const seenStatusKey = doctorId ? localStorage.getItem(`profile-status-seen-${doctorId}`) : null;
  const shouldShowStatusBanner = currentStatusEventKey !== null && seenStatusKey !== currentStatusEventKey;
  const markStatusSeen = () => {
    if (!currentStatusEventKey) return;
    localStorage.setItem(`profile-status-seen-${doctorId}`, currentStatusEventKey);
    setDismissed((n) => n + 1);
  };
  const showToast = (ok, text) => {
    setToast({ ok, text });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 8000);
  };

  // Pending changes are listed by the view itself, so only the result banners show here.
  const resultBanner = shouldShowStatusBanner && (
    <div style={{ position: "relative" }}>
      <ProfileUpdateStatus enrollment={e} />
      <button
        type="button"
        onClick={markStatusSeen}
        aria-label="Dismiss notification"
        title="Dismiss"
        style={{ position: "absolute", top: 15, right: 18, background: "none", border: "none", cursor: "pointer", fontSize: 20, lineHeight: 1, color: "#94a3b8", padding: "2px 4px", borderRadius: 4, zIndex: 1 }}
      >
        ×
      </button>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="drprofile__wrap">
        {toast && (
          <div className="drprofile__notice" role="status" style={{ background: toast.ok ? "#f0fdf4" : "#fff1f2", borderColor: toast.ok ? "#bbf7d0" : "#fecdd3", color: toast.ok ? "#166534" : "#991b1b" }}>
            <p className="drprofile__notice-text" style={{ fontWeight: 800 }}>{toast.text}</p>
          </div>
        )}
        {editMode ? (
          <DoctorProfileEditForm
            enrollment={e}
            doctorId={doctorId}
            fullName={fullName}
            initials={initials}
            SignedImage={SignedImage}
            onCancel={() => setEditMode(false)}
            onSaved={(saved, message) => {
              if (saved) setEnrollment(saved);
              setEditMode(false);
              showToast(true, message);
              window.scrollTo?.({ top: 0 });
            }}
          />
        ) : (
          <DoctorProfileView
            enrollment={e}
            doctorId={doctorId}
            fullName={fullName}
            initials={initials}
            banners={resultBanner || null}
            onEdit={() => { setToast(null); setEditMode(true); }}
            onContinue={() => navigate("/doctor-dashboard/enrollments")}
            SignedImage={SignedImage}
          />
        )}
        <MySignatureCard />
      </div>
    </>
  );
}
