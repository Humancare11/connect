import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Country } from "country-state-city";
import {
  DETECT_TIMEOUT_MS,
  FALLBACK_COUNTRY,
  VISITOR_COUNTRY_PATH,
  applyDetectedCountry,
  createCountryDefaultGuard,
  fetchVisitorCountry,
  isDialCodeOnly,
  pickDetectedCountry,
  visitorCountryUrl,
  withDetectedCountry,
} from "./visitorCountry.js";
import { SESSION_ACTIVITY_EVENT, dispatchSessionActivity } from "./session.js";

const read = (rel) => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

// The phone widget's real list (PhoneInputField.jsx is JSX, so its COUNTRIES array is read from the source).
const PHONE_COUNTRIES = (() => {
  const src = read("../components/PhoneInputField.jsx");
  const start = src.indexOf("export const COUNTRIES = [");
  const end = src.indexOf("\n];", start);
  return new Function(`return ${src.slice(start + "export const COUNTRIES = ".length, end + 2)};`)();
})();
// The Country dropdown's list (LocationSelects, via /api/locations/countries) is country-state-city's.
const countryName = (iso) => Country.getCountryByCode(iso)?.name || "";
const nameToIso = (name) => Country.getAllCountries().find((c) => c.name === name)?.isoCode || "";
const dialOf = (iso) => PHONE_COUNTRIES.find((c) => c.code === iso)?.dial;
const pick = (iso) => pickDetectedCountry(iso, { countryName, phoneCodes: PHONE_COUNTRIES });

// ── The lookup ───────────────────────────────────────────────────────────────

const okFetch = (calls, body) => async (url, init) => {
  calls.push({ url, init });
  return { ok: true, json: async () => body };
};

test("fallback is United States (+1), present in both lists", () => {
  assert.deepEqual({ ...FALLBACK_COUNTRY }, { name: "United States", iso: "US" });
  assert.equal(countryName("US"), "United States");
  assert.equal(dialOf("US"), "1");
  assert.equal(DETECT_TIMEOUT_MS, 2000);
});

test("the request: plain GET to our own /api/geo/country, no cookies", async () => {
  const calls = [];
  assert.equal(await fetchVisitorCountry({ fetchImpl: okFetch(calls, { country: "IN" }), base: "" }), "IN");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, VISITOR_COUNTRY_PATH);
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(visitorCountryUrl("https://api.example.com/"), `https://api.example.com${VISITOR_COUNTRY_PATH}`);
});

test("lower-case answers are normalised; empty, invalid and failed answers give null", async () => {
  assert.equal(await fetchVisitorCountry({ fetchImpl: okFetch([], { country: "ae" }), base: "" }), "AE");
  for (const fetchImpl of [
    okFetch([], { country: "" }),
    okFetch([], { country: "USA" }),
    okFetch([], {}),
    okFetch([], null),
    async () => ({ ok: false, status: 429, json: async () => ({ country: "IN" }) }),
    async () => ({ ok: true, json: async () => { throw new SyntaxError("bad"); } }),
    async () => { throw new TypeError("network"); },
    () => { throw new Error("sync throw"); },
    null,
  ]) {
    assert.equal(await fetchVisitorCountry({ fetchImpl, base: "" }), null);
  }
});

test("no answer within 2 seconds: null, the request is aborted, and a late answer is ignored", async () => {
  let fire = null;
  let delay = null;
  let release = null;
  let signal = null;
  const pending = fetchVisitorCountry({
    base: "",
    fetchImpl: (url, init) => {
      signal = init.signal;
      return new Promise((resolve) => { release = () => resolve({ ok: true, json: async () => ({ country: "IN" }) }); });
    },
    setTimeoutImpl: (fn, ms) => { fire = fn; delay = ms; return 1; },
    clearTimeoutImpl: () => {},
  });
  await Promise.resolve();
  assert.equal(delay, 2000);
  fire(); // 2 seconds pass
  release(); // the answer arrives afterwards
  assert.equal(await pending, null);
  assert.equal(signal.aborted, true);
});

