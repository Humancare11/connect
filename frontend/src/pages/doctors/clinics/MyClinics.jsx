import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../api";
import { ClinicIcon, PageState, STATUS_DOT, StatusChip } from "./clinicParts";
import { servicesList, statusOf, submittedOn, typeAndPlace, updatedOn } from "./myClinicsModel";

// Doctor dashboard → My Clinics: every clinic listing the doctor submitted. View only here; Edit lives on the View page.
export default function MyClinics() {
  const [listings, setListings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/doctor/clinic-listings")
      .then((res) => { if (active) setListings(Array.isArray(res.data?.listings) ? res.data.listings : []); })
      .catch(() => { if (active) setError("Could not load your clinics. Please refresh the page."); });
    return () => { active = false; };
  }, []);

  if (error) return <PageState tone="error">{error}</PageState>;
  if (!listings) return <PageState>Loading your clinics…</PageState>;

  if (listings.length === 0) {
    return (
      <div className="adpv adpv3" data-testid="my-clinics-empty">
        <header className="adpv3-hero">
          <div className="adpv3-hero-top">
            <div className="adpv3-avatar" aria-hidden="true"><ClinicIcon /></div>
            <div className="adpv3-hero-main">
              <div className="adpv3-chips"><span className="adpv3-chip adpv3-chip--grey">No clinic listed yet</span></div>
              <h1>My clinics</h1>
              <div className="adpv3-sub-line">List your clinic so our team can consider it for suitable patient referrals. This is separate from your own doctor profile.</div>
            </div>
            <div className="adpv3-hero-actions">
              <Link to="/doctor-dashboard/clinics/new" className="adpv3-btn adpe-btn-primary">List my clinic</Link>
            </div>
          </div>
        </header>
      </div>
    );
  }

  return (
    <div className="adpv adpv3" data-testid="my-clinics-list">
      <header className="adpv3-hero">
        <div className="adpv3-hero-top">
          <div className="adpv3-avatar" aria-hidden="true"><ClinicIcon /></div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips"><span className="adpv3-chip adpv3-chip--grey">{listings.length} {listings.length === 1 ? "clinic" : "clinics"} listed</span></div>
            <h1>My clinics</h1>
            <div className="adpv3-sub-line">The clinics you have listed with us for patient referrals.</div>
            <div className="adpv3-sub-line">One listing per clinic. To change a clinic, edit its listing instead of submitting it again.</div>
          </div>
          <div className="adpv3-hero-actions">
            <Link to="/doctor-dashboard/clinics/new" className="adpv3-btn adpe-btn-primary">+ List another clinic</Link>
          </div>
        </div>
        <div className="adpv3-strip" aria-label="Your clinics">
          {listings.map((l) => (
            <span className="adpv3-step" key={l._id}>
              <span className="adpv3-sc"><span className="mc-dot" style={{ background: STATUS_DOT[statusOf(l).chip] }} /></span>
              {l.clinicName}
            </span>
          ))}
        </div>
      </header>

      {listings.map((l, i) => {
        const status = statusOf(l);
        const services = servicesList(l);
        return (
          <section className="adpv3-card" key={l._id} aria-labelledby={`mc-${l._id}`} data-testid="clinic-card">
            <div className="adpv3-chd">
              <div className="adpv3-num" aria-hidden="true">{i + 1}</div>
              <div className="adpv3-ttl"><h2 id={`mc-${l._id}`}>{l.clinicName}</h2><p>{typeAndPlace(l)}</p></div>
              <StatusChip status={status} />
            </div>
            <div className="adpv3-cbd">
              <div className="adpv3-grid">
                <div className="adpv3-kv adpv3-span2">
                  <div className="adpv3-lbl">Specialties and services</div>
                  {services.length
                    ? <div className="adpv3-chiprow">{services.map((s, n) => <span key={`${s}-${n}`} className="adpv3-chip adpv3-chip--blue">{s}</span>)}</div>
                    : <div className="adpv3-empty">Not provided</div>}
                </div>
                <div className="adpv3-kv"><div className="adpv3-lbl">Contact person</div><div className="adpv3-val">{l.contactPerson || "—"}</div></div>
                <div className="adpv3-kv"><div className="adpv3-lbl">Submitted</div><div className="adpv3-val">{submittedOn(l) || "—"}</div></div>
                <div className="adpv3-kv"><div className="adpv3-lbl">Last updated</div><div className="adpv3-val">{updatedOn(l) || "—"}</div></div>
                <div className={`adpv3-kv adpv3-span2${l.status === "contacted" ? " adpv3-kv--note" : ""}`}>
                  <div className="adpv3-lbl">What is happening</div>
                  <div className="adpv3-val adpv3-val--text">{status.line}</div>
                </div>
              </div>
            </div>
            <div className="mc-foot">
              <span className="mc-fnote">{typeAndPlace(l)}</span>
              <div className="adpv3-actions">
                <Link to={`/doctor-dashboard/clinics/${l._id}`} className="adpv3-btn adpe-btn-primary" aria-label={`View ${l.clinicName}`}>View</Link>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
