// Typing filters for the enrollment form: characters the server would refuse never reach the box.
// They mirror the rules in fieldRules.js (letters include combining marks, so Indic scripts work).
const STRIP = {
  letters: /[^\p{L}\p{M} ]/gu, // first and last name: letters and spaces only
  holder: /[^\p{L}\p{M} .'’-]/gu, // account holder: letters, spaces and . ' - (as in "O'Brien-Smith")
  city: /[^\p{L}\p{M} .'’-]/gu, // city: letters, spaces and . ' -
  council: /[^\p{L}\p{M}0-9 .,()&'’/-]/gu, // medical council: letters, digits, spaces and . , ( ) & ' / -
  qualification: /[^\p{L}\p{M} .,()/&-]/gu, // letters, spaces and . , ( ) - / &
  digits: /[^0-9]/g, // years of experience
  noSpaces: /\s/g, // bank account numbers and IBANs are typed without spaces
};

export const stripTo = (kind, value) => String(value ?? "").replace(STRIP[kind], "");

// The value after `pasted` replaces the selected part of `current`, filtered and cut to `max`.
export function afterPaste(kind, current, pasted, start, end, max) {
  const base = String(current ?? "");
  const from = Number.isInteger(start) ? start : base.length;
  const to = Number.isInteger(end) ? end : from;
  const next = stripTo(kind, base.slice(0, from) + stripTo(kind, pasted) + base.slice(to));
  return [...next].slice(0, max).join("");
}
