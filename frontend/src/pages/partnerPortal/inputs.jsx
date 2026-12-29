// Boxes that are used on more than one page: the birth date, the phone number and the city.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { birthDays as days, DIAL_LIST, dialOf, loadCities, splitPhone } from './places.js';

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

// The country code is a list. It shows only the code after you choose, so the number has room.
export function Phone({ dial, number, onChange, bad }) {
  const tidy = (v) => { const s = /^\s*(\+|00)/.test(v) && v.replace(/\D/g, '').length > 8 ? splitPhone(v, dial) : null; return s?.dial ? s : { dial, phone: v }; }; // someone pasted +49 151 ...
  return (
    <div className="hp-phone">
      <span className="hp-dial"><b aria-hidden="true">{dial ? `+${dialOf(dial)}` : 'Code'}</b><select aria-label="Country code" value={dial} onChange={(e) => onChange({ dial: e.target.value, phone: number })} aria-invalid={bad && !dial ? true : undefined}><option value="" disabled>Country code</option>{DIAL_LIST.map((c) => <option key={c.code} value={c.code}>{c.name} (+{c.dial})</option>)}</select></span>
      <input type="tel" aria-label="Phone number" value={number} onChange={(e) => onChange(tidy(e.target.value))} autoComplete="off" maxLength={26} aria-invalid={bad && dial ? true : undefined} />
    </div>
  );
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
