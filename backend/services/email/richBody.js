const sanitizeHtml = require("sanitize-html");
const { EmailValidationError, MAX_BODY_LENGTH } = require("../../utils/emailValidation");

// The message body typed in the Email module's rich-text box. The browser's HTML is never trusted:
// it is cleaned here with a strict allowlist and given inline styles (Gmail and Outlook ignore
// <style> blocks), then the plain-text twin is made from the CLEANED html.

const INK = "#1f1f1f";
const LINK = "#1a56db";

const TAG_STYLE = {
  p: "margin:0 0 12px 0;",
  ul: "margin:0 0 12px 0;padding-left:24px;",
  ol: "margin:0 0 12px 0;padding-left:24px;",
  li: "margin:0 0 4px 0;",
};

const SAFE_HREF = /^(https?:\/\/|mailto:)\S/i;

const entities = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&#160;": " " };
const decode = (s) => String(s).replace(/&(?:amp|lt|gt|quot|#39|nbsp|#160);/g, (m) => entities[m]);
const escapeAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const asParagraph = () => ({ tagName: "p", attribs: { style: TAG_STYLE.p } });

const OPTIONS = {
  allowedTags: ["p", "br", "strong", "em", "u", "a", "ul", "ol", "li"],
  allowedAttributes: { a: ["href", "style"], p: ["style"], ul: ["style"], ol: ["style"], li: ["style"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    b: "strong",
    i: "em",
    // Block elements from Word / Gmail / the web become plain paragraphs. Every attribute they had
    // (style, class, id…) is dropped: only OUR style is ever put on an element.
    div: asParagraph, h1: asParagraph, h2: asParagraph, h3: asParagraph, h4: asParagraph, h5: asParagraph, h6: asParagraph,
    blockquote: asParagraph,
    p: asParagraph,
    ul: () => ({ tagName: "ul", attribs: { style: TAG_STYLE.ul } }),
    ol: () => ({ tagName: "ol", attribs: { style: TAG_STYLE.ol } }),
    li: () => ({ tagName: "li", attribs: { style: TAG_STYLE.li } }),
    a: (tag, attribs) => {
      const href = String(attribs.href || "").trim();
      // An unsafe or missing href leaves no href at all: the link text stays, the link does not.
      return { tagName: "a", attribs: { ...(SAFE_HREF.test(href) ? { href } : {}), style: `color:${LINK};text-decoration:underline;` } };
    },
  },
};

function cleanHtml(html) {
  let out = sanitizeHtml(String(html ?? ""), OPTIONS);
  // <a> without href → just its text (a link must never be a dead anchor).
  out = out.replace(/<a(?![^>]*\shref=)[^>]*>([\s\S]*?)<\/a>/g, "$1");
  // Drop empty paragraphs at the very end; the last block has no bottom margin.
  let prev;
  do {
    prev = out;
    out = out.replace(/<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>\s*$/, "");
  } while (out !== prev);
  const lastBlock = Math.max(out.lastIndexOf("<p "), out.lastIndexOf("<ul "), out.lastIndexOf("<ol "));
  if (lastBlock >= 0) out = out.slice(0, lastBlock) + out.slice(lastBlock).replace("margin:0 0 12px 0", "margin:0");
  return out.trim();
}

// Text of cleaned html, for emptiness checks.
function visibleText(html) {
  return decode(String(html).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

// Plain-text twin: paragraphs separated by a blank line, "• " bullets, "1." numbers,
// links as "text (address)" (just the address when the text IS the address).
function htmlToPlainText(html) {
  let text = String(html);
  text = text.replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, label) => {
    const url = decode(href);
    const shown = decode(label.replace(/<[^>]*>/g, "")).trim();
    if (!shown || shown === url || `mailto:${shown}` === url || shown === url.replace(/^mailto:/, "")) return url.replace(/^mailto:/, "");
    return `${shown} (${url.replace(/^mailto:/, "")})`;
  });
  text = text.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/g, (m, inner) => {
    let n = 0;
    return `\n\n${inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/g, (mm, li) => `${(n += 1)}. ${li}\n`)}\n\n`;
  });
  text = text.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/g, (m, inner) => `\n\n${inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/g, (mm, li) => `• ${li}\n`)}\n\n`);
  text = text.replace(/<br\s*\/?>/g, "\n").replace(/<\/p>/g, "\n\n").replace(/<[^>]*>/g, "");
  return decode(text).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// The raw browser HTML → { html (clean, styled), text (plain twin) }. Throws EmailValidationError
// when it is too long or holds no text.
function prepareRichBody(raw) {
  const source = String(raw ?? "");
  if (source.length > MAX_BODY_LENGTH) throw new EmailValidationError("Message is too long.");
  const html = cleanHtml(source);
  if (!visibleText(html)) throw new EmailValidationError("Message is required.");
  return { html, text: htmlToPlainText(html) };
}

// The html of a mail's text link addresses goes through `linkTracker(url)` (click tracking):
// only http(s) addresses are offered; mailto stays as written.
function trackRichLinks(html, linkTracker) {
  if (!linkTracker) return html;
  return html.replace(/<a ([^>]*?)href="([^"]*)"/g, (m, before, href) => {
    const original = decode(href);
    if (!/^https?:\/\//i.test(original) || original.length > 2048) return m;
    const tracked = linkTracker(original);
    return tracked ? `<a ${before}href="${escapeAttr(tracked)}"` : m;
  });
}

module.exports = { prepareRichBody, cleanHtml, htmlToPlainText, trackRichLinks, INK };
