// Home's two shared cards, the same on the phone and the desktop layout (styles: wlx-home.css, scoped under .wlx):
// the top card (Doctor ready / Request sent / Confirmed / Need care again?) and the three "Get care" cards.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { initials } from "../../utils/whiteLabel/brand";
import { homeCardState } from "../../utils/whiteLabel/visitStatus";
import { typeOffered } from "../../utils/whiteLabel/visitFlow";
import Icon from "./WlIcons";
import { useBase, whenText } from "./wlShared";

// The three ways to get care: [type, title, line, icon]. House call and Clinic visit show only when the partner offers them.
const CARE_TYPES = [
  ["video", "Virtual visit", "Video call with a doctor from home", "vid"],
  ["house-call", "House call", "A doctor visits you at home", "home"],
  ["in-clinic", "Clinic visit", "We book a clinic near you", "pin"],
];

// "Now", renewed every `ms`, so a button that opens at a set time changes without a reload.
function useNow(ms = 30 * 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function CareCards({ services, partner }) {
  const base = useBase();
  const tiles = CARE_TYPES.filter(([type]) => typeOffered(type, services));
  return (
    <>
      <div className="wh-sh">
        <h2>Get care</h2>
        <span className="wh-cov">₹0 · Covered by {partner}</span>
      </div>
      <div className="wh-care">
        {tiles.map(([type, title, line, icon]) => (
          <Link key={type} className="wh-ct" to={type === "video" ? `${base}/visit/new` : `${base}/visit/new?type=${type}`}>
            {type === "video" && <span className="wh-newb">New</span>}
            <span className="wh-ic"><Icon name={icon} /></span>
            <h3>{title}</h3>
            <p>{line}</p>
            <span className="wh-go">
              <span className="wh-cov">₹0 · Covered</span>
              <span className="wh-arrow"><Icon name="arr" /></span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}

// `card` is the active visit (or null), `items` every visit. Renders nothing for a new visitor (the welcome card is there).
export function TopCard({ card, items }) {
  const base = useBase();
  const now = useNow();
  const state = homeCardState(card, items, now);
  if (!state) return null;
  const type = card?.consultationType || "video";
  const person = card && (state.key === "ready" || state.key === "confirmed");
  return (
    <section className="wh-top" aria-label="Your visit">
      <span className={`wh-live${state.tone ? ` wh-live--${state.tone}` : ""}`}>{state.label}</span>
      <div className="wh-doc">
        {person && (
          <span className="wh-av" aria-hidden="true">
            {card.doctorName ? initials(card.doctorName) : <Icon name={type === "house-call" ? "home" : type === "in-clinic" ? "pin" : "vid"} />}
          </span>
        )}
        <div>
          <h3>{state.title}</h3>
          <span className="wh-mut">{state.sub}</span>
        </div>
      </div>
      {card && (
        <div className="wh-rows">
          <div className="wh-row"><span>When</span><span>{whenText(card)}</span></div>
          {card.reason && <div className="wh-row"><span>Visit</span><span>{card.reason}</span></div>}
        </div>
      )}
      <div className="wh-btns">
        {state.join === "open" && <Link className="wh-pill" to={`${base}/call/${card.id}`} state={{ role: "user" }}>Join video visit</Link>}
        {state.join === "locked" && <button type="button" className="wh-pill" disabled>Opens 10 min before</button>}
        {card && <Link className={state.join === "open" ? "wh-pill wh-pill--ghost" : "wh-pill wh-pill--ghost"} to={`${base}/visit/${card.id}`}>View details</Link>}
        {state.key === "none" && (
          <>
            <Link className="wh-pill" to={`${base}/visit/new`}>Start a virtual visit</Link>
            <Link className="wh-pill wh-pill--ghost" to={`${base}/records`}>View records</Link>
          </>
        )}
      </div>
    </section>
  );
}

// A new visitor's Home card: what the service is, in three steps, and one button. The name is the partner's.
export function WelcomeCard({ partner }) {
  const base = useBase();
  const fill = (name) => ({ fill: `var(${name})` });
  return (
    <section className="wh-top wh-welcome" aria-label="Welcome">
      <svg className="wh-art" viewBox="0 0 150 130" aria-hidden="true">
        <defs>
          <linearGradient id="wh-art-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--b)" }} />
            <stop offset="1" style={{ stopColor: "var(--bd)" }} />
          </linearGradient>
        </defs>
        <circle cx="78" cy="64" r="54" style={fill("--bs")} />
        <rect x="40" y="18" width="76" height="98" rx="14" fill="url(#wh-art-g)" />
        <rect x="46" y="26" width="64" height="62" rx="9" fill="#fff" />
        <circle cx="78" cy="48" r="11" style={fill("--bs")} />
        <path d="M58 80c2-12 11-17 20-17s18 5 20 17z" style={fill("--bs")} />
        <circle cx="102" cy="34" r="4" fill="#16b26a" />
        <rect x="56" y="96" width="44" height="12" rx="6" fill="#fff" opacity=".95" />
        <circle cx="124" cy="30" r="16" fill="#fff" style={{ stroke: "var(--bs)" }} strokeWidth="2" />
        <path d="M116 30l5 5 9-10" fill="none" style={{ stroke: "var(--b)" }} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="wh-live wh-live--soon wh-chip">Your cover is active</span>
      <div className="wh-wtxt">
        <h3>Welcome to {partner} virtual care</h3>
      </div>
      <ol className="wh-steps">
        <li><b>1</b><span>Tell us what you need</span></li>
        <li><b>2</b><span>We match you with a doctor</span></li>
        <li><b>3</b><span>Meet by video, at home or at a clinic</span></li>
      </ol>
      <div className="wh-btns">
        <Link className="wh-pill" to={`${base}/visit/new`}>Start a virtual visit</Link>
      </div>
    </section>
  );
}
