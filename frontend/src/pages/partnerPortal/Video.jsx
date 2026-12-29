// The video link of a visit, as our own team sees it: make it, send it, see who is in the room, and close old ones.
import { useState } from 'react';
import { CONFIG, patientName } from './config.js';
import { usePortal } from './context.js';
import { fromText, patientMessage } from './message.js';
import { Copy, Do, Field, PatientLink, RoomLink } from './parts.jsx';
import { ago, agoText, exactText } from './places.js';
import { useMake, useRoomCall } from './useVideo.js';

// A Direct Video link asks for a PIN. The PIN is not saved in the case and is not in the patient's message.
const PinNote = ({ link }) => (/\/direct-video-call\//i.test(link) ? <p className="hp-warn">This link needs a PIN. Send the patient PIN to the patient separately. It is not in the message, and the partner does not see it.</p> : null);
const isLink = (v) => /^https:\/\/\S+\.\S+/.test(v.trim());

// The team can always paste a link from somewhere else
export function LinkForm({ c, action, label, done, onClose }) {
  const { run } = usePortal();
  const [v, setV] = useState(''), [tried, setTried] = useState(false);
  const send = async () => { setTried(true); if (isLink(v) && await run(c.id, action, { videoLink: v.trim() }, done)) onClose?.(); };
  return <div className="hp-ask"><Field label="Video link for the patient" error={tried && !isLink(v) && 'Paste the full link. It starts with https://'} help="The partner sends it to the patient"><input type="url" value={v} onChange={(e) => setV(e.target.value)} placeholder="https://" maxLength={1000} /></Field><PinNote link={v} /><div className="hp-line"><Do className={'hp-button' + (onClose ? '' : ' is-big')} onDo={send}>{label}</Do>{onClose && <button type="button" className="hp-button is-plain" onClick={onClose}>Go back</button>}</div></div>;
}
const doctorInvite = (c, pin) => `${CONFIG.siteName}, case ${c.no}. Video visit${c.offer ? ` ${exactText(c.offer.at, CONFIG.homeZone)}, ${CONFIG.homeZoneName}${c.place.zone ? ` (${exactText(c.offer.at, c.place.zone)} for the patient)` : ''}` : ''}. Link: ${c.link}${pin ? ` Your PIN is ${pin}. Please do not share it.` : ''}`;
function Pasted({ c }) {
  const { now } = usePortal(), make = useMake(c);
  const [open, setOpen] = useState(c.spareAsked > 0), can = c.video && now >= c.video.from;
  return (
    <>
      <PinNote link={c.link} />
      {c.link && <div className="hp-two">
        <div><h3>{patientName(c)}</h3><PatientLink c={c} text={patientMessage(c)} /></div>
        <div><h3>{c.doctor || 'Doctor'}</h3><Copy text={doctorInvite(c)}>Copy the invite</Copy></div>
      </div>}
      {open && c.link && can && <div><Do onDo={make}>Make a new link</Do></div>}
      {open || !c.link ? <LinkForm c={c} action="link" label={c.link ? 'Change the link' : 'Add the link'} done="Saved. The partner sees the new link" onClose={c.link ? () => setOpen(false) : undefined} /> : <p className="hp-note">The video does not work? <button type="button" className="hp-link" onClick={() => setOpen(true)}>Change the link</button></p>}
    </>
  );
}

function Make({ c }) {
  const { now } = usePortal(), make = useMake(c), [paste, setPaste] = useState(false), can = c.offer && now >= c.video.from;
  if (paste || !c.offer) return <LinkForm c={c} action="link" label="Add the link" done="Saved. The partner sees the link" onClose={c.offer ? () => setPaste(false) : undefined} />;
  return <>{can ? <div className="hp-line"><Do className="hp-button is-big" onDo={make}>Make the video link</Do></div> : <p className="hp-calm">{fromText(c, CONFIG.homeZone, CONFIG.homeZoneName)}</p>}<p className="hp-note"><button type="button" className="hp-link" onClick={() => setPaste(true)}>Paste a link instead</button></p></>;
}
// `live` is { doctor, patient }, or nothing when we cannot tell. Then nothing is shown about it.
function Room({ c, live }) {
  const { api, now } = usePortal(), make = useMake(c), call = useRoomCall(c);
  const [open, setOpen] = useState(c.spareAsked > 0), [paste, setPaste] = useState(false);
  const r = c.video.room, works = r.state === 'open', soon = works && r.until < Math.max(now, c.offer?.at || 0) + 2 * 36e5;
  const dot = (who) => live && <span className={live[who] ? 'is-on' : ''}>{live[who] ? 'In the room' : 'Not in the room'}</span>;
  const longer = <Do className="hp-button is-plain" onDo={() => call(api.longerRoom, r.id, 'roomLonger', 'The link stays open for 72 hours from now')}>Keep the link open longer</Do>;
  return (
    <>
      {!works && <p className="hp-warn">{r.state === 'closed' ? 'This video link is closed.' : 'This video link has ended.'} The patient and the doctor cannot use it.</p>}
      {soon && <p className="hp-warn">This link closes before the visit is over.</p>}
      {works && <div className="hp-two">
        <div><h3>{patientName(c)}</h3><RoomLink c={c} key={r.id}>{dot('patient')}</RoomLink></div>
        <div><h3>{c.doctor || 'Doctor'}</h3><Copy text={async () => { const p = await api.pins(c.id); return doctorInvite({ ...c, link: p.link }, p.doctor); }}>Copy the invite</Copy>{live && <p className="hp-watch">{dot('doctor')}</p>}<small>Link made {agoText(r.made, now)}. Closes in {ago(now - (r.until - now), now)}.</small></div>
      </div>}
      {(soon || r.state === 'expired') && <div className="hp-line">{longer}</div>}
      {paste ? <LinkForm c={c} action="link" label="Change the link" done="Saved. The partner sees the new link" onClose={() => setPaste(false)} />
        : open || !works ? <div className="hp-ask"><p>The partner must send the new link to the patient, and you send it to the doctor.{works && ' The old link stays open until you close it.'}</p><div className="hp-line"><Do onDo={async () => { if (await make()) setOpen(false); }}>Make a new link</Do>{works && <button type="button" className="hp-button is-plain" onClick={() => setOpen(false)}>Go back</button>}<button type="button" className="hp-link" onClick={() => setPaste(true)}>Paste a link instead</button></div></div>
          : <p className="hp-note">The video does not work? <button type="button" className="hp-link" onClick={() => setOpen(true)}>Make a new link</button></p>}
    </>
  );
}
export function OldLinks({ c }) {
  const { api, now } = usePortal(), call = useRoomCall(c), [sure, setSure] = useState('');
  return (c.video?.old || []).map((r) => (
    <div className="hp-ask" key={r.id}>
      <p className="hp-warn">An old video link of this case is still open. It was made {agoText(r.made, now)} and ends by itself in {ago(now - (r.until - now), now)}.{sure === r.id && <b> Anyone in this call will be disconnected.</b>}</p>
      <div className="hp-line">{sure === r.id ? <><Do onDo={() => call(api.closeRoom, r.id, 'roomClosed', 'The old link is closed')}>Yes, close it now</Do><button type="button" className="hp-button is-plain" onClick={() => setSure('')}>Go back</button></> : <button type="button" className="hp-button is-plain" onClick={() => setSure(r.id)}>Close the old link</button>}</div>
    </div>
  ));
}
export function Links({ c, live }) {
  if (c.video?.room) return <Room c={c} live={live} key={c.video.room.id} />;
  return c.video && !c.link ? <Make c={c} /> : <Pasted c={c} />;
}
