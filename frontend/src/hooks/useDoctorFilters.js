import { useCallback, useEffect, useMemo, useState } from "react";
import { Country, State } from "country-state-city";

const EMPTY = { name: "", country: "", language: "", state: "", city: "", minPrice: "", maxPrice: "" };

export function doctorDisplayName(row) {
  return `${row?.firstName || ""} ${row?.surname || ""}`.trim() || row?.doctorId?.name || "";
}

const norm = (v) => String(v || "").trim().toLowerCase();

// Some names are saved with their own "Dr" / "Dr." and the tables add one on top.
export const stripDrPrefix = (v) => String(v || "").trim().replace(/^(dr(\.\s*|\s+))+/i, "");
export const normalizeName = (v) => stripDrPrefix(v).replace(/\s+/g, " ").trim().toLowerCase();

const lc = (v) => String(v || "").trim().toLowerCase();

// Records hold either the ISO code or the full name ("US" / "United States"), so
// both are reduced to the ISO code. Unrecognised values are kept as typed.
const COUNTRY_BY_CODE_OR_NAME = new Map(
  Country.getAllCountries().flatMap((c) => [[lc(c.isoCode), c.isoCode], [lc(c.name), c.isoCode]]),
);
const countryKey = (v) => COUNTRY_BY_CODE_OR_NAME.get(lc(v)) || String(v || "").trim();

const statesByCountry = new Map();
function statesOf(code) {
  if (!statesByCountry.has(code)) statesByCountry.set(code, State.getStatesOfCountry(code));
  return statesByCountry.get(code);
}

// `country` must already be a countryKey() result.
function stateKey(country, v) {
  const hit = statesOf(country).find((s) => lc(s.isoCode) === lc(v) || lc(s.name) === lc(v));
  return hit?.isoCode || String(v || "").trim();
}

// Fall back to the raw value if the state can't be resolved.
function stateLabel(country, code) {
  if (!code) return "";
  const s = country ? State.getStateByCodeAndCountry(code, country) : null;
  return s?.name || code;
}

function countryLabel(code) {
  return Country.getCountryByCode(code)?.name || code;
}

const toOptions = (map) =>
  [...map.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));

/**
 * Shared filters for the admin doctor listings (Manage Doctors, Our Doctors).
 * `rows` are Enrollment records; filtering is client-side because both lists are fully loaded.
 */
export default function useDoctorFilters(rows) {
  const [filters, setFilters] = useState(EMPTY);
  const [debouncedName, setDebouncedName] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedName(filters.name), 300);
    return () => clearTimeout(t);
  }, [filters.name]);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "country") { next.state = ""; next.city = ""; }
      if (key === "state") next.city = "";
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setFilters(EMPTY);
    setDebouncedName("");
  }, []);

  const options = useMemo(() => {
    const list = Array.isArray(rows) ? rows : [];
    const countries = new Map();
    const languages = new Map();
    const states = new Map();
    const cities = new Map();
    list.forEach((r) => {
      const country = countryKey(r.country);
      if (country) countries.set(country, countryLabel(country));
      (r.languagesKnown || []).forEach((l) => {
        const k = norm(l);
        if (k && !languages.has(k)) languages.set(k, String(l).trim());
      });
      if (filters.country && country === filters.country && r.state) {
        const state = stateKey(country, r.state);
        states.set(state, stateLabel(country, state));
        if (filters.state && state === filters.state && r.city) {
          const k = norm(r.city);
          if (!cities.has(k)) cities.set(k, String(r.city).trim());
        }
      }
    });
    return {
      countries: toOptions(countries),
      languages: toOptions(languages),
      states: toOptions(states),
      cities: toOptions(cities),
    };
  }, [rows, filters.country, filters.state]);

  const active = useMemo(
    () => Object.values(filters).some((v) => String(v).trim() !== ""),
    [filters],
  );

  const applyFilters = useCallback(
    (list) => {
      const q = normalizeName(debouncedName);
      const min = filters.minPrice === "" ? null : Number(filters.minPrice);
      const max = filters.maxPrice === "" ? null : Number(filters.maxPrice);
      const lang = norm(filters.language);
      const city = norm(filters.city);
      return list.filter((r) => {
        if (q && !normalizeName(doctorDisplayName(r)).includes(q)) return false;
        if (filters.country && countryKey(r.country) !== filters.country) return false;
        if (lang && !(r.languagesKnown || []).some((l) => norm(l) === lang)) return false;
        if (filters.state && stateKey(countryKey(r.country), r.state) !== filters.state) return false;
        if (city && norm(r.city) !== city) return false;
        if (min !== null || max !== null) {
          const fee = r.consultantFees;
          if (fee === null || fee === undefined || fee === "" || !Number.isFinite(Number(fee))) return false;
          if (min !== null && Number(fee) < min) return false;
          if (max !== null && Number(fee) > max) return false;
        }
        return true;
      });
    },
    [debouncedName, filters.country, filters.language, filters.state, filters.city, filters.minPrice, filters.maxPrice],
  );

  return { filters, setFilter, reset, options, active, applyFilters };
}
