import { useRef, useState } from 'react';
import { docParts } from './config.js';
import { usePortal } from './context.js';
import { agoText } from './places.js';
import { Do } from './parts.jsx';

const FILES = '.pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.txt';
// "Add a document" is a real file box, hidden behind a normal button
export function PickFile({ children, onPick, multiple, className = 'hp-button is-plain' }) {
  const box = useRef(null);
  return <><input ref={box} type="file" hidden accept={FILES} multiple={multiple} onChange={(e) => { if (e.target.files.length) onPick([...e.target.files]); e.target.value = ''; }} /><button type="button" className={className} onClick={() => box.current.click()}>{children}</button></>;
}
const KIND = { prescription: 'Prescription. ', report: 'Report. ', receipt: 'Payment receipt. ' };
function Part({ c, name, docs, empty, children }) {
  const { side, run, openFile, now } = usePortal(), team = side === 'team';
  return (
    <section className="hp-docpart" aria-label={name}>
      <h3>{name} <span>({docs.length})</span></h3>
      {docs.length > 0 ? <ul className="hp-docs">{docs.map((d) => <li key={d.id}><button type="button" className="hp-link" onClick={() => openFile(c, d)}>{d.name}</button><small>{KIND[d.kind]}{d.by}, {agoText(d.at, now)}</small>{team && !d.draft && <button type="button" className="hp-link is-quiet" onClick={() => run(c.id, 'removeDoc', { id: d.id }, 'Document removed')} aria-label={`Remove ${d.name}`}>Remove</button>}</li>)}</ul> : <p className="hp-note">{empty}</p>}
      {children}
    </section>
  );
}
export default function Docs({ c }) {
  const { side, run, upload } = usePortal(), team = side === 'team';
  const [files, setFiles] = useState(null), [busy, setBusy] = useState('');
  // `see`: the partner may see it. The server decides who opens what, this only says where the file goes.
  const save = async (picked, see) => {
    setBusy(see ? 'sent' : 'own');
    const saved = await upload(picked), one = picked.length === 1 ? 'Document' : 'Documents';
    if (saved && await run(c.id, 'addDocs', { files: saved, see }, `${one} ${team && see ? 'sent to the partner' : 'added'}`)) setFiles(null);
    setBusy('');
  };
  const parts = docParts(c.docs, side), saving = <p className="hp-note" role="status">Saving</p>;
  return (
    <section className="hp-card">
      <h2>Documents</h2>
      <Part c={c} name="Received" docs={parts.received} empty={team ? 'Nothing from the partner yet.' : 'Nothing from Humancare yet.'} />
      <Part c={c} name="Sent" docs={parts.sent} empty={team ? 'Nothing sent to the partner yet.' : 'You have not sent a document yet.'}>
        {busy === 'sent' ? saving : !team ? <PickFile multiple onPick={(x) => save(x, true)}>Add a document</PickFile>
          : files ? <div className="hp-ask"><p><b>{files.map((x) => x.name).join(', ')}</b></p><p className="hp-warn">The partner will see {files.length === 1 ? 'this file' : 'these files'}</p><div className="hp-line"><Do onDo={() => save(files, true)}>Send</Do><button type="button" className="hp-button is-plain" onClick={() => setFiles(null)}>Go back</button></div></div>
            : <><PickFile multiple onPick={setFiles}>Send a document</PickFile><p className="hp-note">The partner will see this file</p></>}
      </Part>
      {team && <Part c={c} name="Only our team" docs={parts.own} empty="No private files.">{busy === 'own' ? saving : <PickFile multiple onPick={(x) => save(x, false)}>Add a private file</PickFile>}</Part>}
    </section>
  );
}
export const FileField = ({ label, name, onPick, help, error }) => <div className={'hp-field is-wide' + (error ? ' is-bad' : '')} role="group" aria-label={label}><span>{label}</span><div className="hp-line"><PickFile onPick={(x) => onPick(x[0])}>{name ? 'Choose another file' : 'Choose a file'}</PickFile>{name && <b>{name}</b>}</div>{(error || help) && <small>{error || help}</small>}</div>;
