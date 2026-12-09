import Icon, { BrandMark, HeroIllustration } from "./Icon";
import { formatWhen } from "../../../utils/whiteLabel/appointmentTime";

/* eslint-disable react-refresh/only-export-components */
export const initialOf = (name) => (String(name || "").trim()[0] || "?").toUpperCase();
export const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "";

export function Header({ user, onAccount, onBell, hasUnread = false }) {
  const place = [user.city, user.country].filter(Boolean).join(", ");
  return (
    <header className="wl-hdr">
      <BrandMark className="wl-logo" />
      <div className="wl-hi">
        <b>Hi, {firstName(user.name) || "there"}</b>
        {place && (
          <span>
            <Icon name="pin" />
            {place}
          </span>
        )}
      </div>
      <button type="button" className="wl-ibox" onClick={onBell} aria-label="Notifications">
        <Icon name="bell" />
        {hasUnread && <i className="wl-badge" />}
      </button>
      <button type="button" className="wl-ava" onClick={onAccount} aria-label="Account">
        {initialOf(user.name)}
      </button>
    </header>
  );
}

export function CoveredStrip({ partner, policy }) {
  return (
    <div className="wl-cover">
      <Icon name="shield" />
      <span>
        <b>Covered by {partner.name}</b> · {partner.priceDisplay?.currency === "INR" ? "₹" : ""}0
      </span>
      {policy.number && <span className="wl-mono wl-cover__pol">{policy.number}</span>}
    </div>
  );
}

export function Hero({ onStart }) {
  return (
    <section className="wl-hero" aria-label="Book an appointment">
      <span className="wl-hero__live">
        <i />
        Available 24/7 · HIPAA Compliant
      </span>
      <span className="wl-hero__chev" aria-hidden="true"><Icon name="chev" /></span>
      <h2>Book an Appointment</h2>
      <p>Choose a specialty to get started</p>
      <button type="button" className="wl-hero__go" onClick={onStart}>
        Get Started
        <i>
          <Icon name="arrow" />
        </i>
      </button>
      <HeroIllustration className="wl-hero__art" />
    </section>
  );
}

const STEPS = [
  ["Book", "Specialty, time and details"],
  ["Doctor confirms", "Usually within 30 min"],
  ["Consult", "Get prescription and report"],
];
export function HowItWorks() {
  return (
    <section>
      <div className="wl-sh"><h3>How it works</h3></div>
      <div className="wl-steps" style={{ marginTop: 10 }}>
        {STEPS.map(([title, text], i) => (
          <div className="wl-step" key={title}>
            <i>{i + 1}</i>
            <b>{title}</b>
            {text}
          </div>
        ))}
      </div>
    </section>
  );
}

const DOCS = [
  ["rx", "Prescriptions", "#eaedf9", "#2b3fa3"],
  ["note", "Consultation reports", "#e4f7f3", "#00998a"],
  ["cert", "Medical certificates", "#efebfc", "#5b4fce"],
  ["folder", "My uploads", "#fff3de", "#c9861b"],
];
export function DocumentTiles({ onOpen }) {
  return (
    <section>
      <div className="wl-sh">
        <h3>My Documents</h3>
        <button type="button" onClick={onOpen}>View all</button>
      </div>
      <div className="wl-docs" style={{ marginTop: 10 }}>
        {DOCS.map(([icon, label, bg, fg]) => (
          <button type="button" className="wl-doc" key={label} onClick={onOpen}>
            <i style={{ background: bg }}>
              <Icon name={icon} style={{ stroke: fg }} />
            </i>
            <b>{label}</b>
            <span>None yet</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const PILL = { pending: ["wl-pill--pe", "Pending"], confirmed: ["wl-pill--co", "Confirmed"], completed: ["wl-pill--do", "Completed"] };
const MODE = { video: "Video", house_call: "House call", clinic: "Clinic" };

export function AppointmentCard({ item }) {
  const [cls, label] = PILL[item.stage] || PILL.pending;
  const when = formatWhen(item);
  const steps = ["Request received", item.doctorName ? `Sent to ${item.doctorName}` : "Sent to a doctor", "Doctor confirms your time"];
  return (
    <article className="wl-card">
      <div className="wl-ac-top">
        <div className="wl-dav">{item.doctorName ? initialOf(item.doctorName) : "?"}</div>
        <div>
          <b>{item.doctorName || "Doctor to be assigned"}</b>
          <small>{[item.specialty, MODE[item.consultationType] || "Video"].filter(Boolean).join(" · ")}</small>
        </div>
        <span className={`wl-pill ${cls}`}>{label}</span>
      </div>
      {(when.date || when.time) && (
        <div className="wl-meta">
          {when.date && <span><Icon name="cal" />{when.date}</span>}
          {when.time && <span><Icon name="clock" />{when.time}</span>}
        </div>
      )}
      {(item.reason || item.problem) && (
        <div className="wl-reason"><small>Reason for visit</small>{item.reason || item.problem}</div>
      )}
      {item.stage === "pending" && (
        <ol className="wl-track" aria-label="Request progress">
          {steps.map((text, i) => (
            <li key={text} className={i < item.step ? "is-done" : i === item.step ? "is-now" : ""}>
              <i>{i < item.step ? "✓" : ""}</i>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

export function BottomNav({ active, onGo }) {
  const item = (key, icon, label) => (
    <button type="button" className={`wl-nb${active === key ? " is-on" : ""}`} onClick={() => onGo(key)} aria-current={active === key ? "page" : undefined}>
      <span className="wl-ni"><Icon name={icon} /></span>
      {label}
    </button>
  );
  return (
    <nav className="wl-foot" aria-label="Main">
      {item("home", "home", "Home")}
      <button type="button" className="wl-nb" onClick={() => onGo("book")} aria-label="Book a consultation">
        <span className="wl-fab"><Icon name="plus" /></span>
        Book
      </button>
      {item("appointments", "cal", "Appointments")}
    </nav>
  );
}

export function Sidebar({ active, onGo, partner, policy }) {
  const item = (key, icon, label) => (
    <button type="button" className={`wl-sn${active === key ? " is-on" : ""}`} onClick={() => onGo(key)} aria-current={active === key ? "page" : undefined}>
      <Icon name={icon} />
      {label}
    </button>
  );
  return (
    <aside className="wl-side" aria-label="Main">
      <div className="wl-brand"><BrandMark />Humancare</div>
      {item("home", "home", "Home")}
      {item("appointments", "cal", "Appointments")}
      {item("documents", "folder", "My Documents")}
      {item("account", "user", "Account")}
      <button type="button" className="wl-sbook" onClick={() => onGo("book")}>
        <Icon name="plus" />
        Book Consultation
      </button>
      <div className="wl-side-cov">
        <b>Covered by {partner.name}</b>
        {policy.number ? `Policy ${policy.number} · ` : ""}you pay ₹0
      </div>
    </aside>
  );
}
