// Home: greeting, the policy card, the active visit (when there is one) and the "Get care" tiles. The tile tapped sets
// the visit type for the whole booking (/visit/new?type=...).
import { Link } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { greeting, formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";
import { activeVisit, doctorLabel, timelineFor, visitCardText, visitPhase } from "../../utils/whiteLabel/visitStatus";
import { VISIT_LABEL, typeOffered } from "../../utils/whiteLabel/visitFlow";
import { initials } from "../../utils/whiteLabel/brand";
import Icon from "./WlIcons";
import { DeskFoot, DeskMain, VisitsTable } from "./WlDesk";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase, useDesktop, whenText } from "./wlShared";
import { useWlVisits } from "./useWlData";

// The desktop Home's tiles: [type, title, line, icon]. House call and Clinic visit only when the partner offers them.
const DESK_TILES = [
  ["video", "Virtual visit", "Video call with a doctor from home", "vid"],
  ["house-call", "House call", "A doctor visits you at home", "home"],
  ["in-clinic", "Clinic visit", "We book a clinic near you", "pin"],
];

// The active visit beside the policy card (desktop): the same words as the phone's Home card and the visit screen.
function DeskVisitCard({ card }) {
  const base = useBase();
  const when = whenText(card);
  const phase = visitPhase(card);
  const type = card.consultationType || "video";
  const [title, sub] = visitCardText(card, when);
  const doctor = doctorLabel(card.doctorName);
  return (
    <section className="dk-card dk-vcard" aria-label="Your visit">
      <span className="dk-live">{timelineFor(card, when).title}</span>
      <div className="dk-doc">
        <span className="dk-avbig" aria-hidden="true">{doctor ? initials(card.doctorName) : <Icon name={type === "house-call" ? "home" : type === "in-clinic" ? "pin" : "vid"} />}</span>
        <div>
          <h3>{title}</h3>
          <span className="dk-mut">{[card.specialty, VISIT_LABEL[type] || VISIT_LABEL.video].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      <div>
        {phase === "confirmed" ? (
          <div className="dk-row dk-row--top"><span>When</span><span>{when}</span></div>
        ) : (
          <div className="dk-row dk-row--top"><span>Status</span><span>{sub}</span></div>
        )}
        {card.reason && <div className="dk-row"><span>Visit</span><span>{card.reason}</span></div>}
      </div>
      <div className="dk-btns">
        {phase === "confirmed" && type === "video" && (
          <Link className="dk-pill" to={`${base}/call/${card.id}`} state={{ role: "user" }}>Join video visit</Link>
        )}
        <Link className={phase === "confirmed" && type === "video" ? "dk-pill ghost" : "dk-pill"} to={`${base}/visit/${card.id}`}>View details</Link>
      </div>
    </section>
  );
}

function DeskHome({ session, items, active, partner, first, valid, services }) {
  const base = useBase();
  const tiles = DESK_TILES.filter(([type]) => typeOffered(type, services));
  return (
    <DeskMain>
      <div className={active ? "dk-hero" : "dk-hero dk-hero--one"}>
        <div className="dk-greet">
          <p className="dk-hi">{greeting()}</p>
          <h1>{first ? `${first}, how` : "How"} can we help you today?</h1>
          <div className="dk-idc">
            <div><small>{partner} cover</small><b>{session?.user?.name || "Member"}</b></div>
            {session?.policy?.number && <div><small>Policy number</small><b>{session.policy.number}</b></div>}
            {valid && <div><small>Valid till</small><b>{valid}</b></div>}
            <div><small>You pay</small><b>₹0</b></div>
          </div>
        </div>
        {active && <DeskVisitCard card={active} />}
      </div>

      <div className="dk-sh">
        <h2>Get care</h2>
        <span className="dk-cov">₹0 · Covered by {partner}</span>
      </div>
      <div className="dk-care">
        {tiles.map(([type, title, line, icon]) => (
          <Link key={type} className={type === "video" ? "dk-ct dk-ct--hero" : "dk-ct"} to={type === "video" ? `${base}/visit/new` : `${base}/visit/new?type=${type}`}>
            {type === "video" && <span className="dk-newb">New</span>}
            <span className="dk-ic"><Icon name={icon} /></span>
            <h3>{title}</h3>
            <p>{line}</p>
            <span className="dk-go">
              <span className="dk-cov">₹0 · Covered</span>
              <span className="dk-arrow"><Icon name="arr" /></span>
            </span>
          </Link>
        ))}
      </div>

      <div className="dk-sh">
        <h2>Recent visits</h2>
        <Link className="dk-pill ghost" to={`${base}/visits`}>All visits</Link>
      </div>
      <div className="dk-gap">
        {items.length ? <VisitsTable items={items.slice(0, 2)} /> : <div className="dk-card dk-empty">No visits yet. Choose a type of care above to see a doctor.</div>}
      </div>
      <DeskFoot />
    </DeskMain>
  );
}

export default function WlHome() {
  const base = useBase();
  const { session } = useWhiteLabel();
  const { items } = useWlVisits();
  const partner = session?.partner?.name || "Your plan";
  const first = String(session?.user?.name || "").trim().split(/\s+/)[0];
  const active = activeVisit(items);
  const [vcTitle, vcSub] = active ? visitCardText(active, whenText(active)) : ["", ""];
  const valid = formatPolicyDate(session?.policy?.validTo);
  // House call and Clinic visit tiles show only when the partner has them switched on.
  const services = session?.partner?.services;
  const desk = useDesktop();
  if (desk) return <DeskHome session={session} items={items} active={active} partner={partner} first={first} valid={valid} services={services} />;

  return (
    <>
      <Bar variant="home" />
      <div className="view">
        <div className="pad">
          <p className="hi">
            {greeting()}
            {first ? `, ${first}` : ""}
          </p>
          <div className="idc">
            <small>{partner} cover</small>
            <b>{session?.user?.name || "Member"}</b>
            <div className="idr">
              {session?.policy?.number && (
                <span>
                  Policy number
                  <br />
                  <b>{session.policy.number}</b>
                </span>
              )}
              {valid && (
                <span>
                  Valid till
                  <br />
                  <b>{valid}</b>
                </span>
              )}
            </div>
          </div>

          {active && (
            <Link className="vc" to={`${base}/visit/${active.id}`}>
              <span className="pulse" />
              <span>
                <b>{vcTitle}</b>
                <small>{vcSub}</small>
              </span>
            </Link>
          )}

          <h3 className="sec">Get care</h3>
          <div className="grid2">
            <Link className="tile hero" style={{ gridColumn: "1 / -1", minHeight: 96 }} to={`${base}/visit/new`}>
              <span className="newb">New</span>
              <span className="ic"><Icon name="vid" /></span>
              Virtual visit
              <small>Video call with a doctor from home</small>
              <span className="cost">₹0 · Covered</span>
            </Link>
            {typeOffered("house-call", services) && (
              <Link className="tile" to={`${base}/visit/new?type=house-call`}>
                <span className="ic"><Icon name="home" /></span>
                House call
                <small>A doctor visits you at home</small>
                <span className="cost">₹0 · Covered</span>
              </Link>
            )}
            {typeOffered("in-clinic", services) && (
              <Link className="tile" to={`${base}/visit/new?type=in-clinic`}>
                <span className="ic"><Icon name="pin" /></span>
                Clinic visit
                <small>Visit a clinic near you</small>
                <span className="cost">₹0 · Covered</span>
              </Link>
            )}
          </div>
          <Footer />
        </div>
      </div>
      <Tabs current="home" />
    </>
  );
}
