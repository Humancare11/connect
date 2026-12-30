import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { COUNTRIES } from '../../components/PhoneInputField';
import { fullName, GENDERS, kind, missingText, money, needsPharmacy, service, urgency } from './config.js';
import { usePortal } from './context.js';
import Docs from './Docs.jsx';
import { BirthDate, Phone } from './inputs.jsx';
import { Ask, Do, Facts, Field, Page, Pill, Steps, Story, Talk } from './parts.jsx';
import { ageOn, agoText, birthDate, dateText, joinPhone, placeFull, placeText, splitPhone } from './places.js';

const EDIT = ['name', 'gender', 'email', 'language', 'address', 'pharmacy', 'ref', 'policy'];
function Details({ c }) {
  const { side, run, say } = usePortal(), team = side === 'team';
  const [f, setF] = useState(null);
  const can = !['paid', 'cancelled', 'billed'].includes(c.stage), us = needsPharmacy(c.place.code);
  const open = () => { const t = c.patient.phone, p = splitPhone(t, c.patient.phoneCountry, COUNTRIES) || { dial: 'IN', prefix: '91', phone: t.replace(/\D/g, '') }; const [year, month, day] = (c.patient.dob || '--').split('-').map((x) => String(+x || '')); setF({ ...p, was: p, name: c.patient.name, gender: c.patient.gender, day, month, year, email: c.patient.email, language: c.patient.language, address: c.place.address, pharmacy: c.place.pharmacy, ref: c.ref, policy: c.policy }); };
  const half = f && !birthDate(f) && (f.day || f.month || f.year);
  const save = async () => {
    if (half) return say('Choose the day, month and year of birth, or none of them.', true);
    const data = Object.fromEntries(EDIT.map((k) => [k, f[k].trim()]));
    data.dob = birthDate(f);
    // A number that nobody touched is saved as it was
    const same = f.dial === f.was.dial && f.phone === f.was.phone;
    data.phone = same ? c.patient.phone : joinPhone(f);
    if (!same) data.phoneCountry = data.phone && f.dial;
    if (await run(c.id, 'edit', data, 'Saved')) setF(null);
  };
  const boxes = [['email', 'Email', 120], ['language', 'Language', 60], kind(c) !== 'video' && ['address', 'Address', 160], us && ['pharmacy', 'Pharmacy', 200], ['ref', team ? 'Partner’s reference' : 'Your reference', 60], ['policy', 'Policy number', 60]].filter(Boolean);
  return (
    <section className="hp-card">
      <div className="hp-between"><h2>Patient</h2>{can && !f && <button type="button" className="hp-link" onClick={open}>Change</button>}</div>
      {!f && c.missing.length > 0 && <p className="hp-warn">Missing: {missingText(c)}.{can && ' You can add it with “Change”.'}</p>}
      {f ? <div className="hp-form is-small">
        <Field label="Full name" wide><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" maxLength={90} /></Field>
        <Field label="Gender" wide><select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">Choose</option>{[...new Set([...GENDERS, f.gender])].filter(Boolean).map((g) => <option key={g}>{g}</option>)}</select></Field>
        <div className="hp-field is-wide" role="group" aria-label="Date of birth"><span>Date of birth</span><BirthDate value={f} onChange={(x) => setF({ ...f, ...x })} bad={false} /></div>
        <div className="hp-field is-wide" role="group" aria-label="Phone"><span>Phone</span><Phone dial={f.dial} prefix={f.prefix} number={f.phone} onChange={(x) => setF({ ...f, ...x })} /></div>{boxes.map(([k, l, max]) => <Field key={k} label={l}><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} maxLength={max} /></Field>)}<div className="hp-line is-wide"><Do onDo={save}>Save</Do><button type="button" className="hp-button is-plain" onClick={() => setF(null)}>Go back</button></div></div>
        : <Facts rows={[['Name', fullName(c)], ['Date of birth', c.patient.dob && `${dateText(c.patient.dob)} (${ageOn(c.patient.dob)} years)`], ['Gender', c.patient.gender], ['Phone', c.patient.phone && <a href={`tel:${c.patient.phone.replace(/[^\d+]/g, '')}`}>{c.patient.phone}</a>], ['Email', c.patient.email], ['Language', c.patient.language], ['What is wrong', c.problem.replace(/^./, (x) => x.toUpperCase())], ['Where', placeFull(c.place)], ['Address', c.place.address], ['Pharmacy', c.place.pharmacy || (c.missing.includes('pharmacy') && <b className="hp-red">Missing</b>)], [team ? 'Partner’s reference' : 'Your reference', c.ref], ['Policy number', c.policy], c.gop && ['Approved', `Up to ${money(c.gop.limit, c.gop.currency)}${c.gop.ref ? ` (${c.gop.ref})` : ''}`]]} />}
    </section>
  );
}
function Notes({ c }) {
  const { run, now } = usePortal();
  const [t, setT] = useState('');
  return (
    <section className="hp-card"><h2>Notes for our team</h2><p className="hp-note">The partner cannot see these.</p>{c.notes.length > 0 && <ul className="hp-notes">{c.notes.map((n, i) => <li key={i}><p>{n.text}</p><small>{n.at ? `${n.who}, ${agoText(n.at, now)}` : 'From the old page'}</small></li>)}</ul>}
      <form className="hp-send" onSubmit={async (e) => { e.preventDefault(); if (t.trim() && await run(c.id, 'note', { text: t.trim() }, 'Note saved')) setT(''); }}><Field label="Write a note"><input value={t} onChange={(e) => setT(e.target.value)} maxLength={500} /></Field><button className="hp-button is-plain">Save note</button></form></section>
  );
}

