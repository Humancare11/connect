import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Country } from "country-state-city";
import { useToast } from "../../../components/ui/Toast";
import StatusPill from "./StatusPill";
import SelectionMenu from "./SelectionMenu";
import BulkBar from "./BulkBar";
import CallBadge from "./CallBadge";
import { copyText } from "./copyText";
import { assignUrl } from "./assignPageLogic";
import {
  CARD_BELOW, assignedByHint, canAlternate, canAssign, canReschedule, formatBookedOn, formatConsultation, formatFee, originalDoctorHint, rowActions, rowNumber,
  shortBookingId, sourcePageText, partnerName, requestedWhen, visitPlace,
} from "./bookingFormat";
import { consultationTypeLabel, coveredPlace, patientPlace, patientPlaceText, visitLine } from "../../../utils/whiteLabel/consultationType";

function getCountryName(value) {
  if (!value) return "";
  return Country.getCountryByCode(value)?.name || value;
}

// "Web" (indigo) or "App" (green) under the booking id; android, ios and the app are all "App", the exact platform and
// version are the hover text. Bookings made before tracking started are "Unknown" (grey).
function SourceLabel({ row }) {
  const group = row.sourceGroup === "Web" || row.sourceGroup === "App" ? row.sourceGroup : "Unknown";
  return (
    <span className={`adp-bk-plat adp-bk-plat--${group.toLowerCase()}`} title={row.sourceDetail || undefined}>
      {group}
    </span>
  );
}

// The page the booking started from: type in bold, name under it, and for a header/footer/home button the page the
// patient was on, in grey. Old bookings: "Not recorded". Long text is cut with an ellipsis; the hover has all of it.
function SourcePageCell({ row }) {
  const page = row.sourcePage;
  if (!page) {
    return (
      <div className="adp-bk-src adp-bk-src--none" title="Not recorded: this booking was made before source tracking started">
        Not recorded
      </div>
    );
  }
  return (
    <div className="adp-bk-src" title={sourcePageText(page)}>
      <b>{page.name ? `${page.type}:` : page.type}</b>
      {page.name && <span>{page.name}</span>}
      {page.clickedOn && <small>on {page.clickedOn}</small>}
    </div>
  );
}

// The booking id is shown short; clicking it copies the FULL id. If the browser refuses, the full id (kept in a
// visually hidden span) is selected so Ctrl+C works, and the toast says so.
function BookingIdCell({ row }) {
  const toast = useToast();
  const fullId = useRef(null);

  const copy = async () => {
    const result = await copyText(row.id, {
      select: () => {
        const range = document.createRange();
        range.selectNodeContents(fullId.current);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      },
      execCopy: () => document.execCommand("copy"),
    });
    if (result === "copied") toast.success("Booking ID copied");
    else toast.info(`Could not copy automatically. The ID is selected, press Ctrl+C: ${row.id}`);
  };

  return (
    <div className="adp-bk-idcell">
      <button type="button" className="adp-bk-idcopy" title="Click to copy the booking ID" aria-label={`Copy booking ID ${row.id}`} onClick={copy}>
        <span className="adp-booking-id">{shortBookingId(row)}</span>
      </button>
      <SourceLabel row={row} />
      <span ref={fullId} className="adp-bk-fullid">{row.id}</span>
      {row.isTesting && <span className="adp-bk-tag">TESTING</span>}
    </div>
  );
}

// "Assign doctor" and "Alternate doctor" open the full-page assign screen (the same page for both), which brings the
// admin back to this tab and page after saving.
// The request list a covered house call or clinic visit belongs to, so saving on the assign page goes back to it.
const LIST_OF_TYPE = { "house-call": "house", "in-clinic": "clinic" };

function DoctorLink({ row, allowed, busy, className, children }) {
  const [searchParams] = useSearchParams();
  if (busy || !allowed) {
    return (
      <button type="button" className={className} disabled>
        {children}
      </button>
    );
  }
  return (
    <Link className={className} to={assignUrl(row.id, searchParams.toString(), LIST_OF_TYPE[row.covered?.consultationType] || "")}>
      {children}
    </Link>
  );
}

