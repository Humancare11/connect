import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api";
import { PAYOUT_METHOD_LABELS, SPECIALTIES, isUsCountry, isValidNpi } from "../doctors/enrollment/fieldRules";
import {
  REFERRAL_LABELS, getCountryName, getStateName, isFilled, describeDob, licenceStatus, formatDay,
  describeFee, describeServiceFee, splitRegistration, licenceDetails, licenceDocuments, stepInfo, headerDates, headerSubtitle,
  describeHours, dayChips, zoneOffset, priceEnteredAs, progressStrip, earlierRows, earlierSchedule, missingLicenceNote,
} from "./doctorProfileViewHelpers";
import { zoneWithAbbreviation } from "../../utils/timezones";
import "./AdminDoctorProfile.css";

// Read-only "View Profile" page body, matching docs/design/admin-profile-v3/Profile-v3-View.html.
// The data comes from GET /api/admin/doctors/:id. Signed document helpers are passed in by the page.

const STATUS_CHIP = {
  pending: { cls: "adpv3-chip--amber", label: "Pending review" },
  approved: { cls: "adpv3-chip--green", label: "Approved" },
  rejected: { cls: "adpv3-chip--red", label: "Rejected" },
};
const REQUEST_CHIP = {
  new_enrollment: "New enrollment",
  profile_update: "Profile update request",
  profile_delete: "Profile delete request",
};
const DOC_BUTTON_STYLE = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 7,
  minHeight: 38,
  padding: "7px 13px",
  background: "#fff",
  color: "#17345e",
  border: "1px solid #cdd9eb",
  borderRadius: 11,
  fontSize: 13.5,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "inherit",
};
const LINK_BUTTON_STYLE = {
  background: "none",
  border: 0,
  padding: "6px 0",
  minHeight: 32,
  color: "#1546b5",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "inherit",
};

