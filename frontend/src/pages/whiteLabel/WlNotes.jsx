// "Notes": the existing Visit Notes list and note viewer (with their PDF download), read with the white label
// session through /api/consultation-reports/mine, which returns only this patient's signed notes.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import MyVisitNotes from "../user/MyVisitNotes";
import { Bar, Tabs } from "./WlParts";
import { useBase } from "./wlShared";

const VisitNotePreview = lazy(() => import("../doctors/VisitNotePreview"));

export default function WlNotes() {
  const base = useBase();
  return (
    <>
      <Bar variant="tab" title="Visit notes" />
      <div className="view">
        <div className="reuse">
          <Routes>
            <Route index element={<MyVisitNotes role="whitelabel" base={base} />} />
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
