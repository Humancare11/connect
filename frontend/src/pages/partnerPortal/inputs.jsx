// Boxes that are used on more than one page: the birth date, the phone number and the city.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import PhoneInputField, { COUNTRIES } from '../../components/PhoneInputField';
import { birthDays as days, loadCities, splitPhone } from './places.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const YEARS = Array.from({ length: 116 }, (_, i) => String(new Date().getFullYear() - i));

export function BirthDate({ value: f, onChange, bad }) {
  const set = (x) => { const n = { day: f.day, month: f.month, year: f.year, ...x }; if (+n.day > days(n.month, n.year)) n.day = ''; onChange(n); };
  const box = (k, name, list) => <select aria-label={`${name} of birth`} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} aria-invalid={(bad && !f[k]) || (bad && f.day && f.month && f.year) ? true : undefined}><option value="" disabled>{name}</option>{list.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  return (
    <div className="hp-date">
      {box('day', 'Day', Array.from({ length: days(f.month, f.year) }, (_, i) => [String(i + 1), i + 1]))}
      {box('month', 'Month', MONTHS.map((m, i) => [String(i + 1), m]))}
      {box('year', 'Year', YEARS.map((y) => [y, y]))}
    </div>
  );
}

// The phone box of the site: flag, code and number. The form keeps { dial: 'IN', prefix: '91', phone: '9820000000' }: the
// country as its code, because several countries share a prefix and the digits cannot tell them apart.
export function Phone({ dial, prefix, number, onChange, bad }) {
  const id = useId(), box = useRef(null), raw = useRef(''), plus = useRef(false), picked = useRef(false);
  const [round, setRound] = useState(0);
  const input = () => box.current.querySelector('.pif-input');
  useEffect(() => { const el = input(); if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }, [bad, round]);
  useEffect(() => { if (round) input().focus(); }, [round]);
  // The box keeps only digits, so what was really typed or pasted is read first: "+49 151 ..." brings its own country.
  const read = (e) => { if (e.target.type !== 'tel') return; raw.current = e.target.value; plus.current = e.target.value !== '' && (plus.current || e.target.value.includes('+')); };
  const change = (value, c) => {
    const text = raw.current.slice(raw.current.indexOf('+') + 1), whole = plus.current ? `+${text}` : raw.current, byList = picked.current;
    raw.current = ''; picked.current = false;
    const full = !byList && whole.replace(/\D/g, '').length > 8 && splitPhone(whole, dial, COUNTRIES);
    if (!full) return onChange({ dial: c.code, prefix: c.dial, phone: value.slice(c.dial.length + 1), picked: byList });
    plus.current = false;
    onChange(full);
    setRound((n) => n + 1);
  };
  // The list has no keys of its own: arrows move, Enter in the search box takes the first country, Escape closes it.
  const key = (e) => {
    const list = e.target.closest('[role=listbox]'), open = box.current.querySelector('[aria-expanded=true]');
    if (e.key === 'Escape' && open) { e.preventDefault(); document.dispatchEvent(new MouseEvent('mousedown')); open.focus(); return; }
    if (!list || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    const all = [...list.querySelectorAll('[role=option]')], at = all.indexOf(e.target);
    if (e.key === 'Enter') { if (at < 0) { e.preventDefault(); all[0]?.click(); } return; }
    e.preventDefault();
    if (e.key === 'ArrowUp' && at < 1) list.querySelector('input').focus(); else all[Math.min(all.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))]?.focus();
  };
  return (
    <div className="hp-phone" ref={box} onInputCapture={read} onKeyDown={key}>
      <label className="hp-sr" htmlFor={id}>Phone number</label>
      <PhoneBox key={round} value={number ? `+${prefix}${number}` : ''} defaultCountry={dial || 'IN'} onChange={change} onCountryChange={(c) => { picked.current = c.byUser; }}
        inputId={id} searchInputId={`${id}s`} placeholder="Phone" maxLength={26} showCountryNameInDropdown dropdownClassName="hp-phonelist" />
    </div>
  );
}
// The box starts with the chosen country and gets the number after that. With the number at once it would guess the country.
function PhoneBox({ value, ...rest }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; Promise.resolve().then(() => on && setReady(true)); return () => { on = false; }; }, []);
  return <PhoneInputField value={ready ? value : ''} {...rest} />;
}
const NOTHING = [];
function useCities(code, state) {
  const [got, setGot] = useState({ code: '', all: {} });
  useEffect(() => { let on = true; if (code) loadCities(code).then((all) => on && setGot({ code, all })); return () => { on = false; }; }, [code]);
  return (got.code === code && (got.all[state || ''] || (state ? [] : Object.values(got.all).flat()))) || NOTHING;
}
// Shows the biggest cities of the state first. Typing makes the list shorter. A place that is not in the list can be typed too.
const flat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function City({ label, country, state, value, onChange, error }) {
  const id = useId(), box = useRef(null), list = useRef(null);
  const all = useCities(country, state);
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1), [typing, setTyping] = useState(false);
  const shown = useMemo(() => {
    const q = typing ? flat(value.trim()) : '';
    if (!q) return all.slice(0, 60);
    const a = [], b = [];
    for (const c of all) { const t = flat(c); if (t.startsWith(q)) a.push(c); else if (t.includes(' ' + q)) b.push(c); }
    return [...a, ...b].slice(0, 60);
  }, [all, value, typing]);
  const see = open && shown.length > 0 && !(shown.length === 1 && shown[0] === value);
  useEffect(() => { list.current?.children[at]?.scrollIntoView({ block: 'nearest' }); }, [at]);
  const show = (o) => { setOpen(o); setAt(-1); };
  const pick = (c) => { onChange(c); setTyping(false); show(false); };
  const key = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!see) return show(true); setAt((i) => (e.key === 'ArrowDown' ? (i + 1) % shown.length : (i <= 0 ? shown.length : i) - 1)); }
    else if (e.key === 'Enter' && see && at >= 0) { e.preventDefault(); pick(shown[at]); }
    else if (e.key === 'Escape' && see) { e.preventDefault(); show(false); }
  };
  return (
    <div className={'hp-field hp-pick' + (error ? ' is-bad' : '')}><label htmlFor={id}>{label}</label>
      <input id={id} ref={box} role="combobox" aria-expanded={see} aria-controls={id + 'l'} aria-autocomplete="list" aria-activedescendant={see && at >= 0 ? `${id}-${at}` : undefined} autoComplete="off" spellCheck={false} maxLength={60} value={value} aria-invalid={error ? true : undefined}
        onFocus={() => show(true)} onClick={() => show(true)} onBlur={() => { show(false); setTyping(false); }} onKeyDown={key} onChange={(e) => { onChange(e.target.value); setTyping(true); show(true); }} />
      {see && <ul role="listbox" id={id + 'l'} aria-label={label} ref={list} onMouseDown={(e) => e.preventDefault()}>{shown.map((c, i) => <li key={c} role="option" id={`${id}-${i}`} aria-selected={i === at} onClick={() => pick(c)}>{c}</li>)}</ul>}
      {error && <small>{error}</small>}</div>
  );
}
