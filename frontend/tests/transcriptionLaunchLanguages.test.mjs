// The launch languages (English, Hindi, Spanish) and the "languages are a setting" rules of the frontend.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_LANGUAGES, LANGUAGE_LIST, setEnabledLanguages, getLanguage, languageForLocale, canTranscribeLanguage, voiceForLanguage, localeForLanguage,
} from "../src/features/translation/languages.js";
import { buildCandidateLocales, englishChoice, suggestSpeakLanguage } from "../src/features/translation/candidates.js";
import { normalizeServerConfig } from "../src/features/translation/featureFlag.js";

const LAUNCH = ["en", "hi", "es"];
const reset = () => setEnabledLanguages(null);

test("by default (no server list) every language Azure supports is available, as before", () => {
  reset();
  assert.equal(LANGUAGE_LIST.length, ALL_LANGUAGES.length);
  assert.ok(ALL_LANGUAGES.length > 50);
});

test("the server's list narrows the languages to exactly those, in any letter case, and the rest are unknown", () => {
  try {
    setEnabledLanguages(["EN", "hi", "es"]);
    assert.deepEqual(LANGUAGE_LIST.map((l) => l.code).sort(), ["en", "es", "hi"]);
    assert.equal(getLanguage("de"), null);
    assert.equal(languageForLocale("de-DE"), null);
    assert.equal(canTranscribeLanguage("de"), false);
    assert.equal(getLanguage("ES").code, "es");
    setEnabledLanguages([...LAUNCH, "de"]); // adding a language is configuration only
    assert.equal(getLanguage("de").code, "de");
    assert.ok(localeForLanguage("de") && voiceForLanguage("de"), "the table already has its speech locale and voice");
  } finally {
    reset();
  }
});

test("a list with no known language (a typo) leaves everything on instead of switching the feature off", () => {
  try {
    setEnabledLanguages(["xx", "yy"]);
    assert.equal(LANGUAGE_LIST.length, ALL_LANGUAGES.length);
    setEnabledLanguages("en,hi");
    assert.equal(LANGUAGE_LIST.length, ALL_LANGUAGES.length);
  } finally {
    reset();
  }
});

test("each launch language can be spoken (speech locale) and heard (neural voice)", () => {
  for (const code of LAUNCH) {
    const language = ALL_LANGUAGES.find((l) => l.code === code);
    assert.ok(language, code);
    assert.ok(language.locale, `${code} has a speech locale`);
    assert.ok(language.voice, `${code} has a voice`);
  }
});

test("the server's setting arrives in the config the app reads (valid codes only)", () => {
  assert.deepEqual(normalizeServerConfig({ enabled: true, languages: ["en", "hi", "es", "<x>", 5] }).languages, ["en", "hi", "es"]);
  assert.equal(normalizeServerConfig({ enabled: true }).languages, null);
  assert.equal(normalizeServerConfig({ enabled: true, languages: "en" }).languages, null);
});

test("detection candidates are short and only in languages that are switched on", () => {
  try {
    setEnabledLanguages(LAUNCH);
    const cases = [
      { browserLanguages: ["ta-IN", "de-DE", "en-GB"], profileCountry: "DE" },
      { browserLanguages: ["es-MX"], profileCountry: "MX" },
      { browserLanguages: ["hi-IN", "en-IN"], profileCountry: "IN" },
      { browserLanguages: [], profileCountry: "" },
      { browserLanguages: ["fr-FR"], profileCountry: "FR" },
    ];
    for (const c of cases) {
      const list = buildCandidateLocales(c);
      assert.ok(list.length >= 2 && list.length <= 3, `${JSON.stringify(c)} -> ${list}`);
      for (const locale of list) assert.ok(LAUNCH.includes(locale.split("-")[0]), `${locale} is one of the launch languages`);
      assert.equal(new Set(list.map((l) => l.split("-")[0])).size, list.length, "never two locales of one language");
    }
    assert.ok(buildCandidateLocales({ browserLanguages: ["es-MX"], profileCountry: "MX" }).includes("es-MX"), "the person's own Spanish stays exact");
    assert.equal(englishChoice({ browserLanguages: ["en-IN"], profileCountry: "" }).locale, "en-IN");
    // an India time zone makes English en-IN even when the browser says en-US and the profile has no country (a doctor)
    for (const timeZone of ["Asia/Kolkata", "Asia/Calcutta"]) {
      assert.equal(englishChoice({ browserLanguages: ["en-US"], profileCountry: "", timeZone }).locale, "en-IN");
    }
    assert.equal(englishChoice({ browserLanguages: ["en-US"], profileCountry: "", timeZone: "America/New_York" }).locale, "en-US");
    assert.equal(englishChoice({ browserLanguages: ["en-GB"], profileCountry: "", timeZone: "" }).locale, "en-GB");
    assert.ok(buildCandidateLocales({ browserLanguages: ["en-US"], profileCountry: "", timeZone: "Asia/Kolkata" }).includes("en-IN"));
  } finally {
    reset();
  }
});

test("the language preselected in 'Which language will you speak?' comes from the browser, else English", () => {
  const can = (c) => ["en", "hi", "es", "de"].includes(c);
  assert.equal(suggestSpeakLanguage(["hi-IN", "en-US"], can), "hi");
  assert.equal(suggestSpeakLanguage(["xx-YY", "es-MX"], can), "es", "the first one we can transcribe");
  assert.equal(suggestSpeakLanguage(["xx"], can), "en");
  assert.equal(suggestSpeakLanguage([], can), "en");
  assert.equal(suggestSpeakLanguage(undefined, can), "en");
});
