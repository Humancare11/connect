// Small pieces shared by the My Clinics screens. They use the doctor-profile View / Edit classes (adpv3-*, adpe-*).
import "../../admin/AdminDoctorProfile.css";
import "./myClinics.css";
import { countryOf, isMailtoSafe, phoneOf, servicesOf, stateOf, websiteHref, websiteLabel } from "../../admin/clinicListingsView";
import { streetOf } from "./myClinicsModel";

export const Svg = ({ children, size = 17, stroke = "#1546b5", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
export const ClinicIcon = ({ size = 40 }) => (
  <Svg size={size} stroke="#1546b5" width={1.8}><path d="M3 21V8l9-5 9 5v13M9 21v-6h6v6M12 9v4M10 11h4" /></Svg>
);
export const CheckIcon = () => <Svg size={12} stroke="#087a41" width={3}><path d="M5 12l5 5 9-10" /></Svg>;

// The admin status as a chip: Submitted / Contacted / Closed.
export function StatusChip({ status }) {
  return <span className={`adpv3-chip adpv3-chip--${status.chip}`}><span className="adpv3-dot" aria-hidden="true" />{status.label}</span>;
}
export const STATUS_DOT = { blue: "#1546b5", amber: "#d99a12", green: "#087a41" };

// Loading, error and not-found states, with a way back.
export function PageState({ children, tone }) {
  return <div className="adpv adpv3"><div className={`adpv3-card mc-state${tone === "error" ? " mc-state--err" : ""}`} role={tone === "error" ? "alert" : "status"}>{children}</div></div>;
}

// The read-only profile pieces, shared by the doctor's "My clinic" page and the admin's listing page.
export const Value = ({ children }) => (children ? <div className="adpv3-val">{children}</div> : <div className="adpv3-empty">Not provided</div>);
export const Item = ({ label, span, children }) => (
  <div className={`adpv3-kv${span ? ` adpv3-${span}` : ""}`}>
    <div className="adpv3-lbl">{label}</div>
    {children}
  </div>
);

// One numbered card. `extra` sits at the right of its header.
export function ProfileSection({ n, title, subtitle, extra, children }) {
  return (
    <section className="adpv3-card" aria-labelledby={`mc-v${n}`}>
      <div className="adpv3-chd">
        <div className="adpv3-num" aria-hidden="true">{n}</div>
        <div className="adpv3-ttl"><h2 id={`mc-v${n}`}>{title}</h2><p>{subtitle}</p></div>
        {extra}
      </div>
      <div className="adpv3-cbd"><div className="adpv3-grid">{children}</div></div>
    </section>
  );
}

// The row of section names under the hero, ticked when the section is filled.
export const SectionStrip = ({ titles, done }) => (
  <div className="adpv3-strip" aria-label="Listing sections">
    {titles.map((title, i) => (
      <span className="adpv3-step" key={title}><span className={`adpv3-sc${done[i] ? " adpv3-sc--done" : ""}`}>{done[i] && <CheckIcon />}</span>{title}</span>
    ))}
  </div>
);

export function ClinicInfoItems({ listing }) {
  const services = servicesOf(listing);
  const web = websiteHref(listing.website);
  return (
    <>
      <Item label="Clinic type"><Value>{listing.clinicType}</Value></Item>
      <Item label="Website">
        {web ? <div className="adpv3-val"><a className="mc-website" href={web} target="_blank" rel="noopener noreferrer">{websiteLabel(listing.website)}</a></div> : <Value>{listing.website}</Value>}
      </Item>
      <Item label="Specialties and services" span="full">
        {services.length ? <div className="adpv3-chiprow">{services.map((s, i) => <span key={`${s}-${i}`} className="adpv3-chip adpv3-chip--blue">{s}</span>)}</div> : <div className="adpv3-empty">Not provided</div>}
      </Item>
    </>
  );
}

// `mailLink` makes a plain email address clickable.
export function ContactItems({ listing, mailLink }) {
  const { email } = listing;
  return (
    <>
      <Item label="Contact person"><Value>{listing.contactPerson}</Value></Item>
      <Item label="Email address">
        <Value>{mailLink && isMailtoSafe(email) ? <a className="mc-website" href={`mailto:${email}`}>{email}</a> : email}</Value>
      </Item>
      <Item label="Phone / WhatsApp"><Value>{phoneOf(listing)}</Value></Item>
    </>
  );
}

export const AddressItems = ({ listing }) => (
  <>
    <Item label="Country"><Value>{countryOf(listing)}</Value></Item>
    <Item label="State / Province"><Value>{stateOf(listing)}</Value></Item>
    <Item label="City"><Value>{listing.city}</Value></Item>
    <Item label="ZIP / Postal code"><Value>{listing.zip}</Value></Item>
    <Item label="Street address" span="full"><Value>{streetOf(listing)}</Value></Item>
  </>
);

export const NotesItem = ({ listing }) => (
  <Item label="Notes" span="full">{listing.additionalInfo ? <div className="adpv3-val adpv3-val--text">{listing.additionalInfo}</div> : <div className="adpv3-empty">Not provided</div>}</Item>
);
