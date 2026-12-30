import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Country, State } from "country-state-city";
import api, { getUserAuthToken } from "../../api";
import PhoneInputField, { COUNTRIES as PHONE_COUNTRIES } from "../../components/PhoneInputField";
import { useDoctorAuth } from "../../context/DoctorAuthContext";
import ClinicListingForm from "./enrollment/ClinicListingForm";
import SupportModal from "./enrollment/SupportModal";
import {
  CURRENCIES, CLINIC_FAQS, FAQS_BY_STEP, GENDERS, LANGUAGES, LEFT_STEPS, NAV_STEPS,
  OLD_REFERRAL_LABELS, REFERRAL_OPTIONS, SPECIALTIES, SUPPORT_STEPS,
} from "./enrollment/content";
import { DaysPicker, DocumentUpload, Field, HoursPicker, Info, LicenceFiles, MultiSelect, PhotoUpload, Req, SearchableSelect, ServiceFeeRow } from "./enrollment/fields";
import {
  STEP_FORM_KEYS, STEP_NAMES, clearDraft, formErrors, formatErrors, isStepComplete, patchData, readDraft, rejectedKeys,
  requiredErrors, stepData, submitData, toForm, writeDraft,
} from "./enrollment/formModel";
import { canReachStep, executeStepNavigation, validateStep, validationNoticeText } from "./enrollment/navigation";
import { autosaves, createAutosave, tokenNeedsRefresh } from "./enrollment/autosave";
import { documentSaved, fileStatus, licenceSaved } from "./enrollment/uploadStatus";
import {
  ArrowLeftIcon, ArrowRightIcon, BuildingIcon, CalendarIcon, CheckIcon, ClipboardIcon, ClockIcon, CloudIcon, ClubIcon, HomeIcon, InfoIcon, LockIcon, SearchIcon, VideoIcon,
} from "./enrollment/icons";
import { fetchVisitorCountry } from "../../utils/visitorCountry";
import { LIMITS, MESSAGES, PAYOUT_METHODS, PAYOUT_METHOD_LABELS, hasStates, isUsCountry, isValidZip, keepChosenLicences, licenceLabel, licencePlaces, missingLicenceFiles } from "./enrollment/fieldRules";
import TimezoneSelect from "../../components/TimezoneSelect";
import DateField from "../../components/DateField";
import { afterPaste, stripTo } from "./enrollment/inputFilters";
import { countryAfterPhonePick } from "./enrollment/phoneCountrySync";
import { withUploadTokens } from "../../utils/uploadTokens";
import "./DoctorEnrollments.css";

const API_BASE = import.meta.env.VITE_API_URL || "";
const STEP_URL = "/api/doctor/enrollment/step";
// How long after a change a field is saved. Payout fields wait until the doctor leaves them.
const AT_ONCE = new Set([
  "profilePhoto", "medicalLicenseFile", "degreeFile", "gender", "country", "referralSource", "registrationCountry",
  "specialization", "consultationDuration", "feeInputMode", "feeCurrency", "houseCallCurrency", "clinicVisitCurrency", "state",
  "availableDaysText", "availableHoursText", "idProof", "malpracticeInsuranceFile", "timezone", "dob", "licenseExpiryDate", "additionalLicences",
]);
const saveDelay = (key) => {
  if (STEP_FORM_KEYS.payout.includes(key)) return null;
  if (["languagesKnown", "licensedStates", "internationalLicenses"].includes(key)) return 800;
  return AT_ONCE.has(key) ? 0 : 1500;
};
const isDecided = (record) => ["approved", "rejected"].includes(record?.approvalStatus);

// A closing page cannot refresh and retry, so the access token is renewed before it runs out,
// while the doctor is still editing.
let refreshing = null;
let lastRefreshTry = 0;
const keepTokenFresh = () => {
  // At most one try in ten seconds, so a failing refresh is not repeated on every keystroke.
  if (!refreshing && Date.now() - lastRefreshTry > 10_000 && tokenNeedsRefresh(getUserAuthToken("doctor"))) {
    lastRefreshTry = Date.now();
    refreshing = api
      .post("/api/auth/refresh", null, { authRole: "doctor", skipAuthRefresh: true })
      .catch(() => {})
      .finally(() => { refreshing = null; });
  }
  return refreshing || Promise.resolve();
};

