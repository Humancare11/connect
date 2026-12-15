import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../../api";
import {
  AddressItems, ClinicIcon, ClinicInfoItems, ContactItems, NotesItem, PageState, ProfileSection, SectionStrip, Svg, StatusChip,
} from "./clinicParts";
import { SECTIONS, sectionsDone, statusOf, submittedOn, typeAndPlace, updatedOn } from "./myClinicsModel";
import PinPreview from "../../../components/clinicPin/PinPreview";
import { hasPin, mapsLink } from "../../../components/clinicPin/pinModel";

const BACK = "/doctor-dashboard/clinics";
// The line under each card title of the profile.
const SUBTITLES = ["As you submitted it", "Who our team talks to", "Address and where it is on the map", "Hours, referral process, languages"];

// The page title of My Clinics, above the profile and above the empty state.
export const ClinicPageTitle = () => (
  <div className="mc-ptitle">
    <h1>My clinic</h1>
    <p>The clinic you have listed with us for patient referrals. To change anything, use Edit listing.</p>
  </div>
);

// /doctor-dashboard/clinics/:id: one listing by its id, shown as the profile.
export default function ClinicListingView() {
  const { id } = useParams();
  const location = useLocation();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setListing(null); setError(""); setNotFound(false);
    api
      .get(`/api/doctor/clinic-listing/${id}`)
      .then((res) => { if (active) setListing(res.data?.listing || null); if (active && !res.data?.listing) setNotFound(true); })
      .catch((err) => { if (!active) return; if (err.response?.status === 404) setNotFound(true); else setError("Could not load this listing. Please refresh the page."); });
    return () => { active = false; };
  }, [id]);

  if (notFound) return <PageState>This clinic listing was not found. <Link to={BACK} className="mc-link">Back to My clinics</Link></PageState>;
  if (error) return <PageState tone="error">{error}</PageState>;
  if (!listing) return <PageState>Loading the listing…</PageState>;

  return <ClinicProfile listing={listing} saved={location.state?.saved} />;
}

const Section = ({ n, children }) => <ProfileSection n={n} title={SECTIONS[n - 1][0]} subtitle={SUBTITLES[n - 1]}>{children}</ProfileSection>;

// The read-only profile of one listing. "Edit listing" in the hero is the only Edit button.
export function ClinicProfile({ listing: l, saved }) {
  const status = statusOf(l);
  const done = sectionsDone(l);

  return (
    <div className="adpv adpv3" data-testid="clinic-listing-view" data-status={l.status || "new"}>
      <ClinicPageTitle />
      {saved && <div className="adpv3-card mc-notice" role="status">{saved}</div>}
      <header className="adpv3-hero">
        <div className="adpv3-hero-top">
          <div className="adpv3-avatar" aria-hidden="true"><ClinicIcon /></div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips"><StatusChip status={status} /></div>
            <h1>{l.clinicName}</h1>
            <div className="adpv3-sub-line">{typeAndPlace(l)}</div>
            <div className="adpv3-sub-line">Last updated {updatedOn(l)}</div>
          </div>
          <div className="mc-hero-actions">
            <Link to={`${BACK}/${l._id}/edit`} className="adpv3-btn"><Svg size={15}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></Svg>Edit listing</Link>
            <div className="adpv3-offset">Changes you save are seen by our team.</div>
          </div>
        </div>
        <SectionStrip titles={SECTIONS.map(([title]) => title)} done={done} />
      </header>

      <section className="adpv3-card" aria-label="What is happening">
        <div className="adpv3-cbd">
          <div className={`adpv3-kv${l.status === "contacted" ? " adpv3-kv--note" : ""}`} data-testid="status-message">
            <div className="adpv3-lbl">What is happening</div>
            <div className="adpv3-val adpv3-val--text">{status.line}</div>
          </div>
        </div>
      </section>

      <Section n={1}>
        <ClinicInfoItems listing={l} />
      </Section>
      <Section n={2}>
        <ContactItems listing={l} />
      </Section>
      <Section n={3}>
        <AddressItems listing={l} />
        <div className="adpv3-full" data-testid="view-pin">
          {hasPin(l) ? (
            <>
              <PinPreview latitude={l.latitude} longitude={l.longitude} />
              <div className="cpin-row">
                <span>Pin placed by you</span>
                <a className="cpin-link" href={mapsLink(l.latitude, l.longitude)} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
              </div>
            </>
          ) : (
            <div className="cpin-nopin">
              <b>No pin placed yet</b>
              <span>Add a pin so patients and our team can find the exact spot.</span>
              <Link to={`${BACK}/${l._id}/edit`} className="adpv3-btn adpv3-btn--sm">Add pin in Edit listing</Link>
            </div>
          )}
        </div>
      </Section>
      <Section n={4}>
        <NotesItem listing={l} />
      </Section>

      <div className="adpv3-card mc-foot" data-testid="listing-dates">
        <span className="mc-fnote">Submitted {submittedOn(l) || "—"}</span>
        <span className="mc-fnote">Last updated {updatedOn(l) || "—"}</span>
      </div>
    </div>
  );
}
