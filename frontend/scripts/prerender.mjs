// Build-time prerender (SEO_CODE_REVIEW.md, Phase 2, Option A).
//
//   npm run build   = vite build (client) + vite build --ssr (server bundle) + this script
//
// For every indexable route in src/seo/routes.js, every published blog post and every approved
// doctor, renders the real app with StaticRouter and writes dist/<route>/index.html (plus
// dist/<route>.html) with the page's own <head> (title, description, canonical, robots, og,
// JSON-LD) and body content already in the HTML. The browser then hydrates it.
//
// Also writes:
//   dist/404.html               prerendered not-found page (Render serves it with a real 404)
//   dist/.prerender-manifest.json   dynamic routes for the sitemap
//
// dist/200.html (copied from the untouched client index.html before this runs) stays the empty
// SPA shell used for dashboards, login, booking, payment, user and video-call routes.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";
import { SEO_ROUTES, isIndexable } from "../src/seo/routes.js";
import { fetchBlogPages, fetchBlogIndexPage, fetchDoctorPages, fetchServicesList, fetchUsdPricing, fetchUsdServices } from "./prerender-data.mjs";
import { blogsPageHref } from "../src/seo/blogPagination.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// --out / --ssr-out: the client and SSR build folders. scripts/build-sites.mjs builds dist/ + dist-ssr/ for .co and
// dist-in/ + dist-ssr-in/ for .in; the defaults are the .co folders.
const argValue = (name, fallback) => {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  return arg ? arg.slice(name.length + 3) : fallback;
};
const dist = path.resolve(root, argValue("out", "dist"));
const ssrEntry = path.join(path.resolve(root, argValue("ssr-out", "dist-ssr")), "entry-server.js");

const modeArg = process.argv.find((a) => a.startsWith("--mode="));
const mode = modeArg ? modeArg.slice("--mode=".length) : "production";
const env = loadEnv(mode, root, "");
const skipApi = process.env.PRERENDER_SKIP_API === "1" || env.PRERENDER_SKIP_API === "1" || process.argv.includes("--skip-api");

const started = Date.now();

for (const f of [path.join(dist, "200.html"), ssrEntry]) {
  if (!fs.existsSync(f)) {
    console.error(`prerender: missing ${path.relative(root, f)} (run the client and SSR builds first)`);
    process.exit(1);
  }
}

const template = fs.readFileSync(path.join(dist, "200.html"), "utf8");
if (!template.includes('<div id="root"></div>')) {
  console.error('prerender: dist/200.html does not contain <div id="root"></div>');
  process.exit(1);
}

const { render } = await import(pathToFileURL(ssrEntry).href);

