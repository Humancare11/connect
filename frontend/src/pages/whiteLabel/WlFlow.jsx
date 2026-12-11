// The "Virtual visit" steps: Location, Need, Visit type and timing, Patient, Review. One draft is kept while the patient
// moves back and forth; "Request visit" creates the same Appointment + PartnerCase as before (POST /api/white-label/
// appointments, ₹0, the partner covers it) and opens the visit's Status screen.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBooking, fetchBookingOptions, fetchClinics, fetchSlots } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { uploadFileDirectToS3 } from "../../utils/directUpload";
import { postToHost } from "../../utils/whiteLabel/hostBridge";
import { INDIAN_STATES, knownState } from "../../utils/whiteLabel/indianStates";
import { initials } from "../../utils/whiteLabel/brand";
import { BACK, NEXT, SYMPTOMS_MAX, SYMPTOMS_MIN, VISIT_HINT, VISIT_LABEL, buildBookingBody, canContinue, careTiles, dayChips, emptyDraft, reviewRows, stepNumber, whenLabel } from "../../utils/whiteLabel/visitFlow";
import Icon from "./WlIcons";
import { Bar, Footer, Progress } from "./WlParts";
import { useBase } from "./wlShared";

// Must match CONSENT_VERSION in backend/services/whiteLabel/bookingService.js when this wording changes.
const CONSENT_VERSION = "wl-booking-consent-2026-12";
const ALLOWED_FILE = /\.(pdf|docx?|xlsx?|jpe?g|png|gif|webp)$/i;
const MAX_FILE = 10 * 1024 * 1024;
const TYPE_ICON = { video: "vid", "house-call": "home", "in-clinic": "pin" };

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

