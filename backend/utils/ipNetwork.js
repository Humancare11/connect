// utils/ipNetwork.js
//
// IP -> { country, network } from OFFLINE databases only; the address is never sent to any
// service and never stored (only the country and the network name are). Used by the Call
// Report (CALL_REPORT_V3) and the in-call VPN notice.
//
//   GEOIP_COUNTRY_DB_PATH  DB-IP "IP to Country Lite" .mmdb  (default backend/data/dbip-country-lite.mmdb)
//   GEOIP_ASN_DB_PATH      DB-IP "IP to ASN Lite" .mmdb      (default backend/data/dbip-asn-lite.mmdb)
//
// Both are free from https://db-ip.com/db/lite.php under CC BY 4.0 (attribution: "IP
// Geolocation by DB-IP"). Missing files are fine: that part of the answer is just empty.
// lookupNetwork() never throws.
const path = require("path");
const maxmind = require("maxmind");
const { Country } = require("country-state-city");
const { isPublicIp, normalizeIp } = require("./clientIp");

const DATA_DIR = path.join(__dirname, "..", "data");
const readers = { country: undefined, asn: undefined };
let injected = null; // test hook

function openOnce(key, envName, fallbackFile) {
  if (injected) return Promise.resolve(injected[key] || null);
  if (readers[key] === undefined) {
    const file = String(process.env[envName] || "").trim() || path.join(DATA_DIR, fallbackFile);
    readers[key] = maxmind
      .open(path.resolve(file), { watchForUpdates: true, watchForUpdatesNonPersistent: true })
      .catch(() => null);
  }
  return readers[key];
}

async function lookupNetwork(rawIp) {
  try {
    if (!isPublicIp(rawIp)) return null;
    const ip = normalizeIp(rawIp);
    const [countryReader, asnReader] = await Promise.all([
      openOnce("country", "GEOIP_COUNTRY_DB_PATH", "dbip-country-lite.mmdb"),
      openOnce("asn", "GEOIP_ASN_DB_PATH", "dbip-asn-lite.mmdb"),
    ]);
    const countryRecord = countryReader ? countryReader.get(ip) : null;
    const asnRecord = asnReader ? asnReader.get(ip) : null;
    const countryIso = String(countryRecord?.country?.iso_code || "").toUpperCase();
    const network = String(asnRecord?.autonomous_system_organization || "").slice(0, 80);
    if (!countryIso && !network) return null;
    return {
      countryIso,
      country: countryIso ? Country.getCountryByCode(countryIso)?.name || countryRecord?.country?.names?.en || countryIso : "",
      network,
    };
  } catch (err) {
    console.warn("[ip-network] lookup failed:", err.message);
    return null;
  }
}

// The ISO code of a country given as a name ("India") or already as a code ("IN").
function countryIsoFromName(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (/^[A-Za-z]{2}$/.test(text)) return text.toUpperCase();
  const hit = Country.getAllCountries().find((c) => c.name.toLowerCase() === text.toLowerCase());
  return hit ? hit.isoCode : "";
}

module.exports = {
  lookupNetwork,
  countryIsoFromName,
  _setReaders: (value) => { injected = value; },
};