function OneCase(props) {
  const { c, Now } = props;
  const { side, to, run } = usePortal();
  const [cancel, setCancel] = useState(false);
  const team = side === 'team', place = placeText(c.place);
  const can = ['sent', 'offer', 'approved', 'ready', ...(team ? ['live'] : [])].includes(c.stage);
  // One box for everything after the visit, so what somebody is typing there stays when the step changes
  const box = ['report', 'check', 'done', 'billed', 'paid'].includes(c.stage) ? 'after' : c.stage;
  return (
    <Page>
      <div className="hp-top"><p className="hp-back"><Link to={to.home}>Back to all cases</Link></p>
        <h1>{fullName(c)} <Pill c={c} /></h1><p>{service(c.service).name}{place && ` in ${place}`}{c.urgency !== 'routine' && <b className="hp-red">, {urgency(c.urgency).name.toLowerCase()}</b>}. Case <span className="hp-no">{c.no}</span>{team && c.partner && `, from ${c.partner}`}.</p></div>
      <Steps c={c} />
      <div className="hp-cols">
        <div><Now key={box} c={c} /><Talk c={c} />{team && <Notes c={c} />}</div>
        <div><Details c={c} /><Docs c={c} /><Story c={c} />
          {can && (cancel ? <section className="hp-card"><Ask open label="Why do you want to cancel?" hint="" quick={['The patient feels better', 'The patient went to a hospital', 'Sent by mistake']} button="Cancel the case" onClose={() => setCancel(false)} onSend={async (text) => { if (await run(c.id, 'cancel', { text }, 'The case is cancelled')) setCancel(false); }} /></section> : <button type="button" className="hp-link" onClick={() => setCancel(true)}>Cancel this case</button>)}</div>
      </div>
    </Page>
  );
}
// eslint-disable-next-line react-refresh/only-export-components
export function useCase(id) {
  const { side, api } = usePortal();
  return useQuery({ queryKey: ['partner-portal', side, 'case', id], queryFn: () => api.open(id), staleTime: 0, refetchOnWindowFocus: true, retry: (n, e) => !(e?.response?.status < 500) && n < 2 });
}
// `Now` is the box at the top: what is happening, and the one thing to do. Each side has its own.
export default function CasePage({ Now }) {
  const { id } = useParams(), { to } = usePortal();
  const { data, error, refetch } = useCase(id);
  if (data) return <OneCase key={data.id} c={data} Now={Now} />;
  if (!error) return <Page><p className="hp-note" role="status">Opening the case</p></Page>;
  return error.response?.status === 404
    ? <Page><div className="hp-top"><h1>We cannot find this case</h1><p><Link to={to.home}>Go to all cases</Link></p></div></Page>
    : <Page><div className="hp-top"><h1>The case did not open</h1><p>Check your internet and try again.</p></div><div className="hp-line"><Do onDo={() => refetch()}>Try again</Do></div></Page>;
}
