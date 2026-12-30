// The box at the top of a case, as the partner sees it: what is happening, and the one thing to do.
import { useEffect, useState } from 'react';
import { openQuestion } from './chat.js';
import { atStart, CONFIG, fromCents, inText, kind, missingText, money, onlyAmount, symbol, toBill, toCents } from './config.js';
import { usePortal } from './context.js';
import { FileField } from './Docs.jsx';
import { fromText, patientMessage, useWhen, where } from './message.js';
import { reportPdf } from './papers.js';
import { Ask, Calm, Do, Facts, Field, PatientLink } from './parts.jsx';
import { dateText, dayIn } from './places.js';
import RoomBox from './RoomBox.jsx';
import { linkWorks } from './status.js';

function Offer({ c }) {
  const { run, say, upload } = usePortal();
  const when = useWhen(), o = c.offer;
  const [gop, setGop] = useState(false), [ref, setRef] = useState(c.ref || ''), [text, setText] = useState(fromCents(o.fee)), [file, setFile] = useState(null), [ask, setAsk] = useState(false);
  const limit = toCents(text), enough = limit >= o.fee;
  const approve = async () => {
    if (!enough) return say(`The limit must be ${money(o.fee, o.currency)} or more.`, true);
    const files = file ? await upload([file]) : [];
    if (files) await run(c.id, 'approve', { offer: o.id, limit, ref: gop ? ref.trim() : c.ref, files }, 'Approved. We now set up the visit');
  };
  return (
    <>
      <h2>We found a doctor. Do you approve?</h2>
      <Facts rows={[['Doctor', `${o.doctor}, ${o.field}`], ['When', when(c)], where(c), ['Price', <b className="hp-price">{money(o.fee, o.currency)}</b>], ['Note', o.note]]} />
      {gop && <div className="hp-form is-small"><Field label="Your GOP number" optional><input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} /></Field><Field label={`Approve up to (${symbol(o.currency)})`}><input inputMode="decimal" value={text} onChange={(e) => setText(onlyAmount(e.target.value))} /></Field><FileField label="GOP letter" name={file?.name} onPick={setFile} help="Not needed" /></div>}
      {!ask && <><div className="hp-line"><Do className="hp-button is-big" onDo={approve}>Approve {money(enough ? limit : o.fee, o.currency)}</Do><button type="button" className="hp-button is-plain is-big" onClick={() => setAsk(true)}>Ask for a change</button></div>
        <p className="hp-note">When you approve, you guarantee this payment (GOP). We never charge more without asking you. {!gop && <button type="button" className="hp-link" onClick={() => setGop(true)}>Add a GOP number or letter</button>}</p></>}
      <Ask open={ask} label="What should we change?" hint="For example, a later time" quick={['An earlier time', 'A later time', 'A lower price', 'A video visit instead', 'A female doctor']} button="Send to Humancare" onClose={() => setAsk(false)} onSend={(t) => run(c.id, 'again', { offer: o.id, text: t }, 'Sent. We are looking for another option')} />
    </>
  );
}
function More({ c }) {
  const { run } = usePortal();
  const [no, setNo] = useState(false), m = c.more, sum = money(m.amount, m.currency);
  return (
    <><h2>{c.gop ? 'The visit cost more. Do you approve?' : 'Do you approve the price?'}</h2>
      <Facts rows={[c.gop && ['You approved', money(c.gop.limit, c.gop.currency)], ['It cost', <b className="hp-price">{sum}</b>], ['Why', m.why]]} />
      {!no && <div className="hp-line"><Do className="hp-button is-big" onDo={() => run(c.id, 'approveMore', { amount: m.amount }, `Approved ${sum}`)}>Approve {sum}</Do><button type="button" className="hp-button is-plain is-big" onClick={() => setNo(true)}>No, I do not agree</button></div>}
      <Ask open={no} label="Tell us why" hint="For example, please send the receipt" button="Send to Humancare" onClose={() => setNo(false)} onSend={(text) => run(c.id, 'refuseMore', { text }, 'Sent. We will answer you')} /></>
  );
}
function Report({ c }) {
  const { download, openFile } = usePortal();
  const papers = c.docs.filter((d) => ['prescription', 'report'].includes(d.kind));
  return <><h2>The medical report is ready</h2><Facts rows={[['What the doctor found', c.report.found], ['What the doctor advised', c.report.advice], ['Medicines', c.report.medicines || (c.report.rx === 'none' ? 'No medicine was needed' : '')]]} /><div className="hp-line"><button type="button" className="hp-button is-big" onClick={() => download(reportPdf(c))}>Download the report</button>{papers.map((d) => <button type="button" key={d.id} className="hp-button is-plain is-big" onClick={() => openFile(c, d)}>{d.kind === 'prescription' ? 'Prescription' : 'Signed report'}</button>)}</div></>;
}
// "I have paid" only tells our team. The bill stays unpaid until they mark it as paid.
function PaidForm({ c, onClose }) {
  const { run, upload, now, me } = usePortal(), today = dayIn(now, me.zone);
  const [date, setDate] = useState(''), [ref, setRef] = useState(''), [file, setFile] = useState(null), [tried, setTried] = useState(false);
  const wrong = !date ? 'Choose the day of the payment' : date > today ? 'This day is in the future' : '';
  const send = async () => {
    setTried(true);
    if (wrong) return;
    const files = file ? await upload([file]) : [];
    if (files && await run(c.id, 'saidPaid', { date, ref: ref.trim(), files }, 'Thank you. We check the payment')) onClose();
  };
  return (
    <div className="hp-ask">
      <div className="hp-form is-small"><Field label="Payment date" error={tried && wrong}><input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Payment reference" optional><input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} /></Field><FileField label="Receipt (optional)" name={file?.name} onPick={setFile} /></div>
      <div className="hp-line"><Do onDo={send}>Send to Humancare</Do><button type="button" className="hp-button is-plain" onClick={onClose}>Go back</button></div>
    </div>
  );
}
function Bill({ c }) {
  const { openUrl, openFile, api } = usePortal(), [form, setForm] = useState(false);
  const b = c.bill, p = c.payment, said = p?.state === 'said', date = (ts) => ts && dateText(dayIn(ts, CONFIG.homeZone));
  const rows = said ? [['Payment date', dateText(p.date)], ['Payment reference', p.ref], ['Receipt', p.receipt && <button type="button" className="hp-link" onClick={() => openFile(c, p.receipt)}>{p.receipt.name}</button>]] : [b.paidAt ? ['Paid on', date(b.paidAt)] : ['Pay by', date(b.due)]];
  const ask = b.canSay && !form;
  return (
    <><h2>{b.paidAt ? 'The bill is paid' : said ? 'Waiting for us to confirm' : 'Please pay the bill'}</h2>
      {p?.state === 'no' && <p className="hp-warn">We did not get your payment: {p.answer}</p>}
      <Facts rows={[['Bill', b.no], ['Amount', <b className="hp-price">{money(b.amount, b.currency)}</b>], ...rows]} />
      {said && <p className="hp-calm">You told us that you paid. We check it, and then this bill shows “Paid”.</p>}
      <div className="hp-line"><Do className={'hp-button is-plain' + (b.paidAt || said ? '' : ' is-big')} onDo={() => openUrl(() => api.billUrl(b.id), 'The bill did not open. Try again.')}>Download the bill</Do>{ask && <button type="button" className="hp-button is-big" onClick={() => setForm(true)}>I have paid</button>}</div>
      {b.canSay && form && <PaidForm c={c} onClose={() => setForm(false)} />}</>
  );
}

