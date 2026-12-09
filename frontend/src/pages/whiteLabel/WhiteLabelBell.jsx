// The bell in the white label top bar: the patient's booking notifications (request received, sent to a doctor, doctor
// confirmed, time changed, ...) from GET /api/white-label/notifications, with an unread badge. Opening the list marks
// them read. Checks again every minute, when the page changes and when the session is renewed.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchNotifications, markNotificationsRead } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { timeAgo } from "../../utils/whiteLabel/dashboardFormat";

const POLL_MS = 60 * 1000;
const ICON = { received: "📨", assigned: "👩‍⚕️", confirmed: "✅", rescheduled: "🕐", completed: "✔", cancelled: "✖", documents: "📄" };

export default function WhiteLabelBell({ base }) {
  const { version } = useWhiteLabel();
  const { pathname } = useLocation();
  const [data, setData] = useState({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), POLL_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let live = true;
    fetchNotifications().then(
      (next) => live && setData({ unread: next.unread || 0, items: next.items || [] }),
      () => {} // The bell is extra: a failed check keeps what it showed.
    );
    return () => {
      live = false;
    };
  }, [version, pathname, tick]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && data.unread > 0) {
      // The list still shows which ones were new until it is closed and opened again.
      markNotificationsRead().then(
        () => setData((d) => ({ ...d, unread: 0 })),
        () => {}
      );
    }
  };

  const unread = data.unread;
  return (
    <div className="wl-bell" ref={boxRef}>
      <button
        type="button"
        className="wl-bell__btn"
        onClick={toggle}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="wl-bell-panel"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="wl-bell__badge">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div id="wl-bell-panel" className="wl-bell__panel" role="region" aria-label="Notifications">
          <div className="wl-bell__head">Notifications</div>
          {data.items.length === 0 ? (
            <p className="wl-bell__empty">No notifications yet. Updates about your bookings will appear here.</p>
          ) : (
            <ul className="wl-bell__list">
              {data.items.map((n) => (
                <li key={n.id} className={n.read ? "" : "wl-bell__item--new"}>
                  <Link to={`${base}/${n.type === "documents" ? "records" : "appointments"}`} className="wl-bell__item" onClick={() => setOpen(false)}>
                    <span className="wl-bell__icon" aria-hidden="true">
                      {ICON[n.type] || "🔔"}
                    </span>
                    <span className="wl-bell__text">
                      {n.text}
                      <small>{timeAgo(n.createdAt)}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
