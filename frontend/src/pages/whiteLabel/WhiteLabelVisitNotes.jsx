// White label Visit Notes: the patient My Visit Notes page (pages/user/MyVisitNotes.jsx, VisitNote.css). There is no
// /api/white-label visit notes endpoint yet, and the patient API must never be called from these pages, so the list is
// empty until that endpoint arrives.
import { Link } from "react-router-dom";
import "../doctors/DoctorPatients.css";
import "../doctors/VisitNote.css";

export default function WhiteLabelVisitNotes({ base }) {
  return (
    <div className="vn-page">
      <span className="vn-eyebrow">Patient account</span>
      <h2>Visit Notes</h2>
      <p className="vn-sub">
        All your consultation notes, newest first. Drafts are never shown here. Looking for other reports?{" "}
        <Link to={`${base}/records`}>Go to My Records</Link>
      </p>
      <div className="vn-empty">No consultations yet. Your doctor&apos;s signed notes will appear here.</div>
    </div>
  );
}
