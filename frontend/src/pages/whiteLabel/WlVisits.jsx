// "Visits": every visit as a table row (open ones first, then completed ones), stacked rows on the phone layout. The row's button opens its status, or its Visit complete screen once it is done.
import { visitPhase } from "../../utils/whiteLabel/visitStatus";
import { DeskFoot, DeskMain, VisitsTable } from "./WlDesk";
import { Bar, Footer, Tabs, WlEmpty } from "./WlParts";
import { EMPTY_STATES } from "../../utils/whiteLabel/emptyStates";
import { useDesktop } from "./wlShared";
import { useWlVisits } from "./useWlData";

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
            <WlEmpty state={EMPTY_STATES.visits} />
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
            <WlEmpty state={EMPTY_STATES.visits} />
          ) : (
            <VisitsTable items={[...open, ...past]} />
          )}
          <Footer />
        </div>
      </div>
      <Tabs current="visits" />
    </>
  );
}
