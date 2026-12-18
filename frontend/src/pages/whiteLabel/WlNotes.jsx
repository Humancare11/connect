// "Notes": the existing Visit Notes list and note viewer (with their PDF download), read with the white label
// session through /api/consultation-reports/mine, which returns only this patient's signed notes.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import MyVisitNotes from "../user/MyVisitNotes";
import { DeskFoot, DeskMain } from "./WlDesk";
import { Bar, Tabs, WlEmpty } from "./WlParts";
import { EMPTY_STATES } from "../../utils/whiteLabel/emptyStates";
import { useWlNotesEmpty } from "./useWlData";
import { useBase, useDesktop } from "./wlShared";

const VisitNotePreview = lazy(() => import("../doctors/VisitNotePreview"));

export default function WlNotes() {
  const base = useBase();
  const desk = useDesktop();
  const notes = useWlNotesEmpty();
  // With no notes at all, the wrapper shows its own empty state; the shared list is not drawn.
  const list = notes.empty ? <WlEmpty state={EMPTY_STATES.notes} /> : <MyVisitNotes role="whitelabel" base={base} />;
  // Desktop: the same list and note viewer (PDF unchanged); the list gets the design's heading and table look.
  if (desk) {
    return (
      <DeskMain>
        <div className="reuse dk-reuse">
          <Routes>
            <Route
              index
              element={
                <>
                  <h1 className="dk-h1">Visit notes</h1>
                  <p className="dk-mut">Your doctor&apos;s signed notes, newest first.</p>
                  {list}
                </>
              }
            />
            <Route
              path=":reportId"
              element={
                <Suspense fallback={<p className="sub">Loading…</p>}>
                  <VisitNotePreview role="whitelabel" />
                </Suspense>
              }
            />
          </Routes>
        </div>
        <DeskFoot />
      </DeskMain>
    );
  }
  return (
    <>
      <Bar variant="tab" title="Visit notes" />
      <div className="view">
        <div className="reuse">
          <Routes>
            <Route index element={list} />
            <Route
              path=":reportId"
              element={
                <Suspense fallback={<p className="sub">Loading…</p>}>
                  <VisitNotePreview role="whitelabel" />
                </Suspense>
              }
            />
          </Routes>
          <div className="pw">Virtual care by Humancare Connect</div>
        </div>
      </div>
      <Tabs current="notes" />
    </>
  );
}
