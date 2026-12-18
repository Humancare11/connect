// Timezones for the doctor pages: every IANA zone with its current UTC offset, searchable, and the
// "Asia/Kolkata (IST)" display style. Plain functions (no React) so `node --test` can run them (timezones.test.mjs).
import { Country } from "country-state-city";

// The names browsers report for zones that now have a newer name; the newer name is the one offered.
const RENAMED = {
  "Asia/Calcutta": "Asia/Kolkata", "Asia/Katmandu": "Asia/Kathmandu", "Europe/Kiev": "Europe/Kyiv",
  "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Rangoon": "Asia/Yangon", "Atlantic/Faeroe": "Atlantic/Faroe",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires", "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba", "America/Jujuy": "America/Argentina/Jujuy",
  "America/Mendoza": "America/Argentina/Mendoza", "Asia/Ujung_Pandang": "Asia/Makassar", "Asia/Thimbu": "Asia/Thimphu",
  "Asia/Macao": "Asia/Macau", "Asia/Ulan_Bator": "Asia/Ulaanbaatar", "Asia/Dacca": "Asia/Dhaka",
  "Pacific/Truk": "Pacific/Chuuk", "Pacific/Ponape": "Pacific/Pohnpei", "America/Godthab": "America/Nuuk",
  "Antarctica/South_Pole": "Antarctica/McMurdo", "Africa/Asmera": "Africa/Asmara", "Asia/Kashgar": "Asia/Urumqi",
};

// Used where the browser cannot list zones itself.
export const FALLBACK_ZONES = [
  "UTC", "Africa/Abidjan", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Algiers", "Africa/Cairo", "Africa/Casablanca",
  "Africa/Dar_es_Salaam", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi", "America/Anchorage", "America/Argentina/Buenos_Aires",
  "America/Bogota", "America/Chicago", "America/Denver", "America/Halifax", "America/Lima", "America/Los_Angeles",
  "America/Mexico_City", "America/New_York", "America/Phoenix", "America/Santiago", "America/Sao_Paulo", "America/St_Johns",
  "America/Toronto", "America/Vancouver", "Asia/Baghdad", "Asia/Bangkok", "Asia/Colombo", "Asia/Dhaka", "Asia/Dubai",
  "Asia/Hong_Kong", "Asia/Jakarta", "Asia/Jerusalem", "Asia/Karachi", "Asia/Kathmandu", "Asia/Kolkata", "Asia/Kuala_Lumpur",
  "Asia/Manila", "Asia/Riyadh", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore", "Asia/Taipei", "Asia/Tehran", "Asia/Tokyo",
  "Atlantic/Reykjavik", "Australia/Adelaide", "Australia/Brisbane", "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam",
  "Europe/Athens", "Europe/Berlin", "Europe/Dublin", "Europe/Istanbul", "Europe/Kyiv", "Europe/Lisbon", "Europe/London",
  "Europe/Madrid", "Europe/Moscow", "Europe/Paris", "Europe/Rome", "Europe/Zurich", "Pacific/Auckland", "Pacific/Honolulu",
];

const ZONE_SHAPE = /^(UTC|[A-Z][A-Za-z_]*(\/[A-Za-z0-9_+-]+)+)$/;

// "Asia/Kolkata (IST)" -> "Asia/Kolkata". A plain name comes back as it is.
export const zoneOf = (value) => String(value ?? "").trim().replace(/\s+\([^()]*\)$/, "");

const formatterCache = new Map();
function formatter(zone) {
  if (!formatterCache.has(zone)) {
    formatterCache.set(zone, new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    }));
  }
  return formatterCache.get(zone);
}

// Minutes the zone is ahead of UTC at `now`, or null when the browser does not know the zone.
export function offsetMinutes(zone, now = new Date()) {
  try {
    const parts = Object.fromEntries(formatter(zone).formatToParts(now).map((p) => [p.type, Number(p.value)]));
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
    return Math.round((asUtc - Math.floor(now.getTime() / 1000) * 1000) / 60000);
  } catch {
    return null;
  }
}

export function offsetText(minutes) {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

// What the country data knows about each zone: its abbreviation ("IST"), long name and countries.
let zoneInfo;
function info() {
  if (zoneInfo) return zoneInfo;
  zoneInfo = new Map();
  for (const country of Country.getAllCountries()) {
    for (const t of country.timezones || []) {
      const entry = zoneInfo.get(t.zoneName) || { abbreviation: "", name: t.tzName || "", countries: [] };
      // "+03" style abbreviations tell nothing: keep letters only.
      if (/^[A-Z]{2,5}$/.test(t.abbreviation || "")) entry.abbreviation = t.abbreviation;
      entry.countries.push(country.name);
      zoneInfo.set(t.zoneName, entry);
    }
  }
  return zoneInfo;
}

const browserZones = () => {
  try {
    return typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  } catch {
    return [];
  }
};

// "Asia/Kolkata (IST)": the style the admin pages show. Zones without a known abbreviation show their offset.
export function zoneWithAbbreviation(value, now = new Date()) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  if (/\([^()]*\)$/.test(text)) return text;
  const abbreviation = info().get(text)?.abbreviation;
  if (abbreviation) return `${text} (${abbreviation})`;
  const minutes = offsetMinutes(text, now);
  return minutes === null ? text : `${text} (${offsetText(minutes)})`;
}

// Every zone as { value, label, minutes, search }, sorted by offset then name. `zones` and `now` are for tests.
export function zoneOptions({ zones, now = new Date() } = {}) {
  const known = zones || [...new Set([...browserZones(), ...info().keys()])];
  const list = (known.length ? known : FALLBACK_ZONES)
    .map((zone) => RENAMED[zone] || zone)
    .filter((zone) => zone === "UTC" || (ZONE_SHAPE.test(zone) && !zone.startsWith("Etc/")));
  return [...new Set(list)]
    .map((value) => {
      const minutes = offsetMinutes(value, now);
      if (minutes === null) return null;
      const about = info().get(value);
      const search = [value, value.replace(/[/_]/g, " "), about?.abbreviation, about?.name, ...(about?.countries || [])]
        .filter(Boolean).join(" ").toLowerCase();
      return { value, label: `(${offsetText(minutes)}) ${value}`, minutes, search };
    })
    .filter(Boolean)
    .sort((a, b) => a.minutes - b.minutes || a.value.localeCompare(b.value));
}

// Options whose name, city, country or abbreviation holds every word typed ("new york", "india", "ist").
export function filterZones(options, query) {
  const words = String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return words.length ? options.filter((o) => words.every((w) => o.search.includes(w))) : options;
}

export const browserTimezone = () => {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return RENAMED[zone] || zone;
  } catch {
    return "";
  }
};
