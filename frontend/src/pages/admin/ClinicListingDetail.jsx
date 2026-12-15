import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../api";
import { placeLine, statusLabel } from "./clinicListingsView";
import {
  AddressItems, ClinicIcon, ClinicInfoItems, ContactItems, Item, NotesItem, PageState, ProfileSection, SectionStrip, StatusChip,
} from "../doctors/clinics/clinicParts";
import { formatDay, sectionsDone, SECTIONS } from "../doctors/clinics/myClinicsModel";
import PinPreview from "../../components/clinicPin/PinPreview";
import { hasPin, mapsLink } from "../../components/clinicPin/pinModel";
import "./ClinicListings.css";

const NOTE_MAX = 1000;
const CHIPS = { new: "blue", contacted: "amber", approved: "green", closed: "green" };
const SUBTITLES = ["As the doctor submitted it", "Who to talk to", "Address and where it is on the map", "Hours, referral process, languages"];
const Section = ({ n, children }) => <ProfileSection n={n} title={SECTIONS[n - 1][0]} subtitle={SUBTITLES[n - 1]}>{children}</ProfileSection>;

// Admin → Clinic Listings → View: the same profile the doctor sees, with the admin card. Everything a doctor typed is shown as text.
export default function ClinicListingDetail() {
  const { id } = useParams();
  const location = useLocation();
  const backTo = `/admin-dashboard/clinic-listings${location.state?.back || ""}`;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState("");
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    setData(null); setError(""); setMessage(null);
    api
      .get(`/api/admin/clinic-listings/${id}`, { skipUrlNormalize: true })
      .then((res) => {
        if (!active) return;
        setData(res.data);
        setNote(res.data.listing.internalNote || "");
      })
      .catch((err) => { if (active) setError(err.response?.status === 404 ? "This clinic listing was not found." : err.response?.data?.msg || "Failed to load the clinic listing."); });
    return () => { active = false; };
  }, [id]);

  // Status (the select and Approve) and the note are saved separately, so one never carries the other along.
  const save = async (changes, what) => {
    setSaving(what);
    setMessage(null);
    try {
      const res = await api.patch(`/api/admin/clinic-listings/${id}`, changes, { skipUrlNormalize: true });
      setData((current) => ({ ...current, listing: { ...current.listing, ...res.data.listing } }));
      setMessage({ what, ok: true, text: what === "note" ? "Note saved." : "Status saved." });
    } catch (err) {
      setMessage({ what, ok: false, text: err.response?.data?.msg || (what === "note" ? "Could not save the note." : "Could not save the status.") });
    } finally {
      setSaving("");
    }
  };
  const say = (what) => message?.what === what && <span className={`cl-msg ${message.ok ? "cl-msg--ok" : "cl-msg--err"}`} role="status">{message.text}</span>;

  if (error) return <PageState tone="error">{error} <Link to={backTo} className="mc-link">Back to list</Link></PageState>;
  if (!data) return <PageState>Loading clinic listing…</PageState>;

  const l = data.listing;
  const enrollment = data.enrollment;
  const doctor = l.submittedByDoctorId || {};
  const doctorName = [enrollment?.firstName, enrollment?.surname].filter(Boolean).join(" ") || doctor.name || "";
  const doctorText = doctorName ? `Dr. ${doctorName}` : "Unknown doctor";
  const profilePath = enrollment?._id ? `/admin-dashboard/doctor-profile/${enrollment._id}` : "";
  const status = l.status || "new";
  const approved = status === "approved";
  const updated = formatDay(l.doctorUpdatedAt);
  const titles = [...SECTIONS.map(([title]) => title), "Admin"];

  return (
    <div className="adpv adpv3" data-testid="clinic-listing-detail" data-status={status}>
      <div className="adpv3-top">
        <nav className="adpv3-crumb" aria-label="Breadcrumb">
          <Link to={backTo} className="mc-link">Clinic Listings</Link><span className="adpv3-sep">/</span><strong aria-current="page">{l.clinicName || "Listing"}</strong>
        </nav>
      </div>

      <header className="adpv3-hero">
        <div className="adpv3-hero-top">
          <div className="adpv3-avatar" aria-hidden="true"><ClinicIcon /></div>
          <div className="adpv3-hero-main">
            <div className="adpv3-chips"><StatusChip status={{ chip: CHIPS[status] || "blue", label: statusLabel(status) }} /></div>
            <h1>{l.clinicName || "Unnamed clinic"}</h1>
            <div className="adpv3-sub-line">{[l.clinicType, placeLine(l)].filter(Boolean).join(" · ")}</div>
            {updated && <div className="adpv3-sub-line">Last updated by doctor {updated}</div>}
          </div>
          <div className="adpv3-hero-actions">
            <Link to={backTo} className="adpv3-btn">← Back to list</Link>
            {approved
              ? <span className="adpv3-btn cl-done">✓ Approved</span>
              : <button type="button" className="adpv3-btn adpe-btn-primary" disabled={Boolean(saving)} onClick={() => save({ status: "approved" }, "approve")}>Approve</button>}
          </div>
        </div>
        <SectionStrip titles={titles} done={[...sectionsDone(l), true]} />
      </header>
      {message?.what === "approve" && !message.ok && <div className="adpv3-card mc-state mc-state--err" role="alert">{message.text}</div>}

      <Section n={1}>
        <ClinicInfoItems listing={l} />
      </Section>
      <Section n={2}>
        <ContactItems listing={l} mailLink />
      </Section>
      <Section n={3}>
        <AddressItems listing={l} />
        <div className="adpv3-full">
          {hasPin(l) ? (
            <>
              <PinPreview latitude={l.latitude} longitude={l.longitude} />
              <div className="cpin-row">
                <span>Pin placed by the doctor</span>
                <a className="cpin-link" href={mapsLink(l.latitude, l.longitude)} target="_blank" rel="noopener noreferrer" data-testid="admin-maps-link">Open in Google Maps ↗</a>
              </div>
            </>
          ) : (
            <div className="cpin-nopin">
              <b>No pin placed</b>
              <span>The doctor has not placed a pin for this clinic.</span>
            </div>
          )}
        </div>
      </Section>
      <Section n={4}>
        <NotesItem listing={l} />
      </Section>

      <ProfileSection n={5} title="Admin" subtitle="Only admins see this" extra={<span className="adpv3-chip adpv3-chip--amber">🔒 Admin only</span>}>
        <Item label="Submitted by doctor">
          <div className="adpv3-val">{profilePath ? <Link to={profilePath} className="mc-website">{doctorText} ↗</Link> : doctorText}</div>
        </Item>
        <Item label="Status">
          <select className="adpe-in" aria-label="Status" value={status} disabled={Boolean(saving)} onChange={(e) => save({ status: e.target.value }, "status")}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="approved">Approved</option>
            <option value="closed">Closed</option>
          </select>
          {say("status")}
        </Item>
        <Item label="Internal note" span="full">
          <textarea className="adpe-in adpe-ta" aria-label="Internal note" maxLength={NOTE_MAX} value={note} onChange={(e) => { setNote(e.target.value); setMessage(null); }} />
          <div className="cl-note-row">
            <button type="button" className="adpv3-btn adpv3-btn--sm adpe-btn-primary" disabled={Boolean(saving)} onClick={() => save({ internalNote: note }, "note")}>{saving === "note" ? "Saving…" : "Save note"}</button>
            <span>The doctor never sees this note.</span>
            {say("note")}
          </div>
        </Item>
      </ProfileSection>

      <div className="adpv3-card mc-foot">
        <span className="mc-fnote">Submitted {formatDay(l.createdAt) || "—"}</span>
        {updated && <span className="mc-fnote">Last updated by doctor {updated}</span>}
      </div>
    </div>
  );
}
