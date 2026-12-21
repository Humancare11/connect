// Small pure helpers for the shared rich-text editor (no React, so plain `node --test` can run them).

// True when the editor's HTML holds no text ("<p></p>", "<p><br></p>", only spaces). The server checks the same way.
export function isRichEmpty(html) {
  return !String(html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, " ")
    .replace(/\s+/g, "").length;
}

// What the link box accepts: https / http / mailto only.
//   "example.com/page" -> https://example.com/page,  "a@b.com" -> mailto:a@b.com,  anything else -> "".
export function normalizeLinkUrl(input) {
  const v = String(input ?? "").trim();
  if (!v || /\s/.test(v)) return "";
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(v);
  if (scheme) return /^(https?|mailto)$/i.test(scheme[1]) && v.length > scheme[0].length ? v : "";
  if (v.startsWith("//")) return "";
  if (/^[^@/?#]+@[^@/?#]+\.[a-z]{2,}$/i.test(v)) return `mailto:${v}`;
  return /^[^/?#]*\.[a-z]{2,}([/?#]|$)/i.test(v) || /^localhost/i.test(v) ? `https://${v}` : "";
}

const escapeText = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Plain text (an old draft or a prefilled body) -> editor HTML. Display only: blank lines start a new paragraph,
// single line breaks stay line breaks.
export function textToEditorHtml(source) {
  const text = String(source ?? "").replace(/\r\n?/g, "\n").trim();
  if (!text) return "";
  return text
    .split(/\n[ \t]*\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.split("\n").map((l) => escapeText(l.trim())).join("<br>")}</p>`)
    .join("");
}
