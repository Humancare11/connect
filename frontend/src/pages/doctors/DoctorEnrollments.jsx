import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Country } from "country-state-city";
import api from "../../api";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../../components/PhoneInputField";
import { useDoctorAuth } from "../../context/DoctorAuthContext";
import { feeBreakdown } from "../../utils/doctorFee";
import ClinicListingForm from "./enrollment/ClinicListingForm";
import SupportModal from "./enrollment/SupportModal";
import {
  CURRENCIES, DURATIONS, FAQS, GENDERS, LANGUAGES, LEFT_STEPS, NAV_STEPS,
  OLD_REFERRAL_LABELS, REFERRAL_OPTIONS, SPECIALTIES, SUPPORT_STEPS,
} from "./enrollment/content";
import { DocumentUpload, Field, Info, MultiSelect, PhotoUpload, Req } from "./enrollment/fields";
import {
  STEP_NAMES, clearDraft, isStepComplete, readDraft, stepData, stepErrors, submitData, toForm, writeDraft,
} from "./enrollment/formModel";
import "./DoctorEnrollments.css";

const STATUS_STEP = 6;
const CLINIC_STEP = 7;
const ALL_COUNTRIES = Country.getAllCountries();

const isSubmitted = (record) =>
  Boolean(record?.formCompleted) || ["approved", "rejected"].includes(record?.approvalStatus);

const verificationStatus = (record) => {
  if (record?.approvalStatus === "approved") return "Approved";
  if (record?.approvalStatus === "rejected") return "Rejected";
  return record?.formCompleted ? "Under review" : "Not submitted";
};

const dialToIso = (dialCode) => {
  const digits = String(dialCode || "").replace(/\D/g, "");
  return (digits && PHONE_COUNTRIES.find((c) => c.dial === digits)?.code) || "auto";
};

// Keeps a stored value selectable even when it is not one of the offered options.
const withCurrent = (options, current) => (current && !options.includes(current) ? [...options, current] : options);

