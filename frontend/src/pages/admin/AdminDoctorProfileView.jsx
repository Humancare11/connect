import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api";
import { PAYOUT_METHOD_LABELS, SPECIALTIES } from "../doctors/enrollment/fieldRules";
import {
  REFERRAL_LABELS, getCountryName, getStateName, isFilled, describeDob, licenceStatus, formatDay,
  describeFee, describeServiceFee, feeModeLabel, splitRegistration, licenceDetails, licenceDocuments, earlierDetails, stepInfo, headerDates, headerSubtitle,
} from "./doctorProfileViewHelpers";
import { zoneWithAbbreviation } from "../../utils/timezones";
import "./AdminDoctorProfile.css";

// Read-only "View Profile" page body, matching docs/design/admin-doctor-profile-design.html.
// The data comes from GET /api/admin/doctors/:id. Signed document helpers are passed in by the page.

const STATUS_CHIP = {
  pending: { cls: "adpv-chip--pending", label: "Pending review" },
  approved: { cls: "adpv-chip--ok", label: "Approved" },
  rejected: { cls: "adpv-chip--bad", label: "Rejected" },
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
  minHeight: 36,
  padding: "7px 12px",
  background: "#fff",
  color: "#17345e",
  border: "1px solid #cdd9eb",
  borderRadius: 10,
  fontSize: 13,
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
const ICONS = {
  identity: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
  licence: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  professional: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" /></>,
  availability: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  payout: <><rect x="2" y="6" width="20" height="13" rx="2" /><path d="M2 10h20M6 15h4" /></>,
  earlier: <path d="M3 7h18M3 12h18M3 17h12" />,
};

// A value, or a muted placeholder when empty. `optional` fields say "Not provided" instead of a dash.
function Val({ value, optional, text }) {
  if (!isFilled(value)) return <div className="adpv-val adpv-muted">{optional ? "Not provided" : "—"}</div>;
  return <div className={`adpv-val${text ? " adpv-val--text" : ""}`}>{value}</div>;
}
function F({ label, value, optional, wide, full, text, children }) {
  return (
    <div className={full ? "adpv-fw" : wide ? "adpv-f adpv-f--wide" : "adpv-f"}>
      <div className="adpv-lbl">{label}</div>
      {children || <Val value={value} optional={optional} text={text} />}
    </div>
  );
}

function StepCard({ id, icon, title, info, children }) {
  const statusClass =
    info.status === "completed" ? "adpv-chip--ok"
      : info.status === "filled" ? (info.mandatory ? "adpv-chip--pending" : "adpv-chip--ok")
        : "adpv-chip--grey";
  return (
    <section className="adpv-card" aria-labelledby={`${id}-title`}>
      <div className="adpv-ch">
        <div className="adpv-ico"><Svg>{ICONS[icon]}</Svg></div>
        <h2 id={`${id}-title`}>{title}</h2>
        <span className={`adpv-chip ${info.mandatory ? "adpv-chip--bad" : "adpv-chip--grey"}`}>{info.mandatory ? "Mandatory" : "Optional"}</span>
        <span className={`adpv-chip ${statusClass}`}>{info.statusLabel}</span>
      </div>
      {children}
    </section>
  );
}

function Actions({ where, e, requestType, canApprove, busy, onEdit, onApprove, onReject, onApproveDelete, onRejectDelete }) {
  const isDelete = requestType === "profile_delete";
  return (
    <div className="adpv-actions">
      <button type="button" className="adpv-btn" onClick={onEdit}>
        <Svg size={16}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></Svg>
        Edit profile
      </button>
      {isDelete ? (
        <>
          <button type="button" className="adpv-btn adpv-btn--approve" onClick={onApproveDelete} disabled={busy}>{busy ? "Processing…" : "Approve Delete"}</button>
          <button type="button" className="adpv-btn adpv-btn--reject" onClick={onRejectDelete} disabled={busy}>{busy ? "Processing…" : "Reject Delete"}</button>
        </>
      ) : (
        <>
          {canApprove && (
            <button type="button" className="adpv-btn adpv-btn--approve" onClick={onApprove} disabled={busy}>
              <Svg size={16} stroke="currentColor" width={2.4}><path d="M20 6L9 17l-5-5" /></Svg>
              {busy ? "Processing…" : "Approve"}
            </button>
          )}
          {e.approvalStatus !== "rejected" && (
            <button type="button" className="adpv-btn adpv-btn--reject" onClick={onReject} disabled={busy}>
              <Svg size={16} stroke="currentColor" width={2.4}><path d="M18 6L6 18M6 6l12 12" /></Svg>
              {busy ? "Processing…" : "Reject"}
            </button>
          )}
          {!canApprove && e.approvalStatus === "approved" && <span className="adpv-approved-note" data-where={where}>✓ Approved</span>}
        </>
      )}
    </div>
  );
}

function DocCard({ label, filename, enrollmentId, field, parts }) {
  const { SignedDocumentButton, getFileType, displayFileName } = parts;
  if (!isFilled(filename)) {
    return (
      <div className="adpv-doc adpv-doc--none">
        <div className="adpv-ico adpv-ico--white"><Svg stroke="#5c6f8f"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" /><path d="M14 3v6h6" /></Svg></div>
        <div className="adpv-doc-main">
          <div className="adpv-doc-title">{label}</div>
          <div className="adpv-doc-meta">Not uploaded</div>
        </div>
      </div>
    );
  }
  const kind = getFileType(filename);
  const kindLabel = kind === "pdf" ? "PDF" : kind === "image" ? "Image" : "File";
  const buttonLabel = kind === "pdf" ? "Open PDF" : kind === "image" ? "Open image" : "Open file";
  return (
    <div className="adpv-doc">
      <div className="adpv-ico adpv-ico--white"><Svg stroke="#078849"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" /><path d="M14 3v6h6" /></Svg></div>
      <div className="adpv-doc-main">
        <div className="adpv-doc-title">{label}</div>
        <div className="adpv-doc-meta">{kindLabel} · {displayFileName(filename)}</div>
      </div>
      <div className="adpv-doc-btn-wrap">
        <SignedDocumentButton enrollmentId={enrollmentId} field={field} label={buttonLabel} style={DOC_BUTTON_STYLE} />
      </div>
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

  if (!hasNumber) return <div className="adpv-val adpv-muted">Not provided</div>;
  return (
    <div className="adpv-account">
      <span className="adpv-val adpv-mono" aria-live="polite">{full || masked || `•••• •••• ${last4}`}</span>
      {canReveal && (full ? (
        <button type="button" className="adpv-btn adpv-btn--small" onClick={hide}>Hide</button>
      ) : (
        <button type="button" className="adpv-btn adpv-btn--small" onClick={reveal} disabled={loading} aria-label="Reveal full account number (finance only)">
          {loading ? "Loading…" : "Reveal (finance only)"}
        </button>
      ))}
      {error && <span className="adpv-val" role="alert" style={{ color: "#bd2539", fontSize: 12 }}>{error}</span>}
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
  const old = earlierDetails(e);
  const phone = [e.countryCode, e.phoneNumber].filter(Boolean).join(" ");
  const langs = Array.isArray(e.languagesKnown) ? e.languagesKnown.filter(isFilled) : isFilled(e.languagesKnown) ? [String(e.languagesKnown)] : [];
  const otherText = String(e.referralSourceOther || "").trim();
  const referral = !e.referralSource ? "" : REFERRAL_LABELS[e.referralSource] || String(e.referralSource);
  const customSpecialty = isFilled(e.specialization) && !SPECIALTIES.includes(e.specialization);
  const clinic = e.clinicListing || { count: 0, latest: null };
  const actionProps = { e, requestType, canApprove, busy, onEdit, onApprove, onReject, onApproveDelete, onRejectDelete };
  const initialsText = initials || "D";

  return (
    <div className="adpv">
      <nav className="adpv-crumb" aria-label="Breadcrumb">
        <button type="button" className="adpv-crumb-back" onClick={onBack}>
          <Svg size={16}><path d="M15 18l-6-6 6-6" /></Svg>
          Back to list
        </button>
        <span>Manage Doctors / <strong aria-current="page">{fullName}</strong></span>
      </nav>

      <header className="adpv-hero">
        <div className="adpv-hero-photo">
          {e.profilePhoto ? (
            <SignedImage enrollmentId={e._id} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span aria-hidden="true">{initialsText}</span>} />
          ) : (
            <span aria-hidden="true">{initialsText}</span>
          )}
        </div>
        <div className="adpv-hero-main">
          <div className="adpv-chips">
            <span className={`adpv-chip ${statusChip.cls}`}><span className="adpv-dot" aria-hidden="true" />{statusChip.label}</span>
            {REQUEST_CHIP[requestType] && <span className="adpv-chip adpv-chip--navy">{REQUEST_CHIP[requestType]}</span>}
            {e.doctorId?.doctorId && <span className="adpv-chip adpv-chip--navy">ID: {e.doctorId.doctorId}</span>}
            <span className={`adpv-chip ${e.isOnline ? "adpv-chip--online" : "adpv-chip--offline"}`}><span className="adpv-dot" aria-hidden="true" />{e.isOnline ? "Online" : "Offline"}</span>
          </div>
          <h1>{fullName}</h1>
          {headerSubtitle(e) && <div className="adpv-hero-sub">{headerSubtitle(e)}</div>}
          <div className="adpv-hero-dates">
            {headerDates(e).map((d) => <span key={d.key}>{d.label} {d.value}</span>)}
          </div>
        </div>
        <div className="adpv-hero-actions">
          <Actions where="header" {...actionProps} />
          <button type="button" className="adpv-btn adpv-btn--ghost" onClick={onRefresh} aria-label="Refresh this profile">↻ Refresh</button>
        </div>
      </header>

      {banners}

      <StepCard id="adpv-s1" icon="identity" title="Step 1 · Personal & contact details" info={stepInfo(e.stepStatus, "identity")}>
        <div className="adpv-photo-row">
          <div className={`adpv-photo${e.profilePhoto ? " adpv-photo--has" : ""}`}>
            {e.profilePhoto ? (
              <SignedImage enrollmentId={e._id} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span>Photo</span>} />
            ) : (
              <span>{initialsText}</span>
            )}
          </div>
          <div>
            <div className="adpv-lbl">Profile photo</div>
            {e.profilePhoto
              ? <SignedDocumentButton enrollmentId={e._id} field="profilePhoto" label="View full size" style={LINK_BUTTON_STYLE} />
              : <div className="adpv-val adpv-muted">Not uploaded</div>}
          </div>
        </div>

        <div className="adpv-block">
          <h3 className="adpv-sub">Name &amp; contact</h3>
          <div className="adpv-fs">
            <F label="First name" value={e.firstName} />
            <F label="Last name" value={e.surname} />
            <F label="Email (login, verified)" value={e.email || e.doctorId?.email} />
            <F label="Mobile" value={phone} />
            <F label="Gender" value={e.gender === "Others" ? "Other" : e.gender} optional />
            <F label="Date of birth">
              {dob.text ? <div className="adpv-val">{dob.text}{dob.age !== null && <span className="adpv-muted"> · {dob.age} yrs</span>}</div> : <Val value="" />}
            </F>
          </div>
        </div>

        <div className="adpv-block">
          <h3 className="adpv-sub">Location</h3>
          <div className="adpv-fs">
            <F label="Country" value={getCountryName(e.country)} />
            <F label="State / Province" value={getStateName(e.state, e.country)} />
            <F label="City" value={e.city} />
            <F label="ZIP / Postal code" value={e.zip} optional />
            <F label="Street address" value={e.address} optional full />
          </div>
        </div>

        <div className="adpv-block">
          <h3 className="adpv-sub">Languages &amp; source</h3>
          <div className="adpv-fs">
            <F label="Languages known" optional>
              {langs.length ? <div className="adpv-langs">{langs.map((l) => <span key={l} className="adpv-chip adpv-chip--lang">{l}</span>)}</div> : <Val value="" optional />}
            </F>
            <F label="How did you hear about us?">
              {referral ? <div className="adpv-val">{referral}{e.referralSource === "others" && otherText ? <span className="adpv-muted"> · {otherText}</span> : null}</div> : <Val value="" />}
            </F>
          </div>
        </div>
      </StepCard>

      <StepCard id="adpv-s2" icon="licence" title="Step 2 · Medical licence verification" info={stepInfo(e.stepStatus, "licence")}>
        <div className="adpv-fs adpv-block">
          <F label="Country of registration" value={getCountryName(e.registrationCountry)} />
          <F label="Medical council / authority" value={e.medicalCouncilName} />
          <F label="Registration number" value={registration} />
          <F label="NPI number (US)" value={extra.npi} optional />
          {licenceDocs.length === 0 ? (
            <>
              <F label="Licensed US states" value={extra.states} optional full text />
              <F label="Other licensed countries" value={extra.countries} optional full text />
            </>
          ) : (
            <div className="adpv-fw" data-testid="licence-documents">
              <div className="adpv-lbl">Licensed states and countries, with their licence document</div>
              {licenceDocs.map((row) => (
                <div key={`${row.kind}:${row.name}`} className="adpv-val" data-testid={`licence-doc-${row.kind}-${row.name}`} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "4px 0" }}>
                  <strong>{row.label}</strong>
                  <span className="adpv-muted">{row.kind === "us_state" ? "US state" : "Country"}</span>
                  {row.status === "uploaded" && (
                    <>
                      <span className="adpv-chip adpv-chip--sm adpv-chip--ok">Uploaded</span>
                      <span className="adpv-muted">{row.fileName}</span>
                      <SignedDocumentButton enrollmentId={e._id} field="additionalLicences" params={{ kind: row.kind, name: row.name }} label="View" style={LINK_BUTTON_STYLE} />
                    </>
                  )}
                  {row.status === "missing" && <span className="adpv-chip adpv-chip--sm adpv-chip--bad">Missing · not uploaded</span>}
                  {row.status === "not_required" && <span className="adpv-chip adpv-chip--sm adpv-chip--grey">Not required</span>}
                </div>
              ))}
            </div>
          )}
          <F label="Licence expiry">
            {licence.text ? (
              <div className="adpv-val">
                {licence.text}
                <span className={`adpv-chip adpv-chip--sm ${licence.state === "valid" ? "adpv-chip--ok" : "adpv-chip--bad"}`}>{licence.label}</span>
              </div>
            ) : <Val value="" />}
          </F>
        </div>
        <h3 className="adpv-sub">Documents</h3>
        <div className="adpv-docs">
          <DocCard label="Registration certificate" filename={e.medicalLicenseFile} enrollmentId={e._id} field="medicalLicenseFile" parts={parts} />
          <DocCard label="Primary qualification certificate" filename={e.degreeFile} enrollmentId={e._id} field="degreeFile" parts={parts} />
          <DocCard label="Government ID" filename={e.idProof} enrollmentId={e._id} field="idProof" parts={parts} />
          <DocCard label="Malpractice insurance" filename={e.malpracticeInsuranceFile} enrollmentId={e._id} field="malpracticeInsuranceFile" parts={parts} />
        </div>
      </StepCard>

      <StepCard id="adpv-s3" icon="professional" title="Step 3 · Professional profile" info={stepInfo(e.stepStatus, "professional")}>
        <div className="adpv-fs adpv-block">
          <F label="Primary specialty">
            {isFilled(e.specialization)
              ? <div className="adpv-val">{e.specialization}{customSpecialty && <span className="adpv-chip adpv-chip--sm adpv-chip--grey">Other</span>}</div>
              : <Val value="" optional />}
          </F>
          <F label="Sub-specialization" value={extra.subSpecialization} optional />
          <F label="Qualification" value={e.qualification} optional />
          <F label="Years of experience" value={Number(e.experience) > 0 ? `${Number(e.experience)} years` : ""} optional />
          <F label="Professional bio" value={e.aboutDoctor} optional full text />
        </div>
        <div className="adpv-docs">
          <div className="adpv-clinic">
            <div className="adpv-lbl">Clinic listing</div>
            {clinic.count > 0 ? (
              <p className="adpv-val">
                {clinic.count} listing{clinic.count === 1 ? "" : "s"} submitted
                {clinic.latest && <span className="adpv-muted"> · latest: {clinic.latest.status}{clinic.latest.createdAt ? `, ${formatDay(clinic.latest.createdAt)}` : ""}</span>}
              </p>
            ) : (
              <p className="adpv-val adpv-muted">No clinic listing submitted.</p>
            )}
            <Link to="/admin-dashboard/clinic-listings" style={{ fontSize: 13, fontWeight: 700 }}>Open Clinic Listings →</Link>
          </div>
        </div>
      </StepCard>

      <StepCard id="adpv-s4" icon="availability" title="Step 4 · Availability & consultation fees" info={stepInfo(e.stepStatus, "availability")}>
        <div className="adpv-split">
          <div className="adpv-fs">
            <F label="Timezone" value={zoneWithAbbreviation(e.timezone)} optional />
            <F label="Consultation duration" value={Number(e.consultationDuration) > 0 ? `${e.consultationDuration} minutes` : ""} optional />
            <F label="Available days" value={e.availableDaysText} optional />
            <F label="Available hours" value={e.availableHoursText} optional />
            <F label="Fee entered as" value={fee ? feeModeLabel(e.feeInputMode) : ""} optional />
            <F label="Currency" value={fee ? fee.currency : ""} optional />
            <F label="House call visit fee" value={describeServiceFee(e.houseCallFee, e.houseCallCurrency)} optional />
            <F label="Clinical visit fee" value={describeServiceFee(e.clinicVisitFee, e.clinicVisitCurrency)} optional />
          </div>
          <div className="adpv-fee">
            <div className="adpv-lbl">Fee breakdown</div>
            {fee ? (
              <>
                <div className="adpv-fee-row"><span>Patient price</span><strong>{fee.patient}</strong></div>
                <div className="adpv-fee-row adpv-fee-row--doctor"><span>Doctor receives (70%)</span><strong>{fee.doctor}</strong></div>
                <div className="adpv-fee-row"><span>Humancare Connect (30%)</span><strong>{fee.platform}</strong></div>
              </>
            ) : (
              <div className="adpv-val adpv-muted">No fee entered.</div>
            )}
          </div>
        </div>
      </StepCard>

      <StepCard id="adpv-s5" icon="payout" title="Step 5 · Payout details" info={stepInfo(e.stepStatus, "payout")}>
        <div className="adpv-fs">
          <F label="Payout country" value={getCountryName(e.payoutCountry)} optional />
          <F label="Account holder" value={e.accountHolderName} optional />
          <F label="Payment method" value={PAYOUT_METHOD_LABELS[e.payoutMethod] || ""} optional />
          <F label={e.payoutMethod ? "Bank name" : "Bank / payment method"} value={e.bankName} optional />
          <F label="Account / payout details">
            <AccountNumber key={e._id} enrollmentId={e._id} hasNumber={!!e.hasAccountNumber} last4={e.accountNumberLast4 || ""} masked={e.accountNumberMasked || ""} canReveal={!!isSuperAdmin} />
          </F>
        </div>
      </StepCard>

      {old.length > 0 && (
        <section className="adpv-card adpv-card--old" aria-labelledby="adpv-old-title">
          <div className="adpv-ch">
            <div className="adpv-ico adpv-ico--grey"><Svg stroke="#30466b">{ICONS.earlier}</Svg></div>
            <h2 id="adpv-old-title">Earlier enrollment details (old form)</h2>
            <span className="adpv-chip adpv-chip--grey">No longer collected</span>
          </div>
          <p className="adpv-note">Data this doctor gave in the previous enrollment form. This section shows only when such data exists; empty fields are hidden.</p>
          {old.map((group) => (
            <div className="adpv-block" key={group.key}>
              <h3 className="adpv-sub adpv-sub--grey">{group.title}</h3>
              {group.chips ? (
                <div className="adpv-chiprow">
                  {group.chips.map((c) => <span key={c.day} className={`adpv-pill${c.on ? "" : " adpv-pill--off"}`}>{c.text}</span>)}
                </div>
              ) : (
                <div className="adpv-fs">
                  {group.rows.map((row) => (
                    <F key={row.label} label={row.label} wide={row.wide}>
                      {row.doc ? (
                        <SignedDocumentButton enrollmentId={e._id} field={row.doc.field} label="Open document" style={LINK_BUTTON_STYLE} />
                      ) : (
                        <Val value={row.value} />
                      )}
                    </F>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <div className="adpv-card adpv-footer">
        <button type="button" className="adpv-btn" onClick={onBack}>← Back to list</button>
        <Actions where="footer" {...actionProps} />
      </div>
    </div>
  );
}
