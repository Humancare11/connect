const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { prepareRichBody, cleanHtml, htmlToPlainText } = require("../services/email/richBody");
const { buildRawMessage } = require("../services/gmail/mimeBuilder");

const mailbox = { _id: new mongoose.Types.ObjectId(), address: "support@humancareconnect.co", isActive: true, signature: "Human Care Connect" };
const to = [{ name: "", address: "anita@gmail.com" }];
const decodeQP = (s) => {
  const bytes = [];
  const t = s.replace(/=\r?\n/g, "");
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "=" && /^[0-9A-F]{2}$/.test(t.slice(i + 1, i + 3))) { bytes.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; }
    else bytes.push(...Buffer.from(t[i], "utf8"));
  }
  return Buffer.from(bytes).toString("utf8");
};

describe("rich body: sanitizing", () => {
  test("keeps only the allowlist; scripts, handlers, classes, fonts and colours are gone", () => {
    const { html } = prepareRichBody(
      `<p class="Mso" style="font-family:Comic;color:red" onclick="x()"><b>Bold</b> <i>it</i> <u>un</u></p><script>alert(1)</script><img src=x onerror=alert(1)><span style="color:red">span</span><font face="Arial">font</font>`
    );
    assert.match(html, /<strong>Bold<\/strong> <em>it<\/em> <u>un<\/u>/);
    assert.doesNotMatch(html, /script|onerror|onclick|class=|Comic|color:red|<span|<font|<img|alert/);
    assert.match(html, /span/); // the text of removed tags stays
  });

  test("links: only http, https and mailto keep their address", () => {
    const { html } = prepareRichBody(
      `<p><a href="https://a.com/x?a=1&b=2" target="_blank" onclick="x">ok</a> <a href="mailto:a@b.co">m</a> <a href="javascript:alert(1)">js</a> <a href="data:text/html,x">d</a> <a href="//evil.com">p</a> <a href="ftp://x.com">f</a></p>`
    );
    assert.match(html, /href="https:\/\/a\.com\/x\?a=1&amp;b=2"/);
    assert.match(html, /href="mailto:a@b\.co"/);
    assert.doesNotMatch(html, /javascript|data:|evil\.com|ftp:|onclick|target=/);
    assert.equal((html.match(/<a /g) || []).length, 2); // the unsafe ones are plain text
  });

  test("every element carries explicit inline styles; links have their own colour", () => {
    const { html } = prepareRichBody(`<p>a <a href="https://a.com">l</a></p><ul><li>x</li></ul><ol><li>y</li></ol>`);
    assert.match(html, /<p style="margin:0 0 12px 0">/);
    assert.match(html, /<a href="https:\/\/a\.com" style="color:#1a56db;text-decoration:underline">/);
    assert.match(html, /<ul style="[^"]*padding-left:24px/);
    assert.match(html, /<li style="margin:0 0 4px 0">/);
  });

  test("headings and divs from a paste become plain paragraphs without their own styles", () => {
    const { html } = prepareRichBody(`<h1 style="font-size:40px">Title</h1><div class="x" style="color:blue">Text</div>`);
    assert.doesNotMatch(html, /h1|div|40px|blue/);
    assert.match(html, /Title/);
    assert.match(html, /Text/);
  });

  test("empty bodies are refused", () => {
    for (const empty of ["<p></p>", "<p><br></p>", "<p>&nbsp;</p>", "<p> </p><p></p>", "<ul><li></li></ul>", "<script>alert(1)</script>"]) {
      assert.throws(() => prepareRichBody(empty), /Message is required/, empty);
    }
  });

  test("a body over the limit is refused", () => {
    assert.throws(() => prepareRichBody(`<p>${"a".repeat(200_001)}</p>`), /too long/);
  });

  test("trailing empty paragraphs are dropped", () => {
    assert.doesNotMatch(cleanHtml("<p>a</p><p><br></p><p></p>"), /<p[^>]*><br/);
  });
});

