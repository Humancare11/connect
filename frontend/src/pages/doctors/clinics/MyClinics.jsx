import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../api";
import { ClinicIcon, PageState } from "./clinicParts";
import { ClinicPageTitle, ClinicProfile } from "./ClinicListingView";

// Doctor dashboard → My Clinics: the profile of the doctor's newest clinic listing, or the invitation to list one.
export default function MyClinics() {
  const [listings, setListings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/doctor/clinic-listings")
      .then((res) => { if (active) setListings(Array.isArray(res.data?.listings) ? res.data.listings : []); })
      .catch(() => { if (active) setError("Could not load your clinic. Please refresh the page."); });
    return () => { active = false; };
  }, []);

  if (error) return <PageState tone="error">{error}</PageState>;
  if (!listings) return <PageState>Loading your clinic…</PageState>;

  // The server returns the listings newest first; only the newest is shown.
  if (listings.length > 0) return <ClinicProfile listing={listings[0]} />;

  return (
    <div className="adpv adpv3" data-testid="my-clinics-empty">
      <ClinicPageTitle />
      <section className="adpv3-card mc-empty">
        <div className="mc-empty-icon" aria-hidden="true"><ClinicIcon /></div>
        <h2>No clinic listed yet</h2>
        <p>List your clinic so our team can consider it for suitable patient referrals. This is separate from your own doctor profile.</p>
        <Link to="/doctor-dashboard/clinics/new" className="adpv3-btn adpe-btn-primary">List my clinic</Link>
      </section>
    </div>
  );
}
