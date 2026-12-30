import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { COUNTRIES } from '../../components/PhoneInputField';
import { fullName, GENDERS, initials, kind, money, needsPharmacy, service, urgency } from './config.js';
import Chat from './Chat.jsx';
import { usePortal } from './context.js';
import Docs from './Docs.jsx';
import { BirthDate, Phone } from './inputs.jsx';
import { Ask, Do, Facts, Field, Icon, LongText, Page, Steps, Story } from './parts.jsx';
import { ageOn, agoText, birthDate, dateText, joinPhone, placeFull, splitPhone } from './places.js';
import { status } from './status.js';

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
    <section className="hp-card hp-about" aria-label="Patient">
      <div className="hp-between"><p>Case ID</p>{can && !f && <button type="button" className="hp-link" onClick={open}>Change</button>}</div>
      <p className="hp-caseno">{c.no}</p>
      <div className="hp-person"><span aria-hidden="true">{initials(c) || <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" size={22} width={2} />}</span><div><h2>{fullName(c)}</h2><p>{service(c.service).name}{team && c.partner && `, from ${c.partner}`}</p>{c.urgency !== 'routine' && <p className="hp-red">{urgency(c.urgency).name}</p>}</div></div>
      {f ? <div className="hp-form is-small">
        <Field label="Full name" wide><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" maxLength={90} /></Field>
        <Field label="Gender" wide><select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">Choose</option>{[...new Set([...GENDERS, f.gender])].filter(Boolean).map((g) => <option key={g}>{g}</option>)}</select></Field>
        <div className="hp-field is-wide" role="group" aria-label="Date of birth"><span>Date of birth</span><BirthDate value={f} onChange={(x) => setF({ ...f, ...x })} bad={false} /></div>
        <div className="hp-field is-wide" role="group" aria-label="Phone"><span>Phone</span><Phone dial={f.dial} prefix={f.prefix} number={f.phone} onChange={(x) => setF({ ...f, ...x })} /></div>{boxes.map(([k, l, max]) => <Field key={k} label={l}><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} maxLength={max} /></Field>)}<div className="hp-line is-wide"><Do onDo={save}>Save</Do><button type="button" className="hp-button is-plain" onClick={() => setF(null)}>Go back</button></div></div>
        : <Facts rows={[['Phone', c.patient.phone && <a href={`tel:${c.patient.phone.replace(/[^\d+]/g, '')}`}>{c.patient.phone}</a>], ['Email', c.patient.email], ['Date of birth', c.patient.dob && `${dateText(c.patient.dob)} (${ageOn(c.patient.dob)} years)`], ['Gender', c.patient.gender], ['Language', c.patient.language], ['What is wrong', c.problem && <LongText text={c.problem.replace(/^./, (x) => x.toUpperCase())} />], ['Where', placeFull(c.place)], ['Address', c.place.address], ['Pharmacy', c.place.pharmacy], [team ? 'Partner’s reference' : 'Your reference', c.ref], ['Policy number', c.policy], c.gop && ['Approved', `Up to ${money(c.gop.limit, c.gop.currency)}${c.gop.ref ? ` (${c.gop.ref})` : ''}`]]} />}
    </section>
  );
}
function Notes({ c }) {
  const { run, now } = usePortal();
  const [t, setT] = useState('');
  return (
    <section className="hp-card hp-teamnotes"><h2>Notes for our team</h2><p className="hp-note">The partner cannot see these.</p>{c.notes.length > 0 && <ul className="hp-notes">{c.notes.map((n, i) => <li key={i}><p>{n.text}</p><small>{n.at ? `${n.who}, ${agoText(n.at, now)}` : 'From the old page'}</small></li>)}</ul>}
      <form className="hp-send" onSubmit={async (e) => { e.preventDefault(); if (t.trim() && await run(c.id, 'note', { text: t.trim() }, 'Note saved')) setT(''); }}><div className="hp-field"><input aria-label="Write a note" placeholder="Write a note" value={t} onChange={(e) => setT(e.target.value)} maxLength={500} /></div><button className="hp-button is-plain">Save note</button></form></section>
  );
}

function OneCase(props) {
  const { c, Now } = props;
  const { side, to, run } = usePortal();
  const [cancel, setCancel] = useState(false), [chat, setChat] = useState(false), cancelButton = useRef(null);
  const team = side === 'team';
  // The server has the same rule: a partner can cancel only before they approve the price
  const can = ['sent', 'offer', ...(team ? ['approved', 'ready', 'live'] : [])].includes(c.stage);
  const goBack = () => { setCancel(false); cancelButton.current?.focus(); };
  // One box for everything after the visit, so what somebody is typing there stays when the step changes
  const box = ['report', 'check', 'done', 'billed', 'paid'].includes(c.stage) ? 'after' : c.stage;
  return (
    <>
    <Page one>
      <div className="hp-caseline">
        <Link className="hp-button hp-backto" to={to.home}><Icon d="M19 12H5M11 6l-6 6 6 6" size={22} width={2.4} />Back to all cases</Link>
        {can && <button type="button" ref={cancelButton} className="hp-button is-red" aria-expanded={cancel} onClick={() => (cancel ? goBack() : setCancel(true))}>Cancel this case</button>}
      </div>
      {can && cancel && <section className="hp-card"><Ask open label="Why do you want to cancel?" hint="" quick={['The patient feels better', 'The patient went to a hospital', 'Sent by mistake']} button="Cancel the case" onClose={goBack} onSend={async (text) => { if (await run(c.id, 'cancel', { text }, 'The case is cancelled')) setCancel(false); }} /></section>}
      <h1 className="hp-sr">{fullName(c)}, case {c.no}: {status(c, side).text}</h1>
      <div className={'hp-case' + (c.stage === 'cancelled' ? ' has-no-steps' : '')}>
        <div className="hp-case-now"><Now key={box} c={c} /></div>
        <Steps c={c} />
        <Docs c={c} />
        <div className="hp-case-side"><Details c={c} />{team && <><Notes c={c} /><Story c={c} /></>}</div>
      </div>
      {!team && <Story c={c} />}
    </Page>
    <Chat c={c} open={chat} setOpen={setChat} />
    </>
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
