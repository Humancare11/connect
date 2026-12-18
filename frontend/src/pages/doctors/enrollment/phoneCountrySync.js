// The phone code picker and the Country dropdown follow each other when the doctor changes either one.
// Both work on ISO 3166 codes ("AL", "AR"), never on dial codes: +1, +7 and +44 are shared by several
// countries, so a dial code cannot say which country was meant.
//
// Pure, so it runs under Node tests. Call it only from a change handler for a choice the doctor made:
// never on load, so saved data is left as it is.
//
// Each function answers { iso, notInList }:
//   iso        the code to set on the other field, or null to leave it alone
//   notInList  true when the chosen country is missing from the other field's list (nothing is changed)

const clean = (value) => String(value ?? "").trim().toUpperCase();

// The doctor picked a code in the phone picker: the Country to show.
// `countries`: the Country dropdown's list ({ isoCode }). `currentCountry`: the Country now selected.
export function countryAfterPhonePick(phoneIso, currentCountry, countries) {
  const iso = clean(phoneIso);
  if (!iso) return { iso: null, notInList: false };
  if (!countries.some((c) => clean(c.isoCode) === iso)) return { iso: null, notInList: true };
  return { iso: clean(currentCountry) === iso ? null : iso, notInList: false };
}

// The doctor picked a Country: the phone code to show.
// `phoneCodes`: the picker's list ({ code }). `currentPhoneIso`: the code now selected.
export function phoneAfterCountryPick(countryIso, currentPhoneIso, phoneCodes) {
  const iso = clean(countryIso);
  if (!iso) return { iso: null, notInList: false };
  if (!phoneCodes.some((c) => clean(c.code) === iso)) return { iso: null, notInList: true };
  return { iso: clean(currentPhoneIso) === iso ? null : iso, notInList: false };
}
