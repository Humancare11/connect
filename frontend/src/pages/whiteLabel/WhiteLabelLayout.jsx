// The signed-in white label shell. Same markup and styles as the patient dashboard shell (pages/user/UserLayout.jsx,
// user.css), but with only four menu items and no sign out, profile, payment, ticket or password links. It does not
// use the patient AuthContext or socket: the white label session comes from WhiteLabelContext.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ErrorBoundary from "../../components/ui/ErrorBoundary";
import WhiteLabelBell from "./WhiteLabelBell";
import "../user/user.css";
import "./whiteLabelDashboard.css";

const svg = (children) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IconDashboard = () => svg(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
const IconCalendar = () => svg(<><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>);
const IconRecords = () => svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>);
const IconNotes = () => svg(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9z" /><line x1="9" y1="11" x2="15" y2="11" /><line x1="9" y1="15" x2="15" y2="15" /></>);
const IconPlus = () => svg(<><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>);

// Menu key -> path under /white-label/:slug, label and icon. "home" is the dashboard (the index route).
const WL_MENU = [
  { key: "home", label: "Dashboard", icon: <IconDashboard /> },
  { key: "appointments", label: "Appointments", icon: <IconCalendar /> },
  { key: "records", label: "My Records", icon: <IconRecords /> },
  { key: "visit-notes", label: "Visit Notes", icon: <IconNotes /> },
];
const TITLES = { book: { label: "Book Appointment", icon: <IconPlus /> } };

export default function WhiteLabelLayout({ base, section, session, style, children }) {
  const { pathname } = useLocation();
  // The drawer remembers the address it was opened on, so it closes by itself when the page changes.
  const [openOn, setOpenOn] = useState(null);
  const sideOpen = openOn === pathname;
  const setSideOpen = (open) => setOpenOn(open ? pathname : null);
  const { user, partner, policy } = session;
  const pathFor = (key) => (key === "home" ? base : `${base}/${key}`);
  const current = WL_MENU.find((m) => m.key === section) || TITLES[section] || WL_MENU[0];

  useEffect(() => {
    if (!sideOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpenOn(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sideOpen]);

  return (
    <div className="hc-ul__page wl-dash" style={style}>
      {sideOpen && <div className="hc-ul__overlay" onClick={() => setSideOpen(false)} />}

      <aside id="wl-dash-menu" className={`hc-ul__sidebar${sideOpen ? " hc-ul__sidebar--open" : ""}`} aria-label="Menu">
        <div className="hc-ul__brand">
          <span className="hc-ul__brand-name">Humancare Connect</span>
        </div>

        <div className="hc-ul__profile">
          <div className="hc-ul__avatar" aria-hidden="true">{(user.name || "?").trim().charAt(0).toUpperCase()}</div>
          <div className="hc-ul__profile-name">{user.name}</div>
          {user.email && <div className="hc-ul__profile-email" title={user.email}>{user.email}</div>}
          <span className="hc-ul__profile-badge">Patient</span>
        </div>

        <nav className="hc-ul__nav" aria-label="Main">
          {WL_MENU.map((item) => {
            const active = item.key === section;
            return (
              <Link
                key={item.key}
                to={pathFor(item.key)}
                className={`hc-ul__nav-item${active ? " hc-ul__nav-item--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="hc-ul__nav-icon">{item.icon}</span>
                <span className="hc-ul__nav-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="wl-dash__cover">
          <b>Covered by {partner.name}</b>
          {policy.number ? `Policy ${policy.number} · ` : ""}you pay ₹0
        </div>
      </aside>

      <div className="hc-ul__main">
        <header className="hc-ul__topbar">
          <button
            type="button"
            className="hc-ul__burger"
            onClick={() => setSideOpen(!sideOpen)}
            aria-label="Menu"
            aria-expanded={sideOpen}
            aria-controls="wl-dash-menu"
          >
            <span /><span /><span />
          </button>

          <div className="hc-ul__topbar-left">
            <p className="hc-ul__topbar-eyebrow">Humancare Connect</p>
            <div className="hc-ul__topbar-title">
              {current.icon}
              {current.label}
            </div>
          </div>

          <div className="hc-ul__topbar-right">
            <WhiteLabelBell base={base} />
            <Link to={pathFor("book")} className="hc-ul__topbar-book">
              <IconPlus /> <span>Book Appointment</span>
            </Link>
          </div>
        </header>

        <main className="hc-ul__content" id="main-content" tabIndex={-1}>
          <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
