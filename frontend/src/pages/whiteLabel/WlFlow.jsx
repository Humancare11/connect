// The booking steps for the type tapped on Home (Virtual visit, House call or Clinic visit): Location (with the address
// and ZIP of a house call or clinic visit), Symptoms, Need, When, Review. One draft is kept while the patient moves back and forth; "Request visit" creates the same Appointment + PartnerCase as before (POST /api/white-label/
// appointments, ₹0, the partner covers it) and opens the visit's Status screen.
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { createBooking, fetchSlots } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { getNames } from "country-list";
import { postToHost } from "../../utils/whiteLabel/hostBridge";
import { INDIAN_STATES, knownState } from "../../utils/whiteLabel/indianStates";
import { searchCare } from "../../utils/whiteLabel/careSearch";
import { categories as indexCategories, conditions as indexConditions, specialties as indexSpecialties } from "../../data/searchIndex.js";
import { initials } from "../../utils/whiteLabel/brand";
import { ADDRESS_MAX, BACK, NEXT, STEPS, isValidZip, needsAddress, SYMPTOMS_MAX, SYMPTOMS_MIN, VISIT_LABEL, buildBookingBody, canContinue, careTiles, dayChips, emptyDraft, hasStateList, modeText, reviewRows, stepNumber, typeOffered, visitTypeFrom, whenLabel } from "../../utils/whiteLabel/visitFlow";
import { DESK_STEP_LABEL, careText, summaryRows } from "../../utils/whiteLabel/desktopLayout";
import Icon from "./WlIcons";
import { DeskFoot, DeskMain } from "./WlDesk";
import { Bar, Footer, Progress } from "./WlParts";
import { useBase, useDesktop } from "./wlShared";

// Must match CONSENT_VERSION in backend/services/whiteLabel/bookingService.js when this wording changes.
const CONSENT_VERSION = "wl-booking-consent-2026-12b";

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

// Every country name, once. Typing filters the list (any part of the name, any case); picking one sets the country.
const COUNTRIES = getNames().slice().sort((a, b) => a.localeCompare(b));