test("never fires the session-activity event and writes no storage", async () => {
  const previousWindow = globalThis.window;
  const previousLocal = globalThis.localStorage;
  const previousSession = globalThis.sessionStorage;
  const writes = [];
  const store = (label) => ({
    getItem: () => null,
    setItem: (k) => writes.push(`${label}.${k}`),
    removeItem: (k) => writes.push(`${label}-remove.${k}`),
  });
  const target = new EventTarget();
  let activity = 0;
  target.addEventListener(SESSION_ACTIVITY_EVENT, () => { activity += 1; });
  globalThis.window = target;
  Object.defineProperty(globalThis, "localStorage", { value: store("local"), configurable: true, writable: true });
  Object.defineProperty(globalThis, "sessionStorage", { value: store("session"), configurable: true, writable: true });
  try {
    dispatchSessionActivity(); // control: the listener works
    assert.equal(activity, 1);
    assert.equal(await fetchVisitorCountry({ fetchImpl: okFetch([], { country: "GB" }), base: "" }), "GB");
    const guard = createCountryDefaultGuard();
    let form = { country: FALLBACK_COUNTRY.name, state: "", city: "", mobile: "" };
    applyDetectedCountry(guard, (u) => { form = u(form); }, pick("GB"));
    assert.equal(activity, 1, "no activity event");
    assert.deepEqual(writes, [], "nothing stored");
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    Object.defineProperty(globalThis, "localStorage", { value: previousLocal, configurable: true, writable: true });
    Object.defineProperty(globalThis, "sessionStorage", { value: previousSession, configurable: true, writable: true });
  }
});

test("the module imports nothing (not the api client, not the session helpers, no storage)", () => {
  const source = read("./visitorCountry.js");
  const code = source.replace(/^\s*\/\/.*$/gm, "");
  assert.deepEqual(source.split("\n").filter((l) => /^\s*import\s/.test(l)), []);
  assert.ok(!/localStorage|sessionStorage|document\.cookie|dispatchSessionActivity/.test(code));
});

// ── Both lists ───────────────────────────────────────────────────────────────

test("pickDetectedCountry: a country in both lists gives the dropdown name and the dial code", () => {
  assert.deepEqual(pick("IN"), { name: "India", iso: "IN", dial: "91" });
  assert.deepEqual(pick("us"), { name: "United States", iso: "US", dial: "1" });
  assert.deepEqual(pick("GB"), { name: "United Kingdom", iso: "GB", dial: "44" });
  assert.deepEqual(pick("AE"), { name: "United Arab Emirates", iso: "AE", dial: "971" });
});

test("pickDetectedCountry: not in both lists, or not a code -> null (the form keeps United States)", () => {
  assert.equal(pick("AQ"), null, "Antarctica: dropdown only, no phone code");
  assert.equal(pick("AC"), null, "Ascension Island: phone code only, not in the dropdown");
  for (const bad of ["", null, undefined, "ZZ", "USA", "1"]) assert.equal(pick(bad), null, String(bad));
  assert.equal(pickDetectedCountry("IN", {}), null, "no lists");
});

test("isDialCodeOnly", () => {
  assert.equal(isDialCodeOnly("+91", "91"), true);
  assert.equal(isDialCodeOnly("+1", "1"), true);
  assert.equal(isDialCodeOnly("+919876543210", "91"), false);
  assert.equal(isDialCodeOnly("", "91"), false);
  assert.equal(isDialCodeOnly("+91", ""), false);
});

test("withDetectedCountry clears state and city like a manual country change", () => {
  const next = withDetectedCountry({ country: "United States", state: "Texas", city: "Austin", mobile: "", name: "A" }, pick("IN"));
  assert.deepEqual(next, { country: "India", state: "", city: "", mobile: "", name: "A" });
});

