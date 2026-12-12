import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import api, { getUserAuthToken, normalizeFileUrl } from "../../api";
import { canPoll, createPoller, fetchJsonSilently } from "./incompleteProfilesPoll";
import { uploadFileDirectToS3 } from "../../utils/directUpload";

import { Country, State } from "country-state-city";
import { PAYOUT_METHODS, PAYOUT_METHOD_LABELS, stateCode } from "../doctors/enrollment/fieldRules";
import { editableSchedule } from "../doctors/scheduleForm";
import AdminDoctorProfileView from "./AdminDoctorProfileView";
import { describeChangeValue, getStateName, licenceChangeRows } from "./doctorProfileViewHelpers";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { useAdmin } from "../../context/AdminContext";
import TimezoneSelect from "../../components/TimezoneSelect";
import PhoneInputField, {
  COUNTRIES as PHONE_COUNTRIES,
} from "../../components/PhoneInputField";

const splitPhoneValue = (fullValue, countryMeta) => {
  const digits = String(fullValue || "").replace(/\D/g, "");
  const dial = String(countryMeta?.dial || countryMeta?.dialCode || "").replace(
    /\D/g,
    "",
  );
  if (!dial) return { countryCode: "", phone: digits };
  return {
    countryCode: `+${dial}`,
    phone: digits.startsWith(dial) ? digits.slice(dial.length) : digits,
  };
};

const getCountryCodeFromDialCode = (dialCode) => {
  if (!dialCode) return "auto";
  const cleanDial = String(dialCode).replace(/\D/g, "");
  const country = PHONE_COUNTRIES.find((c) => c.dial === cleanDial);
  return country?.code || "auto";
};

// ─── Constants ───────────────────────────────────────────────────────────────
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
// Same options as the enrollment wizard. A legacy stored value ("Others", "Non-binary") is added to the select when present.
const GENDERS = ["Female", "Male", "Other", "Prefer not to say"];
const QUALIFICATIONS = ["MD", "DO", "NP", "PA", "Other"];
const CONSULTATION_MODES = ["Video Call", "In-Person", "Both", "Phone Call"];
const CURRENCIES = [
  "USD",
  "GBP",
  "EUR",
  "INR",
  "AED",
  "SAR",
  "AUD",
  "CAD",
  "SGD",
  "JPY",
  "Other",
];
const COUNTRIES = [
  "United States",
  "United Kingdom",
  "India",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Brazil",
  "Mexico",
  "South Africa",
  "Nigeria",
  "Kenya",
  "UAE",
  "Saudi Arabia",
  "Singapore",
  "Japan",
  "South Korea",
  "Philippines",
  "Pakistan",
  "Bangladesh",
  "Sri Lanka",
  "Nepal",
  "Other",
];
const SPECIALTIES = [
  "General Practice",
  "Internal Medicine",
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "Gastroenterology",
  "Neurology",
  "Oncology",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Pulmonology",
  "Radiology",
  "Surgery",
  "Urology",
  "OB/GYN",
  "Emergency Medicine",
  "Anesthesiology",
  "Pathology",
  "Other",
];
const ID_PROOF_TYPES = [
  "Passport",
  "National ID",
  "Driver's License",
  "Aadhaar",
  "PAN Card",
  "Voter ID",
  "Other",
];
const STATE_LICENSING_COUNTRIES = {
  US: {
    label: "State",
    plural: "States",
    items: [
      "Alabama",
      "Alaska",
      "Arizona",
      "Arkansas",
      "California",
      "Colorado",
      "Connecticut",
      "Delaware",
      "District of Columbia",
      "Florida",
      "Georgia",
      "Hawaii",
      "Idaho",
      "Illinois",
      "Indiana",
      "Iowa",
      "Kansas",
      "Kentucky",
      "Louisiana",
      "Maine",
      "Maryland",
      "Massachusetts",
      "Michigan",
      "Minnesota",
      "Mississippi",
      "Missouri",
      "Montana",
      "Nebraska",
      "Nevada",
      "New Hampshire",
      "New Jersey",
      "New Mexico",
      "New York",
      "North Carolina",
      "North Dakota",
      "Ohio",
      "Oklahoma",
      "Oregon",
      "Pennsylvania",
      "Rhode Island",
      "South Carolina",
      "South Dakota",
      "Tennessee",
      "Texas",
      "Utah",
      "Vermont",
      "Virginia",
      "Washington",
      "West Virginia",
      "Wisconsin",
      "Wyoming",
    ],
  },
  CA: {
    label: "Province/Territory",
    plural: "Provinces/Territories",
    items: [
      "Alberta",
      "British Columbia",
      "Manitoba",
      "New Brunswick",
      "Newfoundland and Labrador",
      "Northwest Territories",
      "Nova Scotia",
      "Nunavut",
      "Ontario",
      "Prince Edward Island",
      "Quebec",
      "Saskatchewan",
      "Yukon",
    ],
  },
};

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


