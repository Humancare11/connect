import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import adminPartnerApi from "../../api/adminPartnerApi";
import {
  STATUS_META,
  URGENCY_META,
  SERVICE_META,
  statusLabel,
  formatMoney,
} from "../partner/caseConstants";
import { CASE_LISTS } from "./caseListKinds";
import { bookedOnOf, clinicOf, detailsAction, doctorCellOf, doctorOf, locationOf, patientEmailOf, placeText, specialtyOf, visitLabel, whenOf } from "./partnerCaseRows";
import "./PartnerCases.css";

const STATUS_OPTIONS = ["submitted", "assigned", "in-progress", "completed", "invoiced", "cancelled"];
const URGENCY_OPTIONS = ["routine", "urgent", "emergency"];

// One list, two pages (see caseListKinds.js): `source` picks Partner Cases (standard) or the white label one.
export default function AdminPartnerCases({ source = "standard" }) {
  const list = CASE_LISTS[source];
  const columns = list.columns;
  const whiteLabel = list.layout === "white-label";
  const navigate = useNavigate();
  const location = useLocation();
  // Status, urgency and page live in the address, so the Assign page can bring the admin back to the same view.
  const [searchParams, setSearchParams] = useSearchParams();
  // The search text is in the address too, so "View details" can bring the admin back to the same search.
  const q = (searchParams.get("q") || "").slice(0, 80);
  const status = STATUS_OPTIONS.includes(searchParams.get("status")) ? searchParams.get("status") : "all";
  const urgency = URGENCY_OPTIONS.includes(searchParams.get("urgency")) ? searchParams.get("urgency") : "all";
  const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);
  const setView = (next) => {
    const view = { status, urgency, page, q, ...next };
    const params = {};
    if (view.status !== "all") params.status = view.status;
    if (view.urgency !== "all") params.urgency = view.urgency;
    if (view.page > 1) params.page = String(view.page);
    if (view.q) params.q = view.q;
    setSearchParams(params, { replace: true });
  };
  const setStatus = (value) => setView({ status: value, page: 1 });
  const setUrgency = (value) => setView({ urgency: value, page: 1 });
  const setPage = (update) => setView({ page: typeof update === "function" ? update(page) : update });

  const listQ = useQuery({
    queryKey: ["admin", "partner-cases", { source, q, status, urgency, page }],
    queryFn: () =>
      adminPartnerApi.listCases({
        source,
        ...(q ? { q } : {}),
        ...(status !== "all" ? { status } : {}),
        ...(urgency !== "all" ? { urgency } : {}),
        page,
        limit: 25,
      }),
    keepPreviousData: true,
  });

  const data = listQ.data || { items: [], total: 0, pages: 1, page: 1 };

  return (
    <div className="pcs-page">
      <div className="pcs-inner">
        <div className="pcs-head">
          <h1 className="pcs-title">{list.name}</h1>
          <p className="pcs-sub">{list.subtitle}</p>
        </div>

        <div className="pcs-toolbar">
          <input
            className="pcs-field pcs-field--search"
            type="search"
            placeholder="Search by case number or patient"
            aria-label="Search cases"
            value={q}
            onChange={(e) => setView({ q: e.target.value, page: 1 })}
          />
          <select
            className="pcs-field pcs-field--select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          {list.showUrgency && (
            <select
              className="pcs-field pcs-field--select"
              aria-label="Filter by urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
            >
              <option value="all">All urgencies</option>
              {URGENCY_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {URGENCY_META[u].label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className={`pcs-panel${whiteLabel ? " pcs-panel--scroll" : ""}`}>
          <table className={`pcs-table${whiteLabel ? " pcs-table--wl" : ""}`}>
            <thead>
              {whiteLabel ? (
                <tr>
                  <th>Case no.</th>
                  <th>Appointment</th>
                  <th>Partner</th>
                  <th>Patient</th>
                  <th>Visit</th>
                  <th>Location</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  <th>
                    <span className="pcs-sr">Action</span>
                  </th>
                </tr>
              ) : (
                <tr>
                  <th>Case no.</th>
                  <th>Partner</th>
                  <th>Patient</th>
                  <th>Visit</th>
                  <th>Where</th>
                  <th>Doctor</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              )}
            </thead>
            <tbody>
              {listQ.isLoading && (
                <tr className="pcs-state-row">
                  <td colSpan={columns} className="pcs-state">
                    Loading…
                  </td>
                </tr>
              )}
              {listQ.isError && !listQ.isLoading && (
                <tr className="pcs-state-row">
                  <td colSpan={columns} className="pcs-state pcs-state--error" role="alert">
                    {list.error}
                  </td>
                </tr>
              )}
              {!listQ.isLoading && !listQ.isError && data.items.length === 0 && (
                <tr className="pcs-state-row">
                  <td colSpan={columns} className="pcs-state">
                    {list.empty}
                  </td>
                </tr>
              )}
              {data.items.map((c) =>
                whiteLabel ? (
                  <WhiteLabelRow key={c._id} c={c} listSearch={location.search} navigate={navigate} />
                ) : (
                  <StandardRow key={c._id} c={c} navigate={navigate} />
                )
              )}
            </tbody>
          </table>
        </div>

        {data.pages > 1 && (
          <div className="pcs-pager">
            <button
              className="pcs-btn"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </button>
            <span className="pcs-pager__info">
              Page {data.page} of {data.pages}
            </span>
            <button
              className="pcs-btn"
              type="button"
              disabled={page >= data.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const openOnKey = (go) => (e) => {
  if (e.target !== e.currentTarget) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    go();
  }
};

// Partner Cases: the row as it always was (Urgency and Amount stay; it has no button column).
function StandardRow({ c, navigate }) {
  const m = STATUS_META[c.status] || { bg: "#e2e8f0", text: "#334155" };
  const go = () => navigate(`/admin-dashboard/partner-cases/${c._id}`);
  return (
    <tr className="pcs-row" tabIndex={0} aria-label="Open case details" onClick={go} onKeyDown={openOnKey(go)}>
      <td className="pcs-td--num">
        <span className="pcs-num">{c.caseNumber}</span>
        <div className="pcs-muted pcs-td--date">{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}</div>
      </td>
      <td className="pcs-td--partner">{c.partner?.companyName || "—"}</td>
      <td className="pcs-td--patient">{c.patient?.name}</td>
      <td className="pcs-td--service">
        {visitLabel(c, SERVICE_META[c.serviceType]?.label)}
        {specialtyOf(c) && <div className="pcs-muted">{specialtyOf(c)}</div>}
      </td>
      <td className="pcs-td--where">
        {placeText(c) || <span className="pcs-muted">—</span>}
        {clinicOf(c) && <div className="pcs-muted">{clinicOf(c)}</div>}
      </td>
      <td className="pcs-td--doctor">{doctorOf(c) || <span className="pcs-muted">Not assigned</span>}</td>
      <td className="pcs-td--urgency">
        <span className="pcs-dot" style={{ color: URGENCY_META[c.urgency]?.color }}>
          {URGENCY_META[c.urgency]?.label || c.urgency}
        </span>
      </td>
      <td className="pcs-td--status">
        <span className="pcs-badge" style={{ background: m.bg, color: m.text }}>
          {statusLabel(c.status)}
        </span>
      </td>
      <td className="pcs-amount pcs-td--amount">{formatMoney(c.amountCents, c.currency)}</td>
    </tr>
  );
}

const Svg = ({ children }) => (
  <svg className="pcs-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const VISIT_ICON = {
  teleconsultation: (
    <Svg>
      <rect x="2" y="6" width="13" height="12" rx="2" />
      <path d="m22 8-7 4 7 4z" />
    </Svg>
  ),
  "house-call": (
    <Svg>
      <path d="M3 11 12 3l9 8" />
      <path d="M5 10v10h14V10" />
    </Svg>
  ),
  "in-clinic": (
    <Svg>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M12 8v8M8 12h8" />
    </Svg>
  ),
};

// White Label Cases: nine columns, one button. Street addresses never appear here; Urgency and Amount are not shown.
function WhiteLabelRow({ c, listSearch, navigate }) {
  const m = STATUS_META[c.status] || { bg: "#e2e8f0", text: "#334155" };
  const when = whenOf(c);
  const email = patientEmailOf(c);
  const where = locationOf(c);
  const doctor = doctorCellOf(c, listSearch);
  const details = detailsAction(c, listSearch);
  const specialty = specialtyOf(c);
  const go = () => navigate(details ? details.href : `/admin-dashboard/partner-cases/${c._id}`);
  return (
    <tr className="pcs-row" tabIndex={0} aria-label={`Open ${c.caseNumber}`} onClick={go} onKeyDown={openOnKey(go)}>
      <td className="pcs-td--num">
        <span className="pcs-num">{c.caseNumber}</span>
        <div className="pcs-muted pcs-td--date">{bookedOnOf(c) ? `Booked ${bookedOnOf(c)}` : "—"}</div>
      </td>
      <td className="pcs-td--when">
        {when ? (
          <>
            <span className="pcs-when__day">
              <svg className="pcs-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              {when.day}
            </span>
            {(when.time || when.asap) && (
              <span className="pcs-when__time">
                {when.time}
                {when.asap && <span className="adp-asap-badge">ASAP</span>}
              </span>
            )}
          </>
        ) : (
          <span className="pcs-muted">Not scheduled</span>
        )}
      </td>
      <td className="pcs-td--partner">{c.partner?.companyName || "—"}</td>
      <td className="pcs-td--patient">
        <span className="pcs-patient__name">{c.patient?.name || "—"}</span>
        {email && (
          <span className="pcs-patient__email pcs-muted" title={email}>
            {email}
          </span>
        )}
      </td>
      <td className="pcs-td--service">
        <span className="pcs-visit">
          {VISIT_ICON[c.serviceType]}
          {visitLabel(c)}
        </span>
        {specialty && <div className="pcs-muted">{specialty}</div>}
      </td>
      <td className="pcs-td--where">
        {where.line1}
        {where.line2 && <div className="pcs-muted">{where.line2}</div>}
      </td>
      <td className="pcs-td--doctor">
        {doctor.name ? (
          <span className="pcs-doctor__name" title={doctor.hint || undefined}>
            {doctor.name}
          </span>
        ) : (
          <span className="pcs-muted pcs-doctor__name">Not assigned</span>
        )}
        {doctor.link && (
          <Link className="pcs-doctor__link" to={doctor.link.href} onClick={(e) => e.stopPropagation()} aria-label={`${doctor.link.label} for ${c.caseNumber}`}>
            {doctor.link.label}
          </Link>
        )}
      </td>
      <td className="pcs-td--status">
        <span className="pcs-badge" style={{ background: m.bg, color: m.text }}>
          {statusLabel(c.status)}
        </span>
      </td>
      <td className="pcs-td--action">
        {details && (
          <Link className="pcs-btn pcs-btn--row pcs-btn--details" to={details.href} onClick={(e) => e.stopPropagation()} aria-label={`View details of ${c.caseNumber}`}>
            View details
            <svg className="pcs-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>
        )}
      </td>
    </tr>
  );
}