// ── The two forms, as Login.jsx wires them ───────────────────────────────────
// A form (register or Google complete-profile) with its guard, its LocationSelects handler, and a stand-in for
// PhoneInputField: it follows forceCountryCode (the Country dropdown), reporting the new code via onCountryChange
// and then emitting "+<dial><local digits>" via onChange, exactly like the real widget's applyCountry().
function loginForm(initial) {
  let form = { ...initial };
  const guard = createCountryDefaultGuard();
  let widgetIso = nameToIso(form.country) || FALLBACK_COUNTRY.iso; // defaultCountry
  let local = "";

  const setForm = (update) => { form = typeof update === "function" ? update(form) : update; sync(); };
  // Login.jsx handlers
  const onLocationChange = (next) => { guard.markTouched(); setForm((p) => ({ ...p, ...next })); };
  const onPhoneChange = (ph, meta) => { const mobile = guard.mobileChanged(ph, meta?.dial); setForm((p) => ({ ...p, mobile })); };
  const onCountryChange = ({ code }) => {
    guard.phoneCountryChanged(code);
    const name = countryName(code);
    if (!name) return;
    setForm((p) => (p.country === name ? p : { ...p, country: name, state: "", city: "" }));
  };
  // PhoneInputField
  const emit = (iso) => onPhoneChange(`+${dialOf(iso)}${local}`, { dial: dialOf(iso) });
  function sync() {
    const forced = nameToIso(form.country);
    if (!forced || forced === widgetIso) return;
    widgetIso = forced;
    onCountryChange({ code: forced });
    emit(forced);
  }

  return {
    get form() { return form; },
    get phoneCode() { return widgetIso; },
    get phoneDial() { return dialOf(widgetIso); },
    guard,
    setForm,
    detected: (iso) => applyDetectedCountry(guard, setForm, pick(iso)),
    userPicksCountry: (name) => onLocationChange({ country: name, state: "", city: "" }),
    userPicksState: (state) => onLocationChange({ state, city: "" }),
    userTypesCity: (city) => onLocationChange({ city }),
    userPicksPhoneCode: (iso) => { widgetIso = iso; onCountryChange({ code: iso }); emit(iso); },
    userTypesMobile: (digits) => { local = digits; emit(widgetIso); },
  };
}

const REGISTER_START = { name: "", email: "", mobile: "", password: "", country: FALLBACK_COUNTRY.name, state: "", city: "", terms: false, privacyConsent: false, hipaaConsent: false };
const GOOGLE_START = { mobile: "", country: FALLBACK_COUNTRY.name, state: "", city: "", terms: false, privacyConsent: false, hipaaConsent: false };
const bothForms = () => ({ register: loginForm(REGISTER_START), google: loginForm(GOOGLE_START) });
// What Login.jsx's effect does with the one answer of the page load.
const answer = (forms, iso) => {
  const detected = pick(iso);
  if (!detected) return;
  applyDetectedCountry(forms.register.guard, forms.register.setForm, detected);
  applyDetectedCountry(forms.google.guard, forms.google.setForm, detected);
};

test("US fallback: both forms start on United States and +1", () => {
  const f = bothForms();
  for (const form of [f.register, f.google]) {
    assert.equal(form.form.country, "United States");
    assert.equal(form.phoneCode, "US");
    assert.equal(form.phoneDial, "1");
    assert.equal(form.form.mobile, "");
  }
});

test("US fallback: detection failing, timing out or not in both lists keeps United States +1 on both forms", () => {
  for (const iso of [null, "", "AQ", "AC", "ZZ"]) {
    const f = bothForms();
    answer(f, iso);
    for (const form of [f.register, f.google]) {
      assert.equal(form.form.country, "United States", String(iso));
      assert.equal(form.phoneCode, "US");
      assert.equal(form.form.mobile, "");
    }
  }
});

test("detection IN switches both forms to India / +91, and the bare '+91' echo is cleared to ''", () => {
  const f = bothForms();
  answer(f, "IN");
  for (const form of [f.register, f.google]) {
    assert.equal(form.form.country, "India");
    assert.equal(form.form.state, "");
    assert.equal(form.form.city, "");
    assert.equal(form.phoneCode, "IN");
    assert.equal(form.phoneDial, "91");
    assert.equal(form.form.mobile, "", "not '+91'");
    assert.equal(form.guard.isTouched(), false, "our own update is not the user touching anything");
  }
});

test("detection switches both forms for other countries too (UAE +971, UK +44)", () => {
  for (const [iso, name, dial] of [["AE", "United Arab Emirates", "971"], ["GB", "United Kingdom", "44"]]) {
    const f = bothForms();
    answer(f, iso);
    for (const form of [f.register, f.google]) {
      assert.equal(form.form.country, name);
      assert.equal(form.phoneDial, dial);
      assert.equal(form.form.mobile, "");
    }
  }
});

