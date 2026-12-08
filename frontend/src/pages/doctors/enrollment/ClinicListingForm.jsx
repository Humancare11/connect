import { useEffect, useState } from "react";
import api from "../../../api";
import { CLINIC_FAQS, CLINIC_TYPES } from "./content";
import { Field } from "./fields";
import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

const EMPTY = {
  clinicName: "", contactPerson: "", email: "", phone: "", country: "", city: "",
  address: "", website: "", clinicType: "", services: "", additionalInfo: "",
};
const REQUIRED = ["clinicName", "contactPerson", "email", "phone", "country", "city", "address", "services"];
const LONG = new Set(["address", "services", "additionalInfo"]);
const draftKey = (doctorId) => `hc_clinic_draft_${doctorId}`;
const pickFields = (source) => Object.fromEntries(Object.keys(EMPTY).map((k) => [k, source?.[k] || ""]));

const readLocal = (doctorId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey(doctorId)) || "null");
    return saved ? pickFields(saved) : null;
  } catch {
    return null;
  }
};

export default function ClinicListingForm({ doctorId, onBack }) {
  const [form, setForm] = useState(() => readLocal(doctorId) || EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState(false);

  // Prefill from the latest submitted listing, unless there is a local draft or typing has started.
  useEffect(() => {
    if (readLocal(doctorId)) return undefined;
    let active = true;
    api
      .get("/api/doctor/clinic-listing")
      .then((res) => {
        if (!active || !res.data?.listing) return;
        setForm((current) => (Object.values(current).some(Boolean) ? current : pickFields(res.data.listing)));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [doctorId]);

  // Every change is kept in this browser until the listing is submitted.
  const set = (key) => (e) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    setMessage(null);
    try {
      localStorage.setItem(draftKey(doctorId), JSON.stringify(next));
      setKept(true);
    } catch {
      setKept(false);
    }
  };

  const saveDraft = () => {
    try {
      localStorage.setItem(draftKey(doctorId), JSON.stringify(form));
      setMessage({ ok: true, text: "Draft saved on this device. Submit the listing to send it to us." });
    } catch {
      setMessage({ ok: false, text: "The draft could not be saved on this device." });
    }
  };

  const submit = async () => {
    const missing = Object.fromEntries(REQUIRED.filter((k) => !form[k].trim()).map((k) => [k, "This field is required"]));
    setErrors(missing);
    if (Object.keys(missing).length) {
      setMessage({ ok: false, text: "Please complete the required fields." });
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/doctor/clinic-listing", form);
      try { localStorage.removeItem(draftKey(doctorId)); } catch { /* storage unavailable */ }
      setKept(false);
      setMessage({ ok: true, text: "Thank you. Your clinic listing has been submitted." });
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setMessage({ ok: false, text: err.response?.data?.message || "Could not submit the listing. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const input = (key, label, placeholder, { wide, type = "text" } = {}) => (
    <Field label={`${label}${REQUIRED.includes(key) ? " *" : ""}`} wide={wide} error={errors[key]}>
      <input className="de-control" type={type} value={form[key]} placeholder={placeholder} maxLength={LONG.has(key) ? 2000 : 200} onChange={set(key)} />
    </Field>
  );

  return (
    <div className="de-formcard">
      <h1>List Your Clinic</h1>
      <div className="de-sub">Choose this simple listing option if you prefer not to register as an individual doctor on Humancare Connect. Share your clinic details so we can consider your clinic for suitable patient referrals.</div>
      <div className="de-callout de-green">
        <b>Benefits of listing your clinic</b>
        <ul>
          <li>Clinic may be considered for suitable patient referrals.</li>
          <li>Share your services, specialties, location and contact details with our coordination team.</li>
          <li>Keep your clinic independent; this is not individual doctor registration.</li>
          <li>Submit a basic listing enquiry without completing doctor credential onboarding.</li>
        </ul>
        <small>Referrals depend on patient needs, service fit and location; listing does not guarantee referrals.</small>
      </div>
      <h3>Clinic information</h3>
      <div className="de-fields">
        {input("clinicName", "Clinic / facility name", "Clinic name")}
        {input("contactPerson", "Contact person", "Name")}
        {input("email", "Email address", "Clinic email", { type: "email" })}
        {input("phone", "Phone / WhatsApp", "Contact number", { type: "tel" })}
        {input("country", "Country", "Country")}
        {input("city", "City", "City")}
        {input("address", "Full clinic address", "Street, area, postal code", { wide: true })}
        {input("website", "Website (optional)", "https://", { type: "url" })}
        <Field label="Clinic type" error={errors.clinicType}>
          <select className="de-control" value={form.clinicType} onChange={set("clinicType")}>
            <option value="">Select type</option>
            {CLINIC_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        {input("services", "Specialties and services", "e.g. GP, ENT, cardiology, imaging, laboratory", { wide: true })}
        {input("additionalInfo", "Additional information", "Hours, referral process, languages, etc.", { wide: true })}
      </div>
      <div className="de-divider" />
      <h3>Frequently asked questions</h3>
      {CLINIC_FAQS.map(([q, a]) => (
        <details key={q} className="de-faq">
          <summary>{q}</summary>
          <div className="de-answer">{a}</div>
        </details>
      ))}
      {message && <div className={message.ok ? "de-notice" : "de-notice de-notice-error"} role="status">{message.text}</div>}
      <div className="de-hint" aria-live="polite">{kept ? "Draft saved on this device." : ""}</div>
      <div className="de-footbuttons">
        <button type="button" className="de-button" onClick={onBack}><ArrowLeftIcon /> Back to doctor registration</button>
        <button type="button" className="de-button" onClick={saveDraft}>Save draft</button>
        <button type="button" className="de-button de-blue" onClick={submit} disabled={busy}>
          {busy ? "Submitting…" : <>Submit clinic listing <ArrowRightIcon /></>}
        </button>
      </div>
    </div>
  );
}
