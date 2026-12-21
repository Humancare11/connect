import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Activity, ClipboardList, User, X } from "lucide-react";
import api, { getUserAuthToken } from "../../api";
import Modal from "../../components/ui/Modal";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { POLL_INTERVAL_MS, canPoll, createPoller, fetchListSilently } from "./incompleteProfilesPoll";
import "./IncompleteProfiles.css";

// Users → Incomplete Profiles: every patient signup, live (backend:
// controllers/incompleteProfilesController.js). Search, filters, sort and page live in the URL so
// they survive a refresh and the browser's Back button. Paging is done on the server. The list
// refreshes itself silently every 2 seconds (see incompleteProfilesPoll.js for when it pauses).

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

const METHOD_LABELS = { email: "Email", google: "Google" };
const STEP_LABELS = { typing: "Typing", otp: "OTP", profile: "Profile" };
const STEP_DETAILS = {
  typing: "Filling in the register form (not sent yet)",
  otp: "Email OTP not verified",
  profile: "Profile not completed",
};
const STEP_VALUES = Object.keys(STEP_LABELS);

// Typing rows have no signup attempt yet: their last activity is the last draft save.
const lastActivity = (row) => (row.pendingStep === "typing" ? row.updatedAt : row.lastAttemptAt || row.updatedAt);

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// The admin's local day, as an ISO instant: the start of `from`, the end of `to`.
function dayBoundary(day, end) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || "")) return "";
  const date = new Date(`${day}T${end ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

// A list response, as the page state.
const toListState = (body) => ({ rows: body.rows || [], total: body.total || 0, totalPages: body.totalPages || 1 });

const locationText = (row) => [row.city, row.state, row.country].filter(Boolean).join(", ");

export default function IncompleteProfiles() {
  const confirm = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const method = ["email", "google"].includes(searchParams.get("method")) ? searchParams.get("method") : "";
  const step = STEP_VALUES.includes(searchParams.get("step")) ? searchParams.get("step") : "";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const sort = ["oldest", "lastAttempt"].includes(searchParams.get("sort")) ? searchParams.get("sort") : "newest";
  const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);

  const [searchInput, setSearchInput] = useState(q);
  const [data, setData] = useState({ rows: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewing, setViewing] = useState(null); // { loading, row, error }
  const requestSeq = useRef(0);
  const toastTimer = useRef(null);
  // Live refresh bookkeeping: list requests running now, and whether a delete confirmation is open.
  const inFlightRef = useRef(0);
  const confirmOpenRef = useRef(false);

  // Changing any filter starts again from page 1; changing only the page keeps the filters.
  const updateParams = useCallback(
    (changes) => {
      const next = { q, method, step, from, to, sort: sort === "newest" ? "" : sort, page: "", ...changes };
      const clean = {};
      Object.entries(next).forEach(([key, value]) => {
        if (value && !(key === "page" && Number(value) <= 1)) clean[key] = String(value);
      });
      setSearchParams(clean, { replace: true });
    },
    [q, method, step, from, to, sort, setSearchParams],
  );

  // The search box writes to the URL a moment after typing stops.
  useEffect(() => {
    if (searchInput.trim() === q) return undefined;
    const timer = setTimeout(() => updateParams({ q: searchInput.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchInput, q, updateParams]);

  // Back/forward or a reset changes q from outside the box: show it.
  useEffect(() => {
    setSearchInput((current) => (current.trim() === q ? current : q));
  }, [q]);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // The list request for the current URL state (shared by the normal load and the live refresh).
  const listParams = useMemo(() => {
    const params = { page, limit: PAGE_SIZE, sort };
    if (q) params.q = q;
    if (method) params.method = method;
    if (step) params.step = step;
    const fromIso = dayBoundary(from, false);
    const toIso = dayBoundary(to, true);
    if (fromIso) params.from = fromIso;
    if (toIso) params.to = toIso;
    return params;
  }, [page, sort, q, method, step, from, to]);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    inFlightRef.current += 1;
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/api/admin/incomplete-profiles", { params: listParams });
      if (seq !== requestSeq.current) return null;
      setData(toListState(res.data));
      setSelected(new Set());
      return res.data;
    } catch (err) {
      if (seq !== requestSeq.current) return null;
      setLoadError(err?.response?.data?.msg || "Could not load incomplete profiles.");
      return null;
    } finally {
      inFlightRef.current -= 1;
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [listParams]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Live refresh ──
  // What the poller reads on each tick, kept current after every render (the interval itself is
  // started once and never restarted, so typing in filters does not reset its rhythm).
  const pollStateRef = useRef({});
  useEffect(() => {
    pollStateRef.current = {
      params: listParams,
      viewOpen: Boolean(viewing),
      selectedCount: selected.size,
      busy,
      loading,
      loadError,
    };
  });

  useEffect(() => {
    // Silent: no spinner, no dimming, rows replaced in place (scroll position kept), selection
    // untouched (polling is paused while anything is selected anyway). A result that arrives
    // after the filters changed, or after a normal load started, is thrown away.
    const tick = async () => {
      const { params } = pollStateRef.current;
      const seq = ++requestSeq.current;
      inFlightRef.current += 1;
      try {
        const body = await fetchListSilently(params, { getToken: () => getUserAuthToken("admin") });
        if (body && seq === requestSeq.current) setData(toListState(body));
      } finally {
        inFlightRef.current -= 1;
      }
    };
    const poller = createPoller({
      intervalMs: POLL_INTERVAL_MS,
      canPoll: () => {
        const s = pollStateRef.current;
        return (
          !s.loading &&
          !s.loadError &&
          canPoll({
            hidden: typeof document !== "undefined" && document.hidden,
            confirmOpen: confirmOpenRef.current,
            viewOpen: s.viewOpen,
            selectedCount: s.selectedCount,
            busy: s.busy,
            inFlight: inFlightRef.current > 0,
          })
        );
      },
      tick,
    });
    poller.start();
    // Back on the tab: refresh straight away rather than waiting for the next tick.
    const onVisible = () => {
      if (!document.hidden) poller.pokeNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      poller.stop();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // useConfirm, marked open for the live refresh so it pauses while the dialog is up.
  const askConfirm = async (options) => {
    confirmOpenRef.current = true;
    try {
      return await confirm(options);
    } finally {
      confirmOpenRef.current = false;
    }
  };

  // After a delete: reload, and step back a page if this one is now past the end.
  const reloadAfterDelete = async () => {
    const result = await load();
    if (result && page > 1 && page > (result.totalPages || 1)) updateParams({ page: result.totalPages || 1 });
  };

  const rowIds = data.rows.map((r) => r._id);
  const selectedOnPage = rowIds.filter((id) => selected.has(id));
  const allOnPageSelected = rowIds.length > 0 && selectedOnPage.length === rowIds.length;
  const someOnPageSelected = selectedOnPage.length > 0 && !allOnPageSelected;

  const selectAllRef = useRef(null);
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someOnPageSelected;
  }, [someOnPageSelected]);

  const toggleRow = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllOnPage = () => setSelected(allOnPageSelected ? new Set() : new Set(rowIds));

  const handleDelete = async (row) => {
    const label = row.email || row.name || "this visitor";
    const ok = await askConfirm({
      title: "Delete pending signup",
      message: `Delete the pending signup for "${label}"? This cannot be undone.`,
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await api.delete(`/api/admin/incomplete-profiles/${row._id}`);
      showToast("Record deleted.");
      if (viewing?.row?._id === row._id) setViewing(null);
      await reloadAfterDelete();
    } catch (err) {
      showToast(err?.response?.data?.msg || "Failed to delete the record.", false);
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = selectedOnPage;
    if (!ids.length) return;
    const ok = await askConfirm({
      title: "Delete selected signups",
      message: `Delete ${ids.length} pending signup${ids.length === 1 ? "" : "s"}? This cannot be undone.`,
      confirmText: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await api.post("/api/admin/incomplete-profiles/bulk-delete", { ids });
      showToast(res.data?.msg || "Records deleted.");
      await reloadAfterDelete();
    } catch (err) {
      showToast(err?.response?.data?.msg || "Failed to delete the records.", false);
    } finally {
      setBusy(false);
    }
  };

  const openView = async (row) => {
    setViewing({ loading: true, row });
    try {
      const res = await api.get(`/api/admin/incomplete-profiles/${row._id}`);
      setViewing({ loading: false, row: res.data });
    } catch (err) {
      setViewing({ loading: false, row, error: err?.response?.data?.msg || "Could not load the record." });
    }
  };

  const hasFilters = Boolean(q || method || step || from || to || sort !== "newest");
  const resetFilters = () => {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  };

  const totalPages = Math.max(1, data.totalPages);
  const firstPageShown = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => firstPageShown + i);
  const pageStart = (page - 1) * PAGE_SIZE;

  const viewRow = viewing?.row;

  return (
    <div className="ip-page">
      {toast && (
        <div className={`adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`} role="status">
          <span>{toast.ok ? "✓" : "!"}</span> {toast.msg}
        </div>
      )}

      <div className="adp-header">
        <span className="adp-eyebrow">Admin Panel</span>
        <h1 className="adp-title">Incomplete Profiles</h1>
        <p className="adp-sub">
          Incomplete patient signups: register forms still being typed, email signups waiting for the OTP,
          and Google sign-ins that have not completed their profile. Email signups are unverified until
          completed: anyone can type any address.
        </p>
      </div>

      <div className="adp-card">
        <div className="adp-card-header ip-toolbar">
          <div className="adp-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              aria-label="Search by name, email or mobile"
              placeholder="Search by name, email or mobile…"
              value={searchInput}
              maxLength={100}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </div>

        <div className="adp-filters ip-filters">
          <select
            className="adp-filter-input"
            aria-label="Signup method"
            value={method}
            onChange={(e) => updateParams({ method: e.target.value })}
          >
            <option value="">All methods</option>
            <option value="email">Email</option>
            <option value="google">Google</option>
          </select>
          <select
            className="adp-filter-input"
            aria-label="Pending step"
            value={step}
            onChange={(e) => updateParams({ step: e.target.value })}
          >
            <option value="">All steps</option>
            <option value="typing">Typing</option>
            <option value="otp">OTP pending</option>
            <option value="profile">Profile pending</option>
          </select>
          <label className="adp-filter-range">
            <span className="ip-filter-label">From</span>
            <input
              type="date"
              className="adp-filter-input"
              value={from}
              max={to || undefined}
              onChange={(e) => updateParams({ from: e.target.value })}
            />
          </label>
          <label className="adp-filter-range">
            <span className="ip-filter-label">To</span>
            <input
              type="date"
              className="adp-filter-input"
              value={to}
              min={from || undefined}
              onChange={(e) => updateParams({ to: e.target.value })}
            />
          </label>
          <select
            className="adp-filter-input"
            aria-label="Sort"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value === "newest" ? "" : e.target.value })}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="lastAttempt">Latest attempt</option>
          </select>
          {hasFilters && (
            <button type="button" className="adp-btn adp-btn--ghost" onClick={resetFilters}>
              Reset
            </button>
          )}
          <div className="ip-bulk">
            <span className="ip-bulk-count">{selectedOnPage.length} selected</span>
            <button
              type="button"
              className="adp-btn adp-btn--reject"
              disabled={busy || selectedOnPage.length === 0}
              onClick={handleBulkDelete}
            >
              Delete selected
            </button>
          </div>
        </div>

        {loading && data.rows.length === 0 ? (
          <div className="adp-loading">
            <div className="adp-spinner" />
            <p>Loading incomplete profiles…</p>
          </div>
        ) : loadError ? (
          <div className="adp-empty">
            <h3>Could not load</h3>
            <p>{loadError}</p>
            <button type="button" className="adp-btn adp-btn--view" onClick={load}>
              Try again
            </button>
          </div>
        ) : data.rows.length === 0 ? (
          <div className="adp-empty">
            <div className="adp-empty-icon">👥</div>
            <h3>No incomplete profiles</h3>
            <p>{hasFilters ? "Try a different search or filter." : "Nobody is part-way through signing up."}</p>
          </div>
        ) : (
          <div className={`adp-table-wrap${loading ? " ip-table--loading" : ""}`}>
            <table className="adp-table ip-table">
              <thead>
                <tr>
                  <th className="ip-col-check">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      aria-label="Select all on this page"
                      checked={allOnPageSelected}
                      onChange={toggleAllOnPage}
                    />
                  </th>
                  <th>Name / Email</th>
                  <th>Mobile</th>
                  <th>Method</th>
                  <th>Step</th>
                  <th>Location</th>
                  <th>Attempts</th>
                  <th>Created</th>
                  <th>Last activity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row._id} className={selected.has(row._id) ? "ip-row--selected" : undefined}>
                    <td className="ip-col-check">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.email || row.name || "pending signup"}`}
                        checked={selected.has(row._id)}
                        onChange={() => toggleRow(row._id)}
                      />
                    </td>
                    <td data-label="Name / Email">
                      <div className="ip-who">
                        <div className="ip-name">{row.name || "—"}</div>
                        <div className="ip-email">
                          {row.email || "—"}
                          {row.signupMethod === "email" && row.email && (
                            <span className="ip-tag ip-tag--unverified" title="This email address has not been verified">
                              Unverified
                            </span>
                          )}
                          {row.alreadyRegistered && (
                            <span className="ip-tag ip-tag--registered" title="An account with this email now exists">
                              Already registered
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td data-label="Mobile">{row.mobile || "—"}</td>
                    <td data-label="Method">{METHOD_LABELS[row.signupMethod] || "—"}</td>
                    <td data-label="Step">
                      <span className={`ip-tag ip-tag--step-${row.pendingStep}`}>{STEP_LABELS[row.pendingStep] || "—"}</span>
                    </td>
                    <td data-label="Location">{locationText(row) || "—"}</td>
                    <td data-label="Attempts" className="ip-num">{row.attemptCount || 0}</td>
                    <td data-label="Created">{formatDate(row.createdAt)}</td>
                    <td data-label="Last activity">{formatDate(lastActivity(row))}</td>
                    <td className="ip-col-actions">
                      <div className="ip-actions">
                        <button type="button" className="adp-btn adp-btn--view" onClick={() => openView(row)}>
                          View
                        </button>
                        <button
                          type="button"
                          className="adp-btn adp-btn--reject"
                          disabled={busy}
                          onClick={() => handleDelete(row)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loadError && data.rows.length > 0 && (
          <div className="ip-foot">
            <span>
              Showing {pageStart + 1} - {pageStart + data.rows.length} of {data.total} record{data.total === 1 ? "" : "s"}
            </span>
            {totalPages > 1 && (
              <nav className="ip-pager" aria-label="Incomplete profile pages">
                <button
                  type="button"
                  className="ip-pager-btn"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: page - 1 })}
                >
                  ‹
                </button>
                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`ip-pager-btn${n === page ? " ip-pager-btn--active" : ""}`}
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => n !== page && updateParams({ page: n })}
                  >
                    {n}
                  </button>
                ))}
                {firstPageShown + 4 < totalPages && <span className="ip-pager-gap" aria-hidden="true">…</span>}
                <button
                  type="button"
                  className="ip-pager-btn"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => updateParams({ page: page + 1 })}
                >
                  ›
                </button>
              </nav>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        className="ip-modal"
      >
        <div className="ip-modal-header">
          <div className="ip-modal-header-main">
            <div className="ip-modal-title-row">
              <h2 className="ip-modal-title">Pending Signup</h2>
              {viewRow && (
                <div className="ip-modal-badges">
                  {viewRow.signupMethod === "email" && viewRow.email && (
                    <span className="ip-tag ip-tag--unverified">Unverified</span>
                  )}
                  <span className={`ip-tag ip-tag--step-${viewRow.pendingStep}`}>
                    {STEP_LABELS[viewRow.pendingStep] || "—"}
                  </span>
                </div>
              )}
            </div>
            <p className="ip-modal-subtitle">Registration information and activity details.</p>
          </div>
          <button
            type="button"
            className="ip-modal-close"
            aria-label="Close modal"
            onClick={() => setViewing(null)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ip-modal-body">
          {viewing?.loading ? (
            <div className="adp-loading">
              <div className="adp-spinner" />
            </div>
          ) : viewRow ? (
            <div className="ip-modal-sections">
              {viewing.error && <p className="ip-detail-error">{viewing.error}</p>}

              <section className="ip-section">
                <h3 className="ip-section-heading">
                  <User size={15} aria-hidden="true" />
                  <span>Personal Information</span>
                </h3>
                <div className="ip-info-grid">
                  <div className="ip-info-item">
                    <span className="ip-info-label">Full Name</span>
                    <span className="ip-info-value">{viewRow.name || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Email Address</span>
                    <span className="ip-info-value ip-info-value--break">{viewRow.email || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Mobile Number</span>
                    <span className="ip-info-value">{viewRow.mobile || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Signup Method</span>
                    <span className="ip-info-value">{METHOD_LABELS[viewRow.signupMethod] || "—"}</span>
                  </div>
                </div>
              </section>

              <section className="ip-section">
                <h3 className="ip-section-heading">
                  <ClipboardList size={15} aria-hidden="true" />
                  <span>Registration Details</span>
                </h3>
                <div className="ip-info-grid">
                  <div className="ip-info-item ip-info-item--wide">
                    <span className="ip-info-label">Current Registration Step</span>
                    <span className="ip-info-value ip-info-value--inline">
                      <span className={`ip-tag ip-tag--step-${viewRow.pendingStep}`}>
                        {STEP_LABELS[viewRow.pendingStep] || "—"}
                      </span>
                      <span>{STEP_DETAILS[viewRow.pendingStep] || "—"}</span>
                    </span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Country</span>
                    <span className="ip-info-value">{viewRow.country || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">State / Province</span>
                    <span className="ip-info-value">{viewRow.state || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">City</span>
                    <span className="ip-info-value">{viewRow.city || "—"}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Account Status</span>
                    <span className="ip-info-value">
                      {viewRow.alreadyRegistered
                        ? "An account with this email now exists"
                        : "No account yet"}
                    </span>
                  </div>
                </div>
              </section>

              <section className="ip-section">
                <h3 className="ip-section-heading">
                  <Activity size={15} aria-hidden="true" />
                  <span>Activity Information</span>
                </h3>
                <div className="ip-info-grid">
                  <div className="ip-info-item">
                    <span className="ip-info-label">Registration Attempts</span>
                    <span className="ip-info-value ip-num-left">{String(viewRow.attemptCount || 0)}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Created Date</span>
                    <span className="ip-info-value">{formatDate(viewRow.createdAt)}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Last Activity</span>
                    <span className="ip-info-value">{formatDate(lastActivity(viewRow))}</span>
                  </div>
                  <div className="ip-info-item">
                    <span className="ip-info-label">Platform / Browser</span>
                    <span className="ip-info-value">
                      {[viewRow.registrationPlatform, viewRow.registrationSubType, viewRow.registrationAppVersion]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                  </div>
                  <div className="ip-info-item ip-info-item--wide">
                    <span className="ip-info-label">IP Address</span>
                    <span className="ip-info-value ip-info-value--mono">{viewRow.registrationIp || "—"}</span>
                  </div>
                </div>
              </section>
            </div>
          ) : null}
        </div>

        <div className="ip-modal-footer">
          <button type="button" className="adp-btn ip-modal-close-btn" onClick={() => setViewing(null)}>
            Close
          </button>
        </div>
      </Modal>
    </div>
  );
}