describe("rich body: plain-text twin", () => {
  test("paragraphs, lists, line breaks and links", () => {
    const { text } = prepareRichBody(
      `<p>Hello <b>there</b>,<br>second line</p><ul><li>one</li><li>two</li></ul><ol><li>first</li><li>second</li></ol><p>See <a href="https://a.com/x?a=1&b=2">our site</a> or <a href="https://b.com">https://b.com</a> or <a href="mailto:a@b.co">a@b.co</a> &amp; more</p>`
    );
    assert.equal(
      text,
      "Hello there,\nsecond line\n\n• one\n• two\n\n1. first\n2. second\n\nSee our site (https://a.com/x?a=1&b=2) or https://b.com or a@b.co & more"
    );
  });

  test("htmlToPlainText decodes entities", () => {
    assert.equal(htmlToPlainText("<p>a &lt; b &amp; c</p>"), "a < b & c");
  });
});

describe("rich body: the built mail", () => {
  const build = (extra = {}) => {
    const rich = prepareRichBody(`<p>Hi <b>Anita</b>, see <a href="https://a.com/p?x=1">the page</a></p><ul><li>one</li></ul>`);
    return buildRawMessage({ mailbox, to, subject: "Hello", body: rich.text, bodyHtml: rich.html, ...extra });
  };

  test("is multipart/alternative with a plain-text part and an HTML part, even without tracking", async () => {
    const { raw } = await build();
    const s = raw.toString();
    assert.match(s, /multipart\/alternative/);
    const plain = decodeQP(s.slice(s.indexOf("text/plain")));
    assert.match(plain, /Hi Anita, see the page \(https:\/\/a\.com\/p\?x=1\)/);
    assert.match(plain, /• one/);
    assert.match(plain, /-- \r?\nHuman Care Connect/);
    const html = decodeQP(s.slice(s.indexOf("text/html")));
    assert.match(html, /<strong>Anita<\/strong>/);
    assert.match(html, /color:#1f1f1f/);
    assert.match(html, /color:#1a56db/);
    assert.match(html, /Human Care Connect/); // company footer follows the message
  });

  test("click tracking rewrites http(s) links of the rich body; mailto stays", async () => {
    const rich = prepareRichBody(`<p><a href="https://a.com/p">a</a> <a href="mailto:x@y.co">m</a></p>`);
    const seen = [];
    const { raw } = await buildRawMessage({
      mailbox, to, subject: "Hello", body: rich.text, bodyHtml: rich.html,
      tracking: { imageUrl: "https://api.example.com/px.gif", disclosure: "", linkTracker: (u) => (seen.push(u), "https://api.example.com/l/TOKEN") },
    });
    const html = decodeQP(raw.toString().slice(raw.toString().indexOf("text/html")));
    assert.deepEqual(seen.filter((u) => u.includes("a.com")), ["https://a.com/p"]);
    assert.match(html, /href="https:\/\/api\.example\.com\/l\/TOKEN"/);
    assert.match(html, /href="mailto:x@y\.co"/);
    assert.match(html, /px\.gif/);
  });

  test("with an image signature: message HTML, then the image, and no footer text", async () => {
    const { raw, text } = await build({ companyFooter: false, signatureImage: { content: Buffer.from("x"), mime: "image/png", alt: "Signature", width: 200, height: 50 } });
    const s = raw.toString();
    assert.doesNotMatch(text, /Human Care Connect/);
    const html = decodeQP(s.slice(s.indexOf("text/html")));
    assert.ok(html.indexOf("<strong>Anita</strong>") < html.indexOf("cid:sig-"));
  });

  test("a plain-text body (no bodyHtml) is built exactly as before", async () => {
    const { raw } = await buildRawMessage({ mailbox, to, subject: "Hello", body: "just text" });
    assert.doesNotMatch(raw.toString(), /text\/html/);
  });
});