const Svg = ({ children, size = 17, stroke = "#1546b5", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const FILE_PATH = <><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" /><path d="M14 3v6h6" /></>;
const ICON_EARLIER = <path d="M3 7h18M3 12h18M3 17h12" />;
const ICON_PHOTO_ID = <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="12" r="2.5" /><path d="M14 10h4M14 14h4" /></>;
const ICON_SHIELD = <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />;

// One value box. `req` shows the red *, `opt` the grey "optional" tag, `tag` a small grey note such as "US only".
function K({ label, req, opt, tag, span, full, tone, children, value }) {
  const cls = `adpv3-kv${span === 2 ? " adpv3-span2" : ""}${span === 3 ? " adpv3-span3" : ""}${full ? " adpv3-full" : ""}${tone ? ` adpv3-kv--${tone}` : ""}`;
  return (
    <div className={cls}>
      <div className="adpv3-lbl">
        {label}
        {req && <> <span className="adpv3-rq">*</span></>}
        {opt && <> <span className="adpv3-op">optional</span></>}
        {tag && <> <span className="adpv3-op">{tag}</span></>}
      </div>
      {children !== undefined ? children : (isFilled(value) ? <div className="adpv3-val">{value}</div> : <div className="adpv3-empty">Not provided</div>)}
    </div>
  );
}
const Sub = ({ children }) => <div className="adpv3-sub">{children}</div>;

function StepCard({ id, num, title, subtitle, info, children }) {
  const statusClass = info.status === "completed" ? "adpv3-chip--green" : info.status === "filled" ? (info.mandatory ? "adpv3-chip--amber" : "adpv3-chip--green") : "adpv3-chip--amber";
  return (
    <section className="adpv3-card" aria-labelledby={`${id}-title`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{num}</div>
        <div className="adpv3-ttl">
          <h2 id={`${id}-title`}><span className="adpv-visually-hidden">Step {num} · </span>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className={`adpv3-chip ${info.mandatory ? "adpv3-chip--red" : "adpv3-chip--grey"}`}>{info.mandatory ? "Mandatory" : "Optional"}</span>
        <span className={`adpv3-chip ${statusClass}`}><span className="adpv3-dot" aria-hidden="true" />{info.statusLabel}</span>
      </div>
      <div className="adpv3-cbd">{children}</div>
    </section>
  );
}

function Actions({ where, e, requestType, canApprove, busy, onEdit, onApprove, onReject, onApproveDelete, onRejectDelete }) {
  const isDelete = requestType === "profile_delete";
  return (
    <div className="adpv3-actions">
      <button type="button" className="adpv3-btn" onClick={onEdit}>
        <Svg size={16} stroke="currentColor"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></Svg>
        Edit profile
      </button>
      {isDelete ? (
        <>
          <button type="button" className="adpv3-btn adpv3-btn--reject" onClick={onRejectDelete} disabled={busy}>{busy ? "Processing…" : "Reject Delete"}</button>
          <button type="button" className="adpv3-btn adpv3-btn--approve" onClick={onApproveDelete} disabled={busy}>{busy ? "Processing…" : "Approve Delete"}</button>
        </>
      ) : (
        <>
          {e.approvalStatus !== "rejected" && (
            <button type="button" className="adpv3-btn adpv3-btn--reject" onClick={onReject} disabled={busy}>
              <Svg size={16} stroke="currentColor" width={2.4}><path d="M18 6L6 18M6 6l12 12" /></Svg>
              {busy ? "Processing…" : "Reject"}
            </button>
          )}
          {canApprove && (
            <button type="button" className="adpv3-btn adpv3-btn--approve" onClick={onApprove} disabled={busy}>
              <Svg size={16} stroke="currentColor" width={2.4}><path d="M20 6L9 17l-5-5" /></Svg>
              {busy ? "Processing…" : "Approve"}
            </button>
          )}
          {!canApprove && e.approvalStatus === "approved" && <span className="adpv-approved-note" data-where={where}>✓ Approved</span>}
        </>
      )}
    </div>
  );
}

// A document of Step 2: its name and an Open button, or a grey "Not uploaded" card.
function DocCard({ label, req, opt, icon, filename, enrollmentId, field, parts }) {
  const { SignedDocumentButton, getFileType, displayFileName } = parts;
  const title = (
    <div className="adpv3-doc-title">{label}{req && <> <span className="adpv3-rq">*</span></>}{opt && <> <span className="adpv3-op">optional</span></>}</div>
  );
  if (!isFilled(filename)) {
    return (
      <div className="adpv3-doc adpv3-doc--none adpv3-span2">
        <div className="adpv3-fi adpv3-fi--grey"><Svg stroke="#7b8aa3">{icon}</Svg></div>
        <div className="adpv3-doc-main">{title}<div className="adpv3-empty adpv3-empty--sm">Not uploaded</div></div>
      </div>
    );
  }
  const kind = getFileType(filename);
  return (
    <div className="adpv3-doc adpv3-span2">
      <div className="adpv3-fi"><Svg stroke="#078849">{icon}</Svg></div>
      <div className="adpv3-doc-main">
        {title}
        <div className="adpv3-fn" title={displayFileName(filename)}>{displayFileName(filename)}{kind === "image" ? " · image" : ""}</div>
      </div>
      <SignedDocumentButton enrollmentId={enrollmentId} field={field} label="Open" style={DOC_BUTTON_STYLE} />
    </div>
  );
}

// One listed state or country: its document, or "Missing" (blocks approval), or "Not required".
function LicenceRow({ row, enrollmentId, parts }) {
  const { SignedDocumentButton } = parts;
  const testId = `licence-doc-${row.kind}-${row.name}`;
  if (row.status === "missing") {
    return (
      <div className="adpv3-miss adpv3-span2" data-testid={testId}>
        <div className="adpv3-doc-main">
          <div className="adpv3-doc-name">{row.label}</div>
          <div className="adpv3-miss-text">Missing · not uploaded</div>
        </div>
        <span className="adpv3-chip adpv3-chip--red adpv3-chip--sm">Blocks approval</span>
      </div>
    );
  }
  if (row.status === "not_required") {
    return (
      <div className="adpv3-doc adpv3-doc--none adpv3-span2" data-testid={testId}>
        <div className="adpv3-fi adpv3-fi--grey"><Svg stroke="#7b8aa3">{FILE_PATH}</Svg></div>
        <div className="adpv3-doc-main">
          <div className="adpv3-doc-name">{row.label}</div>
          <div className="adpv3-fn">Not asked for: the doctor is not registered in the US</div>
        </div>
        <span className="adpv3-chip adpv3-chip--grey adpv3-chip--sm">Not required</span>
      </div>
    );
  }
  return (
    <div className="adpv3-doc adpv3-span2" data-testid={testId}>
      <div className="adpv3-fi"><Svg stroke="#078849">{FILE_PATH}</Svg></div>
      <div className="adpv3-doc-main">
        <div className="adpv3-doc-name">{row.label}</div>
        <div className="adpv3-fn" title={row.fileName}>{row.fileName}</div>
      </div>
      <span className="adpv3-chip adpv3-chip--green adpv3-chip--sm"><Svg size={14} stroke="#087a41" width={3}><path d="M5 12l5 5 9-10" /></Svg>Uploaded</span>
      <SignedDocumentButton enrollmentId={enrollmentId} field="additionalLicences" params={{ kind: row.kind, name: row.name }} label="View" style={LINK_BUTTON_STYLE} />
    </div>
  );
}

// Masked account number with a superadmin-only "Reveal". The full number is fetched on demand,
// never held in the page data, and hidden again after 30 seconds.
function AccountNumber({ enrollmentId, hasNumber, last4, masked, canReveal }) {
  const [full, setFull] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hide = () => { clearTimeout(timer.current); setFull(""); };
  const reveal = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/admin/doctors/${enrollmentId}/payout-account`);
      setFull(String(res.data?.accountNumber || ""));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setFull(""), 30000);
    } catch (err) {
      setError(err?.response?.data?.msg || "Could not load the account number.");
    } finally {
      setLoading(false);
    }
  };

  if (!hasNumber) return <div className="adpv3-empty">Not provided</div>;
  return (
    <div className="adpv-account">
      <span className="adpv3-val adpv-mono" aria-live="polite">{full || masked || `•••• •••• ${last4}`}</span>
      {canReveal && (full ? (
        <button type="button" className="adpv-btn adpv-btn--small" onClick={hide}>Hide</button>
      ) : (
        <button type="button" className="adpv-btn adpv-btn--small" onClick={reveal} disabled={loading} aria-label="Reveal full account number (finance only)">
          {loading ? "Loading…" : "Reveal (finance only)"}
        </button>
      ))}
      {error && <span className="adpv3-val" role="alert" style={{ color: "#bd2539", fontSize: 12 }}>{error}</span>}
    </div>
  );
}

const FEE_ICONS = {
  video: <><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" /></>,
  house: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  clinic: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M12 8v6M9 11h6" /></>,
};
function FeeCard({ icon, title, amount }) {
  return (
    <div className={`adpv3-fee${amount ? "" : " adpv3-fee--none"}`}>
      <div className="adpv3-fh"><Svg size={18} stroke={amount ? "#1546b5" : "#7b8aa3"}>{FEE_ICONS[icon]}</Svg>{title}</div>
      {amount ? <div className="adpv3-fp">{amount}</div> : <div className="adpv3-empty adpv3-fee-none">Not offered</div>}
    </div>
  );
}

export default function AdminDoctorProfileView({
  enrollment: e, status, requestType, canApprove, busy, isSuperAdmin, fullName, initials, banners,
  onBack, onEdit, onRefresh, onApprove, onReject, onApproveDelete, onRejectDelete, parts,
}) {
  const { SignedImage, SignedDocumentButton } = parts;
  const statusChip = STATUS_CHIP[status] || STATUS_CHIP.pending;
  const dob = describeDob(e.dob);
  const licence = licenceStatus(e.licenseExpiryDate);
  const fee = describeFee(e);
  const { registration } = splitRegistration(e);
  const extra = licenceDetails(e);
  const licenceDocs = licenceDocuments(e);
  const licenceNote = missingLicenceNote(licenceDocs);
  const earlier = earlierRows(e);
  const schedule = earlierSchedule(e);
  const phone = [e.countryCode, e.phoneNumber].filter(Boolean).join(" ");
  const langs = Array.isArray(e.languagesKnown) ? e.languagesKnown.filter(isFilled) : isFilled(e.languagesKnown) ? [String(e.languagesKnown)] : [];
  const otherText = String(e.referralSourceOther || "").trim();
  const referral = !e.referralSource ? "" : REFERRAL_LABELS[e.referralSource] || String(e.referralSource);
  const customSpecialty = isFilled(e.specialization) && !SPECIALTIES.includes(e.specialization);
  const clinic = e.clinicListing || { count: 0, latest: null };
  const actionProps = { e, requestType, canApprove, busy, onEdit, onApprove, onReject, onApproveDelete, onRejectDelete };
  const initialsText = initials || "D";
  const isUs = isUsCountry(e.registrationCountry);
  const showNpi = isUs || isFilled(extra.npi);
  const hours = describeHours(e.availableHoursText);
  const days = dayChips(e.availableDaysText);
  const offset = zoneOffset(e.timezone);
  const strip = progressStrip(e.stepStatus);
  const meta = [
    { key: "id", label: "Doctor ID", value: e.doctorId?.doctorId || "—" },
    ...headerDates(e).sort((a, b) => ["enrolled", "submitted", "resubmitted", "updated"].indexOf(a.key) - ["enrolled", "submitted", "resubmitted", "updated"].indexOf(b.key)),
  ];

  return (
    <div className="adpv adpv3">
      <div className="adpv3-top">
        <nav className="adpv3-crumb" aria-label="Breadcrumb">
          <button type="button" className="adpv3-btn adpv3-btn--sm" onClick={onBack}>
            <Svg size={16} stroke="currentColor"><path d="M15 18l-6-6 6-6" /></Svg>
            Back to list
          </button>
          <span>Manage Doctors <span className="adpv3-sep">/</span> <strong aria-current="page">{fullName}</strong></span>
        </nav>
        <button type="button" className="adpv3-btn adpv3-btn--sm" onClick={onRefresh} aria-label="Refresh this profile">
          <Svg size={15} stroke="currentColor"><path d="M21 12a9 9 0 11-3-6.7L21 8" /><path d="M21 3v5h-5" /></Svg>
          Refresh
        </button>
      </div>

      <header className="adpv3-hero">
        <div className="adpv3-hero-top">
          <div className="adpv3-avatar">
            {e.profilePhoto ? (
              <SignedImage enrollmentId={e._id} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span aria-hidden="true">{initialsText}</span>} />
            ) : (
              <span aria-hidden="true">{initialsText}</span>
            )}
          </div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips">
              <span className={`adpv3-chip ${statusChip.cls}`}><span className="adpv3-dot" aria-hidden="true" />{statusChip.label}</span>
              {REQUEST_CHIP[requestType] && <span className="adpv3-chip adpv3-chip--blue">{REQUEST_CHIP[requestType]}</span>}
              <span className="adpv3-chip adpv3-chip--grey"><span className="adpv3-dot" aria-hidden="true" style={{ background: e.isOnline ? "#078849" : "#9aa8bf" }} />{e.isOnline ? "Online" : "Offline"}</span>
            </div>
            <h1>{fullName}</h1>
            {headerSubtitle(e) && <div className="adpv3-sub-line">{headerSubtitle(e)}</div>}
          </div>
          <div className="adpv3-hero-actions">
            <Actions where="header" {...actionProps} />
          </div>
        </div>
        <div className="adpv3-meta" style={{ gridTemplateColumns: `repeat(${meta.length}, minmax(0, 1fr))` }}>
          {meta.map((m) => <div key={m.key}><div className="adpv3-lbl">{m.label}</div><div className="adpv3-val">{m.value}</div></div>)}
        </div>
        <div className="adpv3-strip" aria-label="Enrollment steps">
          {strip.map((s) => (
            <span key={s.key} className="adpv3-step" data-done={s.done ? "true" : "false"}>
              <span className={`adpv3-sc${s.done ? " adpv3-sc--done" : ""}`}>
                {s.done && <Svg size={12} stroke="#087a41" width={3}><path d="M20 6L9 17l-5-5" /></Svg>}
              </span>
              {s.label}
            </span>
          ))}
        </div>
      </header>

      {banners}

      <StepCard id="adpv-s1" num={1} title="Personal & contact details" subtitle="Identity, contact and location" info={stepInfo(e.stepStatus, "identity")}>
        <div className="adpv3-grid">
          <Sub>Name &amp; contact</Sub>
          <div className="adpv3-kv adpv3-photo">
            <div className="adpv3-lbl" style={{ margin: 0 }}>Profile photo <span className="adpv3-op">optional</span></div>
            <div className="adpv3-photo-box">
              {e.profilePhoto ? (
                <SignedImage enrollmentId={e._id} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span>Photo</span>} />
              ) : (
                <span>{initialsText}</span>
              )}
            </div>
            {e.profilePhoto
              ? <SignedDocumentButton enrollmentId={e._id} field="profilePhoto" label="View full size" style={LINK_BUTTON_STYLE} />
              : <span className="adpv3-empty adpv3-empty--sm">No photo · initials shown</span>}
          </div>
          <K label="First name" req value={e.firstName} />
          <K label="Last name" req value={e.surname} />
          <K label="Gender" opt value={e.gender === "Others" ? "Other" : e.gender} />
          <K label="Email (login, verified)" value={e.email || e.doctorId?.email} />
          <K label="Mobile" req value={phone} />
          <K label="Date of birth" req>
            {dob.text ? <div className="adpv3-val">{dob.text}{dob.age !== null && <span className="adpv3-muted"> · {dob.age} yrs</span>}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
          <Sub>Location</Sub>
          <K label="Country" req value={getCountryName(e.country)} />
          <K label="State / Province" req value={getStateName(e.state, e.country)} />
          <K label="City" req value={e.city} />
          <K label="ZIP / Postal code" opt value={e.zip} />
          <K label="Street address" full value={e.address} />
          <Sub>Languages &amp; source</Sub>
          <K label="Languages known" opt span={2}>
            {langs.length ? <div className="adpv3-langs">{langs.map((l) => <span key={l} className="adpv3-chip adpv3-chip--blue">{l}</span>)}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
          <K label="How did you hear about us?" req span={2}>
            {referral ? <div className="adpv3-val">{referral}{e.referralSource === "others" && otherText ? <span className="adpv3-muted"> · {otherText}</span> : null}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
        </div>
      </StepCard>

      <StepCard id="adpv-s2" num={2} title="Medical licence verification" subtitle="Registration, licences and documents" info={stepInfo(e.stepStatus, "licence")}>
        <div className="adpv3-grid">
          <Sub>Registration</Sub>
          <K label="Country of registration" req value={getCountryName(e.registrationCountry)} />
          <K label="Medical council / authority" req value={e.medicalCouncilName} />
          <K label={isUs ? "State licence / registration no." : "Registration number"} req value={registration} />
          <K label="Licence expiry">
            {licence.text ? (
              <>
                <div className="adpv3-val">{licence.text}</div>
                <div className="adpv3-chiprow"><span className={`adpv3-chip adpv3-chip--sm ${licence.state === "valid" ? "adpv3-chip--green" : "adpv3-chip--red"}`}>{licence.label}</span></div>
              </>
            ) : <div className="adpv3-empty">Not provided</div>}
          </K>
          {showNpi && (
            <K label="NPI number" req={isUs} tag="US only">
              {isFilled(extra.npi) ? (
                <>
                  <div className="adpv3-val adpv3-npi">{extra.npi}</div>
                  <div className="adpv3-chiprow"><span className={`adpv3-chip adpv3-chip--sm ${isValidNpi(extra.npi) ? "adpv3-chip--green" : "adpv3-chip--red"}`}>{isValidNpi(extra.npi) ? "Check digit valid" : "Check digit not valid"}</span></div>
                </>
              ) : <div className="adpv3-empty">Not provided</div>}
            </K>
          )}
          {(licenceDocs.length > 0 || isFilled(extra.states) || isFilled(extra.countries)) && <Sub>Licensed in other places · a document is required for each</Sub>}
          {licenceDocs.length === 0 && (isFilled(extra.states) || isFilled(extra.countries)) && (
            <>
              {isFilled(extra.states) && <K label="Licensed US states" full value={extra.states} />}
              {isFilled(extra.countries) && <K label="Other licensed countries" full value={extra.countries} />}
            </>
          )}
          {licenceDocs.length > 0 && (
            <>
              {licenceDocs.map((row) => <LicenceRow key={`${row.kind}:${row.name}`} row={row} enrollmentId={e._id} parts={parts} />)}
              {licenceNote && <div className="adpv3-kv adpv3-full adpv3-kv--note" data-testid="licence-missing-note"><div className="adpv3-val adpv3-note">{licenceNote}</div></div>}
            </>
          )}
          <Sub>Documents</Sub>
          <DocCard label="Registration certificate" req icon={FILE_PATH} filename={e.medicalLicenseFile} enrollmentId={e._id} field="medicalLicenseFile" parts={parts} />
          <DocCard label="Primary qualification certificate" icon={FILE_PATH} filename={e.degreeFile} enrollmentId={e._id} field="degreeFile" parts={parts} />
          <DocCard label="Government ID" opt icon={ICON_PHOTO_ID} filename={e.idProof} enrollmentId={e._id} field="idProof" parts={parts} />
          <DocCard label="Malpractice insurance" opt icon={ICON_SHIELD} filename={e.malpracticeInsuranceFile} enrollmentId={e._id} field="malpracticeInsuranceFile" parts={parts} />
        </div>
      </StepCard>

      <StepCard id="adpv-s3" num={3} title="Professional profile" subtitle="Specialty, qualification and bio" info={stepInfo(e.stepStatus, "professional")}>
        <div className="adpv3-grid">
          <K label="Primary specialty">
            {isFilled(e.specialization)
              ? <div className="adpv3-val">{e.specialization}{customSpecialty && <span className="adpv3-chip adpv3-chip--sm adpv3-chip--grey adpv3-inline">Other</span>}</div>
              : <div className="adpv3-empty">Not provided</div>}
          </K>
          <K label="Sub-specialization" value={extra.subSpecialization} />
          <K label="Qualification" value={e.qualification} />
          <K label="Years of experience" value={Number(e.experience) > 0 ? `${Number(e.experience)} years` : ""} />
          <K label="Professional bio" span={3}>
            {isFilled(e.aboutDoctor) ? <div className="adpv3-val adpv3-val--text">{e.aboutDoctor}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
          <K label="Clinic listing" tone="green">
            {clinic.count > 0 ? (
              <div className="adpv3-val">
                {clinic.count} listing{clinic.count === 1 ? "" : "s"} submitted
                {clinic.latest && <span className="adpv3-muted"> · latest: {clinic.latest.status}{clinic.latest.createdAt ? `, ${formatDay(clinic.latest.createdAt)}` : ""}</span>}
              </div>
            ) : (
              <div className="adpv3-empty" style={{ marginBottom: 4 }}>None submitted</div>
            )}
            <Link to="/admin-dashboard/clinic-listings" className="adpv3-link">Open Clinic Listings →</Link>
          </K>
        </div>
      </StepCard>

      <StepCard id="adpv-s4" num={4} title="Availability & consultation fees" subtitle="Schedule and pricing" info={stepInfo(e.stepStatus, "availability")}>
        <div className="adpv3-grid">
          <Sub>Schedule</Sub>
          <K label="Timezone">
            {isFilled(e.timezone) ? (
              <>
                <div className="adpv3-val">{zoneWithAbbreviation(e.timezone)}</div>
                {offset && <div className="adpv3-offset">{offset}</div>}
              </>
            ) : <div className="adpv3-empty">Not provided</div>}
          </K>
          <K label="Consultation duration" value={Number(e.consultationDuration) > 0 ? `${e.consultationDuration} minutes` : ""} />
          <K label="Available hours" span={2}>
            {hours ? (
              <div className="adpv3-hours">
                <span className="adpv3-val">{hours.start}</span>
                <Svg size={16} stroke="#7b8aa3"><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
                <span className="adpv3-val">{hours.end}</span>
                {hours.length && <span className="adpv3-chip adpv3-chip--blue adpv3-chip--sm">{hours.length}</span>}
              </div>
            ) : isFilled(e.availableHoursText) ? <div className="adpv3-val">{e.availableHoursText}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
          <K label="Available days" full>
            {days ? (
              <div className="adpv3-days">{days.map((d) => <span key={d.day} className={d.on ? "on" : ""}>{d.day}</span>)}</div>
            ) : isFilled(e.availableDaysText) ? <div className="adpv3-val">{e.availableDaysText}</div> : <div className="adpv3-empty">Not provided</div>}
          </K>
          <Sub>Fees</Sub>
          <K label="Price entered as" value={fee ? priceEnteredAs(e.feeInputMode) : ""} />
          <K label="Currency" value={fee ? fee.currency : ""} />
          <div className="adpv3-full adpv3-feegrid">
            <FeeCard icon="video" title="Video consultation" amount={fee ? fee.patient : ""} />
            <FeeCard icon="house" title="House call" amount={describeServiceFee(e.houseCallFee, e.houseCallCurrency)} />
            <FeeCard icon="clinic" title="Clinic visit" amount={describeServiceFee(e.clinicVisitFee, e.clinicVisitCurrency)} />
          </div>
        </div>
      </StepCard>

      <StepCard id="adpv-s5" num={5} title="Payout details" subtitle="Where the doctor gets paid" info={stepInfo(e.stepStatus, "payout")}>
        <div className="adpv3-grid">
          <K label="Payout country" value={getCountryName(e.payoutCountry)} />
          <K label="Account holder" value={e.accountHolderName} />
          <K label="Payment method" value={PAYOUT_METHOD_LABELS[e.payoutMethod] || ""} />
          {isFilled(e.bankName) && <K label="Bank name" value={e.bankName} />}
          <K label="Account / payout details">
            <AccountNumber key={e._id} enrollmentId={e._id} hasNumber={!!e.hasAccountNumber} last4={e.accountNumberLast4 || ""} masked={e.accountNumberMasked || ""} canReveal={!!isSuperAdmin} />
          </K>
        </div>
      </StepCard>

      {(earlier.length > 0 || schedule.length > 0) && (
        <section className="adpv3-card adpv3-card--old" aria-labelledby="adpv-old-title">
          <div className="adpv3-chd adpv3-chd--old">
            <div className="adpv3-num adpv3-num--grey" aria-hidden="true"><Svg size={16} stroke="currentColor" width={2.2}>{ICON_EARLIER}</Svg></div>
            <div className="adpv3-ttl">
              <h2 id="adpv-old-title">Earlier enrollment details (old form)</h2>
              <p>Only for doctors who used the old form; empty fields are hidden</p>
            </div>
            <span className="adpv3-chip adpv3-chip--grey">No longer collected</span>
          </div>
          <div className="adpv3-cbd">
            <div className="adpv3-grid">
              {earlier.map((row) => <K key={row.label} label={row.label} tone="white" span={row.wide ? 2 : undefined} value={row.value} />)}
              {schedule.length > 0 && (
                <K label="Weekly schedule" tone="white" full>
                  <div className="adpv3-days">{schedule.map((c) => <span key={c.day} className={c.on ? "on" : ""}>{c.text}</span>)}</div>
                </K>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="adpv3-card adpv3-footer">
        <button type="button" className="adpv3-btn" onClick={onBack}>← Back to list</button>
        <Actions where="footer" {...actionProps} />
      </div>
    </div>
  );
}
