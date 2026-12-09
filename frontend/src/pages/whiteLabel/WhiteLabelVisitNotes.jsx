// White label Visit Notes: the normal patient My Visit Notes page (pages/user/MyVisitNotes.jsx) and its preview
// (pages/doctors/VisitNotePreview.jsx), both read with the white label session through /api/consultation-reports/mine,
// which returns only this patient's signed notes. Drafts are never sent to the patient.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import MyVisitNotes from "../user/MyVisitNotes";

const VisitNotePreview = lazy(() => import("../doctors/VisitNotePreview"));

export default function WhiteLabelVisitNotes({ base }) {
  return (
    <Routes>
      <Route index element={<MyVisitNotes role="whitelabel" base={base} />} />
      <Route
        path=":reportId"
        element={
          <Suspense fallback={<div className="vn-empty">Loading…</div>}>
            <VisitNotePreview role="whitelabel" />
          </Suspense>
        }
      />
    </Routes>
  );
}
