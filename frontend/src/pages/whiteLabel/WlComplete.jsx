// "Visit complete": the doctor and care name, and links to what the doctor has shared for this visit (prescription,
// medical certificate, visit note / report). They are read through the patient's own endpoints with the white label
// session, which return only this patient's documents. The PDFs are made by the Records and Notes pages.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api";
import VisitNoteDownload from "../../components/VisitNoteDownload";
import { doctorLabel, visitPhase } from "../../utils/whiteLabel/visitStatus";
import Icon from "./WlIcons";
import { Bar, Footer, Tabs } from "./WlParts";
import { useBase } from "./wlShared";
import { useWlVisits } from "./useWlData";

const AS = { authRole: "whitelabel" };
const idOf = (ref) => String(ref?._id || ref || "");
const ofVisit = (list, id) => (Array.isArray(list) ? list : []).filter((x) => idOf(x.appointmentId) === id);

export default function WlComplete() {
  const { id } = useParams();
  const base = useBase();
  const navigate = useNavigate();
  const { items, loading } = useWlVisits();
  const card = items.find((c) => c.id === id);
  const [docs, setDocs] = useState({ loading: true, rx: [], certs: [], notes: [], pending: false });
  const [tick, setTick] = useState(0);

  // Documents appear while the doctor finishes the paperwork, so look again for a few minutes.
  useEffect(() => {
    let live = true;
    Promise.allSettled([
      api.get("/api/medical/my-prescriptions", AS),
      api.get("/api/medical/my-certificates", AS),
      api.get("/api/consultation-reports/mine", AS),
    ]).then(([rx, certs, notes]) => {
      if (!live) return;
      setDocs({
        loading: false,
        rx: rx.status === "fulfilled" ? ofVisit(rx.value.data, id) : [],
        certs: certs.status === "fulfilled" ? ofVisit(certs.value.data, id) : [],
        notes: notes.status === "fulfilled" ? ofVisit(notes.value.data?.reports, id) : [],
        pending: notes.status === "fulfilled" ? ofVisit(notes.value.data?.pending, id).length > 0 : false,
      });
    });
    return () => {
      live = false;
    };
  }, [id, tick]);
  useEffect(() => {
    if (tick >= 6) return undefined;
    const timer = setTimeout(() => setTick((n) => n + 1), 30 * 1000);
    return () => clearTimeout(timer);
  }, [tick]);

  const none = !docs.loading && !docs.rx.length && !docs.certs.length && !docs.notes.length;
  const stillOpen = card && visitPhase(card) === "confirmed" && (card.consultationType || "video") === "video";

  return (
    <>
      <Bar variant="step" title="My visit" />
      <div className="view">
        <div className="pad">
          <h2>Visit complete</h2>
          <p className="sub">
            {[doctorLabel(card?.doctorName), card?.specialty].filter(Boolean).join(" · ") || (loading ? "" : "Thank you for your visit")}
          </p>
          <p className="note">Your visit summary and any prescriptions are saved to your records. They appear below as soon as your doctor shares them.</p>

          <h3 className="sec">From this visit</h3>
          {docs.loading ? (
            <p className="sub">Looking for your documents…</p>
          ) : (
            <div className="doclinks">
              {docs.rx.map((rx) => (
                <Link key={rx._id} to={`${base}/records?tab=prescriptions`}>
                  <span className="ic"><Icon name="pill" /></span>
                  <span>Prescription<small>{rx.diagnosis || "From your doctor"}</small></span>
                  <span className="pdf">View · PDF</span>
                </Link>
              ))}
              {docs.certs.map((c) => (
                <Link key={c._id} to={`${base}/records?tab=certificates`}>
                  <span className="ic"><Icon name="file" /></span>
                  <span>Medical certificate<small>From your doctor</small></span>
                  <span className="pdf">View · PDF</span>
                </Link>
              ))}
              {docs.notes.map((n) => (
                <div key={n._id} style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
                  <Link to={`${base}/visit-notes/${n._id}`} style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, border: "1.5px solid #e4e0ee", borderRadius: 14, padding: 12, textDecoration: "none", fontWeight: 700, fontSize: 14 }}>
                    <span className="ic"><Icon name="note" /></span>
                    <span>Visit note / report<small style={{ display: "block", fontWeight: 500, color: "#625b73", fontSize: 12 }}>View</small></span>
                  </Link>
                  <VisitNoteDownload report={n} role="whitelabel" className="chip">PDF</VisitNoteDownload>
                </div>
              ))}
              {none && <div className="empty">{docs.pending ? "Your doctor is preparing the visit note." : "No documents yet. We'll notify you here when your doctor shares them."}</div>}
            </div>
          )}

          {stillOpen && <Link className="btn ghost" to={`${base}/call/${id}`} state={{ role: "user" }}>Rejoin the visit</Link>}
          <button type="button" className="btn" onClick={() => navigate(base)}>Back to home</button>
          <Footer />
        </div>
      </div>
      <Tabs current="" />
    </>
  );
}
