import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CONFIG, money, NO_NAME, saidPaid, sumText } from './config.js';
import { usePortal } from './context.js';
import PaidWindow from './PaidWindow.jsx';
import { Do, Page } from './parts.jsx';
import { dateText, dayIn } from './places.js';
import SelectBills from './SelectBills.jsx';

const TABS = [['all', 'All'], ['pay', 'To pay'], ['sent', 'Payment sent'], ['paid', 'Paid']];
const groupOf = (b) => (b.paidAt ? 'paid' : saidPaid(b) ? 'sent' : 'pay');
const PILL = { paid: ['green', 'Paid'], sent: ['blue', 'Payment sent'], pay: ['amber', 'To pay'], late: ['red', 'Late'] };
const NONE = new Set();

// The bills of one company. There is no online payment here: the partner tells us that a bill is paid, and only our team
// makes it "Paid". The whole list is loaded, so the filters work in the browser and no name goes into an address.
export default function PartnerBills() {
  const { side, now, to, api: portal, openUrl } = usePortal(), title = useRef(null);
  const { data: list, isError, refetch } = useQuery({ queryKey: ['partner-portal', side, 'bills'], queryFn: portal.bills, staleTime: 0, refetchOnWindowFocus: true });
  const [tab, setTab] = useState('all'), [from, setFrom] = useState(''), [until, setUntil] = useState(''), [q, setQ] = useState('');
  const [way, setWay] = useState(''), [picked, setPicked] = useState(NONE); // way: '', 'one' or 'all'
  const [sending, setSending] = useState(null); // the bills in the window

  const all = list || [], unpaid = all.filter((b) => groupOf(b) === 'pay'), total = sumText(unpaid), checking = sumText(all.filter(saidPaid));
  const words = q.trim().toLowerCase();
  const found = all.map((b) => ({ ...b, day: dayIn(b.at, CONFIG.homeZone), group: groupOf(b) }))
    .filter((b) => (!from || b.day >= from) && (!until || b.day <= until) && (!words || [b.case?.patient, b.case?.no].some((t) => t?.toLowerCase().includes(words))))
    .sort((x, y) => y.at - x.at);
  const shown = tab === 'all' ? found : found.filter((b) => b.group === tab);
  const count = (id) => (id === 'all' ? found : found.filter((b) => b.group === id)).length;

  // Only a bill that is on the screen and can still be marked counts as selected
  const can = shown.filter((b) => b.canSay), chosen = way ? can.filter((b) => picked.has(b.id)) : [];
  const boxes = way === 'one' || (way === 'all' && !chosen.length);
  const gone = [...picked].filter((id) => !all.find((b) => b.id === id)?.canSay);
  if (list && gone.length) setPicked(new Set([...picked].filter((id) => !gone.includes(id))));
  const stop = () => { setWay(''); setPicked(NONE); };
  const tick = (id) => { const next = new Set(picked); if (!next.delete(id)) next.add(id); setPicked(next); setWay('one'); };
  const select = {
    state: !chosen.length ? 'none' : chosen.length === can.length ? 'all' : 'some',
    onOne: () => { if (way !== 'one') setPicked(NONE); setWay('one'); },
    onAll: () => { setPicked(new Set(can.map((b) => b.id))); setWay('all'); },
  };
  const clear = () => { setFrom(''); setUntil(''); setQ(''); };
  const pill = (b) => { const [color, text] = PILL[b.group === 'pay' && b.due && b.due < now ? 'late' : b.group]; return <span className={'hp-pill is-' + color}>{text}</span>; };

  return (
    <Page>
      <div className="hp-top"><h1 ref={title} tabIndex={-1}>Bills</h1>{list && <p>{total ? <>You still have to pay <b>{total}</b> for {unpaid.length} {unpaid.length === 1 ? 'bill' : 'bills'}.</> : !checking && 'Everything is paid.'}{checking && <> We are checking your payment of <b>{checking}</b>.</>}</p>}</div>
      <section className="hp-card is-list hp-bills">
        {all.length > 0 && <div className="hp-filter">
          <div role="group" aria-label="Show">{TABS.map(([id, name]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name} <b>{count(id)}</b></button>)}</div>
          <div className="hp-days"><label><span>From</span><input type="date" aria-label="From date" value={from} max={until || undefined} onChange={(e) => setFrom(e.target.value)} /></label><label><span>To</span><input type="date" aria-label="To date" value={until} min={from || undefined} onChange={(e) => setUntil(e.target.value)} /></label>{(from || until || q) && <button type="button" className="hp-link" onClick={clear}>Clear</button>}</div>
          <input type="search" aria-label="Find a bill" placeholder="Name or case number" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} />
        </div>}
        {shown.length > 0 && <div className="hp-selectrow"><SelectBills {...select}>Select</SelectBills></div>}
        {way && all.length > 0 && <div className="hp-selected">
          <p role="status">{chosen.length ? <>{chosen.length} {chosen.length === 1 ? 'bill' : 'bills'} selected, <b>{sumText(chosen)}</b></> : can.length ? 'Tick the bills that you paid' : 'There is no unpaid bill here'}</p>
          <div className="hp-line"><button type="button" className="hp-link" onClick={() => { stop(); title.current.focus({ preventScroll: true }); }}>Clear the selection</button>{chosen.length > 0 && <button type="button" className="hp-button is-plain" onClick={() => setSending(chosen)}>Mark as paid</button>}</div>
        </div>}
        {shown.length > 0 ? <table className="hp-table"><thead><tr><th className="is-pick"><SelectBills {...select} /></th><th>Sr. No.</th><th>Date</th><th>Case number</th><th>Patient</th><th>Amount</th><th>Status</th><th><span className="hp-sr">What to do</span></th></tr></thead>
          <tbody>{shown.map((b, i) => { const on = chosen.some((x) => x.id === b.id), name = b.case?.patient || NO_NAME; return (
            <tr key={b.id} className={on ? 'is-on' : undefined}>
              <td className="is-pick">{boxes && b.canSay ? <label className="hp-tick"><input type="checkbox" checked={on} onChange={() => tick(b.id)} aria-label={`Select ${name}, ${b.case.no}`} /></label> : on && <span className="hp-sr">Selected</span>}</td>
              <td className="is-no" data-l="Sr. No.">{i + 1}</td>
              <td className="is-date" data-l="Date">{dateText(b.day)}</td>
              <td className="is-case" data-l="Case number">{b.case ? b.case.no : <span className="hp-none">No case</span>}</td>
              <td className="is-who">{b.case ? <Link to={to.one(b.case)}>{name}</Link> : b.about}</td>
              <td data-l="Amount"><b>{money(b.amount, b.currency)}</b></td>
              <td data-l="Status">{pill(b)}</td>
              <td className="is-do">{b.canSay && <button type="button" className="hp-button" onClick={() => setSending([b])}>Mark as paid</button>}<Do className="hp-button is-plain" onDo={() => openUrl(() => portal.billUrl(b.id), 'The bill did not open. Try again.')}>Download</Do></td>
            </tr>); })}</tbody></table>
          : <p className="hp-empty" role="status">{all.length ? 'No bill matches these filters.' : isError ? <>The bills did not load. <button type="button" className="hp-link" onClick={() => refetch()}>Try again</button></> : list ? 'No bills yet. A bill comes after the visit.' : 'Opening the bills'}</p>}
      </section>
      {sending && <PaidWindow bills={sending} onClose={() => setSending(null)} onDone={() => { stop(); title.current?.focus({ preventScroll: true }); }} />}
    </Page>
  );
}
