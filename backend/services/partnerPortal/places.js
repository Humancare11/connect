// Country names and codes, and clocks. The names are the ones the new partner pages show ("USA", "UAE").
const EASY = { AE: "UAE", US: "USA", GB: "United Kingdom", CZ: "Czechia", HK: "Hong Kong", MO: "Macao", MM: "Myanmar", PS: "Palestine", CI: "Ivory Coast" };
// Names the old form (or a person) may have used.
const ALSO = { "united states": "US", "united states of america": "US", "united arab emirates": "AE", uk: "GB", turkey: "TR", "czech republic": "CZ", "south korea": "KR" };
const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });

// Codes that Intl knows but that are old, a group of countries, or not a place.
const NOT_NOW = new Set("AN BU CS DD DY EU EZ FX HV NH QO RH SU TP UK UN VD XA XB YD YU ZR ZZ".split(" "));

const countryName = (code) => (/^[A-Z]{2}$/.test(code) && !NOT_NOW.has(code) ? EASY[code] || names.of(code) || "" : "");

const CODES = {};
for (let a = 65; a <= 90; a += 1) {
  for (let b = 65; b <= 90; b += 1) {
    const code = String.fromCharCode(a, b);
    const name = !NOT_NOW.has(code) && names.of(code);
    if (name) CODES[name.toLowerCase()] ??= code;
  }
}
for (const [code, name] of Object.entries(EASY)) CODES[name.toLowerCase()] = code;
Object.assign(CODES, ALSO);
const countryCode = (name) => CODES[String(name || "").trim().toLowerCase()] || "";

// In these countries medicine prices differ between pharmacies, so we need to know which one.
const needsPharmacy = (code) => ["US", "CA"].includes(code);

function validZone(zone) {
  if (!zone || typeof zone !== "string" || zone.length > 60) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

// An exact moment as "YYYY-MM-DD" and "HH:MM" on the clock of `zone`.
function dayAndTime(ms, zone) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

module.exports = { countryName, countryCode, needsPharmacy, validZone, dayAndTime };
