// Home: greeting, the policy card, the active visit (when there is one) and the "Get care" tiles. The tile tapped sets
// the visit type for the whole booking (/visit/new?type=...).
import { Link } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { greeting, formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";
import { EMPTY_STATES, isNewVisitor } from "../../utils/whiteLabel/emptyStates";
import { activeVisit, homeCardState } from "../../utils/whiteLabel/visitStatus";
import { DeskFoot, DeskMain, VisitsTable } from "./WlDesk";
import { Bar, Footer, Tabs, WlEmpty } from "./WlParts";
import { useBase, useDesktop } from "./wlShared";
import { CareCards, TopCard, WelcomeCard } from "./WlHomeParts";
import { useWlVisits } from "./useWlData";

function DeskHome({ session, items, active, partner, first, valid, services, newVisitor }) {
  const base = useBase();
  const card = homeCardState(active, items);
  return (
    <DeskMain>
      <div className={card || newVisitor ? "dk-hero" : "dk-hero dk-hero--one"}>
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
        {newVisitor ? <WelcomeCard partner={partner} /> : card && <TopCard card={active} items={items} />}
      </div>

      <CareCards services={services} partner={partner} />
      <div className="dk-sh">
        <h2>Recent visits</h2>
        {items.length > 0 && <Link className="dk-pill ghost" to={`${base}/visits`}>All visits</Link>}
      </div>
      <div className="dk-gap">
        {items.length ? <VisitsTable items={items.slice(0, 2)} /> : <WlEmpty state={EMPTY_STATES.homeVisits} />}
      </div>
      <DeskFoot />
    </DeskMain>
  );
}

export default function WlHome() {
  const base = useBase();
  const { session } = useWhiteLabel();
  const { items, loading, error } = useWlVisits();
  const newVisitor = isNewVisitor({ items, loading, error });
  const partner = session?.partner?.name || "Your plan";
  const first = String(session?.user?.name || "").trim().split(/\s+/)[0];
  const active = activeVisit(items);
  const valid = formatPolicyDate(session?.policy?.validTo);
  // House call and Clinic visit tiles show only when the partner has them switched on.
  const services = session?.partner?.services;
  const desk = useDesktop();
  if (desk) return <DeskHome session={session} items={items} active={active} partner={partner} first={first} valid={valid} services={services} newVisitor={newVisitor} />;

  return (
    <>
      <Bar variant="home" title="HUMANCARE WORLD WIDE" />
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

          {newVisitor ? <WelcomeCard partner={partner} /> : <TopCard card={active} items={items} />}
          <CareCards services={services} partner={partner} />
          <div className="wh-sh">
            <h2>Recent visits</h2>
            {items.length > 0 && <Link className="wh-pill wh-pill--ghost" to={`${base}/visits`}>All visits</Link>}
          </div>
          <div className="wh-gap">{items.length ? <VisitsTable items={items.slice(0, 2)} /> : <WlEmpty state={EMPTY_STATES.homeVisits} />}</div>
          <Footer />
        </div>
      </div>
      <Tabs current="home" />
    </>
  );
}