function DoctorCell({ row, busy }) {
  if (!row.doctorName) {
    return (
      <div className="adp-bk-doctor">
        <strong className="adp-bk-nodoc">Not assigned</strong>
        <DoctorLink row={row} busy={busy} allowed={canAssign(row)} className="adp-bk-alt adp-bk-assign">
          Assign doctor
        </DoctorLink>
      </div>
    );
  }
  return (
    <div className="adp-bk-doctor" title={originalDoctorHint(row) || undefined}>
      <strong title={row.doctorName}>{row.doctorName}</strong>
      <DoctorLink row={row} busy={busy} allowed={canAlternate(row)} className="adp-bk-alt">
        Alternate doctor
      </DoctorLink>
    </div>
  );
}

// The status pill, and under it who assigned the doctor (only once the booking has a doctor). Bookings assigned
// before the assigner was recorded show "by —" with the reason on hover.
function StatusCell({ row, actions }) {
  return (
    <div className="adp-bk-statusbox">
      <StatusPill status={row.status} />
      {row.rescheduleCount > 0 && (
        <button
          type="button"
          className="adp-rs-tag"
          title="Show the reschedule history"
          onClick={() => actions.handlers.history(row)}
        >
          Rescheduled ×{row.rescheduleCount}
        </button>
      )}
      {row.doctorName && (
        <span className={`adp-bk-by${row.assignedBy ? "" : " adp-bk-by--none"}`} title={row.assignedBy ? `Assigned by ${row.assignedBy}` : assignedByHint(row)}>
          by {row.assignedBy || "—"}
        </span>
      )}
    </div>
  );
}

// Only the buttons that work for this row (see rowActions): View, then Auto complete or Reactivate, then Cancel (super
// admins only).
function ActionsCell({ row, actions, busy, isSuperAdmin }) {
  const { handlers } = actions;
  const shown = rowActions(row, { isSuperAdmin });
  return (
    <div className="adp-bk-actions">
      {shown.includes("view") && (
        <Link className="adp-bk-btn" to={`/admin-dashboard/appointments/${row.id}`}>
          View
        </Link>
      )}
      {canReschedule(row) && (
        <button type="button" className="adp-bk-btn adp-bk-btn--outline-ok" disabled={busy} title="Move this booking to another date and time" onClick={() => handlers.reschedule(row)}>
          Reschedule
        </button>
      )}
      {shown.includes("autoComplete") && (
        <button type="button" className="adp-bk-btn adp-bk-btn--ok" disabled={busy} onClick={() => handlers.autoComplete(row)}>
          Auto complete
        </button>
      )}
      {shown.includes("reactivate") && (
        <button
          type="button"
          className="adp-bk-btn adp-bk-btn--ok"
          disabled={busy}
          title="Move this booking back to Confirmed"
          onClick={() => handlers.reactivate(row)}
        >
          Reactivate
        </button>
      )}
      {shown.includes("cancel") && (
        <button type="button" className="adp-bk-btn adp-bk-btn--cancel" disabled={busy} onClick={() => handlers.cancel(row)}>
          Cancel
        </button>
      )}
    </div>
  );
}

// True while the table area is narrow enough that the rows are shown as cards (the table header, and with it the
// header checkbox, is hidden then). The stylesheet switches layout at the same width (CARD_BELOW).
function useIsNarrow(ref, max = CARD_BELOW) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < max));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, max]);
  return narrow;
}

// The company a white label booking came from, as a small badge; "Direct" (grey) for every other booking.
function PartnerCell({ row }) {
  const name = partnerName(row);
  return (
    <span className={`adp-partner-badge${row.partner ? "" : " adp-partner-badge--direct"}`} title={row.partner ? `White label partner: ${name}` : "Booked directly on Humancare"}>
      {name}
    </span>
  );
}

