// The box at the top of a case, as our own team sees it: the next thing to do. Partners never see this part.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CONFIG, fromCents, kind, missingText, money, needsPharmacy, onlyAmount, patientName, symbol, toCents } from './config.js';
import { usePortal } from './context.js';
import { patientMessage, useWhen, where } from './message.js';
import { dropDraft, keepDraft, readDraft } from './offerDraft.js';
import { reportPdf } from './papers.js';
import { Ask, Copy, Do, Facts, Field, PatientLink } from './parts.jsx';
import { agoText, clock, dateText, dayIn, dayText, exactText, moment, timeIn, townOf, zoneCity, zoneFor } from './places.js';
import ReportForm from './ReportForm.jsx';
import { useSwitches } from './switchContext.js';

const ALL_ZONES = Intl.supportedValuesOf?.('timeZone') || [CONFIG.homeZone, 'UTC'];
// A Direct Video link asks for a PIN. The PIN is not saved in the case and is not in the patient's message.
const PinNote = ({ link }) => (/\/direct-video-call\//i.test(link) ? <p className="hp-warn">This link needs a PIN. Send the patient PIN to the patient separately. It is not in the message, and the partner does not see it.</p> : null);
const isLink = (v) => /^https:\/\/\S+\.\S+/.test(v.trim());

// Which files the doctor may open. Only for a doctor of our list: the link in the email needs the doctor's own login.
function Share({ c, value, onChange }) {
  const { openFile } = usePortal(), docs = c.docs.filter((d) => !d.draft && d.kind !== 'receipt');
  return (
    <div className="hp-field is-wide" role="group" aria-label="Which files may the doctor open?"><span>Which files may the doctor open?</span>
      {docs.length ? docs.map((d) => <div className="hp-line" key={d.id}><label className="hp-tick"><input type="checkbox" checked={value.includes(d.id)} onChange={(e) => onChange(e.target.checked ? [...value, d.id] : value.filter((x) => x !== d.id))} />{d.name}</label><button type="button" className="hp-link" onClick={() => openFile(c, d)} aria-label={`Open ${d.name}`}>Open</button></div>) : <small>There are no files on this case.</small>}
      {docs.length > 0 && <small>Check that the file does not show the patient's name or contact details.</small>}</div>
  );
}
function OfferForm({ c, onClose }) {
  const { run, now, to } = usePortal(), { doctorEmail } = useSwitches();
  const o = c.offer || c.lastOffer, k = kind(c), city = townOf(c.place) || c.place.country || 'the patient’s place', currency = c.currency, sign = symbol(currency);
  const soon = Math.ceil((now + 36e5) / 18e5) * 18e5; // the next half hour, one hour from now
  const start = o?.at > now ? o.at : c.want > now ? c.want : soon;
  const [z, setZ] = useState(() => readDraft(c.id)?.z || c.place.zone || (c.place.code ? zoneFor(c.place.code, c.place.state, c.place.city) : CONFIG.homeZone));
  const [f, setF] = useState(() => ({
    doctorId: o?.doctorId || '', doctor: o?.doctor || '', field: o?.field || '', languages: o?.languages || '', typed: Boolean(o && !o.doctorId), other: o && !o.doctorId ? o.doctor : '', share: c.offer?.share || [],
    date: dayIn(start, z), time: timeIn(start, z), fee: o ? fromCents(o.fee) : '', cost: o?.cost ? fromCents(o.cost) : '', place: o?.place || '', note: o?.note || '', ...readDraft(c.id)?.f,
  }));
  useEffect(() => dropDraft(c.id), [c.id]); // it is in the boxes now
  const [tried, setTried] = useState(false);
  const set = (x) => setF({ ...f, ...x }), text = (key) => (ev) => set({ [key]: ev.target.value });
  const other = !f.typed && f.languages && c.patient.language && !f.languages.toLowerCase().split(', ').includes(c.patient.language.toLowerCase());
  const at = f.date && f.time ? moment(f.date, f.time, z) : 0, fee = toCents(f.fee), cost = f.cost ? toCents(f.cost) : 0, covered = c.gop && c.gop.currency === currency && fee > 0 && fee <= c.gop.limit;
  const e = { doctor: (f.typed ? f.other.trim().length < 3 : !f.doctorId) && 'Choose the doctor', at: !(at > now) && 'Choose a time that is still to come', fee: !(fee > 0) && 'Type the price', cost: Number.isNaN(cost) && 'Check this amount', place: k === 'clinic' && f.place.trim().length < 5 && 'Type the clinic and address' };
  const err = (x) => (tried ? e[x] || undefined : undefined);
  const send = async () => {
    setTried(true);
    if (Object.values(e).some(Boolean)) return;
    if (await run(c.id, 'offer', { doctorId: f.typed ? '' : f.doctorId, doctor: f.other.trim(), share: f.typed ? [] : f.share, at, zone: z, fee, cost, place: f.place.trim(), note: f.note.trim() }, covered ? 'Saved' : `Sent to ${c.partner}`)) onClose?.();
  };
  const find = <Link className="hp-button is-plain" to={`${to.one(c)}/doctor`} onClick={() => keepDraft(c.id, { f, z })}>{f.typed || !f.doctorId ? 'Find a doctor' : 'Change the doctor'}</Link>;
  const keep = fee > 0 && f.cost && cost >= 0 ? (fee >= cost ? `We keep ${money(fee - cost, currency)}. ` : `We lose ${money(cost - fee, currency)}. `) : '';
  return (
    <>
      <div className="hp-form is-small">
        <div className={'hp-field is-wide' + (err('doctor') ? ' is-bad' : '')} role="group" aria-label="Doctor"><span>Doctor</span>
          {f.typed ? <input aria-label="Doctor’s name" value={f.other} onChange={text('other')} maxLength={120} /> : f.doctorId && <b>{f.doctor}{f.field && `, ${f.field}`}</b>}
          <div className="hp-line">{find}<button type="button" className="hp-link" onClick={() => set({ typed: !f.typed })}>{f.typed ? 'Use a doctor from our list' : 'Another doctor (type the name)'}</button></div>
          {(err('doctor') || other) && <small>{err('doctor') || `This doctor does not speak ${c.patient.language}`}</small>}</div>
        <Field label="Day" error={err('at')}><input type="date" value={f.date} min={dayIn(now, z)} onChange={text('date')} /></Field>
        <Field label={`Time in ${city}`} help={at ? `${clock(timeIn(at, CONFIG.homeZone))} ${dayText(at, CONFIG.homeZone)}, ${CONFIG.homeZoneName}` : undefined}><input type="time" value={f.time} onChange={text('time')} /></Field>
        {!c.place.zone && <Field label="Time zone of the patient" wide help="This case has no time zone yet"><select value={z} onChange={(ev) => setZ(ev.target.value)}>{[...new Set([z, ...ALL_ZONES])].map((x) => <option key={x} value={x}>{zoneCity(x)} ({x.split('/')[0]})</option>)}</select></Field>}
        {k === 'clinic' && <Field label="Clinic and address" wide error={err('place')}><input value={f.place} onChange={text('place')} maxLength={300} /></Field>}
        <Field label={`Price for the partner (${sign})`} error={err('fee')}><input inputMode="decimal" value={f.fee} onChange={(ev) => set({ fee: onlyAmount(ev.target.value) })} /></Field>
        <Field label={`We pay the doctor (${sign})`} error={err('cost')} help={`${keep}The partner does not see this`}><input inputMode="decimal" value={f.cost} onChange={(ev) => set({ cost: onlyAmount(ev.target.value) })} /></Field>
        <Field label="Note for the partner" optional wide><input value={f.note} onChange={text('note')} maxLength={200} /></Field>
        {doctorEmail && !f.typed && f.doctorId && <Share c={c} value={f.share} onChange={(share) => set({ share })} />}
      </div>
      <div className="hp-line"><Do className="hp-button is-big" onDo={send}>{covered ? 'Save the change' : 'Send to the partner'}</Do>{onClose && <button type="button" className="hp-button is-plain is-big" onClick={onClose}>Go back</button>}</div>
      <p className="hp-note">{covered ? `The partner approved up to ${money(c.gop.limit, c.gop.currency)}, so they do not have to approve again.` : 'The partner must approve before the visit.'}{doctorEmail && (f.typed ? ' We have no email for this doctor, so please tell them yourself.' : f.doctorId ? ' We also send the doctor an email.' : '')}</p>
    </>
  );
}

// Until video links are made from the case, the team pastes the link it uses today
function LinkForm({ c, action, label, done, onClose }) {
  const { run } = usePortal();
  const [v, setV] = useState(''), [tried, setTried] = useState(false);
  const send = async () => { setTried(true); if (isLink(v) && await run(c.id, action, { videoLink: v.trim() }, done)) onClose?.(); };
  return <div className="hp-ask"><Field label="Video link for the patient" error={tried && !isLink(v) && 'Paste the full link. It starts with https://'} help="The partner sends it to the patient"><input type="url" value={v} onChange={(e) => setV(e.target.value)} placeholder="https://" maxLength={1000} /></Field><PinNote link={v} /><div className="hp-line"><Do className={'hp-button' + (onClose ? '' : ' is-big')} onDo={send}>{label}</Do>{onClose && <button type="button" className="hp-button is-plain" onClick={onClose}>Go back</button>}</div></div>;
}
const doctorInvite = (c) => `${CONFIG.siteName}, case ${c.no}. Video visit${c.offer ? ` ${exactText(c.offer.at, CONFIG.homeZone)}, ${CONFIG.homeZoneName}${c.place.zone ? ` (${exactText(c.offer.at, c.place.zone)} for the patient)` : ''}` : ''}. Link: ${c.link}`;
function Links({ c }) {
  const [open, setOpen] = useState(c.spareAsked > 0);
  return (
    <>
      <PinNote link={c.link} />
      {c.link && <div className="hp-two">
        <div><h3>{patientName(c)}</h3><PatientLink c={c} text={patientMessage(c)} /></div>
        <div><h3>{c.doctor || 'Doctor'}</h3><Copy text={doctorInvite(c)}>Copy the invite</Copy></div>
      </div>}
      {open || !c.link ? <LinkForm c={c} action="link" label={c.link ? 'Change the link' : 'Add the link'} done="Saved. The partner sees the new link" onClose={c.link ? () => setOpen(false) : undefined} /> : <p className="hp-note">The video does not work? <button type="button" className="hp-link" onClick={() => setOpen(true)}>Change the link</button></p>}
    </>
  );
}
function Check({ c }) {
  const { run, download, openFile } = usePortal();
  const [back, setBack] = useState(false), d = c.draft;
  return (
    <><h2>Check the report, then send it</h2>
      <Facts rows={[['Added by', d.by], ['Doctor found', d.found], ['Doctor advised', d.advice], ['Medicines', d.medicines || (d.rx === 'none' ? 'No medicine was needed' : '')]]} />
      <div className="hp-line"><button type="button" className="hp-button is-plain" onClick={() => download(reportPdf(c, d))}>Open the report</button>{c.docs.filter((x) => x.draft).map((x) => <button type="button" key={x.id} className="hp-button is-plain" onClick={() => openFile(c, x)}>{x.kind === 'prescription' ? 'Open the prescription' : 'Open the signed file'}</button>)}</div>
      {c.missing.length > 0 && <p className="hp-warn">Still missing: {missingText(c)}. You can ask in the chat below.</p>}
      {!back && <div className="hp-line"><Do className="hp-button is-big" onDo={() => run(c.id, 'release', {}, `Sent to ${c.partner}`)}>It is right. Send it</Do><button type="button" className="hp-button is-plain is-big" onClick={() => setBack(true)}>The doctor must change it</button></div>}
      <Ask open={back} label="What should the doctor change?" hint="For example, the prescription copy is not clear" button="Save" onClose={() => setBack(false)} onSend={(text) => run(c.id, 'sendBack', { text }, 'Saved. Please tell the doctor')} />
      <p className="hp-note">It goes to {c.partner}.</p></>
  );
}
// The report is optional, and can also come after the bill
function Report({ c }) {
  const [add, setAdd] = useState(false);
  if (c.draft && !c.sentBack) return <Check c={c} />;
  return <><h2>Add the report</h2>{c.sentBack && <p className="hp-warn">The doctor must change: {c.sentBack}</p>}
    {add ? <ReportForm c={c} onClose={() => setAdd(false)} /> : <><p>You do not need it for the bill. You can add it now, or after the bill is sent or paid.</p><button type="button" className="hp-button is-plain" onClick={() => setAdd(true)}>Add the report</button></>}</>;
}
function BillForm({ c, costs }) {
  const { run } = usePortal(), g = c.gop, currency = g?.currency || c.currency;
  const [v, setV] = useState(g || c.offer ? fromCents(g?.limit ?? c.offer.fee) : ''), [why, setWhy] = useState(''), [tried, setTried] = useState(false);
  const n = toCents(v), sum = n > 0 ? money(n, currency) : 'this price', over = !g || n > g.limit, e = { amount: !(n > 0) && 'Type the amount', why: over && why.trim().length < 5 && 'The partner needs a reason' };
  if (c.more?.state === 'asked') return <><h2>Waiting for the partner</h2><p>We asked {c.partner} to approve {money(c.more.amount, c.more.currency)}. {c.more.why}.</p></>;
  const send = () => {
    setTried(true);
    if (e.amount || e.why) return null;
    return over ? run(c.id, 'askMore', { amount: n, why }, 'We asked the partner') : run(c.id, 'bill', { amount: n }, `Bill sent to ${c.partner}`);
  };
  return (
    <><h2>Send the bill</h2>{c.more?.state === 'no' && <p className="hp-warn">The partner did not approve {money(c.more.amount, c.more.currency)}: {c.more.answer}</p>}
      {costs && <Facts rows={costs} />}
      <div className="hp-form is-small"><Field label={`Amount (${symbol(currency)})`} help={g ? `The partner approved up to ${money(g.limit, currency)}` : 'The partner did not approve a price yet'} error={tried && e.amount}><input inputMode="decimal" value={v} onChange={(ev) => setV(onlyAmount(ev.target.value))} /></Field>{over && <Field label={g ? 'Why did it cost more?' : 'What is this price for?'} error={tried && e.why}><input value={why} onChange={(ev) => setWhy(ev.target.value)} maxLength={160} /></Field>}</div>
      <Do className="hp-button is-big" onDo={send}>{over ? `Ask the partner to approve ${sum}` : `Send bill for ${sum}`}</Do>
      {!over && <p className="hp-note">{c.partner} sees the bill at once and has {CONFIG.billDays} days to pay.</p>}</>
  );
}

// The bill is sent. The partner can say that it is paid, but only the team marks it as paid.
function Payment({ c, kept }) {
  const { run, openUrl, openFile, api, now } = usePortal(), [no, setNo] = useState(false);
  const b = c.bill, p = c.payment, said = p?.state === 'said', open = c.stage === 'billed', day = (ts) => dateText(dayIn(ts, CONFIG.homeZone));
  return (
    <><h2>{!b ? 'This case is finished' : !open ? 'Finished and paid' : said ? 'Check the payment' : 'Waiting for payment'}</h2>
      {!b && <p>It was billed before the new dashboard. No bill is linked to it.</p>}
      {said && <p>{p.by} said that this bill is paid, {agoText(p.at, now)}. Look if we got the money.</p>}
      {p?.state === 'no' && <p className="hp-warn">We told the partner that we did not get the payment: {p.answer}</p>}
      <Facts rows={[b && ['Bill', b.no], said && ['Payment date', dateText(p.date)], said && ['Payment reference', p.ref || 'Not given'], said && ['Receipt', p.receipt ? <button type="button" className="hp-link" onClick={() => openFile(c, p.receipt)}>{p.receipt.name}</button> : 'Not given'], b?.due > 0 && open && ['Pay by', day(b.due)], ...kept]} />
      {b && !no && <div className="hp-line">{open && <Do className="hp-button is-big" onDo={() => run(c.id, 'paid', {}, 'Marked as paid')}>Mark as paid</Do>}{said && <button type="button" className="hp-button is-plain is-big" onClick={() => setNo(true)}>We did not get it</button>}<Do className={'hp-button is-plain' + (open ? ' is-big' : '')} onDo={() => openUrl(() => api.billUrl(b.id), 'The bill did not open. Try again.')}>Download the bill</Do></div>}
      <Ask open={no && said} label="Why? The partner sees this" hint="For example, no payment with this reference" button="Send to the partner" onClose={() => setNo(false)} onSend={async (text) => { if (await run(c.id, 'notPaid', { text }, 'Sent. The partner can see it')) setNo(false); }} /></>
  );
}

// Was the doctor told? The email itself is sent by the server.
function DoctorEmail({ c }) {
  const who = c.doctor || 'the doctor';
  if (c.doctorEmail === 'sent') return <p className="hp-note">We sent {who} an email.</p>;
  if (c.doctorEmail === 'none') return <p className="hp-warn">No email was sent to {who}, because we have no email for them. Please tell them yourself.</p>;
  return c.doctorEmail === 'failed' ? <p className="hp-warn">The email to {who} did not go out. Please tell them yourself.</p> : null;
}

export default function TeamNow({ c }) {
  const { run } = usePortal();
  const when = useWhen(), [change, setChange] = useState(() => c.stage !== 'sent' && Boolean(readDraft(c.id)));
  const k = kind(c), video = k === 'video', name = patientName(c);
  const edit = <button type="button" className="hp-link" onClick={() => setChange(true)}>Change the doctor, time or price</button>;
  const visit = [['Doctor', c.doctor], ['When', when(c)], !video && where(c), needsPharmacy(c.place.code) && ['Pharmacy', c.place.pharmacy || 'Not chosen yet']];
  const pays = c.bill || (c.offer && { amount: c.offer.fee, currency: c.offer.currency }), cost = c.offer?.cost, same = pays && c.offer && pays.currency === c.offer.currency;
  const kept = [pays && ['Partner pays', money(pays.amount, pays.currency)], c.offer && ['We pay the doctor', cost ? money(cost, c.offer.currency) : 'Not filled in'], same && cost > 0 && ['We keep', money(pays.amount - cost, pays.currency)]];
  const box = (x) => <section className="hp-card hp-now">{x}</section>;
  const after = (bill) => <>{box(bill)}{!c.report && <section className="hp-card"><Report c={c} /></section>}</>;
  if (change) return box(<><h2>Change the visit</h2><OfferForm c={c} onClose={() => setChange(false)} /></>);
  switch (c.stage) {
    case 'sent': return box(<><h2>{c.again ? 'Find another option' : 'Find a doctor'}</h2>{c.again && <p className="hp-warn">The partner asked for: {c.again}</p>}<p>{name} asked for {c.want ? `${exactText(c.want, c.place.zone || CONFIG.homeZone).replace('on ', '')}, their time` : c.wantText || 'a visit as soon as possible'}.</p><OfferForm c={c} /></>);
    case 'offer': return box(<><h2>Waiting for the partner to approve</h2><Facts rows={[...visit, ...kept]} /><DoctorEmail c={c} /><p className="hp-note">{edit}</p></>);
    case 'approved': return box(<><h2>The partner approved. {video ? 'Add the video link' : 'Confirm the visit'}</h2><Facts rows={[...visit, c.gop && ['Approved', `Up to ${money(c.gop.limit, c.gop.currency)} by ${c.gop.by}`], ['GOP number', c.gop?.ref]]} /><DoctorEmail c={c} />{video ? <LinkForm c={c} action="open" label="Add the video link" done="Saved. The partner can send the link" /> : <Do className="hp-button is-big" onDo={() => run(c.id, 'open', {}, 'Confirmed. The partner can see it')}>{k === 'house' ? 'The doctor said yes' : 'The clinic said yes'}</Do>}<p className="hp-note">{edit}</p></>);
    case 'ready': return box(<><h2>{c.spareAsked > 0 ? 'Change the video link' : 'The visit is booked'}</h2>{c.spareAsked > 0 && <p className="hp-warn">The partner said that the video link does not work.</p>}<Facts rows={visit} /><DoctorEmail c={c} />{video && <Links c={c} key={c.link} />}<div className="hp-after"><p>Has the visit started?</p><Do className="hp-button is-plain" onDo={() => run(c.id, 'start', {}, 'Visit started')}>Yes, it started</Do></div><p className="hp-note">{edit}</p></>);
    case 'live': return box(<><h2>The visit is going on</h2>{c.spareAsked > 0 && <p className="hp-warn">The partner said that the video link does not work.</p>}<Facts rows={visit} />{video && <Links c={c} key={c.link} />}<div className="hp-after"><p>Is the visit finished?</p><Do onDo={() => run(c.id, 'finish', {}, 'Visit finished')}>Yes, it is finished</Do></div></>);
    case 'report': case 'check': case 'done': return after(<BillForm c={c} costs={cost > 0 && [['We pay the doctor', money(cost, c.offer.currency)]]} key={`${c.gop?.limit} ${c.more?.state}`} />);
    case 'billed': case 'paid': return after(<Payment c={c} kept={kept} />);
    default: return box(<><h2>This case is cancelled</h2>{c.cancelled && <p>{c.cancelled}</p>}<DoctorEmail c={c} /></>);
  }
}
