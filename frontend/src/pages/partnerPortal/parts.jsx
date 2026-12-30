import { useEffect, useRef, useState } from 'react';
import { CONFIG } from './config.js';
import { usePortal } from './context.js';
import { patientMessage } from './message.js';
import { agoText, stamp } from './places.js';
import { status, stepNotes, steps } from './status.js';

// The page itself. The admin dashboard has its own <main>, so the team's pages are a <div> there.
export function Page({ narrow, one, children }) {
  const { side } = usePortal(), name = 'hp-wrap hp-main' + (narrow ? ' is-narrow' : '') + (one ? ' is-one-case' : '');
  return side === 'team' ? <div className={name}>{children}</div> : <main id="main-content" tabIndex={-1} className={name}>{children}</main>;
}
export const Pill = ({ c }) => { const { side } = usePortal(); const s = status(c, side); return <span className={'hp-pill is-' + s.color}>{s.text}</span>; };

// `text` can also be a function that gets it when the button is pressed
export function Copy({ text: given, children, done = 'Copied', className = 'hp-button is-plain', onDone }) {
  const { say, reason } = usePortal();
  const [ok, setOk] = useState(false);
  const copy = async () => {
    let text = given;
    if (typeof given === 'function') try { text = await given(); } catch (e) { return say(reason(e, 'That did not work. Check your internet and try again.'), true); }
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

export const Icon = ({ d, size = 18, width = 2.2 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TICK = 'M5 13l4 4L19 7';
// The green box: there is nothing to do now
export const Calm = ({ title, children }) => <section className="hp-card hp-now is-calm"><span className="hp-bigtick"><Icon d={TICK} size={28} width={2.6} /></span><h2>{title}</h2>{children}<p>You have nothing to do now. News will show here.</p></section>;

// Circles with ticks. On a phone only one line: "Step 2 of 4"
export function Progress({ names, done }) {
  return (<div>
    <p className="hp-stepnow" aria-hidden="true">{done >= names.length ? `All ${names.length} steps are done` : <>Step {done + 1} of {names.length}: <b>{names[done]}</b></>}</p>
    <ol className="hp-steps" aria-label="Steps">
      {names.map((n, i) => <li key={n} className={i < done ? 'is-done' : i === done ? 'is-now' : ''} aria-current={i === done ? 'step' : undefined}><b>{i < done ? <svg viewBox="0 0 16 16" width="16" height="16" aria-label="Done"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</b><span>{n}</span></li>)}
    </ol></div>
  );
}
// The steps of a case, from top to bottom, with the time under each one that has it
export function Steps({ c }) {
  const { side, me, now } = usePortal();
  if (c.stage === 'cancelled') return null;
  const { names, done } = steps(c, side), notes = stepNotes(c, side);
  return (
    <ol className="hp-path" aria-label="Steps">
      {names.map((n, i) => <li key={n} className={i < done ? 'is-done' : i === done ? 'is-now' : ''} aria-current={i === done ? 'step' : undefined}><b>{i < done ? <><Icon d={TICK} width={3} /><span className="hp-sr">Done</span></> : i + 1}</b><p>{n}<small>{typeof notes[i] === 'number' ? stamp(notes[i], me.zone, now) : notes[i]}</small></p></li>)}
    </ol>
  );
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

// Without a phone number or an email there is no button for it, and this says why.
const phoneOf = (c) => { const n = c.patient.phone.replace(/\D/g, ''); return n.length > 4 ? n : ''; };
function CannotSend({ c }) {
  const no = [!phoneOf(c) && 'phone number', !c.patient.email && 'email'].filter(Boolean);
  if (!no.length) return null;
  return <p className="hp-warn">There is no {no.join(' and no ')} for this patient{no.length > 1 ? '' : no[0] === 'email' ? ', so it cannot be sent by email' : ', so it cannot be sent on WhatsApp'}. Use “Copy”, or add {no.length > 1 ? 'them' : 'it'} on the case page, with “Change”.</p>;
}
// Sends the patient the video link
export function PatientLink({ c, text, big }) {
  const { run, now } = usePortal();
  const tel = phoneOf(c), sent = (how) => run(c.id, 'linkSent', { how }), size = big ? ' is-big' : '';
  return (
    <>
      <div className="hp-line">{tel && <a className={'hp-button' + size} href={`https://wa.me/${tel}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" onClick={() => sent('WhatsApp')}>Send on WhatsApp</a>}{c.patient.email && <a className={'hp-button is-plain' + size} href={`mailto:${c.patient.email}?subject=${encodeURIComponent(`Your visit with ${CONFIG.siteName}`)}&body=${encodeURIComponent(text)}`} onClick={() => sent('email')}>Send by email</a>}<Copy text={text} className={'hp-button is-plain' + size} onDone={() => sent('copied')}>Copy</Copy></div>
      <CannotSend c={c} />
      <p className="hp-watch"><span className={c.linkSent ? 'is-on' : ''}>{c.linkSent ? `Sent ${agoText(c.linkSent.at, now)}` : 'Not sent yet'}</span></p>
    </>
  );
}

// The same for a video room of our own: the link and the patient's PIN together. The PIN is asked for at every press, so a
// changed PIN is always the new one, and it is in no address of ours.
export function RoomLink({ c, big, children }) {
  const { api, run, say, reason, now, openUrl, side } = usePortal(), [shown, setShown] = useState(null);
  const size = big ? ' is-big' : '', tel = phoneOf(c);
  const get = async () => { const p = await api.pins(c.id); if (shown) setShown(p); return { ...p, text: patientMessage({ ...c, link: p.link }, p.patient) }; };
  const sent = (how) => run(c.id, 'linkSent', { how });
  const wrong = 'The link did not open. Try again.';
  const mail = async () => { try { const p = await get(); window.location.href = `mailto:${c.patient.email}?subject=${encodeURIComponent(`Your visit with ${CONFIG.siteName}`)}&body=${encodeURIComponent(p.text)}`; sent('email'); } catch (e) { say(reason(e, wrong), true); } };
  const show = async () => { try { setShown(await api.pins(c.id)); } catch (e) { say(reason(e, wrong), true); } };
  return (
    <>
      <div className="hp-line">{tel && <Do className={'hp-button' + size} onDo={() => openUrl(async () => { const p = await get(); sent('WhatsApp'); return { url: `https://wa.me/${tel}?text=${encodeURIComponent(p.text)}` }; }, wrong)}>Send on WhatsApp</Do>}{c.patient.email && <Do className={'hp-button is-plain' + size} onDo={mail}>Send by email</Do>}<Copy text={async () => (await get()).text} className={'hp-button is-plain' + size} onDone={() => sent('copied')}>Copy</Copy></div>
      <CannotSend c={c} />
      <p className="hp-watch"><span className={c.linkSent ? 'is-on' : ''}>{c.linkSent ? `Sent ${agoText(c.linkSent.at, now)}` : 'Not sent yet'}</span>{children}</p>
      {shown ? <div className="hp-pins" data-clarity-mask="true"><Facts rows={[['Link', shown.link], [side === 'team' ? 'Patient PIN' : 'PIN', <b>{shown.patient}</b>], side === 'team' && ['Doctor PIN', <b>{shown.doctor}</b>]]} /><button type="button" className="hp-link" onClick={() => setShown(null)}>Hide</button></div>
        : <Do className="hp-link" onDo={show}>{side === 'team' ? 'Show the link and both PINs' : 'Show the link and PIN'}</Do>}
    </>
  );
}