// Where a house call or clinic visit happens. A house call shows the address; a clinic visit shows the clinic the admin
// chose, or "Not assigned yet" (with the patient's city, which the admin picks a clinic near) until then.
function PlaceCell({ row }) {
  const place = visitPlace(row);
  const near = coveredPlace(row.covered?.location);
  const clinic = row.covered?.consultationType === "in-clinic";
  const patient = patientPlace(row.covered?.consultationType, row.covered?.visit);
  return (
    <div className="adp-bk-place" title={[place.text, near].filter(Boolean).join(" · ") || undefined}>
      {place.text ? <strong>{place.text}</strong> : <span className="adp-bk-muted">{clinic ? "Clinic not assigned yet" : "Not provided"}</span>}
      <small className="adp-bk-patient">{clinic ? `Patient address: ${patientPlaceText("in-clinic", row.covered?.visit)}` : (patient.zip ? `ZIP ${patient.zip}` : "ZIP not provided")}</small>
      {near && <small>{clinic ? `Patient in ${near}` : near}</small>}
    </div>
  );
}

function RequestedCell({ row }) {
  const when = requestedWhen(row);
  if (!when) return <span className="adp-bk-muted">Not scheduled</span>;
  return (
    <span className="adp-bk-when">
      {when.day}
      {when.time && <span className="adp-bk-time">{when.time}</span>}
      {when.asap && <span className="adp-asap-badge" title="Asked for the earliest time">ASAP</span>}
    </span>
  );
}

