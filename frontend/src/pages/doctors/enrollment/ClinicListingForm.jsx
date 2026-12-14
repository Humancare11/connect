import { useEffect, useRef, useState } from "react";
import { Country, State } from "country-state-city";
import api from "../../../api";
import { fetchVisitorCountry } from "../../../utils/visitorCountry";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../../../components/PhoneInputField";
import LocationPicker from "../../../components/clinicPin/LocationPicker";
import { CLINIC_FAQS } from "./content";
import { CLINIC_LIMITS, CLINIC_TYPES, serviceProblem, validateClinicListing } from "./clinicRules";
import { Field, Req, SearchableSelect } from "./fields";
import { hasStates } from "./fieldRules";
import { ArrowLeftIcon, ArrowRightIcon, InfoIcon } from "./icons";
import { splitServiceText, stripTo } from "./inputFilters";
import { countryAndCodeAfterCodePick, countryAndCodeAfterCountryPick, defaultCountryAndCode, emptyClinicForm, formFromListing, payloadFromForm, phoneOptions } from "./clinicFormModel";

const ALL_COUNTRIES = Country.getAllCountries();
const COUNTRY_OPTIONS = ALL_COUNTRIES.map((c) => ({ value: c.isoCode, label: c.name }));
const PHONE_OPTIONS = phoneOptions(PHONE_COUNTRIES);
const draftKey = (doctorId) => `hc_clinic_draft_v2_${doctorId}`;

const readLocal = (doctorId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey(doctorId)) || "null");
    return saved?.form ? { form: { ...emptyClinicForm(), ...saved.form }, editingId: saved.editingId || "" } : null;
  } catch {
    return null;
  }
};

