# Email module: rich-text message box

Admin → Email → Compose ("New Message") and the inline reply box use one shared editor
(`frontend/src/components/RichEditor/`, Tiptap, loaded lazily).

- Toolbar: Bold, Italic, Underline, Link (add / edit / remove; http, https, mailto only; a bare domain becomes
  `https://`, an address becomes `mailto:`), bullet and numbered lists, Clear formatting, Undo, Redo.
- Pasted content from Word / Gmail / the web keeps bold, italic, underline, links and lists. Fonts, colours,
  classes and headings are dropped.
- The browser sends `bodyHtml` (and the plain `body` only as a fallback for an older server).
  `POST /send` and `POST /messages/:id/reply` clean `bodyHtml` on the server (`services/email/richBody.js`):
  allowlist p, br, strong, em, u, a, ul, ol, li; `href` only; http / https / mailto; every element gets inline
  styles with explicit text (#1f1f1f) and link (#1a56db) colours. An empty body (`<p></p>`, `<p><br></p>`) is refused.
- The mail is multipart/alternative: the cleaned HTML plus a plain-text twin made from it (bullets "• ", numbers
  "1.", links as "text (address)"). "Add my signature", the company footer, open tracking and click tracking work
  as before (http/https links of the rich body are tracked, mailto is not).
- The dashboard still stores and shows the plain-text copy of a sent mail. Old mails are unchanged; a client that
  sends only `body` still sends plain text exactly as before.
- There is no forward action in this module, and no saved drafts, so there is nothing to convert.
