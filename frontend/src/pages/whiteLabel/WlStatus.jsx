// "My visit": the timeline Request sent -> Care team matching a doctor -> Your visit. When the doctor has confirmed it
// shows the doctor card and "Join video visit" (a house call or clinic visit shows the confirmed place instead). There
// is no "Cancel request": a covered (₹0, partner-billed) booking has no patient cancel in the system today.
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { initials } from "../../utils/whiteLabel/brand";
import { visitLine } from "../../utils/whiteLabel/consultationType";
import { doctorLabel, timelineFor, visitPhase } from "../../utils/whiteLabel/visitStatus";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase, whenText } from "./wlShared";
import { useWlVisits } from "./useWlData";

export default function WlStatus() {
  const { id } = useParams();
  const base = useBase();
  const navigate = useNavigate();
  const { items, loading, error } = useWlVisits();
  const card = items.find((c) => c.id === id);
  if (card && visitPhase(card) === "done") return <Navigate to={`${base}/complete/${id}`} replace />;

  const home = () => navigate(base);
  const when = card ? whenText(card) : "";
  const timeline = card ? timelineFor(card, when) : null;
  const phase = card ? visitPhase(card) : "";
  const type = card?.consultationType || "video";
  const place = card ? visitLine(type, card.visit) : "";

  return (
    <>
      <Bar variant="step" title="My visit" />
      <div className="view">
        <div className="pad">
          {!card ? (
            loading ? (
              <p className="sub" role="status">Loading your visit…</p>
            ) : (
              <>
                <h2>We couldn&apos;t find this visit</h2>
                <p className="sub">{error || "It may have been cancelled, or the link is old."}</p>
                <button type="button" className="btn ghost" onClick={home}>Back to home</button>
              </>
            )
          ) : (
            <>
              <h2>{timeline.title}</h2>
              <p className="sub">Visit {id.slice(-6).toUpperCase()}</p>
              <ol className="tl">
                {timeline.steps.map((s) => (
                  <li key={s.label}>
                    <span className={`dot${s.state ? ` ${s.state}` : ""}`}>{s.state === "done" ? "✓" : ""}</span>
                    <span>
                      <b>{s.label}</b>
                      {s.sub && <small>{s.sub}</small>}
                    </span>
                  </li>
                ))}
              </ol>

              {phase === "confirmed" ? (
                <>
                  <div className="doc">
                    <span className="av">{initials(card.doctorName)}</span>
                    <span>
                      <b>{doctorLabel(card.doctorName)}</b>
                      <br />
                      <small style={{ color: "#625b73" }}>{card.specialty || "Doctor"}</small>
                    </span>
                  </div>
                  {type === "video" ? (
                    <Link className="btn" to={`${base}/call/${card.id}`} state={{ role: "user" }}>Join video visit</Link>
                  ) : (
                    <p className="note">
                      {type === "house-call" ? "The doctor will visit you at " : "Please visit "}
                      <b>{place || (type === "house-call" ? "your address" : "the clinic")}</b>
                      {when ? ` · ${when}` : ""}.
                    </p>
                  )}
                </>
              ) : (
                <p className="note">
                  {phase === "assigned"
                    ? `Waiting for ${doctorLabel(card.doctorName)} to confirm. We'll notify you here.`
                    : "A care coordinator is matching you with a licensed doctor. You'll get a notification here."}
                </p>
              )}
              <button type="button" className="btn ghost" onClick={home}>Back to home</button>
              <Footer />
            </>
          )}
        </div>
      </div>
      <Tabs current="" />
    </>
  );
}
