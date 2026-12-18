// The page's shared pieces: top bar (home / step / tab variants), bottom tab bar, bell, toast, progress bar, footer.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { detectHost } from "../../utils/whiteLabel/hostBridge";
import { timeAgo } from "../../utils/whiteLabel/dashboardFormat";
import { STEPS } from "../../utils/whiteLabel/visitFlow";
import { NO_NOTIFICATIONS, bellBadge } from "../../utils/whiteLabel/emptyStates";
import Icon from "./WlIcons";
import { useBase, useNotify } from "./wlShared";

export const Footer = () => <div className="pw">Virtual care by Humancare Connect</div>;

// 5-step progress bar of the visit steps (1 = Location ... 5 = Review).
export function Progress({ n }) {
  return (
    <div className="pb" role="img" aria-label={`Step ${n} of ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <span key={s} className={i < n ? "on" : ""} />
      ))}
    </div>
  );
}

export function Bell() {
  const base = useBase();
  const { unread, items, markRead } = useNotify();
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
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
    // The list keeps showing which ones were new until it is closed and opened again.
    if (next && unread > 0) markRead();
  };

  return (
    <span ref={box}>
      <button type="button" className="bell" onClick={toggle} aria-haspopup="true" aria-expanded={open} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
        <Icon name="bell" />
        {bellBadge(unread) && <i>{bellBadge(unread)}</i>}
      </button>
      {open && (
        <div className="panel" role="region" aria-label="Notifications">
          <h3>Notifications</h3>
          {items.length === 0 ? (
            <p>{NO_NOTIFICATIONS}</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n.id} className={n.read ? "" : "new"}>
                  <Link to={n.type === "documents" ? `${base}/complete/${n.appointmentId}` : `${base}/visit/${n.appointmentId}`} onClick={() => setOpen(false)}>
                    <span>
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
    </span>
  );
}

// variant "home": the partner's name and the bell. "step": back (when `onBack`), title, close. "tab": title, bell, close.
export function Bar({ variant = "step", title = "Virtual visit", onBack }) {
  const { session, close: closeHost } = useWhiteLabel();
  const base = useBase();
  const navigate = useNavigate();
  const close = () => navigate(base);
  if (variant === "home") {
    // Inside the partner's app or website the host decides what closing means, so Home offers it the "close" message.
    const embedded = detectHost() !== "none";
    return (
      <div className="ab">
        <span className="wm">{String(session?.partner?.name || "Humancare").toUpperCase()}</span>
        <Bell />
        {embedded && (
          <button type="button" onClick={() => closeHost("user")} aria-label="Close virtual visit">
            ✕
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="ab">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Back">
          ←
        </button>
      )}
      <b>{title}</b>
      {variant === "tab" && <Bell />}
      <button type="button" onClick={close} aria-label="Close virtual visit">
        ✕
      </button>
    </div>
  );
}

const TABS = [
  ["home", "Home", "home", ""],
  ["visits", "Visits", "cal", "visits"],
  ["records", "Records", "file", "records"],
  ["notes", "Notes", "note", "visit-notes"],
];

export function Tabs({ current }) {
  const base = useBase();
  const { session } = useWhiteLabel();
  return (
    <nav className="tabs" aria-label={`${session?.partner?.name || "Humancare"} app`}>
      {TABS.map(([key, label, icon, path]) => (
        <Link key={key} to={path ? `${base}/${path}` : base} aria-current={current === key ? "page" : undefined}>
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

// The design's push card: the partner's name, "now", and what changed. Tap opens that visit.
export function Toast() {
  const base = useBase();
  const { session } = useWhiteLabel();
  const { toast, dismissToast } = useNotify();
  const navigate = useNavigate();
  if (!toast) return <div className="toast" aria-live="polite" />;
  const open = () => {
    dismissToast();
    navigate(toast.type === "documents" ? `${base}/complete/${toast.appointmentId}` : `${base}/visit/${toast.appointmentId}`);
  };
  return (
    <div className="toast" role="status" aria-live="polite">
      <button type="button" className="push" onClick={open}>
        <small>now</small>
        <b>{session?.partner?.name || "Humancare"}</b>
        <p>{toast.text}</p>
      </button>
    </div>
  );
}

// The shared empty state: icon, title, short text and, where the design has one, a button. `state` is one of
// EMPTY_STATES (utils/whiteLabel/emptyStates.js). Styles: wlx-home.css (.wh-empty).
export function WlEmpty({ state }) {
  const base = useBase();
  return (
    <div className="wh-empty">
      <span className="wh-ic" aria-hidden="true"><Icon name={state.icon} /></span>
      <h3>{state.title}</h3>
      <p>{state.text}</p>
      {state.button && <Link className="wh-pill" to={`${base}/${state.button.to}`}>{state.button.label}</Link>}
    </div>
  );
}
