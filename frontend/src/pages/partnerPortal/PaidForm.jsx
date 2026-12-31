import { useRef, useState } from 'react';
import { usePortal } from './context.js';
import { FileField } from './Docs.jsx';
import { Do, Field } from './parts.jsx';
import { dayIn } from './places.js';

// What a partner tells us about a payment, on the case page and on the bills page. `onSend` gets { date, ref, files }.
// It only tells our team. The bill stays unpaid until they mark it as paid.
export default function PaidForm({ button, onSend, onClose, onBusy, children }) {
  const { upload, now, me } = usePortal(), today = dayIn(now, me.zone);
  const [date, setDate] = useState(''), [ref, setRef] = useState(''), [file, setFile] = useState(null), [tried, setTried] = useState(false);
  const saved = useRef(null); // a second try does not save the same file again
  const wrong = !date ? 'Choose the day of the payment' : date > today ? 'This day is in the future' : '';
  const send = async () => {
    setTried(true);
    if (wrong) return;
    onBusy?.(true);
    try {
      if (file && saved.current?.file !== file) {
        const files = await upload([file]);
        if (!files) return;
        saved.current = { file, files };
      }
      await onSend({ date, ref: ref.trim(), files: file ? saved.current.files : [] });
    } finally { onBusy?.(false); }
  };
  return (
    <div className="hp-ask">
      <div className="hp-form is-small"><Field label="Payment date" error={tried && wrong}><input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Payment reference" optional><input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} /></Field><FileField label="Receipt (optional)" name={file?.name} onPick={setFile} /></div>
      {children}
      <div className="hp-line"><Do onDo={send}>{button}</Do><button type="button" className="hp-button is-plain" onClick={onClose}>Go back</button></div>
    </div>
  );
}
