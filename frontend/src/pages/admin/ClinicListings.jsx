import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api";
import { doctorUpdatedText, isMailtoSafe, listingQuery, showingText } from "./clinicListingsView";
import "./ClinicListings.css";

const STATUS_CARDS = [
  { key: "", label: "All listings", count: "all", cls: "" },
  { key: "new", label: "New", count: "new", cls: "cl-blue" },
  { key: "contacted", label: "Contacted", count: "contacted", cls: "cl-amber" },
  { key: "closed", label: "Closed", count: "closed", cls: "cl-green" },
];
const RANGES = [
  ["", "All time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["custom", "Custom range"],
];

const Svg = ({ children, size = 16, stroke = "currentColor", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">{children}</svg>
);

// Admin → Clinic Listings. Filters live in the address, so Back from a listing returns to the same view.
export default function ClinicListings() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const [search, setSearch] = useState(filters.q || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const setFilter = (changes) => {
    const next = { ...filters, ...changes };
    if (!("page" in changes)) delete next.page; // a new filter starts at page 1
    if (changes.range !== undefined && changes.range !== "custom") { delete next.from; delete next.to; }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== "" && v !== undefined && v !== null)), { replace: true });
  };

  // Search waits for a pause in typing.
  useEffect(() => {
    const id = setTimeout(() => { if ((filters.q || "") !== search.trim()) setFilter({ q: search.trim() }); }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    let active = true;
    api
      .get("/api/admin/clinic-listings", { params: listingQuery(filters), skipUrlNormalize: true })
      .then((res) => { if (active) { setData(res.data); setError(""); } })
      .catch((err) => { if (active) setError(err.response?.data?.msg || "Failed to load clinic listings."); });
    return () => { active = false; };
  }, [filters]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get("/api/admin/clinic-listings/export.csv", { params: { ...listingQuery(filters), page: undefined, limit: undefined }, responseType: "blob", skipUrlNormalize: true });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `clinic-listings-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Could not export the clinic listings.");
    } finally {
      setExporting(false);
    }
  };

  const counts = data?.counts || { all: 0, new: 0, contacted: 0, closed: 0 };
  const page = data?.page || 1;
  const total = data?.total || 0;
  const limit = data?.limit || 20;
  const items = data?.items || [];
  const range = filters.range || "";

  return (
    <div className="cl cl--list">
      <div className="cl-head">
        <div>
          <div className="cl-eyebrow">ADMIN PANEL</div>
          <h1>Clinic Listings</h1>
          <p>Clinics submitted by doctors for possible patient referrals.</p>
        </div>
        <button type="button" className="cl-btn" onClick={exportCsv} disabled={exporting}>
          <Svg><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></Svg>
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      <div className="cl-stats" role="group" aria-label="Listings by status">
        {STATUS_CARDS.map((card) => (
          <button
            type="button" key={card.label} className="cl-card cl-stat" aria-pressed={(filters.status || "") === card.key}
            onClick={() => setFilter({ status: card.key })}
          >
            <div className="cl-lbl">{card.label}</div>
            <b className={card.cls} data-testid={`count-${card.count}`}>{data ? counts[card.count] : "–"}</b>
          </button>
        ))}
      </div>

      <div className="cl-card cl-filters">
        <label className="cl-search">
          <Svg stroke="#5c6f8f"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
          <input aria-label="Search clinics" placeholder="Search clinic, contact, email, doctor…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <select className="cl-ctl" aria-label="Status" value={filters.status || ""} onChange={(e) => setFilter({ status: e.target.value })}>
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="closed">Closed</option>
        </select>
        <select className="cl-ctl" aria-label="Clinic type" value={filters.clinicType || ""} onChange={(e) => setFilter({ clinicType: e.target.value })}>
          <option value="">All clinic types</option>
          {(data?.clinicTypes || []).map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="cl-ctl" aria-label="Country" value={filters.country || ""} onChange={(e) => setFilter({ country: e.target.value })}>
          <option value="">All countries</option>
          {[...new Set([...(data?.countries || []), ...(filters.country ? [filters.country] : [])])].map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="cl-ctl" aria-label="Date" value={range} onChange={(e) => setFilter({ range: e.target.value })}>
          {RANGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {range === "custom" && (
          <div className="cl-dates">
            <input className="cl-ctl" type="date" aria-label="From date" value={filters.from || ""} max={filters.to || undefined} onChange={(e) => setFilter({ from: e.target.value })} />
            <span aria-hidden="true">–</span>
            <input className="cl-ctl" type="date" aria-label="To date" value={filters.to || ""} min={filters.from || undefined} onChange={(e) => setFilter({ to: e.target.value })} />
          </div>
        )}
      </div>

      <div className="cl-card cl-tablecard">
        {error ? (
          <div className="cl-state cl-state--error" role="alert">{error}</div>
        ) : !data ? (
          <div className="cl-state" role="status">Loading clinic listings…</div>
        ) : items.length === 0 ? (
          <div className="cl-state">{counts.all ? "No listings match these filters." : "No clinic listings yet."}</div>
        ) : (
          <div className="cl-scroll">
            <table className="cl-table">
              <thead>
                <tr>
                  <th scope="col" style={{ width: "32%" }}>Clinic name</th>
                  <th scope="col" style={{ width: "20%" }}>Contact name</th>
                  <th scope="col" style={{ width: "24%" }}>Email</th>
                  <th scope="col" style={{ width: "14%" }}>Country</th>
                  <th scope="col" className="cl-right" style={{ width: "10%" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <span className="cl-name">{c.clinicName || "—"}</span>
                      {doctorUpdatedText(c) && <span className="cl-chip cl-chip--type" style={{ marginLeft: 8 }} data-testid="doctor-updated">{doctorUpdatedText(c)}</span>}
                      {c.duplicateCount > 1 && <span className="cl-chip cl-chip--dup" title="The same doctor submitted this clinic name more than once">Possible duplicate ×{c.duplicateCount}</span>}
                    </td>
                    <td>{c.contactPerson || "—"}</td>
                    <td>{isMailtoSafe(c.email) ? <a href={`mailto:${c.email}`}>{c.email}</a> : c.email || "—"}</td>
                    <td>{c.country || "—"}</td>
                    <td className="cl-right">
                      <Link to={`/admin-dashboard/clinic-listings/${c._id}`} state={{ back: `?${params.toString()}` }} className="cl-btn cl-btn--small" aria-label={`View ${c.clinicName || "listing"}`}>
                        View <Svg size={14} width={2.2}><path d="M9 6l6 6-6 6" /></Svg>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && total > 0 && (
          <div className="cl-pager">
            <span aria-live="polite">{showingText(page, limit, total)}</span>
            <div>
              <button type="button" className="cl-btn" disabled={page <= 1} onClick={() => setFilter({ page: String(page - 1) })}>Previous</button>
              <button type="button" className="cl-btn" disabled={page * limit >= total} onClick={() => setFilter({ page: String(page + 1) })}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

