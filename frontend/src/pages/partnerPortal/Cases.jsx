import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CONFIG, fullName, isOver, service } from './config.js';
import { usePortal } from './context.js';
import { casesCsv } from './papers.js';
import { Do, Page, Pill } from './parts.jsx';
import { ago, clock, dateText, dayIn, dayText, placeText, timeIn } from './places.js';
import { button } from './status.js';

const HOW = [['Raise a case', 'Tell us who the patient is and what is wrong.'], ['Approve', 'We send you a doctor, a time and a price. You say yes.'], ['Visit', 'The patient sees the doctor by video, at the hotel or in a clinic.'], ['Bill', 'You get the bill after the visit. If there is a medical report, you get it here too.']];
function HowItWorks() {
  const [hide, setHide] = useState(() => { try { return localStorage.getItem('hp-how') === 'hide'; } catch { return false; } });
  const set = (h) => { setHide(h); try { localStorage.setItem('hp-how', h ? 'hide' : ''); } catch { /* only for this visit */ } };
  if (hide) return <button type="button" className="hp-link hp-howlink" onClick={() => set(false)}>How does it work?</button>;
  return <section className="hp-card hp-how"><div className="hp-between"><h2>How it works</h2><button type="button" className="hp-link" onClick={() => set(true)}>Hide</button></div><ol>{HOW.map(([t, d]) => <li key={t}><b>{t}</b><p>{d}</p></li>)}</ol></section>;
}

// The server decides what is in each tab (services/partnerPortal/cases.js) and sends the numbers
const TABS = {
  partner: [['all', 'All'], ['mine', 'Needs you'], ['open', 'Open'], ['done', 'Finished']],
  team: [['mine', 'To do'], ['wait', 'Waiting for partner'], ['visit', 'Visits'], ['done', 'Finished'], ['all', 'All']],
};
export default function Cases() {
  const { side, to, now, me, download, api, say } = usePortal();
  const team = side === 'team', tabs = TABS[side];
  const [tab, setTab] = useState(tabs[0][0]), [q, setQ] = useState(''), [n, setN] = useState(30), [find, setFind] = useState('');
  useEffect(() => { const t = setTimeout(() => { setFind(q.trim()); setN(30); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, isError, refetch } = useQuery({ queryKey: ['partner-portal', side, 'list', tab, find, n], queryFn: () => api.search({ tab, q: find, limit: n }), staleTime: 0, refetchOnWindowFocus: true, placeholderData: keepPreviousData });
  const list = data?.items || [];
  const excel = async () => { try { download(casesCsv((await api.search({ tab, q: find, limit: 1000 })).items, side)); } catch { say('The list did not download. Try again.', true); } };
  const visit = (c) => (!c.offer || c.stage === 'cancelled' ? '' : <>{dayText(c.offer.at, me.zone).replace(/^./, (x) => x.toUpperCase())}, {clock(timeIn(c.offer.at, me.zone))}</>);
  const none = (c) => (c.stage === 'cancelled' ? 'No visit' : ['sent', 'offer'].includes(c.stage) ? 'Not yet' : 'No time saved');
  return (
    <Page>
      <div className="hp-between hp-top"><div><h1>{team ? 'Partner cases' : 'Your cases'}</h1><p>{team ? 'Press the blue button in a row. It is always the next thing to do.' : 'Raise a case when a patient needs a doctor. We do the rest.'}</p></div><Link to={to.add} className="hp-button is-big">{team ? 'Add a case' : 'Raise a case'}</Link></div>
      {side === 'partner' && <HowItWorks />}
      <section className="hp-card is-list">
        <div className="hp-filter"><div role="group" aria-label="Show">{tabs.map(([id, name]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setN(30); }}>{name} <b>{data?.counts[id] ?? ''}</b></button>)}</div><input type="search" aria-label="Find a case" placeholder="Find by name or case number" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} /></div>
        {list.length ? <table className="hp-table"><thead><tr>{!team && <><th>Sr. No.</th><th>Date</th></>}<th>Patient</th>{team && <th>Partner</th>}<th>Needs</th><th>Status</th><th>Visit{team && <small> ({CONFIG.homeZoneName})</small>}</th><th><span className="hp-sr">Next step</span></th></tr></thead>
          <tbody>{list.map((c, i) => { const b = button(c, side); return (
            <tr key={c.id}>{!team && <><td className="is-no" data-l="Sr. No.">{i + 1}</td><td className="is-date" data-l="Date">{dateText(dayIn(c.at, me.zone))}<small>{clock(timeIn(c.at, me.zone))}</small></td></>}<td className="is-who"><Link to={to.one(c)}>{fullName(c)}</Link><small>{c.no}</small></td>{team && <td data-l="Partner">{c.partner}</td>}<td data-l="Needs">{service(c.service).name}<small>{placeText(c.place)}</small></td><td data-l="Status"><span><Pill c={c} />{c.urgency !== 'routine' && !isOver(c) && <em>{c.urgency === 'urgent' ? 'Urgent' : 'Emergency'}</em>}</span>{team && b.main && <small>Waiting {ago(c.waiting, now)}</small>}</td><td data-l="Visit">{visit(c) || <span className="hp-none">{none(c)}</span>}</td><td className="is-do"><Link to={to.one(c)} className={'hp-button' + (b.main ? '' : ' is-plain')}>{b.text}</Link></td></tr>); })}</tbody></table>
          : <p className="hp-empty" role="status">{isError ? <>The cases did not load. <button type="button" className="hp-link" onClick={() => refetch()}>Try again</button></> : !data ? 'Opening your cases' : find ? 'No case with these words.' : data.any ? 'Nothing here right now.' : `You have no cases yet. Press “${team ? 'Add a case' : 'Raise a case'}” to start.`}</p>}
        {data?.total > list.length && list.length > 0 && <button type="button" className="hp-button is-plain" onClick={() => setN(n + 30)}>Show more</button>}
      </section>
      {list.length > 0 && <Do className="hp-link" onDo={excel}>Download this list for Excel</Do>}
    </Page>
  );
}
