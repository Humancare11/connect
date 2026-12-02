const test = require("node:test");
const assert = require("node:assert/strict");
const { getEnabledLanguages, getEnabledLanguageSet, DEFAULT_LANGUAGES } = require("../utils/speech/languages");
const { parseLangChanged, parseCaption, createCaptionHandlers } = require("../utils/speech/captionRelay");

test("the default list is the launch set: English, Hindi, Spanish", () => {
  assert.deepEqual(DEFAULT_LANGUAGES, ["en", "hi", "es"]);
  assert.deepEqual(getEnabledLanguages({}), ["en", "hi", "es"]);
  assert.deepEqual(getEnabledLanguages({ TRANSCRIPT_LANGUAGES: "  " }), ["en", "hi", "es"]);
});

test("TRANSCRIPT_LANGUAGES adds a language by configuration alone; junk and repeats are dropped; the Set is lower case", () => {
  assert.deepEqual(getEnabledLanguages({ TRANSCRIPT_LANGUAGES: "en, hi,es ,de,zh-Hans,DE,<script>,x" }), ["en", "hi", "es", "de", "zh-Hans"]);
  assert.deepEqual([...getEnabledLanguageSet({ TRANSCRIPT_LANGUAGES: "en,zh-Hans" })], ["en", "zh-hans"]);
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.deepEqual(getEnabledLanguages({ TRANSCRIPT_LANGUAGES: ";;;" }), ["en", "hi", "es"], "nothing usable: the default, not an empty feature");
  } finally {
    console.warn = warn;
  }
  assert.equal(getEnabledLanguages({ TRANSCRIPT_LANGUAGES: Array.from({ length: 80 }, (_, i) => `a${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(",") }).length <= 40, true);
});

const allowed = new Set(["en", "hi", "es"]);

test("lang-changed: only 'none' or a language that is switched on is relayed", () => {
  const ok = (lang) => parseLangChanged({ appointmentId: "a1", lang }, allowed).ok;
  assert.equal(ok("none"), true);
  for (const lang of ["en", "hi", "es", "ES"]) assert.equal(ok(lang), true, lang);
  for (const lang of ["de", "ta", "zh-Hans"]) assert.equal(ok(lang), false, lang);
  assert.equal(parseLangChanged({ appointmentId: "a1", lang: "de" }, null).ok, true, "no list given: no limit (older callers)");
});

test("caption: translations into a language that is not switched on are not relayed; the others are", () => {
  const out = parseCaption({ appointmentId: "a1", id: "c1", final: true, text: "How are you?", srcLang: "en-US", tr: { hi: "आप कैसे हैं?", es: "¿Cómo estás?", de: "Wie geht es dir?" } }, allowed);
  assert.equal(out.ok, true);
  assert.deepEqual(Object.keys(out.caption.tr).sort(), ["es", "hi"]);
  assert.deepEqual(Object.keys(parseCaption({ appointmentId: "a1", id: "c1", final: true, text: "x", tr: { de: "y" } }, null).caption.tr), ["de"]);
});

test("the handlers read the list on every message, so a changed setting needs no restart of the handlers", () => {
  const sent = [];
  let list = new Set(["en", "hi"]);
  const handlers = createCaptionHandlers({
    isEnabled: () => true, isInRoom: () => true, getSenderRole: () => "doctor", allowLang: () => true, allowCaption: () => true,
    relay: (s, a, event, payload) => sent.push([event, payload.lang]), reject: (s, event, code) => sent.push(["reject", event, code]),
    getLanguages: () => list,
  });
  handlers.onLangChanged({ id: "s" }, { appointmentId: "a1", lang: "es" });
  list = new Set(["en", "hi", "es"]);
  handlers.onLangChanged({ id: "s" }, { appointmentId: "a1", lang: "es" });
  assert.deepEqual(sent, [["reject", "lang-changed", "invalid_payload"], ["lang-changed", "es"]]);
});

test("the caption handler itself drops translations into a language that is not switched on", () => {
  const sent = [];
  const handlers = createCaptionHandlers({
    isEnabled: () => true, isInRoom: () => true, getSenderRole: () => "user", allowLang: () => true, allowCaption: () => true,
    relay: (s, a, event, payload) => sent.push([event, Object.keys(payload.tr)]), reject: () => sent.push(["rejected"]),
    getLanguages: () => new Set(["en", "hi", "es"]),
  });
  handlers.onCaption({ id: "s" }, { appointmentId: "a1", id: "c1", final: true, text: "hello", srcLang: "en-US", tr: { hi: "नमस्ते", de: "Hallo" } });
  assert.deepEqual(sent, [["caption", ["hi"]]]);
});