// A save that outlives the page.
const sendOnClose = (body, mayRetry = true) => {
  const token = getUserAuthToken("doctor");
  fetch(`${API_BASE}${STEP_URL}`, {
    method: "PATCH",
    keepalive: true,
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-Auth-Role": "doctor", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
    .then((res) => {
      // Only reached if the page is still alive.
      if (res.status === 401 && mayRetry) keepTokenFresh().then(() => sendOnClose(body, false));
    })
    .catch(() => {}); // the local draft brings the change back next time
};

const STEP_STATUS = { saving: "Saving…", saved: "All changes saved", unsaved: "Changes not saved yet", held: "Some fields need correcting", error: "Not saved –" };

const ACCOUNT_PLACEHOLDERS = {
  bank: "Account number or IBAN", paypal: "PayPal email address", upi: "UPI ID, e.g. name@okaxis",
  wise: "Wise email or account number", other: "Account or payout details",
};

const STATUS_STEP = 6;
const CLINIC_STEP = 7;
const ALL_COUNTRIES = Country.getAllCountries();
const COUNTRY_OPTIONS = ALL_COUNTRIES.map((c) => ({ value: c.isoCode, label: c.name }));

const isSubmitted = (record) =>
  Boolean(record?.formCompleted) || ["approved", "rejected"].includes(record?.approvalStatus);

const verificationStatus = (record) => {
  if (record?.approvalStatus === "approved") return "Approved";
  if (record?.approvalStatus === "rejected") return "Rejected";
  return record?.formCompleted ? "Under review" : "Not submitted";
};

// The date `years` before today, as the date input writes it.
const yearsAgo = (years) => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear() - years}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const dialToIso = (dialCode) => {
  const digits = String(dialCode || "").replace(/\D/g, "");
  // Several countries share +1: show the United States.
  if (!digits || digits === "1") return "US";
  return PHONE_COUNTRIES.find((c) => c.dial === digits)?.code || "US";
};

// Keeps a stored value selectable even when it is not one of the offered options.
// Codes are stored; names are shown. Anything that is not a known code stays as it is.
const US_STATES = State.getStatesOfCountry("US");
const codeNames = (rows) => Object.fromEntries(rows.map((r) => [r.isoCode, r.name]));
const US_STATE_NAMES = codeNames(US_STATES);
const COUNTRY_NAMES = codeNames(Country.getAllCountries());
const namesToCodes = (names, rows) => names.map((n) => rows.find((r) => r.name === n)?.isoCode || n);
const codesToNames = (codes, table) => codes.map((c) => table[c] || c);

// Today as YYYY-MM-DD in the doctor's own calendar: the earliest licence expiry date the picker offers.
const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "Your Service Fees": the form keys of each service. Online consultation keeps the original fee fields.
const SERVICES = [
  { tick: "online", id: "online", fee: "feeAmount", currency: "feeCurrency" },
  { tick: "house", id: "house", fee: "houseCallFee", currency: "houseCallCurrency" },
  { tick: "clinic", id: "clinic", fee: "clinicVisitFee", currency: "clinicVisitCurrency" },
];
// How a currency reads in the service fee lists; the value saved stays the code.
const CURRENCY_NAMES = { USD: "USD – US Dollar ($)", EUR: "EUR – Euro (€)", GBP: "GBP – British Pound (£)", INR: "INR – Indian Rupee (₹)", SGD: "SGD – Singapore Dollar (S$)" };
const SERVICE_FEE_KEYS = SERVICES.flatMap(({ fee, currency }) => [fee, currency]);
const withCurrent = (options, current) => (current && !options.includes(current) ? [...options, current] : options);

function CountrySelect({ value, onChange, onBlur, placeholder, autoComplete, name }) {
  return (
    <select className="de-control" name={name} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}>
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
  const [restored] = useState(() => readDraft(doctorId, initialRecord));
  const [form, setForm] = useState(() => ({ ...toForm(initialRecord), ...restored }));
  const [step, setStep] = useState(() => (isSubmitted(initialRecord) ? STATUS_STEP : 1));
  // Which services of "Your Service Fees" are offered: a fee already entered counts as ticked.
  const [serviceTicks, setServiceTicks] = useState({});
  const [saveState, setSaveState] = useState("idle");
  const [resubmitting, setResubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [tab, setTab] = useState("faq");
  const [search, setSearch] = useState("");
  const [supportOpen, setSupportOpen] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState(() => dialToIso(initialRecord?.countryCode));
  // Choosing a Country sets the phone code to match (the typed digits stay), and choosing a phone code
  // sets the Country to match. Only the doctor's own choices do this: saved values are never changed on load.
  const [phoneFollowCountry, setPhoneFollowCountry] = useState("");
  // The country the phone code was just asked to follow; the number is checked once the code has changed.
  const phoneFollowAsked = useRef("");
  const recheckPhone = useRef(false);
  // The country is only looked up for a doctor who has saved neither a number nor a code.
  const [stepsOpen, setStepsOpen] = useState(false);
  // Where the six step circles scroll sideways (small screens), the current one is kept in view.
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector(".de-current");
    if (nav && current && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [step]);
  const [lookupPhoneCountry] = useState(() =>
    (initialRecord?.countryCode || initialRecord?.phoneNumber ? undefined : () => fetchVisitorCountry()));

  const approved = record?.approvalStatus === "approved";
  const rejected = record?.approvalStatus === "rejected";
  const submitted = isSubmitted(record);
  const status = verificationStatus(record);
  const email = doctor?.email || record?.email || "";
  const doctorName = [record?.firstName, record?.surname].filter(Boolean).join(" ") || doctor?.name || "Doctor";
  const initials = doctorName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const done = STEP_NAMES.map((name) => isStepComplete(name, record));
  const doneCount = done.filter(Boolean).length;

  // The latest values, readable by saves that run after the render that started them.
  const formRef = useRef(form);
  const recordRef = useRef(record);
  const busyRef = useRef(false);
  const apply = (changes) => {
    formRef.current = { ...formRef.current, ...changes };
    setForm(formRef.current);
  };
  const updateRecord = (saved) => {
    recordRef.current = saved;
    setRecord(saved);
  };

  const [autosave] = useState(() => {
    const queue = createAutosave({
      canSave: () => autosaves(recordRef.current),
      buildPatch: (name, keys) => patchData(name, keys, formRef.current, recordRef.current),
      send: async (name, data) => {
        let res;
        try {
          res = await api.patch(STEP_URL, { doctorId, step: name, data: withUploadTokens(data) });
        } catch (error) {
          // A refused save says why, instead of failing silently.
          if (error?.response?.status === 400 && error.response.data?.message) setNotice({ ok: false, text: error.response.data.message });
          throw error;
        }
        const saved = res.data?.enrollment;
        if (saved) updateRecord(saved);
        // A licence file the server could not vouch for was left out (the rest was saved): that place asks for it again.
        const refused = res.data?.licenceRefused;
        if (Array.isArray(refused) && refused.length) {
          const gone = (item) => refused.some((place) => place.kind === item.kind && place.name === item.name);
          apply({ additionalLicences: formRef.current.additionalLicences.filter((item) => !gone(item)) });
          setNotice({ ok: false, text: (res.data.licenceNotice || []).join(" ") });
        }
        // An admin may have decided meanwhile: the server then stores nothing.
        return !isDecided(saved);
      },
      rejectedKeys,
      onRejected: (found) => setErrors((current) => ({ ...current, ...formErrors(found) })),
      onChange: () => {
        setSaveState(queue.status());
        writeDraft(doctorId, formRef.current, recordRef.current, queue.pendingKeys());
      },
    });
    return queue;
  });

  // Values restored from the local draft are still unsaved.
  useEffect(() => {
    for (const key of Object.keys(restored)) {
      autosave.touch(key, STEP_NAMES.find((name) => STEP_FORM_KEYS[name].includes(key)), 0);
    }
  }, [autosave, restored]);

  useEffect(() => {
    const onHidden = () => { if (document.visibilityState === "hidden") autosave.flush(); };
    // Renewed as soon as the doctor goes to a field or comes back, before there is anything to lose.
    const onActivity = () => { if (autosaves(recordRef.current)) keepTokenFresh(); };
    const onOnline = () => autosave.retry();
    const onPageHide = () => {
      if (!autosaves(recordRef.current)) return;
      for (const [name, keys] of autosave.unsent()) {
        const patch = patchData(name, keys, formRef.current, recordRef.current);
        if (patch.keys.length) sendOnClose({ doctorId, step: name, data: withUploadTokens(patch.data) });
      }
    };
    // Payout values are not kept in the local draft, so leaving would lose them.
    const onBeforeUnload = (event) => {
      if (!autosave.pendingKeys().some((key) => STEP_FORM_KEYS.payout.includes(key))) return;
      event.preventDefault();
      event.returnValue = "";
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("focus", onActivity);
    document.addEventListener("focusin", onActivity);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("focus", onActivity);
      document.removeEventListener("focusin", onActivity);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      autosave.flush({ all: true }); // leaving the wizard inside the app
    };
  }, [autosave, doctorId]);

  // The default consultation duration is saved as soon as the availability step is reached.
  useEffect(() => {
    if (step === 4 && autosaves(recordRef.current) && !recordRef.current?.consultationDuration && formRef.current.consultationDuration) {
      autosave.touch("consultationDuration", "availability", 0);
    }
  }, [step, autosave]);

  // After the new step has rendered: a scroll started earlier is cut short by the height change.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  const set = (key, value) => {
    apply({ [key]: value });
    if (recordRef.current?.approvalStatus === "rejected" && !resubmitting) setResubmitting(true);
    const current = STEP_NAMES[step - 1];
    const owner = STEP_FORM_KEYS[current]?.includes(key) ? current : STEP_NAMES.find((name) => STEP_FORM_KEYS[name].includes(key));
    if (autosaves(recordRef.current)) keepTokenFresh();
    autosave.touch(key, owner, saveDelay(key));
    setNotice(null);
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };
  // Leaving a typed field shows its format error straight away.
  const checkField = (key) => {
    const name = STEP_NAMES[step - 1];
    if (!name) return;
    const message = formatErrors(name, formRef.current, recordRef.current)[key];
    if (message) setErrors((current) => ({ ...current, [key]: message }));
  };
  const bind = (key) => ({
    className: "de-control", value: form[key], onChange: (e) => set(key, e.target.value),
    onBlur: () => { checkField(key); autosave.blur(key); },
  });
  // A text box that only takes the characters the server accepts: filtered on typing and on paste.
  const filteredBind = (key, kind, max) => ({
    ...bind(key),
    maxLength: max,
    onChange: (e) => set(key, stripTo(kind, e.target.value)),
    onPaste: (e) => {
      e.preventDefault();
      const { selectionStart, selectionEnd } = e.target;
      set(key, afterPaste(kind, formRef.current[key], e.clipboardData.getData("text"), selectionStart, selectionEnd, max));
    },
  });
  const onBusy = (isBusy) => setUploads((n) => n + (isBusy ? 1 : -1));

  // A new country empties the state, and a ZIP that does not fit it. `fromPhone`: the doctor chose the
  // phone code and this Country follows it, so the phone code is not asked to follow back.
  const setCountry = (country, { fromPhone = false } = {}) => {
    if (country === formRef.current.country) return;
    const zip = formRef.current.zip.trim();
    const misfit = Boolean(zip) && Boolean(country) && !isValidZip(zip, country);
    const previous = formRef.current.country;
    set("country", country);
    set("state", "");
    if (fromPhone) {
      // Forgets the last requested code, so that choosing that Country again asks the picker again.
      phoneFollowAsked.current = "";
      setPhoneFollowCountry("");
    } else if (country) {
      phoneFollowAsked.current = country;
      setPhoneFollowCountry(country);
    }
    // The payout country follows until payout details are started.
    const f = formRef.current;
    const payoutUntouched = !f.accountHolderName.trim() && !f.payoutMethod && !f.bankName.trim() && !f.accountNumber.trim();
    if (country && payoutUntouched && (!f.payoutCountry || f.payoutCountry === previous)) apply({ payoutCountry: country });
    if (misfit) {
      set("zip", "");
      setErrors((current) => ({ ...current, zip: MESSAGES.zip }));
    }
  };

  const goStep = (next) => {
    if (next === 5 && !formRef.current.payoutCountry && formRef.current.country) apply({ payoutCountry: formRef.current.country });
    autosave.flush({ all: true });
    setStep(next);
    setSearch("");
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
    // A fee the payload cannot carry must not end in "Saved".
    if (name === "availability") {
      const found = formatErrors(name, formRef.current, recordRef.current);
      if (SERVICE_FEE_KEYS.some((key) => found[key])) {
        setErrors(Object.fromEntries(SERVICE_FEE_KEYS.map((key) => [key, found[key]])));
        setNotice({ ok: false, text: "Please correct the highlighted fields." });
        return false;
      }
    }
    busyRef.current = true;
    setBusy(true);
    try {
      let refusedNotice = null;
      await autosave.run(async () => {
        const data = withUploadTokens(stepData(name, formRef.current));
        const res = await api.patch(STEP_URL, { doctorId, step: name, data, final: true });
        const saved = res.data?.enrollment;
        if (saved) updateRecord(saved);
        const refused = res.data?.licenceRefused;
        if (Array.isArray(refused) && refused.length) {
          const gone = (item) => refused.some((place) => place.kind === item.kind && place.name === item.name);
          apply({ additionalLicences: formRef.current.additionalLicences.filter((item) => !gone(item)) });
          refusedNotice = (res.data.licenceNotice || []).join(" ");
        }
        return isDecided(saved) ? [] : STEP_FORM_KEYS[name];
      });
      if (refusedNotice) {
        setNotice({ ok: false, text: refusedNotice });
        return false;
      }
      setErrors({});
      setNotice({ ok: true, saved: true, text: "Saved" });
      return true;
    } catch (err) {
      setErrors(formErrors(err.response?.data?.errors));
      setNotice({ ok: false, text: err.response?.data?.message || "Could not save. Please check your connection and try again." });
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // A ticked service needs its fee (the currency is asked for by the field rules once a fee is typed).
  const serviceOn = (tick, fee, source = form) => Boolean(serviceTicks[tick]) || String(source[fee] ?? "").trim() !== "";
  const missingServiceFees = (source = formRef.current) => Object.fromEntries(
    SERVICES.filter(({ tick, fee }) => serviceOn(tick, fee, source) && String(source[fee] ?? "").trim() === "").map(({ fee }) => [fee, "Please enter your fee"]),
  );
  const toggleService = ({ tick, fee, currency }) => {
    if (serviceOn(tick, fee)) {
      setServiceTicks((current) => ({ ...current, [tick]: false }));
      if (String(formRef.current[fee] ?? "") !== "") set(fee, "");
      if (String(formRef.current[currency] ?? "") !== "") set(currency, "");
      setErrors((current) => ({ ...current, [fee]: undefined, [currency]: undefined }));
    } else {
      setServiceTicks((current) => ({ ...current, [tick]: true }));
    }
  };

  const getExtraStepErrors = (stepNumber) => (
    STEP_NAMES[stepNumber - 1] === "availability" ? missingServiceFees(formRef.current) : {}
  );

  // Centralized step navigation: validates & saves forward steps, allows backward navigation freely.
  const navigateToStep = async (targetStep) => {
    if (busyRef.current) return false;
    return executeStepNavigation({
      currentStep: step,
      targetStep,
      getForm: () => formRef.current,
      getRecord: () => recordRef.current,
      getExtraErrors: getExtraStepErrors,
      saveStep,
      goStep,
      setErrors,
      setNotice,
    });
  };

  const continueFrom = (number) => navigateToStep(number + 1);

  const mandatoryComplete = ["identity", "licence"].every((name) => Object.keys(requiredErrors(name, form)).length === 0);
  const canSubmit = mandatoryComplete && !approved && (!submitted || (rejected && resubmitting));

  const submit = async () => {
    if (uploads > 0) {
      setNotice({ ok: false, text: "Please wait for the upload to finish." });
      return;
    }
    // Show the first step with a wrong value instead of sending it.
    for (const [index] of STEP_NAMES.entries()) {
      const stepNumber = index + 1;
      const validation = validateStep(stepNumber, formRef.current, recordRef.current, getExtraStepErrors(stepNumber));
      if (!validation.valid) {
        goStep(stepNumber);
        setErrors(validation.errors);
        setNotice({ ok: false, text: validationNoticeText(validation.hasMissing) });
        return;
      }
    }
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      // Waits for a save in progress, so that none can land after the submission.
      let saved;
      await autosave.run(async () => {
        const payload = withUploadTokens(submitData(formRef.current));
        const res = await api.post("/api/doctor/enrollment", { doctorId, onboardingVersion: 2, ...payload });
        saved = res.data?.enrollment;
        if (saved) updateRecord(saved);
        return "all";
      });
      clearDraft(doctorId);
      setResubmitting(false);
      if (saved) onComplete?.(saved);
    } catch (err) {
      const fields = formErrors(err.response?.data?.errors);
      const first = STEP_NAMES.findIndex((name) => Object.keys(stepData(name, formRef.current)).some((key) => fields[key]));
      if (first >= 0) {
        goStep(first + 1);
        setErrors(fields);
      }
      setNotice({ ok: false, text: err.response?.data?.message || "Failed to submit. Please try again." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const noticeBox = notice && (
    <div className={notice.ok ? "de-notice" : "de-notice de-notice-error"} role="status">{notice.saved && <><CheckIcon /> </>}{notice.text}</div>
  );

  // What happens to the doctor's changes, shown above the footer buttons.
  const saveLine = () => {
    if (approved) return "Your profile is approved: changes here are not saved. Use your doctor profile page.";
    if (rejected) return "Changes are not saved automatically: they are sent when you resubmit for verification.";
    // Under review: saved like a draft, straight to the record.
    if (submitted) return `Your application is under review. Your changes are saved automatically.${STEP_STATUS[saveState] ? ` ${STEP_STATUS[saveState]}` : ""}`;
    return STEP_STATUS[saveState] || "";
  };

  // `inline`: the save status sits at the left of the buttons, in one row (step 4).
  const footer = (number, { saveLabel = "Save draft", continueLabel = <>Continue <ArrowRightIcon /></>, inline = false, footerClass = "" } = {}) => {
    const status = (
      <div className="de-hint" aria-live="polite" data-testid="autosave-status">
        {saveLine()}
        {autosaves(record) && saveState === "error" && (
          <>{" "}<button type="button" className="de-link" onClick={() => autosave.retry()}>Retry</button></>
        )}
      </div>
    );
    // Keeping focus in the field stops its blur error from moving the button away mid-click.
    const buttons = (
      <div className={footerClass ? `de-footbuttons ${footerClass}` : "de-footbuttons"} onMouseDown={(e) => e.preventDefault()}>
        {number > 1 && <button type="button" className="de-button" onClick={() => goStep(number - 1)}><ArrowLeftIcon /> Back</button>}
        <button type="button" className="de-button" disabled={busy} onClick={() => saveStep(STEP_NAMES[number - 1])}>{saveLabel}</button>
        <button type="button" className="de-button de-blue" disabled={busy} onClick={() => continueFrom(number)}>{continueLabel}</button>
      </div>
    );
    if (inline) {
      return (
        <>
          {noticeBox}
          <div className="de-footrow">
            <div className="de-savehint">
              <CloudIcon />
              <div>
                <div className="de-hint">Your changes are saved automatically. You can also Save draft and continue later.</div>
                {status}
              </div>
            </div>
            {buttons}
          </div>
        </>
      );
    }
    return <>{noticeBox}{status}{buttons}</>;
  };

  const states = State.getStatesOfCountry(form.country);

  const identity = () => (
    <div className="de-formcard">
      <h1>Personal &amp; Contact Details</h1>
      <div className="de-sub">Enter your details exactly as they appear on your official documents.</div>
      <div className="de-sectionlabel">Profile Photo <Info title="A professional photo helps patients identify you" /></div>
      <PhotoUpload doctorId={doctorId} value={form.profilePhoto} onChange={(v) => set("profilePhoto", v)} onBusy={onBusy} error={errors.profilePhoto} />
      <div className="de-sectionlabel">Name</div>
      <div className="de-fields">
        <Field label="First Name" required info="Use the name on your official documents" error={errors.firstName} group>
          <input {...filteredBind("firstName", "letters", LIMITS.firstName[1])} aria-label="First Name" placeholder="First name" autoComplete="given-name" />
        </Field>
        <Field label="Last Name" required error={errors.surname}>
          <input {...filteredBind("surname", "letters", LIMITS.surname[1])} placeholder="Last name" autoComplete="family-name" />
        </Field>

        <div className="de-wide de-sectionlabel">Contact</div>
        <Field label="Mobile Number" required info="Used for contact and account verification" error={errors.phoneNumber} group>
          <div onBlur={() => { autosave.blur("countryCode"); autosave.blur("phoneNumber"); }}>
            <PhoneInputField
              value={form.countryCode + form.phoneNumber}
              defaultCountry={phoneCountry}
              detectCountry={lookupPhoneCountry}
              forceCountryCode={phoneFollowCountry || undefined}
              dropdownClassName="de-pif-drop"
              placeholder="Mobile number"
              showCountryNameInDropdown
              maxLength={LIMITS.phoneNumber[1]}
              limitIndianNumber
              onCountryChange={(meta) => {
                // The code followed the Country: the number is checked against it straight away.
                if (!meta.byUser && meta.code && meta.code === phoneFollowAsked.current) {
                  phoneFollowAsked.current = "";
                  recheckPhone.current = true;
                }
                setPhoneCountry(meta.code || "US");
                apply({ countryCode: meta.dialCode || formRef.current.countryCode });
                // The doctor chose the code: the Country follows it (a code whose country the list lacks leaves it).
                if (meta.byUser) {
                  const { iso } = countryAfterPhonePick(meta.code, formRef.current.country, ALL_COUNTRIES);
                  if (iso) setCountry(iso, { fromPhone: true });
                }
              }}
              onChange={(full, meta) => {
                const digits = String(full || "").replace(/\D/g, "");
                const dial = String(meta?.dial || "");
                set("countryCode", dial ? `+${dial}` : "");
                set("phoneNumber", dial && digits.startsWith(dial) ? digits.slice(dial.length) : digits);
                if (recheckPhone.current) {
                  recheckPhone.current = false;
                  if (formRef.current.phoneNumber) checkField("phoneNumber");
                }
              }}
            />
          </div>
        </Field>
        <Field label="Email Address" required hint={<><LockIcon /> Verified via OTP — this is your login email.</>}>
          <input className="de-control" type="email" value={email} disabled readOnly />
        </Field>
        <Field label="Gender" error={errors.gender}>
          <select {...bind("gender")}>
            <option value="">Select…</option>
            {withCurrent(GENDERS, form.gender).map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Date of Birth" required error={errors.dob}>
          <DateField
            id="de-dob" label="Date of birth" className="de-control" value={form.dob} openAt="1985-01-01"
            min={yearsAgo(LIMITS.age[1])} max={yearsAgo(LIMITS.age[0])}
            onChange={(v) => set("dob", v)} onBlur={() => { checkField("dob"); autosave.blur("dob"); }}
          />
        </Field>

        <div className="de-wide de-sectionlabel">Location</div>
        <Field label="Country" required info="Country where you currently reside" error={errors.country} wide group>
          <SearchableSelect name="country" options={COUNTRY_OPTIONS} value={form.country} onChange={setCountry} placeholder="Select country…" searchPlaceholder="Search country" invalid={Boolean(errors.country)} />
        </Field>
        {hasStates(form.country) && (
          <Field label="State / Province" required error={errors.state}>
            <SearchableSelect
              name="state"
              options={
                form.state && !states.some((s) => s.isoCode === form.state)
                  ? [{ value: form.state, label: form.state }, ...states.map((s) => ({ value: s.isoCode, label: s.name }))]
                  : states.map((s) => ({ value: s.isoCode, label: s.name }))
              }
              value={form.state}
              onChange={(v) => set("state", v)}
              placeholder="Select state / province…"
              searchPlaceholder="Search state / province"
              invalid={Boolean(errors.state)}
            />
          </Field>
        )}
        <Field label="City" required error={errors.city}>
          <input {...filteredBind("city", "city", LIMITS.city)} placeholder="City" />
        </Field>
        <Field label="ZIP / Postal Code" error={errors.zip}>
          <input {...bind("zip")} maxLength={LIMITS.zip[1]} placeholder="ZIP or postal code" />
        </Field>
        <Field label="Street Address" info="Your residential or contact address" error={errors.address} wide group>
          <input {...bind("address")} maxLength={LIMITS.address} aria-label="Street Address" placeholder="Full street address" />
        </Field>

        <div className="de-wide de-sectionlabel">Languages</div>
        <Field label="Languages Known" error={errors.languagesKnown} group>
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
          <Field label="Please tell us where" error={errors.referralSourceOther} wide>
            <input {...bind("referralSourceOther")} maxLength={100} />
          </Field>
        )}
      </div>
      {footer(1, { saveLabel: "Save", continueLabel: <>Continue<span className="de-long"> to Professional Info</span> <ArrowRightIcon /></> })}
    </div>
  );

  // Licence documents: a document stays only while its state or country is listed.
  const setStates = (v) => {
    const codes = namesToCodes(v, US_STATES);
    set("licensedStates", codes);
    pruneLicences({ licensedStates: codes });
  };
  const setLicenceCountries = (v) => {
    const codes = namesToCodes(v, ALL_COUNTRIES);
    set("internationalLicenses", codes);
    pruneLicences({ internationalLicenses: codes });
  };
  function pruneLicences(changed) {
    const now = formRef.current;
    const kept = keepChosenLicences(now.additionalLicences, { licensedStates: now.licensedStates, internationalLicenses: now.internationalLicenses, ...changed });
    if (kept.length !== now.additionalLicences.length) set("additionalLicences", kept);
  }
  const setLicenceFile = (kind, place, file) => {
    const others = formRef.current.additionalLicences.filter((item) => !(item.kind === kind && item.name === place.name));
    set("additionalLicences", file ? [...others, { kind, name: place.name, file }] : others);
  };
  const licenceRows = (kind) => licencePlaces(
    { registrationCountry: form.registrationCountry, licensedStates: form.licensedStates, internationalLicenses: form.internationalLicenses },
    { anyCountry: false },
  ).filter((place) => place.kind === kind).map((place) => ({ ...place, label: licenceLabel(kind, place.name), title: licenceLabel(kind, place.name).replace(/^Licence for /, "") }));
  const licenceMissing = missingLicenceFiles(form);
  // Whether an uploaded file has been stored by the step save yet (see uploadStatus.js).
  const stateOf = (field, file, saved) => fileStatus({ file, saved, record, saveState, waiting: autosave.pendingKeys().includes(field) });
  const licenceState = (kind, place, file) => stateOf("additionalLicences", file, licenceSaved(record, kind, place.name, file));
  const docProps = (field) => ({ state: stateOf(field, form[field], documentSaved(record, field, form[field])), onRetry: () => autosave.retry() });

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
          <SearchableSelect
            name="registrationCountry"
            options={
              form.registrationCountry && !COUNTRY_OPTIONS.some((c) => c.value === form.registrationCountry)
                ? [{ value: form.registrationCountry, label: form.registrationCountry }, ...COUNTRY_OPTIONS]
                : COUNTRY_OPTIONS
            }
            value={form.registrationCountry}
            onChange={(v) => set("registrationCountry", v)}
            placeholder="Select country"
            searchPlaceholder="Search country"
            invalid={Boolean(errors.registrationCountry)}
          />
        </Field>
        <Field label="Medical council / authority *" error={errors.medicalCouncilName}>
          <input {...filteredBind("medicalCouncilName", "council", LIMITS.medicalCouncilName[1])} placeholder="Regulatory authority" />
        </Field>
        <Field label="Registration number *" error={errors.medicalRegistrationNumber}>
          <input {...bind("medicalRegistrationNumber")} placeholder="Licence / registration number" />
        </Field>
        <Field label="Expiry date (if applicable)" error={errors.licenseExpiryDate}>
          <DateField
            id="de-licence-expiry" label="Licence expiry date" className="de-control" value={form.licenseExpiryDate} min={todayLocal()}
            onChange={(v) => set("licenseExpiryDate", v)} onBlur={() => { checkField("licenseExpiryDate"); autosave.blur("licenseExpiryDate"); }}
          />
        </Field>
        {isUsCountry(form.registrationCountry) && (
          <Field label="NPI number *" error={errors.npiNumber} hint="Your 10-digit US National Provider Identifier.">
            <input {...filteredBind("npiNumber", "digits", 10)} inputMode="numeric" pattern="[0-9]*" maxLength={10} placeholder="10 digits" />
          </Field>
        )}
        {isUsCountry(form.registrationCountry) && (
          <Field label="US states where you are licensed" error={errors.licensedStates} wide hint="Optional. Choose every state where you hold a licence.">
            <MultiSelect
              options={US_STATES.map((st) => st.name)}
              value={codesToNames(form.licensedStates, US_STATE_NAMES)}
              onChange={setStates}
              placeholder="Select states…"
            />
          </Field>
        )}
        {isUsCountry(form.registrationCountry) && (
          <LicenceFiles doctorId={doctorId} kind="us_state" places={licenceRows("us_state")} files={form.additionalLicences} onChange={(place, file) => setLicenceFile("us_state", place, file)} onBusy={onBusy} stateOf={licenceState} onRetry={() => autosave.retry()} showErrors={Boolean(errors.additionalLicences)} />
        )}
        <Field label="Other countries where you are licensed" error={errors.internationalLicenses} wide hint="Optional. Helps us understand where you can see patients.">
          <MultiSelect
            options={ALL_COUNTRIES.map((c) => c.name)}
            value={codesToNames(form.internationalLicenses, COUNTRY_NAMES)}
            onChange={setLicenceCountries}
            placeholder="Select countries…"
          />
        </Field>
        <LicenceFiles doctorId={doctorId} kind="country" places={licenceRows("country")} files={form.additionalLicences} onChange={(place, file) => setLicenceFile("country", place, file)} onBusy={onBusy} stateOf={licenceState} onRetry={() => autosave.retry()} showErrors={Boolean(errors.additionalLicences)} />
        <DocumentUpload label="Registration certificate *" value={form.medicalLicenseFile} onChange={(v) => set("medicalLicenseFile", v)} onBusy={onBusy} error={errors.medicalLicenseFile} {...docProps("medicalLicenseFile")} />
        <DocumentUpload label="Primary qualification certificate" value={form.degreeFile} onChange={(v) => set("degreeFile", v)} onBusy={onBusy} error={errors.degreeFile} {...docProps("degreeFile")} />
        <DocumentUpload kind="id" label="Government ID (optional)" value={form.idProof} onChange={(v) => set("idProof", v)} onBusy={onBusy} error={errors.idProof} {...docProps("idProof")} />
        <DocumentUpload label="Malpractice insurance (optional)" value={form.malpracticeInsuranceFile} onChange={(v) => set("malpracticeInsuranceFile", v)} onBusy={onBusy} error={errors.malpracticeInsuranceFile} {...docProps("malpracticeInsuranceFile")} />
      </div>
      <div className="de-callout">
        <b>Verification status:</b> {status} <br />
        Our team will review your submission and email you if anything else is needed.
      </div>
      {errors.additionalLicences && licenceMissing.length > 0 && (
        <div className="de-notice de-notice-error de-lic-summary" role="alert" data-testid="licence-missing">
          <b>Licence documents still needed:</b>
          <ul>{licenceMissing.map((m) => <li key={`${m.kind}-${m.name}`}>{m.label} is required</li>)}</ul>
        </div>
      )}
      {footer(2)}
    </div>
  );

  const professional = () => (
    <div className="de-formcard">
      <h1>Professional Profile</h1>
      <div className="de-sub">Add information about your clinical background. You can preview what profile information may be shared.</div>
      <div className="de-fields">
        <Field label="Primary specialty *" error={errors.specialization}>
          <select {...bind("specialization")}>
            <option value="">Select specialty</option>
            {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        {form.specialization === "Other" && (
          <Field label="Your specialty" error={errors.specialization}>
            <input {...bind("specializationOther")} placeholder="Specialty" />
          </Field>
        )}
        <Field label="Sub-specialization" error={errors.subSpecialization}>
          <input {...filteredBind("subSpecialization", "qualification", LIMITS.shortText)} placeholder="e.g. Interventional cardiology" />
        </Field>
        <Field label="Qualification" error={errors.qualification}>
          <input {...filteredBind("qualification", "qualification", LIMITS.qualification)} placeholder="e.g. MBBS, MD" />
        </Field>
        <Field label="Years of experience" error={errors.experience}>
          <input {...filteredBind("experience", "digits", 2)} inputMode="numeric" pattern="[0-9]*" placeholder="Years" />
        </Field>
        <Field label="Professional bio" error={errors.aboutDoctor} wide>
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
        <p><button type="button" className="de-button de-blue" onClick={() => goStep(CLINIC_STEP)}>List my clinic instead <ArrowRightIcon /></button></p>
      </div>
      {footer(3)}
    </div>
  );

  const availability = () => {
    const feeRow = (service, props) => {
      const on = serviceOn(service.tick, service.fee);
      const [feeKey, currencyKey] = [service.fee, service.currency];
      return (
        <ServiceFeeRow
          key={service.id}
          id={service.id}
          {...props}
          checked={on}
          onToggle={() => toggleService(service)}
          feeError={errors[feeKey]}
          currencyError={errors[currencyKey]}
          feeInput={<input {...bind(feeKey)} type="number" min="0" step="0.01" placeholder="Enter amount" disabled={!on} aria-label={`${props.title} fee`} />}
          currencyInput={(
            <select {...bind(currencyKey)} disabled={!on} aria-label={`${props.title} currency`}>
              <option value="">Select currency</option>
              {withCurrent(CURRENCIES, form[currencyKey]).map((c) => <option key={c} value={c}>{CURRENCY_NAMES[c] || c}</option>)}
            </select>
          )}
        />
      );
    };
    return (
      <div className="de-formcard de-availability">
        <div className="de-avail-head">
          <span className="de-avail-headicon" aria-hidden="true"><CalendarIcon /></span>
          <div>
            <h1>Availability &amp; Service Fees</h1>
            <div className="de-sub">Set your availability and indicate your preferred professional fees for the services you can provide.</div>
          </div>
        </div>
        <section className="de-avail-card de-avail-top" aria-label="Your Availability">
          <h2 className="de-avail-cardtitle"><CalendarIcon /> Your Availability</h2>
          <div className="de-fields">
            <Field label="Timezone" error={errors.timezone}>
              <TimezoneSelect id="de-timezone" className="de-control" value={form.timezone} onChange={(v) => set("timezone", v)} onBlur={() => autosave.blur("timezone")} />
            </Field>
            <Field label="Available days" error={errors.availableDaysText} wide group>
              <DaysPicker value={form.availableDaysText} onChange={(v) => set("availableDaysText", v)} />
            </Field>
            <Field label="Available hours" error={errors.availableHoursText} wide group>
              <HoursPicker value={form.availableHoursText} onChange={(v) => set("availableHoursText", v)} />
            </Field>
          </div>
        </section>
        <section className="de-avail-card de-avail-fees" aria-label="Your Service Fees">
          <h2 className="de-avail-cardtitle"><ClipboardIcon /> Your Service Fees</h2>
          <div className="de-svc-list">
            {feeRow(SERVICES[0], { title: "Online Consultation", icon: <VideoIcon />, badge: `${form.consultationDuration}-minute consultation`, description: "Remote consultation with the patient via video or audio." })}
            {feeRow(SERVICES[1], { title: "House Call Visit", icon: <HomeIcon />, description: "Visiting the patient at their location (e.g., home, hotel, or workplace)." })}
            {feeRow(SERVICES[2], { title: "Clinical Visit", icon: <BuildingIcon />, description: "In-person consultation at your clinic or a medical facility." })}
          </div>
        </section>
        <div className="de-callout">
          <b>How Consultation and Service Requests Work</b><br />
          Humancare Connect receives healthcare requests across different specialties and medical concerns. Fees can vary based on the specialty, patient&apos;s condition, service type and location. We match each request with the most suitable available doctor based on qualifications, registration, expertise, language and availability. The final service fee and arrangements are confirmed with you before the service begins.
        </div>
        {footer(4, { inline: true })}
      </div>
    );
  };

  // A bank account is typed without spaces; the other methods take an email or a UPI ID as typed.
  const accountBind = form.payoutMethod === "bank"
    ? filteredBind("accountNumber", "noSpaces", LIMITS.accountNumber[1])
    : { ...bind("accountNumber"), maxLength: LIMITS.email };
  // Another method judges the details already typed by its own rule: shown at once.
  const setPayoutMethod = (method) => {
    set("payoutMethod", method);
    setErrors((current) => (current.accountNumber ? { ...current, accountNumber: undefined } : current));
    if (formRef.current.accountNumber.trim()) checkField("accountNumber");
  };
  const payout = () => (
    <div className="de-formcard">
      <h1>Payout Details</h1>
      <div className="de-sub">Enter payment details when you are ready. Payment terms should be reviewed before you accept services.</div>
      <div className="de-fields">
        <Field label="Country" error={errors.payoutCountry}>
          <CountrySelect name="hcc-payout-country" autoComplete="off" value={form.payoutCountry} onChange={(v) => set("payoutCountry", v)} onBlur={() => autosave.blur("payoutCountry")} placeholder="Select country" />
        </Field>
        <Field label="Account holder name" error={errors.accountHolderName}>
          <input {...filteredBind("accountHolderName", "holder", LIMITS.accountHolderName[1])} placeholder="Account holder" autoComplete="off" />
        </Field>
        <Field label="Bank / payment method" error={errors.payoutMethod}
          hint={!form.payoutMethod && form.bankName.trim() ? `Saved earlier: “${form.bankName.trim()}”. Choose a payment method.` : undefined}>
          <select {...bind("payoutMethod")} className="de-control de-method-select" onChange={(e) => setPayoutMethod(e.target.value)} autoComplete="off">
            <option value="">Choose a payment method</option>
            {PAYOUT_METHODS.map((m) => <option key={m} value={m}>{PAYOUT_METHOD_LABELS[m]}</option>)}
          </select>
        </Field>
        {form.payoutMethod === "bank" && (
          <Field label="Bank name" error={errors.bankName}>
            <input {...bind("bankName")} maxLength={LIMITS.bankName} placeholder="Bank name (optional)" autoComplete="off" />
          </Field>
        )}
        <Field label="Account / payout details" error={errors.accountNumber}>
          <input {...accountBind} placeholder={ACCOUNT_PLACEHOLDERS[form.payoutMethod] || "Account or payout details"} autoComplete="off" />
        </Field>
      </div>
      <div className="de-callout">
        <b>Payment terms</b><br />
        Payment frequency, fees, deductions and processing conditions should be explained in the provider agreement. Your payout details are stored securely and are only visible to you and our finance team.
      </div>
      {footer(5, { continueLabel: <>Review Status <ArrowRightIcon /></>, footerClass: "de-footbuttons-payout" })}
    </div>
  );

  const statusPage = () => {
    const mark = (ok) => (ok ? <CheckIcon /> : <span className="de-ring" />);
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
        <p><CheckIcon /> Account created</p>
        <p>{mark(submitted && done[1])} Medical registration submitted — mandatory</p>
        <p>{mark(done[2])} Professional profile</p>
        <p>{mark(done[3])} Availability &amp; fees</p>
        <p>{mark(done[4])} Payout information</p>
        <p>{mark(approved)} Verification and activation</p>
        {noticeBox}
        <div className="de-footbuttons">
          <button type="button" className="de-button" onClick={() => goStep(5)}><ArrowLeftIcon /> Back</button>
          {approved && (
            <button type="button" className="de-button de-blue" onClick={() => navigate("/doctor-dashboard")}><span className="de-long">Go to </span><span className="de-cap">D</span>ashboard <ArrowRightIcon /></button>
          )}
          {rejected && !resubmitting && (
            <button type="button" className="de-button de-blue" onClick={() => { setResubmitting(true); goStep(1); }}>Edit &amp; Resubmit</button>
          )}
          {submitted && !approved && !rejected && (
            <button type="button" className="de-button" onClick={() => goStep(1)}>Edit Application</button>
          )}
          {canSubmit && (
            <button type="button" className="de-button de-blue" disabled={busy} onClick={submit}>
              {busy ? "Submitting…" : <>Submit<span className="de-long"> for verification</span></>}
            </button>
          )}
          {needsMandatory && (
            <button type="button" className="de-button de-blue" onClick={() => goStep(2)}>Review<span className="de-long"> mandatory</span> verification <ArrowRightIcon /></button>
          )}
        </div>
      </div>
    );
  };

  const query = search.trim().toLowerCase();
  const stepFaqs = step === CLINIC_STEP ? CLINIC_FAQS : (FAQS_BY_STEP[step] || []);
  const faqs = stepFaqs.filter(([q, a]) => `${q} ${a}`.toLowerCase().includes(query));
  const stages = [identity, licence, professional, availability, payout, statusPage];

  return (
    <div className="de-root">
      <header className="de-top">
        <div className="de-brand">Humancare Connect</div>
        <div className="de-topright">
          <span aria-hidden="true"><ClubIcon /></span>
          <span className="de-doctor" title={doctorName}>{initials}&nbsp; {doctorName}</span>
          <span className="de-statuspill"><span className="de-dot" />{status === "Not submitted" ? "In Progress" : status}</span>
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
            <button type="button" className="de-explore" aria-expanded={stepsOpen} aria-controls="de-steplist" onClick={() => setStepsOpen((v) => !v)}>
              Explore your steps<span className="de-explore-chevron" aria-hidden="true" />
            </button>
            <div id="de-steplist" className={`de-steplist${stepsOpen ? " de-open" : ""}`}>
            {LEFT_STEPS.map((item, i) => {
              const target = i + 1;
              const { eligible } = canReachStep(target, step, form, record, getExtraStepErrors);
              return (
                <button
                  type="button"
                  key={item.title}
                  className={`de-step${done[i] ? " de-complete" : ""}${step === target ? " de-active" : ""}`}
                  aria-current={step === target ? "step" : undefined}
                  aria-disabled={!eligible ? "true" : undefined}
                  onClick={() => navigateToStep(target)}
                >
                  <span className="de-circle">{done[i] ? <CheckIcon /> : target}</span>
                  <span className="de-steptext"><b>{item.title}</b><small>{item.text}</small></span>
                  <span className={`de-badge ${done[i] ? "de-completed" : item.mandatory ? "de-mandatory" : "de-optional"}`}>
                    {done[i] ? "Completed" : item.mandatory ? "Mandatory" : "Optional"}
                  </span>
                </button>
              );
            })}
            <div className="de-callout de-mint">
              <b>Clinic-only listing</b><br />
              <small>If you prefer not to register as an individual doctor, you can add your clinic details for potential referrals.</small>
              <p><button type="button" className="de-button de-blue" onClick={() => goStep(CLINIC_STEP)}>List my clinic <ArrowRightIcon /></button></p>
            </div>
            <div className="de-divider" />
            <div className="de-callout">
              <b><InfoIcon /> Can I complete everything later?</b><br />
              <small>You can explore and complete optional sections when convenient. Medical registration verification is the required step for activation. Availability and payout details can be added when needed for bookings and payments.</small>
            </div>
            </div>
          </aside>

          <main className="de-panel de-center">
            <nav className="de-navsteps" aria-label="Onboarding steps" ref={navRef}>
              {NAV_STEPS.map((label, i) => {
                const target = i + 1;
                const { eligible } = canReachStep(target, step, form, record, getExtraStepErrors);
                return (
                  <button
                    type="button"
                    key={label}
                    className={`de-navstep${step === target ? " de-current" : ""}`}
                    aria-disabled={!eligible ? "true" : undefined}
                    onClick={() => navigateToStep(target)}
                  >
                    <div className="de-n">{target}</div>
                    {label}
                  </button>
                );
              })}
            </nav>
            {step === CLINIC_STEP
              ? <ClinicListingForm doctorId={doctorId} onBack={() => goStep(3)} />
              : stages[step - 1]()}
          </main>

          <aside className="de-panel de-right">
            <div className="de-tabs">
              <button type="button" className={`de-tab${tab === "faq" ? " de-active" : ""}`} onClick={() => setTab("faq")}><ClubIcon /> FAQs</button>
              <button type="button" className={`de-tab${tab === "support" ? " de-active" : ""}`} onClick={() => setTab("support")}><ClubIcon /> Guidance &amp; Support</button>
            </div>
            {tab === "faq" ? (
              <div>
                <div className="de-searchbox">
                  <SearchIcon />
                  <input className="de-search" placeholder="Search questions…" aria-label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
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
              <h3><ClockIcon /> Verification turnaround time</h3>
              <p>Our team will review your submission and email you if anything else is needed.</p>
            </div>
            <div className="de-tip">
              <h3><ClubIcon /> Your information is secure</h3>
              <p>We follow industry-standard security practices to keep your personal and professional information safe.</p>
            </div>
            <button type="button" className="de-support" onClick={() => setSupportOpen(true)}><ClubIcon /> &nbsp; Need Help? Contact Support</button>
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
