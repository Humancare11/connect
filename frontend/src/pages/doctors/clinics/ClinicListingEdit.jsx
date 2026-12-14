import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Country, State } from "country-state-city";
import api from "../../../api";
import { fetchVisitorCountry } from "../../../utils/visitorCountry";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../../../components/PhoneInputField";
import LocationPicker from "../../../components/clinicPin/LocationPicker";
import { CLINIC_LIMITS, CLINIC_TYPES, serviceProblem, validateClinicListing } from "../enrollment/clinicRules";
import { hasStates } from "../enrollment/fieldRules";
import { splitServiceText, stripTo } from "../enrollment/inputFilters";
import {
  countryAndCodeAfterCodePick, countryAndCodeAfterCountryPick, defaultCountryAndCode, emptyClinicForm, formFromListing, payloadFromForm, phoneOptions,
} from "../enrollment/clinicFormModel";
import { ClinicIcon, PageState, StatusChip, Svg } from "./clinicParts";
import { SECTIONS, saveErrorText, statusOf, STATUS } from "./myClinicsModel";

const BACK = "/doctor-dashboard/clinics";
const ALL_COUNTRIES = Country.getAllCountries();
const PHONE_OPTIONS = phoneOptions(PHONE_COUNTRIES);
// Letters, numbers, spaces and . , & ' - (the server rule); anything else is never typed.
const clinicNameChars = (value) => String(value).replace(/[^\p{L}\p{M}\d .,&'’-]/gu, "");
const SECTION_IDS = ["mc-e1", "mc-e2", "mc-e3", "mc-e4"];
// The section of each field, to jump to the first error.
const FIELD_ID = (key) => `mc-f-${key}`;

function Fld({ field, label, req, opt, full, span, error, hint, children }) {
  return (
    <div className={`adpe-fld${span === 2 ? " adpv3-span2" : ""}${full ? " adpv3-full" : ""}${error ? " adpe-fld--err" : ""}`} id={FIELD_ID(field)}>
      <label htmlFor={`mc-${field}`}>
        {label}
        {req && <> <span className="adpv3-rq">*</span></>}
        {opt && <> <span className="adpv3-op">optional</span></>}
      </label>
      {children}
      {hint && <div className="adpe-hint">{hint}</div>}
      {error && <div className="adpe-err" role="alert">{error}</div>}
    </div>
  );
}
function Card({ n, children }) {
  const optional = n === 4;
  return (
    <section className="adpv3-card" id={SECTION_IDS[n - 1]} aria-labelledby={`${SECTION_IDS[n - 1]}-t`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{n}</div>
        <div className="adpv3-ttl"><h2 id={`${SECTION_IDS[n - 1]}-t`}>{SECTIONS[n - 1][0]}</h2><p>{SECTIONS[n - 1][1]}</p></div>
        <span className={`adpv3-chip ${optional ? "adpv3-chip--grey" : "adpv3-chip--red"}`}>{optional ? "Optional" : "Mandatory"}</span>
      </div>
      <div className="adpv3-cbd"><div className="adpv3-grid">{children}</div></div>
    </section>
  );
}

// Edit one listing, or (no id) list a new clinic. Nothing is saved until the doctor presses Save changes: no autosave, no drafts.
export default function ClinicListingEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyClinicForm);
  const [initialJson, setInitialJson] = useState(() => JSON.stringify(emptyClinicForm()));
  const [listing, setListing] = useState(null); // the saved listing being edited (for the status and name)
  const [loadState, setLoadState] = useState(isNew ? "ready" : "loading");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [duplicateOf, setDuplicateOf] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [serviceText, setServiceText] = useState("");
  const [section, setSection] = useState(0);
  const formRef = useRef(form);
  formRef.current = form;
  const sending = useRef(false);
  const serviceInput = useRef(null);
  const phoneByHand = useRef(false);
  const countryByHand = useRef(false);

  // Edit: the saved listing opens in the form. A later, older record is mapped as well as it can be.
  useEffect(() => {
    if (isNew) return undefined;
    let active = true;
    setLoadState("loading");
    api
      .get(`/api/doctor/clinic-listing/${id}`)
      .then((res) => {
        if (!active) return;
        const saved = res.data?.listing;
        if (!saved) { setLoadState("missing"); return; }
        const next = formFromListing(saved, PHONE_OPTIONS);
        formRef.current = next;
        setForm(next);
        setInitialJson(JSON.stringify(next));
        setListing(saved);
        phoneByHand.current = true;
        countryByHand.current = true;
        setLoadState("ready");
      })
      .catch((err) => { if (active) setLoadState(err.response?.status === 404 ? "missing" : "error"); });
    return () => { active = false; };
  }, [id, isNew]);

  // A new listing starts on the visitor's own country; anything the doctor chose in the meantime wins.
  useEffect(() => {
    if (!isNew) return undefined;
    let active = true;
    fetchVisitorCountry().then((iso) => {
      if (!active || !iso) return;
      setForm((current) => {
        const next = defaultCountryAndCode(current, iso, ALL_COUNTRIES, PHONE_OPTIONS, { countryByHand: countryByHand.current, phoneByHand: phoneByHand.current });
        if (!next) return current;
        const merged = { ...current, ...next };
        formRef.current = merged;
        setInitialJson(JSON.stringify(merged)); // the default itself is not a change
        return merged;
      });
    });
    return () => { active = false; };
  }, [isNew]);

  const dirty = isNew || JSON.stringify(form) !== initialJson;
  const badServices = useMemo(() => form.serviceList.filter((s) => serviceProblem(s)), [form.serviceList]);

  const update = (changes) => {
    const next = { ...formRef.current, ...changes };
    formRef.current = next;
    setForm(next);
    setMessage(null);
    setDuplicateOf("");
    setConfirmCancel(false);
    setErrors((current) => {
      const copy = { ...current };
      for (const key of Object.keys(changes)) delete copy[key];
      if ("phoneIso" in changes || "phone" in changes) delete copy.phoneCode;
      if ("latitude" in changes) delete copy.pin;
      return copy;
    });
  };
  const setText = (key, filter) => (value) => update({ [key]: filter ? filter(value) : value });

  // Shows a field's error when the doctor leaves it, if it has a value.
  const checkField = (key) => () => {
    if (!String(formRef.current[key] ?? "").trim()) return;
    const found = validateClinicListing(payloadFromForm(formRef.current, PHONE_OPTIONS)).errors[key];
    if (found) setErrors((current) => ({ ...current, [key]: found }));
  };

  const phoneOption = PHONE_OPTIONS.find((o) => o.code === form.phoneIso);
  const phoneValue = phoneOption ? `+${phoneOption.dial}${form.phone}` : form.phone;
  const setCountry = (iso) => {
    countryByHand.current = true;
    update(countryAndCodeAfterCountryPick(formRef.current, iso, PHONE_OPTIONS));
  };

  // Services: finished services become chips (a repeat, in any case, is dropped); the rest stays in the box.
  const addChips = (parts, rest = "") => {
    if (parts.length) {
      const have = new Set(formRef.current.serviceList.map((s) => s.toLowerCase()));
      const added = parts.filter((p) => !have.has(p.toLowerCase()) && (have.add(p.toLowerCase()) || true));
      if (added.length) update({ serviceList: [...formRef.current.serviceList, ...added].slice(0, CLINIC_LIMITS.services) });
    }
    setServiceText(rest);
  };
  const addService = () => addChips(splitServiceText(`${serviceText},`, CLINIC_LIMITS.service[1]).chips);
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

  const jump = (index) => {
    setSection(index);
    document.getElementById(SECTION_IDS[index])?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  const focusFirstError = (found) => {
    const order = ["clinicName", "clinicType", "serviceList", "website", "contactPerson", "email", "phone", "phoneCode", "countryIso", "state", "city", "zip", "street", "pin", "additionalInfo"];
    const first = order.find((k) => found[k]);
    if (first) document.getElementById(FIELD_ID(first === "phoneCode" ? "phone" : first))?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  };

  const cancel = () => {
    if (dirty && !isNew && !confirmCancel) { setConfirmCancel(true); return; }
    navigate(isNew ? BACK : `${BACK}/${id}`);
  };

  const save = async () => {
    if (sending.current) return; // a second click while the first is still on its way
    // A service still being typed counts as typed.
    const pending = serviceText.trim() ? splitServiceText(`${serviceText},`, CLINIC_LIMITS.service[1]).chips : [];
    if (pending.length) addChips(pending);
    const current = pending.length ? { ...formRef.current, serviceList: [...formRef.current.serviceList, ...pending.filter((p) => !formRef.current.serviceList.some((s) => s.toLowerCase() === p.toLowerCase()))] } : formRef.current;
    const payload = payloadFromForm(current, PHONE_OPTIONS);
    const found = validateClinicListing(payload).errors;
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ ok: false, text: "Please correct the highlighted fields." });
      focusFirstError(found);
      return;
    }
    sending.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const res = isNew ? await api.post("/api/doctor/clinic-listing", payload) : await api.put(`/api/doctor/clinic-listing/${id}`, payload);
      const savedId = String(res.data?.listing?._id || id || "");
      const text = isNew ? "Thank you. Your clinic listing has been submitted." : "Your clinic listing has been updated.";
      navigate(savedId ? `${BACK}/${savedId}` : BACK, { state: { saved: text } });
      window.scrollTo?.({ top: 0 });
    } catch (err) {
      const data = err.response?.data || {};
      if (err.response?.status === 409) {
        setDuplicateOf(data.existingId || "");
        setMessage({ ok: false, text: data.message || "You have already listed this clinic." });
      } else {
        setErrors(data.errors || {});
        setMessage({ ok: false, text: saveErrorText(err) });
        if (data.errors) focusFirstError(data.errors);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  if (loadState === "loading") return <PageState>Loading the listing…</PageState>;
  if (loadState === "missing") return <PageState>This clinic listing was not found. <Link to={BACK} className="mc-link">Back to My clinics</Link></PageState>;
  if (loadState === "error") return <PageState tone="error">Could not load this listing. Please refresh the page.</PageState>;

  const status = listing ? statusOf(listing) : null;
  const states = form.countryIso ? State.getStatesOfCountry(form.countryIso) : [];
  const errorCount = Object.keys(errors).length;
  const text = (key, label, { req = true, opt, placeholder, maxLength, filter, type = "text", hint, full, span, inputMode, autoComplete } = {}) => (
    <Fld field={key} label={label} req={req && !opt} opt={opt} full={full} span={span} error={errors[key]} hint={hint}>
      <input
        id={`mc-${key}`} className="adpe-in" type={type} value={form[key]} placeholder={placeholder} maxLength={maxLength} inputMode={inputMode} autoComplete={autoComplete}
        aria-invalid={errors[key] ? "true" : undefined} onChange={(e) => setText(key, filter)(e.target.value)} onBlur={checkField(key)}
      />
    </Fld>
  );

  return (
    <div className="adpv adpv3 adpe" data-testid="clinic-listing-edit" data-mode={isNew ? "new" : "edit"}>
      <div className="adpv3-top">
        <div className="adpv3-crumb">
          <Link to={BACK} className="mc-link">My clinics</Link><span className="adpv3-sep">/</span>
          {!isNew && <><Link to={`${BACK}/${id}`} className="mc-link">{listing?.clinicName}</Link><span className="adpv3-sep">/</span></>}
          <strong>{isNew ? "List a clinic" : "Edit"}</strong>
        </div>
      </div>
      {message && (
        <div className={message.ok ? "adpv3-card mc-notice" : "adpe-banner"} role="alert">
          {message.text}
          {duplicateOf && <>{" "}<Link to={`${BACK}/${duplicateOf}/edit`} className="mc-link" data-testid="edit-existing">Edit your existing listing</Link></>}
        </div>
      )}
      <header className="adpv3-hero adpe-hero">
        <div className="adpe-hero-top">
          <div className="adpe-avatar" aria-hidden="true"><ClinicIcon size={32} /></div>
          <div className="adpv3-hero-main">
            {status && <div className="adpv3-chips"><StatusChip status={status} /></div>}
            <h1>{isNew ? "List a clinic" : "Edit clinic listing"}</h1>
            {!isNew && <div className="adpv3-sub-line">{listing?.clinicName}</div>}
          </div>
        </div>
        <div className="adpe-note">
          <Svg size={16} stroke="#8a5a00"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></Svg>
          <span data-testid="edit-note">
            {isNew
              ? "One listing per clinic. Saving sends this listing to our team."
              : status ? STATUS[listing.status]?.edit || STATUS.new.edit : ""}
          </span>
        </div>
        <div className="adpe-jumps" role="navigation" aria-label="Jump to a section">
          {SECTIONS.map(([title], i) => (
            <button type="button" key={title} className={`adpe-jump${section === i ? " on" : ""}`} onClick={() => jump(i)}>{title}</button>
          ))}
        </div>
      </header>

      <Card n={1}>
        {text("clinicName", "Clinic / facility name", { placeholder: "e.g. Sunrise Family Clinic", maxLength: CLINIC_LIMITS.clinicName[1], filter: clinicNameChars, hint: "Letters, numbers, spaces and . , & ' - only" })}
        <Fld field="clinicType" label="Clinic type" req error={errors.clinicType}>
          <select id="mc-clinicType" className="adpe-in adpe-sel" value={form.clinicType} aria-invalid={errors.clinicType ? "true" : undefined} onChange={(e) => update({ clinicType: e.target.value })}>
            <option value="">Select type</option>
            {CLINIC_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Fld>
        {text("website", "Website", { req: false, opt: true, placeholder: "https://", type: "url", maxLength: CLINIC_LIMITS.website })}
        <Fld field="serviceList" label="Specialties and services" req full error={errors.serviceList} hint="Type a service and press Enter. Letters and spaces only; numbers and symbols are not typed.">
          <div className="adpe-in adpe-multi mc-add" onClick={(e) => { if (!e.target.closest("button, input")) serviceInput.current?.focus(); }} aria-invalid={errors.serviceList ? "true" : undefined}>
            {form.serviceList.map((s) => {
              const problem = serviceProblem(s);
              return (
                <span className={`adpe-tok${problem ? " mc-tok--bad" : ""}`} key={s} title={problem || undefined} data-bad={problem ? "true" : undefined}>
                  {s}
                  <button type="button" className="adpe-tok-x" aria-label={`Remove ${s}`} onClick={() => update({ serviceList: form.serviceList.filter((x) => x !== s) })}>×</button>
                </span>
              );
            })}
            <input
              id="mc-serviceList" ref={serviceInput} className="adpe-add mc-add" aria-label="Add a service" value={serviceText} maxLength={CLINIC_LIMITS.service[1]}
              placeholder={form.serviceList.length ? "Add another" : "Type a service, press Enter"} autoComplete="off"
              onChange={onServiceChange} onPaste={onServicePaste} onKeyDown={onServiceKey} onBlur={addService}
            />
          </div>
          {badServices.length > 0 && (
            <div className="mc-bad-note" data-testid="bad-services">
              Marked in red: {badServices.join(", ")}. {serviceProblem(badServices[0])} Remove them and add them again before saving.
            </div>
          )}
        </Fld>
      </Card>

      <Card n={2}>
        {text("contactPerson", "Contact person", { placeholder: "Full name", maxLength: CLINIC_LIMITS.contactPerson[1], filter: (v) => stripTo("letters", v), autoComplete: "off" })}
        {text("email", "Email address", { placeholder: "clinic@example.com", type: "email", maxLength: CLINIC_LIMITS.email, autoComplete: "off" })}
        <Fld field="phone" label="Phone / WhatsApp" req error={errors.phone || errors.phoneCode} hint="Digits only, as per the selected country">
          <div className="adpe-phone" onBlur={checkField("phone")}>
            <PhoneInputField
              value={phoneValue}
              defaultCountry={form.phoneIso || "US"}
              forceCountryCode={form.phoneIso || undefined}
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
        </Fld>
      </Card>

      <Card n={3}>
        <Fld field="countryIso" label="Country" req error={errors.countryIso}>
          <select id="mc-countryIso" className="adpe-in adpe-sel" value={form.countryIso} aria-invalid={errors.countryIso ? "true" : undefined} onChange={(e) => setCountry(e.target.value)}>
            <option value="">Select country…</option>
            {ALL_COUNTRIES.map((c) => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
          </select>
        </Fld>
        {hasStates(form.countryIso) && (
          <Fld field="state" label="State / Province" req error={errors.state}>
            <select id="mc-state" className="adpe-in adpe-sel" value={form.state} aria-invalid={errors.state ? "true" : undefined} onChange={(e) => update({ state: e.target.value })}>
              <option value="">Select state / province…</option>
              {form.state && !states.some((s) => s.isoCode === form.state) && <option value={form.state}>{form.state}</option>}
              {states.map((s) => <option key={s.isoCode} value={s.isoCode}>{s.name}</option>)}
            </select>
          </Fld>
        )}
        {text("city", "City", { placeholder: "City", maxLength: 25 })}
        {text("zip", "ZIP / Postal code", { placeholder: "ZIP or postal code", maxLength: 10 })}
        {text("street", "Street address", { placeholder: "Building, street, area", maxLength: 200, full: true })}
        <div className="adpv3-full" id={FIELD_ID("pin")}><LocationPicker form={form} onChange={update} error={errors.pin} /></div>
      </Card>

      <Card n={4}>
        <Fld field="additionalInfo" label="Notes" opt full error={errors.additionalInfo} hint={<span className="adpe-count">{[...form.additionalInfo].length} / {CLINIC_LIMITS.additionalInfo}</span>}>
          <textarea
            id="mc-additionalInfo" className="adpe-in adpe-ta" value={form.additionalInfo} maxLength={CLINIC_LIMITS.additionalInfo}
            placeholder="e.g. Open Mon–Sat 9:00–19:00. Referrals by phone or WhatsApp." aria-invalid={errors.additionalInfo ? "true" : undefined}
            onChange={(e) => update({ additionalInfo: e.target.value })}
          />
        </Fld>
      </Card>

      <div className="adpe-bar" role="region" aria-label="Save changes">
        <div className="adpe-bar-in">
          <div className="adpe-bar-text" role="status">
            <span className="adpv3-dot" aria-hidden="true" style={{ background: dirty ? "#e0a100" : "#9aa8bf" }} />
            {errorCount > 0 ? `${errorCount} field${errorCount === 1 ? " needs" : "s need"} fixing` : "Changes are saved only when you press Save changes."}
          </div>
          <div className="adpv3-actions">
            <button type="button" className="adpv3-btn" onClick={cancel} disabled={busy}>{confirmCancel ? "Discard changes?" : "Cancel"}</button>
            <button type="button" className="adpv3-btn adpe-btn-save" onClick={save} disabled={busy || !dirty}>{busy ? "Saving…" : "Save changes"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
