import { useEffect, useMemo, useRef, useState } from "react";
import { State } from "country-state-city";
import api from "../../api";
import { withUploadTokens } from "../../utils/uploadTokens";
import { uploadFileDirectToS3 } from "../../utils/directUpload";
import DateField from "../../components/DateField";
import { todayIso } from "../../utils/dateField";
import TimezoneSelect from "../../components/TimezoneSelect";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../../components/PhoneInputField";
import { phoneAfterCountryPick } from "./enrollment/phoneCountrySync";
import {
  GENDERS, LANGUAGES, SPECIALTIES, FEE_CURRENCIES, LIMITS, PAYOUT_METHODS, PAYOUT_METHOD_LABELS,
  WEEK_DAYS, hasStates, isUsCountry, licenceLabel, licencePlaces, keepChosenLicences,
} from "./enrollment/fieldRules";
import { REFERRAL_OPTIONS, OLD_REFERRAL_LABELS } from "./enrollment/content";
import { TIME_OPTIONS, daysText, hoursSummary, hoursText, parseDays, parseHours, time12 } from "./enrollment/availabilityText";
import { describeDob } from "../admin/doctorProfileViewHelpers";
import ChangeEmailPanel from "../../components/ChangeEmailPanel";
import { DocButton } from "./DoctorProfileView";
import { maskAccount } from "./doctorProfileViewModel";
import { ALL_COUNTRIES, US_STATES, sameText } from "../admin/adminEditFormModel";
import {
  MODE_NOTE, SAVE_TEXT, blank, buildDoctorPayload, changedGroups, doctorErrors, groupKeys, initialValues, isStagedFile, isV1, mapServerErrors, saveMode,
} from "./doctorProfileEditModel";
import "../admin/AdminDoctorProfile.css";

// The doctor's own "Edit profile": the admin edit form's look, saved with POST /api/doctor/enrollment (explicit Save, no autosave).
// The earlier form is kept as DoctorProfileEdit.v1.jsx.

const QUALIFICATIONS = ["MD", "DO", "NP", "PA", "Other"];
const countryLabel = (code) => ALL_COUNTRIES.find((c) => sameText(c.isoCode, code))?.name || String(code ?? "");
const fileNameOf = (value) => {
  const last = String(value || "").split("?")[0].split("/").pop() || "";
  try { return decodeURIComponent(last); } catch { return last; }
};
const currencySymbol = (currency) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: currency || "USD" }).formatToParts(0).find((p) => p.type === "currency")?.value || currency;
  } catch {
    return currency || "";
  }
};
const yearsAgo = (years) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const PDF_NAME = /\.pdf$/i;
const ID_NAME = /\.(pdf|jpe?g|png)$/i;
const MAX_FILE = 10 * 1024 * 1024;

