// "Visits": every visit as a card (open ones first, then completed ones). Tapping one opens its status, or its
// Visit complete screen once it is done.
import { Link } from "react-router-dom";
import { visitLine, consultationTypeLabel } from "../../utils/whiteLabel/consultationType";
import { VISIT_LABEL } from "../../utils/whiteLabel/visitFlow";
import { doctorLabel, visitPhase } from "../../utils/whiteLabel/visitStatus";
import { DeskFoot, DeskMain, VisitsTable } from "./WlDesk";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase, useDesktop, whenText } from "./wlShared";
import { useWlVisits } from "./useWlData";

const PILL = { matching: ["Matching a doctor", "wait"], assigned: ["Waiting for doctor", "wait"], confirmed: ["Confirmed", "ok"], done: ["Completed", ""] };

function VisitCard({ card }) {
  const base = useBase();
  const phase = visitPhase(card);
  const [label, tone] = PILL[phase];
  const where = visitLine(card.consultationType, card.visit);
  return (
    <Link className="card" to={phase === "done" ? `${base}/complete/${card.id}` : `${base}/visit/${card.id}`}>
      <span className="top">
        <span>
          <b>{doctorLabel(card.doctorName) || card.specialty || "Virtual visit"}</b>
          <small>{[card.doctorName ? card.specialty : "", VISIT_LABEL[card.consultationType] || consultationTypeLabel(card.consultationType)].filter(Boolean).join(" · ")}</small>
        </span>
        <span className={`pill ${tone}`}>{label}</span>
      </span>
      <small>{whenText(card)}</small>
      {where && <small>{where}</small>}
    </Link>
  );
}

export default function WlVisits() {
  const { items, loading, error } = useWlVisits();
  const open = items.filter((c) => visitPhase(c) !== "done");
  const past = items.filter((c) => visitPhase(c) === "done");
  const desk = useDesktop();
  if (desk) {
    return (
      <DeskMain>
        <h1 className="dk-h1">My visits</h1>
        <p className="dk-mut">Upcoming and past visits.</p>
        <div className="dk-gap">
          {loading ? (
            <p className="sub" role="status">Loading your visits…</p>
          ) : error ? (
            <p className="err" role="alert">{error}</p>
          ) : items.length === 0 ? (
            <div className="dk-card dk-empty">No visits yet. Choose Virtual visit on Home to see a doctor.</div>
          ) : (
            <VisitsTable items={[...open, ...past]} />
          )}
        </div>
        <DeskFoot />
      </DeskMain>
    );
  }
  return (
    <>
      <Bar variant="tab" title="My visits" />
      <div className="view">
        <div className="pad">
          {loading ? (
            <p className="sub" role="status">Loading your visits…</p>
          ) : error ? (
            <p className="err" role="alert">{error}</p>
          ) : items.length === 0 ? (
            <div className="empty">No visits yet. Tap Virtual visit on Home to see a doctor.</div>
          ) : (
            <>
              {open.length > 0 && (
                <>
                  <h3 className="sec2">Upcoming</h3>
                  <div className="list">{open.map((c) => <VisitCard key={c.id} card={c} />)}</div>
                </>
              )}
              {past.length > 0 && (
                <>
                  <h3 className="sec2">Past visits</h3>
                  <div className="list">{past.map((c) => <VisitCard key={c.id} card={c} />)}</div>
                </>
              )}
            </>
          )}
          <Footer />
        </div>
      </div>
      <Tabs current="visits" />
    </>
  );
}
