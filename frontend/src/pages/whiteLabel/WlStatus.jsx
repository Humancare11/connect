// "My visit": the timeline Request sent -> Care team matching a doctor -> Your visit. When the doctor has confirmed it
// shows the doctor card and "Join video visit" (a house call or clinic visit shows the confirmed place instead). There
// is no "Cancel request": a covered (₹0, partner-billed) booking has no patient cancel in the system today.
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { initials } from "../../utils/whiteLabel/brand";
import { visitLine } from "../../utils/whiteLabel/consultationType";
import { VISIT_LABEL } from "../../utils/whiteLabel/visitFlow";
import { doctorLabel, timelineFor, visitPhase } from "../../utils/whiteLabel/visitStatus";
import Icon from "./WlIcons";
import { DeskFoot, DeskMain } from "./WlDesk";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase, useDesktop, whenText } from "./wlShared";
import { useWlVisits } from "./useWlData";

const TYPE_ICON = { video: "vid", "house-call": "home", "in-clinic": "pin" };

// Desktop: the timeline in the left card; the doctor, when, cost and the buttons in the right one.
function DeskStatus({ id, card, loading, error, home }) {
  const base = useBase();
  if (!card) {
    return (
      <DeskMain>
        <section className="dk-card dk-form">
          {loading ? (
            <p className="sub" role="status">Loading your visit…</p>
          ) : (
            <>
              <h2>We couldn&apos;t find this visit</h2>
              <p className="sub">{error || "It may have been cancelled, or the link is old."}</p>
              <div className="dk-acts"><span /><button type="button" className="dk-pill" onClick={home}>Back to home</button></div>
            </>
          )}
        </section>
        <DeskFoot />
      </DeskMain>
    );
  }
  const when = whenText(card);
  const timeline = timelineFor(card, when);
  const phase = visitPhase(card);
  const type = card.consultationType || "video";
  const place = visitLine(type, card.visit);
  return (
    <DeskMain>
      <div className="dk-two">
        <section className="dk-card dk-form">
          <h2>{timeline.title}</h2>
          <p className="sub dk-sub0">{["Visit " + id.slice(-6).toUpperCase(), card.specialty, VISIT_LABEL[type] || VISIT_LABEL.video].filter(Boolean).join(" · ")}</p>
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
          {phase === "confirmed" && type !== "video" ? (
            <p className="note">
              {type === "house-call" ? "The doctor will visit you at " : "Please visit "}
              <b>{place || (type === "house-call" ? "your address" : "the clinic")}</b>
              {when ? ` · ${when}` : ""}.
            </p>
          ) : phase !== "confirmed" ? (
            <p className="note">
              {phase === "assigned"
                ? `Waiting for ${doctorLabel(card.doctorName)} to confirm. We'll notify you here.`
                : "A care coordinator is matching you with a licensed doctor. You'll get a notification here."}
            </p>
          ) : null}
        </section>
        <aside className="dk-card dk-sum dk-rail">
          <div className="dk-doc dk-doc--rail">
            {card.doctorName ? (
              <span className="dk-avbig" aria-hidden="true">{initials(card.doctorName)}</span>
            ) : (
              <span className="dk-ic"><Icon name={TYPE_ICON[type] || "vid"} /></span>
            )}
            <div>
              <h3>{card.doctorName ? doctorLabel(card.doctorName) : "Matching a doctor"}</h3>
              <span className="dk-mut dk-small">{card.specialty || VISIT_LABEL[type] || VISIT_LABEL.video}</span>
            </div>
          </div>
          <div className="dk-row"><span>When</span><span>{when}</span></div>
          {/* The place shows once the doctor has confirmed, as on the phone screen. */}
          {phase === "confirmed" && type === "house-call" && place && <div className="dk-row"><span>Address</span><span>{place}</span></div>}
          {phase === "confirmed" && type === "in-clinic" && place && <div className="dk-row"><span>Clinic</span><span>{place}</span></div>}
          <div className="dk-row"><span>Cost</span><span>₹0 · Covered</span></div>
          {phase === "confirmed" && type === "video" && (
            <Link className="dk-pill dk-wide" to={`${base}/call/${card.id}`} state={{ role: "user" }}>Join video visit</Link>
          )}
          <button type="button" className="dk-pill ghost dk-wide" onClick={home}>Back to home</button>
        </aside>
      </div>
      <DeskFoot />
    </DeskMain>
  );
}

export default function WlStatus() {
  const { id } = useParams();
  const base = useBase();
  const navigate = useNavigate();
  const { items, loading, error } = useWlVisits();
  const card = items.find((c) => c.id === id);
  const desk = useDesktop();
  if (card && visitPhase(card) === "done") return <Navigate to={`${base}/complete/${id}`} replace />;

  const home = () => navigate(base);
  if (desk) return <DeskStatus id={id} card={card} loading={loading} error={error} home={home} />;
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
