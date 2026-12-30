// The chat of a case: a button at the bottom right, and the panel that it opens.
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { countNew, fromOthers, keepSeen, readSeen } from './chat.js';
import { usePortal } from './context.js';
import { Icon } from './parts.jsx';
import { stamp } from './places.js';

const FULL = '(max-width: 640px)'; // the panel fills a phone, see portal.css
export default function Chat({ c, open, setOpen }) {
  const { side, me, run, now, used } = usePortal(), client = useQueryClient(), team = side === 'team';
  const [text, setText] = useState(''), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const [seen, setSeen] = useState(() => readSeen(me, c));
  const button = useRef(null), panel = useRef(null), list = useRef(null), box = useRef(null), sending = useRef(false);
  const total = c.messages.length, theirs = fromOthers(c.messages, side), news = open ? 0 : countNew(c.messages, side, me.name, seen);
  const other = team ? c.partner || 'the partner' : 'Humancare', count = `${news} new message${news === 1 ? '' : 's'}`;

  // Looks for new messages. Not in a tab that nobody sees, and not when nobody touched the page for a while (see `used`).
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible' && used(6e5)) client.refetchQueries({ queryKey: ['partner-portal', side, 'case', c.id], exact: true }, { cancelRefetch: false }); };
    if (open) look();
    const t = setInterval(look, open ? 1e4 : 3e4);
    return () => clearInterval(t);
  }, [open, client, side, c.id, used]);

  // Open and on the screen: these messages are seen
  useEffect(() => {
    if (!open) return undefined;
    const mark = () => { if (document.visibilityState === 'visible') { keepSeen(me, c, theirs); setSeen(theirs); } };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [open, theirs, me, c]);
  useEffect(() => { if (open) list.current.scrollTop = list.current.scrollHeight; }, [open, total]);
  useEffect(() => { if (open) box.current.focus(); }, [open]);

  const close = () => { setOpen(false); requestAnimationFrame(() => button.current?.focus()); };
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key !== 'Tab' || !window.matchMedia(FULL).matches) return;
    // On a phone the page behind it is hidden, so Tab stays inside
    const all = [...panel.current.querySelectorAll('button, textarea, input')], edge = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
  };
  const send = async (e) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || sending.current) return;
    sending.current = true; setBusy(true); setFailed(false);
    const ok = await run(c.id, 'message', { text: t, ask: team && ask });
    sending.current = false; setBusy(false);
    if (ok) { setText((x) => (x.trim() === t ? '' : x)); setAsk(false); } else setFailed(true);
    box.current?.focus();
  };
  return (
    <>
      <p className="hp-sr" role="status">{news > 0 && `${count} from ${other}`}</p>
      <button type="button" ref={button} className={'hp-chatbutton' + (open ? ' is-open' : '')} aria-expanded={open} aria-controls="hp-chat" aria-label={open ? 'Close the chat' : `Open the chat${news ? `, ${count}` : ''}`} onClick={() => (open ? close() : setOpen(true))}>
        <Icon d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zM8 9h8M8 12.5h5" size={26} width={2} />Chat{news > 0 && <b aria-hidden="true">{news > 99 ? '99+' : news}</b>}
      </button>
      {open && <div id="hp-chat" className="hp-chat" role="dialog" aria-label={`Messages with ${other}`} ref={panel} onKeyDown={keys}>
        <div className="hp-chathead"><div><h2>{team ? other : 'Humancare team'}</h2><p>Case {c.no}</p></div><button type="button" aria-label="Close the chat" onClick={close}><Icon d="M6 6l12 12M18 6L6 18" size={24} /></button></div>
        <ul className="hp-messages" role="log" aria-label="Messages" tabIndex={0} ref={list}>
          {total ? c.messages.map((m, i) => <li key={i} className={m.side === side ? 'is-me' : ''}><p>{m.text}</p><small>{m.side === side && m.who === me.name ? 'You' : m.who}, {stamp(m.at, me.zone, now).replace(/^Today, /, '')}{m.ask && ', needs an answer'}</small></li>) : <li className="hp-note">No messages yet.</li>}
        </ul>
        <form className="hp-chatsend" onSubmit={send}>
          {failed && <p className="hp-bad" role="alert">The message was not sent. Your text is still here.</p>}
          {team && <label className="hp-tick"><input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} />I need an answer</label>}
          <div><textarea ref={box} rows={1} maxLength={1000} aria-label={team ? `Write to ${other}` : 'Write a message'} placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
            <button aria-label="Send message" aria-disabled={busy}><Icon d="M21 3L10 14M21 3l-7 18-4-7-7-4z" size={22} /></button></div>
        </form>
      </div>}
    </>
  );
}
