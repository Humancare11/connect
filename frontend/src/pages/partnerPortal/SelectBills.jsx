import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './parts.jsx';

// The one checkbox above the list. It opens a menu with two ways to select. `state` is 'none', 'some' or 'all'.
export default function SelectBills({ state, onOne, onAll, children }) {
  const [open, setOpen] = useState(false), id = useId();
  const box = useRef(null), button = useRef(null), menu = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    menu.current.querySelector('button').focus();
    const out = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', out);
    return () => document.removeEventListener('pointerdown', out);
  }, [open]);
  const back = () => { setOpen(false); button.current.focus(); };
  const keys = (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); back(); return; }
    const items = [...menu.current.querySelectorAll('button')], at = items.indexOf(document.activeElement);
    const next = { ArrowDown: (at + 1) % items.length, ArrowUp: (at - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault(); items[next].focus();
  };
  const choose = (what) => () => { back(); what(); };
  return (
    <div className="hp-select" ref={box} onKeyDown={keys} onBlur={(e) => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={button} aria-label="Select bills" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}><span className={'hp-box is-' + state}>{state !== 'none' && <Icon d={state === 'all' ? 'M5 13l4 4L19 7' : 'M6 12h12'} size={16} width={3} />}</span>{children}</button>
      {open && <div className="hp-menu" role="menu" id={id} aria-label="Select bills" ref={menu}><button type="button" role="menuitem" onClick={choose(onOne)}>Select one by one</button><button type="button" role="menuitem" onClick={choose(onAll)}>Select all</button></div>}
    </div>
  );
}
