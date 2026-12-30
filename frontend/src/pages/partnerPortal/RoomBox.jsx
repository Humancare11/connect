// The link of a video room of our own and its PINs, for both sides. The server never sends the doctor's PIN to a partner.
import { useState } from 'react';
import { phoneOf } from './config.js';
import { usePortal } from './context.js';
import { doctorInvite, patientMessage } from './message.js';
import { Copy, Do } from './parts.jsx';
import { agoText, clock, dateText, dayIn, timeIn } from './places.js';
import { usePins } from './useVideo.js';

const Pin = ({ name, pin, wait, news, children }) => (
  <div className="hp-pin" role="group" aria-label={name}>
    <p><b>{name}</b>{pin ? <strong>{pin}</strong> : wait && <span className="hp-note">Opening the PIN</span>}<small>{news}</small></p>
    {children}
  </div>
);

// `live` is { doctor, patient }, or nothing when we cannot tell. `ask`: the PINs show only after a click.
export default function RoomBox({ c, live, ask }) {
  const { side, me, run, now, openUrl } = usePortal(), team = side === 'team';
  const [shown, setShown] = useState(!ask), { pins, error, again, fresh } = usePins(c, shown);
  const until = c.video.room.until, tel = !team && phoneOf(c), wait = shown && !error;
  const sent = (how) => run(c.id, 'linkSent', { how });
  const message = async () => { const p = await fresh(); return patientMessage({ ...c, link: p.link }, p.patient); };
  const where = (who) => live && <span className={live[who] ? 'is-on' : ''}>{live[who] ? 'In the room' : 'Not in the room'}</span>;
  return (
    <div className="hp-room" data-clarity-mask="true">
      <div className="hp-roomlink"><p>Generated video consultation link</p><a href={c.link} target="_blank" rel="noreferrer">{c.link}</a><small>Expires {dateText(dayIn(until, me.zone))}, {clock(timeIn(until, me.zone))}. Limited to 2 participants.</small></div>
      {error && <p className="hp-warn" role="alert">The PINs did not load. <Do className="hp-link" onDo={() => again()}>Try again</Do></p>}
      {team && <Pin name="Doctor" pin={pins?.doctor} wait={wait} news={where('doctor')}>
        <div className="hp-line"><Copy text={async () => (await fresh()).doctor}>Copy PIN</Copy><Copy text={async () => { const p = await fresh(); return doctorInvite({ ...c, link: p.link }, p.doctor); }}>Copy WhatsApp message</Copy></div>
      </Pin>}
      <Pin name="Patient" pin={pins?.patient} wait={wait} news={<><span className={c.linkSent ? 'is-on' : ''}>{c.linkSent ? `Sent ${agoText(c.linkSent.at, now)}` : 'Not sent yet'}</span>{live && '. '}{where('patient')}</>}>
        <div className="hp-line">
          {tel && <Do onDo={() => openUrl(async () => { const text = await message(); sent('WhatsApp'); return { url: `https://wa.me/${tel}?text=${encodeURIComponent(text)}` }; }, 'The link did not open. Try again.')}>Send on WhatsApp</Do>}
          <Copy text={async () => (await fresh()).patient}>Copy PIN</Copy><Copy text={message} onDone={() => sent('copied')}>Copy WhatsApp message</Copy>
        </div>
        {!team && !tel && <p className="hp-warn">There is no phone number for this patient, so it cannot be sent on WhatsApp. Use “Copy WhatsApp message”, or add the number with “Change”.</p>}
      </Pin>
      {ask && <button type="button" className="hp-link" onClick={() => setShown(!shown)}>{shown ? 'Hide the PINs' : 'Show both PINs'}</button>}
    </div>
  );
}