function CountrySelect({ value, onChange, placeholder }) {
  return (
    <select className="de-control" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {value && !ALL_COUNTRIES.some((c) => c.isoCode === value) && <option value={value}>{value}</option>}
      {ALL_COUNTRIES.map((c) => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
    </select>
  );
}

// Loads the saved enrollment once, then hands it to the wizard.
export default function DoctorOnboardingWizard({ doctorId, initialData, onComplete }) {
  const [loaded, setLoaded] = useState(() => (initialData ? { record: initialData } : null));
  const [failed, setFailed] = useState(false);

  // The page passes no data when its own request failed: ask again, so that an
  // empty form can never be saved over existing details.
  useEffect(() => {
    if (loaded) return undefined;
    let active = true;
    api
      .get(`/api/doctor/enrollment/${doctorId}`)
      .then((res) => { if (active) setLoaded({ record: res.data || null }); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [doctorId, loaded]);

  if (!loaded) {
    return (
      <div className="de-root">
        <div className="de-wrap" role="status">
          {failed ? "Your details could not be loaded. Please refresh the page to try again." : "Loading your details…"}
        </div>
      </div>
    );
  }
  return <Wizard doctorId={doctorId} initialRecord={loaded.record} onComplete={onComplete} />;
}

function Wizard({ doctorId, initialRecord, onComplete }) {
  const navigate = useNavigate();
  const { doctor } = useDoctorAuth();
  const [record, setRecord] = useState(initialRecord);
  const [form, setForm] = useState(() => ({ ...toForm(initialRecord), ...readDraft(doctorId, initialRecord?.updatedAt) }));
  const [step, setStep] = useState(() => (isSubmitted(initialRecord) ? STATUS_STEP : 1));
  const [dirty, setDirty] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [tab, setTab] = useState("faq");
  const [search, setSearch] = useState("");
  const [supportOpen, setSupportOpen] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState(() => dialToIso(initialRecord?.countryCode));

  const approved = record?.approvalStatus === "approved";
  const rejected = record?.approvalStatus === "rejected";
  const submitted = isSubmitted(record);
  const status = verificationStatus(record);
  const email = doctor?.email || record?.email || "";
  const doctorName = [record?.firstName, record?.surname].filter(Boolean).join(" ") || doctor?.name || "Doctor";
  const initials = doctorName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const done = STEP_NAMES.map((name) => isStepComplete(name, record));
  const doneCount = done.filter(Boolean).length;

  useEffect(() => {
    if (dirty) writeDraft(doctorId, form, record?.updatedAt);
  }, [dirty, doctorId, form, record?.updatedAt]);

  // After the new step has rendered: a scroll started earlier is cut short by the height change.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setNotice(null);
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };
  const bind = (key) => ({ className: "de-control", value: form[key], onChange: (e) => set(key, e.target.value) });
  const onBusy = (isBusy) => setUploads((n) => n + (isBusy ? 1 : -1));

  const goStep = (next) => {
    setStep(next);
    setErrors({});
    setNotice(null);
  };

  // Saves one step to the server. Returns the notice to show, and whether to move on.
  const saveStep = async (name) => {
    if (uploads > 0) {
      setNotice({ ok: false, text: "Please wait for the upload to finish." });
      return false;
    }
    // Once approved or rejected the server does not take step saves: changes go through review.
    if (approved || rejected) {
      setNotice({
        ok: true,
        text: approved
          ? "Your profile is approved. To change it, use your doctor profile page."
          : "Not saved yet: your changes are sent when you resubmit for verification.",
      });
      return true;
    }
    setBusy(true);
    try {
      const res = await api.patch("/api/doctor/enrollment/step", { doctorId, step: name, data: stepData(name, form) });
      const saved = res.data?.enrollment;
      if (saved) {
        setRecord(saved);
        writeDraft(doctorId, form, saved.updatedAt);
      }
      setNotice({ ok: true, text: "✓ Saved" });
      return true;
    } catch (err) {
      setNotice({ ok: false, text: err.response?.data?.message || "Could not save. Please check your connection and try again." });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const continueFrom = async (number) => {
    const name = STEP_NAMES[number - 1];
    const found = stepErrors(name, form);
    if (Object.keys(found).length) {
      setErrors(found);
      setNotice({ ok: false, text: "Please complete the required fields." });
      return;
    }
    if (await saveStep(name)) goStep(number + 1);
  };

  const mandatoryComplete = ["identity", "licence"].every((name) => Object.keys(stepErrors(name, form)).length === 0);
  const canSubmit = mandatoryComplete && !approved && (!submitted || (rejected && resubmitting));

  const submit = async () => {
    if (uploads > 0) {
      setNotice({ ok: false, text: "Please wait for the upload to finish." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await api.post("/api/doctor/enrollment", { doctorId, onboardingVersion: 2, ...submitData(form) });
      const saved = res.data?.enrollment;
      clearDraft(doctorId);
      setDirty(false);
      setResubmitting(false);
      if (saved) {
        setRecord(saved);
        onComplete?.(saved);
      }
    } catch (err) {
      setNotice({ ok: false, text: err.response?.data?.message || "Failed to submit. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const noticeBox = notice && (
    <div className={notice.ok ? "de-notice" : "de-notice de-notice-error"} role="status">{notice.text}</div>
  );

  const footer = (number, { saveLabel = "Save draft", continueLabel = "Continue →" } = {}) => (
    <>
      {noticeBox}
      <div className="de-footbuttons">
        {number > 1 && <button type="button" className="de-button" onClick={() => goStep(number - 1)}>← Back</button>}
        <button type="button" className="de-button" disabled={busy} onClick={() => saveStep(STEP_NAMES[number - 1])}>{saveLabel}</button>
        <button type="button" className="de-button de-blue" disabled={busy} onClick={() => continueFrom(number)}>{continueLabel}</button>
      </div>
    </>
  );

  const identity = () => (
    <div className="de-formcard">
      <h1>Personal &amp; Contact Details</h1>
      <div className="de-sub">Enter your details exactly as they appear on your official documents.</div>
      <div className="de-sectionlabel">Profile Photo <Req /> <Info title="A professional photo helps patients identify you" /></div>
      <PhotoUpload doctorId={doctorId} value={form.profilePhoto} onChange={(v) => set("profilePhoto", v)} onBusy={onBusy} error={errors.profilePhoto} />
      <div className="de-sectionlabel">Name</div>
      <div className="de-fields">
        <Field label="First Name" required info="Use the name on your official documents" error={errors.firstName} group>
          <input {...bind("firstName")} aria-label="First Name" placeholder="First name" autoComplete="given-name" />
        </Field>
        <Field label="Last Name">
          <input {...bind("surname")} placeholder="Last name" autoComplete="family-name" />
        </Field>

        <div className="de-wide de-sectionlabel">Contact</div>
        <Field label="Mobile Number" required info="Used for contact and account verification" error={errors.phoneNumber} group>
          <PhoneInputField
            value={form.countryCode + form.phoneNumber}
            defaultCountry={phoneCountry}
            placeholder="Mobile number"
            showCountryNameInDropdown
            onCountryChange={(meta) => {
              setPhoneCountry(meta.code || "auto");
              setForm((current) => ({ ...current, countryCode: meta.dialCode || current.countryCode }));
            }}
            onChange={(full, meta) => {
              const digits = String(full || "").replace(/\D/g, "");
              const dial = String(meta?.dial || "");
              set("countryCode", dial ? `+${dial}` : "");
              set("phoneNumber", dial && digits.startsWith(dial) ? digits.slice(dial.length) : digits);
            }}
          />
        </Field>
        <Field label="Email Address" required hint="🔒 Verified via OTP — this is your login email.">
          <input className="de-control" type="email" value={email} disabled readOnly />
        </Field>
        <Field label="Gender" required error={errors.gender}>
          <select {...bind("gender")}>
            <option value="">Select…</option>
            {withCurrent(GENDERS, form.gender).map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Date of Birth" required error={errors.dob}>
          <input {...bind("dob")} type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} />
        </Field>

        <div className="de-wide de-sectionlabel">Location</div>
        <Field label="Country" required info="Country where you currently reside" error={errors.country} wide group>
          <CountrySelect value={form.country} onChange={(v) => set("country", v)} placeholder="Select country…" />
        </Field>
        <Field label="City">
          <input {...bind("city")} placeholder="City" />
        </Field>
        <Field label="ZIP / Postal Code" required error={errors.zip}>
          <input {...bind("zip")} placeholder="ZIP or postal code" />
        </Field>
        <Field label="Street Address" info="Your residential or contact address" wide group>
          <input {...bind("address")} aria-label="Street Address" placeholder="Full street address" />
        </Field>

        <div className="de-wide de-sectionlabel">Languages</div>
        <Field label="Languages Known" required error={errors.languagesKnown} group>
          <MultiSelect options={LANGUAGES} value={form.languagesKnown} onChange={(v) => set("languagesKnown", v)} placeholder="Select languages you speak…" />
        </Field>
        <Field label="How did you hear about us?" required error={errors.referralSource}>
          <select {...bind("referralSource")}>
            <option value="">Select an option</option>
            {REFERRAL_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            {OLD_REFERRAL_LABELS[form.referralSource] && (
              <option value={form.referralSource}>{OLD_REFERRAL_LABELS[form.referralSource]}</option>
            )}
          </select>
        </Field>
        {form.referralSource === "others" && (
          <Field label="Please tell us where" wide>
            <input {...bind("referralSourceOther")} maxLength={100} />
          </Field>
        )}
      </div>
      {footer(1, { saveLabel: "Save", continueLabel: "Continue to Professional Info →" })}
    </div>
  );

  const licence = () => (
    <div className="de-formcard">
      <h1>Medical Licence Verification</h1>
      <div className="de-sub">Provide your medical registration details so we can verify professional eligibility.</div>
      <div className="de-callout">
        <b>Why is this mandatory?</b><br />
        Credential verification helps confirm that providers are appropriately registered and eligible for the relevant services and jurisdiction. This is required before activation.
      </div>
      <div className="de-fields">
        <Field label="Country of registration *" error={errors.registrationCountry}>
          <CountrySelect value={form.registrationCountry} onChange={(v) => set("registrationCountry", v)} placeholder="Select country" />
        </Field>
        <Field label="Medical council / authority *" error={errors.medicalCouncilName}>
          <input {...bind("medicalCouncilName")} placeholder="Regulatory authority" />
        </Field>
        <Field label="Registration number *" error={errors.medicalRegistrationNumber}>
          <input {...bind("medicalRegistrationNumber")} placeholder="Licence / registration number" />
        </Field>
        <Field label="Expiry date (if applicable)">
          <input {...bind("licenseExpiryDate")} type="date" />
        </Field>
        <DocumentUpload label="Registration certificate *" value={form.medicalLicenseFile} onChange={(v) => set("medicalLicenseFile", v)} onBusy={onBusy} error={errors.medicalLicenseFile} />
        <DocumentUpload label="Primary qualification certificate" value={form.degreeFile} onChange={(v) => set("degreeFile", v)} onBusy={onBusy} />
      </div>
      <div className="de-callout">
        <b>Verification status:</b> {status} <br />
        Our team will review your submission and email you if anything else is needed.
      </div>
      {footer(2)}
    </div>
  );

  const professional = () => (
    <div className="de-formcard">
      <h1>Professional Profile</h1>
      <div className="de-sub">Add information about your clinical background. You can preview what profile information may be shared.</div>
      <div className="de-fields">
        <Field label="Primary specialty *">
          <select {...bind("specialization")}>
            <option value="">Select specialty</option>
            {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        {form.specialization === "Other" && (
          <Field label="Your specialty">
            <input {...bind("specializationOther")} placeholder="Specialty" />
          </Field>
        )}
        <Field label="Qualification">
          <input {...bind("qualification")} placeholder="e.g. MBBS, MD" />
        </Field>
        <Field label="Years of experience">
          <input {...bind("experience")} type="number" min="0" max="80" placeholder="Years" />
        </Field>
        <Field label="Languages" group>
          <MultiSelect options={LANGUAGES} value={form.languagesKnown} onChange={(v) => set("languagesKnown", v)} placeholder="Languages you consult in" />
        </Field>
        <Field label="Professional bio" wide>
          <input {...bind("aboutDoctor")} placeholder="Short professional introduction" />
        </Field>
      </div>
      <div className="de-callout">
        <b>What is visible?</b><br />
        Profile details designated for display may be shown to patients or partners. Internal verification documents and review notes should not be public.
      </div>
      <div className="de-callout de-green">
        <b>Not looking to register as an individual doctor?</b><br />
        You can simply list your clinic with Humancare Connect for potential patient referrals, without completing individual doctor registration.
        <p><button type="button" className="de-button de-blue" onClick={() => goStep(CLINIC_STEP)}>List my clinic instead →</button></p>
      </div>
      {footer(3)}
    </div>
  );

  const availability = () => {
    const breakdown = feeBreakdown(form.feeInputMode, form.feeAmount);
    const currency = form.feeCurrency ? `${form.feeCurrency} ` : "";
    return (
      <div className="de-formcard">
        <h1>Availability &amp; Consultation Fees</h1>
        <div className="de-sub">Set the schedule and fee preferences you wish to offer.</div>
        <div className="de-fields">
          <Field label="Timezone">
            <input {...bind("timezone")} placeholder="e.g. Asia/Kolkata" />
          </Field>
          <Field label="Consultation duration">
            <select {...bind("consultationDuration")}>
              {withCurrent(DURATIONS, form.consultationDuration).map((d) => <option key={d} value={d}>{d} minutes</option>)}
            </select>
          </Field>
          <Field label="Available days">
            <input {...bind("availableDaysText")} placeholder="e.g. Mon–Fri" />
          </Field>
          <Field label="Available hours">
            <input {...bind("availableHoursText")} placeholder="e.g. 09:00–13:00" />
          </Field>
          <Field label="How would you like to set your consultation price?" wide hint="The agreed fee split is 70% to the doctor and 30% to Humancare Connect.">
            <select {...bind("feeInputMode")}>
              <option value="patient">Enter the total price the patient will see</option>
              <option value="doctor">Enter the amount you want to receive (your 70%)</option>
            </select>
          </Field>
          <Field label={form.feeInputMode === "patient" ? "Patient-facing consultation price" : "Desired doctor payout (your 70%)"}>
            <input {...bind("feeAmount")} type="number" min="0" step="0.01" placeholder="Enter amount" />
          </Field>
          <Field label="Currency">
            <select {...bind("feeCurrency")}>
              <option value="">Choose currency</option>
              {withCurrent(CURRENCIES, form.feeCurrency).map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <div className="de-wide">
            <div className="de-callout de-flush" data-testid="fee-breakdown">
              {breakdown ? (
                <>
                  <b>Preview fee breakdown</b><br />
                  Patient-facing price: <b>{currency}{breakdown.patient.toFixed(2)}</b><br />
                  Doctor receives (70%): <b>{currency}{breakdown.doctor.toFixed(2)}</b><br />
                  Humancare Connect (30%): <b>{currency}{breakdown.platform.toFixed(2)}</b>
                </>
              ) : (
                <><b>Fee breakdown</b><br />Enter a consultation fee to preview the breakdown.</>
              )}
            </div>
          </div>
        </div>
        <div className="de-callout">
          <b>How patient requests work</b><br />
          Humancare Connect helps connect doctors with relevant healthcare requests. Requests are matched according to patient needs, your specialty, location, eligibility and availability. Keep your profile and schedule updated to help us identify suitable opportunities.
        </div>
        {footer(4)}
      </div>
    );
  };

  const payout = () => (
    <div className="de-formcard">
      <h1>Payout Details</h1>
      <div className="de-sub">Enter payment details when you are ready. Payment terms should be reviewed before you accept services.</div>
      <div className="de-fields">
        <Field label="Country">
          <CountrySelect value={form.payoutCountry} onChange={(v) => set("payoutCountry", v)} placeholder="Select country" />
        </Field>
        <Field label="Account holder name">
          <input {...bind("accountHolderName")} placeholder="Account holder" />
        </Field>
        <Field label="Bank / payment method">
          <input {...bind("bankName")} placeholder="Bank or payout provider" />
        </Field>
        <Field label="Account / payout details">
          <input {...bind("accountNumber")} placeholder="Account or payout details" autoComplete="off" />
        </Field>
      </div>
      <div className="de-callout">
        <b>Payment terms</b><br />
        Payment frequency, fees, deductions and processing conditions should be explained in the provider agreement. Your payout details are stored securely and are only visible to you and our finance team.
      </div>
      {footer(5, { continueLabel: "Review status →" })}
    </div>
  );

  const statusPage = () => {
    const mark = (ok) => (ok ? "✓" : "○");
    const needsMandatory = !mandatoryComplete && (!submitted || (rejected && resubmitting));
    return (
      <div className="de-formcard">
        <h1>Onboarding Status &amp; Next Steps</h1>
        <div className="de-sub">Review the steps in your onboarding pathway and see what is required for activation.</div>
        <div className="de-callout">
          <b>Medical verification is mandatory for activation.</b><br />
          Other profile, availability and payout details may be completed as needed, but could be required before bookings or payments.
        </div>
        {submitted && (
          <div className={rejected ? "de-notice de-notice-error" : "de-notice"} data-testid="application-status">
            <b>Status: {approved ? "Approved" : rejected ? "Rejected" : "Pending"}</b><br />
            {approved && "Your application has been approved and your profile is live on the platform."}
            {rejected && "Your application was rejected. Please update your details and resubmit."}
            {!approved && !rejected && "Your application has been sent to our team and is awaiting approval."}
          </div>
        )}
        <h3>Checklist</h3>
        <p>✓ Account created</p>
        <p>{mark(submitted && done[1])} Medical registration submitted — mandatory</p>
        <p>{mark(done[2])} Professional profile</p>
        <p>{mark(done[3])} Availability &amp; fees</p>
        <p>{mark(done[4])} Payout information</p>
        <p>{mark(approved)} Verification and activation</p>
        {noticeBox}
        <div className="de-footbuttons">
          <button type="button" className="de-button" onClick={() => goStep(5)}>← Back</button>
          {approved && (
            <button type="button" className="de-button de-blue" onClick={() => navigate("/doctor-dashboard")}>Go to Dashboard →</button>
          )}
          {rejected && !resubmitting && (
            <button type="button" className="de-button de-blue" onClick={() => { setResubmitting(true); goStep(1); }}>Edit &amp; Resubmit</button>
          )}
          {submitted && !approved && !rejected && (
            <button type="button" className="de-button" onClick={() => goStep(1)}>Edit Application</button>
          )}
          {canSubmit && (
            <button type="button" className="de-button de-blue" disabled={busy} onClick={submit}>
              {busy ? "Submitting…" : "Submit for verification"}
            </button>
          )}
          {needsMandatory && (
            <button type="button" className="de-button de-blue" onClick={() => goStep(2)}>Review mandatory verification →</button>
          )}
        </div>
      </div>
    );
  };

  const query = search.trim().toLowerCase();
  const faqs = FAQS.filter(([q, a]) => `${q} ${a}`.toLowerCase().includes(query));
  const stages = [identity, licence, professional, availability, payout, statusPage];

  return (
    <div className="de-root">
      <header className="de-top">
        <div className="de-brand">HumancareConnect</div>
        <div className="de-topright">
          <span aria-hidden="true">♧</span>
          <span className="de-doctor">{initials}&nbsp; {doctorName}</span>
          <span className="de-statuspill">● {status === "Not submitted" ? "In Progress" : status}</span>
        </div>
      </header>
      <div className="de-wrap">
        <div className="de-columns">
          <aside className="de-panel de-left">
            <h2>Welcome, {doctorName}</h2>
            <div className="de-sub">Follow the simple steps below. Medical registration is the key requirement for verification and activation.</div>
            <div className="de-progressrow">
              <span>Onboarding Progress</span>
              <span>{doneCount ? `${doneCount} of 5 completed` : "Account started"}</span>
            </div>
            <div className="de-progress"><span style={{ width: `${doneCount * 20}%` }} /></div>
            <div className="de-explore">Explore your steps</div>
            {LEFT_STEPS.map((item, i) => (
              <button
                type="button"
                key={item.title}
                className={`de-step${done[i] ? " de-complete" : ""}${step === i + 1 ? " de-active" : ""}`}
                aria-current={step === i + 1 ? "step" : undefined}
                onClick={() => goStep(i + 1)}
              >
                <span className="de-circle">{done[i] ? "✓" : i + 1}</span>
                <span className="de-steptext"><b>{item.title}</b><small>{item.text}</small></span>
                <span className={`de-badge ${done[i] ? "de-completed" : item.mandatory ? "de-mandatory" : "de-optional"}`}>
                  {done[i] ? "Completed" : item.mandatory ? "Mandatory" : "Optional"}
                </span>
              </button>
            ))}
            <div className="de-callout de-mint">
              <b>Clinic-only listing</b><br />
              <small>If you prefer not to register as an individual doctor, you can add your clinic details for potential referrals.</small>
              <p><button type="button" className="de-button de-blue" onClick={() => goStep(CLINIC_STEP)}>List my clinic →</button></p>
            </div>
            <div className="de-divider" />
            <div className="de-callout">
              <b>ⓘ Can I complete everything later?</b><br />
              <small>You can explore and complete optional sections when convenient. Medical registration verification is the required step for activation. Availability and payout details can be added when needed for bookings and payments.</small>
            </div>
          </aside>

          <main className="de-panel de-center">
            <nav className="de-navsteps" aria-label="Onboarding steps">
              {NAV_STEPS.map((label, i) => (
                <button type="button" key={label} className={`de-navstep${step === i + 1 ? " de-current" : ""}`} onClick={() => goStep(i + 1)}>
                  <div className="de-n">{i + 1}</div>
                  {label}
                </button>
              ))}
            </nav>
            {step === CLINIC_STEP
              ? <ClinicListingForm doctorId={doctorId} onBack={() => goStep(3)} />
              : stages[step - 1]()}
          </main>

          <aside className="de-panel de-right">
            <div className="de-tabs">
              <button type="button" className={`de-tab${tab === "faq" ? " de-active" : ""}`} onClick={() => setTab("faq")}>♧ FAQs</button>
              <button type="button" className={`de-tab${tab === "support" ? " de-active" : ""}`} onClick={() => setTab("support")}>♧ Guidance &amp; Support</button>
            </div>
            {tab === "faq" ? (
              <div>
                <input className="de-search" placeholder="⌕  Search questions…" aria-label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
                {faqs.map(([q, a]) => (
                  <details key={q} className="de-faq">
                    <summary>{q}</summary>
                    <div className="de-answer">{a}</div>
                  </details>
                ))}
              </div>
            ) : (
              <div>
                <h3>Guidance &amp; Support</h3>
                <p className="de-sub">Tell us where you&apos;re stuck and our team can help.</p>
                <button type="button" className="de-support" onClick={() => setSupportOpen(true)}>Contact Onboarding Support</button>
              </div>
            )}
            <div className="de-tip">
              <h3>◷ Verification turnaround time</h3>
              <p>Our team will review your submission and email you if anything else is needed.</p>
            </div>
            <div className="de-tip">
              <h3>♧ Your information is secure</h3>
              <p>We follow industry-standard security practices to keep your personal and professional information safe.</p>
            </div>
            <button type="button" className="de-support" onClick={() => setSupportOpen(true)}>♧ &nbsp; Need Help? Contact Support</button>
            <p className="de-supporttext">Our team is here to assist you at any stage.</p>
          </aside>
        </div>
      </div>
      {supportOpen && (
        <SupportModal email={email} initialStep={SUPPORT_STEPS[Math.min(step, STATUS_STEP) - 1]} onClose={() => setSupportOpen(false)} />
      )}
    </div>
  );
}
