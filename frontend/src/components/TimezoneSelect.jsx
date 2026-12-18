// A searchable list of every time zone, shown as "(UTC+05:30) Asia/Kolkata". Picking one gives the plain IANA name.
// A saved value in the older "Asia/Kolkata (IST)" form shows its zone selected and is left as stored until another is picked.
import { useEffect, useMemo, useRef, useState } from "react";
import { filterZones, offsetMinutes, offsetText, zoneOf, zoneOptions } from "../utils/timezones";
import "./TimezoneSelect.css";

export default function TimezoneSelect({ id, value, onChange, onBlur, className = "", placeholder = "Search, e.g. Kolkata, India, New York" }) {
  const options = useMemo(() => zoneOptions(), []);
  const zone = zoneOf(value);
  const current = options.find((o) => o.value === zone);
  // A saved zone this browser does not list still shows, marked as current.
  const currentLabel = current
    ? current.label
    : zone ? `(${offsetMinutes(zone) === null ? "UTC?" : offsetText(offsetMinutes(zone))}) ${zone} (current)` : "";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const box = useRef(null);
  const list = useRef(null);
  const shown = useMemo(() => filterZones(options, query), [options, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) { setOpen(false); setQuery(""); onBlur?.(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); };
  }, [open, onBlur]);

  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  const choose = (option) => {
    onChange(option.value);
    setOpen(false);
    setQuery("");
    onBlur?.();
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, shown.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && open && shown[active]) { e.preventDefault(); choose(shown[active]); }
    else if (e.key === "Escape") { setOpen(false); setQuery(""); }
  };

  return (
    <div className="tzs" ref={box}>
      <input
        id={id}
        className={`tzs-input ${className}`.trim()}
        role="combobox"
        aria-expanded={open}
        aria-controls={id ? `${id}-list` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        inputMode="search"
        placeholder={open || !currentLabel ? placeholder : currentLabel}
        value={open ? query : currentLabel}
        onFocus={() => { setOpen(true); setActive(0); }}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul className="tzs-list" id={id ? `${id}-list` : undefined} role="listbox" ref={list} data-lenis-prevent>
          {shown.length === 0 ? (
            <li className="tzs-empty">No time zone found</li>
          ) : (
            shown.map((o, i) => (
              <li key={o.value} role="option" aria-selected={o.value === zone} data-active={i === active}>
                <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)}>{o.label}</button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
