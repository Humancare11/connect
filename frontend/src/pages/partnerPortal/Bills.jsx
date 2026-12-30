import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CONFIG, money, NO_NAME } from './config.js';
import { usePortal } from './context.js';
import { Do, Page } from './parts.jsx';
import { dateText, dayIn } from './places.js';

const date = (ts) => dateText(dayIn(ts, CONFIG.homeZone));

// There is no online payment here. Only our team marks a bill as paid, and then the partner sees "Paid".
export default function Bills() {
  const { side, now, to, api: portal, say, reason, openUrl } = usePortal(), team = side === 'team', client = useQueryClient();
  const { data: list, isError, refetch } = useQuery({ queryKey: ['partner-portal', side, 'bills'], queryFn: portal.bills, staleTime: 0, refetchOnWindowFocus: true });
  const said = (b) => !b.paidAt && b.payment?.state === 'said'; // the partner says it is paid, our team did not confirm it yet
  const sum = (bills) => {
    const sums = {};
    for (const b of bills) sums[b.currency] = (sums[b.currency] || 0) + b.amount; // never adds dollars to euros
    return Object.entries(sums).map(([currency, cents]) => money(cents, currency)).join(' and ');
  };
  const unpaid = (list || []).filter((b) => !b.paidAt);
  // For our team a bill is unpaid until they confirm it. The partner is not asked to pay it twice.
  const total = sum(team ? unpaid : unpaid.filter((b) => !said(b))), checking = team ? '' : sum(unpaid.filter(said));
  const paid = async (b) => {
    try {
      client.setQueryData(['partner-portal', side, 'bills'], await portal.billPaid(b.id));
      say(`${b.no} is marked as paid`);
    } catch (e) { say(reason(e, 'That did not save. Check your internet and try again.'), true); }
    client.invalidateQueries({ queryKey: ['partner-portal', side] });
  };
  return (
    <Page>
      <div className="hp-top"><h1>Bills</h1>{list && <p>{total ? <>{team ? 'Partners still have to pay' : 'You still have to pay'} <b>{total}</b>.</> : !checking && 'Everything is paid.'}{checking && <> We are checking your payment of <b>{checking}</b>.</>}</p>}</div>
      <section className="hp-card is-list">{list?.length ? <table className="hp-table"><thead><tr><th>Bill</th><th>Patient</th>{team && <th>Partner</th>}<th>Amount</th>{team && <th>We keep</th>}<th>Pay by</th><th><span className="hp-sr">What to do</span></th></tr></thead>
        <tbody>{list.map((b) => <tr key={b.id}><td>{b.no}</td><td data-l="Patient">{b.case ? <><Link to={to.one(b.case)}>{b.case.patient || NO_NAME}</Link>{!b.case.patient && <small>{b.case.no}</small>}</> : <span className="hp-none">{b.about || 'No case'}</span>}</td>{team && <td data-l="Partner">{b.partner}</td>}<td data-l="Amount"><b>{money(b.amount, b.currency)}</b></td>{team && <td data-l="We keep">{b.kept === null ? <span className="hp-none">Not known</span> : money(b.kept, b.currency)}</td>}
          <td data-l="Pay by">{b.paidAt ? <span className="hp-pill is-green">Paid</span> : said(b) ? <Link to={to.one(b.case)} className={'hp-pill is-' + (team ? 'amber' : 'blue')}>{team ? 'Partner says paid' : 'Payment sent'}</Link> : !b.due ? <span className="hp-none">No date</span> : b.due < now ? <span className="hp-pill is-red">Late, {date(b.due)}</span> : <span className="hp-pill">{date(b.due)}</span>}</td>
          <td className="is-do"><Do className="hp-button is-plain" onDo={() => openUrl(() => portal.billUrl(b.id), 'The bill did not open. Try again.')}>Download</Do>{team && !b.paidAt && !b.byLink && <Do onDo={() => paid(b)}>Mark as paid</Do>}</td></tr>)}</tbody></table>
        : <p className="hp-empty" role="status">{isError ? <>The bills did not load. <button type="button" className="hp-link" onClick={() => refetch()}>Try again</button></> : list ? 'No bills yet. A bill comes after the visit.' : 'Opening the bills'}</p>}</section>
    </Page>
  );
}
