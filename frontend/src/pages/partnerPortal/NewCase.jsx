import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CONFIG, GENDERS, needsPharmacy, NO_NAME, service, urgency } from './config.js';
import { usePortal } from './context.js';
import { BirthDate, City, Phone } from './inputs.jsx';
import { changed, EMPTY, faults, NAMES, notFilled, STEP, toServer } from './newCaseForm.js';
import { Field, Page, Progress } from './parts.jsx';
import { birthDate as dobOf, COUNTRIES, clock, countryName, dateText, dayIn, exactText, joinPhone, moment, placeFull, sameClock, stateWord, statesOf, timeIn, zoneCity, zonesIn } from './places.js';

const LANGS = ['English', 'Arabic', 'Chinese', 'Dutch', 'French', 'German', 'Hindi', 'Italian', 'Japanese', 'Malayalam', 'Polish', 'Portuguese', 'Russian', 'Spanish', 'Tamil', 'Thai', 'Turkish'];
const LAST = NAMES.length;
// What was typed stays here if someone looks at another page first. It is never written to the device, and it belongs to
// one person: `who` is the account that typed it.
let kept = null;
const fresh = (who) => ({ who, f: EMPTY, reached: 1, files: [], requestId: crypto.randomUUID() });

const Choice = ({ name, value, list, onChange }) => <div className="hp-choice">{list.map(([v, t]) => <label key={v} className={value === v ? 'is-on' : ''}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />{t}</label>)}</div>;

const about = (f) => [f.name.trim() || NO_NAME, f.gender.toLowerCase(), dobOf(f) && `born ${dateText(dobOf(f))}`].filter(Boolean).join(', ');
const contact = (f) => [joinPhone(f), f.email.trim()].filter(Boolean).join(', ');