// `variant`: "video" (the Appointments list), "house-call" or "in-clinic" (the two request lists, which swap the Source
// page, Fee and Call columns for the place and the requested time).
export default function BookingsTable({ rows, page, callSummaries = {}, actions, selection, bulk, isSuperAdmin = false, variant = "video" }) {
  const visit = variant !== "video";
  const block = useRef(null);
  const narrow = useIsNarrow(block);

  return (
    <div ref={block} className="adp-bk-block">
      {narrow && (
        <div className="adp-bk-seltools">
          <SelectionMenu selection={selection} pageCount={rows.length} variant="button" />
        </div>
      )}
      {selection.selecting && (
        <BulkBar count={selection.count} busy={bulk.busy} canCancel={isSuperAdmin} onAction={bulk.start} onDone={selection.exit} />
      )}
      <div className="adp-table-wrap adp-bk-wrap">
        <table className={`adp-flow-table adp-bk${selection.selecting ? " adp-bk--selecting" : ""}`}>
          {/* Fixed widths for the small columns; Patient, Doctor and Source page have none and share the rest equally. */}
          <colgroup>
            <col className="adp-bk-col-num" />
            <col className="adp-bk-col-id" />
            <col />
            <col className="adp-bk-col-partner" />
            {visit && <col />}
            <col />
            {!visit && <col className="adp-bk-c-src" />}
            <col className="adp-bk-col-booked adp-bk-c-booked" />
            <col className="adp-bk-col-consult" />
            {!visit && <col className="adp-bk-col-fee" />}
            <col className="adp-bk-col-status" />
            {!visit && <col className="adp-bk-col-call adp-bk-c-call" />}
            <col className="adp-bk-col-actions" />
          </colgroup>
          <thead>
            <tr>
              <th className="adp-bk-num adp-bk-headcell">
                <SelectionMenu selection={selection} pageCount={rows.length} />
              </th>
              <th>Booking ID</th>
              <th>Patient</th>
              <th>Partner</th>
              {visit && <th>{variant === "in-clinic" ? "Clinic" : "Address"}</th>}
              <th>Doctor</th>
              {!visit && <th className="adp-bk-c-src">Source page</th>}
              <th className="adp-bk-c-booked">Booked</th>
              <th>{visit ? "Requested time" : "Consultation"}</th>
              {!visit && <th className="adp-bk-fee">Fee</th>}
              <th className="adp-bk-status">Status</th>
              {!visit && <th className="adp-bk-c-call">Call</th>}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const busy = actions.busyId === row.id;
              const consultation = formatConsultation(row.consultation);
              const country = getCountryName(row.patient?.country);
              const patientName = row.patient?.name || "Unknown patient";
              const classes = [selection.isSelected(row.id) && "adp-bk-row--selected", row.isTesting && "adp-bk-row--testing", row.status === "cancelled" && "adp-bk-row--cancelled", busy && "adp-bk-row--busy"].filter(Boolean).join(" ");
              return (
                <tr key={`${row.kind}:${row.id}`} className={classes || undefined} aria-busy={busy || undefined}>
                  <td className="adp-sr-cell adp-bk-num" data-label="#">
                    {selection.selecting ? (
                      <input
                        type="checkbox"
                        className="adp-bk-rowcheck"
                        checked={selection.isSelected(row.id)}
                        onChange={() => selection.toggle(row.id)}
                        aria-label={`Select booking ${shortBookingId(row)}`}
                      />
                    ) : (
                      <span className="adp-bk-rownum">{rowNumber(page, index)}</span>
                    )}
                  </td>
                  <td data-label="Booking ID"><BookingIdCell row={row} /></td>
                  <td data-label="Patient" className="adp-bk-cut">
                    <div className="adp-patient-cell">
                      <strong title={patientName}>{patientName}</strong>
                      <span>{country || "—"}</span>
                    </div>
                  </td>
                  <td data-label="Partner" className="adp-bk-partner"><PartnerCell row={row} /></td>
                  {visit && <td data-label={variant === "in-clinic" ? "Clinic" : "Address"} className="adp-bk-cut"><PlaceCell row={row} /></td>}
                  <td data-label="Doctor" className="adp-bk-cut"><DoctorCell row={row} busy={busy} /></td>
                  {!visit && (
                    <td data-label="Source page" className="adp-bk-cut adp-bk-c-src">
                      <SourcePageCell row={row} />
                    </td>
                  )}
                  <td data-label="Booked" className="adp-bk-nowrap adp-bk-date adp-bk-c-booked">{formatBookedOn(row.bookedAt)}</td>
                  <td data-label={visit ? "Requested time" : "Consultation"} className="adp-bk-nowrap adp-bk-date">
                    {visit ? <RequestedCell row={row} /> : consultation ? (
                      <span className="adp-bk-when">
                        {consultation.day}
                        {consultation.time && <span className="adp-bk-time">{consultation.time}</span>}
                      </span>
                    ) : (
                      <span className="adp-bk-muted">Not scheduled</span>
                    )}
                  </td>
                  {!visit && <td data-label="Fee" className="adp-bk-fee">{row.covered ? (
                    <>
                      Covered ({row.covered.partnerName})
                      {row.covered.asap && <span className="adp-asap-badge" title="Asked for the earliest time">ASAP</span>}
                      {coveredPlace(row.covered.location) && (
                        <span className="adp-bk-muted" title="Where the patient is">
                          <br />{coveredPlace(row.covered.location)}
                        </span>
                      )}
                      {row.covered.consultationType && row.covered.consultationType !== "video" && (
                        <span className="adp-bk-muted" title={visitLine(row.covered.consultationType, row.covered.visit)}>
                          <br />{consultationTypeLabel(row.covered.consultationType)}
                        </span>
                      )}
                    </>
                  ) : formatFee(row.fee, row.currency)}</td>}
                  <td data-label="Status" className="adp-bk-status"><StatusCell row={row} actions={actions} /></td>
                  {!visit && <td data-label="Call" className="adp-bk-c-call"><CallBadge summary={callSummaries[row.id]} row={row} /></td>}
                  <td data-label="Actions" className="adp-bk-actions-cell"><ActionsCell row={row} actions={actions} busy={busy} isSuperAdmin={isSuperAdmin} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
