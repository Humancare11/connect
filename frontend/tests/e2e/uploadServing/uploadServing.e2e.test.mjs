// Files served by the backend's real upload stream, opened in real Chromium. S3 is replaced by an in-memory map whose
// stored types are all "text/html", as a hostile uploader could have set them.
//   npm run test:e2e:upload-serving   (from frontend/)
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const requireBackend = createRequire(path.resolve(here, "../../../../backend/package.json"));

let chromium;
let skipReason = "";
try {
  ({ chromium } = require("playwright-core"));
  if (!findBrowser()) skipReason = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) {
  skipReason = `missing dependency: ${String(error.message).split("\n")[0]}`;
}

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const PAGE = Buffer.from("<!doctype html><title>bad</title><script>document.title='RAN';fetch('/ran')</script>");
const FILES = { "doctors/x/photo.png": PNG, "doctors/x/fake.pdf": PAGE, "doctors/x/fake.png": PAGE, "uploads/page.html": PAGE, "uploads/page.svg": PAGE };

describe("uploaded files in a real browser", { skip: skipReason || false }, () => {
  let server, browser, base;
  let ran = 0;
  before(async () => {
    process.env.AWS_S3_BUCKET = "test-bucket";
    requireBackend("./config/s3").s3Client.send = async ({ input }) => ({ ContentType: "text/html", ContentLength: FILES[input.Key].length, Body: Readable.from([FILES[input.Key]]) });
    const { streamUploadFromS3 } = requireBackend("./utils/uploadStorage");
    server = http.createServer((req, res) => {
      if (req.url === "/ran") { ran += 1; return res.end(); }
      if (req.url === "/") { res.setHeader("content-type", "text/html"); return res.end("<img id=p src='/api/uploads/doctors/x/photo.png'>"); }
      const key = decodeURIComponent(req.url.replace("/api/uploads/", ""));
      if (!FILES[key]) { res.statusCode = 404; return res.end(); }
      return streamUploadFromS3(key, res);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ executablePath: findBrowser(), headless: true });
  });
  after(async () => {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  });

  test("a real photo still shows", async () => {
    const page = await browser.newPage();
    await page.goto(base);
    await page.waitForFunction(() => document.getElementById("p").complete);
    assert.equal(await page.evaluate(() => document.getElementById("p").naturalWidth), 1);
    await page.close();
  });

  test("a web page stored under any name never runs", async () => {
    for (const key of Object.keys(FILES).filter((k) => FILES[k] === PAGE)) {
      const page = await browser.newPage();
      // A download aborts the navigation; that is the wanted outcome for .html and .svg.
      await page.goto(`${base}/api/uploads/${key}`).catch(() => {});
      await page.waitForTimeout(300);
      assert.notEqual(await page.title().catch(() => ""), "RAN", key);
      await page.close();
    }
    assert.equal(ran, 0);
  });
});