function CountryPicker({ value, onPick }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const q = text.trim().toLowerCase();
  const matches = COUNTRIES.filter((c) => !q || c.toLowerCase().includes(q)).slice(0, 50);
  const choose = (name) => {
    setText(name);
    setOpen(false);
    onPick(name);
  };
  return (
    <div className="combo">
      <input
        id="wl-country"
        className="field"
        role="combobox"
        aria-expanded={open}
        aria-controls="wl-country-list"
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Search for your country…"
        value={text}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          if (value) onPick("");
        }}
      />
      {open && (
        <ul id="wl-country-list" className="combo-list" role="listbox" aria-label="Countries">
          {matches.length === 0 ? (
            <li className="combo-empty">No country found</li>
          ) : (
            matches.map((c) => (
              <li key={c} role="option" aria-selected={c === value}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(c)}>{c}</button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

// The phone screen wraps each step in its padding, progress bar, own button and footer; the desktop layout puts the
// step in the form card and gives it the step bar and the Back / Continue row instead (DeskFlow below).
function StepFrame({ desk, n, action = null, children }) {
  if (desk) return children;
  return (
    <div className="pad">
      <Progress n={n} />
      {children}
      {action}
      <Footer />
    </div>
  );
}

function LocationStep({ draft, set, next, desk }) {
  const full = needsAddress(draft.consultationType);
  const star = <span className="wh-rq" aria-hidden="true">*</span>;
  const countryLabel = <label className="lab" htmlFor="wl-country">Country {star}</label>;
  const country = <CountryPicker value={draft.locationCountry} onPick={(name) => set({ locationCountry: name, locationState: "" })} />;
  const stateLabel = <label className="lab" htmlFor="wl-state">State / Province {star}</label>;
  const state = hasStateList(draft.locationCountry) ? (
    <select id="wl-state" className="field" value={draft.locationState} onChange={(e) => set({ locationState: knownState(e.target.value) })}>
      <option value="">Select state or province</option>
      {INDIAN_STATES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  ) : (
    <input id="wl-state" className="field" maxLength={100} autoComplete="off" value={draft.locationState} placeholder="State or province" onChange={(e) => set({ locationState: e.target.value })} />
  );
  const cityLabel = <label className="lab" htmlFor="wl-loc-city">City {full ? star : <span className="wh-optl">(optional)</span>}</label>;
  const city = <input id="wl-loc-city" className="field" maxLength={100} autoComplete="off" value={draft.locationCity} placeholder="Your city" onChange={(e) => set({ locationCity: e.target.value })} />;
  // House call and clinic visit also ask for the full address and the ZIP / PIN code (all required).
  const addressLabel = <label className="lab" htmlFor="wl-address">Full address {star}</label>;
  const address = <textarea id="wl-address" className="field" rows={3} maxLength={ADDRESS_MAX} autoComplete="street-address" value={draft.address} placeholder="Flat, building, street, area" aria-required="true" onChange={(e) => set({ address: e.target.value })} />;
  const zipLabel = <label className="lab" htmlFor="wl-zip">ZIP / PIN code {star}</label>;
  const zip = <input id="wl-zip" className="field" maxLength={10} autoComplete="postal-code" inputMode="text" value={draft.zip} placeholder="e.g. 560001" aria-required="true" onChange={(e) => set({ zip: e.target.value })} />;
  const zipBad = draft.zip.trim().length > 0 && !isValidZip(draft.zip);
  const zipHint = zipBad ? <p className="fielderr">Use 3 to 10 letters, digits, spaces or hyphens.</p> : null;
  const heading = (
    <>
      <h2>{full ? (draft.consultationType === "house-call" ? "Where should the doctor come?" : "Where are you located?") : "Where are you right now?"}</h2>
      <p className="sub">{full ? "We use this to match you with the right doctor and to arrange your visit. Fields marked * are required." : "We use this to match you with the right doctor. Fields marked * are required."}</p>
    </>
  );
  if (desk) {
    return (
      <>
        {heading}
        <div className="dk-g3">
          <div>{countryLabel}{country}</div>
          <div>{stateLabel}{state}</div>
          <div>{cityLabel}{city}</div>
        </div>
        {full && (
          <div className="dk-g2">
            <div>{addressLabel}{address}</div>
            <div>{zipLabel}{zip}{zipHint}</div>
          </div>
        )}
      </>
    );
  }
  return (
    <StepFrame n={1} action={<button type="button" className="btn" disabled={!canContinue("location", draft)} onClick={next}>Continue</button>}>
      <div className="verified">✓ Coverage verified</div>
      {heading}
      {countryLabel}
      {country}
      {stateLabel}
      {state}
      {cityLabel}
      {city}
      {full && (
        <>
          {addressLabel}
          {address}
          {zipLabel}
          {zip}
          {zipHint}
        </>
      )}
    </StepFrame>
  );
}

// The search covers every specialty, category and condition of the main site. While the box is empty the partner's own
// tiles show. The index is imported statically, by name: the main site already loads it on every page, and a dynamic
// import() of it made the bundler put a helper in the white label chunk, which then loaded (with MyRecords and the
// socket) on every main-site page and broke the server-side prerender ("window is not defined").
const SEARCH_DATA = { categories: indexCategories, specialties: indexSpecialties, conditions: indexConditions };

function NeedStep({ draft, set, specialties, pick, desk }) {
  const tiles = careTiles(specialties);
  const data = SEARCH_DATA;
  const typed = draft.query.trim().length > 0;
  const groups = useMemo(() => (typed ? searchCare(data, draft.query) : []), [typed, data, draft.query]);
  // On the desktop a tile is chosen (and lit) and Continue moves on, as in the design; the phone moves on at the tap.
  const lit = (specialty, reason) => (desk ? draft.specialty === specialty && (draft.reason || "") === (reason || "") : undefined);
  return (
    <StepFrame desk={desk} n={3}>
      <h2>What do you need help with?</h2>
      <p className="sub">Pick one. You won&apos;t need to choose a doctor.</p>
      <div className="sos"><b>Emergency?</b> Call 112. Mental health support: Tele-MANAS 14416.</div>
      <input className="field" placeholder="Search a specialty, category or condition" value={draft.query} onChange={(e) => set({ query: e.target.value })} aria-label="Search care types" style={{ marginBottom: 12 }} />
      {!typed ? (
        <div className="grid2">
          {tiles.map((t) => (
            <button key={t.name} type="button" className="tile" aria-pressed={desk ? lit(t.name, "") : draft.specialty === t.name} onClick={() => pick({ specialty: t.name, reason: "" })}>
              <span className="ic"><Icon name={t.icon} /></span>
              {t.name}
              <small>{t.desc}</small>
              <span className="cost">₹0 · Covered</span>
            </button>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <p className="sub">No match. Try a different word.</p>
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={g.label}>
            <h3 className="grp">{g.label}</h3>
            <div className="grid2">
              {g.items.map((it) => (
                <button key={it.id} type="button" className="tile" aria-pressed={lit(it.specialty, it.reason)} onClick={() => pick({ specialty: it.specialty, reason: it.reason })}>
                  <span className="ic"><Icon name={it.icon} /></span>
                  {it.name}
                  <small>{it.desc}</small>
                  <span className="cost">₹0 · Covered</span>
                </button>
              ))}
            </div>
            {g.more > 0 && <p className="sub">+{g.more} more. Type more letters to narrow it down.</p>}
          </section>
        ))
      )}
    </StepFrame>
  );
}

// Step 4 (When). The visit type was chosen on Home and the address is asked on the Location step, so this step only asks when.
function ModeStep({ draft, set, partnerName, timezone, next, desk }) {
  const type = draft.consultationType;
  const text = modeText(type, draft.locationCity.trim());
  const days = useMemo(() => dayChips(timezone), [timezone]);
  const [slots, setSlots] = useState({ key: "", items: [], error: "" });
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

  const chooseWhen = (when) => set(when === "asap" ? { when, date: "", time: "" } : { when });

  return (
    <StepFrame desk={desk} n={4} action={<button type="button" className="btn" disabled={!canContinue("mode", draft)} onClick={next}>Continue</button>}>
      <h2>{text.heading}</h2>
      {desk ? (
        <p className="sub">{careText(draft)} · {VISIT_LABEL[type]} · ₹0 · Covered by {partnerName}</p>
      ) : (
        <p className="sub">{draft.specialty} · {text.sub} · ₹0 · Covered by {partnerName}</p>
      )}

      {type === "in-clinic" && (
        <p className="note" style={{ marginTop: 0 }}>Our care team picks a clinic near {draft.locationCity.trim() || "you"} and confirms it with you.</p>
      )}

      {desk ? <h3 className="sr">When?</h3> : <h3 className="sec" style={{ marginTop: 16 }}>When?</h3>}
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
        <p className="note">A care coordinator matches you with a doctor and confirms the time. We&apos;ll notify you here.</p>
      )}
    </StepFrame>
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
];

function WhoStep({ draft, set, memberName, next, desk }) {
  return (
    <StepFrame desk={desk} n={2} action={<button type="button" className="btn" disabled={!canContinue("who", draft)} onClick={next}>Review</button>}>
      {desk ? (
        <>
          <h2>Tell us about your symptoms</h2>
          <p className="sub">The visit is for {memberName || "you"}, the signed-in member.</p>
        </>
      ) : (
        <>
          <h2>Who is this visit for?</h2>
          <p className="sub">The signed-in member</p>
          <div className="opt" aria-pressed="true">
            <span className="av" style={{ width: 40, height: 40, fontSize: 14 }}>{initials(memberName)}</span>
            <span>
              <b>{memberName || "Me"}</b>
              <small>Signed in member</small>
            </span>
          </div>
        </>
      )}

      <label className="lab" htmlFor="wl-symptoms">Describe the symptoms <span aria-hidden="true">*</span></label>
      <textarea id="wl-symptoms" className="field" rows={desk ? 5 : 3} maxLength={SYMPTOMS_MAX} value={draft.symptoms} placeholder="e.g. Sore throat since last night" onChange={(e) => set({ symptoms: e.target.value })} aria-required="true" />
      {draft.symptoms.length > 0 && draft.symptoms.trim().length < SYMPTOMS_MIN && <p className="fielderr">Please write at least {SYMPTOMS_MIN} characters.</p>}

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
    </StepFrame>
  );
}

function ReviewStep({ draft, session, partnerName, sending, error, submit, desk }) {
  const rows = reviewRows(draft, {
    memberName: session?.user?.name,
    partnerName,
    whenLabel: whenLabel(draft.date, draft.time),
  });
  if (desk) {
    return (
      <>
        <h2>Check and confirm</h2>
        <p className="sub">A care coordinator will assign the best-suited doctor. Check the summary on the right, then send your request.</p>
        <p className="note" style={{ marginTop: 0 }}>Covered by {partnerName}. You pay ₹0 for this visit.</p>
        {draft.consultationType === "in-clinic" && (
          <p className="note">Our care team picks a clinic near {draft.locationCity.trim() || "you"} and confirms it with you.</p>
        )}
        {error && <p className="err" role="alert">{error}</p>}
      </>
    );
  }
  return (
    <StepFrame n={5} action={<button type="button" className="btn" disabled={sending} onClick={submit}>{sending ? "Sending…" : "Request visit"}</button>}>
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
    </StepFrame>
  );
}

const TYPE_ICON = { video: "vid", "house-call": "home", "in-clinic": "pin" };

// The desktop booking: step bar, the step in the form card with Back / Continue, and the live summary on the right.
function DeskFlow({ step, draft, type, memberName, partnerName, sending, go, primary, children }) {
  const at = STEPS.indexOf(step);
  const ready = step === "review" ? !sending : canContinue(step, draft);
  return (
    <DeskMain>
      <ol className="dk-stepper" aria-label="Booking steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" className={i === at ? "on" : i < at ? "ok" : ""} disabled={i > at} aria-current={i === at ? "step" : undefined} onClick={() => i < at && go(s)}>
              <i aria-hidden="true">{i < at ? "✓" : i + 1}</i>
              {DESK_STEP_LABEL[s]}
            </button>
          </li>
        ))}
      </ol>
      <div className="dk-two">
        <section className="dk-card dk-form" data-step={stepNumber(step)}>
          {children}
          <div className="dk-acts">
            <button type="button" className="dk-pill ghost" onClick={() => go(BACK[step])}>{step === "location" ? "Cancel" : "Back"}</button>
            <button type="button" className="dk-pill" disabled={!ready} onClick={primary}>
              {step === "review" ? (sending ? "Sending…" : "Request visit") : "Continue"}
              <Icon name="arr" />
            </button>
          </div>
        </section>
        <aside className="dk-card dk-sum dk-rail" aria-label="Your request so far">
          <span className="dk-ic"><Icon name={TYPE_ICON[type]} /></span>
          <h3>{VISIT_LABEL[type]}</h3>
          <p className="dk-mut dk-small">Your request so far</p>
          {summaryRows(draft, { memberName, partnerName, whenLabel: whenLabel(draft.date, draft.time) }).map(([label, value]) => (
            <div className="dk-row" key={label}>
              <span>{label}</span>
              {value ? <span>{value}</span> : <span className="dk-e">Not yet</span>}
            </div>
          ))}
        </aside>
      </div>
      <DeskFoot />
    </DeskMain>
  );
}

export default function WlFlow() {
  const base = useBase();
  const navigate = useNavigate();
  const { session } = useWhiteLabel();
  const partnerName = session?.partner?.name || "your plan";
  const timezone = useMemo(browserZone, []);
  const specialties = session?.partner?.specialties || [];
  // The Home tile sets the type for the whole booking; the address of a house call or clinic visit starts from the token's address (the patient can edit it).
  const [params] = useSearchParams();
  const type = visitTypeFrom(params.get("type"));

  const [step, setStep] = useState("location");
  const [draft, setDraft] = useState(() => ({ ...emptyDraft(type), address: needsAddress(type) ? session?.user?.address || "" : "" }));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const desk = useDesktop();

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const go = (to) => {
    if (to === "home") return navigate(base);
    setError("");
    setStep(to);
    window.scrollTo?.(0, 0);
    postToHost("step", { screen: to });
    return undefined;
  };

  const submit = async () => {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const data = await createBooking(buildBookingBody(draft, { timezone, consentVersion: CONSENT_VERSION }));
      postToHost("booking_sent");
      navigate(`${base}/visit/${data.appointment.id}`, { replace: true });
    } catch (err) {
      const code = err?.response?.data?.code;
      setError(err?.response?.data?.msg || err?.message || "Could not send your request. Please try again.");
      // The slot filled up or passed, or the clinic went away: send the patient back to choose again.
      if (code === "slot_unavailable" || code === "invalid_time") setDraft((d) => ({ ...d, time: "" }));
      if (["slot_unavailable", "invalid_time"].includes(code)) setStep("mode");
      if (["invalid_country", "invalid_state", "invalid_city", "invalid_address", "invalid_zip"].includes(code)) setStep("location");
    } finally {
      setSending(false);
    }
  };

  // A type the partner has switched off (an old link or a typed URL) goes back to Home, where its tile is hidden.
  if (!typeOffered(type, session?.partner?.services)) return <Navigate to={base} replace />;

  if (desk) {
    const memberName = session?.user?.name || "";
    // Continue on the Need step moves on with the chosen tile (and clears the search, as the phone's tap does).
    const primary = () => {
      if (step === "review") return submit();
      if (!canContinue(step, draft)) return undefined;
      if (step === "need") set({ query: "" });
      return go(NEXT[step]);
    };
    return (
      <DeskFlow step={step} draft={draft} type={type} memberName={memberName} partnerName={partnerName} sending={sending} go={go} primary={primary}>
        {step === "location" && <LocationStep desk draft={draft} set={set} next={() => go(NEXT.location)} />}
        {step === "need" && <NeedStep desk draft={draft} set={set} specialties={specialties} pick={(choice) => set(choice)} />}
        {step === "mode" && <ModeStep desk draft={draft} set={set} partnerName={partnerName} timezone={timezone} next={() => go(NEXT.mode)} />}
        {step === "who" && <WhoStep desk draft={draft} set={set} memberName={memberName} next={() => go(NEXT.who)} />}
        {step === "review" && <ReviewStep desk draft={draft} session={session} partnerName={partnerName} sending={sending} error={error} submit={submit} />}
      </DeskFlow>
    );
  }

  return (
    <>
      <Bar variant="step" title={VISIT_LABEL[type]} onBack={() => go(BACK[step])} />
      <div className="view" data-step={stepNumber(step)}>
        {step === "location" && <LocationStep draft={draft} set={set} next={() => go(NEXT.location)} />}
        {step === "need" && <NeedStep draft={draft} set={set} specialties={specialties} pick={(choice) => { set({ ...choice, query: "" }); go(NEXT.need); }} />}
        {step === "mode" && (
          <ModeStep draft={draft} set={set} partnerName={partnerName} timezone={timezone} next={() => go(NEXT.mode)} />
        )}
        {step === "who" && <WhoStep draft={draft} set={set} memberName={session?.user?.name || ""} next={() => go(NEXT.who)} />}
        {step === "review" && <ReviewStep draft={draft} session={session} partnerName={partnerName} sending={sending} error={error} submit={submit} />}
      </div>
    </>
  );
}
