import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../api";
import Modal from "../../components/ui/Modal";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import "./IncompleteProfiles.css";

// Users → Incomplete Profiles: patient signups that started but have no account yet
// (backend: controllers/incompleteProfilesController.js). Search, filters, sort and page live in
// the URL so they survive a refresh and the browser's Back button. Paging is done on the server.

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

const METHOD_LABELS = { email: "Email", google: "Google" };
const STEP_LABELS = { otp: "OTP", profile: "Profile" };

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

const locationText = (row) => [row.city, row.state, row.country].filter(Boolean).join(", ");

export default function IncompleteProfiles() {
  const confirm = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const method = ["email", "google"].includes(searchParams.get("method")) ? searchParams.get("method") : "";
  const step = ["otp", "profile"].includes(searchParams.get("step")) ? searchParams.get("step") : "";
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

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setLoadError("");
    try {
      const params = { page, limit: PAGE_SIZE, sort };
      if (q) params.q = q;
      if (method) params.method = method;
      if (step) params.step = step;
      const fromIso = dayBoundary(from, false);
      const toIso = dayBoundary(to, true);
      if (fromIso) params.from = fromIso;
      if (toIso) params.to = toIso;
      const res = await api.get("/api/admin/incomplete-profiles", { params });
      if (seq !== requestSeq.current) return null;
      setData({ rows: res.data.rows || [], total: res.data.total || 0, totalPages: res.data.totalPages || 1 });
      setSelected(new Set());
      return res.data;
    } catch (err) {
      if (seq !== requestSeq.current) return null;
      setLoadError(err?.response?.data?.msg || "Could not load incomplete profiles.");
      return null;
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [page, sort, q, method, step, from, to]);

  useEffect(() => {
    load();
  }, [load]);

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
    const ok = await confirm({
      title: "Delete pending signup",
      message: `Delete the pending signup for "${row.email}"? This cannot be undone.`,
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
    const ok = await confirm({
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
          People who started signing up but have no account yet: email signups waiting for the OTP, and Google
          sign-ins that have not completed their profile. Email signups are unverified: anyone can type any address.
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
                  <th>Pending step</th>
                  <th>Location</th>
                  <th>Attempts</th>
                  <th>Created</th>
                  <th>Last attempt</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row._id} className={selected.has(row._id) ? "ip-row--selected" : undefined}>
                    <td className="ip-col-check">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.email}`}
                        checked={selected.has(row._id)}
                        onChange={() => toggleRow(row._id)}
                      />
                    </td>
                    <td data-label="Name / Email">
                      <div className="ip-who">
                        <div className="ip-name">{row.name || "—"}</div>
                        <div className="ip-email">
                          {row.email}
                          {row.signupMethod === "email" && (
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
                    <td data-label="Pending step">
                      <span className={`ip-tag ip-tag--step-${row.pendingStep}`}>{STEP_LABELS[row.pendingStep] || "—"}</span>
                    </td>
                    <td data-label="Location">{locationText(row) || "—"}</td>
                    <td data-label="Attempts" className="ip-num">{row.attemptCount || 0}</td>
                    <td data-label="Created">{formatDate(row.createdAt)}</td>
                    <td data-label="Last attempt">{formatDate(row.lastAttemptAt)}</td>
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
        title="Pending signup"
        actions={
          <button type="button" className="adp-btn adp-btn--ghost" onClick={() => setViewing(null)}>
            Close
          </button>
        }
      >
        {viewing?.loading ? (
          <div className="adp-loading">
            <div className="adp-spinner" />
          </div>
        ) : viewRow ? (
          <div className="ip-detail">
            {viewing.error && <p className="ip-detail-error">{viewing.error}</p>}
            {[
              ["Name", viewRow.name],
              ["Email", `${viewRow.email}${viewRow.signupMethod === "email" ? " (unverified)" : ""}`],
              ["Mobile", viewRow.mobile],
              ["Signup method", METHOD_LABELS[viewRow.signupMethod]],
              ["Pending step", viewRow.pendingStep === "otp" ? "Email OTP not verified" : "Profile not completed"],
              ["Country", viewRow.country],
              ["State / Province", viewRow.state],
              ["City", viewRow.city],
              ["Attempts", String(viewRow.attemptCount || 0)],
              ["Created", formatDate(viewRow.createdAt)],
              ["Last attempt", formatDate(viewRow.lastAttemptAt)],
              ["Platform", [viewRow.registrationPlatform, viewRow.registrationSubType, viewRow.registrationAppVersion].filter(Boolean).join(" · ")],
              ["IP address", viewRow.registrationIp],
              ["Account", viewRow.alreadyRegistered ? "An account with this email now exists" : "No account yet"],
            ].map(([label, value]) => (
              <div className="adp-detail-row" key={label}>
                <span className="adp-detail-label">{label}</span>
                <span className="adp-detail-value">{value || "—"}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
