import { useState } from "react";
import api from "../../api";
import { PAYOUT_METHOD_LABELS, SPECIALTIES, isUsCountry } from "./enrollment/fieldRules";
import {
  REFERRAL_LABELS, getCountryName, getStateName, isFilled, describeDob, licenceStatus,
  describeFee, describeServiceFee, splitRegistration, licenceDetails, licenceDocuments, stepInfo,
  describeHours, dayChips, zoneOffset, progressStrip, fileNameOf,
} from "../admin/doctorProfileViewHelpers";
import {
  EDIT_NOTE, STATE_CHIP, STATE_MESSAGE, computeStepStatus, doctorState, lastUpdated,
  maskAccount, pendingAmount, stagedFile, stagedLicenceFile, v1Extras, waitingRows,
} from "./doctorProfileViewModel";
import { zoneWithAbbreviation } from "../../utils/timezones";
import "../admin/AdminDoctorProfile.css";

// The doctor's own read-only "My Profile". It looks like the admin View (same classes) but has no admin actions,
// no reveal of the account number, and none of the admin-only parts (doctor ID, review code, earlier details).

const DOC_BUTTON_STYLE = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 38, padding: "7px 13px",
  background: "#fff", color: "#17345e", border: "1px solid #cdd9eb", borderRadius: 11, fontSize: 13.5, fontWeight: 700,
  cursor: "pointer", fontFamily: "inherit",
};
const LINK_BUTTON_STYLE = {
  background: "none", border: 0, padding: "6px 0", minHeight: 32, color: "#1546b5", fontSize: 13, fontWeight: 700,
  cursor: "pointer", fontFamily: "inherit",
};

const Svg = ({ children, size = 17, stroke = "#1546b5", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const FILE_PATH = <><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" /><path d="M14 3v6h6" /></>;
const ICON_PHOTO_ID = <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="12" r="2.5" /><path d="M14 10h4M14 14h4" /></>;
const ICON_SHIELD = <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />;
const FEE_ICONS = {
  video: <><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" /></>,
  house: <path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
  clinic: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M12 8v6M9 11h6" /></>,
};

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

// Opens one of the doctor's own documents in a new tab through a short-lived signed link.
export function DocButton({ doctorId, field, params, label, style }) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const open = async () => {
    setOpening(true);
    setError("");
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const { data } = await api.get(`/api/doctor/enrollment/${doctorId}/documents/${field}/access-url`, { params });
      if (tab) tab.location.href = data.url;
      else window.location.href = data.url;
    } catch (err) {
      if (tab) tab.close();
      setError(err?.response?.data?.message || "Could not open the document.");
    } finally {
      setOpening(false);
    }
  };
  return (
    <>
      <button type="button" style={style} onClick={open} disabled={opening}>{opening ? "Opening…" : label}</button>
      {error && <span role="alert" style={{ color: "#bd2539", fontSize: 12 }}>{error}</span>}
    </>
  );
}

function DocCard({ label, req, opt, icon, filename, staged, doctorId, field }) {
  const title = <div className="adpv3-doc-title">{label}{req && <> <span className="adpv3-rq">*</span></>}{opt && <> <span className="adpv3-op">optional</span></>}</div>;
  const waiting = staged ? <div className="adpv3-fn" data-testid="staged-file" style={{ color: "#92400e", fontWeight: 600 }}>Waiting for approval · {staged}</div> : null;
  if (!isFilled(filename)) {
    return (
      <div className="adpv3-doc adpv3-doc--none adpv3-span2">
        <div className="adpv3-fi adpv3-fi--grey"><Svg stroke="#7b8aa3">{icon}</Svg></div>
        <div className="adpv3-doc-main">{title}{waiting || <div className="adpv3-empty adpv3-empty--sm">{req ? "Required · not uploaded" : "Not uploaded"}</div>}</div>
      </div>
    );
  }
  const name = fileNameOf(filename);
  return (
    <div className="adpv3-doc adpv3-span2">
      <div className="adpv3-fi"><Svg stroke="#078849">{icon}</Svg></div>
      <div className="adpv3-doc-main">
        {title}
        <div className="adpv3-fn" title={name}>{name}</div>
        {waiting}
      </div>
      <DocButton doctorId={doctorId} field={field} label="Open" style={DOC_BUTTON_STYLE} />
    </div>
  );
}

