import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../../api";
import { CheckIcon, ClinicIcon, PageState, Svg, StatusChip } from "./clinicParts";
import {
  SECTIONS, countryOf, phoneOf, sectionsDone, servicesList, statusOf, streetOf, typeAndPlace, updatedOn, websiteHref, websiteLabel,
} from "./myClinicsModel";
import { stateOf } from "../../admin/clinicListingsView";
import PinPreview from "../../../components/clinicPin/PinPreview";
import { hasPin, mapsLink } from "../../../components/clinicPin/pinModel";

const BACK = "/doctor-dashboard/clinics";
const Value = ({ children }) => (children ? <div className="adpv3-val">{children}</div> : <div className="adpv3-empty">Not provided</div>);
const Item = ({ label, req, opt, span, children }) => (
  <div className={`adpv3-kv${span ? ` adpv3-${span}` : ""}`}>
    <div className="adpv3-lbl">{label}{req && <> <span className="adpv3-rq">*</span></>}{opt && <> <span className="adpv3-op">optional</span></>}</div>
    {children}
  </div>
);

// One listing, read only. "Edit listing" in the hero is the only Edit button of My Clinics.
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

  const l = listing;
  const status = statusOf(l);
  const services = servicesList(l);
  const web = websiteHref(l.website);
  const done = sectionsDone(l);
  const saved = location.state?.saved;

  const Section = ({ n, children }) => (
    <section className="adpv3-card" aria-labelledby={`mc-v${n}`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{n}</div>
        <div className="adpv3-ttl"><h2 id={`mc-v${n}`}>{SECTIONS[n - 1][0]}</h2><p>{SECTIONS[n - 1][1]}</p></div>
        <span className={`adpv3-chip ${n === 4 ? "adpv3-chip--grey" : "adpv3-chip--red"}`}>{n === 4 ? "Optional" : "Mandatory"}</span>
        {done[n - 1] && <span className="adpv3-chip adpv3-chip--green"><span className="adpv3-dot" aria-hidden="true" />Completed</span>}
      </div>
      <div className="adpv3-cbd"><div className="adpv3-grid">{children}</div></div>
    </section>
  );

  return (
    <div className="adpv adpv3" data-testid="clinic-listing-view" data-status={l.status || "new"}>
      <div className="adpv3-top">
        <div className="adpv3-crumb"><Link to={BACK} className="mc-link">My clinics</Link><span className="adpv3-sep">/</span><strong>{l.clinicName}</strong></div>
      </div>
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

      <div className={`adpv3-card mc-msg mc-msg--${l.status || "new"}`} data-testid="status-message">
        <strong>{status.view[0]}</strong><small>{status.view[1]}</small>
      </div>

      <Section n={1}>
        <Item label="Clinic / facility name" req><Value>{l.clinicName}</Value></Item>
        <Item label="Clinic type" req><Value>{l.clinicType}</Value></Item>
        <Item label="Website" opt>
          {web ? <div className="adpv3-val"><a className="mc-website" href={web} target="_blank" rel="noopener noreferrer">{websiteLabel(l.website)}</a></div> : <Value>{l.website}</Value>}
        </Item>
        <Item label="Specialties and services" req span="span3">
          {services.length ? <div className="adpv3-chiprow">{services.map((s, i) => <span key={`${s}-${i}`} className="adpv3-chip adpv3-chip--blue">{s}</span>)}</div> : <div className="adpv3-empty">Not provided</div>}
        </Item>
      </Section>
      <Section n={2}>
        <Item label="Contact person" req><Value>{l.contactPerson}</Value></Item>
        <Item label="Email address" req><Value>{l.email}</Value></Item>
        <Item label="Phone / WhatsApp" req><Value>{phoneOf(l)}</Value></Item>
      </Section>
      <Section n={3}>
        <Item label="Country" req><Value>{countryOf(l)}</Value></Item>
        <Item label="State / Province"><Value>{stateOf(l)}</Value></Item>
        <Item label="City" req><Value>{l.city}</Value></Item>
        <Item label="ZIP / Postal code" req><Value>{l.zip}</Value></Item>
        <Item label="Street address" req span="full"><Value>{streetOf(l)}</Value></Item>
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
        <Item label="Notes" opt span="full">{l.additionalInfo ? <div className="adpv3-val adpv3-val--text">{l.additionalInfo}</div> : <div className="adpv3-empty">Not provided</div>}</Item>
      </Section>
    </div>
  );
}
