// Typing filters for the enrollment form: characters the server would refuse never reach the box.
// They mirror the rules in fieldRules.js (letters include combining marks, so Indic scripts work).
const STRIP = {
  letters: /[^\p{L}\p{M} ]/gu, // first and last name: letters and spaces only
  holder: /[^\p{L}\p{M} .'’-]/gu, // account holder: letters, spaces and . ' - (as in "O'Brien-Smith")
  city: /[^\p{L}\p{M} .'’-]/gu, // city: letters, spaces and . ' -
  council: /[^\p{L}\p{M}0-9 .,()&'’/-]/gu, // medical council: letters, digits, spaces and . , ( ) & ' / -
  qualification: /[^\p{L}\p{M} .,()/&-]/gu, // letters, spaces and . , ( ) - / &
  service: /[^\p{L}\p{M} ]/gu, // clinic services: letters and spaces only (the comma only separates chips)
  digits: /[^0-9]/g, // years of experience
  noSpaces: /\s/g, // bank account numbers and IBANs are typed without spaces
};

export const stripTo = (kind, value) => String(value ?? "").replace(STRIP[kind], "");

// Text typed or pasted into the services box: every comma ends a service, so all the parts before the last
// one are finished services (letters and spaces only, trimmed, cut to `max`) and the last part stays in the box.
export function splitServiceText(raw, max) {
  const cut = (text) => [...text].slice(0, max).join("");
  const parts = String(raw ?? "").split(",").map((part) => stripTo("service", part));
  const rest = cut(parts.pop().replace(/^\s+/, ""));
  const chips = parts.map((part) => cut(part.trim().replace(/\s+/g, " "))).filter(Boolean);
  return { chips, rest };
}

// The value after `pasted` replaces the selected part of `current`, filtered and cut to `max`.
export function afterPaste(kind, current, pasted, start, end, max) {
  const base = String(current ?? "");
  const from = Number.isInteger(start) ? start : base.length;
  const to = Number.isInteger(end) ? end : from;
  const next = stripTo(kind, base.slice(0, from) + stripTo(kind, pasted) + base.slice(to));
  return [...next].slice(0, max).join("");
}
