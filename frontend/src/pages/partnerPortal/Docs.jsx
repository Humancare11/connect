import { useRef, useState } from 'react';
import { docParts } from './config.js';
import { usePortal } from './context.js';
import { agoText } from './places.js';
import { Do, Icon } from './parts.jsx';

const FILES = '.pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.txt';
// "Add a document" is a real file box, hidden behind a normal button
export function PickFile({ children, onPick, multiple, className = 'hp-button is-plain' }) {
  const box = useRef(null);
  return <><input ref={box} type="file" hidden accept={FILES} multiple={multiple} onChange={(e) => { if (e.target.files.length) onPick([...e.target.files]); e.target.value = ''; }} /><button type="button" className={className} onClick={() => box.current.click()}>{children}</button></>;
}
const KIND = { prescription: 'Prescription. ', report: 'Report. ', receipt: 'Payment receipt. ' };
const PAPER = 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5', UP = <Icon d="M12 16V5M7 10l5-5 5 5M5 20h14" />;
function Part({ c, name, about, docs, empty, className = '', children }) {
  const { side, run, openFile, now } = usePortal(), team = side === 'team';
  return (
    <section className={'hp-docpart ' + className} aria-label={name}>
      <div><h3>{name} ({docs.length})</h3><p>{about}</p></div>
      {docs.length > 0 ? <ul className="hp-files">{docs.map((d) => <li key={d.id}><span className={!team && d.side === 'team' ? 'is-green' : ''}><Icon d={PAPER} size={19} width={2} /></span><div><button type="button" className="hp-link" onClick={() => openFile(c, d)}>{d.name}</button><small>{KIND[d.kind]}{(team || d.side !== 'team') && `${d.by}, `}{agoText(d.at, now)} {team && !d.draft && <button type="button" onClick={() => run(c.id, 'removeDoc', { id: d.id }, 'Document removed')} aria-label={`Remove ${d.name}`}>Remove</button>}</small></div></li>)}</ul> : <p className="hp-note">{empty}</p>}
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
    <section className="hp-card hp-papers">
      <div><h2>Documents</h2><p className="hp-note">{team ? 'Send reports, prescriptions and other papers to the partner here.' : 'You can upload the patient’s reports, GOP letter, prescriptions and other papers here.'} PDF, Word or photo, up to 10 MB each.</p></div>
      <div className="hp-docparts">
      <Part c={c} name="Received" about={team ? 'From the partner' : 'From Humancare'} docs={parts.received} empty={team ? 'Nothing from the partner yet.' : 'Nothing from Humancare yet.'} />
      <Part c={c} name="Sent" about={team ? 'The partner can see these' : 'Uploaded by you'} docs={parts.sent} empty={team ? 'Nothing sent to the partner yet.' : 'You have not sent a document yet.'}>
        {busy === 'sent' ? saving : !team ? <PickFile multiple className="hp-button" onPick={(x) => save(x, true)}>{UP}Add a document</PickFile>
          : files ? <div className="hp-ask"><p><b>{files.map((x) => x.name).join(', ')}</b></p><p className="hp-warn">The partner will see {files.length === 1 ? 'this file' : 'these files'}</p><div className="hp-line"><Do onDo={() => save(files, true)}>Send</Do><button type="button" className="hp-button is-plain" onClick={() => setFiles(null)}>Go back</button></div></div>
            : <PickFile multiple className="hp-button" onPick={setFiles}>{UP}Send a document</PickFile>}
      </Part>
      {team && <Part c={c} name="Only our team" about="The partner cannot see these" className="is-own" docs={parts.own} empty="No private files.">{busy === 'own' ? saving : <PickFile multiple onPick={(x) => save(x, false)}>{UP}Add a private file</PickFile>}</Part>}
      </div>
    </section>
  );
}
export const FileField = ({ label, name, onPick, help, error }) => <div className={'hp-field is-wide' + (error ? ' is-bad' : '')} role="group" aria-label={label}><span>{label}</span><div className="hp-line"><PickFile onPick={(x) => onPick(x[0])}>{name ? 'Choose another file' : 'Choose a file'}</PickFile>{name && <b>{name}</b>}</div>{(error || help) && <small>{error || help}</small>}</div>;
