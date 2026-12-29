// The team adds the medical report that the doctor sent: what was found and advised, the signed paper and the prescription copy.
import { useState } from 'react';
import { needsPharmacy } from './config.js';
import { usePortal } from './context.js';
import { FileField } from './Docs.jsx';
import { Do, Field } from './parts.jsx';

export default function ReportForm({ c, onClose }) {
  const { run, upload } = usePortal();
  const old = c.draft || {};
  const [f, setF] = useState({ found: old.found || '', advice: old.advice || '', medicines: old.medicines || '', rx: old.rx || '' });
  const [rx, setRx] = useState(null), [paper, setPaper] = useState(null), [tried, setTried] = useState(false);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const oldRx = c.docs.find((d) => d.draft && d.kind === 'prescription');
  const e = {
    found: f.found.trim().length < 5 && 'Please fill this in', advice: f.advice.trim().length < 5 && 'Please fill this in',
    rx: !f.rx ? 'Choose one' : f.rx === 'file' && !rx && !oldRx && 'Add the prescription copy or a screenshot. The case cannot finish without it',
    paper: !paper && 'Add the report that the doctor signed',
  };
  const err = (k) => (tried ? e[k] || undefined : undefined);
  const send = async () => {
    setTried(true);
    if (Object.values(e).some(Boolean)) return;
    const saved = await upload([paper, ...(f.rx === 'file' && rx ? [rx] : [])]);
    if (saved) await run(c.id, 'sign', { ...f, paper: [saved[0]], prescription: saved.slice(1) }, 'Report added. Please check it');
  };
  return (
    <>
      <div className="hp-form is-small">
        <Field label="What the doctor found" wide error={err('found')}><textarea rows={3} value={f.found} onChange={on('found')} maxLength={3000} /></Field>
        <Field label="What the doctor advised" wide error={err('advice')}><textarea rows={3} value={f.advice} onChange={on('advice')} maxLength={3000} /></Field>
        <Field label="Medicines" optional wide><textarea rows={2} value={f.medicines} onChange={on('medicines')} maxLength={2000} /></Field>
        <div className={'hp-field is-wide' + (err('rx') ? ' is-bad' : '')} role="group" aria-label="Prescription"><span>Prescription</span>
          <div className="hp-choice">{[['file', 'There is a prescription'], ['none', 'No medicine was needed']].map(([v, t]) => <label key={v} className={f.rx === v ? 'is-on' : ''}><input type="radio" name="rx" checked={f.rx === v} onChange={() => setF({ ...f, rx: v })} />{t}</label>)}</div>
          {f.rx === 'file' && <FileField label="A copy, or a screenshot that shows it was sent" name={rx?.name || oldRx?.name} onPick={setRx} help={needsPharmacy(c.place.code) && c.place.pharmacy ? `Pharmacy: ${c.place.pharmacy}` : undefined} error={err('rx')} />}
          {f.rx !== 'file' && err('rx') && <small>{err('rx')}</small>}</div>
        <FileField label="The report that the doctor signed" name={paper?.name} onPick={setPaper} error={err('paper')} />
      </div>
      <div className="hp-line"><Do className="hp-button is-big" onDo={send}>Add this report</Do>{onClose && <button type="button" className="hp-button is-plain is-big" onClick={onClose}>Go back</button>}</div>
    </>
  );
}