// ---- route chunk assets -----------------------------------------------------------------------
// Pages are lazy-loaded route chunks with their own CSS. The server markup must be styled before that chunk
// arrives, so each prerendered page links the CSS and preloads the JS of the lazy modules it rendered
// (entry-server reports them as lazyModules), read from the client build's manifest.
const manifestFile = path.join(dist, ".vite", "manifest.json");
if (!fs.existsSync(manifestFile)) {
  console.error("prerender: dist/.vite/manifest.json is missing (the client build must run with build.manifest)");
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
const alreadyInTemplate = new Set([...template.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));

function manifestKeyFor(mod) {
  for (const candidate of [`${mod}.jsx`, `${mod}.js`, `${mod}.tsx`, `${mod}.ts`, `${mod}/index.jsx`, `${mod}/index.js`]) {
    if (manifest[candidate]) return candidate;
  }
  return null;
}

function assetLinks(lazyModules) {
  const css = new Set();
  const js = new Set();
  const seen = new Set();
  const visit = (key, top) => {
    if (seen.has(key) || !manifest[key]) return;
    seen.add(key);
    const entry = manifest[key];
    if (entry.isEntry) return; // the app entry is already in the template
    js.add("/" + entry.file);
    for (const c of entry.css || []) css.add("/" + c);
    for (const dep of entry.imports || []) visit(dep, false);
  };
  for (const mod of lazyModules) {
    const key = manifestKeyFor(mod);
    if (key) visit(key, true);
  }
  const lines = [];
  for (const href of css) if (!alreadyInTemplate.has(href)) lines.push(`<link rel="stylesheet" crossorigin href="${href}">`);
  for (const href of js) if (!alreadyInTemplate.has(href)) lines.push(`<link rel="modulepreload" crossorigin href="${href}">`);
  return lines;
}

// ---- helpers ----------------------------------------------------------------------------------
// React 19 hoists <title>, <meta>, <link> to the front of the rendered markup. Move them into
// <head>; the browser's hydration adopts the identical tags that are already there.
const HOISTED = /^(?:<link\b[^>]*\/?>|<meta\b[^>]*\/?>|<base\b[^>]*\/?>|<title\b[^>]*>[\s\S]*?<\/title>)/;

function splitHead(html) {
  const head = [];
  let rest = html;
  for (let m = HOISTED.exec(rest); m; m = HOISTED.exec(rest)) {
    head.push(m[0]);
    rest = rest.slice(m[0].length);
  }
  return { head, body: rest };
}

// Server head tags are marked so the browser can remove them once React has rendered its own copy
// (src/seo/PrerenderCleanup.jsx); React 19 does not adopt head tags it did not create.
const mark = (tags) => tags.map((t) => t.replace(/^<(link|meta|title|base)\b/, "<$1 data-prerendered-head"));

// The route is written into the root element (data-prerendered-path) so the browser only hydrates this HTML on the
// URL it was rendered for. Hosts that fall back to index.html for unknown paths would otherwise serve the home page
// to /admin-dashboard and React would hydrate it there (see src/main.jsx).
const attr = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function assemble({ route, head, body, data, assets = [] }) {
  let page = template.replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/, "");
  // The page's hero (LCP) image preload goes to the FRONT of <head>, ahead of the template's font and module
  // preloads. Left at the end it is requested after ~25 script preloads and shares the connection with them.
  const isImagePreload = (t) => /^<link\b[^>]*\brel="preload"[^>]*\bas="image"/.test(t);
  const imagePreloads = head.filter(isImagePreload);
  const firstPreload = page.search(/<link\b[^>]*\brel="(?:preload|modulepreload)"/);
  let restOfHead = head;
  if (imagePreloads.length && firstPreload !== -1) {
    page = `${page.slice(0, firstPreload)}${mark(imagePreloads).join("\n  ")}\n  ${page.slice(firstPreload)}`;
    restOfHead = head.filter((t) => !isImagePreload(t));
  }
  page = page.replace("</head>", `    ${[...mark(restOfHead), ...assets].join("\n    ")}\n  </head>`);
  const dataScript = data
    ? `<script id="__PRERENDER_DATA__" type="application/json">${JSON.stringify(data)
        .replace(/</g, "\\u003c")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029")}</script>`
    : "";
  return page.replace('<div id="root"></div>', `<div id="root" data-prerendered data-prerendered-path="${attr(route)}">${body}</div>${dataScript}`);
}

