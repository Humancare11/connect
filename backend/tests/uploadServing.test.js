// Uploads: the declared type is part of the signature, and files are only ever served as safe types.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { Readable } = require("node:stream");
const { createDoctorApp } = require("./helpers/doctorApp");
const { createS3PresignedGetUrl, createS3PresignedPutUrl } = require("../utils/s3PresignedUrl");
const { streamUploadFromS3 } = require("../utils/uploadStorage");
const { servedFileType } = require("../utils/servedFileType");
const { s3Client } = require("../config/s3");

const INLINE = { "a.pdf": "application/pdf", "a.JPG": "image/jpeg", "a.jpeg": "image/jpeg", "a.png": "image/png", "a.webp": "image/webp", "a.gif": "image/gif" };
const DOWNLOAD = {
  "a.txt": "text/plain; charset=utf-8", "a.doc": "application/msword", "a.xls": "application/vnd.ms-excel",
  "a.docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "a.xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
const UNSAFE = ["a.html", "a.htm", "a.svg", "a.js", "a.mjs", "a.xml", "a.pdf.html", "noextension", "a.constructor", "a."];

describe("upload signing and serving", () => {
  const app = createDoctorApp();
  before(app.start);
  after(app.stop);

  test("the upload URL is tied to the declared type", async () => {
    const { token } = await app.doctor();
    const res = await app.call("POST", "/api/upload/presign", {
      token, body: { originalName: "licence.pdf", contentType: "application/pdf", size: 1000, purpose: "document" },
    });
    assert.equal(res.status, 200);
    assert.equal(new URL(res.body.uploadUrl).searchParams.get("X-Amz-SignedHeaders"), "content-length;content-type;host");
    assert.deepEqual(res.body.headers, { "Content-Type": "application/pdf" });
    const sign = async (contentType) =>
      new URL((await createS3PresignedPutUrl("doctors/x/a.pdf", { contentType, contentLength: 10 })).url).searchParams.get("X-Amz-Signature");
    assert.notEqual(await sign("application/pdf"), await sign("text/html"));
  });

  test("types come from the extension; anything unknown is a plain download", () => {
    for (const [key, type] of Object.entries(INLINE)) assert.deepEqual(servedFileType(`doctors/x/${key}`), { contentType: type, disposition: `inline; filename="${key}"` });
    for (const [key, type] of Object.entries(DOWNLOAD)) assert.deepEqual(servedFileType(key), { contentType: type, disposition: `attachment; filename="${key}"` });
    for (const key of UNSAFE) {
      assert.equal(servedFileType(key).contentType, "application/octet-stream", key);
      assert.match(servedFileType(key).disposition, /^attachment;/, key);
    }
    assert.equal(servedFileType('doctors/x/we"ird\r\nname é.pdf').disposition, 'inline; filename="we-ird-name -.pdf"');
  });

  test("view links make S3 answer with the safe type", async () => {
    const pdf = new URL((await createS3PresignedGetUrl("doctors/x/licence.pdf")).url).searchParams;
    assert.equal(pdf.get("response-content-type"), "application/pdf");
    assert.match(pdf.get("response-content-disposition"), /^inline;/);
    const html = new URL((await createS3PresignedGetUrl("uploads/old.html")).url).searchParams;
    assert.equal(html.get("response-content-type"), "application/octet-stream");
    assert.match(html.get("response-content-disposition"), /^attachment;/);
  });

  test("the API stream ignores the stored type, also for files uploaded earlier", async () => {
    const refuse = s3Client.send;
    s3Client.send = async () => ({ ContentType: "text/html", ContentLength: 8, Body: Readable.from([Buffer.from("<b>x</b>")]) });
    const server = http.createServer((req, res) => streamUploadFromS3(decodeURIComponent(req.url.slice(1)), res));
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const get = (key) => new Promise((resolve, reject) => {
      http.get({ port: server.address().port, host: "127.0.0.1", path: `/${encodeURIComponent(key)}` }, (res) => {
        let body = "";
        res.on("data", (chunk) => { body += chunk; }).on("end", () => resolve({ headers: res.headers, body }));
      }).on("error", reject);
    });
    try {
      for (const [key, type, how] of [
        ["doctors/x/licence.pdf", "application/pdf", "inline"], ["doctors/x/photo.png", "image/png", "inline"],
        ["patients/y/notes.txt", "text/plain; charset=utf-8", "attachment"], ["uploads/page.html", "application/octet-stream", "attachment"],
      ]) {
        const res = await get(key);
        assert.equal(res.headers["content-type"], type);
        assert.ok(res.headers["content-disposition"].startsWith(how));
        assert.equal(res.headers["x-content-type-options"], "nosniff");
        assert.equal(res.headers["cache-control"], "private, no-store");
        assert.equal(res.body, "<b>x</b>");
      }
    } finally {
      s3Client.send = refuse;
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
