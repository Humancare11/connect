import { useEffect, useId, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { saidPaid, sumText } from './config.js';
import { usePortal } from './context.js';
import PaidForm from './PaidForm.jsx';

const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

// Tells our team that these bills are paid. Each case is saved on its own, one after the other, so some can work and some
// not: then only the failed ones stay here. One receipt is stored once and put on every case. That is safe: a case only
// keeps a note of the file, and taking it off one case does not delete the file.
export default function PaidWindow({ bills, onClose, onDone }) {
  const { api, say, reason, toast } = usePortal(), client = useQueryClient(), title = useId();
  const [left, setLeft] = useState(bills), [saved, setSaved] = useState(0), [wrong, setWrong] = useState(null), [busy, setBusy] = useState(false);
  const box = useRef(null), [opened] = useState(Date.now);
  useEffect(() => { const el = box.current; if (!el.open) el.showModal(); }, []);
  const close = () => { if (!busy) box.current?.close(); };

  const send = async (data) => {
    setWrong(null);
    let ok = saved, failed = [], words = '';
    for (const b of left) {
      try { await api.act(b.case.id, 'saidPaid', data); ok += 1; } catch (e) {
        if (e?.response?.data?.code === 'already_said') ok += 1; // marked in another tab
        else { failed.push(b); words = reason(e, ''); }
      }
    }
    if (failed.length) {
      // A bill that changed in the meantime, for example our team marked it as paid, cannot be tried again
      const list = await api.bills().catch(() => null);
      if (list) failed = failed.filter((b) => {
        const row = list.find((x) => x.id === b.id);
        if (row && saidPaid(row)) ok += 1; // it was saved, only the answer got lost
        return row?.canSay;
      });
    }
    client.invalidateQueries({ queryKey: ['partner-portal', 'partner'] });
    if (failed.length) { setLeft(failed); setSaved(ok); setWrong({ ok, words }); return; }
    box.current?.close();
    if (ok) say('Thank you. We check the payment'); else say(words || 'This bill has changed. Please look at it again.', true);
    onDone();
  };
  const sameTime = toast?.bad && toast.id > opened ? toast.text : ''; // the window covers the normal message
  return (
    <dialog ref={box} className="hp-window" aria-labelledby={title} onClose={onClose} onCancel={(e) => { if (busy) e.preventDefault(); }} onKeyDown={(e) => { if (busy && e.key === 'Escape') e.preventDefault(); }}>
      <h2 id={title}>{left.length === 1 ? 'Mark this bill as paid' : `Mark ${left.length} bills as paid`}</h2>
      <div className="hp-tosend"><ul>{left.map((b) => <li key={b.id}>{b.case.no}</li>)}</ul><p><span>Total</span> <b>{sumText(left)}</b></p></div>
      <PaidForm button="Mark as paid" onSend={send} onClose={close} onBusy={setBusy}>
        <p className="hp-note">We check the payment. Then the bill shows “Paid”.</p>
        <div role="alert">{(wrong || sameTime) && <p className="hp-bad">{wrong ? <>{wrong.ok > 0 && `${many(wrong.ok, 'bill is', 'bills are')} saved. `}{many(left.length, 'bill', 'bills')} did not save. {wrong.words || 'Please try again.'}</> : sameTime}</p>}</div>
      </PaidForm>
    </dialog>
  );
}