function outputFiles(route) {
  if (route === "/") return [path.join(dist, "index.html")];
  const rel = route.replace(/^\//, "");
  return [path.join(dist, rel, "index.html"), path.join(dist, `${rel}.html`)];
}

function write(route, html) {
  for (const file of outputFiles(route)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  }
}

// ---- collect pages ----------------------------------------------------------------------------
const staticRoutes = Object.keys(SEO_ROUTES).filter((r) => isIndexable(r));
const pages = staticRoutes.map((route) => ({ route, data: null, kind: "static" }));
const reserved = new Set(Object.keys(SEO_ROUTES));
const dynamic = [];
let blogIndex = null;

if (skipApi) {
  console.warn("prerender: PRERENDER_SKIP_API=1, blog posts and doctor profiles are NOT prerendered");
} else {
  try {
    const blogs = await fetchBlogPages(env, { reservedRoutes: reserved });
    const doctors = await fetchDoctorPages(env);
    blogIndex = await fetchBlogIndexPage(env);
    for (const p of blogs) dynamic.push({ ...p, kind: "blog" });
    for (const p of doctors) dynamic.push({ ...p, kind: "doctor" });
  } catch (error) {
    console.error(`prerender: could not fetch blogs/doctors from the API: ${error.message}`);
    console.error("prerender: fix VITE_API_URL / API availability, or set PRERENDER_SKIP_API=1 to build static pages only");
    process.exit(1);
  }
}
// Category prices (USD) go into every page's embedded data, so the condition / specialty / category pages have their price in the
// static HTML. A failure here only costs those prices (the pages then ship a price placeholder), so it warns instead of failing.
let usdPricing = null;
if (!skipApi) {
  try {
    usdPricing = await fetchUsdPricing(env);
    if (!Object.keys(usdPricing).length) usdPricing = null;
  } catch (error) {
    console.warn(`prerender: could not fetch category prices (${error.message}); pages are prerendered without a price`);
  }
}
// Service prices (USD) go into every page's embedded data too, so the service pages have their price in the static HTML, like the
// categories. Same failure handling: a warning, and those pages ship a price placeholder.
let usdServices = null;
if (!skipApi) {
  try {
    usdServices = await fetchUsdServices(env);
    if (!Object.keys(usdServices).length) usdServices = null;
  } catch (error) {
    console.warn(`prerender: could not fetch service prices (${error.message}); service pages are prerendered without a price`);
  }
}
// /medical-services embeds the services list so its prerendered HTML shows the services (the page refreshes it after
// loading, as before). A failure only costs that content, so it warns.
if (!skipApi) {
  try {
    const list = await fetchServicesList(env);
    const servicesPage = pages.find((p) => p.route === "/medical-services");
    if (servicesPage && list.length) servicesPage.data = { ...(servicesPage.data || {}), "services:list": list };
  } catch (error) {
    console.warn(`prerender: could not fetch the services list (${error.message}); /medical-services is prerendered without it`);
  }
}
// The /blogs index embeds its first page of posts so the post links are in the HTML. Pages 2..N of the list are
// prerendered at /blogs/page/N the same way (indexable, but not in the sitemap: they are not in the manifest).
const blogListPages = [];
if (blogIndex) {
  const index = pages.find((p) => p.route === "/blogs");
  if (index) index.data = { "blogs:list": blogIndex };
  const totalPages = Math.max(1, Number(blogIndex.totalPages) || 1);
  try {
    for (let n = 2; n <= totalPages; n++) {
      const list = await fetchBlogIndexPage(env, n);
      const route = blogsPageHref(n);
      pages.push({ route, data: { "blogs:list": list }, kind: "blog-list" });
      blogListPages.push(route);
    }
  } catch (error) {
    console.error(`prerender: could not fetch a page of the blog list: ${error.message}`);
    process.exit(1);
  }
}
for (const p of dynamic) pages.push({ route: p.route, data: { [p.key]: p.record }, kind: p.kind, lastmod: p.lastmod });
if (usdPricing) for (const page of pages) page.data = { ...(page.data || {}), "pricing:usd": usdPricing };
if (usdServices) for (const page of pages) page.data = { ...(page.data || {}), "services:usd": usdServices };

// ---- render -----------------------------------------------------------------------------------
const failures = [];
let rendered = 0;

for (const page of pages) {
  try {
    const { html, errors, lazyModules } = await render(page.route, page.data);
    if (errors.length) {
      failures.push(`${page.route}: ${errors.map((e) => e?.message || String(e)).join(" | ").slice(0, 300)}`);
      continue;
    }
    const { head, body } = splitHead(html);
    if (!head.some((t) => t.startsWith("<title"))) {
      failures.push(`${page.route}: rendered without a <title>`);
      continue;
    }
    // Doctor profiles are noindex, so they intentionally have no canonical.
    if (page.kind !== "doctor" && !head.some((t) => /rel="canonical"/.test(t))) {
      failures.push(`${page.route}: rendered without a canonical link`);
      continue;
    }
    if (/\$RC\(|<template id="B:/.test(body)) {
      failures.push(`${page.route}: unresolved Suspense boundary in the output`);
      continue;
    }
    write(page.route, assemble({ route: page.route, head, body, data: page.data, assets: assetLinks(lazyModules) }));
    rendered += 1;
  } catch (error) {
    failures.push(`${page.route}: ${error.message}`);
  }
}

// ---- 404 page ---------------------------------------------------------------------------------
{
  // Several unmatched segments fall through to the catch-all <NotFound/> route, not the /:slug blog route.
  const { html, errors, lazyModules } = await render("/404/not/found", null);
  if (errors.length) failures.push(`404.html: ${errors.map((e) => e?.message || String(e)).join(" | ").slice(0, 300)}`);
  const { head, body } = splitHead(html);
  // No data-prerendered: the browser renders from scratch, so a post published after this build
  // can still resolve client-side while crawlers get a real 404 status for unknown URLs.
  const page = template
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/, "")
    .replace("</head>", `    ${[...mark(head), ...assetLinks(lazyModules)].join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  fs.writeFileSync(path.join(dist, "404.html"), page);
}

if (failures.length) {
  console.error(`\nprerender FAILED for ${failures.length} page(s):`);
  for (const f of failures.slice(0, 30)) console.error("  " + f);
  process.exit(1);
}

// The client build manifest was only needed to link route assets above; do not publish it.
fs.rmSync(path.join(dist, ".vite"), { recursive: true, force: true });

fs.writeFileSync(
  path.join(dist, ".prerender-manifest.json"),
  JSON.stringify(
    // Doctor profiles are noindex: they are prerendered but must not be in the sitemap.
    dynamic.filter((p) => p.kind !== "doctor").map((p) => ({ route: p.route, kind: p.kind, lastmod: p.lastmod })),
    null,
    1
  )
);

const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(
  `prerender: ${rendered} pages (${staticRoutes.length} static, ${dynamic.filter((p) => p.kind === "blog").length} blog posts, ` +
    `${dynamic.filter((p) => p.kind === "doctor").length} doctor profiles, ${blogListPages.length} blog list pages) + 404.html in ${seconds}s`
);
