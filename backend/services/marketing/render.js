// Builds ONE recipient's email from the campaign's sanitised HTML. Pure: no database, no network.
//   1. {{name}} / {{company}} are filled in (with the campaign's fallbacks). Values are HTML-escaped, and
//      URL-encoded inside href="..." so a name can never break out of a link.
//   2. The plain-text twin is made from that.
//   3. Links are rewritten through the tracking redirect (when `trackLink` is given), then the unsubscribe
//      footer and the 1x1 tracking image are added. Tracking is never announced in the mail.

const PLACEHOLDER_RE = /\{\{\s*([a-z_]+)\s*\}\}/gi;
const KNOWN_PLACEHOLDERS = ["name", "company"];
const MAX_TRACKED_LINKS = 50;

const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const unescapeHtml = (s) =>
  String(s ?? "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const valuesFor = (recipient, campaign) => ({
  name: (recipient?.name || "").trim() || (campaign?.fallbackName || "there"),
  company: (recipient?.company || "").trim() || (campaign?.fallbackCompany || ""),
});

function fillText(text, values) {
  return String(text ?? "").replace(PLACEHOLDER_RE, (match, key) => {
    const k = key.toLowerCase();
    return KNOWN_PLACEHOLDERS.includes(k) ? values[k] : match;
  });
}

function fillHtml(html, values) {
  // Inside href="..." first (URL-encoded), then everywhere else (HTML-escaped).
  const encoded = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, encodeURIComponent(v)]));
  const withLinks = String(html ?? "").replace(/(\shref=")([^"]*)(")/gi, (_m, a, value, c) => a + fillText(value, encoded) + c);
  const escaped = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, escapeHtml(v)]));
  return fillText(withLinks, escaped);
}

// The subject is plain text: no line breaks (header injection), trimmed, capped.
const cleanSubject = (subject, values) =>
  fillText(subject, values).replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);

// Names of {{...}} placeholders that are not supported (typos such as {{nmae}}).
function unknownPlaceholders(...texts) {
  const found = new Set();
  for (const text of texts) {
    for (const m of String(text ?? "").matchAll(PLACEHOLDER_RE)) {
      if (!KNOWN_PLACEHOLDERS.includes(m[1].toLowerCase())) found.add(m[1]);
    }
  }
  return [...found];
}

const usesPlaceholder = (...texts) =>
  texts.some((t) => [...String(t ?? "").matchAll(PLACEHOLDER_RE)].some((m) => KNOWN_PLACEHOLDERS.includes(m[1].toLowerCase())));

// Bullets and numbers for lists ("Write email" mails only: `lists: true`), so the plain-text part reads like the mail.
function listsToText(html) {
  return html
    .replace(/<ol\b[^>]*>([\s\S]*?)<\/ol\s*>/gi, (_m, inner) => {
      let n = 0;
      return `\n${inner.replace(/<li\b[^>]*>/gi, () => `\n${++n}. `).replace(/<\/li\s*>/gi, "")}\n`;
    })
    .replace(/<li\b[^>]*>/gi, "\n\u2022 ")
    .replace(/<\/li\s*>/gi, "")
    .replace(/<\/(ul|ol)\s*>/gi, "\n\n")
    .replace(/<\/(h[1-6])>/gi, "\n\n");
}

function htmlToText(html, { lists = false } = {}) {
  return unescapeHtml(
    (lists ? listsToText(String(html ?? "")) : String(html ?? ""))
      .replace(/<(head|style|script)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<a\b[^>]*\shref="(https?:[^"]*)"[^>]*>([\s\S]*?)<\/a\s*>/gi, (_m, href, label) => {
        const text = label.replace(/<[^>]+>/g, "").trim();
        const url = unescapeHtml(href);
        return text && text !== url ? `${text} (${url})` : url;
      })
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|tr|h[1-6]|li|table|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Rewrites http(s) links through the tracking redirect. `trackLink(originalUrl)` returns the tracking URL or null
// (leave the link alone). The same address twice in one mail is the same tracked link.
function rewriteLinks(html, trackLink) {
  if (!trackLink) return html;
  return html.replace(/<a\b([^>]*?)\shref="(https?:[^"]*)"/gi, (match, before, href) => {
    const original = unescapeHtml(href);
    if (original.length > 2048) return match;
    const tracked = trackLink(original);
    return tracked ? `<a${before} href="${escapeHtml(tracked)}"` : match;
  });
}