test("detection US: nothing changes (already United States)", () => {
  const f = bothForms();
  answer(f, "US");
  assert.equal(f.register.form.country, "United States");
  assert.equal(f.register.phoneCode, "US");
  assert.equal(f.register.form.mobile, "");
});

test("never overwrites the user's choice: country, state, city, phone code or mobile touched first", () => {
  const cases = [
    ["country", (form) => form.userPicksCountry("Canada"), { country: "Canada", phone: "CA" }],
    ["state", (form) => form.userPicksState("Texas"), { country: "United States", phone: "US" }],
    ["city", (form) => form.userTypesCity("Austin"), { country: "United States", phone: "US" }],
    ["phone code", (form) => form.userPicksPhoneCode("GB"), { country: "United Kingdom", phone: "GB" }],
    ["mobile", (form) => form.userTypesMobile("2025550123"), { country: "United States", phone: "US", mobile: "+12025550123" }],
    ["country picked = the default", (form) => form.userPicksCountry("United States"), { country: "United States", phone: "US" }],
  ];
  for (const [label, touch, expected] of cases) {
    const f = bothForms();
    touch(f.register);
    touch(f.google);
    answer(f, "IN");
    for (const form of [f.register, f.google]) {
      assert.equal(form.form.country, expected.country, label);
      assert.equal(form.phoneCode, expected.phone, label);
      if (expected.mobile) assert.equal(form.form.mobile, expected.mobile, label);
    }
  }
});

test("each form is guarded on its own: touching the register form does not stop the Google form switching", () => {
  const f = bothForms();
  f.register.userPicksCountry("Canada");
  answer(f, "IN");
  assert.equal(f.register.form.country, "Canada");
  assert.equal(f.google.form.country, "India");
  assert.equal(f.google.phoneDial, "91");
});

test("after the detected update the user is in full control again", () => {
  const f = bothForms();
  answer(f, "IN");
  const form = f.register;
  form.userTypesMobile("9876543210");
  assert.equal(form.form.mobile, "+919876543210", "typed digits are kept");
  assert.equal(form.guard.isTouched(), true);
  form.userPicksCountry("United Kingdom"); // the widget follows, keeping the digits, as today
  assert.equal(form.phoneCode, "GB");
  assert.equal(form.form.mobile, "+449876543210");
  answer(f, "IN"); // a second answer (never happens in one page load) still cannot overwrite
  assert.equal(form.form.country, "United Kingdom");
});

test("a manual country change still leaves '+<dial>' in mobile exactly as before (only our own echo is cleared)", () => {
  const f = bothForms();
  f.register.userPicksCountry("India");
  assert.equal(f.register.form.mobile, "+91");
});

// ── Login.jsx wiring (source checks; Login.jsx itself is not run under Node) ─────

test("Login.jsx: both forms start on the US fallback and are wired to their own guard", () => {
  const src = read("../pages/Login.jsx");
  assert.ok(!/country:\s*"India"/.test(src), "no India default left");
  assert.ok(!/defaultCountry="IN"/.test(src), "no +91 default left");
  assert.equal((src.match(/country: FALLBACK_COUNTRY\.name,/g) || []).length, 2, "register + Google start on United States");
  for (const [guard, formVar] of [["registerCountryGuard", "registerForm"], ["googleCountryGuard", "googleProfile"]]) {
    assert.ok(src.includes(`${guard}.mobileChanged(ph, meta?.dial)`), `${guard}: mobile`);
    assert.ok(src.includes(`${guard}.phoneCountryChanged(code)`), `${guard}: phone code`);
    assert.ok(src.includes(`${guard}.markTouched()`), `${guard}: location`);
    assert.ok(src.includes(`applyDetectedCountry(${guard},`), `${guard}: detection applied`);
    assert.ok(
      src.includes(`defaultCountry={countryNameToIso(${formVar}.country) || FALLBACK_COUNTRY.iso}`),
      `${formVar}: phone widget starts on the form's country, US fallback`,
    );
  }
  assert.equal((src.match(/onChange=\{onRegisterLocationChange\}/g) || []).length, 2);
  assert.equal((src.match(/onChange=\{onGoogleLocationChange\}/g) || []).length, 2);
  assert.equal((src.match(/fetchVisitorCountry\(/g) || []).length, 1, "asked once per page load");
});
