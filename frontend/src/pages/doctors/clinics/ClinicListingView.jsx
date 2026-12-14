import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../../api";
import { CheckIcon, ClinicIcon, PageState, Svg, StatusChip } from "./clinicParts";
import {
  SECTIONS, countryOf, phoneOf, sectionsDone, servicesList, statusOf, streetOf, submittedOn, typeAndPlace, updatedOn, websiteHref, websiteLabel,
} from "./myClinicsModel";
import { stateOf } from "../../admin/clinicListingsView";
import PinPreview from "../../../components/clinicPin/PinPreview";
import { hasPin, mapsLink } from "../../../components/clinicPin/pinModel";

const BACK = "/doctor-dashboard/clinics";
// The line under each card title of the profile.
const SUBTITLES = ["As you submitted it", "Who our team talks to", "Address and where it is on the map", "Hours, referral process, languages"];
const Value = ({ children }) => (children ? <div className="adpv3-val">{children}</div> : <div className="adpv3-empty">Not provided</div>);
const Item = ({ label, span, children }) => (
  <div className={`adpv3-kv${span ? ` adpv3-${span}` : ""}`}>
    <div className="adpv3-lbl">{label}</div>
    {children}
  </div>
);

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

function Section({ n, children }) {
  return (
    <section className="adpv3-card" aria-labelledby={`mc-v${n}`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{n}</div>
        <div className="adpv3-ttl"><h2 id={`mc-v${n}`}>{SECTIONS[n - 1][0]}</h2><p>{SUBTITLES[n - 1]}</p></div>
      </div>
      <div className="adpv3-cbd"><div className="adpv3-grid">{children}</div></div>
    </section>
  );
}

// The read-only profile of one listing. "Edit listing" in the hero is the only Edit button.
export function ClinicProfile({ listing: l, saved }) {
  const status = statusOf(l);
  const services = servicesList(l);
  const web = websiteHref(l.website);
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
        <div className="adpv3-strip" aria-label="Listing sections">
          {SECTIONS.map(([title], i) => (
            <span className="adpv3-step" key={title}><span className={`adpv3-sc${done[i] ? " adpv3-sc--done" : ""}`}>{done[i] && <CheckIcon />}</span>{title}</span>
          ))}
        </div>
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
        <Item label="Clinic type"><Value>{l.clinicType}</Value></Item>
        <Item label="Website">
          {web ? <div className="adpv3-val"><a className="mc-website" href={web} target="_blank" rel="noopener noreferrer">{websiteLabel(l.website)}</a></div> : <Value>{l.website}</Value>}
        </Item>
        <Item label="Specialties and services" span="full">
          {services.length ? <div className="adpv3-chiprow">{services.map((s, i) => <span key={`${s}-${i}`} className="adpv3-chip adpv3-chip--blue">{s}</span>)}</div> : <div className="adpv3-empty">Not provided</div>}
        </Item>
      </Section>
      <Section n={2}>
        <Item label="Contact person"><Value>{l.contactPerson}</Value></Item>
        <Item label="Email address"><Value>{l.email}</Value></Item>
        <Item label="Phone / WhatsApp"><Value>{phoneOf(l)}</Value></Item>
      </Section>
      <Section n={3}>
        <Item label="Country"><Value>{countryOf(l)}</Value></Item>
        <Item label="State / Province"><Value>{stateOf(l)}</Value></Item>
        <Item label="City"><Value>{l.city}</Value></Item>
        <Item label="ZIP / Postal code"><Value>{l.zip}</Value></Item>
        <Item label="Street address" span="full"><Value>{streetOf(l)}</Value></Item>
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
        <Item label="Notes" span="full">{l.additionalInfo ? <div className="adpv3-val adpv3-val--text">{l.additionalInfo}</div> : <div className="adpv3-empty">Not provided</div>}</Item>
      </Section>

      <div className="adpv3-card mc-foot" data-testid="listing-dates">
        <span className="mc-fnote">Submitted {submittedOn(l) || "—"}</span>
        <span className="mc-fnote">Last updated {updatedOn(l) || "—"}</span>
      </div>
    </div>
  );
}
