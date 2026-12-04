// Default Country + phone code on the register and Google complete-profile forms (Login.jsx).
//
// Both forms start on United States (+1). Once per Login page load the page asks our own server which country the
// visitor's IP is in (GET /api/geo/country: offline GeoIP, nothing stored). If the answer arrives within 2 seconds, is a
// country in BOTH the Country dropdown and the phone-code list, and the user has not touched country, state, city,
// phone code or mobile on that form, the form switches to it. Anything else keeps United States.
//
// Plain fetch, NOT the shared api client (../api.js): that client fires the session-activity event on every request,
// and an automatic lookup is not the user doing anything. No cookies are sent, and nothing is written to localStorage,
// sessionStorage or anywhere else: the answer lives only in the page's memory.

export const VISITOR_COUNTRY_PATH = "/api/geo/country";
export const DETECT_TIMEOUT_MS = 2000;
export const FALLBACK_COUNTRY = Object.freeze({ name: "United States", iso: "US" });

// Replaced by Vite at build time; undefined under Node (tests), where the base is "".
const API_BASE = (import.meta.env && import.meta.env.VITE_API_URL) || "";

const ISO_RE = /^[A-Z]{2}$/;

export function visitorCountryUrl(base = API_BASE) {
  return `${String(base || "").replace(/\/+$/, "")}${VISITOR_COUNTRY_PATH}`;
}

// One lookup. Resolves to an ISO2 code, or null on failure, an empty answer or no answer within timeoutMs
// (a late answer is ignored even if the request itself is never aborted). Never rejects.
export function fetchVisitorCountry({
  fetchImpl = globalThis.fetch,
  timeoutMs = DETECT_TIMEOUT_MS,
  base,
  setTimeoutImpl = (fn, ms) => setTimeout(fn, ms),
  clearTimeoutImpl = (id) => clearTimeout(id),
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeoutImpl(timer);
      resolve(value);
    };
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeoutImpl(() => {
      try { controller?.abort(); } catch { /* ignore */ }
      finish(null);
    }, timeoutMs);

    if (typeof fetchImpl !== "function") {
      finish(null);
      return;
    }
    Promise.resolve()
      .then(() => fetchImpl(visitorCountryUrl(base), {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "omit",
        ...(controller ? { signal: controller.signal } : {}),
      }))
      .then((res) => (res && res.ok ? res.json() : null))
      .then((body) => {
        const iso = String(body?.country || "").trim().toUpperCase();
        finish(ISO_RE.test(iso) ? iso : null);
      })
      .catch(() => finish(null));
  });
}

// The detected country as the forms use it, or null when it is not in both lists (the form then keeps United States).
//   countryName(iso) -> the Country dropdown's name for that code, "" when absent
//   phoneCodes       -> the phone widget's list ([{ code, dial }])
export function pickDetectedCountry(iso, { countryName, phoneCodes = [] } = {}) {
  const code = String(iso || "").trim().toUpperCase();
  if (!ISO_RE.test(code) || typeof countryName !== "function") return null;
  const name = countryName(code) || "";
  const phone = phoneCodes.find((c) => c && c.code === code);
  if (!name || !phone) return null;
  return { name, iso: code, dial: String(phone.dial) };
}

// True when the mobile value is nothing but a dial code, e.g. "+91" or "+1".
export function isDialCodeOnly(mobile, dial) {
  const d = String(dial || "").replace(/\D/g, "");
  return Boolean(d) && String(mobile || "").trim() === `+${d}`;
}

// The form with the detected country applied: state and city cleared, as a manual country change does.
export function withDetectedCountry(form, detected) {
  return { ...form, country: detected.name, state: "", city: "" };
}

// Switch one form to the detected country through its state setter, unless the user has touched its location/phone
// fields or it is already on that country.
export function applyDetectedCountry(guard, setForm, detected) {
  setForm((p) => {
    if (!guard.shouldApply(detected, p.country)) return p;
    guard.applied(detected);
    return withDetectedCountry(p, detected);
  });
}

// Per form: has the user touched country, state, city, phone code or mobile? And which phone-widget events are only the
// echo of our own detected update (the widget follows the Country dropdown and reports the new code, then emits "+<dial>")?
export function createCountryDefaultGuard() {
  let touched = false;
  let pending = null; // { iso, dial } of our last detected update, until the widget's echo has been seen

  return {
    isTouched: () => touched,
    markTouched() {
      touched = true;
      pending = null;
    },
    // Apply only while untouched and when the form is not already on that country.
    shouldApply(detected, currentCountry) {
      return Boolean(detected) && !touched && currentCountry !== detected.name;
    },
    applied(detected) {
      pending = { iso: detected.iso, dial: detected.dial };
    },
    // The phone widget reported a country code. Ours -> "ours"; anything else is the user picking one -> "user".
    phoneCountryChanged(code) {
      if (pending && String(code || "").toUpperCase() === pending.iso) return "ours";
      this.markTouched();
      return "user";
    },
    // The phone widget emitted a mobile value. Returns the value to store: our echo of a bare dial code becomes "",
    // anything else is the user typing (touched) and is kept as is.
    mobileChanged(value, dial) {
      if (pending && isDialCodeOnly(value, pending.dial) && (!dial || String(dial) === pending.dial)) {
        pending = null;
        return "";
      }
      this.markTouched();
      return value;
    },
  };
}