export default function NewCase() {
  const { side, me, api, upload, to, say, now, reason } = usePortal();
  const go = useNavigate(), client = useQueryClient(), [query, setQuery] = useSearchParams();
  const team = side === 'team', who = `${side} ${me.company} ${me.name}`;
  const [start] = useState(() => { if (kept?.who !== who) kept = fresh(who); return kept; });
  const [f, setF] = useState(start.f), [files, setFiles] = useState(start.files), [reached, setReached] = useState(start.reached);
  const [tried, setTried] = useState(0), [busy, setBusy] = useState(false);
  const form = useRef(null), title = useRef(null), opened = useRef(false), sending = useRef(false), saved = useRef(new Map());
  const { data: partners = [] } = useQuery({ queryKey: ['partner-portal', side, 'partners'], queryFn: api.partners, enabled: team });
  const set = (change) => setF((x) => changed(x, change));
  useEffect(() => { if (kept) Object.assign(kept, { f, files, reached }); }, [f, files, reached]);
  const wrong = faults(f, team, now);
  const firstWrong = Math.min(LAST, ...Object.keys(wrong).map((k) => STEP[k]));
  // The step is in the address (?step=2), so the browser's Back button goes one step back. Only Next or Change moves on.
  const step = Math.min(Math.max(1, +query.get('step') || 1), reached, firstWrong);
  const errors = tried === step ? Object.fromEntries(Object.entries(wrong).filter(([k]) => STEP[k] === step)) : {};
  const goStep = (n) => { setTried(0); setReached((x) => Math.max(x, n)); setQuery(n === 1 ? {} : { step: String(n) }); };
  useEffect(() => { if (!opened.current) { opened.current = true; return; } window.scrollTo(0, 0); title.current?.focus({ preventScroll: true }); }, [step]);
  const kind = service(f.service).kind, place = { ...f, code: f.country, city: kind === 'video' ? '' : f.city };
  const zones = useMemo(() => (f.country ? zonesIn(f.country).map((z) => (f.zone && sameClock(z, f.zone) ? f.zone : z)) : []), [f.country, f.zone]), states = statesOf(f.country);
  const on = (k) => (e) => set({ [k]: e.target.value });
  const wrap = (k) => ({ error: errors[k] });
  const bad = (k) => ({ 'aria-invalid': errors[k] ? true : undefined });

  async function next(e) {
    e.preventDefault();
    if (sending.current) return;
    if (Object.keys(wrong).some((k) => STEP[k] === step)) { setTried(step); requestAnimationFrame(() => form.current?.querySelector('[aria-invalid]')?.focus()); return; }
    if (step < LAST) return goStep(step + 1);
    sending.current = true; setBusy(true);
    try {
      // A file that was already saved is not sent again when the button is pressed a second time.
      for (const x of files) if (!saved.current.has(x)) { const done = await upload([x]); if (!done) return; saved.current.set(x, done[0]); }
      const c = await api.create(toServer(f, start.requestId, files.map((x) => saved.current.get(x))));
      kept = null;
      client.setQueryData(['partner-portal', side, 'case', c.id], c);
      client.invalidateQueries({ queryKey: ['partner-portal', side, 'list'] });
      say(team ? 'Case added' : 'Case sent'); go(to.one(c), { replace: true });
    } catch (err) {
      say(reason(err, 'The case was not sent. Check your internet and press the button again. What you typed is still here.'), true);
    } finally { sending.current = false; setBusy(false); }
  }
  const part = (n, name, text) => <div className="hp-part"><h3>{name}</h3><p>{text}</p><button type="button" className="hp-link" onClick={() => goStep(n)}>Change<span className="hp-sr"> {name}</span></button></div>;
  const heading = (t) => <h2 tabIndex={-1} ref={title}>{t}</h2>;
  const papers = [f.ref && `Reference ${f.ref}.`, f.policy && `Policy ${f.policy}.`, files.length > 0 && `${files.map((x) => x.name).join(', ')}.`].filter(Boolean).join(' ');
  return (
    <Page narrow>
      <div className="hp-top"><h1>{team ? 'Add a case' : 'Raise a case'}</h1></div>
      <Progress names={NAMES} done={step - 1} />

      <form className="hp-card hp-form" onSubmit={next} noValidate ref={form}>
        {step === 1 && <fieldset className="is-one">{heading('Who is the patient?')}
          <p className="hp-note is-wide">{team ? 'Only the partner is needed.' : 'You can leave any box empty.'} Missing details can be added later on the case page.</p>
          {team && <Field label="Which partner sent this case?" wide {...wrap('partner')}><select value={f.partner} onChange={on('partner')} {...bad('partner')}><option value="" disabled>Choose</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
          <Field label="Full name" size={8} {...wrap('name')}><input value={f.name} onChange={on('name')} autoComplete="off" maxLength={90} {...bad('name')} /></Field>
          <Field label="Gender" size={4} {...wrap('gender')}><select value={f.gender} onChange={on('gender')} {...bad('gender')}><option value="">Choose</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></Field>
          <div className={'hp-field is-6' + (errors.birth ? ' is-bad' : '')} role="group" aria-label="Date of birth"><span>Date of birth</span><BirthDate value={f} onChange={set} bad={!!errors.birth} />{errors.birth && <small>{errors.birth}</small>}</div>
          <div className={'hp-field is-6' + (errors.phone ? ' is-bad' : '')} role="group" aria-label="Phone"><span>Phone</span><Phone dial={f.dial} prefix={f.prefix} number={f.phone} onChange={set} bad={!!errors.phone} />{errors.phone && <small>{errors.phone}</small>}</div>
          <Field label="Email" size={8} {...wrap('email')}><input type="email" value={f.email} onChange={on('email')} autoComplete="off" maxLength={120} {...bad('email')} /></Field>
          <Field label="Language" size={4}><select value={f.language} onChange={on('language')}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></Field>
        </fieldset>}

        {step === 2 && <fieldset>{heading('What is the problem?')}
          <div className="hp-field is-wide" role="group" aria-label="Kind of visit"><span>Kind of visit</span><Choice name="service" value={f.service} list={CONFIG.services.map((s) => [s.id, s.name])} onChange={(v) => set({ service: v })} /></div>
          <Field label="What is wrong?" wide {...wrap('problem')}><textarea rows={2} value={f.problem} onChange={on('problem')} maxLength={300} {...bad('problem')} /></Field>
          <div className="hp-field is-wide" role="group" aria-label="How urgent is it?"><span>How urgent is it?</span><Choice name="urgency" value={f.urgency} list={CONFIG.urgency.map((u) => [u.id, u.name])} onChange={(v) => set({ urgency: v })} />{f.urgency === 'emergency' && <p className="hp-warn">If the patient’s life may be in danger, call the local ambulance first. Then send this case.</p>}</div>
        </fieldset>}

        {step === 3 && <fieldset>{heading('Where and when?')}
          <Field label="Country" help={f.country && !f.countryByHand ? 'Filled in from the phone number. Change it if the patient is in another country.' : undefined} {...wrap('country')}><select value={f.country} onChange={on('country')} {...bad('country')}><option value="" disabled>Choose</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
          {states.length > 0 && <Field label={stateWord(f.country)} {...wrap('state')}><select value={f.state} onChange={on('state')} {...bad('state')}><option value="" disabled>Choose</option>{states.map((x) => <option key={x}>{x}</option>)}</select></Field>}
          {kind !== 'video' && f.country && (f.state || !states.length) && <City key={f.country + f.state} label="City" country={f.country} state={f.state} value={f.city} onChange={(city) => set({ city })} error={errors.city} />}
          {kind !== 'video' && <Field label="Hotel or street address" optional={kind !== 'house'} wide={!states.length || !f.state} {...wrap('address')}><input value={f.address} onChange={on('address')} autoComplete="off" maxLength={160} {...bad('address')} /></Field>}
          {needsPharmacy(f.country) && <div className={'hp-field is-wide' + (errors.pharmacy ? ' is-bad' : '')} role="group" aria-label="Which pharmacy?"><span>Which pharmacy?</span>
            <Choice name="pharmacyBy" value={f.pharmacyBy} list={[['type', 'I know the pharmacy'], ['later', 'Add later']]} onChange={(v) => set({ pharmacyBy: v })} />
            {f.pharmacyBy === 'type' ? <><input aria-label="Pharmacy name and address" placeholder="Name, street and city" value={f.pharmacy} onChange={on('pharmacy')} autoComplete="off" maxLength={200} {...bad('pharmacy')} />{errors.pharmacy && <small>{errors.pharmacy}</small>}<small className="is-help">Prices differ in {countryName(f.country)}, so the patient may want to choose. <a className="hp-link" href={`https://www.google.com/maps/search/${encodeURIComponent(`pharmacy in ${placeFull(place)}`)}`} target="_blank" rel="noreferrer">See pharmacies on the map</a></small></>
              : <small>You can add it on the case page, before the visit.</small>}
          </div>}
          <div className={'hp-field is-wide' + (errors.when ? ' is-bad' : '')} role="group" aria-label="When?"><span>When?</span><Choice name="when" value={f.when} list={[['soon', 'As soon as possible'], ['pick', 'On a day and time']]} onChange={(v) => set({ when: v })} />{f.when === 'pick' && <div className="hp-date is-when"><input type="date" aria-label="Day" value={f.date} min={dayIn(now, f.zone || me.zone)} onChange={on('date')} {...bad('when')} /><input type="time" aria-label="Time, where the patient is" value={f.time} onChange={on('time')} {...bad('when')} /><p>Time where the patient is</p></div>}{errors.when && <small>{errors.when}</small>}</div>
          {zones.length > 1 && f.when === 'pick' && <Field label="Their time zone" wide help={`It is ${clock(timeIn(now, f.zone))} there now`}><select value={f.zone} onChange={on('zone')}>{!zones.includes(f.zone) && <option value={f.zone}>{zoneCity(f.zone)}</option>}{zones.map((z) => <option key={z} value={z}>{zoneCity(z)}, {clock(timeIn(now, z))}</option>)}</select></Field>}
        </fieldset>}

        {step === 4 && <fieldset>{heading('Papers')}
          <Field label={team ? 'Their reference number' : 'Your reference number'} optional><input value={f.ref} onChange={on('ref')} maxLength={40} /></Field>
          <Field label="Policy number" optional><input value={f.policy} onChange={on('policy')} maxLength={60} /></Field>
          <Field label="Files, such as reports or a GOP letter" optional wide help={files.length ? `Added: ${files.map((x) => x.name).join(', ')}` : undefined}><input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.txt" onChange={(e) => setFiles([...e.target.files].slice(0, 10))} /></Field>
          <Field label="Anything else we should know" optional wide><textarea rows={2} value={f.note} onChange={on('note')} maxLength={1000} /></Field>
        </fieldset>}

        {step === LAST && <fieldset>{heading('Is everything right?')}
          <div className="hp-review">
            {part(1, 'Patient', <>{team && `${partners.find((p) => p.id === f.partner)?.name || ''}. `}{about(f)}. Speaks {f.language}.{contact(f) && <><br />{contact(f)}</>}</>)}
            {part(2, 'Problem', <>{service(f.service).name} for {f.problem.trim().replace(/[.\s]+$/, '')}. {urgency(f.urgency).name}.</>)}
            {part(3, 'Place and time', <>{kind !== 'video' && f.address ? `${f.address}, ` : ''}{placeFull(place)}.<br />{f.when === 'pick' && f.zone ? `${exactText(moment(f.date, f.time, f.zone), f.zone).replace(/^on /, '')}, their time` : 'As soon as possible'}.{needsPharmacy(f.country) && <><br />Pharmacy: {f.pharmacyBy === 'later' ? 'you add it later' : f.pharmacy}.</>}</>)}
            {part(4, 'Papers', <>{papers}{f.note.trim() ? <>{papers && <br />}Note: {f.note.trim()}</> : !papers && 'None.'}</>)}
          </div>
          {notFilled(f).length > 0 && <p className="hp-warn is-wide">Missing: {notFilled(f).join(', ')}. You can send the case now and add this later.</p>}
          <label className={'hp-tick is-agree' + (errors.agree ? ' is-bad' : '')}><input type="checkbox" checked={f.agree} onChange={(e) => set({ agree: e.target.checked })} {...bad('agree')} /><span>The patient agreed to share these details with {CONFIG.siteName}.{errors.agree && <small>{errors.agree}</small>}</span></label>
        </fieldset>}

        <div className="hp-line hp-move">{step > 1 && <button type="button" className="hp-button is-plain is-big" onClick={() => goStep(step - 1)}>Back</button>}<button className="hp-button is-big" aria-disabled={busy}>{step < LAST ? 'Next' : busy ? 'Sending' : team ? 'Add this case' : 'Send this case'}</button></div>
      </form>
    </Page>
  );
}
