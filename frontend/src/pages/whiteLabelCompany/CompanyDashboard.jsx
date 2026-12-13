import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { companyApi } from "./companyApi";
import {
  BASE, EMPTY_FILTERS, STATUS_FILTERS, STATUS_ORDER, VISIT_LABELS, dateProblem, errorMessage, filtersFromSearch,
  formatWhen, hasFilters, requestParams, searchFromFilters, statusLabel, visitLabel,
} from "./companyLogic";

export const StatusBadge = ({ status }) => <span className={`wlc-badge wlc-badge--${status}`}>{statusLabel(status)}</span>;

function SummaryCards({ summary, active, onPick }) {
  if (!summary) return <div className="wlc-cards" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="wlc-stat wlc-skel" />)}</div>;
  return (
    <ul className="wlc-cards" aria-label="Cases by status">
      <li><button type="button" className={`wlc-stat${active === "" ? " wlc-stat--on" : ""}`} onClick={() => onPick("")}><strong>{summary.total}</strong><span>All cases</span></button></li>
      {STATUS_ORDER.map((s) => (
        <li key={s}>
          <button type="button" className={`wlc-stat${active === s ? " wlc-stat--on" : ""}`} onClick={() => onPick(s)}>
            <strong>{(summary.byStatus[s] || 0) + (s === "completed" ? summary.byStatus.invoiced || 0 : 0)}</strong><span>{statusLabel(s)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}


// Keyed by the address: the boxes start from the filters in force and are re-set whenever those change.
function FilterBar({ filters, onGo }) {
  const [draft, setDraft] = useState(filters);
  const problem = dateProblem(draft);
  const apply = (e) => { e.preventDefault(); if (!problem) onGo({ ...draft, q: draft.q.trim(), page: 1 }); };
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  return (
      <form className="wlc-filters" onSubmit={apply} aria-label="Filter cases">
        <div className="wlc-field"><label htmlFor="wlc-f-q">Search</label>
          <input id="wlc-f-q" className="wlc-input" type="search" maxLength={60} placeholder="Name, reference, policy or case number" value={draft.q} onChange={set("q")} /></div>
        <div className="wlc-field"><label htmlFor="wlc-f-status">Status</label>
          <select id="wlc-f-status" className="wlc-input" value={draft.status} onChange={set("status")}>
            <option value="">All</option>{STATUS_FILTERS.filter((s) => s !== "invoiced").map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select></div>
        <div className="wlc-field"><label htmlFor="wlc-f-visit">Visit type</label>
          <select id="wlc-f-visit" className="wlc-input" value={draft.visitType} onChange={set("visitType")}>
            <option value="">All</option>{Object.entries(VISIT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <div className="wlc-field"><label htmlFor="wlc-f-from">From</label><input id="wlc-f-from" className="wlc-input" type="date" value={draft.from} onChange={set("from")} /></div>
        <div className="wlc-field"><label htmlFor="wlc-f-to">To</label><input id="wlc-f-to" className="wlc-input" type="date" value={draft.to} onChange={set("to")} /></div>
        <div className="wlc-filters__actions">
          <button className="wlc-btn" type="submit" disabled={!!problem}>Apply</button>
          {hasFilters(filters) && <button className="wlc-btn wlc-btn--ghost" type="button" onClick={() => onGo(EMPTY_FILTERS)}>Clear</button>}
        </div>
        {problem && <p className="wlc-field__err" role="alert">{problem}</p>}
      </form>
  );
}

export default function CompanyDashboard() {
  const loc = useLocation();
  const nav = useNavigate();
  const filters = filtersFromSearch(loc.search);
  const [result, setResult] = useState({ search: null, cases: null, summary: null, error: "" });
  const [tick, setTick] = useState(0);
  const seq = useRef(0);
  const search = searchFromFilters(filters);

  // The latest request wins; a slow older answer is ignored. State is only set when an answer arrives.
  useEffect(() => {
    const mine = ++seq.current;
    Promise.all([companyApi.cases(requestParams(filtersFromSearch(search))), companyApi.summary()])
      .then(([c, s]) => { if (mine === seq.current) setResult({ search, cases: c.data, summary: s.data, error: "" }); })
      .catch((err) => { if (mine === seq.current) setResult((r) => ({ ...r, search, error: errorMessage(err, "Could not load your cases.") })); });
    return () => { seq.current += 1; };
  }, [search, tick]);

  const loading = result.search !== search;
  const { cases: data, summary, error } = result;
  const load = () => { setResult((r) => ({ ...r, search: null, error: "" })); setTick((t) => t + 1); };

  const go = (next) => nav(`${BASE}/dashboard${searchFromFilters(next)}`);
  const items = data?.items || [];
  const detail = (id) => ({ pathname: `${BASE}/cases/${id}` });

  return (
    <div className="wlc-page">
      <h1 className="wlc-h1">Cases</h1>
      <SummaryCards summary={summary} active={filters.status} onPick={(s) => go({ ...filters, status: s, page: 1 })} />

      <FilterBar key={search} filters={filters} onGo={go} />

      <div aria-live="polite" aria-busy={loading}>
        {error && (
          <div className="wlc-empty" role="alert"><p>{error}</p><button className="wlc-btn" type="button" onClick={load}>Try again</button></div>
        )}
        {!error && loading && !data && <p className="wlc-empty">Loading cases…</p>}
        {!error && data && items.length === 0 && (
          <div className="wlc-empty">
            <p>{hasFilters(filters) ? "No cases match these filters." : "No cases yet. Cases appear here when your customers book a visit."}</p>
            {hasFilters(filters) && <button className="wlc-btn wlc-btn--ghost" type="button" onClick={() => go(EMPTY_FILTERS)}>Clear filters</button>}
          </div>
        )}
        {!error && items.length > 0 && (
          <>
            <table className={`wlc-table${loading ? " wlc-dim" : ""}`}>
              <caption className="wlc-sr">Cases, newest first</caption>
              <thead><tr><th scope="col">Patient</th><th scope="col">Reference</th><th scope="col">Policy</th><th scope="col">Visit</th><th scope="col">Status</th><th scope="col">Booked</th></tr></thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td><Link to={detail(c.id)} state={{ search }} className="wlc-link">{c.patientName || "Patient"}</Link><div className="wlc-sub">{c.caseNumber}</div></td>
                    <td>{c.reference || "—"}</td><td>{c.policyNumber || "—"}</td><td>{visitLabel(c.visitType)}</td>
                    <td><StatusBadge status={c.status} /></td><td>{formatWhen(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className={`wlc-list${loading ? " wlc-dim" : ""}`}>
              {items.map((c) => (
                <li key={c.id} className="wlc-item">
                  <Link to={detail(c.id)} state={{ search }} className="wlc-item__main">
                    <span className="wlc-item__name">{c.patientName || "Patient"}</span><StatusBadge status={c.status} />
                    <span className="wlc-sub">{c.caseNumber} · {visitLabel(c.visitType)}</span>
                    <span className="wlc-sub">{c.reference ? `Ref ${c.reference}` : "No reference"}{c.policyNumber ? ` · Policy ${c.policyNumber}` : ""}</span>
                    <span className="wlc-sub">{formatWhen(c.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <nav className="wlc-pager" aria-label="Pages">
              <button className="wlc-btn wlc-btn--ghost" type="button" disabled={data.page <= 1} onClick={() => go({ ...filters, page: data.page - 1 })}>Previous</button>
              <span>Page {data.page} of {data.pages} · {data.total} {data.total === 1 ? "case" : "cases"}</span>
              <button className="wlc-btn wlc-btn--ghost" type="button" disabled={data.page >= data.pages} onClick={() => go({ ...filters, page: data.page + 1 })}>Next</button>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