function LocationStep({ draft, set, tokenState, next }) {
  const picked = draft.locationState;
  return (
    <div className="pad">
      <Progress n={1} />
      <div className="verified">✓ Coverage verified</div>
      <h2>Where are you right now?</h2>
      <p className="sub">Your doctor must be licensed in the state you&apos;re in during the visit.</p>
      {tokenState && (
        <button type="button" className="opt" aria-pressed={picked === tokenState} onClick={() => set({ locationState: tokenState })}>
          <span className="ic"><Icon name="pin" /></span>
          <span>
            <b>{tokenState}</b>
            <small>Current location</small>
          </span>
        </button>
      )}
      <label className="lab" htmlFor="wl-state">{tokenState ? "Choose if you are traveling" : "Choose your state"}</label>
      <select id="wl-state" className="field" value={picked && picked !== tokenState ? picked : ""} onChange={(e) => set({ locationState: knownState(e.target.value) })}>
        <option value="">{tokenState ? "Pick another state…" : "Pick your state…"}</option>
        {INDIAN_STATES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="button" className="btn" disabled={!canContinue("location", draft)} onClick={next}>Continue</button>
      <Footer />
    </div>
  );
}

function NeedStep({ draft, set, specialties, pick }) {
  const tiles = careTiles(specialties, draft.query);
  return (
    <div className="pad">
      <Progress n={2} />
      <h2>What do you need help with?</h2>
      <p className="sub">Pick one. You won&apos;t need to choose a doctor.</p>
      <div className="sos"><b>Emergency?</b> Call 112. Mental health support: Tele-MANAS 14416.</div>
      <input className="field" placeholder="Search, e.g. rash" value={draft.query} onChange={(e) => set({ query: e.target.value })} aria-label="Search care types" style={{ marginBottom: 12 }} />
      <div className="grid2">
        {tiles.map((t) => (
          <button key={t.name} type="button" className="tile" aria-pressed={draft.specialty === t.name} onClick={() => pick(t.name)}>
            <span className="ic"><Icon name={t.icon} /></span>
            {t.name}
            <small>{t.desc}</small>
            <span className="cost">₹0 · Covered</span>
          </button>
        ))}
      </div>
      {tiles.length === 0 && <p className="sub">No match. Try a different word.</p>}
      <Footer />
    </div>
  );
}

function ModeStep({ draft, set, options, partnerName, timezone, userAddress, next }) {
  const types = options?.consultationTypes?.length ? options.consultationTypes : ["video"];
  const days = useMemo(() => dayChips(timezone), [timezone]);
  const [slots, setSlots] = useState({ key: "", items: [], error: "" });
  const [clinics, setClinics] = useState({ key: "", items: [], error: "" });
  const [reload, setReload] = useState(0);

  // Slots of the chosen day. Keyed so a late answer for another day never shows.
  const slotKey = draft.when === "later" && draft.date ? `${draft.date}|${reload}` : "";
  useEffect(() => {
    if (!slotKey) return undefined;
    let live = true;
    fetchSlots(draft.date, timezone).then(
      (d) => live && setSlots({ key: slotKey, items: d.slots || [], error: "" }),
      (e) => live && setSlots({ key: slotKey, items: [], error: e?.response?.data?.msg || "Could not load time slots. Please try again." })
    );
    return () => {
      live = false;
    };
  }, [slotKey, draft.date, timezone]);
  const slotsReady = slots.key === slotKey;

  // Clinics, only once "Clinic visit" is picked. Keyed by city.
  const clinicKey = draft.consultationType === "in-clinic" ? draft.clinicCity.trim().toLowerCase() || "(own city)" : "";
  useEffect(() => {
    if (!clinicKey) return undefined;
    let live = true;
    fetchClinics(draft.clinicCity.trim()).then(
      (d) => live && setClinics({ key: clinicKey, items: d.items || [], error: "" }),
      (e) => live && setClinics({ key: clinicKey, items: [], error: e?.response?.data?.msg || "Could not load clinics. Please try again." })
    );
    return () => {
      live = false;
    };
    // the city is part of the key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicKey]);
  const clinicList = clinics.key === clinicKey ? clinics.items : [];

  const chooseType = (type) =>
    set({ consultationType: type, clinicId: "", address: type === "house-call" && !draft.address ? userAddress : draft.address });
  const chooseWhen = (when) => set(when === "asap" ? { when, date: "", time: "" } : { when });

  return (
    <div className="pad">
      <Progress n={3} />
      <h2>How would you like to meet?</h2>
      <p className="sub">{draft.specialty} · ₹0 · Covered by {partnerName}</p>
      {types.map((type) => (
        <button key={type} type="button" className="opt" aria-pressed={draft.consultationType === type} onClick={() => chooseType(type)}>
          <span className="ic"><Icon name={TYPE_ICON[type] || "vid"} /></span>
          <span>
            <b>{VISIT_LABEL[type]}</b>
            <small>{VISIT_HINT[type]}</small>
          </span>
        </button>
      ))}

      {draft.consultationType === "house-call" && (
        <>
          <label className="lab" htmlFor="wl-address">Address for the visit</label>
          <textarea id="wl-address" className="field" rows={2} maxLength={300} value={draft.address} placeholder="House / flat, street, area, city, PIN" onChange={(e) => set({ address: e.target.value })} />
        </>
      )}
      {draft.consultationType === "in-clinic" && (
        <>
          <label className="lab" htmlFor="wl-city">City</label>
          <input id="wl-city" className="field" maxLength={100} value={draft.clinicCity} placeholder="Your city" onChange={(e) => set({ clinicCity: e.target.value, clinicId: "" })} />
          {clinics.key !== clinicKey ? (
            <p className="sub" style={{ marginTop: 10 }}>Loading clinics…</p>
          ) : clinics.error ? (
            <p className="err" role="alert">{clinics.error}</p>
          ) : clinicList.length === 0 ? (
            <p className="sub" style={{ marginTop: 10 }}>{draft.clinicCity.trim() ? `No clinics listed in ${draft.clinicCity.trim()} yet. Try another city or choose a video visit.` : "Enter your city to see clinics."}</p>
          ) : (
            <div style={{ marginTop: 10 }}>
              {clinicList.map((c) => (
                <button key={c.id} type="button" className="opt" aria-pressed={draft.clinicId === c.id} onClick={() => set({ clinicId: c.id, clinicName: c.name })}>
                  <span className="ic"><Icon name="pin" /></span>
                  <span>
                    <b>{c.name}</b>
                    <small>{c.address}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <h3 style={{ fontSize: 16, margin: "16px 0 10px" }}>When?</h3>
      <div className="chips">
        <button type="button" className="chip" aria-pressed={draft.when === "asap"} onClick={() => chooseWhen("asap")}>As soon as possible</button>
        <button type="button" className="chip" aria-pressed={draft.when === "later"} onClick={() => chooseWhen("later")}>Pick a time</button>
      </div>
      {draft.when === "later" ? (
        <>
          <div className="chips" style={{ marginTop: 10 }} role="group" aria-label="Day">
            {days.map((d) => (
              <button key={d.value} type="button" className="chip" aria-pressed={draft.date === d.value} onClick={() => set({ date: d.value, time: "" })}>{d.label}</button>
            ))}
          </div>
          {draft.date && (
            <div className="chips" style={{ marginTop: 10 }} role="group" aria-label="Time">
              {!slotsReady ? (
                <span className="sub">Loading times…</span>
              ) : slots.error ? (
                <span className="fielderr" role="alert">{slots.error} <button type="button" className="chip" onClick={() => setReload((n) => n + 1)}>Retry</button></span>
              ) : (
                slots.items.map((s) => (
                  <button key={s.time} type="button" className="chip" disabled={!s.available} aria-pressed={draft.time === s.time} title={s.available ? "" : s.reason === "full" ? "Full" : "Passed"} onClick={() => set({ time: s.time })}>{s.time}</button>
                ))
              )}
            </div>
          )}
        </>
      ) : (
        <p className="note">A care coordinator matches you with a licensed doctor and confirms the time. We&apos;ll notify you here.</p>
      )}
      <button type="button" className="btn" disabled={!canContinue("mode", draft)} onClick={next}>Continue</button>
      <Footer />
    </div>
  );
}

const CONSENTS = [
  {
    key: "telehealth",
    parts: [
      "I agree to the ",
      ["Telehealth Informed Consent", "/telehealth-informed-consent"], ", ",
      ["Terms of Service", "/terms-of-service"], ", ",
      ["Privacy Policy", "/privacy-policy"], ", and ",
      ["HIPAA Notice of Privacy Practices", "/hipaa-notice-of-privacy-practices"],
    ],
  },
  { key: "adult", parts: ["I confirm I am 18 years of age or older, or the parent or legal guardian of the patient"] },
];

function WhoStep({ draft, set, memberName, next, fileError, addFiles, removeFile }) {
  const fileRef = useRef(null);
  const other = draft.other;
  const setOther = (patch) => set({ other: { ...other, ...patch } });
  return (
    <div className="pad">
      <Progress n={4} />
      <h2>Who is this visit for?</h2>
      <p className="sub">People on your policy</p>
      <button type="button" className="opt" aria-pressed={!draft.forSomeone} onClick={() => set({ forSomeone: false })}>
        <span className="av" style={{ width: 40, height: 40, fontSize: 14 }}>{initials(memberName)}</span>
        <span>
          <b>{memberName || "Me"}</b>
          <small>Signed in member</small>
        </span>
      </button>
      <button type="button" className="opt" aria-pressed={draft.forSomeone} onClick={() => set({ forSomeone: true })}>
        <span className="ic"><Icon name="kid" /></span>
        <span>
          <b>Someone else on my policy</b>
          <small>Enter their name, age and relation</small>
        </span>
      </button>
      {draft.forSomeone && (
        <div style={{ marginBottom: 6 }}>
          <label className="lab" htmlFor="wl-other-name">Their name</label>
          <input id="wl-other-name" className="field" maxLength={100} value={other.name} onChange={(e) => setOther({ name: e.target.value })} autoComplete="off" />
          <div className="two">
            <div>
              <label className="lab" htmlFor="wl-other-age">Age</label>
              <input id="wl-other-age" className="field" inputMode="numeric" maxLength={3} value={other.age} onChange={(e) => setOther({ age: e.target.value.replace(/\D/g, "") })} />
            </div>
            <div>
              <label className="lab" htmlFor="wl-other-rel">Relation</label>
              <input id="wl-other-rel" className="field" maxLength={50} value={other.relation} placeholder="e.g. Daughter" onChange={(e) => setOther({ relation: e.target.value })} autoComplete="off" />
            </div>
          </div>
        </div>
      )}

      <label className="lab" htmlFor="wl-symptoms">Describe the symptoms <span aria-hidden="true">*</span></label>
      <textarea id="wl-symptoms" className="field" rows={3} maxLength={SYMPTOMS_MAX} value={draft.symptoms} placeholder="e.g. Sore throat since last night" onChange={(e) => set({ symptoms: e.target.value })} aria-required="true" />
      {draft.symptoms.length > 0 && draft.symptoms.trim().length < SYMPTOMS_MIN && <p className="fielderr">Please write at least {SYMPTOMS_MIN} characters.</p>}

      <label className="lab" htmlFor="wl-reports">Medical report (optional)</label>
      <input ref={fileRef} id="wl-reports" type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      <button type="button" className="filebtn" onClick={() => fileRef.current?.click()}>
        <Icon name="clip" /> Add a report (PDF, image, Word or Excel, up to 10 MB)
      </button>
      {fileError && <p className="fielderr" role="alert">{fileError}</p>}
      {draft.files.length > 0 && (
        <ul className="files">
          {draft.files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span>{f.name}</span>
              <button type="button" onClick={() => removeFile(i)} aria-label={`Remove ${f.name}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}

      {CONSENTS.map((c) => (
        <label className="check" key={c.key}>
          <input type="checkbox" checked={draft.consents[c.key]} onChange={(e) => set({ consents: { ...draft.consents, [c.key]: e.target.checked } })} />
          <span>
            {c.parts.map((p, i) =>
              typeof p === "string" ? p : (
                <a key={i} href={p[1]} target="_blank" rel="noopener noreferrer">{p[0]}</a>
              )
            )}
          </span>
        </label>
      ))}
      <button type="button" className="btn" disabled={!canContinue("who", draft)} onClick={next}>Review</button>
      <Footer />
    </div>
  );
}

function ReviewStep({ draft, session, partnerName, sending, error, submit }) {
  const rows = reviewRows(draft, {
    memberName: session?.user?.name,
    partnerName,
    whenLabel: whenLabel(draft.date, draft.time),
    clinicName: draft.clinicName || "",
  });
  return (
    <div className="pad">
      <Progress n={5} />
      <h2>Check and confirm</h2>
      <p className="sub">A care coordinator will assign the best-suited doctor.</p>
      {rows.map(([label, value]) => (
        <div className="row" key={label}>
          <span>{label}</span>
          <span>{value}</span>
        </div>
      ))}
      <p className="note">Covered by {partnerName}. You pay ₹0 for this visit.</p>
      {error && <p className="err" role="alert">{error}</p>}
      <button type="button" className="btn" disabled={sending} onClick={submit}>{sending ? "Sending…" : "Request visit"}</button>
      <Footer />
    </div>
  );
}

export default function WlFlow() {
  const base = useBase();
  const navigate = useNavigate();
  const { session } = useWhiteLabel();
  const partnerName = session?.partner?.name || "your plan";
  const timezone = useMemo(browserZone, []);
  const specialties = session?.partner?.specialties || [];

  // The state the partner sent in the sign-in link, if any, is offered first.
  const tokenState = session?.readOnlyFields?.includes("state") ? knownState(session?.user?.state) : "";
  const [step, setStep] = useState("location");
  const [draft, setDraft] = useState(() => ({ ...emptyDraft({ state: tokenState }), clinicCity: session?.user?.city || "", clinicName: "" }));
  const [options, setOptions] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    let live = true;
    fetchBookingOptions().then(
      (o) => live && setOptions(o),
      () => live && setOptions({ consultationTypes: ["video"] })
    );
    return () => {
      live = false;
    };
  }, []);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const go = (to) => {
    if (to === "home") return navigate(base);
    setError("");
    setStep(to);
    window.scrollTo?.(0, 0);
    postToHost("step", { screen: to });
    return undefined;
  };

  const addFiles = (list) => {
    const picked = Array.from(list || []);
    const bad = picked.find((f) => !ALLOWED_FILE.test(f.name) || f.size > MAX_FILE);
    setFileError(bad ? `"${bad.name}" is not a PDF, image, Word or Excel file under 10 MB.` : "");
    const good = picked.filter((f) => ALLOWED_FILE.test(f.name) && f.size <= MAX_FILE);
    if (good.length) setDraft((d) => ({ ...d, files: [...d.files, ...good].slice(0, 10) }));
  };
  const removeFile = (index) => setDraft((d) => ({ ...d, files: d.files.filter((_, i) => i !== index) }));

  const submit = async () => {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const medicalReports = [];
      for (const file of draft.files) {
        medicalReports.push(await uploadFileDirectToS3(file, { authRole: "whitelabel", purpose: "wl-booking-report" }));
      }
      const data = await createBooking(buildBookingBody(draft, { timezone, consentVersion: CONSENT_VERSION, medicalReports }));
      postToHost("booking_sent");
      navigate(`${base}/visit/${data.appointment.id}`, { replace: true });
    } catch (err) {
      const code = err?.response?.data?.code;
      setError(err?.response?.data?.msg || err?.message || "Could not send your request. Please try again.");
      // The slot filled up or passed, or the clinic went away: send the patient back to choose again.
      if (code === "slot_unavailable" || code === "invalid_time") setDraft((d) => ({ ...d, time: "" }));
      if (code === "invalid_clinic") setDraft((d) => ({ ...d, clinicId: "" }));
      if (["slot_unavailable", "invalid_time", "invalid_clinic", "invalid_address", "invalid_consultation_type"].includes(code)) setStep("mode");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Bar variant="step" title="Virtual visit" onBack={() => go(BACK[step])} />
      <div className="view" data-step={stepNumber(step)}>
        {step === "location" && <LocationStep draft={draft} set={set} tokenState={tokenState} next={() => go(NEXT.location)} />}
        {step === "need" && <NeedStep draft={draft} set={set} specialties={specialties} pick={(name) => { set({ specialty: name }); go(NEXT.need); }} />}
        {step === "mode" && (
          <ModeStep draft={draft} set={set} options={options} partnerName={partnerName} timezone={timezone} userAddress={session?.user?.address || ""} next={() => go(NEXT.mode)} />
        )}
        {step === "who" && <WhoStep draft={draft} set={set} memberName={session?.user?.name || ""} next={() => go(NEXT.who)} fileError={fileError} addFiles={addFiles} removeFile={removeFile} />}
        {step === "review" && <ReviewStep draft={draft} session={session} partnerName={partnerName} sending={sending} error={error} submit={submit} />}
      </div>
    </>
  );
}
