// The Cache-Control map in deploy/production: static files get a cache time, pages and live data never do.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const conf = readFileSync(new URL("../../deploy/production/00-humancare-maps.conf", import.meta.url), "utf8");
const block = conf.match(/map \$uri \$hc_asset_cache \{([\s\S]*?)\n\}/)[1];
const rules = [...block.matchAll(/^\s*~(\S+)\s+"([^"]*)";/gm)].map(([, re, value]) => [new RegExp(re), value]);
const cacheFor = (uri) => rules.find(([re]) => re.test(uri))?.[1] ?? "";

test("static files get the intended cache time", () => {
  assert.equal(cacheFor("/assets/index-abc.js"), "public, max-age=31536000, immutable");
  for (const uri of ["/livechat/doctor-ios.mp4", "/livechat/doctor-alpha.webm", "/livechat/poster.jpg", "/fonts/rupee.woff2"])
    assert.equal(cacheFor(uri), "public, max-age=2592000", uri);
  for (const uri of ["/favicon-96.png", "/single-logo.png", "/og-default.jpg", "/icons.svg", "/site.webmanifest"])
    assert.equal(cacheFor(uri), "public, max-age=604800", uri);
});

test("pages, API, uploads, robots and sitemap get no cache header", () => {
  for (const uri of ["/", "/index.html", "/mental-health", "/blogs/a", "/api/pricing", "/api/photo.png", "/uploads/scan.png", "/livechat/config", "/robots.txt", "/sitemap.xml"])
    assert.equal(cacheFor(uri), "", uri);
});
