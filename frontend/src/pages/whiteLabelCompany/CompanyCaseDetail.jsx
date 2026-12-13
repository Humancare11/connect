import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { companyApi } from "./companyApi";
import { StatusBadge } from "./CompanyDashboard";
import { BASE, errorMessage, formatPreferred, formatWhen, statusLabel, visitLabel } from "./companyLogic";

// Keyed by id: opening another case starts from a clean state.
export default function CompanyCaseDetail() {
  const { id } = useParams();
  return <CaseView key={id} id={id} />;
}

function CaseView({ id }) {
  const loc = useLocation();
  const [c, setC] = useState(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);
  const back = `${BASE}/dashboard${typeof loc.state?.search === "string" ? loc.state.search : ""}`;

  useEffect(() => {
    let live = true;
    companyApi.caseById(id)
      .then((r) => live && setC(r.data.case))
      .catch((err) => { if (!live) return; if (err?.response?.status === 404) setMissing(true); else setError(errorMessage(err, "Could not load this case.")); });
    return () => { live = false; };
  }, [id]);

  const Back = <Link to={back} className="wlc-link wlc-back">← Back to cases</Link>;
  if (missing) return <div className="wlc-page">{Back}<div className="wlc-empty" role="alert"><p>This case was not found.</p></div></div>;
  if (error) return <div className="wlc-page">{Back}<div className="wlc-empty" role="alert"><p>{error}</p></div></div>;
  if (!c) return <div className="wlc-page">{Back}<p className="wlc-empty">Loading case…</p></div>;

  const rows = [
    ["Patient", c.patientName || "—"], ["Reference", c.reference || "—"], ["Policy number", c.policyNumber || "—"],
    ["Case number", c.caseNumber], ["Visit type", visitLabel(c.visitType)],
    ["Requested time", formatPreferred(c.preferredDate, c.preferredTime, c.asap) || "—"],
    ["Booked", formatWhen(c.createdAt) || "—"],
    ["Doctor", c.doctor ? `${c.doctor.name}${c.doctor.specialty ? `, ${c.doctor.specialty}` : ""}` : "Not assigned yet"],
  ];
  if (c.scheduled) rows.push(["Scheduled", formatPreferred(c.scheduled.date, c.scheduled.time, false)]);

  return (
    <div className="wlc-page">
      {Back}
      <div className="wlc-head"><h1 className="wlc-h1">{c.patientName || "Case"}</h1><StatusBadge status={c.status} /></div>
      <dl className="wlc-dl">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <h2 className="wlc-h2">Progress</h2>
      {c.timeline.length === 0 ? <p className="wlc-sub">No updates yet.</p> : (
        <ol className="wlc-timeline">
          {c.timeline.map((t, i) => (
            <li key={`${t.status}-${i}`} className={i === c.timeline.length - 1 ? "wlc-timeline__now" : ""}>
              <strong>{statusLabel(t.status)}</strong><span className="wlc-sub">{formatWhen(t.at)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
