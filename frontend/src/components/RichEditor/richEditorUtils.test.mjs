import { test } from "node:test";
import assert from "node:assert/strict";
import { isRichEmpty, normalizeLinkUrl, textToEditorHtml } from "./richEditorUtils.js";

test("isRichEmpty: empty paragraphs and spaces are empty", () => {
  for (const h of ["", "<p></p>", "<p><br></p>", "<p>&nbsp;</p>", "<p> </p><p></p>", null]) assert.equal(isRichEmpty(h), true, String(h));
  assert.equal(isRichEmpty("<p>a</p>"), false);
});

test("normalizeLinkUrl: http, https, mailto only; bare domain -> https; email -> mailto", () => {
  assert.equal(normalizeLinkUrl("example.com/a"), "https://example.com/a");
  assert.equal(normalizeLinkUrl("http://a.com"), "http://a.com");
  assert.equal(normalizeLinkUrl("a@b.com"), "mailto:a@b.com");
  assert.equal(normalizeLinkUrl("mailto:a@b.com"), "mailto:a@b.com");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "tel:123", "//evil.com", "ftp://x.com", "two words.com", "", "nodot"]) {
    assert.equal(normalizeLinkUrl(bad), "", bad);
  }
});

test("textToEditorHtml: old plain text opens as escaped paragraphs", () => {
  assert.equal(textToEditorHtml("Hi <b>\nline two\n\nNext"), "<p>Hi &lt;b&gt;<br>line two</p><p>Next</p>");
  assert.equal(textToEditorHtml("  "), "");
});
