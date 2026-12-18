import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import api, { getUserAuthToken } from "../../api";
import { canPoll, createPoller, fetchJsonSilently } from "./incompleteProfilesPoll";

import AdminDoctorProfileView from "./AdminDoctorProfileView";
import AdminDoctorEditForm from "./AdminDoctorEditForm";
import { describeChangeValue, getStateName, licenceChangeRows } from "./doctorProfileViewHelpers";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { useAdmin } from "../../context/AdminContext";

const STEP_LABELS = [
  "Identity",
  "Professional",
  "Availability",
  "Payout",
  "Submitted",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getProgress(e) {
  if (!e) return { completedSteps: 0, currentStep: 1, status: "pending" };
  const completedSteps = Math.max(
    0,
    Math.min(5, Number(e.completedSteps) || 0),
  );
  const currentStep = Math.max(1, Math.min(5, Number(e.currentStep) || 1));
  const applicationStatus = String(e.applicationStatus || "")
    .trim()
    .toLowerCase();
  const status =
    applicationStatus === "approved"
      ? "approved"
      : applicationStatus === "rejected"
        ? "rejected"
        : applicationStatus === "pending"
          ? "pending"
          : e.approvalStatus === "approved"
            ? "approved"
            : e.approvalStatus === "rejected"
              ? "rejected"
              : "pending";
  return {
    completedSteps,
    currentStep,
    status,
    currentStepLabel:
      e.currentStepLabel || STEP_LABELS[Math.max(0, currentStep - 1)],
  };
}
function getRequestType(e) {
  if (!e) return "none";
  if (e.profileDeleteRequestStatus === "pending") return "profile_delete";
  if (e.pendingRequestType === "profile_delete") return "profile_delete";
  if (e.pendingRequestType === "profile_update") return "profile_update";
  if (e.pendingRequestType === "new_enrollment") return "new_enrollment";
  return "none";
}

// ─── Shared display sub-components ───────────────────────────────────────────
// Phones/tablets: lower sections collapse into tap-to-expand rows (see responsive reference). Desktop: always open.
const NARROW_QUERY = "(max-width: 1023px)";
function useIsNarrow() {
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(NARROW_QUERY).matches,
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

function Section({ icon, title, children, accent, collapsible }) {
  const narrow = useIsNarrow();
  const [open, setOpen] = useState(false);
  const canCollapse = Boolean(collapsible) && narrow;
  const show = !canCollapse || open;
  const Head = canCollapse ? "button" : "div";
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${accent ? "#bfdbfe" : "#e2e8f0"}`,
        borderRadius: 14,
        overflow: "visible",
        marginBottom: 20,
      }}
    >
      <Head
        className={`adp-dp-sec-head${canCollapse ? " adp-dp-sec-head--btn" : ""}`}
        {...(canCollapse ? { type: "button", "aria-expanded": open, onClick: () => setOpen((v) => !v) } : {})}
        style={{
          borderBottom: show ? "1px solid #f1f5f9" : "0",
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: accent ? "#eff6ff" : "#f8fafc",
        }}
      >
        <span style={{ fontSize: 18 }}>{icon}</span>
        <h4
          style={{
            margin: 0,
            fontSize: 14,
            fontWeight: 700,
            color: accent ? "#1d4ed8" : "#223a5e",
          }}
        >
          {title}
        </h4>
        {accent && (
          <span
            style={{
              marginLeft: "auto",
              fontSize: 11,
              color: "#2563eb",
              fontWeight: 700,
              background: "#dbeafe",
              padding: "2px 10px",
              borderRadius: 50,
            }}
          >
            EDITING
          </span>
        )}
        {canCollapse && (
          <span
            aria-hidden="true"
            style={{
              marginLeft: "auto",
              fontSize: 18,
              lineHeight: 1,
              color: "#64748b",
              transform: open ? "rotate(90deg)" : "none",
              transition: "transform 0.15s",
            }}
          >
            ›
          </span>
        )}
      </Head>
      {show && <div className="adp-dp-sec-body">{children}</div>}
    </div>
  );
}
function Field({ label, value, full }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 3,
        gridColumn: full ? "1/-1" : undefined,
        minWidth: 0,
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#94a3b8",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: 14,
          color: value ? "#0f172a" : "#cbd5e1",
          fontStyle: value ? "normal" : "italic",
          overflowWrap: "anywhere",
        }}
      >
        {value || "—"}
      </span>
    </div>
  );
}

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"]);
const DOCUMENT_FIELDS = new Set([
  "profilePhoto",
  "idProof",
  "degreeFile",
  "medicalLicenseFile",
  "malpracticeInsuranceFile",
]);

// Any value as readable text: a list of objects or an object never shows as "[object Object]".
function formatChangeValue(value) {
  return describeChangeValue(value);
}

// The licence documents of a staged change: one readable row for each state or country, with View for a new file.
function LicenceChangeCard({ change, enrollmentId }) {
  const rows = licenceChangeRows(change);
  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
      <div style={{ padding: "10px 14px", borderBottom: "1px solid #f1f5f9", background: "#f8fafc", fontSize: 13, fontWeight: 800, color: "#334155" }}>
        {change.label || "Licence documents (states and countries)"}
      </div>
      <div style={{ padding: "8px 14px", display: "flex", flexDirection: "column" }} data-testid="licence-change-rows">
        {rows.length === 0 && <div style={{ fontSize: 13, color: "#475569", padding: "6px 0" }}>All licence documents removed.</div>}
        {rows.map((row) => (
          <div key={row.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "6px 0", fontSize: 13, color: row.state === "removed" ? "#92400e" : "#14532d" }}>
            <span>{row.label} — licence {row.state === "removed" ? "removed" : "uploaded"}{row.fileName && row.state === "uploaded" ? ` (${row.fileName})` : ""}</span>
            {row.state === "uploaded" && row.file && (
              <span>
                <SignedDocumentButton
                  enrollmentId={enrollmentId} field="additionalLicences" label="View"
                  params={{ kind: row.kind, name: row.name, source: "pending" }}
                  style={{ background: "none", border: 0, padding: "4px 0", color: "#1546b5", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileChangeSummary({ changes = [], requestedAt, country, enrollmentId }) {
  // A state change is shown by name, under the new country when that changed too.
  const countries = changes.find((c) => c.field === "country");
  const shown = (change, key) => formatChangeValue(change.field === "state"
    ? getStateName(change[key], countries?.[key] || country)
    : change[key]);
  if (!Array.isArray(changes) || changes.length === 0) return null;
  const AVAIL_FIELDS = new Set(["availability", "timezone"]);
  const docChanges = changes.filter((c) => DOCUMENT_FIELDS.has(c.field));
  const availChanges = changes.filter((c) => AVAIL_FIELDS.has(c.field));
  const licenceChanges = changes.filter((c) => c.field === "additionalLicences");
  const textChanges = changes.filter(
    (c) => !DOCUMENT_FIELDS.has(c.field) && !AVAIL_FIELDS.has(c.field) && c.field !== "additionalLicences",
  );
  // Display count: text fields individually + 1 per group (availability, documents) if any changed
  const displayCount =
    textChanges.length +
    licenceChanges.length +
    (availChanges.length > 0 ? 1 : 0) +
    (docChanges.length > 0 ? 1 : 0);
  return (
    <Section icon="📝" title="Profile Changes Submitted by Doctor">
      <div
        style={{
          background: "#fffbeb",
          border: "1px solid #fde68a",
          borderRadius: 10,
          padding: "12px 16px",
          marginBottom: 14,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: "#92400e" }}>
          {displayCount} field{displayCount === 1 ? "" : "s"} changed
        </div>
        {requestedAt && (
          <div style={{ fontSize: 12, color: "#a16207", marginTop: 3 }}>
            Submitted {new Date(requestedAt).toLocaleString()}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {textChanges.map((change) => (
          <div
            key={change.field}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              overflow: "hidden",
              background: "#fff",
            }}
          >
            <div
              style={{
                padding: "10px 14px",
                borderBottom: "1px solid #f1f5f9",
                background: "#f8fafc",
                fontSize: 13,
                fontWeight: 800,
                color: "#334155",
              }}
            >
              {change.label || change.field}
            </div>
            <div
              className="adp-dp-diff"
            >
              <div className="adp-dp-diff-before">
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    marginBottom: 5,
                  }}
                >
                  Before
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: "#475569",
                    lineHeight: 1.5,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {shown(change, "previousValue")}
                </div>
              </div>
              <div style={{ padding: "12px 14px", background: "#f0fdf4" }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "#16a34a",
                    textTransform: "uppercase",
                    marginBottom: 5,
                  }}
                >
                  After
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: "#14532d",
                    lineHeight: 1.5,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {shown(change, "newValue")}
                </div>
              </div>
            </div>
          </div>
        ))}
        {licenceChanges.map((change) => <LicenceChangeCard key={change.field} change={change} enrollmentId={enrollmentId} />)}
        {availChanges.length > 0 && (
          <div
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              overflow: "hidden",
              background: "#fff",
            }}
          >
            <div
              style={{
                padding: "10px 14px",
                borderBottom: "1px solid #f1f5f9",
                background: "#f8fafc",
                fontSize: 13,
                fontWeight: 800,
                color: "#334155",
              }}
            >
              Availability Schedule Updated
            </div>
            <div
              style={{
                padding: "12px 14px",
                fontSize: 13,
                color: "#475569",
                lineHeight: 1.6,
              }}
            >
              {availChanges.map((c) => c.label || c.field).join(", ")} — new
              schedule submitted.
            </div>
          </div>
        )}
        {docChanges.length > 0 && (
          <div
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              overflow: "hidden",
              background: "#fff",
            }}
          >
            <div
              style={{
                padding: "10px 14px",
                borderBottom: "1px solid #f1f5f9",
                background: "#f8fafc",
                fontSize: 13,
                fontWeight: 800,
                color: "#334155",
              }}
            >
              Uploaded Files Edited
            </div>
            <div
              style={{
                padding: "12px 14px",
                fontSize: 13,
                color: "#475569",
                lineHeight: 1.6,
              }}
            >
              {docChanges.map((c) => c.label || c.field).join(", ")} — new
              file(s) submitted.
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
function getFileType(url) {
  if (!url) return "other";
  const ext = url.split("?")[0].split(".").pop().toLowerCase();
  if (IMAGE_EXTS.has(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
}

function displayFileName(value) {
  if (!value) return "";
  const raw = String(value);
  try {
    const url = new URL(raw);
    return (
      decodeURIComponent(url.pathname.split("/").pop() || "document").replace(
        /^\d{10,}-[a-f0-9]+-/,
        "",
      ) || "document"
    );
  } catch {
    return (
      decodeURIComponent(
        raw.split("?")[0].split("/").pop() || "document",
      ).replace(/^\d{10,}-[a-f0-9]+-/, "") || "document"
    );
  }
}

// The document-preview popup below builds its content via document.write()
// on a same-origin blank window it just opened. The static markup is safe,
// but the error message can come from the backend (e.g. a validation error
// echoing submitted input) — escape it so it can never be interpreted as
// HTML/script in that popup.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function getAdminDocumentAccessUrl(enrollmentId, field, params) {
  const { data } = await api.get(
    `/api/admin/doctors/${enrollmentId}/documents/${field}/access-url`,
    params ? { params } : undefined,
  );
  return data.url;
}

// `params` picks one file of a list: the licence document of a state or country (kind, name, source).
function SignedDocumentButton({ enrollmentId, field, label, style, params }) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  const openDocument = async () => {
    if (!enrollmentId || !(DOCUMENT_FIELDS.has(field) || field === "additionalLicences")) return;
    setOpening(true);
    setError("");
    const opened = window.open("", "_blank");
    if (opened) {
      opened.opener = null;
      opened.document.write(
        '<!doctype html><title>Opening document</title><body style="font-family: var(--font-secondary);padding:24px;color:#334155">Opening document...</body>',
      );
    }
    try {
      const signedUrl = await getAdminDocumentAccessUrl(enrollmentId, field, params);
      if (opened) opened.location.href = signedUrl;
      else {
        throw new Error("Popup blocked. Please allow popups and try again.");
      }
    } catch (err) {
      const message =
        err?.response?.data?.msg || err?.message || "Could not open document.";
      if (opened) {
        opened.document.open();
        opened.document.write(
          `<!doctype html><title>Document error</title><body style="font-family: var(--font-secondary);padding:24px;color:#991b1b">${escapeHtml(message)}</body>`,
        );
        opened.document.close();
      }
      setError(message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openDocument}
        disabled={opening}
        style={
          style || {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            padding: "9px 14px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: opening ? "wait" : "pointer",
            fontFamily: "inherit",
          }
        }
      >
        {opening ? "Opening..." : label}
      </button>
      {error && (
        <div style={{ fontSize: 12, color: "#dc2626", marginTop: 6 }}>
          {error}
        </div>
      )}
    </>
  );
}

function SignedImage({ enrollmentId, field, alt, style, fallback }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setSrc("");
    setFailed(false);
    if (!enrollmentId || !DOCUMENT_FIELDS.has(field)) return undefined;
    getAdminDocumentAccessUrl(enrollmentId, field)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [enrollmentId, field]);

  if (failed) return fallback || null;
  if (!src) return fallback || null;
  return (
    <img decoding="async" src={src} alt={alt} style={style} onError={() => setFailed(true)} />
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const LIVE_PROFILE_INTERVAL_MS = 12000;

export default function AdminDoctorProfile() {
  const confirm = useConfirm();
  const isSuperAdmin = useAdmin()?.admin?.role === "superadmin";
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Always loaded from the server: the list's copy of the record is never kept.
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const from =
    location.state?.from ||
    new URLSearchParams(location.search).get("from") ||
    "manage-doctors";
  const backPath =
    from === "our-doctors"
      ? "/admin-dashboard/our-doctors"
      : "/admin-dashboard/manage-doctors";

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get(`/api/admin/doctors/${id}`)
      .then((res) => setEnrollment(res.data))
      .catch(() => setError("Failed to load doctor profile."))
      .finally(() => setLoading(false));
  }, [id]);

  // Live view: while this profile is open in view mode, the doctor's changes (fields, listed states and countries,
  // licence files, staged changes) show up on their own. A silent request every 12 seconds, only while the tab is
  // visible and nothing is being edited or decided; coming back to the tab refreshes at once. Nothing is replaced
  // in edit mode, so what the admin is typing is never overwritten.
  const liveRef = useRef({ editMode: false, busy: false, inFlight: false, last: "" });
  liveRef.current.editMode = editMode;
  liveRef.current.busy = busy;
  useEffect(() => {
    const live = liveRef.current;
    live.inFlight = false;
    live.last = "";
    let active = true;
    const tick = async () => {
      live.inFlight = true;
      const body = await fetchJsonSilently(`/api/admin/doctors/${id}`, { getToken: () => getUserAuthToken("admin") });
      live.inFlight = false;
      // Edit mode or a decision started while the request was out: drop the answer.
      if (!active || !body || live.editMode || live.busy) return;
      const text = JSON.stringify(body);
      if (text !== live.last) { live.last = text; setEnrollment(body); }
    };
    const poller = createPoller({
      intervalMs: LIVE_PROFILE_INTERVAL_MS,
      canPoll: () => canPoll({ hidden: document.hidden, viewOpen: live.editMode, busy: live.busy, inFlight: live.inFlight }),
      tick,
    });
    poller.start();
    const onVisible = () => { if (!document.hidden) poller.pokeNow(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      active = false;
      poller.stop();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [id]);

  // A decision or save returns the whole updated record; keep the populated doctor account when it is not repeated.
  const applyUpdated = (updated) => {
    if (!updated) return;
    setEnrollment((prev) => ({
      ...updated,
      doctorId: updated.doctorId && typeof updated.doctorId === "object" ? updated.doctorId : prev?.doctorId,
    }));
  };

  const refresh = useCallback(async () => {
    try {
      const res = await api.get(`/api/admin/doctors/${id}`);
      setEnrollment(res.data);
    } catch {
      // Refresh is best effort: the page keeps the data it already shows.
    }
  }, [id]);

  const handleApprove = async () => {
    if (!enrollment) return;
    setBusy(true);
    try {
      const res = await api.put(
        `/api/admin/doctors/${enrollment._id}/approve`,
        { reviewCode: enrollment.reviewCode },
      );
      applyUpdated(res.data?.enrollment);
      showToast("Doctor approved successfully.");
    } catch (err) {
      // The doctor changed something since this page loaded: show the new details with the message.
      if (err?.response?.status === 409) await refresh();
      showToast(err?.response?.data?.msg || "Approve failed.", false);
    } finally {
      setBusy(false);
    }
  };
  const handleReject = async () => {
    if (!enrollment) return;
    setBusy(true);
    try {
      const res = await api.put(
        `/api/admin/doctors/${enrollment._id}/reject`,
        {},
      );
      applyUpdated(res.data?.enrollment);
      showToast("Doctor rejected.");
    } catch (err) {
      showToast(err?.response?.data?.msg || "Reject failed.", false);
    } finally {
      setBusy(false);
    }
  };
  const handleApproveDelete = async () => {
    if (!enrollment) return;
    const ok = await confirm({
      title: "Delete doctor profile",
      message: "This will permanently delete the doctor's profile. Proceed?",
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.put(`/api/admin/doctors/${enrollment._id}/delete/approve`, {});
      showToast("Doctor profile deleted.");
      setTimeout(() => navigate(backPath), 1500);
    } catch (err) {
      showToast(err?.response?.data?.msg || "Delete approval failed.", false);
    } finally {
      setBusy(false);
    }
  };
  const handleRejectDelete = async () => {
    if (!enrollment) return;
    setBusy(true);
    try {
      const res = await api.put(
        `/api/admin/doctors/${enrollment._id}/delete/reject`,
        {},
      );
      applyUpdated(res.data?.enrollment);
      showToast("Delete request rejected.");
    } catch (err) {
      showToast(err?.response?.data?.msg || "Delete rejection failed.", false);
    } finally {
      setBusy(false);
    }
  };

  /* ── Loading / Error states ── */
  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 300,
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div className="adp-spinner" />
        <p style={{ color: "#64748b", fontSize: 14 }}>
          Loading doctor profile…
        </p>
      </div>
    );
  if (error || !enrollment)
    return (
      <div style={{ textAlign: "center", padding: "60px 20px" }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>⚠️</div>
        <h3 style={{ color: "#334155", marginBottom: 8 }}>
          {error || "Doctor not found"}
        </h3>
        <button
          className="adp-btn adp-btn--view"
          onClick={() => navigate(backPath)}
        >
          ← Back to List
        </button>
      </div>
    );

  const e = enrollment;
  const progress = getProgress(e);
  const requestType = getRequestType(e);
  const fullName =
    `Dr. ${e.firstName || ""} ${e.surname || ""}`.trim() ||
    e.doctorId?.name ||
    "Unknown Doctor";
  const initials =
    `${(e.firstName || e.doctorId?.name || "D")[0]}${(e.surname || " ")[0]}`.trim().toUpperCase();
  const hasPendingProfileUpdate =
    requestType === "profile_update" &&
    (e.profileUpdateRequestStatus || "pending") === "pending";
  const canApprove =
    hasPendingProfileUpdate ||
    (e.approvalStatus !== "approved" &&
      // v2 can be submitted with only the two mandatory steps done.
      (progress.completedSteps >= 5 || (e.onboardingVersion === 2 && e.formCompleted)));

  /* ── Edit mode ── */
  if (editMode) {
    return (
      <>
        {toast && (
          <div className={`adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`}>
            <span>{toast.ok ? "✓" : "!"}</span> {toast.msg}
          </div>
        )}
        <AdminDoctorEditForm
          enrollment={enrollment}
          onSaved={(updated) => {
            applyUpdated(updated);
            setEditMode(false);
          }}
          onCancel={() => {
            setEditMode(false);
            refresh();
          }}
          showToast={showToast}
          parts={{ SignedImage, SignedDocumentButton, getFileType, displayFileName }}
          isSuperAdmin={isSuperAdmin}
          fullName={fullName}
          initials={initials}
          statusLabel={status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Pending review"}
        />
      </>
    );
  }

  /* ── View mode ── */
  const banners = (
    <>
      {requestType === "profile_update" && (
        <ProfileChangeSummary
          changes={e.pendingProfileChanges}
          country={e.country}
          enrollmentId={e._id}
          requestedAt={e.profileUpdateRequestedAt}
        />
      )}
      {requestType === "profile_delete" && (
        <Section icon="🗑️" title="Profile Delete Request">
          <div
            style={{
              background: "#fff7f7",
              border: "1px solid #fecaca",
              borderRadius: 10,
              padding: "14px 18px",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 200px), 1fr))",
                gap: "12px 24px",
              }}
            >
              <Field
                label="Requested At"
                value={
                  e.profileDeleteRequestedAt
                    ? new Date(e.profileDeleteRequestedAt).toLocaleString()
                    : ""
                }
              />
              <Field label="Reason" value={e.profileDeleteReason} full />
            </div>
          </div>
        </Section>
      )}
    </>
  );

  return (
    <>
      {toast && (
        <div className={`adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`}>
          <span>{toast.ok ? "✓" : "!"}</span> {toast.msg}
        </div>
      )}
      <AdminDoctorProfileView
        enrollment={e}
        status={progress.status}
        requestType={requestType}
        canApprove={canApprove}
        busy={busy}
        isSuperAdmin={isSuperAdmin}
        fullName={fullName}
        initials={initials}
        banners={banners}
        onBack={() => navigate(backPath)}
        onEdit={() => setEditMode(true)}
        onRefresh={refresh}
        onApprove={handleApprove}
        onReject={handleReject}
        onApproveDelete={handleApproveDelete}
        onRejectDelete={handleRejectDelete}
        parts={{ SignedImage, SignedDocumentButton, getFileType, displayFileName }}
      />
    </>
  );
}
