const sanitizeHtml = require("sanitize-html");

// "Write email" tab (contentMode "rich"): what the editor in the browser produced -> email-safe HTML. Pure (no database, no network).
//   1. A strict allowlist (sanitize-html): p, br, strong, em, u, a, ul, ol, li, h2, h3. Nothing else survives, whatever the
//      browser sent. Links keep only http(s) and mailto addresses. The only style kept is text-align: left | center | right.
//   2. Inline styles are added to every tag (Gmail and Outlook ignore or drop <style> rules), with explicit text and link
//      colours so the mail stays readable in dark mode.
//   3. The result is wrapped in the same 600px, left aligned column as the old "Write text" mails.
// The caller still runs the result through sanitizeEmailHtml (the same last gate as pasted HTML).
// {{name}} / {{company}} are left exactly as typed, also inside link addresses: renderMail fills them per recipient.

const MAX_SOURCE_HTML_CHARS = 200_000;
const FONT = "Arial,Helvetica,sans-serif";
const INK = "#16213e";
const LINK = "#2563eb";
const ALIGN_RE = /^(left|center|right)$/;
const SAFE_HREF_RE = /^(https?:\/\/|mailto:)[^\s]/i;

const TAG_STYLE = {
  p: `margin:0 0 14px 0;color:${INK};`,
  h2: `margin:0 0 12px 0;font-size:20px;line-height:1.3;font-weight:bold;color:${INK};`,
  h3: `margin:0 0 10px 0;font-size:17px;line-height:1.3;font-weight:bold;color:${INK};`,
  ul: `margin:0 0 14px 0;padding:0 0 0 24px;color:${INK};`,
  ol: `margin:0 0 14px 0;padding:0 0 0 24px;color:${INK};`,
  li: `margin:0 0 4px 0;color:${INK};`,
  a: `color:${LINK};text-decoration:underline;`,
};

// True when the editor HTML holds no text at all ("<p></p>", "<p><br></p>", "<p>&nbsp;</p>", only spaces ...).
function isRichEmpty(html) {
  return !String(html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;|&#xa0;| /gi, " ")
    .replace(/\s+/g, "")
    .length;
}

function strictClean(source) {
  return sanitizeHtml(String(source ?? ""), {
    allowedTags: ["p", "br", "strong", "em", "u", "a", "ul", "ol", "li", "h2", "h3"],
    allowedAttributes: { a: ["href"], p: ["style"], h2: ["style"], h3: ["style"] },
    allowedStyles: { "*": { "text-align": [ALIGN_RE] } },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      b: "strong",
      i: "em",
      h1: "h2",
      h4: "h3",
      h5: "h3",
      h6: "h3",
      // A link without a safe address loses its address here; addInlineStyles then leaves only its text.
      a: (tagName, attribs) => {
        const href = String(attribs.href || "").trim();
        return { tagName: "a", attribs: SAFE_HREF_RE.test(href) ? { href } : {} };
      },
    },
  });
}

const alignOf = (attrs) => {
  const m = /text-align\s*:\s*(left|center|right)/i.exec(attrs || "");
  return m ? m[1].toLowerCase() : "";
};

// Walks the already clean, well formed HTML of strictClean and writes it again with inline styles.
// The editor puts every list item's text in a <p>: inside <li> that <p> is dropped (paragraphs there become line breaks).
function addInlineStyles(clean) {
  const TOKEN = /<(\/?)(p|br|strong|em|u|a|ul|ol|li|h2|h3)\b([^>]*)>|([^<]+)/gi;
  const stack = [];
  const blocks = [];
  let current = "";
  const emit = (s) => {
    current += s;
  };
  const markContent = () => {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].tag === "li") {
        stack[i].content = true;
        break;
      }
    }
  };
  let m;
  while ((m = TOKEN.exec(clean))) {
    if (m[4] !== undefined) {
      if (m[4].trim()) markContent();
      emit(m[4]);
      continue;
    }
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    const attrs = m[3] || "";
    if (tag === "br") {
      if (!closing) {
        markContent();
        emit("<br>");
      }
      continue;
    }
    if (!closing) {
      const inLi = stack.some((s) => s.tag === "li");
      if (tag === "p" && inLi) {
        const li = [...stack].reverse().find((s) => s.tag === "li");
        if (li.content) emit("<br>");
        stack.push({ tag, silent: true });
        continue;
      }
      if (tag === "a" && !/\shref="[^"]+"/i.test(attrs)) {
        stack.push({ tag, silent: true });
        continue;
      }
      markContent();
      let style = TAG_STYLE[tag] || "";
      if ((tag === "ul" || tag === "ol") && inLi) style = style.replace("margin:0 0 14px 0;", "margin:4px 0 0 0;");
      const align = tag === "p" || tag === "h2" || tag === "h3" ? alignOf(attrs) : "";
      if (align) style += `text-align:${align};`;
      let out = `<${tag}`;
      if (tag === "a") {
        const href = /\shref="([^"]*)"/i.exec(attrs);
        out += ` href="${href ? href[1] : ""}" target="_blank"`;
      }
      if (style) out += ` style="${style}"`;
      emit(`${out}>`);
      stack.push({ tag, content: false });
    } else {
      // Close the nearest matching open tag.
      let i = stack.length - 1;
      while (i >= 0 && stack[i].tag !== tag) i--;
      if (i < 0) continue;
      const [entry] = stack.splice(i);
      if (!entry.silent) emit(`</${tag}>`);
      if (stack.length === 0) {
        // The editor keeps an empty paragraph after a list or heading: it would show nothing, so it is left out.
        if (!(tag === "p" && isRichEmpty(current) && !/<br/i.test(current))) blocks.push(current);
        current = "";
      }
    }
  }
  if (current.trim()) blocks.push(current);
  // The last block has no bottom margin, so the signature can sit 6px below it.
  if (blocks.length) blocks[blocks.length - 1] = blocks[blocks.length - 1].replace(/margin:0 0 \d+px 0;/, "margin:0;");
  return blocks.join("");
}

// Editor HTML -> the full mail body (still unsanitised by sanitizeEmailHtml). "" when there is no text.
function richToEmailHtml(fragment) {
  if (isRichEmpty(fragment)) return "";
  const styled = addInlineStyles(strictClean(fragment));
  if (isRichEmpty(styled)) return "";
  return (
    '<body style="margin:0;padding:0;background:#ffffff;">' +
    `<div style="max-width:600px;padding:16px 16px 0;font-family:${FONT};font-size:15px;line-height:1.6;color:${INK};text-align:left;">${styled}</div></body>`
  );
}

module.exports = { richToEmailHtml, strictClean, isRichEmpty, MAX_SOURCE_HTML_CHARS };
