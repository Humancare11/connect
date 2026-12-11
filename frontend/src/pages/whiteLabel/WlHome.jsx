// Home: greeting, the policy card, the active visit (when there is one) and the "Get care" tiles.
import { Link } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { greeting, formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";
import { activeVisit, visitCardText } from "../../utils/whiteLabel/visitStatus";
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
            <Link className="tile hero" to={`${base}/visit/new`}>
              <span className="newb">New</span>
              <span className="ic"><Icon name="vid" /></span>
              Virtual visit
              <small>See a doctor from home</small>
            </Link>
            <Link className="tile" to={`${base}/visits`}>
              <span className="ic"><Icon name="cal" /></span>
              My visits
              <small>Upcoming and past</small>
            </Link>
            <Link className="tile" to={`${base}/records`}>
              <span className="ic"><Icon name="file" /></span>
              Health records
              <small>Prescriptions, certificates</small>
            </Link>
            <Link className="tile" to={`${base}/visit-notes`}>
              <span className="ic"><Icon name="note" /></span>
              Visit notes
              <small>From your doctor</small>
            </Link>
          </div>
          <Footer />
        </div>
      </div>
      <Tabs current="home" />
    </>
  );
}
