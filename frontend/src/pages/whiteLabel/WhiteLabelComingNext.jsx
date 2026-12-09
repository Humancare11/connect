// Placeholder for a white label page that is not built yet (booking arrives in a later phase). Styled with the patient
// dashboard's empty state so it sits inside the dashboard layout.
import { Link } from "react-router-dom";
import "../user/dashboard.css";

export default function WhiteLabelComingNext({ title, subtitle, backTo }) {
  return (
    <div className="hc-dash__page">
      <div className="hc-dash__header">
        <div className="hc-dash__header-text">
          <p className="hc-dash__eyebrow">Humancare Connect</p>
          <h1 className="hc-dash__title">{title}</h1>
          {subtitle && <p className="hc-dash__subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="hc-dash__section">
        <div className="hc-dash__empty">
          <div className="hc-dash__empty-icon">…</div>
          <h3>Coming next</h3>
          <p>This part of the service is being finished. Please check back soon.</p>
          <Link to={backTo} className="hc-dash__empty-cta">Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
