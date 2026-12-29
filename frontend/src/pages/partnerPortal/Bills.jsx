import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CONFIG, money } from './config.js';
import { usePortal } from './context.js';
import { Do, Page } from './parts.jsx';
import { dateText, dayIn } from './places.js';

const date = (ts) => dateText(dayIn(ts, CONFIG.homeZone));

// There is no online payment here. Only our team marks a bill as paid, and then the partner sees "Paid".
export default function Bills() {
  const { side, now, to, api: portal, say, reason, openUrl } = usePortal(), team = side === 'team', client = useQueryClient();
  const { data: list, isError, refetch } = useQuery({ queryKey: ['partner-portal', side, 'bills'], queryFn: portal.bills, staleTime: 0, refetchOnWindowFocus: true });
  const sums = {};
  for (const b of list || []) if (!b.paidAt) sums[b.currency] = (sums[b.currency] || 0) + b.amount; // never adds dollars to euros
  const total = Object.entries(sums).map(([currency, cents]) => money(cents, currency)).join(' and ');
  const paid = async (b) => {
    try {
      client.setQueryData(['partner-portal', side, 'bills'], await portal.billPaid(b.id));
      say(`${b.no} is marked as paid`);
    } catch (e) { say(reason(e, 'That did not save. Check your internet and try again.'), true); }
    client.invalidateQueries({ queryKey: ['partner-portal', side] });
  };
  return (
    <Page>
      <div className="hp-top"><h1>Bills</h1>{list && <p>{total ? <>{team ? 'Partners still have to pay' : 'You still have to pay'} <b>{total}</b>.</> : 'Everything is paid.'}</p>}</div>
      <section className="hp-card is-list">{list?.length ? <table className="hp-table"><thead><tr><th>Bill</th><th>Patient</th>{team && <th>Partner</th>}<th>Amount</th>{team && <th>We keep</th>}<th>Pay by</th><th><span className="hp-sr">What to do</span></th></tr></thead>
        <tbody>{list.map((b) => <tr key={b.id}><td>{b.no}</td><td data-l="Patient">{b.case ? <Link to={to.one(b.case)}>{b.case.patient || b.case.no}</Link> : <span className="hp-none">{b.about || 'No case'}</span>}</td>{team && <td data-l="Partner">{b.partner}</td>}<td data-l="Amount"><b>{money(b.amount, b.currency)}</b></td>{team && <td data-l="We keep">{b.kept === null ? <span className="hp-none">Not known</span> : money(b.kept, b.currency)}</td>}
          <td data-l="Pay by">{b.paidAt ? <span className="hp-pill is-green">Paid</span> : !b.due ? <span className="hp-none">No date</span> : b.due < now ? <span className="hp-pill is-red">Late, {date(b.due)}</span> : date(b.due)}</td>
          <td className="is-do"><Do className="hp-button is-plain" onDo={() => openUrl(() => portal.billUrl(b.id), 'The bill did not open. Try again.')}>Download</Do>{team && !b.paidAt && !b.byLink && <Do onDo={() => paid(b)}>Mark as paid</Do>}</td></tr>)}</tbody></table>
        : <p className="hp-empty" role="status">{isError ? <>The bills did not load. <button type="button" className="hp-link" onClick={() => refetch()}>Try again</button></> : list ? 'No bills yet. A bill comes after the medical report.' : 'Opening the bills'}</p>}</section>
    </Page>
  );
}