export default function PartnerNow({ c, onChat }) {
  const { run, now, me } = usePortal();
  const when = useWhen(), name = inText(c), video = kind(c) === 'video', unseen = Boolean(c.report && !c.report.seen), asked = toBill(c) && c.more?.state === 'asked';
  useEffect(() => { if (!unseen) return undefined; const t = setTimeout(() => run(c.id, 'seeReport'), 1500); return () => clearTimeout(t); }, [c.id, unseen, run]);
  const need = c.missing.length > 0 && <p className="hp-warn">Still missing: {missingText(c)}. You can add it with “Change”, next to the case ID.</p>;
  // White when there is something to do, otherwise the green box
  const question = openQuestion(c);
  const box = (children, key) => <section className="hp-card hp-now" key={key}>{children}</section>;
  const visit = [['Doctor', c.doctor], ['When', when(c)], where(c), ['Note', c.offer?.note]];
  const wrong = video && (c.spareAsked ? <p className="hp-warn">We are fixing the video link.</p> : <p className="hp-note">The video does not open? <Do className="hp-link" onDo={() => run(c.id, 'askSpare', {}, 'Thank you. We are fixing it')}>Tell us</Do></p>);
  // The link to send, or when it comes. A room of our own also has a PIN.
  const works = linkWorks(c);
  const link = (big) => (works ? <>{c.video?.changed && <p className="hp-warn">The video link has changed. Please send {name} the new one. The old one is not used any more.</p>}{c.video?.room ? <RoomBox c={c} key={c.link} /> : <PatientLink c={c} text={patientMessage(c)} big={big} />}{wrong}</>
    : c.link ? <p className="hp-warn">This video link has ended. We make a new one, and you find it here.</p>
      : <p className="hp-calm">{now < c.video?.from ? fromText(c, me.zone, 'your time') : 'We add the video link here soon.'}</p>);
  const ask = (title, more) => (need || question ? box(<><h2>{title}</h2>{more}{need}</>, title) : <Calm title={title} key={title}>{more}</Calm>);
  const stage = () => { switch (c.stage) {
    case 'sent': return ask('We are finding a doctor', <>{c.again && <p>You asked for: {c.again}.</p>}<p>We send you the doctor, the time and the price here.</p></>);
    case 'offer': return c.offer ? box(<Offer c={c} />) : ask('We are finding a doctor');
    case 'approved': return ask('We are setting up the visit', <Facts rows={visit.slice(0, 2)} />);
    case 'ready': return video ? box(<><h2>The visit is booked{works && `. Send ${name} the link`}</h2><Facts rows={visit} />{link(true)}{need}</>) : ask('The visit is booked', <Facts rows={visit} />);
    case 'live': return box(<><h2>{atStart(c)} is with the doctor now</h2>{video && (c.link || c.video) && link(false)}</>);
    case 'report': case 'done': case 'billed': case 'paid': return <>{asked ? box(<More c={c} />, 'more') : toBill(c) && !c.report && ask('The visit is finished')}
      {c.bill ? box(<Bill c={c} />, 'bill') : c.stage === 'billed' && box(<><h2>This case is finished</h2><p>The bill for this case is not on this page. If you have a question about it, write to us in the chat.</p></>, 'bill')}
      {c.report && box(<Report c={c} />, 'report')}</>;
    default: return box(<><h2>This case is cancelled</h2>{c.cancelled && <p>{c.cancelled}</p>}<p>You do not pay anything.</p></>);
  } };
  // The question is always the first of two places, so a form below it stays as it is when a question comes in
  return <>{question && box(<><h2>Humancare asked you a question</h2><button type="button" className="hp-button is-big" onClick={onChat}>Open the chat</button></>)}{stage()}</>;
}
