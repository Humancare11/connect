import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAdmin } from "../../../context/AdminContext";
import "../AdminAppointments.css";
import RetryButton from "../../../components/ui/RetryButton";
import BookingTabs from "./BookingTabs";
import BookingsTable from "./BookingsTable";
import BookingsPager from "./BookingsPager";
import BookingActionModals from "./BookingActionModals";
import useAdminBookings from "./useAdminBookings";
import BulkCancelModal from "./BulkCancelModal";
import BulkResultModal from "./BulkResultModal";
import useBookingActions from "./useBookingActions";
import useBulkActions from "./useBulkActions";
import useSelection from "./useSelection";
import useCallSummaries from "./useCallSummaries";
import useBookingPartners from "./useBookingPartners";
import { LIST_PAGES, PAGE_SIZE, PARTNER_FILTER_FIXED, SOURCE_FILTERS, TAB_LABELS, pageFromParam, partnerFromParam, sourceFromParam, tabFromParam } from "./bookingFormat";

const SEARCH_DELAY_MS = 300;

// The list behind all three admin booking screens. The tab, the Source and Partner filters, "Hide testing" and the
// page live in the URL (so a reload or a shared link keeps the view); the search text does not.
//   variant    "video" (Appointments), "house-call" or "in-clinic": the table columns, the wording and the opening tab.
//   visitType  what the server is asked for: "video", "house-call", "in-clinic", or "" for every kind.
// The Appointments screen also lists category consultations; the two request screens hold white label bookings only.
export default function BookingsListPage({ variant = "video", visitType = "" }) {
  const page_ = LIST_PAGES[variant] || LIST_PAGES.video;
  const requests = variant !== "video";
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabFromParam(searchParams.get("tab"), page_.defaultTab);
  const hideTesting = searchParams.get("hideTesting") === "1";
  const source = sourceFromParam(searchParams.get("source"));
  const partner = partnerFromParam(searchParams.get("partner"));
  const partners = useBookingPartners();
  const page = pageFromParam(searchParams.get("page"));

  const [searchText, setSearchText] = useState("");
  const [q, setQ] = useState("");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { data, loading, error, reload } = useAdminBookings({ status: tab, source, partner, visitType, hideTesting, q, page, limit: PAGE_SIZE });
  const actions = useBookingActions({ reload });
  // Cancelling bookings is for super admins only (the server enforces it too).
  const isSuperAdmin = useAdmin()?.admin?.role === "superadmin";

  // Writes the view to the URL, leaving out values that are the default.
  const setView = (next) => {
    const view = { tab, source, partner, hideTesting, page, ...next };
    const params = {};
    if (view.tab !== page_.defaultTab) params.tab = view.tab;
    if (view.source !== "all") params.source = view.source;
    if (view.partner !== "all") params.partner = view.partner;
    if (view.hideTesting) params.hideTesting = "1";
    if (view.page > 1) params.page = String(view.page);
    setSearchParams(params);
  };

  const onSearch = (event) => {
    const value = event.target.value;
    setSearchText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQ(value.trim()), SEARCH_DELAY_MS);
    if (page > 1) setView({ page: 1 });
  };

  const rows = data?.items || [];
  const callSummaries = useCallSummaries(rows);
  const firstLoad = loading && !data;

  // Ticked rows are of this page only: a new tab, filter, search or page starts again.
  const selection = useSelection({ rows, resetKey: `${tab}|${source}|${partner}|${hideTesting}|${q}|${page}` });
  const bulk = useBulkActions({ selection, reload });

  // Bookings can disappear while you are on a later page (cancelled elsewhere, filtered
  // out): go back to the last page that exists instead of showing an empty one.
  useEffect(() => {
    if (!loading && data && rows.length === 0 && data.total > 0 && page > 1) {
      setView({ page: Math.max(1, data.totalPages || 1) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data]);

  return (
    <div className="adp-page adp-bk-page">
      <section className="adp-card adp-bk-card">
        <div className="adp-card-header">
          <BookingTabs
            tab={tab}
            counts={data?.counts}
            hideTesting={hideTesting}
            onTab={(next) => setView({ tab: next, page: 1 })}
            onToggleHideTesting={() => setView({ hideTesting: !hideTesting, page: 1 })}
          />
          <div className="adp-bk-find">
            <label className="adp-bk-source">
              Partner
              <select value={partner} onChange={(event) => setView({ partner: event.target.value, page: 1 })} aria-label="Partner">
                {[...PARTNER_FILTER_FIXED, ...partners.map((p) => [p.id, p.name])].map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {!requests && (
              <label className="adp-bk-source">
                Source
                <select value={source} onChange={(event) => setView({ source: event.target.value, page: 1 })}>
                  {SOURCE_FILTERS.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="adp-search" aria-label={`Search ${page_.noun}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                placeholder={page_.searchHint}
                value={searchText}
                maxLength={100}
                onChange={onSearch}
              />
            </label>
          </div>
        </div>

        {firstLoad ? (
          <div className="adp-loading">
            <div className="adp-spinner" />
            <p>Loading {page_.noun}...</p>
          </div>
        ) : error && !data ? (
          <div className="adp-empty">
            <h3>Could not load {page_.noun}</h3>
            <p>{error}</p>
            <RetryButton onRetry={reload} />
          </div>
        ) : rows.length === 0 && !loading ? (
          <div className="adp-empty">
            <h3>No {page_.noun} found</h3>
            <p>{q ? `No ${page_.noun} match your search.` : `No ${TAB_LABELS[tab].toLowerCase()} ${page_.noun}${source !== "all" ? " from this source" : ""}${partner !== "all" ? " for this partner" : ""}${hideTesting ? " (testing hidden)" : ""}.`}</p>
          </div>
        ) : (
          <div className={loading ? "adp-bk-loading" : undefined} aria-busy={loading}>
            {error && (
              <div className="adp-bk-error" role="alert">
                {error} <RetryButton onRetry={reload} />
              </div>
            )}
            <BookingsTable rows={rows} page={page} callSummaries={callSummaries} actions={actions} selection={selection} bulk={bulk} isSuperAdmin={isSuperAdmin} variant={variant} />
            <BookingsPager page={page} totalPages={data?.totalPages || 1} shown={rows.length} total={data?.total || 0} onPage={(next) => setView({ page: next })} />
          </div>
        )}
      </section>
      <BookingActionModals actions={actions} />
      {bulk.dialog?.type === "cancel" && (
        <BulkCancelModal rows={bulk.dialog.rows} submitting={bulk.busy} onSubmit={bulk.submitCancel} onClose={bulk.closeDialog} />
      )}
      {bulk.dialog?.type === "result" && <BulkResultModal result={bulk.dialog.result} onClose={bulk.closeDialog} />}
    </div>
  );
}