const Svg = ({ children, size = 17, stroke = "#1546b5", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">{children}</svg>
);
const FILE_PATH = <><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" /><path d="M14 3v6h6" /></>;
const LINK_BUTTON_STYLE = { background: "none", border: 0, padding: "6px 0", minHeight: 32, color: "#1546b5", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };

// ── Small building blocks ────────────────────────────────────────────────────────
function Fld({ id, label, req, opt, tag, span, full, error, hint, children }) {
  return (
    <div className={`adpe-fld${span === 2 ? " adpv3-span2" : ""}${full ? " adpv3-full" : ""}${error ? " adpe-fld--err" : ""}`}>
      <label htmlFor={id}>
        {label}
        {req && <> <span className="adpv3-rq">*</span></>}
        {opt && <> <span className="adpv3-op">optional</span></>}
        {tag && <> <span className="adpv3-op">{tag}</span></>}
      </label>
      {children}
      {hint && <div className="adpe-hint">{hint}</div>}
      {error && <div className="adpe-err" role="alert" id={id ? `${id}-err` : undefined}>{error}</div>}
    </div>
  );
}
const Sub = ({ children }) => <div className="adpv3-sub">{children}</div>;

function Select({ id, value, onChange, children, invalid, disabled, label }) {
  return (
    <select id={id} className="adpe-in adpe-sel" value={value} onChange={(ev) => onChange(ev.target.value)} aria-invalid={invalid ? "true" : undefined} disabled={disabled} aria-label={label}>
      {children}
    </select>
  );
}
function Text({ id, value, onChange, invalid, ...rest }) {
  return <input id={id} className="adpe-in" value={value} onChange={(ev) => onChange(ev.target.value)} aria-invalid={invalid ? "true" : undefined} {...rest} />;
}
// Available days: one chip per day, written as the doctor form writes them ("Mon, Tue, Wed").
function DayChips({ value, onChange, invalid }) {
  const chosen = parseDays(value) || [];
  const toggle = (day) => onChange(daysText(chosen.includes(day) ? chosen.filter((d) => d !== day) : [...chosen, day]));
  return (
    <div className="adpe-days" role="group" aria-label="Available days" aria-invalid={invalid ? "true" : undefined}>
      {WEEK_DAYS.map((day) => (
        <button type="button" key={day} className={chosen.includes(day) ? "on" : ""} aria-pressed={chosen.includes(day)} onClick={() => toggle(day)}>{chosen.includes(day) ? "✓ " : ""}{day}</button>
      ))}
    </div>
  );
}

// Available hours: a start and an end box, written as "09:00-17:00". A half-filled pair is passed on as it is, so the
// shared rule names the problem and Save waits.
function HourBoxes({ value, onChange, invalid }) {
  const [times, setTimes] = useState(() => parseHours(value) || { start: "", end: "" });
  const choose = (key, time) => {
    const next = { ...times, [key]: time };
    setTimes(next);
    onChange(!next.start && !next.end ? "" : hoursText(next.start, next.end));
  };
  const options = (current) => (current && !TIME_OPTIONS.includes(current) ? [...TIME_OPTIONS, current].sort() : TIME_OPTIONS);
  const box = (key, label) => (
    <label className="adpe-tbox adpe-tbox--pick">
      <span><span className="adpe-hint adpe-hint0">{label}</span><span className="adpe-tval">{times[key] ? time12(times[key]) : "Select time"}</span></span>
      <select className="adpe-tsel" aria-label={label} value={times[key]} onChange={(ev) => choose(key, ev.target.value)} aria-invalid={invalid ? "true" : undefined}>
        <option value="">Select time</option>
        {options(times[key]).map((t) => <option key={t} value={t}>{time12(t)}</option>)}
      </select>
    </label>
  );
  const summary = times.start && times.end && times.start !== times.end ? hoursSummary(times.start, times.end) : "";
  return (
    <>
      <div className="adpe-hours">
        {box("start", "Start time")}
        <Svg size={16} stroke="#7b8aa3"><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
        {box("end", "End time")}
      </div>
      {summary && <div className="adpe-hint">{summary}</div>}
    </>
  );
}

function Locked({ children, note = "Not editable here" }) {
  return <div className="adpe-in adpe-ro"><span className="adpe-ro-text">{children || <em>Not provided</em>}</span><span className="adpe-lock">{note}</span></div>;
}

// Chips with a remove cross and an "Add" list. `options`: [{ value, label }]; values not in the options still show.
function ChipSelect({ id, options, value, onChange, label, addLabel, invalid }) {
  const labelOf = (val) => options.find((o) => o.value === val)?.label || val;
  const left = options.filter((o) => !value.includes(o.value));
  return (
    <div className="adpe-in adpe-multi" aria-invalid={invalid ? "true" : undefined}>
      {value.map((val) => (
        <span key={val} className="adpe-tok">
          {labelOf(val)}
          <button type="button" className="adpe-tok-x" aria-label={`Remove ${labelOf(val)}`} onClick={() => onChange(value.filter((x) => x !== val))}>×</button>
        </span>
      ))}
      <select id={id} className="adpe-add" value="" aria-label={label} onChange={(ev) => ev.target.value && onChange([...value, ev.target.value])}>
        <option value="">{addLabel}</option>
        {left.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// Uploads one file the way the earlier form did (the existing presigned upload for the doctor's folder). `accept` is
// the file-name rule; PDF only unless the caller says otherwise.
function useUploader() {
  const [state, setState] = useState({ busy: false, error: "" });
  const run = async (file, { nameRule = PDF_NAME, purpose = "document", message = "Only PDF files are allowed." } = {}) => {
    if (!file) return null;
    if (!nameRule.test(file.name)) { setState({ busy: false, error: message }); return null; }
    if (file.size > MAX_FILE) { setState({ busy: false, error: "Max 10 MB per file." }); return null; }
    setState({ busy: true, error: "" });
    try {
      const uploaded = await uploadFileDirectToS3(file, { purpose, authRole: "doctor" }); // acts as the doctor whatever else the browser holds
      setState({ busy: false, error: "" });
      return uploaded.key;
    } catch (err) {
      setState({ busy: false, error: err?.response?.data?.message || err?.response?.data?.msg || err?.message || "Upload failed — please try again." });
      return null;
    }
  };
  return { ...state, run, fail: (error) => setState({ busy: false, error }) };
}

// One document line: its file with View (once saved) and Replace, or an "Upload" box.
function FileRow({ doctorId, label, req, opt, value, savedValue, live, field, params, onChange, nameRule, purpose, message, missingText, error, fieldKey }) {
  const uploader = useUploader();
  const input = useRef(null);
  const pick = async (file) => {
    const key = await uploader.run(file, { nameRule, purpose, message });
    if (key) onChange(key);
  };
  const title = (
    <div className="adpe-file-title">{label}{req && <> <span className="adpv3-rq">*</span></>}{opt && <> <span className="adpv3-op">optional</span></>}</div>
  );
  const accept = nameRule === ID_NAME ? ".pdf,.jpg,.jpeg,.png" : ".pdf";
  const shown = uploader.error || error;
  // A file that only waits for an admin cannot be opened yet: the live one can.
  const staged = value === savedValue && isStagedFile(live, value);
  return (
    <div className="adpv3-span2 adpe-filewrap" data-testid={fieldKey ? `file-${fieldKey}` : undefined}>
      <input ref={input} type="file" hidden accept={accept} aria-label={`File for ${label}`} onChange={(ev) => { pick(ev.target.files[0]); ev.target.value = ""; }} />
      {value ? (
        <div className="adpe-up">
          <div className="adpv3-fi"><Svg stroke="#078849">{FILE_PATH}</Svg></div>
          <div className="adpv3-doc-main">{title}<div className="adpv3-fn" title={fileNameOf(value)}>{uploader.busy ? "Uploading…" : staged ? `Waiting for approval · ${fileNameOf(value)}` : fileNameOf(value)}{value !== savedValue && !uploader.busy ? " · not saved yet" : ""}</div></div>
          {value === savedValue && !staged && <DocButton doctorId={doctorId} field={field} params={params} label="View" style={LINK_BUTTON_STYLE} />}
          <button type="button" className="adpv3-btn adpe-btn-sm" disabled={uploader.busy} onClick={() => input.current?.click()}>Replace</button>
        </div>
      ) : missingText ? (
        <div className="adpe-missing">
          <div className="adpv3-doc-main">{title}<div className="adpe-missing-text">{uploader.busy ? "Uploading…" : missingText}</div></div>
          <button type="button" className="adpv3-btn adpe-btn-sm adpe-btn-primary" disabled={uploader.busy} onClick={() => input.current?.click()}>Upload licence</button>
        </div>
      ) : (
        <div className="adpe-up adpe-up--empty">
          <div className="adpv3-fi adpv3-fi--grey"><Svg stroke="#1546b5"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 20h16" /></Svg></div>
          <div className="adpv3-doc-main">{title}<div className="adpv3-fn">{uploader.busy ? "Uploading…" : nameRule === ID_NAME ? "PDF, JPG or PNG · up to 10 MB" : "PDF only · up to 10 MB"}</div></div>
          <button type="button" className="adpv3-btn adpe-btn-sm" disabled={uploader.busy} onClick={() => input.current?.click()}>Upload</button>
        </div>
      )}
      {shown && <div className="adpe-err" role="alert">{shown}</div>}
    </div>
  );
}

const SECTIONS = [["adpe-s1", "1 Personal"], ["adpe-s2", "2 Licence"], ["adpe-s3", "3 Professional"], ["adpe-s4", "4 Availability & fees"], ["adpe-s5", "5 Payout"]];

function Card({ id, num, title, subtitle, mandatory, children }) {
  return (
    <section className="adpv3-card" id={id} aria-labelledby={`${id}-title`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{num}</div>
        <div className="adpv3-ttl"><h2 id={`${id}-title`}>{title}</h2><p>{subtitle}</p></div>
        <span className={`adpv3-chip ${mandatory ? "adpv3-chip--red" : "adpv3-chip--grey"}`}>{mandatory ? "Mandatory" : "Optional"}</span>
      </div>
      <div className="adpv3-cbd"><div className="adpv3-grid">{children}</div></div>
    </section>
  );
}

// Masked account number; Change asks for the full number again. Nothing is sent unless it is changed.
function AccountField({ saved, value, onChange, error }) {
  const [changing, setChanging] = useState(false);
  const hasNumber = !!String(saved || "").trim();
  if (changing || !hasNumber) {
    return (
      <>
        <input id="adpe-account" className="adpe-in" value={value} onChange={(ev) => onChange(ev.target.value)} placeholder={hasNumber ? "Enter the full new number" : "Account / payout details"} autoComplete="off" aria-invalid={error ? "true" : undefined} />
        {hasNumber && <div className="adpe-hint"><button type="button" className="adpe-linkbtn" onClick={() => { setChanging(false); onChange(""); }}>Keep the current number</button></div>}
      </>
    );
  }
  return (
    <div className="adpe-in adpe-ro adpe-account">
      <span className="adpe-mask" data-testid="masked-account">{maskAccount(saved)}</span>
      <span className="adpe-account-actions"><button type="button" className="adpe-linkbtn" onClick={() => setChanging(true)}>Change</button></span>
    </div>
  );
}

export default function DoctorProfileEditForm(props) {
  const { enrollment: e, doctorId, onSaved, onCancel, fullName, initials, SignedImage } = props;
  const mode = saveMode(e);
  const v1 = isV1(e);
  const initial = useMemo(() => initialValues(e), [e]);
  const [v, setV] = useState(initial);
  const [serverErrors, setServerErrors] = useState({});
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [active, setActive] = useState(SECTIONS[0][0]);
  const [photoPreview, setPhotoPreview] = useState("");
  const photoInput = useRef(null);
  const photo = useUploader();
  const set = (key) => (value) => { setV((prev) => ({ ...prev, [key]: value })); setServerErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev)); };

  const dirty = changedGroups(v, initial).length;
  const errors = useMemo(() => ({ ...doctorErrors(v, initial, e, mode), ...Object.fromEntries(Object.entries(serverErrors).filter(([, m]) => m)) }), [v, initial, e, mode, serverErrors]);
  const errorCount = Object.keys(errors).length;
  const shown = (key) => (tried || changedGroups(v, initial).some((g) => groupKeys(g).includes(key)) || serverErrors[key] ? errors[key] : "");

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const seen = new Map();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      const best = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] > 0) setActive(best[0]);
    }, { threshold: [0.1, 0.4, 0.8] });
    for (const [id] of SECTIONS) { const el = document.getElementById(id); if (el) observer.observe(el); }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (dirty === 0) return undefined;
    const warn = (ev) => { ev.preventDefault(); ev.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const jump = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // The country decides the state list; a state that does not belong is cleared.
  // Choosing a Country moves the phone code to match (the typed digits stay), until the doctor picks a code themselves.
  const [followIso, setFollowIso] = useState("");
  const phoneIso = useRef("");
  const codeByHand = useRef(false);
  const setCountry = (code) => {
    setV((prev) => ({ ...prev, country: code, state: hasStates(code) && prev.country === code ? prev.state : "" }));
    const { iso } = phoneAfterCountryPick(code, phoneIso.current, PHONE_COUNTRIES);
    if (iso && !codeByHand.current) setFollowIso(iso);
  };
  const states = hasStates(v.country) ? State.getStatesOfCountry(v.country) : [];
  const phoneCountry = useMemo(() => {
    const dial = String(initial.countryCode).replace(/\D/g, "");
    return PHONE_COUNTRIES.find((c) => c.dial === dial)?.code || "auto";
  }, [initial.countryCode]);

  const isUs = isUsCountry(v.registrationCountry);
  const places = licencePlaces({ registrationCountry: v.registrationCountry, licensedStates: v.licensedStates, internationalLicenses: v.internationalLicenses });
  const savedLicence = (kind, name) => (Array.isArray(e.additionalLicences) ? e.additionalLicences : []).find((x) => x && x.kind === kind && x.name === name)?.file || "";
  const fileOfPlace = (kind, name) => v.additionalLicences.find((x) => x.kind === kind && x.name === name)?.file || "";
  const setLicenceFile = (kind, name, file) => setV((prev) => ({
    ...prev,
    additionalLicences: [...prev.additionalLicences.filter((x) => !(x.kind === kind && x.name === name)), ...(file ? [{ kind, name, file }] : [])],
  }));
  const setLists = (key, list) => setV((prev) => {
    const next = { ...prev, [key]: list };
    next.additionalLicences = keepChosenLicences(prev.additionalLicences, { licensedStates: next.licensedStates, internationalLicenses: next.internationalLicenses });
    return next;
  });

  const dob = describeDob(v.dob);

  const save = async () => {
    setTried(true);
    setBanner("");
    if (errorCount > 0) {
      setBanner(`Please fix ${errorCount} field${errorCount === 1 ? "" : "s"} before saving.`);
      document.querySelector(".adpe-fld--err")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const payload = buildDoctorPayload(v, initial, mode);
    if (!Object.keys(payload).length) return;
    setBusy(true);
    try {
      const res = await api.post("/api/doctor/enrollment", withUploadTokens({ doctorId, showsPendingChanges: true, ...payload }));
      onSaved(res.data?.enrollment || null, res.data?.message || "Profile saved.");
    } catch (err) {
      setServerErrors(mapServerErrors(err?.response?.data?.errors));
      setBanner([err?.response?.data?.message || err?.response?.data?.msg || "Save failed — please try again.", ...new Set(Object.values(err?.response?.data?.errors || {}))].join(" "));
    } finally {
      setBusy(false);
    }
  };
  const cancel = () => {
    if (dirty > 0 && !confirmCancel) { setConfirmCancel(true); return; }
    onCancel();
  };

  const pickPhoto = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { photo.fail("Please select an image (JPG, PNG, WebP)."); return; }
    const preview = URL.createObjectURL(file);
    const key = await photo.run(file, { nameRule: /\.(jpe?g|png|webp)$/i, purpose: null, message: "Please select an image (JPG, PNG, WebP)." });
    if (key) { setPhotoPreview(preview); set("profilePhoto")(key); } else URL.revokeObjectURL(preview);
  };
  const photoChanged = v.profilePhoto !== initial.profilePhoto;
  const symbol = (currency) => currencySymbol(currency || v.feeCurrency);
  const referralOptions = [...REFERRAL_OPTIONS];
  if (v.referralSource && !referralOptions.some(([val]) => val === v.referralSource)) referralOptions.push([v.referralSource, OLD_REFERRAL_LABELS[v.referralSource] || v.referralSource]);
  const genderOptions = GENDERS.includes(v.gender) || !v.gender ? GENDERS : [...GENDERS, v.gender];
  const qualificationOptions = !v.qualification || QUALIFICATIONS.includes(v.qualification) ? QUALIFICATIONS : [...QUALIFICATIONS, v.qualification];
  const specialtyOptions = SPECIALTIES;
  const initialsText = initials || "D";

  return (
    <div className="adpv adpv3 adpe">
      <div className="adpv3-top">
        <nav className="adpv3-crumb" aria-label="Breadcrumb">
          <button type="button" className="adpv3-btn adpv3-btn--sm" onClick={cancel}>
            <Svg size={16} stroke="currentColor"><path d="M15 18l-6-6 6-6" /></Svg>
            Back to profile
          </button>
          <span>My Profile <span className="adpv3-sep">/</span> <strong aria-current="page">Edit</strong></span>
        </nav>
      </div>

      <header className="adpv3-hero adpe-hero">
        <div className="adpe-hero-top">
          <div className="adpe-avatar">
            {photoPreview && photoChanged ? <img src={photoPreview} alt="" /> : e.profilePhoto && !photoChanged
              ? <SignedImage doctorId={doctorId} field="profilePhoto" alt={`${fullName} profile photo`} fallback={<span aria-hidden="true">{initialsText}</span>} />
              : <span aria-hidden="true">{initialsText}</span>}
          </div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips">
              <span className="adpv3-chip adpv3-chip--blue"><span className="adpv3-dot" aria-hidden="true" />Editing</span>
            </div>
            <h1>Edit profile</h1>
          </div>
        </div>
        <div className="adpe-note" role="note">
          <Svg size={18} stroke="#8a5a00"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></Svg>
          <span data-testid="mode-note">{MODE_NOTE[mode]}</span>
        </div>
        <div className="adpe-jumps" aria-label="Jump to a section">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" className={`adpe-jump${active === id ? " on" : ""}`} onClick={() => jump(id)} aria-current={active === id ? "true" : undefined}>{label}</button>
          ))}
        </div>
      </header>

      {banner && <div className="adpe-banner" role="alert">{banner}</div>}

      <Card id="adpe-s1" num={1} title="Personal & contact details" subtitle="Identity, contact and location" mandatory>
        <Sub>Photo</Sub>
        <div className="adpv3-full adpe-photo">
          <div className="adpe-photo-box">
            {photoPreview && photoChanged ? <img src={photoPreview} alt="" /> : e.profilePhoto && !photoChanged
              ? <SignedImage doctorId={doctorId} field="profilePhoto" alt="" fallback={<span aria-hidden="true">{initialsText}</span>} />
              : <span aria-hidden="true">{initialsText}</span>}
          </div>
          <div>
            <div className="adpv3-lbl">Profile photo <span className="adpv3-op">optional</span></div>
            <input ref={photoInput} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Profile photo file" onChange={(ev) => { pickPhoto(ev.target.files[0]); ev.target.value = ""; }} />
            <div className="adpe-photo-actions">
              <button type="button" className="adpv3-btn adpe-btn-sm" disabled={photo.busy} onClick={() => photoInput.current?.click()}>{photo.busy ? "Uploading…" : "Upload photo"}</button>
              {v.profilePhoto && <button type="button" className="adpv3-btn adpe-btn-sm" onClick={() => { setPhotoPreview(""); set("profilePhoto")(""); }}>Remove</button>}
            </div>
            <div className="adpe-hint">JPG, PNG or WebP · max 5 MB</div>
            {photo.error && <div className="adpe-err" role="alert">{photo.error}</div>}
          </div>
        </div>
        <Sub>Name &amp; contact</Sub>
        <Fld id="adpe-fn" label="First name" req error={shown("firstName")}><Text id="adpe-fn" value={v.firstName} onChange={set("firstName")} invalid={shown("firstName")} maxLength={LIMITS.firstName[1]} /></Fld>
        <Fld id="adpe-ln" label="Last name" req error={shown("surname")}><Text id="adpe-ln" value={v.surname} onChange={set("surname")} invalid={shown("surname")} maxLength={LIMITS.surname[1]} /></Fld>
        <Fld id="adpe-g" label="Gender" opt error={shown("gender")}>
          <Select id="adpe-g" value={v.gender} onChange={set("gender")}><option value="">Select…</option>{genderOptions.map((g) => <option key={g} value={g}>{g}</option>)}</Select>
        </Fld>
        <Fld id="adpe-dob" label="Date of birth" req error={shown("dob")} hint={dob.age !== null && v.dob ? `${dob.age} years` : undefined}>
          <DateField id="adpe-dob" label="Date of birth" className="adpe-in" value={v.dob} openAt="1985-01-01" min={yearsAgo(LIMITS.age[1])} max={yearsAgo(LIMITS.age[0])} onChange={set("dob")} />
        </Fld>
        <Fld label="Email (login)" span={2} hint="Your verified login email. Change Email verifies the new address by OTP first.">
          <div className="adpe-in adpe-ro"><span className="adpe-ro-text">{e.email}</span><span className="adpe-lock">Verified</span></div>
          <ChangeEmailPanel
            classes={{ input: "adpe-in", primary: "adpv3-btn adpe-btn-save", secondary: "adpv3-btn", error: "adpe-err" }}
            note="Changing your email signs you out, and any unsaved profile edits on this page are lost."
          />
        </Fld>
        <Fld id="adpe-ph" label="Mobile" req span={2} error={shown("phoneNumber")}>
          <div className="adpe-phone" aria-invalid={shown("phoneNumber") ? "true" : undefined}>
            <PhoneInputField
              value={(v.countryCode || "") + (v.phoneNumber || "")}
              defaultCountry={phoneCountry}
              forceCountryCode={followIso || undefined}
              placeholder="Mobile number"
              showCountryNameInDropdown
              onChange={(full, meta) => {
                const digits = String(full || "").replace(/\D/g, "");
                const dial = String(meta?.dial || meta?.dialCode || "").replace(/\D/g, "");
                setV((prev) => ({ ...prev, countryCode: dial ? `+${dial}` : prev.countryCode, phoneNumber: dial && digits.startsWith(dial) ? digits.slice(dial.length) : digits }));
                setServerErrors((prev) => (prev.phoneNumber ? { ...prev, phoneNumber: undefined } : prev));
              }}
              onCountryChange={(meta) => { phoneIso.current = meta?.code || phoneIso.current; if (meta?.byUser) codeByHand.current = true; if (meta?.dialCode) setV((prev) => ({ ...prev, countryCode: meta.dialCode })); }}
            />
          </div>
        </Fld>
        <Sub>Location</Sub>
        <Fld id="adpe-co" label="Country" req error={shown("country")}>
          <Select id="adpe-co" value={v.country} onChange={setCountry} invalid={shown("country")}>
            <option value="">Select country…</option>
            {v.country && !ALL_COUNTRIES.some((c) => c.isoCode === v.country) && <option value={v.country}>{v.country}</option>}
            {ALL_COUNTRIES.map((c) => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
          </Select>
        </Fld>
        {hasStates(v.country) && (
          <Fld id="adpe-st" label="State / Province" req error={shown("state")}>
            <Select id="adpe-st" value={v.state} onChange={set("state")} invalid={shown("state")}>
              <option value="">Select state / province…</option>
              {v.state && !states.some((s) => s.isoCode === v.state) && <option value={v.state}>{v.state}</option>}
              {states.map((s) => <option key={s.isoCode} value={s.isoCode}>{s.name}</option>)}
            </Select>
          </Fld>
        )}
        <Fld id="adpe-city" label="City" req error={shown("city")}><Text id="adpe-city" value={v.city} onChange={set("city")} invalid={shown("city")} maxLength={LIMITS.city} /></Fld>
        <Fld id="adpe-zip" label="ZIP / Postal code" opt error={shown("zip")}><Text id="adpe-zip" value={v.zip} onChange={set("zip")} invalid={shown("zip")} maxLength={LIMITS.zip[1]} /></Fld>
        <Fld id="adpe-addr" label="Street address" full error={shown("address")}><Text id="adpe-addr" value={v.address} onChange={set("address")} invalid={shown("address")} maxLength={LIMITS.address} /></Fld>
        <Sub>Languages &amp; source</Sub>
        <Fld label="Languages known" opt span={2} error={shown("languagesKnown")}>
          <ChipSelect id="adpe-lang" label="Add a language" addLabel="Add language" options={LANGUAGES.map((l) => ({ value: l, label: l }))} value={v.languagesKnown} onChange={set("languagesKnown")} />
        </Fld>
        <Fld id="adpe-ref" label="How did you hear about us?" req span={2} error={shown("referralSource")}>
          <Select id="adpe-ref" value={v.referralSource} onChange={set("referralSource")} invalid={shown("referralSource")}>
            <option value="">Select an option</option>
            {referralOptions.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
          </Select>
          {v.referralSource === "others" && <input className="adpe-in adpe-gap" aria-label="Please tell us where" placeholder="Please tell us where" value={v.referralSourceOther} maxLength={100} onChange={(ev) => set("referralSourceOther")(ev.target.value)} />}
        </Fld>
      </Card>

      <Card id="adpe-s2" num={2} title="Medical licence verification" subtitle="Registration, licences and documents" mandatory>
        <Fld id="adpe-rc" label="Country of registration" req error={shown("registrationCountry")}>
          {mode === "staged" && !blank(initial.registrationCountry) ? <Locked note="Contact support to change">{countryLabel(v.registrationCountry)}</Locked> : (
            <Select id="adpe-rc" value={v.registrationCountry} onChange={set("registrationCountry")} invalid={shown("registrationCountry")}>
              <option value="">Select country…</option>
              {ALL_COUNTRIES.map((c) => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
            </Select>
          )}
        </Fld>
        <Fld id="adpe-mc" label="Medical council / authority" req error={shown("medicalCouncilName")}><Text id="adpe-mc" value={v.medicalCouncilName} onChange={set("medicalCouncilName")} invalid={shown("medicalCouncilName")} /></Fld>
        <Fld id="adpe-rn" label={isUs ? "State licence / registration no." : "Registration number"} req error={shown("registrationNumber")}><Text id="adpe-rn" value={v.registrationNumber} onChange={set("registrationNumber")} invalid={shown("registrationNumber")} /></Fld>
        <Fld id="adpe-exp" label="Licence expiry" error={shown("licenseExpiryDate")} hint="Optional · cannot be in the past">
          <DateField id="adpe-exp" label="Licence expiry date" className="adpe-in" value={v.licenseExpiryDate} min={todayIso()} onChange={set("licenseExpiryDate")} />
        </Fld>
        {(isUs || v.npiNumber) && (
          <Fld id="adpe-npi" label="NPI number" req={isUs} tag="US only" error={shown("npiNumber")} hint="10 digits · shown only for US registration">
            <Text id="adpe-npi" value={v.npiNumber} onChange={(val) => set("npiNumber")(val.replace(/\D/g, ""))} invalid={shown("npiNumber")} inputMode="numeric" maxLength={10} />
          </Fld>
        )}
        {isUs && (
          <Fld label="US states where licensed" opt span={2} error={shown("licensedStates")}>
            <ChipSelect id="adpe-states" label="Add a US state" addLabel="Add state" options={US_STATES.map((s) => ({ value: s.isoCode, label: s.name }))} value={v.licensedStates} onChange={(list) => setLists("licensedStates", list)} />
          </Fld>
        )}
        <Fld label="Other countries where licensed" opt span={2} error={shown("internationalLicenses")}>
          <ChipSelect id="adpe-countries" label="Add a country" addLabel="Add country" options={ALL_COUNTRIES.map((c) => ({ value: c.isoCode, label: c.name }))} value={v.internationalLicenses} onChange={(list) => setLists("internationalLicenses", list)} />
        </Fld>
        {places.length > 0 && <div className="adpv3-sub">Licence document for each state / country <span className="adpv3-rq">*</span></div>}
        {places.map(({ kind, name }) => (
          <FileRow
            key={`${kind}:${name}`} doctorId={doctorId} fieldKey={`${kind}-${name}`}
            label={licenceLabel(kind, name).replace(/^Licence for /, "")} req
            value={fileOfPlace(kind, name)} savedValue={initial.additionalLicences.find((x) => x.kind === kind && x.name === name)?.file || ""} live={savedLicence(kind, name)} field="additionalLicences" params={{ kind, name }}
            onChange={(file) => setLicenceFile(kind, name, file)} nameRule={PDF_NAME} purpose="document"
            missingText="Licence required · PDF · up to 10 MB"
            error={shown("additionalLicences") && !fileOfPlace(kind, name) ? shown("additionalLicences") : ""}
          />
        ))}
        <Sub>Documents</Sub>
        <FileRow doctorId={doctorId} label="Registration certificate" req fieldKey="medicalLicenseFile" value={v.medicalLicenseFile} savedValue={initial.medicalLicenseFile} live={e.medicalLicenseFile} field="medicalLicenseFile" onChange={set("medicalLicenseFile")} nameRule={PDF_NAME} purpose="document" error={shown("medicalLicenseFile")} />
        <FileRow doctorId={doctorId} label="Primary qualification certificate" fieldKey="degreeFile" value={v.degreeFile} savedValue={initial.degreeFile} live={e.degreeFile} field="degreeFile" onChange={set("degreeFile")} nameRule={PDF_NAME} purpose="document" error={shown("degreeFile")} />
        <FileRow doctorId={doctorId} label="Government ID" opt fieldKey="idProof" value={v.idProof} savedValue={initial.idProof} live={e.idProof} field="idProof" onChange={set("idProof")} nameRule={ID_NAME} purpose="idDocument" message="Only PDF, JPG and PNG files are allowed." error={shown("idProof")} />
        <FileRow doctorId={doctorId} label="Malpractice insurance" opt fieldKey="malpracticeInsuranceFile" value={v.malpracticeInsuranceFile} savedValue={initial.malpracticeInsuranceFile} live={e.malpracticeInsuranceFile} field="malpracticeInsuranceFile" onChange={set("malpracticeInsuranceFile")} nameRule={PDF_NAME} purpose="document" error={shown("malpracticeInsuranceFile")} />
      </Card>

      <Card id="adpe-s3" num={3} title="Professional profile" subtitle="Specialty, qualification and bio">
        <Fld id="adpe-sp" label="Primary specialty" error={shown("specialization")}>
          <Select id="adpe-sp" value={v.specialization} onChange={set("specialization")} invalid={shown("specialization")}>
            <option value="">Select…</option>
            {specialtyOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          {v.specialization === "Other" && <input className="adpe-in adpe-gap" aria-label="Custom specialty" placeholder="Name the specialty" value={v.customSpecialty} onChange={(ev) => set("customSpecialty")(ev.target.value)} />}
        </Fld>
        <Fld id="adpe-sub" label="Sub-specialization" error={shown("subSpecialization")}><Text id="adpe-sub" value={v.subSpecialization} onChange={set("subSpecialization")} invalid={shown("subSpecialization")} /></Fld>
        <Fld id="adpe-q" label="Qualification" error={shown("qualification")}>
          <Select id="adpe-q" value={v.qualification} onChange={set("qualification")}><option value="">Select…</option>{qualificationOptions.map((q) => <option key={q} value={q}>{q}</option>)}</Select>
        </Fld>
        <Fld id="adpe-exp" label="Years of experience" error={shown("experience")}><Text id="adpe-exp" value={v.experience} onChange={(val) => set("experience")(val.replace(/\D/g, ""))} invalid={shown("experience")} inputMode="numeric" maxLength={2} /></Fld>
        <Fld id="adpe-bio" label="Professional bio" full error={shown("aboutDoctor")} hint={<span className="adpe-count">{v.aboutDoctor.length} / {LIMITS.aboutDoctor}</span>}>
          <textarea id="adpe-bio" className="adpe-in adpe-ta" value={v.aboutDoctor} maxLength={LIMITS.aboutDoctor} onChange={(ev) => set("aboutDoctor")(ev.target.value)} aria-invalid={shown("aboutDoctor") ? "true" : undefined} />
        </Fld>
        {v1 && (
          <>
            <Sub>Clinic · from the old form</Sub>
            <Fld id="adpe-cn" label="Clinic name" opt error={shown("clinicName")}><Text id="adpe-cn" value={v.clinicName} onChange={set("clinicName")} invalid={shown("clinicName")} maxLength={100} /></Fld>
            <Fld id="adpe-ca" label="Clinic address" opt span={2} error={shown("clinicAddress")}><Text id="adpe-ca" value={v.clinicAddress} onChange={set("clinicAddress")} invalid={shown("clinicAddress")} maxLength={300} /></Fld>
          </>
        )}
      </Card>

      <Card id="adpe-s4" num={4} title="Availability & consultation fees" subtitle="Schedule and pricing">
        <Sub>Schedule</Sub>
        <Fld id="adpe-tz" label="Timezone" span={2} error={shown("timezone")} hint="Type to search: city, country or IST/EST">
          <TimezoneSelect id="adpe-tz" value={v.timezone} onChange={set("timezone")} className="adpe-in" />
        </Fld>
        <Fld label="Available days" full error={shown("availableDaysText")} hint={v.availableDaysText && !parseDays(v.availableDaysText) ? `Saved as "${v.availableDaysText}": choose days to replace it` : undefined}>
          <DayChips value={v.availableDaysText} onChange={set("availableDaysText")} invalid={shown("availableDaysText")} />
        </Fld>
        <Fld label="Available hours" span={2} error={shown("availableHoursText")} hint={v.availableHoursText && !parseHours(v.availableHoursText) ? `Saved as "${v.availableHoursText}": choose a start and end to replace it` : undefined}>
          <HourBoxes value={v.availableHoursText} onChange={set("availableHoursText")} invalid={shown("availableHoursText")} />
        </Fld>
        <Sub>Fees</Sub>
        <Fld id="adpe-fv" label="Video consultation fee" error={shown("consultantFees") || shown("feeCurrency")}>
          <div className="adpe-money"><span aria-hidden="true">{symbol(v.feeCurrency)}</span><Text id="adpe-fv" value={v.consultantFees} onChange={set("consultantFees")} invalid={shown("consultantFees")} inputMode="decimal" placeholder="Not offered" /></div>
          <Select id="adpe-cur" label="Video consultation currency" value={v.feeCurrency} onChange={set("feeCurrency")} invalid={shown("feeCurrency")}>
            {[...new Set([...FEE_CURRENCIES, v.feeCurrency].filter(Boolean))].map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Fld>
        <Fld id="adpe-fh" label="House call fee" error={shown("houseCallFee") || shown("houseCallCurrency")}>
          <div className="adpe-money"><span aria-hidden="true">{symbol(v.houseCallCurrency || v.feeCurrency)}</span><Text id="adpe-fh" value={v.houseCallFee} onChange={set("houseCallFee")} invalid={shown("houseCallFee")} inputMode="decimal" placeholder="Not offered" /></div>
          <Select id="adpe-fhc" label="House call currency" value={v.houseCallCurrency} onChange={set("houseCallCurrency")} invalid={shown("houseCallCurrency")}>
            <option value="">Currency…</option>{[...new Set([...FEE_CURRENCIES, v.houseCallCurrency].filter(Boolean))].map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Fld>
        <Fld id="adpe-fc" label="Clinic visit fee" error={shown("clinicVisitFee") || shown("clinicVisitCurrency")}>
          <div className="adpe-money"><span aria-hidden="true">{symbol(v.clinicVisitCurrency || v.feeCurrency)}</span><Text id="adpe-fc" value={v.clinicVisitFee} onChange={set("clinicVisitFee")} invalid={shown("clinicVisitFee")} inputMode="decimal" placeholder="Not offered" /></div>
          <Select id="adpe-fcc" label="Clinic visit currency" value={v.clinicVisitCurrency} onChange={set("clinicVisitCurrency")} invalid={shown("clinicVisitCurrency")}>
            <option value="">Currency…</option>{[...new Set([...FEE_CURRENCIES, v.clinicVisitCurrency].filter(Boolean))].map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Fld>
      </Card>

      <Card id="adpe-s5" num={5} title="Payout details" subtitle="Where the doctor gets paid">
        <Fld id="adpe-pc" label="Payout country" error={shown("payoutCountry")}>
          <Select id="adpe-pc" value={v.payoutCountry} onChange={set("payoutCountry")} invalid={shown("payoutCountry")}>
            <option value="">Select country…</option>
            {v.payoutCountry && !ALL_COUNTRIES.some((c) => c.isoCode === v.payoutCountry) && <option value={v.payoutCountry}>{countryLabel(v.payoutCountry)}</option>}
            {ALL_COUNTRIES.map((c) => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
          </Select>
        </Fld>
        <Fld id="adpe-ah" label="Account holder name" error={shown("accountHolderName")}><Text id="adpe-ah" value={v.accountHolderName} onChange={set("accountHolderName")} invalid={shown("accountHolderName")} /></Fld>
        <Fld id="adpe-pm" label="Payment method" error={shown("payoutMethod")}>
          <Select id="adpe-pm" value={v.payoutMethod} onChange={set("payoutMethod")} invalid={shown("payoutMethod")}>
            <option value="">Select…</option>{PAYOUT_METHODS.map((m) => <option key={m} value={m}>{PAYOUT_METHOD_LABELS[m]}</option>)}
          </Select>
        </Fld>
        <Fld id="adpe-bn" label="Bank name" error={shown("bankName")}><Text id="adpe-bn" value={v.bankName} onChange={set("bankName")} invalid={shown("bankName")} /></Fld>
        <Fld id="adpe-account" label="Account / payout details" span={2} error={shown("accountNumber")} hint="Only the last four digits are shown. Change asks for the full number again.">
          <AccountField saved={e.accountNumber} value={v.accountNumber} onChange={set("accountNumber")} error={shown("accountNumber")} />
        </Fld>
        {v1 && (
          <>
            <Sub>Other payout details · from the old form</Sub>
            <Fld id="adpe-sw" label="SWIFT / BIC" opt error={shown("ifscCode")} hint="8–11 letters and digits"><Text id="adpe-sw" value={v.ifscCode} onChange={set("ifscCode")} invalid={shown("ifscCode")} maxLength={11} /></Fld>
            <Fld id="adpe-pp" label="PayPal ID" opt error={shown("paypalId")}><Text id="adpe-pp" value={v.paypalId} onChange={set("paypalId")} invalid={shown("paypalId")} /></Fld>
          </>
        )}
      </Card>

      <div className="adpe-bar" role="region" aria-label="Save changes">
        <div className="adpe-bar-in">
          <div className="adpe-bar-text" role="status">
            <span className="adpv3-dot" aria-hidden="true" style={{ background: dirty ? "#e0a100" : "#9aa8bf" }} />
            {dirty ? `${dirty} unsaved change${dirty === 1 ? "" : "s"}` : "No changes yet"}
            {errorCount > 0 && ` · ${errorCount} field${errorCount === 1 ? " needs" : "s need"} fixing`}
          </div>
          {mode === "staged" && <div className="adpe-hint" data-testid="approval-note">Changes need admin approval</div>}
          <div className="adpv3-actions">
            <button type="button" className="adpv3-btn" onClick={cancel} disabled={busy}>{confirmCancel ? `Discard ${dirty} change${dirty === 1 ? "" : "s"}?` : "Cancel"}</button>
            <button type="button" className="adpv3-btn adpe-btn-save" onClick={save} disabled={busy || dirty === 0}>{busy ? "Saving…" : SAVE_TEXT[mode]}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
