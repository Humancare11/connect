// The line icons of the approved prototype (docs/design/white-label-prototype.html), one path set per name.
const PATHS = {
  home: "M3 11l9-7 9 7v9H3zM9 20v-6h6v6",
  cal: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  plus: "M12 5v14M5 12h14",
  rx: "M6 3h9l4 4v14H6zM9 12h7M9 16h5",
  note: "M6 4h12v17H6zM9 3h6v3H9zM9 10h6M9 14h6M9 18h3",
  cert: "M5 4h14v12H5zM9 8h6M9 11h4M10 16l-1 5 3-2 3 2-1-5",
  folder: "M3 7h7l2 2h9v10H3z",
  vid: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  house: "M3 11l9-7 9 7v9H3zM10 20v-5h4v5",
  clinic: "M4 21V5h16v16M9 9h6M12 6v6M9 16h6",
  bell: "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0",
  pin: "M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z",
  down: "M6 9l6 6 6-6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  chev: "M9 6l6 6-6 6",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  help: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01",
  close: "M6 6l12 12M18 6L6 18",
};

export default function Icon({ name, className, style }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" focusable="false">
      <path d={PATHS[name] || ""} />
    </svg>
  );
}

// The Humancare mark used in the header and the sidebar (same artwork as the prototype).
export function BrandMark({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="8" y="16" width="32" height="16" rx="3" fill="#3e8df0" />
      <rect x="16" y="8" width="16" height="32" rx="3" fill="#2b3fa3" />
      <rect x="16" y="16" width="16" height="16" fill="#1f62d8" />
      <rect x="34" y="34" width="10" height="10" rx="2" fill="#2b3fa3" />
      <path d="M37 37h4v4h-4" fill="none" stroke="#fff" strokeWidth="1.4" />
    </svg>
  );
}

// The calendar-and-stethoscope picture on the hero card (same artwork as the prototype).
export function HeroIllustration({ className = "" }) {
  const cells = [[30, 66], [52, 66], [74, 66], [96, 66], [30, 86], [52, 86], [96, 86], [30, 104], [52, 104]];
  return (
    <svg className={className} viewBox="0 0 170 150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="wl-cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#dfe7fb" /></linearGradient>
        <linearGradient id="wl-ct" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b8df5" /><stop offset="1" stopColor="#2c5fe0" /></linearGradient>
      </defs>
      <ellipse cx="78" cy="132" rx="58" ry="7" fill="#0b2a8a" opacity=".35" />
      <g transform="rotate(-10 78 80)">
        <rect x="22" y="36" width="104" height="92" rx="16" fill="#b9c9f3" />
        <rect x="18" y="30" width="104" height="92" rx="16" fill="url(#wl-cb)" />
        <path d="M18 46a16 16 0 0116-16h72a16 16 0 0116 16v10H18z" fill="url(#wl-ct)" />
        {[40, 62, 84].map((x) => <rect key={x} x={x} y="18" width="9" height="24" rx="4.5" fill="#e9eefc" stroke="#2c5fe0" strokeWidth="2.5" />)}
        <g fill="#c7d4f6">{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="15" height="12" rx="3.5" />)}</g>
        <circle cx="82" cy="92" r="13" fill="#2b6af0" />
        <path d="M76 92l4.5 4.5 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M118 34c-6 4-6 12 0 16 14 10 18 34 8 56-5 11-2 20 10 22" fill="none" stroke="#1b3a9c" strokeWidth="4" strokeLinecap="round" />
      <path d="M126 34c6 4 6 12 0 16" fill="none" stroke="#1b3a9c" strokeWidth="4" strokeLinecap="round" />
      <circle cx="146" cy="126" r="11" fill="#e8edf9" stroke="#9fb0dd" strokeWidth="3" />
      <circle cx="146" cy="126" r="4.5" fill="#9fb0dd" />
    </svg>
  );
}
