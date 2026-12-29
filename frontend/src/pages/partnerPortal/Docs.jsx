import { useRef, useState } from 'react';
import { usePortal } from './context.js';
import { agoText } from './places.js';
import { Do } from './parts.jsx';

const FILES = '.pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.txt';
// "Add a document" is a real file box, hidden behind a normal button
export function PickFile({ children, onPick, multiple, className = 'hp-button is-plain' }) {
  const box = useRef(null);
  return <><input ref={box} type="file" hidden accept={FILES} multiple={multiple} onChange={(e) => { if (e.target.files.length) onPick([...e.target.files]); e.target.value = ''; }} /><button type="button" className={className} onClick={() => box.current.click()}>{children}</button></>;
}
export default function Docs({ c }) {
  const { side, run, upload, openFile, now } = usePortal();
  const team = side === 'team';
  const [files, setFiles] = useState(null), [see, setSee] = useState(false), [busy, setBusy] = useState(false);
  const save = async (picked) => {
    setBusy(true);
    const saved = await upload(picked);
    if (saved && await run(c.id, 'addDocs', { files: saved, see: team && see }, picked.length === 1 ? 'Document added' : 'Documents added')) { setFiles(null); setSee(false); }
    setBusy(false);
  };
  return (
    <section className="hp-card">
      <div className="hp-between"><h2>Documents</h2>{!files && (busy ? <span className="hp-note">Saving</span> : <PickFile multiple onPick={(x) => (team ? setFiles(x) : save(x))}>Add a document</PickFile>)}</div>
      {files && <div className="hp-ask"><p><b>{files.map((x) => x.name).join(', ')}</b></p>
        <div className="hp-field" role="group" aria-label="Who else can see it?"><span>Who else can see it?</span><div className="hp-choice"><label className={see ? 'is-on' : ''}><input type="checkbox" checked={see} onChange={() => setSee(!see)} />The partner</label></div><small>Our team can always see it.</small></div>
        <div className="hp-line"><Do onDo={() => save(files)}>{busy ? 'Saving' : 'Save'}</Do><button type="button" className="hp-button is-plain" onClick={() => setFiles(null)}>Go back</button></div></div>}
      {c.docs.length > 0 ? <ul className="hp-docs">{c.docs.map((d) => <li key={d.id}><button type="button" className="hp-link" onClick={() => openFile(c, d)}>{d.name}</button><small>{{ prescription: 'Prescription. ', report: 'Report. ', receipt: 'Payment receipt. ' }[d.kind]}{d.by}, {agoText(d.at, now)}{team && (d.see ? '. Seen by the partner' : '. Only our team')}</small>{team && !d.draft && <button type="button" className="hp-link is-quiet" onClick={() => run(c.id, 'removeDoc', { id: d.id }, 'Document removed')} aria-label={`Remove ${d.name}`}>Remove</button>}</li>)}</ul> : !files && <p className="hp-note">{team ? 'Add reports, letters or photos here.' : 'Nothing here yet.'}</p>}
    </section>
  );
}
export const FileField = ({ label, name, onPick, help, error }) => <div className={'hp-field is-wide' + (error ? ' is-bad' : '')} role="group" aria-label={label}><span>{label}</span><div className="hp-line"><PickFile onPick={(x) => onPick(x[0])}>{name ? 'Choose another file' : 'Choose a file'}</PickFile>{name && <b>{name}</b>}</div>{(error || help) && <small>{error || help}</small>}</div>;
