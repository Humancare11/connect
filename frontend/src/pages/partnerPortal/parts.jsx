import { useEffect, useRef, useState } from 'react';
import { CONFIG } from './config.js';
import { usePortal } from './context.js';
import { agoText } from './places.js';
import { status, STEPS, stepsDone } from './status.js';

// The page itself. The admin dashboard has its own <main>, so the team's pages are a <div> there.
export function Page({ narrow, children }) {
  const { side } = usePortal(), name = 'hp-wrap hp-main' + (narrow ? ' is-narrow' : '');
  return side === 'team' ? <div className={name}>{children}</div> : <main id="main-content" tabIndex={-1} className={name}>{children}</main>;
}
export const Pill = ({ c }) => { const { side } = usePortal(); const s = status(c, side); return <span className={'hp-pill is-' + s.color}>{s.text}</span>; };

export function Copy({ text, children, done = 'Copied', className = 'hp-button is-plain', onDone }) {
  const { say } = usePortal();
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const worked = document.execCommand('copy'); t.remove();
      if (!worked) return say('Copying is blocked here. Select the text and copy it.', true);
    }
    onDone?.(); setOk(true); setTimeout(() => setOk(false), 1800);
  };
  return <button type="button" className={className} onClick={copy}>{ok ? done : children}</button>;
}
// A button that saves something. It cannot be pressed twice by mistake.
export function Do({ onDo, children, className = 'hp-button', ...rest }) {
  const [busy, setBusy] = useState(false);
  const running = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  return <button type="button" className={className} aria-disabled={busy} {...rest} onClick={async () => { if (running.current) return; running.current = true; setBusy(true); try { await onDo(); } finally { running.current = false; if (alive.current) setBusy(false); } }}>{children}</button>;
}
// Label on top, box below, help or mistake under it
export function Field({ label, help, error, wide, size, optional, children }) {
  return <label className={'hp-field' + (wide ? ' is-wide' : '') + (size ? ' is-' + size : '') + (error ? ' is-bad' : '')}><span>{label}{optional && <i> (optional)</i>}</span>{children}{(error || help) && <small>{error || help}</small>}</label>;
}
// Opens under a button and asks one thing
export function Ask({ open, label, hint, button, onSend, onClose, quick = [] }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const box = useRef(null);
  useEffect(() => { if (open) box.current?.focus(); }, [open]);
  if (!open) return null;
  const send = async (e) => { e.preventDefault(); if (busy) return; if (!text.trim()) return box.current?.focus(); setBusy(true); try { await onSend(text.trim()); } finally { setBusy(false); } };
  return (
    <form className="hp-ask" onSubmit={send}>
      <Field label={label}><input ref={box} value={text} onChange={(e) => setText(e.target.value)} placeholder={hint} maxLength={200} /></Field>
      {quick.length > 0 && <div className="hp-quick">{quick.map((q) => <button type="button" key={q} onClick={() => { setText(q); box.current?.focus(); }}>{q}</button>)}</div>}
      <div className="hp-line"><button className="hp-button" aria-disabled={busy}>{button}</button><button type="button" className="hp-button is-plain" onClick={onClose}>Go back</button></div>
    </form>
  );
}
export function Facts({ rows }) { return <dl className="hp-facts">{rows.filter((r) => r && r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>; }

// Circles with ticks. On a phone only one line: "Step 2 of 4"
export function Progress({ names, done }) {
  return (<div>
    <p className="hp-stepnow" aria-hidden="true">{done >= names.length ? `All ${names.length} steps are done` : <>Step {done + 1} of {names.length}: <b>{names[done]}</b></>}</p>
    <ol className="hp-steps" style={{ gridTemplateColumns: `repeat(${names.length}, 1fr)` }}>
      {names.map((n, i) => <li key={n} className={i < done ? 'is-done' : i === done ? 'is-now' : ''} aria-current={i === done ? 'step' : undefined}><b>{i < done ? <svg viewBox="0 0 16 16" width="16" height="16" aria-label="Done"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</b><span>{n}</span></li>)}
    </ol></div>
  );
}
export function Steps({ c }) {
  const { side } = usePortal();
  return c.stage === 'cancelled' ? null : <Progress names={STEPS[side]} done={stepsDone(c)} />;
}

// The chat between the partner and our team
export function Talk({ c }) {
  const { side, me, run, now } = usePortal();
  const team = side === 'team';
  const [text, setText] = useState(''), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false);
  const list = c.messages, end = useRef(null);
  useEffect(() => { const el = end.current; if (el) el.scrollTop = el.scrollHeight; }, [list.length]);
  const send = async (e) => { e.preventDefault(); const t = text.trim(); if (!t || busy) return; setBusy(true); if (await run(c.id, 'message', { text: t, ask: team && ask }, 'Message sent')) { setText(''); setAsk(false); } setBusy(false); };
  return (
    <section className="hp-card" id="chat">
      <h2>{team ? 'Messages' : 'Messages with Humancare'}</h2>
      {list.length > 0 ? <ul className="hp-messages" ref={end}>{list.map((m, i) => <li key={i} className={m.side === side ? 'is-me' : ''}><p>{m.text}</p><small>{m.side === side && m.who === me.name ? 'You' : m.who}, {agoText(m.at, now)}{m.ask && ', needs an answer'}</small></li>)}</ul> : <p className="hp-note">No messages yet.</p>}
      <form onSubmit={send} className="hp-send">
        <Field label={team ? `Write to ${c.partner}` : 'Write a message'}><textarea rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="hp-line"><button className="hp-button is-plain" aria-disabled={busy}>Send message</button>{team && <label className="hp-tick"><input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} />I need an answer</label>}</div>
      </form>
    </section>
  );
}
export function Story({ c }) {
  const { now } = usePortal();
  return <details className="hp-card hp-story"><summary>History of this case</summary><ol>{[...c.log].reverse().map((l, i) => <li key={i}><p>{l.text}</p><small>{l.who && `${l.who}, `}{agoText(l.at, now)}</small></li>)}</ol></details>;
}

// Sends the patient the video link
export function PatientLink({ c, text, big }) {
  const { run, now } = usePortal();
  const tel = c.patient.phone.replace(/\D/g, ''), sent = (how) => run(c.id, 'linkSent', { how }), size = big ? ' is-big' : '';
  return (
    <>
      <div className="hp-line">{tel && <a className={'hp-button' + size} href={`https://wa.me/${tel}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" onClick={() => sent('WhatsApp')}>Send on WhatsApp</a>}{c.patient.email && <a className={'hp-button is-plain' + size} href={`mailto:${c.patient.email}?subject=${encodeURIComponent(`Your visit with ${CONFIG.siteName}`)}&body=${encodeURIComponent(text)}`} onClick={() => sent('email')}>Send by email</a>}<Copy text={text} className={'hp-button is-plain' + size} onDone={() => sent('copied')}>Copy</Copy></div>
      <p className="hp-watch"><span className={c.linkSent ? 'is-on' : ''}>{c.linkSent ? `Sent ${agoText(c.linkSent.at, now)}` : 'Not sent yet'}</span></p>
    </>
  );
}