// Letters, numbers, spaces and . , & ' - (the server rule); anything else is never typed.
const clinicNameChars = (value) => String(value).replace(/[^\p{L}\p{M}\d .,&'’-]/gu, "");

export default function ClinicListingForm({ doctorId, onBack }) {
  const [initial] = useState(() => readLocal(doctorId));
  const [form, setForm] = useState(() => initial?.form || emptyClinicForm());
  // The latest form, readable by a second change made in the same event (the phone picker reports a new
  // code and the number one after the other).
  const formRef = useRef(form);
  formRef.current = form;
  const [editingId, setEditingId] = useState(() => initial?.editingId || "");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [duplicateOf, setDuplicateOf] = useState("");
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState(false);
  const [serviceText, setServiceText] = useState("");
  const serviceInput = useRef(null);
  const sending = useRef(false);
  const phoneByHand = useRef(Boolean(initial?.form?.phone || initial?.form?.phoneIso));
  const countryByHand = useRef(Boolean(initial?.form?.countryIso));

  // Opens the doctor's latest listing for editing, unless there is a local draft.
  useEffect(() => {
    if (initial) return undefined;
    let active = true;
    api
      .get("/api/doctor/clinic-listing")
      .then((res) => {
        const listing = res.data?.listing;
        if (!active || !listing) return;
        setForm((current) => (current.clinicName || current.contactPerson ? current : formFromListing(listing, PHONE_OPTIONS)));
        setEditingId((current) => current || String(listing._id));
        phoneByHand.current = true;
        countryByHand.current = true;
      })
      .catch(() => {});
    return () => { active = false; };
  }, [initial]);

  // A form with no saved Country or code starts on the visitor's own country (the lookup the wizard uses).
  // Anything saved, loaded or chosen by hand in the meantime wins.
  useEffect(() => {
    let active = true;
    fetchVisitorCountry().then((iso) => {
      if (!active || !iso) return;
      setForm((current) => {
        const next = defaultCountryAndCode(current, iso, ALL_COUNTRIES, PHONE_OPTIONS, { countryByHand: countryByHand.current, phoneByHand: phoneByHand.current });
        return next ? { ...current, ...next } : current;
      });
    });
    return () => { active = false; };
  }, []);

  const keep = (nextForm, nextId = editingId) => {
    try {
      localStorage.setItem(draftKey(doctorId), JSON.stringify({ form: nextForm, editingId: nextId }));
      setKept(true);
    } catch {
      setKept(false);
    }
  };
  const update = (changes) => {
    const next = { ...formRef.current, ...changes };
    formRef.current = next;
    setForm(next);
    setMessage(null);
    setDuplicateOf("");
    setErrors((current) => {
      const copy = { ...current };
      for (const key of Object.keys(changes)) delete copy[key === "serviceList" ? "serviceList" : key];
      if ("latitude" in changes) delete copy.pin;
      return copy;
    });
    keep(next);
  };
  const setText = (key, filter) => (e) => update({ [key]: filter ? filter(e.target.value) : e.target.value });

  // Shows a field's error when the doctor leaves it, if it has a value.
  const checkField = (key) => () => {
    if (!String(form[key] ?? "").trim()) return;
    const found = validateClinicListing(payloadFromForm(form, PHONE_OPTIONS)).errors[key];
    if (found) setErrors((current) => ({ ...current, [key]: found }));
  };

  // What the picker shows: the chosen code with the digits (a form with no code yet shows the digits alone).
  const phoneOption = PHONE_OPTIONS.find((o) => o.code === form.phoneIso);
  const phoneValue = phoneOption ? `+${phoneOption.dial}${form.phone}` : form.phone;

  const setCountry = (iso) => {
    countryByHand.current = true;
    update(countryAndCodeAfterCountryPick(formRef.current, iso, PHONE_OPTIONS));
  };

  // Finished services become chips (a repeat, in any case, is dropped); `rest` stays in the box.
  const addChips = (parts, rest = "") => {
    if (parts.length) {
      const have = new Set(formRef.current.serviceList.map((s) => s.toLowerCase()));
      const added = parts.filter((p) => !have.has(p.toLowerCase()) && (have.add(p.toLowerCase()) || true));
      if (added.length) update({ serviceList: [...formRef.current.serviceList, ...added].slice(0, CLINIC_LIMITS.services) });
    }
    setServiceText(rest);
  };
  const addService = () => {
    const { chips } = splitServiceText(`${serviceText},`, CLINIC_LIMITS.service[1]);
    addChips(chips);
  };
  // Typing: only letters and spaces stay; a comma (a phone keyboard may not send it as a key) ends a service.
  const onServiceChange = (e) => {
    const { chips, rest } = splitServiceText(e.target.value, CLINIC_LIMITS.service[1]);
    addChips(chips, rest);
  };
  const onServicePaste = (e) => {
    e.preventDefault();
    const { selectionStart, selectionEnd } = e.target;
    const from = Number.isInteger(selectionStart) ? selectionStart : serviceText.length;
    const to = Number.isInteger(selectionEnd) ? selectionEnd : from;
    const { chips, rest } = splitServiceText(serviceText.slice(0, from) + e.clipboardData.getData("text") + serviceText.slice(to), CLINIC_LIMITS.service[1]);
    addChips(chips, rest);
  };
  const onServiceKey = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addService();
    } else if (e.key === "Backspace" && !serviceText && form.serviceList.length) {
      update({ serviceList: form.serviceList.slice(0, -1) });
    }
  };

  const saveDraft = () => {
    keep(form);
    setMessage({ ok: true, text: "Draft saved on this device. Submit the listing to send it to us." });
  };

  const startNew = () => {
    const next = emptyClinicForm();
    setForm(next);
    setEditingId("");
    setErrors({});
    setDuplicateOf("");
    setMessage(null);
    phoneByHand.current = false;
    countryByHand.current = false;
    keep(next, "");
  };

  const openExisting = async (id) => {
    try {
      const res = await api.get(`/api/doctor/clinic-listing/${id}`);
      const next = formFromListing(res.data.listing, PHONE_OPTIONS);
      setForm(next);
      setEditingId(String(id));
      setErrors({});
      setDuplicateOf("");
      phoneByHand.current = true;
      countryByHand.current = true;
      keep(next, String(id));
      setMessage({ ok: true, text: "Your existing listing is open. Make your changes and save them." });
    } catch {
      setMessage({ ok: false, text: "Could not open your existing listing. Please try again." });
    }
  };

  const submit = async () => {
    if (sending.current) return; // a second click while the first is still on its way
    const payload = payloadFromForm(form, PHONE_OPTIONS);
    const found = validateClinicListing(payload).errors;
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ ok: false, text: "Please correct the highlighted fields." });
      return;
    }
    sending.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const res = editingId
        ? await api.put(`/api/doctor/clinic-listing/${editingId}`, payload)
        : await api.post("/api/doctor/clinic-listing", payload);
      const listing = res.data?.listing;
      // From now on this form edits the listing it sent: pressing again can never create a second one.
      const id = listing?._id ? String(listing._id) : editingId;
      setEditingId(id);
      try { localStorage.removeItem(draftKey(doctorId)); } catch { /* storage unavailable */ }
      setKept(false);
      setMessage({ ok: true, text: editingId ? "Your clinic listing has been updated." : "Thank you. Your clinic listing has been submitted." });
    } catch (err) {
      const data = err.response?.data || {};
      if (err.response?.status === 409) {
        setDuplicateOf(data.existingId || "");
        setMessage({ ok: false, text: data.message || "You have already listed this clinic." });
      } else {
        setErrors(data.errors || {});
        setMessage({ ok: false, text: data.message || "Could not submit the listing. Please try again." });
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const states = form.countryIso ? State.getStatesOfCountry(form.countryIso) : [];
  const needsState = hasStates(form.countryIso);
  const text = (key, label, { required = true, placeholder, maxLength, filter, type = "text", hint, wide, inputMode, autoComplete } = {}) => (
    <Field label={<>{label} {required && <Req />}</>} wide={wide} error={errors[key]} hint={hint}>
      <input
        className="de-control" type={type} value={form[key]} placeholder={placeholder} maxLength={maxLength}
        inputMode={inputMode} autoComplete={autoComplete} aria-invalid={Boolean(errors[key])}
        onChange={setText(key, filter)} onBlur={checkField(key)}
      />
    </Field>
  );

  return (
    <div className="de-formcard de-clinic">
      <h1>List your clinic</h1>
      <div className="de-sub">Share your clinic details so our team can consider it for suitable patient referrals. This is separate from individual doctor registration.</div>
      <div className="de-callout de-mint de-clinic-note">
        <InfoIcon />
        <span>You can submit one listing per clinic. If you already listed this clinic, edit the existing listing instead of submitting again.</span>
      </div>
      {editingId && (
        <div className="de-callout de-flush de-clinic-editing" role="status">
          <span>You are editing your listing <b>{form.clinicName || "(no name)"}</b>.</span>
          <button type="button" className="de-link" onClick={startNew}>List another clinic</button>
        </div>
      )}

      <h2 className="de-clinic-h">Clinic information</h2>
      <div className="de-fields">
        {text("clinicName", "Clinic / facility name", { placeholder: "e.g. Sunrise Family Clinic", maxLength: CLINIC_LIMITS.clinicName[1], filter: clinicNameChars, hint: "Letters, numbers, spaces and . , & ' - only" })}
        <Field label={<>Clinic type <Req /></>} error={errors.clinicType}>
          <select className="de-control" value={form.clinicType} aria-invalid={Boolean(errors.clinicType)} onChange={setText("clinicType")}>
            <option value="">Select type</option>
            {CLINIC_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label={<>Specialties and services <Req /></>} wide group error={errors.serviceList} hint="Type a service and press Enter">
          <div
            className={`de-control de-chipbox de-chipbox-plain${errors.serviceList ? " de-chipbox-error" : ""}`}
            onClick={(e) => { if (!e.target.closest("button, input")) serviceInput.current?.focus(); }}
          >
            {form.serviceList.map((s) => (
              <span className={`de-chip${serviceProblem(s) ? " de-chip-bad" : ""}`} key={s} title={serviceProblem(s) || undefined}>
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => update({ serviceList: form.serviceList.filter((x) => x !== s) })}>×</button>
              </span>
            ))}
            <input
              ref={serviceInput} aria-label="Add a service" value={serviceText} maxLength={CLINIC_LIMITS.service[1]}
              placeholder={form.serviceList.length ? "Add another" : "Type a service, press Enter"}
              onChange={onServiceChange} onPaste={onServicePaste} onKeyDown={onServiceKey} onBlur={addService}
            />
          </div>
        </Field>
        {text("website", "Website (optional)", { required: false, placeholder: "https://", type: "url", maxLength: CLINIC_LIMITS.website })}
      </div>

      <h2 className="de-clinic-h">Contact</h2>
      <div className="de-fields">
        {text("contactPerson", "Contact person", { placeholder: "Full name", maxLength: CLINIC_LIMITS.contactPerson[1], filter: (v) => stripTo("letters", v), autoComplete: "off" })}
        {text("email", "Email address", { placeholder: "clinic@example.com", type: "email", maxLength: CLINIC_LIMITS.email, autoComplete: "off" })}
        <Field label={<>Phone / WhatsApp <Req /></>} group error={errors.phone || errors.phoneCode} hint="Digits only, as per the selected country">
          <div onBlur={checkField("phone")}>
            {/* Mounted again when a saved listing is opened: the picker, updated in place, reports the new code with the
                old (empty) number and wipes the phone. */}
            <PhoneInputField
              key={editingId || "new"}
              value={phoneValue}
              defaultCountry={form.phoneIso || "US"}
              forceCountryCode={form.phoneIso || undefined}
              dropdownClassName="de-pif-drop"
              placeholder="Phone number"
              showCountryNameInDropdown
              maxLength={14}
              inputName="hcc-clinic-phone"
              onCountryChange={(meta) => {
                // The doctor chose the code: the Country follows it (a code whose country the list lacks leaves it).
                if (!meta.byUser) return;
                phoneByHand.current = true;
                update(countryAndCodeAfterCodePick(formRef.current, meta.code, ALL_COUNTRIES));
              }}
              onChange={(full, meta) => {
                const digits = String(full || "").replace(/\D/g, "");
                const dial = String(meta?.dial || "");
                const phone = (dial && digits.startsWith(dial) ? digits.slice(dial.length) : digits).slice(0, 14);
                const changes = {};
                if (phone !== formRef.current.phone) changes.phone = phone;
                // A typed number always has the code shown beside it.
                if (meta?.code && phone && !formRef.current.phoneIso) changes.phoneIso = meta.code;
                if (Object.keys(changes).length) update(changes);
              }}
            />
          </div>
        </Field>
      </div>

      <h2 className="de-clinic-h">Location</h2>
      <div className="de-fields">
        <Field label={<>Country <Req /></>} group error={errors.countryIso}>
          <SearchableSelect
            name="hcc-clinic-country" options={COUNTRY_OPTIONS} value={form.countryIso} onChange={setCountry}
            placeholder="Select country" searchPlaceholder="Search country" invalid={Boolean(errors.countryIso)}
          />
        </Field>
        {needsState && (
          <Field label={<>State / Province <Req /></>} error={errors.state}>
            <select className="de-control" value={form.state} aria-invalid={Boolean(errors.state)} onChange={setText("state")}>
              <option value="">Select state / province</option>
              {states.map((s) => <option key={s.isoCode} value={s.isoCode}>{s.name}</option>)}
              {form.state && !states.some((s) => s.isoCode === form.state) && <option value={form.state}>{form.state}</option>}
            </select>
          </Field>
        )}
        {text("city", "City", { placeholder: "City", maxLength: 25 })}
        {text("zip", "ZIP / Postal code", { placeholder: "ZIP or postal code", maxLength: 10 })}
        {text("street", "Street address", { placeholder: "Building, street, area", maxLength: 200, wide: true })}
      </div>
      <LocationPicker form={form} onChange={update} error={errors.pin} />

      <h2 className="de-clinic-h">Additional information</h2>
      <Field label="Hours, referral process, languages (optional)" wide error={errors.additionalInfo} hint={`${[...form.additionalInfo].length} / ${CLINIC_LIMITS.additionalInfo}`}>
        <textarea
          className="de-control de-textarea" value={form.additionalInfo} maxLength={CLINIC_LIMITS.additionalInfo}
          placeholder="e.g. Open Mon–Sat 9:00–19:00. Referrals by phone or WhatsApp." onChange={setText("additionalInfo")}
        />
      </Field>

      {message && (
        <div className={message.ok ? "de-notice" : "de-notice de-notice-error"} role="status">
          {message.text}
          {duplicateOf && (
            <>{" "}<button type="button" className="de-link de-link-strong" onClick={() => openExisting(duplicateOf)}>Edit your existing listing</button></>
          )}
        </div>
      )}
      <div className="de-hint" aria-live="polite">{kept ? "Draft saved on this device." : ""}</div>
      <div className="de-footbuttons">
        <button type="button" className="de-button" onClick={onBack}><ArrowLeftIcon /> Back<span className="de-long"> to doctor registration</span></button>
        <button type="button" className="de-button" onClick={saveDraft}>Save draft</button>
        <button type="button" className="de-button de-blue" onClick={submit} disabled={busy} aria-busy={busy}>
          {busy ? "Sending…" : editingId ? <>Save<span className="de-long"> changes</span> <ArrowRightIcon /></> : <>Submit<span className="de-long"> clinic listing</span> <ArrowRightIcon /></>}
        </button>
      </div>

      <div className="de-divider" />
      <h3>Frequently asked questions</h3>
      {CLINIC_FAQS.map(([q, a]) => (
        <details key={q} className="de-faq">
          <summary>{q}</summary>
          <div className="de-answer">{a}</div>
        </details>
      ))}
    </div>
  );
}
