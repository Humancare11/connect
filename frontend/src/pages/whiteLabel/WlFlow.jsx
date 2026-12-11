// The booking steps for the type tapped on Home (Virtual visit, House call or Clinic visit): Location, Need, Where and
// when, Patient, Review. One draft is kept while the patient moves back and forth; "Request visit" creates the same Appointment + PartnerCase as before (POST /api/white-label/
// appointments, ₹0, the partner covers it) and opens the visit's Status screen.
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { createBooking, fetchSlots } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { getNames } from "country-list";
import { postToHost } from "../../utils/whiteLabel/hostBridge";
import { INDIAN_STATES, knownState } from "../../utils/whiteLabel/indianStates";
import { searchCare } from "../../utils/whiteLabel/careSearch";
import { initials } from "../../utils/whiteLabel/brand";
import { BACK, NEXT, SYMPTOMS_MAX, SYMPTOMS_MIN, VISIT_LABEL, buildBookingBody, canContinue, careTiles, dayChips, emptyDraft, hasStateList, modeText, reviewRows, stepNumber, typeOffered, visitTypeFrom, whenLabel } from "../../utils/whiteLabel/visitFlow";
import Icon from "./WlIcons";
import { Bar, Footer, Progress } from "./WlParts";
import { useBase } from "./wlShared";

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

function LocationStep({ draft, set, next }) {
  return (
    <div className="pad">
      <Progress n={1} />
      <div className="verified">✓ Coverage verified</div>
      <h2>Where are you right now?</h2>
      <p className="sub">We use this to match you with the right doctor.</p>
      <label className="lab" htmlFor="wl-country">Country</label>
      <CountryPicker value={draft.locationCountry} onPick={(name) => set({ locationCountry: name, locationState: "" })} />
      <label className="lab" htmlFor="wl-state">State / Region</label>
      {hasStateList(draft.locationCountry) ? (
        <select id="wl-state" className="field" value={draft.locationState} onChange={(e) => set({ locationState: knownState(e.target.value) })}>
          <option value="">Pick your state…</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      ) : (
        <input id="wl-state" className="field" maxLength={100} autoComplete="off" value={draft.locationState} placeholder="State, province or region" onChange={(e) => set({ locationState: e.target.value })} />
      )}
      <label className="lab" htmlFor="wl-loc-city">City</label>
      <input id="wl-loc-city" className="field" maxLength={100} autoComplete="off" value={draft.locationCity} placeholder="Your city" onChange={(e) => set({ locationCity: e.target.value })} />
      <button type="button" className="btn" disabled={!canContinue("location", draft)} onClick={next}>Continue</button>
      <Footer />
    </div>
  );
}

// The search covers every specialty, category and condition of the main site. The index is large, so it is loaded the
// first time something is typed. While the box is empty the partner's own tiles show.
function NeedStep({ draft, set, specialties, pick }) {
  const tiles = careTiles(specialties);
  const [data, setData] = useState(null);
  const typed = draft.query.trim().length > 0;
  useEffect(() => {
    if (!typed || data) return undefined;
    let live = true;
    import("../../data/searchIndex.js").then((m) => live && setData(m));
    return () => {
      live = false;
    };
  }, [typed, data]);
  const groups = useMemo(() => (typed && data ? searchCare(data, draft.query) : []), [typed, data, draft.query]);
  return (
    <div className="pad">
      <Progress n={2} />
      <h2>What do you need help with?</h2>
      <p className="sub">Pick one. You won&apos;t need to choose a doctor.</p>
      <div className="sos"><b>Emergency?</b> Call 112. Mental health support: Tele-MANAS 14416.</div>
      <input className="field" placeholder="Search a specialty, category or condition" value={draft.query} onChange={(e) => set({ query: e.target.value })} aria-label="Search care types" style={{ marginBottom: 12 }} />
      {!typed ? (
        <div className="grid2">
          {tiles.map((t) => (
            <button key={t.name} type="button" className="tile" aria-pressed={draft.specialty === t.name} onClick={() => pick({ specialty: t.name, reason: "" })}>
              <span className="ic"><Icon name={t.icon} /></span>
              {t.name}
              <small>{t.desc}</small>
              <span className="cost">₹0 · Covered</span>
            </button>
          ))}
        </div>
      ) : !data ? (
        <p className="sub">Searching…</p>
      ) : groups.length === 0 ? (
        <p className="sub">No match. Try a different word.</p>
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={g.label}>
            <h3 className="grp">{g.label}</h3>
            <div className="grid2">
              {g.items.map((it) => (
                <button key={it.id} type="button" className="tile" onClick={() => pick({ specialty: it.specialty, reason: it.reason })}>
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
      <Footer />
    </div>
  );
}

// Step 3. The visit type was chosen on Home, so this step only asks where (a house call's address) and when.
function ModeStep({ draft, set, partnerName, timezone, next }) {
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
    <div className="pad">
      <Progress n={3} />
      <h2>{text.heading}</h2>
      <p className="sub">{draft.specialty} · {text.sub} · ₹0 · Covered by {partnerName}</p>

      {type === "house-call" && (
        <>
          <label className="lab" htmlFor="wl-address">Home address <span aria-hidden="true">*</span></label>
          <textarea id="wl-address" className="field" rows={3} maxLength={300} value={draft.address} placeholder="Flat, building, street, area, PIN" aria-required="true" onChange={(e) => set({ address: e.target.value })} />
        </>
      )}
      {type === "in-clinic" && (
        <p className="note" style={{ marginTop: 0 }}>Our care team picks a clinic near {draft.locationCity.trim() || "you"} and confirms it with you.</p>
      )}

      <h3 className="sec" style={{ marginTop: 16 }}>When?</h3>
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
];

function WhoStep({ draft, set, memberName, next }) {
  return (
    <div className="pad">
      <Progress n={4} />
      <h2>Who is this visit for?</h2>
      <p className="sub">The signed-in member</p>
      <div className="opt" aria-pressed="true">
        <span className="av" style={{ width: 40, height: 40, fontSize: 14 }}>{initials(memberName)}</span>
        <span>
          <b>{memberName || "Me"}</b>
          <small>Signed in member</small>
        </span>
      </div>

      <label className="lab" htmlFor="wl-symptoms">Describe the symptoms <span aria-hidden="true">*</span></label>
      <textarea id="wl-symptoms" className="field" rows={3} maxLength={SYMPTOMS_MAX} value={draft.symptoms} placeholder="e.g. Sore throat since last night" onChange={(e) => set({ symptoms: e.target.value })} aria-required="true" />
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
  // The Home tile sets the type for the whole booking; the address of a house call starts from the token's address.
  const [params] = useSearchParams();
  const type = visitTypeFrom(params.get("type"));

  const [step, setStep] = useState("location");
  const [draft, setDraft] = useState(() => ({ ...emptyDraft(type), address: type === "house-call" ? session?.user?.address || "" : "" }));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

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
      if (["slot_unavailable", "invalid_time", "invalid_address"].includes(code)) setStep("mode");
      if (["invalid_country", "invalid_state", "invalid_city"].includes(code)) setStep("location");
    } finally {
      setSending(false);
    }
  };

  // A type the partner has switched off (an old link or a typed URL) goes back to Home, where its tile is hidden.
  if (!typeOffered(type, session?.partner?.services)) return <Navigate to={base} replace />;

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
