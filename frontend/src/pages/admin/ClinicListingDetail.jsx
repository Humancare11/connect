import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../api";
import {
  countryOf, doctorUpdatedText, formatDateTime, isMailtoSafe, phoneOf, placeLine, servicesOf, stateOf, statusLabel, websiteHref, websiteLabel,
} from "./clinicListingsView";
import "./ClinicListings.css";
import { hasPin, mapsLink } from "../../components/clinicPin/pinModel";

const NOTE_MAX = 1000;

function Value({ value, children }) {
  if (children) return <div className="cl-val">{children}</div>;
  const empty = value === undefined || value === null || String(value).trim() === "";
  return <div className={`cl-val${empty ? " cl-muted" : ""}`}>{empty ? "—" : value}</div>;
}
function F({ label, value, wide, children }) {
  return (
    <div className={wide ? "cl-fw" : "cl-f"}>
      <div className="cl-lbl">{label}</div>
      <Value value={value}>{children}</Value>
    </div>
  );
}

// Admin → Clinic Listings → View. Everything a doctor typed is shown as text.
export default function ClinicListingDetail() {
  const { id } = useParams();
  const location = useLocation();
  const backTo = `/admin-dashboard/clinic-listings${location.state?.back || ""}`;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("new");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/api/admin/clinic-listings/${id}`, { skipUrlNormalize: true })
      .then((res) => {
        if (!active) return;
        setData(res.data);
        setStatus(res.data.listing.status || "new");
        setNote(res.data.listing.internalNote || "");
      })
      .catch((err) => { if (active) setError(err.response?.status === 404 ? "This clinic listing was not found." : err.response?.data?.msg || "Failed to load the clinic listing."); });
    return () => { active = false; };
  }, [id]);

  const save = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await api.patch(`/api/admin/clinic-listings/${id}`, { status, internalNote: note }, { skipUrlNormalize: true });
      setData((current) => ({ ...current, listing: { ...current.listing, ...res.data.listing } }));
      setSaveMsg({ ok: true, text: "Status saved." });
    } catch (err) {
      setSaveMsg({ ok: false, text: err.response?.data?.msg || "Could not save the status." });
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="cl cl--detail">
        <nav className="cl-crumb" aria-label="Breadcrumb"><Link to={backTo}>← Back to Clinic Listings</Link></nav>
        <div className="cl-card cl-state cl-state--error" role="alert">{error}</div>
      </div>
    );
  }
  if (!data) return <div className="cl cl--detail"><div className="cl-card cl-state" role="status">Loading clinic listing…</div></div>;

  const l = data.listing;
  const enrollment = data.enrollment;
  const doctor = l.submittedByDoctorId || {};
  const doctorName = [enrollment?.firstName, enrollment?.surname].filter(Boolean).join(" ") || doctor.name || "";
  const profilePath = enrollment?._id ? `/admin-dashboard/doctor-profile/${enrollment._id}` : "";
  const services = servicesOf(l);
  const web = websiteHref(l.website);
  const place = placeLine(l);
  const doctorPlace = [enrollment?.specialization, enrollment?.city].filter(Boolean).join(" · ");
  const changed = status !== (l.status || "new") || note.trim() !== (l.internalNote || "");

  return (
    <div className="cl cl--detail">
      <nav className="cl-crumb" aria-label="Breadcrumb">
        <Link to={backTo}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          Back to Clinic Listings
        </Link>
        <span>Clinic Listings / <strong aria-current="page">{l.clinicName || "Listing"}</strong></span>
      </nav>

      <header className="cl-hero">
        <div>
          <div className="cl-chips">
            <span className={`cl-chip cl-chip--${l.status || "new"}`}>{statusLabel(l.status)}</span>
            {l.clinicType && <span className="cl-chip cl-chip--type">{l.clinicType}</span>}
            {l.duplicateCount > 1 && <span className="cl-chip cl-chip--dup" style={{ marginLeft: 0 }}>Possible duplicate ×{l.duplicateCount}</span>}
          </div>
          <h1>{l.clinicName || "Unnamed clinic"}</h1>
          <div className="cl-hero-sub">{[place, l.createdAt && `Submitted ${formatDateTime(l.createdAt)}`, doctorUpdatedText(l)].filter(Boolean).join(" · ")}</div>
        </div>
        {profilePath
          ? <Link to={profilePath} className="cl-btn">Open doctor profile</Link>
          : <span className="cl-btn" aria-disabled="true" title="This doctor has no enrollment record">Open doctor profile</span>}
      </header>

      <div className="cl-cols">
        <div className="cl-main">
          <section className="cl-card cl-pad" aria-labelledby="cl-info">
            <h2 className="cl-ch" id="cl-info">Clinic information</h2>
            <div className="cl-fs">
              <F label="Clinic / facility name" value={l.clinicName} />
              <F label="Clinic type" value={l.clinicType} />
              <F label="Website">{web ? <a href={web} target="_blank" rel="noopener noreferrer">{websiteLabel(l.website)}</a> : <span className="cl-muted">{l.website || "—"}</span>}</F>
              <F label="Specialties & services" wide>
                {services.length ? <span className="cl-chiprow">{services.map((s, i) => <span key={`${s}-${i}`} className="cl-chip cl-chip--service">{s}</span>)}</span> : <span className="cl-muted">—</span>}
              </F>
            </div>
          </section>

          <section className="cl-card cl-pad" aria-labelledby="cl-contact">
            <h2 className="cl-ch" id="cl-contact">Contact</h2>
            <div className="cl-fs">
              <F label="Contact person" value={l.contactPerson} />
              <F label="Email">{isMailtoSafe(l.email) ? <a href={`mailto:${l.email}`}>{l.email}</a> : <span className={l.email ? "" : "cl-muted"}>{l.email || "—"}</span>}</F>
              <F label="Phone / WhatsApp" value={phoneOf(l)} />
            </div>
          </section>

          <section className="cl-card cl-pad" aria-labelledby="cl-location">
            <h2 className="cl-ch" id="cl-location">Location</h2>
            <div className="cl-fs">
              <F label="Country" value={countryOf(l)} />
              <F label="State / Province" value={stateOf(l)} />
              <F label="City" value={l.city} />
              <F label="ZIP / Postal code" value={l.zip} />
              <F label="Full address" value={l.address || l.street} wide />
            </div>
            {hasPin(l) && (
              <div className="cl-val" style={{ marginTop: 14 }}>
                <a href={mapsLink(l.latitude, l.longitude)} target="_blank" rel="noopener noreferrer" data-testid="admin-maps-link">Open in Google Maps ↗</a>
              </div>
            )}
          </section>

          <section className="cl-card cl-pad" aria-labelledby="cl-extra">
            <h2 className="cl-ch" id="cl-extra">Additional information</h2>
            <div className={`cl-val${l.additionalInfo ? "" : " cl-muted"}`} style={{ fontWeight: 400 }}>{l.additionalInfo || "None given."}</div>
          </section>
        </div>

        <aside className="cl-side">
          <section className="cl-card cl-pad" aria-labelledby="cl-by">
            <h2 className="cl-ch" id="cl-by">Submitted by</h2>
            <div className="cl-val" style={{ fontWeight: 700 }}>
              {profilePath ? <Link to={profilePath} style={{ textDecoration: "none" }}>{doctorName ? `Dr. ${doctorName}` : "Doctor"}</Link> : doctorName || "Unknown doctor"}
            </div>
            <div className="cl-who">
              {enrollment?.email || doctor.email || ""}
              {doctorPlace && <><br />{doctorPlace}</>}
            </div>
          </section>

          <section className="cl-card cl-pad cl-side-card--grey cl-form" aria-labelledby="cl-status">
            <h2 className="cl-ch" id="cl-status">Status &amp; notes</h2>
            <label htmlFor="cl-status-select" className="cl-lbl">Status</label>
            <select id="cl-status-select" className="cl-ctl" value={status} onChange={(e) => { setStatus(e.target.value); setSaveMsg(null); }}>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="closed">Closed</option>
            </select>
            <label htmlFor="cl-note" className="cl-lbl">Internal note</label>
            <textarea
              id="cl-note" className="cl-ctl" maxLength={NOTE_MAX} value={note} placeholder="e.g. Called on 10 Dec, sharing referral process"
              onChange={(e) => { setNote(e.target.value); setSaveMsg(null); }}
            />
            <button type="button" className="cl-btn cl-btn--primary" onClick={save} disabled={saving || !changed}>{saving ? "Saving…" : "Save status"}</button>
            {saveMsg && <div className={`cl-msg ${saveMsg.ok ? "cl-msg--ok" : "cl-msg--err"}`} role="status">{saveMsg.text}</div>}
            {l.statusUpdatedAt && (
              <div className="cl-saved">Last saved {formatDateTime(l.statusUpdatedAt)}{l.statusUpdatedBy?.name ? ` by ${l.statusUpdatedBy.name}` : ""}</div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