function LicenceRow({ row, doctorId, staged }) {
  const testId = `licence-doc-${row.kind}-${row.name}`;
  if (row.status === "missing") {
    return (
      <div className="adpv3-miss adpv3-span2" data-testid={testId}>
        <div className="adpv3-doc-main">
          <div className="adpv3-doc-name">{row.label}</div>
          {staged ? <div className="adpv3-miss-text" data-testid="staged-file" style={{ color: "#92400e" }}>Waiting for approval · {staged}</div> : <div className="adpv3-miss-text">Required · not uploaded</div>}
        </div>
        <span className={`adpv3-chip adpv3-chip--sm ${staged ? "adpv3-chip--amber" : "adpv3-chip--red"}`}>{staged ? "Waiting" : "Required"}</span>
      </div>
    );
  }
  if (row.status === "not_required") {
    return (
      <div className="adpv3-doc adpv3-doc--none adpv3-span2" data-testid={testId}>
        <div className="adpv3-fi adpv3-fi--grey"><Svg stroke="#7b8aa3">{FILE_PATH}</Svg></div>
        <div className="adpv3-doc-main">
          <div className="adpv3-doc-name">{row.label}</div>
          <div className="adpv3-fn">Not asked for: you are not registered in the US</div>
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
        {staged && <div className="adpv3-fn" data-testid="staged-file" style={{ color: "#92400e", fontWeight: 600 }}>Waiting for approval · {staged}</div>}
      </div>
      <span className="adpv3-chip adpv3-chip--green adpv3-chip--sm"><Svg size={14} stroke="#087a41" width={3}><path d="M5 12l5 5 9-10" /></Svg>Uploaded</span>
      <DocButton doctorId={doctorId} field="additionalLicences" params={{ kind: row.kind, name: row.name }} label="View" style={LINK_BUTTON_STYLE} />
    </div>
  );
}

function FeeCard({ icon, title, amount, pending }) {
  return (
    <div className={`adpv3-fee${amount ? "" : " adpv3-fee--none"}`}>
      <div className="adpv3-fh"><Svg size={18} stroke={amount ? "#1546b5" : "#7b8aa3"}>{FEE_ICONS[icon]}</Svg>{title}</div>
      {amount ? <div className="adpv3-fp">{amount}</div> : <div className="adpv3-empty adpv3-fee-none">Not offered</div>}
      {pending && <div className="adpv3-offset" data-testid={`pending-fee-${icon}`} style={{ color: "#92400e", fontWeight: 700 }}>Pending: {pending}</div>}
    </div>
  );
}

export default function DoctorProfileView(props) {
  const { enrollment: e, doctorId, fullName, initials, banners, onEdit, onContinue, SignedImage } = props;
  const state = doctorState(e);
  const chip = STATE_CHIP[state];
  const stepStatus = computeStepStatus(e);
  const strip = progressStrip(stepStatus);
  const dob = describeDob(e.dob);
  const licence = licenceStatus(e.licenseExpiryDate);
  const fee = describeFee(e);
  const { registration } = splitRegistration(e);
  const extra = licenceDetails(e);
  const licenceDocs = licenceDocuments(e);
  const phone = [e.countryCode, e.phoneNumber].filter(Boolean).join(" ");
  const langs = Array.isArray(e.languagesKnown) ? e.languagesKnown.filter(isFilled) : isFilled(e.languagesKnown) ? [String(e.languagesKnown)] : [];
  const otherText = String(e.referralSourceOther || "").trim();
  const referral = !e.referralSource ? "" : REFERRAL_LABELS[e.referralSource] || String(e.referralSource);
  const customSpecialty = isFilled(e.specialization) && !SPECIALTIES.includes(e.specialization);
  const isUs = isUsCountry(e.registrationCountry);
  const showNpi = isUs || isFilled(extra.npi);
  const hours = describeHours(e.availableHoursText);
  const days = dayChips(e.availableDaysText);
  const offset = zoneOffset(e.timezone);
  const extras = v1Extras(e);
  const waiting = waitingRows(e);
  const initialsText = initials || "D";
  const subtitle = [e.specialization, Number(e.experience) > 0 ? `${Number(e.experience)} years experience` : ""].filter(Boolean).join(" · ");
  const hasPhoto = isFilled(e.profilePhoto);
  const message = STATE_MESSAGE[state];

  return (
    <div className="adpv adpv3" data-testid="doctor-profile-view" data-state={state}>
      <header className="adpv3-hero">
        <div className="adpv3-hero-top">
          <div className="adpv3-avatar">
            {hasPhoto ? (
              <SignedImage doctorId={doctorId} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span aria-hidden="true">{initialsText}</span>} />
            ) : (
              <span aria-hidden="true">{initialsText}</span>
            )}
          </div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips">
              <span className={`adpv3-chip ${chip.cls}`} data-testid="profile-status-chip"><span className="adpv3-dot" aria-hidden="true" />{chip.label}</span>
            </div>
            <h1>{fullName}</h1>
            {subtitle && <div className="adpv3-sub-line">{subtitle}</div>}
            <div className="adpv3-sub-line">Last updated {lastUpdated(e)}</div>
          </div>
          <div className="adpv3-hero-actions">
            <div className="adpv3-actions">
              {state === "not_submitted" ? (
                <button type="button" className="adpv3-btn adpv3-btn--approve" onClick={onContinue} data-testid="continue-application">Continue your application</button>
              ) : (
                <button type="button" className="adpv3-btn" onClick={onEdit} data-testid="edit-profile">
                  <Svg size={16} stroke="currentColor"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></Svg>
                  Edit profile
                </button>
              )}
            </div>
            {state === "approved" && <div className="adpv3-offset" style={{ textAlign: "right" }}>{EDIT_NOTE}</div>}
          </div>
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

      {message && (
        <div className="adpv3-card" role="status" data-testid="state-message" style={{ padding: "12px 16px", marginBottom: 14, color: state === "rejected" ? "#991b1b" : "#17345e", background: state === "rejected" ? "#fff1f2" : "#f4f8ff" }}>
          {message}
        </div>
      )}

      {waiting.length > 0 && (
        <div className="adpv3-card" role="status" data-testid="waiting-changes" style={{ padding: "12px 16px", marginBottom: 14, background: "#fffbeb", color: "#92400e" }}>
          <strong>Waiting for admin approval</strong>
          <div style={{ marginTop: 4, fontSize: 13 }}>These changes are not live yet. Your current profile stays active until an admin approves them.</div>
          <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 13 }}>
            {waiting.map((w) => <li key={w.field}><strong>{w.label}:</strong> {w.plain ? w.to : `${w.from} → ${w.to}`}</li>)}
          </ul>
        </div>
      )}

      {banners}

      <StepCard id="drpv-s1" num={1} title="Personal & contact details" subtitle="Identity, contact and location" info={stepInfo(stepStatus, "identity")}>
        <div className="adpv3-grid">
          <Sub>Name &amp; contact</Sub>
          <div className="adpv3-kv adpv3-photo">
            <div className="adpv3-lbl" style={{ margin: 0 }}>Profile photo <span className="adpv3-op">optional</span></div>
            <div className="adpv3-photo-box">
              {hasPhoto ? <SignedImage doctorId={doctorId} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span>Photo</span>} /> : <span>{initialsText}</span>}
            </div>
            {hasPhoto
              ? <DocButton doctorId={doctorId} field="profilePhoto" label="View full size" style={LINK_BUTTON_STYLE} />
              : <span className="adpv3-empty adpv3-empty--sm">No photo · initials shown</span>}
          </div>
          <K label="First name" req value={e.firstName} />
          <K label="Last name" req value={e.surname} />
          <K label="Gender" opt value={e.gender === "Others" ? "Other" : e.gender} />
          <K label="Email (login, verified)" value={e.email} />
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

      <StepCard id="drpv-s2" num={2} title="Medical licence verification" subtitle="Registration, licences and documents" info={stepInfo(stepStatus, "licence")}>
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
              {isFilled(extra.npi) ? <div className="adpv3-val adpv3-npi">{extra.npi}</div> : <div className="adpv3-empty">Not provided</div>}
            </K>
          )}
          {(licenceDocs.length > 0 || isFilled(extra.states) || isFilled(extra.countries)) && <Sub>Licensed in other places · a document is required for each</Sub>}
          {licenceDocs.length === 0 && (isFilled(extra.states) || isFilled(extra.countries)) && (
            <>
              {isFilled(extra.states) && <K label="Licensed US states" full value={extra.states} />}
              {isFilled(extra.countries) && <K label="Other licensed countries" full value={extra.countries} />}
            </>
          )}
          {licenceDocs.map((row) => <LicenceRow key={`${row.kind}:${row.name}`} row={row} doctorId={doctorId} staged={stagedLicenceFile(e, row.kind, row.name)} />)}
          <Sub>Documents</Sub>
          <DocCard label="Registration certificate" req icon={FILE_PATH} filename={e.medicalLicenseFile} staged={stagedFile(e, "medicalLicenseFile")} doctorId={doctorId} field="medicalLicenseFile" />
          <DocCard label="Primary qualification certificate" icon={FILE_PATH} filename={e.degreeFile} staged={stagedFile(e, "degreeFile")} doctorId={doctorId} field="degreeFile" />
          <DocCard label="Government ID" opt icon={ICON_PHOTO_ID} filename={e.idProof} staged={stagedFile(e, "idProof")} doctorId={doctorId} field="idProof" />
          <DocCard label="Malpractice insurance" opt icon={ICON_SHIELD} filename={e.malpracticeInsuranceFile} staged={stagedFile(e, "malpracticeInsuranceFile")} doctorId={doctorId} field="malpracticeInsuranceFile" />
        </div>
      </StepCard>

      <StepCard id="drpv-s3" num={3} title="Professional profile" subtitle="Specialty, qualification and bio" info={stepInfo(stepStatus, "professional")}>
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
          {extras.clinic.map((row) => <K key={row.label} label={row.label} span={row.label === "Clinic address" ? 2 : undefined} value={row.value} />)}
        </div>
      </StepCard>

      <StepCard id="drpv-s4" num={4} title="Availability & consultation fees" subtitle="Schedule and pricing" info={stepInfo(stepStatus, "availability")}>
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
          {extras.schedule.length > 0 && (
            <K label="Weekly schedule" full>
              <div className="adpv3-days">{extras.schedule.map((c) => <span key={c.day} className={c.on ? "on" : ""}>{c.text}</span>)}</div>
            </K>
          )}
          <Sub>Fees</Sub>
          <K label="Currency" value={fee ? fee.currency : ""} />
          <div className="adpv3-full adpv3-feegrid">
            <FeeCard icon="video" title="Video consultation" amount={fee ? fee.patient : ""} pending={pendingAmount(e, "video")} />
            <FeeCard icon="house" title="House call" amount={describeServiceFee(e.houseCallFee, e.houseCallCurrency)} pending={pendingAmount(e, "house")} />
            <FeeCard icon="clinic" title="Clinic visit" amount={describeServiceFee(e.clinicVisitFee, e.clinicVisitCurrency)} pending={pendingAmount(e, "clinic")} />
          </div>
        </div>
      </StepCard>

      <StepCard id="drpv-s5" num={5} title="Payout details" subtitle="Where you get paid" info={stepInfo(stepStatus, "payout")}>
        <div className="adpv3-grid">
          <K label="Payout country" value={getCountryName(e.payoutCountry)} />
          <K label="Account holder" value={e.accountHolderName} />
          <K label="Payment method" value={PAYOUT_METHOD_LABELS[e.payoutMethod] || ""} />
          {isFilled(e.bankName) && <K label="Bank name" value={e.bankName} />}
          <K label="Account / payout details">
            {isFilled(e.accountNumber)
              ? <span className="adpv3-val adpv-mono" data-testid="masked-account">{maskAccount(e.accountNumber)}</span>
              : <div className="adpv3-empty">Not provided</div>}
          </K>
          {extras.payout.map((row) => <K key={row.label} label={row.label} value={row.value} />)}
        </div>
      </StepCard>
    </div>
  );
}
