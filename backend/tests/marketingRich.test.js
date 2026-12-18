const { test, describe } = require("node:test");
const assert = require("node:assert/strict");

const { richToEmailHtml, strictClean, isRichEmpty } = require("../services/marketing/richHtml");
const { sanitizeEmailHtml } = require("../services/marketing/sanitizer");
const render = require("../services/marketing/render");

// Editor HTML -> the same two steps the save does: richToEmailHtml, then the final sanitizeEmailHtml pass.
const saved = (fragment) => sanitizeEmailHtml(richToEmailHtml(fragment)).html;
const mail = (fragment, extra = {}, recipient = { name: "Priya", company: "Acme" }) =>
  render.renderMail({
    campaign: { subject: "Hi", contentMode: "rich", html: saved(fragment), fallbackName: "there", fallbackCompany: "", ...extra },
    recipient,
    footerAddress: "Addr 1",
    unsubscribeUrl: "https://h.example/api/u/T",
  });

describe("Write email: allowlist", () => {
  test("keeps bold, italic, underline, links, lists and H2/H3", () => {
    const html = saved(
      '<h2>Title</h2><h3>Sub</h3><p>A <strong>bold</strong>, <em>italic</em> and <u>underlined</u> <a href="https://example.com/x?a=1&amp;b=2">link</a></p>' +
        "<ul><li><p>one</p></li><li><p>two</p></li></ul><ol><li><p>first</p></li></ol>"
    );
    for (const re of [/<h2 /, /<h3 /, /<strong>bold<\/strong>/, /<em>italic<\/em>/, /<u>underlined<\/u>/, /<ul /, /<ol /, /<li [^>]*>one<\/li>/, /<li [^>]*>first<\/li>/]) {
      assert.match(html, re);
    }
    assert.match(html, /<a href="https:\/\/example\.com\/x\?a=1&amp;b=2" target="_blank" style="[^"]*color:#2563eb[^"]*" rel="noopener noreferrer">link<\/a>/);
    assert.doesNotMatch(html, /<li[^>]*><p/); // the editor's <p> inside a list item is gone
  });

  test("everything outside the allowlist is dropped; the text stays", () => {
    const html = saved(
      '<p onclick="x()">a<script>alert(1)</script><img src=x onerror=alert(1)><iframe src="https://e.example"></iframe><style>p{color:red}</style></p>' +
        '<blockquote>q</blockquote><table><tr><td>t</td></tr></table><h1>One</h1><p><span style="color:red">s</span> <font face="x">f</font> <b>b</b> <i>i</i></p>'
    );
    assert.doesNotMatch(html, /<script|onclick|onerror|<img|<iframe|<table|<blockquote|<font|<span|color:red/i);
    assert.match(html, /<h2 [^>]*>One<\/h2>/); // h1 becomes h2: there is no H1
    assert.match(html, /<strong>b<\/strong> <em>i<\/em>/);
    assert.match(html, /qt/); // the text of dropped tags stays
  });

  test("links: only http, https and mailto; anything else is just its text", () => {
    const html = saved(
      '<p><a href="javascript:alert(1)">js</a> <a href="JaVaScRiPt:alert(1)">js2</a> <a href="data:text/html;base64,AAAA">d</a> <a href="//evil.example">pr</a> <a href="/relative">rel</a> <a href="tel:+1">tel</a> ' +
        '<a href="mailto:a@b.example">mail</a> <a href="https://ok.example">ok</a> <a>none</a></p>'
    );
    assert.doesNotMatch(html, /javascript|data:|evil\.example|"\/relative"|tel:/i);
    assert.match(html, /href="mailto:a@b\.example"/);
    assert.match(html, /href="https:\/\/ok\.example"/);
    assert.match(html, /js js2 d pr rel tel /);
    assert.match(html, / none/);
    assert.equal((html.match(/<a /g) || []).length, 2);
  });

  test("text-align: only left, center and right; anything else in style is removed", () => {
    const html = saved(
      '<p style="text-align:center">c</p><p style="text-align: right; color:red; background:url(javascript:x)">r</p><p style="text-align:justify">j</p>' +
        '<h2 style="text-align:left;position:fixed">h</h2><p style="text-align:center;expression(alert(1))">e</p>'
    );
    assert.match(html, /<p [^>]*text-align:center;?"[^>]*>c</);
    assert.match(html, /<p [^>]*text-align:right;?"[^>]*>r</);
    assert.match(html, /<h2 [^>]*text-align:left;?"[^>]*>h</);
    assert.doesNotMatch(html, /justify|position|expression|color:red|url\(/i);
  });

  test("inline styles added by the server survive the final sanitizeEmailHtml pass, with explicit text and link colours", () => {
    const html = saved("<p>Hi</p><ul><li><p>x</p></li></ul><p>Bye <a href=\"https://a.example\">a</a></p>");
    assert.match(html, /<p style="margin:0 0 14px 0;color:#16213e;?">Hi<\/p>/);
    assert.match(html, /<ul style="margin:0 0 14px 0;padding:0 0 0 24px;color:#16213e;?">/);
    assert.match(html, /<li style="margin:0 0 4px 0;color:#16213e;?">x<\/li>/);
    assert.match(html, /<a href="https:\/\/a\.example" target="_blank" style="color:#2563eb;text-decoration:underline;?"/);
    assert.match(html, /<body style="margin:0;padding:0;background:#ffffff;?">/);
    assert.match(html, /max-width:600px;/);
    assert.match(html, /color:#16213e;text-align:left;?"/);
    // the last block has no bottom margin, so the signature sits right below it
    assert.match(html, /<p style="margin:0;color:#16213e;?">Bye /);
  });

  test("paragraphs inside a list item become line breaks; nested lists stay nested", () => {
    const html = saved("<ul><li><p>a</p><p>b</p><ul><li><p>c</p></li></ul></li></ul>");
    assert.match(html, /<li [^>]*>a<br ?\/?>b<ul [^>]*><li [^>]*>c<\/li><\/ul><\/li>/);
  });
});

describe("Write email: editor leftovers", () => {
  test("the editor's trailing empty paragraph is dropped, so the last real block has no bottom margin", () => {
    const html = saved("<ul><li><p>a</p></li></ul><h2>T</h2><p></p><p></p>");
    assert.doesNotMatch(html, /<p [^>]*><\/p>/);
    assert.match(html, /<h2 style="margin:0;/);
  });
});

describe("Write email: placeholders", () => {
  test("{{name}} / {{company}} in text and in a link address survive editor -> save -> sanitize -> renderMail", () => {
    const fragment = '<p>Hello {{name}} from {{company}}, <a href="https://site.example/?n={{name}}&amp;c={{ company }}">open</a></p>';
    const stored = strictClean(fragment);
    assert.match(stored, /href="https:\/\/site\.example\/\?n=\{\{name\}\}&amp;c=\{\{ company \}\}"/);
    assert.match(saved(fragment), /href="https:\/\/site\.example\/\?n=\{\{name\}\}&amp;c=\{\{ company \}\}"/);

    const m = mail(fragment, {}, { name: 'Priya "P" <x>', company: "A&B" });
    assert.match(m.html, /Hello Priya &quot;P&quot; &lt;x&gt; from A&amp;B,/);
    assert.match(m.html, /href="https:\/\/site\.example\/\?n=Priya%20%22P%22%20%3Cx%3E&amp;c=A%26B"/);
    assert.doesNotMatch(m.html, /<x>/);

    const anon = mail(fragment, {}, { name: "", company: "" });
    assert.match(anon.html, /Hello there from ,/);
    assert.match(anon.html, /\?n=there&amp;c="/);
  });

  test("an address that is only a placeholder is not a link", () => {
    assert.doesNotMatch(saved('<p><a href="{{name}}">x</a></p>'), /<a /);
  });
});

describe("Write email: empty content", () => {
  test("isRichEmpty: tags, spaces, nbsp and line breaks only", () => {
    for (const v of ["", "<p></p>", "<p><br></p>", "<p>&nbsp;</p><p> </p>", " \n ", "<p> </p>", "<ul><li><p></p></li></ul>", null, undefined]) assert.equal(isRichEmpty(v), true, String(v));
    for (const v of ["<p>a</p>", "x", "<p><strong>.</strong></p>"]) assert.equal(isRichEmpty(v), false, v);
  });

  test("an empty editor gives no HTML at all (so the draft cannot be sent); text inside only a dropped tag is empty too", () => {
    assert.equal(richToEmailHtml("<p></p>"), "");
    assert.equal(richToEmailHtml("<p><br></p>"), "");
    assert.equal(richToEmailHtml("<script>alert(1)</script><p></p>"), "");
    assert.equal(richToEmailHtml("<img src=x><iframe></iframe>"), "");
  });
});

describe("Write email: the mail that goes out", () => {
  const fragment = '<h2>News</h2><p>Hello <strong>{{name}}</strong>, see <a href="https://example.com/a">this</a> or <a href="mailto:hi@example.com">mail us</a>.</p><ul><li><p>one</p></li><li><p>two</p></li></ul><ol><li><p>first</p></li><li><p>second</p></li></ol>';

  test("plain-text part: bullets, numbers, link as label (url), the unsubscribe line", () => {
    const m = mail(fragment);
    assert.match(m.text, /News/);
    assert.match(m.text, /Hello Priya, see this \(https:\/\/example\.com\/a\) or mail us\./);
    assert.match(m.text, /\n• one\n• two\n/);
    assert.match(m.text, /\n1\. first\n2\. second\n/);
    assert.match(m.text, /Unsubscribe: https:\/\/h\.example\/api\/u\/T/);
    assert.doesNotMatch(m.text, /<|style=/);
  });

  test("click tracking rewrites http(s) links only; mailto stays; footer is in the left aligned column", () => {
    const m = render.renderMail({
      campaign: { subject: "Hi", contentMode: "rich", html: saved(fragment), fallbackName: "there", fallbackCompany: "" },
      recipient: { name: "Priya", company: "" },
      footerAddress: "Addr 1",
      unsubscribeUrl: "https://h.example/api/u/T",
      trackLink: (url) => `https://h.example/t/${encodeURIComponent(url)}`,
    });
    assert.match(m.html, /href="https:\/\/h\.example\/t\/https%3A%2F%2Fexample\.com%2Fa"/);
    assert.match(m.html, /href="mailto:hi@example\.com"/);
    assert.match(m.html, /text-align:left;max-width:600px;padding:18px 16px 24px;/);
    assert.match(m.html, /Unsubscribe<\/a>/);
  });

  test("Outlook: the whole body, footer included, sits in a 600px conditional-comment table; other clients ignore it", () => {
    const m = mail(fragment);
    const open = m.html.indexOf("<!--[if mso]><table");
    const close = m.html.indexOf("<!--[if mso]></td></tr></table><![endif]-->");
    assert.ok(open > 0 && close > open);
    assert.ok(m.html.indexOf("<body") < open);
    assert.ok(m.html.indexOf("Unsubscribe</a>") < close);
    assert.ok(close < m.html.lastIndexOf("</body>"));
    assert.match(m.html, /<table role="presentation" width="600" align="left"/);
    // not used for other modes
    const legacy = render.renderMail({ campaign: { subject: "x", contentMode: "paste", html: "<body><p>x</p></body>" }, recipient: {}, footerAddress: "A", unsubscribeUrl: "u" });
    assert.doesNotMatch(legacy.html, /\[if mso\]/);
  });

  test("the older modes are unchanged: legacy text keeps its typed text as the plain-text part, paste has no list bullets", () => {
    const t = render.renderMail({ campaign: { subject: "x", contentMode: "text", sourceText: "Hello {{name}}\n\nBye", html: "<body><p>Hello</p></body>" }, recipient: { name: "Anu" }, footerAddress: "A", unsubscribeUrl: "u" });
    assert.match(t.text, /^Hello Anu\n\nBye\n\n--/);
    assert.doesNotMatch(t.html, /\[if mso\]/);
    const p = render.renderMail({ campaign: { subject: "x", contentMode: "paste", html: "<body><ul><li>a</li></ul></body>" }, recipient: {}, footerAddress: "A", unsubscribeUrl: "u" });
    assert.doesNotMatch(p.text, /•/);
  });
});

describe("Write email: saving a draft (campaignService.updateDraft)", () => {
  const svc = require("../services/marketing/campaignService");
  const draft = (extra = {}) => ({ status: "draft", contentMode: "paste", sourceText: "", sourceHtml: "", html: "", htmlRemoved: {}, save: async () => {}, ...extra });
  const save = (campaign, body) => svc.updateDraft({ campaign, actor: { id: "u1" }, body });

  test("rich: the server cleans sourceHtml, builds html from it and ignores any html the browser sent", async () => {
    const c = draft();
    await save(c, { contentMode: "rich", sourceHtml: '<p>Hi <a href="javascript:x">a</a> {{name}}<script>1</script></p>', html: "<script>evil()</script>" });
    assert.equal(c.contentMode, "rich");
    assert.doesNotMatch(c.sourceHtml, /script|javascript/);
    assert.match(c.html, /Hi a \{\{name\}\}/);
    assert.doesNotMatch(c.html, /evil/);
  });

  test("rich: empty content (<p></p>, <p><br></p>, spaces) is stored empty, so the campaign cannot be sent", async () => {
    for (const v of ["", "<p></p>", "<p><br></p>", "<p>&nbsp;</p>", "  "]) {
      const c = draft({ html: "<old>", sourceHtml: "<p>old</p>" });
      await save(c, { contentMode: "rich", sourceHtml: v });
      assert.equal(c.sourceHtml, "", JSON.stringify(v));
      assert.equal(c.html, "", JSON.stringify(v));
    }
  });

  test("rich: wrong type and too long are refused", async () => {
    await assert.rejects(save(draft(), { contentMode: "rich", sourceHtml: 5 }), /must be text/);
    await assert.rejects(save(draft(), { contentMode: "rich", sourceHtml: "<p>" + "a".repeat(200001) + "</p>" }), (e) => e.status === 413 || /long/.test(e.message));
  });

  test("leaving rich clears sourceHtml; the legacy text mode and paste mode still work", async () => {
    const c = draft({ contentMode: "rich", sourceHtml: "<p>x</p>" });
    await save(c, { contentMode: "paste", html: "<p>pasted</p>" });
    assert.equal(c.sourceHtml, "");
    assert.match(c.html, /pasted/);
    const t = draft();
    await save(t, { contentMode: "text", sourceText: "Hello\n\nhttps://example.com" });
    assert.match(t.html, /<a href="https:\/\/example\.com"/);
    await assert.rejects(save(draft(), { contentMode: "nope" }), /Unknown design type/);
  });

  test("a sent campaign cannot be changed", async () => {
    await assert.rejects(save(draft({ status: "sent" }), { contentMode: "rich", sourceHtml: "<p>x</p>" }));
  });
});