// ─── AdminPhotoUpload ─────────────────────────────────────────────────────────
function AdminPhotoUpload({ currentUrl, onChange, enrollmentId }) {
  const ref = useRef();
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [localUrl, setLocalUrl] = useState(currentUrl || "");
  const [err, setErr] = useState("");

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [],
  ); // eslint-disable-line

  const handleFile = async (raw) => {
    if (!raw) return;
    if (!raw.type.startsWith("image/")) {
      setErr("Please select an image (JPG, PNG, WebP).");
      return;
    }
    setErr("");
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(raw));
    setUploading(true);
    try {
      const uploaded = await uploadFileDirectToS3(raw, {
        ownerType: "doctor",
        ownerId: enrollmentId,
      });
      setLocalUrl(uploaded.key);
      onChange(uploaded.key);
    } catch {
      setErr("Upload failed — please try again.");
    } finally {
      setUploading(false);
    }
  };

  const normalizedLocalUrl = normalizeFileUrl(localUrl);
  const isDirectUrl =
    normalizedLocalUrl &&
    (normalizedLocalUrl.startsWith("http://") ||
      normalizedLocalUrl.startsWith("https://") ||
      normalizedLocalUrl.startsWith("/api/"));
  const imgSrc = preview || (isDirectUrl ? normalizedLocalUrl : null);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: 16,
        background: "#f8fafc",
        borderRadius: 12,
        border: "1.5px solid #e2e8f0",
        flexWrap: "wrap",
      }}
    >
      <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => !uploading && ref.current?.click())(e); } }}
        style={{
          width: 90,
          height: 90,
          borderRadius: "50%",
          overflow: "hidden",
          border: `2.5px solid ${localUrl ? "#2563eb" : "#e2e8f0"}`,
          background: "#e2e8f0",
          flexShrink: 0,
          cursor: uploading ? "default" : "pointer",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        onClick={() => !uploading && ref.current?.click()}
      >
        {imgSrc ? (
          <img decoding="async"
            src={imgSrc}
            alt="Profile"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : localUrl && enrollmentId ? (
          <SignedImage
            enrollmentId={enrollmentId}
            field="profilePhoto"
            alt="Profile"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="14" r="9" fill="#CBD5E1" />
            <path
              d="M2 40c0-9.941 8.059-18 18-18s18 8.059 18 18"
              fill="#CBD5E1"
            />
          </svg>
        )}
        {uploading && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(255,255,255,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
            }}
          >
            ⏳
          </div>
        )}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 160,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>
          {uploading
            ? "⏳ Uploading…"
            : localUrl
              ? "✅ Photo uploaded"
              : "No profile photo"}
        </div>
        <div style={{ fontSize: 12, color: "#64748b" }}>
          Accepted: JPG, PNG, WebP · Max 5 MB
        </div>
        {err && <div style={{ fontSize: 12, color: "#dc2626" }}>{err}</div>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => ref.current?.click()}
            disabled={uploading}
            style={{
              padding: "7px 14px",
              borderRadius: 7,
              border: "1.5px solid #2563eb",
              background: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 12,
              fontWeight: 700,
              cursor: uploading ? "not-allowed" : "pointer",
              fontFamily: "inherit",
            }}
          >
            {localUrl ? "Change Photo" : "Upload Photo"}
          </button>
          {localUrl && (
            <>
              <button
                type="button"
                onClick={() => {
                  setLocalUrl("");
                  setPreview(null);
                  onChange("");
                }}
                style={{
                  padding: "7px 14px",
                  borderRadius: 7,
                  border: "1.5px solid #fecdd3",
                  background: "#fff1f2",
                  color: "#be123c",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Remove
              </button>
              {enrollmentId && (
                <SignedDocumentButton
                  enrollmentId={enrollmentId}
                  field="profilePhoto"
                  label="View full size"
                  style={{
                    padding: "7px 14px",
                    borderRadius: 7,
                    border: "1.5px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#64748b",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        hidden
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  );
}

// ─── AdminDocUpload ───────────────────────────────────────────────────────────
function AdminDocUpload({
  label,
  currentUrl,
  onChange,
  accept,
  enrollmentId,
  field,
}) {
  const ref = useRef();
  const [uploading, setUploading] = useState(false);
  const [localUrl, setLocalUrl] = useState(currentUrl || "");
  const [err, setErr] = useState("");

  const handleFile = async (raw) => {
    if (!raw) return;

    // Client-side validation — PDF only
    const ext = raw.name.split(".").pop().toLowerCase();
    const BLOCKED = [
      "php",
      "html",
      "htm",
      "js",
      "exe",
      "bat",
      "cmd",
      "sh",
      "py",
      "rb",
      "dll",
      "vbs",
      "msi",
      "ps1",
      "jar",
      "svg",
      "xml",
      "ts",
      "jsx",
      "tsx",
    ];
    if (BLOCKED.includes(ext)) {
      setErr(
        `".${ext}" files are not allowed. Only PDF files may be uploaded.`,
      );
      return;
    }
    if (ext !== "pdf") {
      setErr(
        `".${ext}" files are not accepted. Only PDF files may be uploaded.`,
      );
      return;
    }
    if (raw.type && raw.type !== "application/pdf") {
      setErr(
        "Only PDF files are accepted. Please select a valid PDF document.",
      );
      return;
    }

    setErr("");
    setUploading(true);
    try {
      const uploaded = await uploadFileDirectToS3(raw, {
        ownerType: "doctor",
        ownerId: enrollmentId,
      });
      setLocalUrl(uploaded.key);
      onChange(uploaded.key);
    } catch (uploadErr) {
      const apiMsg = uploadErr?.response?.data?.msg;
      setErr(apiMsg || "Upload failed — please try again.");
    } finally {
      setUploading(false);
    }
  };

  const fileUrl = normalizeFileUrl(localUrl);
  const hasFile = Boolean(localUrl);
  const isUrl =
    fileUrl &&
    (fileUrl.startsWith("http://") || fileUrl.startsWith("https://") || fileUrl.startsWith("/api/"));
  const fileType = hasFile ? getFileType(localUrl) : "other";
  const isImage = fileType === "image";
  const isPdf = fileType === "pdf";
  const displayName = hasFile ? displayFileName(localUrl) : "";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: 14,
        background: hasFile ? "#f0fdf4" : "#fafafa",
        border: `1.5px solid ${hasFile ? "#86efac" : "#e2e8f0"}`,
        borderRadius: 10,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#64748b",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </div>
      {/* Inline preview — image */}
      {isUrl && isImage && (
        <div
          style={{
            borderRadius: 6,
            overflow: "hidden",
            background: "#f1f5f9",
            lineHeight: 0,
          }}
        >
          <img decoding="async"
            src={fileUrl}
            alt={label}
            crossOrigin="use-credentials"
            style={{
              width: "100%",
              maxHeight: 140,
              objectFit: "contain",
              display: "block",
            }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}
      {/* Inline preview — PDF */}
      {isUrl && isPdf && (
        <div
          style={{
            borderRadius: 6,
            overflow: "hidden",
            border: "1px solid #e2e8f0",
            lineHeight: 0,
            height: 180,
          }}
        >
          <iframe
            key={fileUrl}
            src={fileUrl}
            title={label}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            }}
          />
        </div>
      )}
      {localUrl ? (
        <div
          style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}
        >
          <span style={{ fontSize: 16 }}>
            {isUrl ? (isImage ? "🖼️" : isPdf ? "📄" : "✅") : "⚠️"}
          </span>
          <span
            style={{
              fontSize: 12,
              color: "#1e293b",
              wordBreak: "break-all",
              flex: 1,
              lineHeight: 1.4,
            }}
          >
            {displayName}
          </span>
        </div>
      ) : (
        <div style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic" }}>
          No file uploaded
        </div>
      )}
      {err && <div style={{ fontSize: 11, color: "#dc2626" }}>{err}</div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {localUrl && enrollmentId && field && (
          <SignedDocumentButton
            enrollmentId={enrollmentId}
            field={field}
            label={isImage ? "View" : "Open"}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1.5px solid #2563eb",
              background: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          />
        )}
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={uploading}
          style={{
            padding: "6px 12px",
            borderRadius: 6,
            border: "1.5px solid #e2e8f0",
            background: "#fff",
            color: "#334155",
            fontSize: 11,
            fontWeight: 700,
            cursor: uploading ? "not-allowed" : "pointer",
            fontFamily: "inherit",
          }}
        >
          {uploading ? "⏳ Uploading…" : localUrl ? "🔄 Replace" : "📤 Upload"}
        </button>
        {localUrl && (
          <button
            type="button"
            onClick={() => {
              setLocalUrl("");
              onChange("");
            }}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1.5px solid #fecdd3",
              background: "#fff1f2",
              color: "#be123c",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            ✕ Remove
          </button>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        hidden
        accept={accept || "application/pdf,.pdf"}
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  );
}

// const FG = ({ label, children, full }) => (
//   <div
//     style={{
//       display: "flex",
//       flexDirection: "column",
//       gap: 4,
//       gridColumn: full ? "1/-1" : undefined,
//     }}
//   >
//     <label style={LBL}>{label}</label>
//     {children}
//   </div>
// );

function FG({ label, children, full }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        gridColumn: full ? "1/-1" : undefined,
      }}
    >
      <label
        style={{
          display: "block",
          fontSize: 12,
          fontWeight: 700,
          color: "#475569",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          marginBottom: 5,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function AdminMultiSelect({ items, selected, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef();

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = (item) => {
    onChange(
      selected.includes(item)
        ? selected.filter((s) => s !== item)
        : [...selected, item],
    );
  };

  return (
    <div ref={wrapperRef} style={{ position: "relative" }}>
      <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => setOpen(!open))(e); } }}
        onClick={() => setOpen(!open)}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          padding: "8px 12px",
          border: "1.5px solid #e2e8f0",
          borderRadius: 8,
          minHeight: 44,
          alignItems: "center",
          cursor: "pointer",
          background: "#fff",
        }}
      >
        {selected.length === 0 ? (
          <span style={{ fontSize: 14, color: "#94a3b8" }}>{placeholder}</span>
        ) : (
          selected.map((s) => (
            <span
              key={s}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "3px 10px",
                background: "rgba(37,99,235,0.1)",
                color: "#2563eb",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {s}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(s);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2563eb",
                  cursor: "pointer",
                  fontSize: 14,
                  lineHeight: 1,
                  padding: 0,
                }}
              >
                ×
              </button>
            </span>
          ))
        )}
      </div>
      {open && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1.5px solid #e2e8f0",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            maxHeight: 220,
            overflowY: "auto",
            overflowX: "hidden",
            zIndex: 9999,
            WebkitOverflowScrolling: "touch",
          }}
        >
          {items.map((item) => {
            const isSelected = selected.includes(item);
            return (
              <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => toggle(item))(e); } }}
                key={item}
                onClick={() => toggle(item)}
                style={{
                  padding: "8px 12px",
                  fontSize: 13,
                  cursor: "pointer",
                  background: isSelected ? "#f0fdf4" : "transparent",
                  userSelect: "none",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isSelected
                    ? "#dcfce7"
                    : "#f8fafc";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isSelected
                    ? "#f0fdf4"
                    : "transparent";
                }}
              >
                {isSelected ? "✓ " : ""}
                {item}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── AdminEditForm — full inline edit, no modal ───────────────────────────────
function AdminEditForm({ enrollment, onSaved, onCancel, showToast }) {
  const e = enrollment;

  // ── All text field state ──
  const [d, setD] = useState({
    firstName: e.firstName || "",
    surname: e.surname || "",
    gender: e.gender || "",
    dob: e.dob || "",
    email: e.email || e.doctorId?.email || "",
    countryCode: e.countryCode || "",
    phoneNumber: e.phoneNumber || "",
    country: e.country || "",
    state: e.state || "",
    city: e.city || "",
    zip: e.zip || "",
    address: e.address || "",
    specialization: (() => {
      const saved = e.specialization || "";
      return saved && !SPECIALTIES.includes(saved) ? "Other" : saved;
    })(),
    customSpecialty: (() => {
      const saved = e.specialization || "";
      return saved && !SPECIALTIES.includes(saved) ? saved : "";
    })(),
    subSpecialization: e.subSpecialization || "",
    qualification: e.qualification || "",
    experience: e.experience ? String(e.experience) : "",
    medicalSchool: e.medicalSchool || "",
    registrationYear: e.registrationYear || "",
    medicalCouncilName: e.medicalCouncilName || "",
    medicalRegistrationNumber: e.medicalRegistrationNumber || "",
    npiNumber: e.npiNumber || "",
    medicalLicense: e.medicalLicense || "",
    idProofType: e.idProofType || "",
    consultationMode: e.consultationMode || "",
    consultantFees: e.consultantFees ? String(e.consultantFees) : "",
    feeCurrency: e.feeCurrency || "USD",
    clinicName: e.clinicName || "",
    clinicAddress: e.clinicAddress || "",
    aboutDoctor: e.aboutDoctor || "",
    licensedStates: Array.isArray(e.licensedStates)
      ? e.licensedStates
      : e.licensedStates
        ? [e.licensedStates]
        : e.state
          ? [e.state]
          : [],
    internationalLicenses: Array.isArray(e.internationalLicenses)
      ? e.internationalLicenses
      : e.internationalLicenses
        ? [e.internationalLicenses]
        : [],
    payoutMethod: e.payoutMethod || "",
    bankName: e.bankName || "",
    // accountHolderName: e.accountHolderName || "",
    accountNumber: "", // never pre-filled: the page only knows the last four digits
    ifscCode: e.ifscCode || "",
    paypalId: e.paypalId || "",
    // payoutEmail: e.payoutEmail || "",
    // stripeAccountId: e.stripeAccountId || "",
  });
  const f = (k) => (v) =>
    setD((p) => ({ ...p, [k]: typeof v === "string" ? v : v.target.value }));
  const [phoneCountryCode, setPhoneCountryCode] = useState(
    getCountryCodeFromDialCode(e.countryCode),
  );
  const stateConfig = STATE_LICENSING_COUNTRIES[d.country] || null;

  // ── File URLs ──
  const [urls, setUrls] = useState({
    profilePhoto: e.profilePhoto || "",
    idProof: e.idProof || "",
    degreeFile: e.degreeFile || "",
    medicalLicenseFile: e.medicalLicenseFile || "",
    malpracticeInsuranceFile: e.malpracticeInsuranceFile || "",
  });
  const setUrl = (k) => (v) => setUrls((p) => ({ ...p, [k]: v }));

  // ── Languages ──
  const rawLangs = e.languagesKnown;
  const [langsInput, setLangsInput] = useState(
    Array.isArray(rawLangs)
      ? rawLangs.join(", ")
      : typeof rawLangs === "string"
        ? rawLangs
        : "",
  );

  // ── Availability ──
  const [timezone, setTimezone] = useState(e.timezone || "");
  // Always a complete, well-formed week, whatever is stored. Days without a schedule start switched off;
  // the week is saved only if the admin changes it, never as a made-up all-off week.
  const [avail, setAvail] = useState(() => editableSchedule(e.availability));
  const [availTouched, setAvailTouched] = useState(false);
  const setAvailEdited = (updater) => {
    setAvailTouched(true);
    setAvail(updater);
  };
  const toggleDay = (day) =>
    setAvailEdited((p) => ({ ...p, [day]: { ...p[day], enabled: !p[day].enabled } }));
  const addBlock = (day) =>
    setAvailEdited((p) => ({
      ...p,
      [day]: {
        ...p[day],
        blocks: [...p[day].blocks, { start: "09:00", end: "17:00" }],
      },
    }));
  const removeBlock = (day, i) =>
    setAvailEdited((p) => {
      const blocks = p[day].blocks.filter((_, j) => j !== i);
      return {
        ...p,
        [day]: {
          ...p[day],
          blocks: blocks.length ? blocks : [{ start: "09:00", end: "17:00" }],
        },
      };
    });
  const updateBlock = (day, i, field, val) =>
    setAvailEdited((p) => {
      const blocks = [...p[day].blocks];
      blocks[i] = { ...blocks[i], [field]: val };
      return { ...p, [day]: { ...p[day], blocks } };
    });

  // ── Save state ──
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setBusy(true);
    setError("");
    try {
      const languagesKnown = langsInput
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean);
      const payload = {
        ...d,
        specialization:
          d.specialization === "Other"
            ? d.customSpecialty || "Other"
            : d.specialization,
        experience: d.experience ? Number(d.experience) : undefined,
        consultantFees: d.consultantFees ? Number(d.consultantFees) : undefined,
        languagesKnown,
        licensedStates: Array.isArray(d.licensedStates)
          ? d.licensedStates
          : typeof d.licensedStates === "string"
            ? d.licensedStates.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
        internationalLicenses: Array.isArray(d.internationalLicenses)
          ? d.internationalLicenses
          : typeof d.internationalLicenses === "string"
            ? d.internationalLicenses.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
        ...urls,
        timezone,
        ...(availTouched ? { availability: avail } : {}),
      };
      delete payload.customSpecialty;
      // A blank account number means "keep the stored one": it is never sent.
      if (!String(payload.accountNumber || "").trim()) delete payload.accountNumber;
      else payload.accountNumber = String(payload.accountNumber).trim();
      const res = await api.put(`/api/admin/doctors/${e._id}`, payload);
      onSaved(res.data.enrollment);
      showToast("Doctor profile updated successfully.");
    } catch (err) {
      setError(err?.response?.data?.msg || "Save failed — please try again.");
    } finally {
      setBusy(false);
    }
  };

  // ── Shared input styles ──
  const INP = {
    padding: "9px 12px",
    border: "1.5px solid #e2e8f0",
    borderRadius: 8,
    fontSize: 14,
    fontFamily: "inherit",
    color: "#0f172a",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
    background: "#fff",
    transition: "border-color 0.2s",
  };
  const SEL = {
    ...INP,
    cursor: "pointer",
    appearance: "none",
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 12px center",
    paddingRight: 32,
  };
  const TA = { ...INP, resize: "vertical", minHeight: 90 };
  const LBL = {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    marginBottom: 5,
  };
  const G2 = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))",
    gap: "16px 20px",
  };

  /* ── Save/Cancel toolbar ── */
  const Toolbar = () => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 18px",
        background: "#eff6ff",
        border: "1.5px solid #bfdbfe",
        borderRadius: 10,
        marginBottom: 20,
        flexWrap: "wrap",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 20 }}>✏️</span>
        <div>
          <div style={{ fontWeight: 700, color: "#1d4ed8", fontSize: 14 }}>
            Edit Mode Active
          </div>
          <div style={{ fontSize: 12, color: "#3b82f6" }}>
            Changes are saved to the database when you click "Save Changes".
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button
          onClick={onCancel}
          disabled={busy}
          style={{
            padding: "8px 18px",
            borderRadius: 8,
            border: "1.5px solid #e2e8f0",
            background: "#fff",
            color: "#334155",
            fontWeight: 600,
            fontSize: 13,
            cursor: busy ? "not-allowed" : "pointer",
            fontFamily: "inherit",
          }}
        >
          ✕ Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={busy}
          style={{
            padding: "8px 22px",
            borderRadius: 8,
            border: "none",
            background: busy ? "#93c5fd" : "#2563eb",
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
            cursor: busy ? "not-allowed" : "pointer",
            fontFamily: "inherit",
          }}
        >
          {busy ? "Saving…" : "💾 Save Changes"}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <Toolbar />

      {/* ── 1. Profile Photo ── */}
      <Section icon="📷" title="Profile Photo" accent>
        <AdminPhotoUpload
          currentUrl={urls.profilePhoto}
          onChange={setUrl("profilePhoto")}
          enrollmentId={e._id}
        />
      </Section>

      {/* ── 2. Personal Information ── */}
      <Section icon="👤" title="Personal Information" accent>
        <div style={G2}>
          <FG label="First Name">
            <input
              style={INP}
              value={d.firstName}
              onChange={f("firstName")}
              placeholder="First name"
            />
          </FG>
          <FG label="Last Name / Surname">
            <input
              style={INP}
              value={d.surname}
              onChange={f("surname")}
              placeholder="Surname"
            />
          </FG>
          <FG label="Gender">
            <select style={SEL} value={d.gender} onChange={f("gender")}>
              <option value="">Select…</option>
              {(d.gender && !GENDERS.includes(d.gender) ? [...GENDERS, d.gender] : GENDERS).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </FG>
          <FG label="Date of Birth">
            <input style={INP} type="date" value={d.dob} onChange={f("dob")} />
          </FG>
          <FG label="Email">
            <input
              style={INP}
              type="email"
              value={d.email}
              onChange={f("email")}
              placeholder="doctor@email.com"
            />
          </FG>
          <FG label="Phone Number">
            <PhoneInputField
              value={(d.countryCode || "") + (d.phoneNumber || "")}
              onChange={(value, countryMeta) => {
                const next = splitPhoneValue(value, countryMeta);
                setD((p) => ({
                  ...p,
                  countryCode: next.countryCode,
                  phoneNumber: next.phone,
                }));
              }}
              onCountryChange={(countryMeta) => {
                setPhoneCountryCode(countryMeta.code || "auto");
                setD((p) => ({
                  ...p,
                  countryCode: countryMeta.dialCode || p.countryCode,
                }));
              }}
              defaultCountry={phoneCountryCode}
              placeholder="Mobile number"
              showCountryNameInDropdown={true}
            />
          </FG>
        </div>
      </Section>

      {/* ── 3. Location ── */}
      {/* <Section icon="📍" title="Location" accent>
        <div style={G2}>
          <FG label="Country">
            <select style={SEL} value={d.country} onChange={f("country")}>
              <option value="">Select country…</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FG>
          <FG label="State / Province">
            <input
              style={INP}
              value={d.state}
              onChange={f("state")}
              placeholder="State or province"
            />
          </FG>
          <FG label="City">
            <input
              style={INP}
              value={d.city}
              onChange={f("city")}
              placeholder="City"
            />
          </FG>
          <FG label="ZIP / Postal Code">
            <input
              style={INP}
              value={d.zip}
              onChange={f("zip")}
              placeholder="ZIP or postal code"
            />
          </FG>
          <FG label="Street Address" full>
            <input
              style={INP}
              value={d.address}
              onChange={f("address")}
              placeholder="Full street address"
            />
          </FG>
        </div>
      </Section> */}
      {/* ── 3. Location ── */}
      <Section icon="📍" title="Location" accent>
        <div style={G2}>
          <FG label="Country">
            <select
              style={SEL}
              value={d.country}
              onChange={(ev) => {
                f("country")(ev);
                setD((p) => ({ ...p, state: "" })); // reset state when country changes
              }}
            >
              <option value="">Select country…</option>
              {Country.getAllCountries().map((c) => (
                <option key={c.isoCode} value={c.isoCode}>
                  {c.name}
                </option>
              ))}
            </select>
          </FG>
          <FG label="State / Province">
            {(() => {
              const states = d.country
                ? State.getStatesOfCountry(d.country)
                : [];
              return states.length > 0 ? (
                <select style={SEL} value={stateCode(d.country, d.state)} onChange={f("state")}>
                  <option value="">
                    {d.country ? "Select state…" : "Select country first"}
                  </option>
                  {states.map((s) => (
                    <option key={s.isoCode} value={s.isoCode}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  style={INP}
                  value={d.state}
                  onChange={f("state")}
                  placeholder={
                    d.country ? "State or province" : "Select country first"
                  }
                  disabled={!d.country}
                />
              );
            })()}
          </FG>
          <FG label="City">
            <input
              style={INP}
              value={d.city}
              onChange={f("city")}
              placeholder="City"
            />
          </FG>
          <FG label="ZIP / Postal Code">
            <input
              style={INP}
              value={d.zip}
              onChange={f("zip")}
              placeholder="ZIP or postal code"
            />
          </FG>
          <FG label="Street Address" full>
            <input
              style={INP}
              value={d.address}
              onChange={f("address")}
              placeholder="Full street address"
            />
          </FG>
        </div>
      </Section>

      {/* ── 4. Professional Details ── */}
      <Section icon="🩺" title="Professional Details" accent>
        <div style={G2}>
          <FG label="Specialization">
            <select
              style={SEL}
              value={
                SPECIALTIES.includes(d.specialization)
                  ? d.specialization
                  : d.specialization
                    ? "Other"
                    : ""
              }
              onChange={(ev) => {
                if (ev.target.value === "Other") {
                  f("specialization")("Other");
                  if (
                    !d.customSpecialty &&
                    d.specialization &&
                    !SPECIALTIES.includes(d.specialization)
                  ) {
                    f("customSpecialty")(d.specialization);
                  }
                } else {
                  f("specialization")(ev.target.value);
                  f("customSpecialty")("");
                }
              }}
            >
              <option value="">Select…</option>
              {SPECIALTIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FG>
          {(d.specialization === "Other" ||
            (d.specialization && !SPECIALTIES.includes(d.specialization))) && (
              <FG label="Custom Specialty">
                <input
                  style={INP}
                  value={
                    d.customSpecialty ||
                    (d.specialization && !SPECIALTIES.includes(d.specialization)
                      ? d.specialization
                      : "")
                  }
                  onChange={f("customSpecialty")}
                  placeholder="e.g. Sports Medicine"
                />
              </FG>
            )}
          <FG label="Sub-Specialization">
            <input
              style={INP}
              value={d.subSpecialization}
              onChange={f("subSpecialization")}
              placeholder="e.g. Interventional Cardiology"
            />
          </FG>
          <FG label="Qualification">
            <input
              style={INP}
              list="adp-qualification-options"
              value={d.qualification}
              onChange={f("qualification")}
              maxLength={100}
              placeholder="e.g. MBBS, MD"
            />
            <datalist id="adp-qualification-options">
              {QUALIFICATIONS.map((q) => (
                <option key={q} value={q} />
              ))}
            </datalist>
          </FG>
          <FG label="Years of Experience">
            <input
              style={INP}
              type="text"
              inputMode="numeric"
              value={d.experience}
              onChange={(ev) =>
                f("experience")(ev.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="e.g. 10"
            />
          </FG>
          <FG label="Medical School">
            <input
              style={INP}
              value={d.medicalSchool}
              onChange={f("medicalSchool")}
              placeholder="School name"
            />
          </FG>
          <FG label="Graduation / Registration Year">
            <input
              style={INP}
              value={d.registrationYear}
              onChange={f("registrationYear")}
              placeholder="YYYY"
            />
          </FG>
          <FG label="Medical Council Name">
            <input
              style={INP}
              value={d.medicalCouncilName}
              onChange={f("medicalCouncilName")}
              placeholder="e.g. MCI, GMC, AMA"
            />
          </FG>
          <FG label="Registration Number / NPI">
            <input
              style={INP}
              value={d.medicalRegistrationNumber}
              onChange={f("medicalRegistrationNumber")}
              placeholder="Registration or NPI"
            />
          </FG>
          <FG label="NPI Number (US, 10 digits)">
            <input
              style={INP}
              value={d.npiNumber}
              onChange={f("npiNumber")}
              inputMode="numeric"
              maxLength={10}
              placeholder="10 digits"
            />
          </FG>
          <FG label="Medical License Number">
            <input
              style={INP}
              value={d.medicalLicense}
              onChange={f("medicalLicense")}
              placeholder="License number"
            />
          </FG>
          {/* <FG label="ID Proof Type">
            <select
              style={SEL}
              value={d.idProofType}
              onChange={f("idProofType")}
            >
              <option value="">Select…</option>
              {ID_PROOF_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </FG> */}
          {stateConfig && (
            <FG label={`${stateConfig.label} Licensing`} full>
              <AdminMultiSelect
                items={stateConfig.items}
                selected={
                  Array.isArray(d.licensedStates) ? d.licensedStates : []
                }
                onChange={(v) => setD((p) => ({ ...p, licensedStates: v }))}
                placeholder={`Select ${stateConfig.plural.toLowerCase()}...`}
              />
            </FG>
          )}
          <FG label="International Medical Licenses" full>
            <AdminMultiSelect
              items={Country.getAllCountries()
                .filter((c) => c.isoCode !== d.country)
                .map((c) => c.name)}
              selected={
                Array.isArray(d.internationalLicenses)
                  ? d.internationalLicenses
                  : []
              }
              onChange={(v) =>
                setD((p) => ({ ...p, internationalLicenses: v }))
              }
              placeholder="Select countries where you hold a medical license..."
            />
          </FG>
        </div>
      </Section>

      {/* ── 5. Consultation & Practice ── */}
      <Section icon="🏥" title="Consultation & Practice" accent>
        <div style={G2}>
          {/* <FG label="Consultation Mode">
            <select
              style={SEL}
              value={d.consultationMode}
              onChange={f("consultationMode")}
            >
              <option value="">Select…</option>
              {CONSULTATION_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </FG> */}
          <FG label="Consultation Fee">
            <div
              style={{
                display: "flex",
                border: "1.5px solid #e2e8f0",
                borderRadius: 8,
                overflow: "hidden",
              }}
            >
              <select
                value={d.feeCurrency}
                onChange={f("feeCurrency")}
                style={{
                  padding: "9px 8px",
                  background: "#f8fafc",
                  border: "none",
                  borderRight: "1.5px solid #e2e8f0",
                  fontFamily: "inherit",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  outline: "none",
                  flexShrink: 0,
                }}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                style={{ ...INP, border: "none", borderRadius: 0, flex: 1 }}
                type="number"
                min="0"
                step="1"
                value={d.consultantFees}
                onChange={f("consultantFees")}
                placeholder="500"
              />
            </div>
          </FG>
          <FG label="Clinic / Practice Name">
            <input
              style={INP}
              value={d.clinicName}
              onChange={f("clinicName")}
              placeholder="Clinic or practice name"
            />
          </FG>
          <FG label="Clinic Address" full>
            <input
              style={INP}
              value={d.clinicAddress}
              onChange={f("clinicAddress")}
              placeholder="Clinic street address"
            />
          </FG>
          <FG label="About Doctor" full>
            <textarea
              style={TA}
              value={d.aboutDoctor}
              onChange={f("aboutDoctor")}
              placeholder="Professional bio, areas of focus, patient care philosophy…"
            />
          </FG>
        </div>
      </Section>

      {/* ── 6. Languages ── */}
      <Section icon="🌐" title="Languages Known" accent>
        <FG label="Languages (comma-separated)">
          <input
            style={INP}
            value={langsInput}
            onChange={(e) => setLangsInput(e.target.value)}
            placeholder="English, Hindi, French, Spanish…"
          />
        </FG>
        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
          Separate each language with a comma.
        </div>
        {langsInput.trim() && (
          <div
            style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}
          >
            {langsInput
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean)
              .map((lang) => (
                <span
                  key={lang}
                  style={{
                    padding: "3px 10px",
                    background: "rgba(37,99,235,0.1)",
                    color: "#2563eb",
                    borderRadius: 50,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {lang}
                </span>
              ))}
          </div>
        )}
      </Section>

      {/* ── 7. Documents ── */}
      <Section icon="📋" title="Submitted Documents" accent>
        <div
          style={{
            padding: "10px 14px",
            background: "#fef9c3",
            border: "1px solid #fde68a",
            borderRadius: 8,
            fontSize: 12,
            color: "#92400e",
            marginBottom: 14,
          }}
        >
          ℹ️ Upload a new file to replace an existing document. Existing
          documents remain unchanged unless you upload a replacement.
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
            gap: 14,
          }}
        >
          <AdminDocUpload
            label="Government ID / Nationality Proof"
            currentUrl={urls.idProof}
            onChange={setUrl("idProof")}
            enrollmentId={e._id}
            field="idProof"
          />
          <AdminDocUpload
            label="Medical Degree Certificate"
            currentUrl={urls.degreeFile}
            onChange={setUrl("degreeFile")}
            enrollmentId={e._id}
            field="degreeFile"
          />
          <AdminDocUpload
            label="Medical License Document"
            currentUrl={urls.medicalLicenseFile}
            onChange={setUrl("medicalLicenseFile")}
            enrollmentId={e._id}
            field="medicalLicenseFile"
          />
          <AdminDocUpload
            label="Malpractice Insurance License"
            currentUrl={urls.malpracticeInsuranceFile}
            onChange={setUrl("malpracticeInsuranceFile")}
            enrollmentId={e._id}
            field="malpracticeInsuranceFile"
          />
        </div>
      </Section>

      {/* ── 8. Availability ── */}
      <Section icon="🗓️" title="Availability Schedule" accent>
        {/* Timezone */}
        <div style={{ marginBottom: 20 }}>
          <label style={LBL}>Timezone</label>
          <TimezoneSelect value={timezone} onChange={setTimezone} />
          {timezone && (
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
              Current: {timezone}
            </div>
          )}
        </div>

        {/* Day-by-day schedule */}
        {DAYS.map((day) => {
          const day_data = avail[day] || {
            enabled: false,
            blocks: [{ start: "09:00", end: "17:00" }],
          };
          return (
            <div
              key={day}
              style={{
                background: day_data.enabled ? "#eff6ff" : "#f8fafc",
                border: `1px solid ${day_data.enabled ? "#bfdbfe" : "#e2e8f0"}`,
                borderRadius: 10,
                padding: 14,
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: day_data.enabled ? 10 : 0,
                }}
              >
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 13,
                    color: day_data.enabled ? "#1d4ed8" : "#94a3b8",
                  }}
                >
                  {day}
                </span>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      color: day_data.enabled ? "#1d4ed8" : "#94a3b8",
                      fontWeight: 600,
                    }}
                  >
                    {day_data.enabled ? "Available" : "Off"}
                  </span>
                  <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (() => toggleDay(day))(e); } }}
                    style={{
                      position: "relative",
                      width: 40,
                      height: 22,
                      background: day_data.enabled ? "#2563eb" : "#e2e8f0",
                      borderRadius: 11,
                      cursor: "pointer",
                      transition: "background 0.2s",
                      flexShrink: 0,
                    }}
                    onClick={() => toggleDay(day)}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: 2,
                        left: day_data.enabled ? 20 : 2,
                        width: 18,
                        height: 18,
                        background: "#fff",
                        borderRadius: "50%",
                        transition: "left 0.2s",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                      }}
                    />
                  </div>
                </label>
              </div>
              {day_data.enabled && (
                <div>
                  {(day_data.blocks || []).map((block, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <input
                        type="time"
                        value={block.start}
                        onChange={(ev) =>
                          updateBlock(day, i, "start", ev.target.value)
                        }
                        style={{
                          padding: "7px 10px",
                          border: "1.5px solid #e2e8f0",
                          borderRadius: 7,
                          fontSize: 13,
                          outline: "none",
                          width: 120,
                          fontFamily: "inherit",
                        }}
                      />
                      <span
                        style={{
                          color: "#94a3b8",
                          fontWeight: 600,
                          fontSize: 13,
                        }}
                      >
                        to
                      </span>
                      <input
                        type="time"
                        value={block.end}
                        onChange={(ev) =>
                          updateBlock(day, i, "end", ev.target.value)
                        }
                        style={{
                          padding: "7px 10px",
                          border: "1.5px solid #e2e8f0",
                          borderRadius: 7,
                          fontSize: 13,
                          outline: "none",
                          width: 120,
                          fontFamily: "inherit",
                        }}
                      />
                      {(day_data.blocks || []).length > 1 && (
                        <button
                          onClick={() => removeBlock(day, i)}
                          style={{
                            padding: "5px 10px",
                            borderRadius: 6,
                            border: "1.5px solid #fecdd3",
                            background: "#fff1f2",
                            color: "#be123c",
                            fontSize: 11,
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => addBlock(day)}
                    style={{
                      padding: "5px 12px",
                      borderRadius: 6,
                      border: "1.5px solid #e2e8f0",
                      background: "#fff",
                      color: "#334155",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      marginTop: 2,
                      fontFamily: "inherit",
                    }}
                  >
                    + Add Time Block
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </Section>

      {/* ── 9. Payout ── */}
      <Section icon="💳" title="Payout Information" accent>
        <div style={G2}>
          <FG label="Payment Method">
            <select style={INP} value={d.payoutMethod} onChange={f("payoutMethod")}>
              <option value="">Not chosen</option>
              {PAYOUT_METHODS.map((m) => <option key={m} value={m}>{PAYOUT_METHOD_LABELS[m]}</option>)}
            </select>
          </FG>
          <FG label="Bank Name">
            <input
              style={INP}
              value={d.bankName}
              onChange={f("bankName")}
              placeholder="Bank name"
            />
          </FG>
          {/* <FG label="Account Holder Name">
            <input
              style={INP}
              value={d.accountHolderName}
              onChange={f("accountHolderName")}
              placeholder="Full name on account"
            />
          </FG> */}
          <FG label="Account Number">
            <input
              style={INP}
              value={d.accountNumber}
              onChange={f("accountNumber")}
              placeholder={e.hasAccountNumber ? `Leave blank to keep ${String(e.accountNumberMasked || "").includes("@") ? e.accountNumberMasked : `•••• ${e.accountNumberLast4 || ""}`}` : "Account number"}
              autoComplete="off"
            />
          </FG>
          <FG label="SWIFT / IFSC / BIC Code">
            <input
              style={INP}
              value={d.ifscCode}
              onChange={f("ifscCode")}
              placeholder="SWIFT, IFSC, or BIC"
            />
          </FG>
          <FG label="PayPal ID">
            <input
              style={INP}
              value={d.paypalId}
              onChange={f("paypalId")}
              placeholder="PayPal email or username"
            />
          </FG>
          {/* <FG label="Payout Email">
            <input
              style={INP}
              type="email"
              value={d.payoutEmail}
              onChange={f("payoutEmail")}
              placeholder="Payout email address"
            /> 
          </FG> */}
          {/* <FG label="Stripe Account ID">
            <input
              style={INP}
              value={d.stripeAccountId}
              onChange={f("stripeAccountId")}
              placeholder="acct_xxxxxxxx"
            />
          </FG> */}
        </div>
      </Section>

      {/* ── Error ── */}
      {error && (
        <div
          style={{
            padding: "12px 16px",
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            borderRadius: 8,
            color: "#be123c",
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 16,
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* ── Bottom Save/Cancel ── */}
      <div
        style={{
          display: "flex",
          gap: 12,
          justifyContent: "flex-end",
          paddingTop: 20,
          borderTop: "1px solid #e2e8f0",
        }}
      >
        <button
          onClick={onCancel}
          disabled={busy}
          style={{
            padding: "10px 24px",
            borderRadius: 8,
            border: "1.5px solid #e2e8f0",
            background: "#fff",
            color: "#334155",
            fontWeight: 600,
            fontSize: 14,
            cursor: busy ? "not-allowed" : "pointer",
            fontFamily: "inherit",
          }}
        >
          ✕ Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={busy}
          style={{
            padding: "10px 28px",
            borderRadius: 8,
            border: "none",
            background: busy ? "#93c5fd" : "#2563eb",
            color: "#fff",
            fontWeight: 700,
            fontSize: 14,
            cursor: busy ? "not-allowed" : "pointer",
            fontFamily: "inherit",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {busy ? "Saving…" : "💾 Save Changes"}
        </button>
      </div>
    </div>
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
      <div className="adpv">
        {toast && (
          <div className={`adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`}>
            <span>{toast.ok ? "✓" : "!"}</span> {toast.msg}
          </div>
        )}
        <div className="adpv-editbar" role="status">
          <span>Editing {fullName}</span>
          <button
            type="button"
            className="adpv-btn"
            onClick={() => {
              setEditMode(false);
              refresh();
            }}
          >
            ✕ Cancel Edit
          </button>
        </div>
        <AdminEditForm
          enrollment={enrollment}
          onSaved={(updated) => {
            applyUpdated(updated);
            setEditMode(false);
          }}
          onCancel={() => setEditMode(false)}
          showToast={showToast}
        />
      </div>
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
