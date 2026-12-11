// Home: greeting, the policy card, the active visit (when there is one) and the "Get care" tiles. The tile tapped sets
// the visit type for the whole booking (/visit/new?type=...).
import { Link } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { greeting, formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";
import { activeVisit, visitCardText } from "../../utils/whiteLabel/visitStatus";
import { typeOffered } from "../../utils/whiteLabel/visitFlow";
import Icon from "./WlIcons";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase, whenText } from "./wlShared";
import { useWlVisits } from "./useWlData";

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
