// One date field for the doctor forms: a box showing "03 Dec 1984" with a calendar icon, a calendar of our own
// (month and year dropdowns, Sunday first), and typing as DD/MM/YYYY. The value is always "YYYY-MM-DD" text.
import { useEffect, useMemo, useRef, useState } from "react";
import { MONTH_NAMES, addDays, addMonths, clampDate, commitAction, displayDate, inRange, parseIso, parseTyped, toIso, daysInMonth, textOnFocus, todayIso } from "../utils/dateField";
import "./DateField.css";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 2.8v3M13 2.8v3" />
  </svg>
);

export default function DateField({ id, value, onChange, onBlur, min = "", max = "", yearFrom, yearTo, openAt = "", className = "", placeholder = "DD/MM/YYYY", label = "Date" }) {
  const today = todayIso();
  const first = yearFrom ?? (parseIso(min)?.y ?? 1920);
  const last = yearTo ?? (parseIso(max)?.y ?? Number(today.slice(0, 4)) + 30);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(null); // what is being typed; null shows the date
  const [problem, setProblem] = useState("");
  const [focus, setFocus] = useState(""); // the day the keyboard is on
  const box = useRef(null);
  const input = useRef(null);
  const grid = useRef(null);
  const commitRef = useRef(() => {});
  const valueRef = useRef(value); // the latest value, for handlers that run before the next render
  const pickingRef = useRef(false); // true while pick() moves the focus back to the box
  const typedRef = useRef(false); // true once the person has typed in the box
  valueRef.current = value;
  const startAt = () => clampDate(parseIso(value) ? value : parseIso(openAt) ? openAt : today, min, max);

  const view = parseIso(focus || startAt());
  const years = useMemo(() => Array.from({ length: Math.max(0, last - first) + 1 }, (_, i) => first + i), [first, last]);

  const show = () => { setFocus(startAt()); setOpen(true); };
  const close = (refocus = false) => { setOpen(false); if (refocus) input.current?.focus(); };
  const pick = (iso) => {
    if (!inRange(iso, min, max)) return;
    setText(null);
    setProblem("");
    typedRef.current = false;
    onChange(iso);
    pickingRef.current = true;
    try { close(true); } finally { pickingRef.current = false; }
    onBlur?.();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) { setOpen(false); commitRef.current(); onBlur?.(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); };
  }, [open, onBlur]);

  // The keyboard moves between days: put the browser focus on the chosen one.
  useEffect(() => {
    if (open && grid.current?.contains(document.activeElement)) grid.current.querySelector('button[tabindex="0"]')?.focus();
  }, [focus, open]);

  const move = (iso) => setFocus(clampDate(iso, min, max));
  const onGridKey = (e) => {
    const steps = { ArrowLeft: () => addDays(focus, -1), ArrowRight: () => addDays(focus, 1), ArrowUp: () => addDays(focus, -7), ArrowDown: () => addDays(focus, 7), PageUp: () => addMonths(focus, -1), PageDown: () => addMonths(focus, 1), Home: () => addDays(focus, -new Date(Date.UTC(view.y, view.m - 1, view.d)).getUTCDay()), End: () => addDays(focus, 6 - new Date(Date.UTC(view.y, view.m - 1, view.d)).getUTCDay()) };
    if (steps[e.key]) { e.preventDefault(); move(steps[e.key]()); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(focus); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
  };

  const commitText = () => {
    if (text === null) return;
    const action = commitAction({ text, typed: typedRef.current });
    if (action === "problem") { setProblem("Enter the date as DD/MM/YYYY"); return; }
    typedRef.current = false;
    setText(null);
    setProblem("");
    if (action === "clear") onChange("");
    else if (action !== "keep") onChange(action.set); // outside the allowed dates it still goes on, so the form's own rule explains it
  };
  commitRef.current = commitText;
  const onInputKey = (e) => {
    if (e.key === "Enter") { e.preventDefault(); commitText(); }
    else if (e.key === "Escape" && open) { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); show(); setTimeout(() => grid.current?.querySelector('button[tabindex="0"]')?.focus(), 0); }
  };

  const monthDays = daysInMonth(view.y, view.m);
  const lead = new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: monthDays }, (_, i) => i + 1)];
  const monthStart = toIso(view.y, view.m, 1);
  const monthEnd = toIso(view.y, view.m, monthDays);
  const canPrev = !min || min < monthStart;
  const canNext = !max || max > monthEnd;
  const goMonth = (delta) => move(addMonths(focus, delta));
  const setYM = (y, m) => move(toIso(y, m, Math.min(view.d, daysInMonth(y, m))));

  return (
    <div className="dfld" ref={box}>
      <div className="dfld-box">
        <input
          id={id}
          ref={input}
          className={`dfld-input ${className}`.trim()}
          type="text"
          inputMode="text"
          autoComplete="off"
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={problem ? "true" : undefined}
          aria-expanded={open}
          value={text !== null ? text : displayDate(value) || (value ? String(value) : "")}
          onFocus={() => { if (pickingRef.current) return; const shown = textOnFocus({ picking: false, text, value: valueRef.current }); if (shown !== null) { typedRef.current = false; setText(shown); } }}
          onChange={(e) => { typedRef.current = true; setText(e.target.value); setProblem(""); const iso = parseTyped(e.target.value); if (iso && open) setFocus(clampDate(iso, min, max)); }}
          onBlur={() => { if (!open) { commitText(); onBlur?.(); } }}
          onKeyDown={onInputKey}
          onClick={() => { if (!open) show(); }}
        />
        <button type="button" className="dfld-icon" aria-label={`Open the calendar for ${label}`} aria-haspopup="dialog" onClick={() => (open ? close(true) : show())}>
          <CalendarIcon />
        </button>
      </div>
      {problem && <div className="dfld-problem" role="alert">{problem}</div>}
      {open && (
        <>
          <div className="dfld-backdrop" onClick={() => { setOpen(false); commitText(); onBlur?.(); }} aria-hidden="true" />
          <div className="dfld-pop" role="dialog" aria-label={`${label} calendar`} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); close(true); } }}>
            <div className="dfld-head">
              <button type="button" className="dfld-nav" aria-label="Previous month" disabled={!canPrev} onClick={() => goMonth(-1)}>‹</button>
              <select className="dfld-select" aria-label="Month" value={view.m} onChange={(e) => setYM(view.y, Number(e.target.value))}>
                {MONTH_NAMES.map((name, i) => <option key={name} value={i + 1} disabled={!inRange(toIso(view.y, i + 1, daysInMonth(view.y, i + 1)), min, "") || !inRange(toIso(view.y, i + 1, 1), "", max)}>{name}</option>)}
              </select>
              <select className="dfld-select dfld-year" aria-label="Year" value={view.y} onChange={(e) => setYM(Number(e.target.value), view.m)}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              <button type="button" className="dfld-nav" aria-label="Next month" disabled={!canNext} onClick={() => goMonth(1)}>›</button>
            </div>
            <div className="dfld-grid" role="grid" aria-label={`${MONTH_NAMES[view.m - 1]} ${view.y}`} ref={grid} onKeyDown={onGridKey}>
              {WEEKDAYS.map((w) => <div key={w} className="dfld-wd" role="columnheader">{w}</div>)}
              {cells.map((day, i) => {
                if (!day) return <div key={`b${i}`} />;
                const iso = toIso(view.y, view.m, day);
                const disabled = !inRange(iso, min, max);
                const selected = iso === value;
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    className={`dfld-day${selected ? " dfld-sel" : ""}${iso === today ? " dfld-today" : ""}`}
                    tabIndex={iso === focus ? 0 : -1}
                    disabled={disabled}
                    aria-selected={selected}
                    aria-label={`${day} ${MONTH_NAMES[view.m - 1]} ${view.y}`}
                    onClick={() => pick(iso)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
