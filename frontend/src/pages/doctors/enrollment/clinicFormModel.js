// The clinic listing form's state, and the payload sent to the server. Pure: the phone country list
// (code, dial, name) is passed in, so this runs under Node tests too.
import { Country } from "country-state-city";
import { countryAfterPhonePick, phoneAfterCountryPick } from "./phoneCountrySync.js";
import { hasPin, pinPayload } from "../../../components/clinicPin/pinModel.js";
import { CLINIC_SPECIALTIES } from "./clinicRules.js";

export const emptyClinicForm = () => ({
  clinicName: "", clinicType: "", serviceList: [], customSpecialty: "", website: "",
  contactPerson: "", email: "", phoneIso: "", phone: "",
  countryIso: "", state: "", city: "", zip: "", street: "", additionalInfo: "",
  latitude: null, longitude: null, pinRemoved: false,
});

const text = (value) => (value === undefined || value === null ? "" : String(value));
const same = (a, b) => text(a).trim().toLowerCase() === text(b).trim().toLowerCase();

// The country-code dropdown: one entry per country, by name.
export const phoneOptions = (list) =>
  list.filter((c) => /^\d{1,4}$/.test(String(c.dial)) && c.code).slice().sort((a, b) => a.name.localeCompare(b.name));
export const phoneOptionValue = (o) => `+${o.dial} ${o.code}`;

// The option for a dial code: the clinic's own country when it shares the code, then the US for +1.
export function phoneIsoFor(dialCode, countryIso, options) {
  const dial = text(dialCode).replace(/\D/g, "");
  if (!dial) return "";
  const matches = options.filter((o) => String(o.dial) === dial);
  return (matches.find((o) => o.code === countryIso) || matches.find((o) => o.code === "US") || matches[0])?.code || "";
}

export function payloadFromForm(form, options) {
  const option = options.find((o) => o.code === form.phoneIso);
  const serviceList = (form.serviceList || []).map((s) => text(s).trim()).filter(Boolean);
  return {
    clinicName: text(form.clinicName).trim(),
    clinicType: text(form.clinicType),
    serviceList,
    customSpecialty: serviceList.includes("Other") ? text(form.customSpecialty).trim() : "",
    website: text(form.website).trim(),
    contactPerson: text(form.contactPerson).trim(),
    email: text(form.email).trim(),
    phoneCode: option ? `+${option.dial}` : "",
    phone: text(form.phone).replace(/\D/g, ""),
    countryIso: text(form.countryIso),
    state: text(form.state),
    city: text(form.city).trim(),
    zip: text(form.zip).trim(),
    street: text(form.street).trim(),
    additionalInfo: text(form.additionalInfo).trim(),
    ...pinPayload(form),
  };
}

// A saved listing as form values. Older listings hold a country name, one address line, the services
// as text and the phone as typed: they are mapped as well as they can be, and the doctor corrects the rest.
export function formFromListing(listing, options) {
  const l = listing || {};
  const countryIso = text(l.countryIso)
    || Country.getAllCountries().find((c) => same(c.name, l.country) || same(c.isoCode, l.country))?.isoCode || "";
  let phoneIso = "";
  let phone = text(l.phone).replace(/\D/g, "");
  if (l.phoneCode) {
    phoneIso = phoneIsoFor(l.phoneCode, countryIso, options);
  } else if (/^\s*\+/.test(text(l.phone))) {
    // "+91 98200 11223": the longest dial code the number starts with.
    const digits = phone;
    const best = options.filter((o) => digits.startsWith(String(o.dial))).sort((a, b) => String(b.dial).length - String(a.dial).length)[0];
    if (best) {
      phoneIso = phoneIsoFor(best.dial, countryIso, options);
      phone = digits.slice(String(best.dial).length);
    }
  } else if (options.some((o) => o.code === countryIso)) {
    phoneIso = countryIso;
  }
  const rawServices = Array.isArray(l.serviceList) && l.serviceList.length
    ? l.serviceList.map(text)
    : text(l.services).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  const canonical = new Map(CLINIC_SPECIALTIES.map((s) => [s.toLowerCase(), s]));
  const serviceList = [];
  const legacyCustom = [];
  for (const item of rawServices) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const match = canonical.get(trimmed.toLowerCase());
    if (match) {
      if (!serviceList.includes(match)) serviceList.push(match);
    } else {
      legacyCustom.push(trimmed);
    }
  }
  const customSpecialty = text(l.customSpecialty).trim() || legacyCustom.join(", ");
  if (customSpecialty && !serviceList.includes("Other")) serviceList.push("Other");
  const structured = Boolean(l.street || l.countryIso);
  return {
    ...emptyClinicForm(),
    clinicName: text(l.clinicName),
    clinicType: text(l.clinicType),
    serviceList,
    customSpecialty,
    website: text(l.website),
    contactPerson: text(l.contactPerson),
    email: text(l.email),
    phoneIso,
    phone: phone.slice(0, 14),
    countryIso,
    state: text(l.state),
    city: text(l.city),
    zip: text(l.zip),
    street: structured ? text(l.street) : text(l.address).slice(0, 200),
    additionalInfo: text(l.additionalInfo),
    ...(hasPin(l) ? { latitude: l.latitude, longitude: l.longitude } : {}),
  };
}

// ── Country and phone code follow each other, whichever the doctor changes (see phoneCountrySync.js) ──
// Choosing a Country: the code of that country, when the picker has it.
export function countryAndCodeAfterCountryPick(form, countryIso, options) {
  const changes = { countryIso, state: "" };
  const { iso } = phoneAfterCountryPick(countryIso, form.phoneIso, options);
  if (iso) changes.phoneIso = iso;
  return changes;
}

// Choosing a code: the country of that code, when the Country list has it.
export function countryAndCodeAfterCodePick(form, phoneIso, countries) {
  const changes = { phoneIso };
  const { iso } = countryAfterPhonePick(phoneIso, form.countryIso, countries);
  if (iso) {
    changes.countryIso = iso;
    changes.state = "";
  }
  return changes;
}

// The visitor's own country, only into an empty Country and code: nothing saved or chosen is replaced.
// Returns the fields to set, or null.
export function defaultCountryAndCode(form, iso, countries, options, { countryByHand, phoneByHand }) {
  if (!iso || countryByHand || phoneByHand || form.countryIso || form.phoneIso || form.phone) return null;
  if (!countries.some((c) => c.isoCode === iso)) return null;
  const changes = { countryIso: iso };
  if (options.some((o) => o.code === iso)) changes.phoneIso = iso;
  return changes;
}