// Outlook for Windows ignores max-width: a 600px table (read only by Outlook, hidden from every other client by the
// conditional comment) keeps the whole mail, footer included, in a 600px column. Added last, around everything.
const MSO_OPEN = '<!--[if mso]><table role="presentation" width="600" align="left" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->';
const MSO_CLOSE = "<!--[if mso]></td></tr></table><![endif]-->";
function wrapForOutlook(html) {
  const open = /<body\b[^>]*>/i.exec(html);
  const end = html.toLowerCase().lastIndexOf("</body>");
  if (!open || end === -1 || end < open.index) return html;
  const at = open.index + open[0].length;
  return html.slice(0, at) + MSO_OPEN + html.slice(at, end) + MSO_CLOSE + html.slice(end);
}

function appendBeforeBodyEnd(html, fragment) {
  const i = html.toLowerCase().lastIndexOf("</body>");
  return i === -1 ? html + fragment : html.slice(0, i) + fragment + html.slice(i);
}

// `left`: "Write text" mails keep the footer in the same left-aligned 600px column as the text; designs keep it centered.
// The address is wrapped in a link-less <a> so Gmail does not turn "4 Peddlers Row #1091" into a blue underlined link.
function footerHtml({ address, unsubscribeUrl, left = false }) {
  const box = left ? "text-align:left;max-width:600px;padding:18px 16px 24px;" : "text-align:center;padding:14px 12px 22px;";
  return (
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#8a93a6;${box}">` +
    `<a style="color:inherit;text-decoration:none;pointer-events:none;">${escapeHtml(address)}</a><br>You received this email from Humancare Connect. ` +
    `<a href="${escapeHtml(unsubscribeUrl)}" style="color:#8a93a6;text-decoration:underline;">Unsubscribe</a></div>`
  );
}

const footerText = ({ address, unsubscribeUrl }) =>
  `\n\n--\n${address}\nYou received this email from Humancare Connect. Unsubscribe: ${unsubscribeUrl}`;

const pixelHtml = (url) =>
  `<img src="${escapeHtml(url)}" width="1" height="1" alt="" style="display:block;border:0;width:1px;height:1px;overflow:hidden">`;

// The image signature, like on the Email page: shown at most 420px wide (width/height attributes set), 6px below the
// content, no link. It is added AFTER links are rewritten, so click tracking can never touch it.
// `signature`: { url, width, height } with width/height already the display size.
//   layout "text": "Write text" mails: right under the text, in the same left-aligned 600px column.
//   layout "html": pasted / uploaded designs: in a centered 600px wrapper, left aligned inside it, so it lines up with
//                  the left edge of a typical centered 600px design. The design itself is not changed.
function signatureBlockHtml({ url, width, height }, { layout = "html" } = {}) {
  const img =
    `<img src="${escapeHtml(url)}" alt="Signature" width="${width}" height="${height}" border="0" ` +
    `style="display:block;width:${width}px;max-width:100%;height:auto;border:0">`;
  if (layout === "text") return `<div style="max-width:600px;padding:0 16px;"><div style="margin-top:6px">${img}</div></div>`;
  return (
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:0 12px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">' +
    `<tr><td align="left" style="padding-top:6px;">${img}</td></tr></table></td></tr></table>`
  );
}

// → { subject, html, text, bytes }
function renderMail({ campaign, recipient, footerAddress, unsubscribeUrl, trackLink = null, pixelUrl = "", signature = null }) {
  const values = valuesFor(recipient, campaign);
  const richMode = campaign.contentMode === "rich";
  // Both "Write email" and the legacy "Write text" mails use the left aligned 600px column.
  const textMode = campaign.contentMode === "text" || richMode;
  const filled = fillHtml(campaign.html, values);
  // "Write text" designs: the plain-text part is what was typed (placeholders filled), not a re-reading of the HTML.
  const body = campaign.contentMode === "text" && campaign.sourceText ? fillText(campaign.sourceText, values).trim() : htmlToText(filled, { lists: richMode });
  const text = body + footerText({ address: footerAddress, unsubscribeUrl });

  let html = rewriteLinks(filled, trackLink);
  if (signature) html = appendBeforeBodyEnd(html, signatureBlockHtml(signature, { layout: textMode ? "text" : "html" }));
  html = appendBeforeBodyEnd(html, footerHtml({ address: footerAddress, unsubscribeUrl, left: textMode }));
  if (pixelUrl) html = appendBeforeBodyEnd(html, pixelHtml(pixelUrl));
  if (richMode) html = wrapForOutlook(html);

  return { subject: cleanSubject(campaign.subject, values), html, text, bytes: Buffer.byteLength(html, "utf8") };
}

module.exports = {
  KNOWN_PLACEHOLDERS,
  MAX_TRACKED_LINKS,
  escapeHtml,
  unescapeHtml,
  valuesFor,
  fillText,
  fillHtml,
  cleanSubject,
  unknownPlaceholders,
  usesPlaceholder,
  htmlToText,
  wrapForOutlook,
  rewriteLinks,
  appendBeforeBodyEnd,
  signatureBlockHtml,
  renderMail,
};
