// Build-time SEO guard. Fails the build (exit 1) when the metadata map, routes, redirects or
// sitemap drift apart. Run automatically before every build (see package.json) and again with
// --dist after the sitemap is generated.
//
//   node scripts/check-seo.mjs                                  checks sources
//   node scripts/check-seo.mjs --dist [--out=dist] [--mode=X]   additionally checks a built folder: sitemap.xml,
//       robots.txt and the head tags of every prerendered page, for the domain in VITE_SITE_ORIGIN (default .co).
//       scripts/build-sites.mjs runs it for dist/ (.co) and dist-in/ (.in).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SEO_ROUTES, SITE_ORIGIN, CO_ORIGIN, IN_ORIGIN, OG_LOCALE, hreflangLinks,
  NOINDEX_PREFIXES, NOINDEX_EXACT, isNoindexPath, isIndexable,
} from "../src/seo/routes.js";
import { REDIRECTS, CASE_REDIRECTS, BLOG_REDIRECT_TARGETS } from "../src/seo/redirects.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkDist = process.argv.includes("--dist");

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const MAX_DESC = 160;
const MIN_DESC = 140;
const MAX_TITLE = 60;
// Map pages allowed a title over MAX_TITLE characters, each with a reason. Keep this empty unless a longer title is
// a deliberate decision.
const TITLE_LENGTH_EXCEPTIONS = new Map([]);

// ---- 1. entry shape -------------------------------------------------------------------------
const indexable = [];
for (const [key, e] of Object.entries(SEO_ROUTES)) {
  if (!key.startsWith("/")) err(`[routes] "${key}" must start with "/"`);
  if (key !== key.toLowerCase()) err(`[routes] "${key}" must be lowercase`);
  if (key.length > 1 && key.endsWith("/")) err(`[routes] "${key}" must not end with "/"`);
  if (/\s/.test(key)) err(`[routes] "${key}" contains whitespace`);
  if (/[&_]/.test(key)) warn(`[routes] "${key}" contains "&" or "_" (prefer kebab-case)`);

  const noindex = isNoindexPath(key);
  if (e.canonical !== undefined && e.canonical !== key) {
    err(`[canonical] "${key}" declares canonical "${e.canonical}"; it must equal the route (self-referencing)`);
  }
  if (noindex) {
    if (e.canonical) err(`[canonical] non-public route "${key}" must not declare a canonical`);
    continue;
  }
  indexable.push(key);
  if (!e.title || !String(e.title).trim()) err(`[meta] "${key}" has no title`);
  if (!e.description || !String(e.description).trim()) err(`[meta] "${key}" has no description`);
  if (e.description && e.description.length > MAX_DESC) {
    err(`[meta] "${key}" description is ${e.description.length} chars (max ${MAX_DESC})`);
  }
  if (e.description && e.description.length < MIN_DESC) {
    err(`[meta] "${key}" description is ${e.description.length} chars (min ${MIN_DESC})`);
  }
  if (e.title && e.title.length > MAX_TITLE && !TITLE_LENGTH_EXCEPTIONS.has(key)) {
    err(`[meta] "${key}" title is ${e.title.length} chars (max ${MAX_TITLE}; or add it to TITLE_LENGTH_EXCEPTIONS)`);
  }
  if (e.lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(e.lastmod)) err(`[meta] "${key}" lastmod "${e.lastmod}" is not YYYY-MM-DD`);
  // Optional medical review fields (components/PageReview): validated only when present.
  if (e.reviewedBy !== undefined && (typeof e.reviewedBy !== "string" || !e.reviewedBy.trim())) err(`[review] "${key}" reviewedBy must be a non-empty string`);
  if (e.lastReviewed !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(e.lastReviewed)) err(`[review] "${key}" lastReviewed "${e.lastReviewed}" is not YYYY-MM-DD`);
  if (e.references !== undefined) {
    if (!Array.isArray(e.references)) err(`[review] "${key}" references must be an array of { title, url }`);
    else for (const r of e.references) if (!r?.title || !/^https:\/\//.test(r?.url || "")) err(`[review] "${key}" reference needs a title and an https url`);
  }
  if (e.faq !== undefined) {
    if (!Array.isArray(e.faq)) err(`[review] "${key}" faq must be an array of { question, answer }`);
    else for (const q of e.faq) if (!q?.question || !q?.answer) err(`[review] "${key}" faq item needs a question and an answer`);
  }
  if (!e.lastmod) warn(`[meta] "${key}" has no lastmod`);
}

// ---- 2. duplicate titles / descriptions -----------------------------------------------------
function dupes(field) {
  const seen = new Map();
  for (const key of indexable) {
    const v = SEO_ROUTES[key][field];
    if (!v) continue;
    const norm = String(v).trim().toLowerCase().replace(/\s+/g, " ");
    seen.set(norm, [...(seen.get(norm) || []), key]);
  }
  for (const keys of seen.values()) {
    if (keys.length > 1) err(`[duplicate ${field}] shared by: ${keys.join(", ")}`);
  }
}
dupes("title");
dupes("description");

// ---- 3. App.jsx routes vs the map -----------------------------------------------------------
const appSource = fs.readFileSync(path.join(root, "src", "App.jsx"), "utf8");
const appRoutes = new Set();
{
  const noComments = appSource.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of noComments.matchAll(/<Route\b[^>]*?\bpath\s*=\s*["']([^"']+)["']/g)) appRoutes.add(m[1]);
}
const redirectFroms = new Set(REDIRECTS.map((r) => r.from));
for (const p of appRoutes) {
  if (!p.startsWith("/") || p.includes(":") || p.includes("*")) continue; // nested/dynamic/catch-all
  if (p !== p.toLowerCase()) err(`[routes] App.jsx route "${p}" must be lowercase (add a CASE_REDIRECTS entry for the old URL)`);
  const lower = p.toLowerCase();
  if (!SEO_ROUTES[lower] && !isNoindexPath(lower) && !redirectFroms.has(lower)) {
    err(`[routes] App.jsx route "${p}" has no entry in src/seo/routes.js (add metadata, or mark it non-public)`);
  }
}
for (const key of indexable) {
  if (!appRoutes.has(key)) err(`[routes] map entry "${key}" is indexable but App.jsx has no such <Route> (it would be a dead sitemap URL)`);
}

// ---- 4. redirects ---------------------------------------------------------------------------
const toSet = new Set();
for (const { from, to } of [...REDIRECTS, ...CASE_REDIRECTS]) {
  if (from === to) err(`[redirect] "${from}" redirects to itself`);
  if (SEO_ROUTES[from]) err(`[redirect] source "${from}" still has a metadata entry (it must not be indexable)`);
  if (appRoutes.has(from) && !redirectFroms.has(from)) err(`[redirect] source "${from}" is still a live <Route> in App.jsx`);
  // A target is an indexable map route, or a Super Admin blog post listed in BLOG_REDIRECT_TARGETS (verified with --dist).
  if (!isIndexable(to) && !BLOG_REDIRECT_TARGETS.includes(to)) err(`[redirect] target "${to}" (from "${from}") is not an indexable route in the map (nor in BLOG_REDIRECT_TARGETS)`);
  toSet.add(to);
}
for (const to of BLOG_REDIRECT_TARGETS) {
  if (SEO_ROUTES[to] || appRoutes.has(to)) err(`[redirect] BLOG_REDIRECT_TARGETS "${to}" is a static route; list only blog posts there`);
}
// The redirect source written into App.jsx as a literal <Route> would win over the in-app <Navigate>.
for (const { from } of REDIRECTS) {
  if (appRoutes.has(from)) err(`[redirect] source "${from}" still has its own <Route path> in App.jsx`);
}
for (const { from } of [...REDIRECTS, ...CASE_REDIRECTS]) {
  if (toSet.has(from)) err(`[redirect] chain: "${from}" is both a source and a target`);
}
for (const { from, to } of CASE_REDIRECTS) {
  if (from.toLowerCase() !== to) err(`[redirect] case redirect "${from}" must target its lowercase form "${from.toLowerCase()}"`);
}

const renderYaml = fs.readFileSync(path.join(root, "render.yaml"), "utf8");
{
  const yamlRoutes = [];
  const re = /-\s*type:\s*(\w+)\s*\n\s*source:\s*(\S+)\s*\n\s*destination:\s*(\S+)/g;
  let m;
  while ((m = re.exec(renderYaml))) yamlRoutes.push({ type: m[1], source: m[2], destination: m[3], at: m.index });
  const yamlRedirects = yamlRoutes.filter((r) => r.type === "redirect");
  const want = [...REDIRECTS, ...CASE_REDIRECTS];
  for (const { from, to } of want) {
    const hit = yamlRedirects.find((r) => r.source === from);
    if (!hit) err(`[render.yaml] missing 301 redirect ${from} -> ${to}`);
    else if (hit.destination !== to) err(`[render.yaml] redirect ${from} points to ${hit.destination}, expected ${to}`);
  }
  for (const r of yamlRedirects) {
    if (!want.some((w) => w.from === r.source)) err(`[render.yaml] redirect ${r.source} is not in src/seo/redirects.js`);
  }
  // Rewrites: only app-only routes load the SPA shell. A catch-all would turn every unknown URL
  // into a soft 404, so it is forbidden; unknown URLs must fall through to dist/404.html.
  const rewrites = yamlRoutes.filter((r) => r.type === "rewrite");
  if (rewrites.some((r) => r.source === "/*" || r.source === "*")) {
    err(`[render.yaml] catch-all rewrite found; unknown URLs must return a real 404 (dist/404.html)`);
  }
  for (const r of rewrites) {
    if (r.destination !== "/200.html") err(`[render.yaml] rewrite ${r.source} must point at /200.html (the SPA shell), not ${r.destination}`);
  }
  const rewriteSources = new Set(rewrites.map((r) => r.source));
  for (const p of NOINDEX_PREFIXES) {
    for (const src of [p, p + "/*"]) {
      if (!rewriteSources.has(src)) err(`[render.yaml] non-public route ${src} has no rewrite to the SPA shell (it would 404)`);
    }
  }
  for (const p of NOINDEX_EXACT) {
    if (!rewriteSources.has(p)) err(`[render.yaml] non-public route ${p} has no rewrite to the SPA shell (it would 404)`);
  }
  const firstRewrite = rewrites[0];
  if (firstRewrite && yamlRedirects.some((r) => r.at > firstRewrite.at)) {
    err(`[render.yaml] redirects must come before the rewrites`);
  }
}

// ---- 4b. cache headers in render.yaml ------------------------------------------------------------
{
  const headers = [];
  const re = /-\s*path:\s*(\S+)\s*\n\s*name:\s*(\S+)\s*\n\s*value:\s*(.+)/g;
  let m;
  while ((m = re.exec(renderYaml))) headers.push({ path: m[1], name: m[2], value: m[3].trim().replace(/^"(.*)"$/, "$1") });
  const cache = headers.filter((h) => h.name.toLowerCase() === "cache-control");
  const assets = cache.find((h) => h.path === "/assets/*");
  if (!assets || !/max-age=31536000/.test(assets.value) || !/immutable/.test(assets.value)) {
    err(`[render.yaml] /assets/* must send "Cache-Control: public, max-age=31536000, immutable" (hashed files)`);
  }
  for (const h of cache) {
    const age = Number((/max-age=(\d+)/.exec(h.value) || [])[1] || 0);
    if (age > 0 && !(h.path === "/assets/*" || h.path.startsWith("/fonts/"))) {
      err(`[render.yaml] ${h.path} has a long cache (${h.value}); only hashed assets may be cached (HTML, sitemap and robots must revalidate)`);
    }
  }
  for (const p of ["/sitemap.xml", "/robots.txt"]) {
    const h = cache.find((x) => x.path === p);
    if (!h || !/max-age=0/.test(h.value)) err(`[render.yaml] ${p} must revalidate (Cache-Control max-age=0)`);
  }
}

// ---- 5. index.html must not carry page-level tags again -------------------------------------
{
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const banned = [
    [/<link[^>]+rel=["']canonical["']/i, "canonical link"],
    [/<meta[^>]+name=["']description["']/i, "meta description"],
    [/<meta[^>]+name=["']robots["']/i, "meta robots"],
    [/<meta[^>]+property=["']og:/i, "og:* tag"],
    [/<meta[^>]+name=["']twitter:/i, "twitter:* tag"],
  ];
  for (const [re, label] of banned) {
    if (re.test(html)) err(`[index.html] static ${label} found; page tags must come from src/seo/routes.js`);
  }
}

// ---- 6. built output (sitemap, robots.txt, prerendered head tags) ----------------------------
// --out=<folder> picks the build to check (dist/ for .co, dist-in/ for .in); the expected domain is SITE_ORIGIN, i.e.
// the VITE_SITE_ORIGIN of that build. --mode=<mode> (default production) decides what robots.txt must say.
const attrsOf = (tag) =>
  Object.fromEntries([...tag.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map((m) => [m[1].toLowerCase(), m[2].replace(/&amp;/g, "&")]));
const decodeEntities = (t) =>
  t.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const h1Texts = (html) =>
  [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim());
const h1Pages = {};
const tagsOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => attrsOf(m[0]));

// Head tags every indexable page must carry for this domain: canonical, og:url, og:locale and the three hreflang links.
function checkDomainTags(key, html, label) {
  const want = SITE_ORIGIN + key;
  const links = tagsOf(html, "link");
  const metas = tagsOf(html, "meta");
  const ogUrl = metas.filter((m) => m.property === "og:url");
  if (ogUrl.length !== 1 || ogUrl[0].content !== want) err(`[${label}] ${key} og:url is ${ogUrl.map((m) => m.content).join(", ") || "missing"}, expected ${want}`);
  const ogLocale = metas.filter((m) => m.property === "og:locale");
  if (ogLocale.length !== 1 || ogLocale[0].content !== OG_LOCALE) err(`[${label}] ${key} og:locale is ${ogLocale.map((m) => m.content).join(", ") || "missing"}, expected ${OG_LOCALE}`);
  const alternates = links.filter((l) => l.rel === "alternate" && l.hreflang);
  const expected = hreflangLinks(key);
  const got = alternates.map((l) => `${l.hreflang} ${l.href}`).sort();
  const exp = expected.map((l) => `${l.hrefLang} ${l.href}`).sort();
  if (got.join("|") !== exp.join("|")) err(`[${label}] ${key} hreflang is [${got.join("; ")}], expected [${exp.join("; ")}]`);
  const otherOrigin = SITE_ORIGIN === CO_ORIGIN ? IN_ORIGIN : CO_ORIGIN;
  for (const l of links.filter((x) => x.rel === "canonical")) {
    if (l.href.startsWith(otherOrigin)) err(`[${label}] ${key} canonical points to the other domain (${l.href})`);
  }
}

if (checkDist) {
  const outArg = process.argv.find((a) => a.startsWith("--out="));
  const distDir = path.resolve(root, outArg ? outArg.slice("--out=".length) : "dist");
  const distRel = path.relative(root, distDir) || ".";
  const modeArg = process.argv.find((a) => a.startsWith("--mode="));
  const isProduction = (modeArg ? modeArg.slice("--mode=".length) : "production") === "production";

  const robotsFile = path.join(distDir, "robots.txt");
  if (!fs.existsSync(robotsFile)) err(`[robots] ${distRel}/robots.txt not found`);
  else {
    const robots = fs.readFileSync(robotsFile, "utf8");
    if (!isProduction) {
      if (robots.trim() !== "User-agent: *\nDisallow: /") err(`[robots] ${distRel}/robots.txt of a non-production build must be exactly "User-agent: *" + "Disallow: /"`);
    } else {
      const sitemaps = [...robots.matchAll(/^Sitemap:\s*(\S+)/gim)].map((m) => m[1]);
      if (sitemaps.length !== 1 || sitemaps[0] !== `${SITE_ORIGIN}/sitemap.xml`) err(`[robots] ${distRel}/robots.txt Sitemap is ${sitemaps.join(", ") || "missing"}, expected ${SITE_ORIGIN}/sitemap.xml`);
      if (/^Disallow:\s*\/\s*$/m.test(robots)) err(`[robots] ${distRel}/robots.txt of a production build blocks the whole site`);
    }
  }

  const sitemapFile = path.join(distDir, "sitemap.xml");
  if (!fs.existsSync(sitemapFile)) err(`[sitemap] ${distRel}/sitemap.xml not found`);
  else {
    const xml = fs.readFileSync(sitemapFile, "utf8");
    const manifestFile = path.join(distDir, ".prerender-manifest.json");
    const dynamicRoutes = fs.existsSync(manifestFile)
      ? new Set(JSON.parse(fs.readFileSync(manifestFile, "utf8")).map((e) => e.route))
      : new Set();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
    const seen = new Set();
    for (const loc of locs) {
      if (seen.has(loc)) err(`[sitemap] duplicate <loc> ${loc}`);
      seen.add(loc);
      if (!loc.startsWith(SITE_ORIGIN)) {
        err(`[sitemap] ${loc} is not on ${SITE_ORIGIN}`);
        continue;
      }
      const p = loc.slice(SITE_ORIGIN.length) || "/";
      if (!isIndexable(p) && !dynamicRoutes.has(p)) err(`[sitemap] ${loc} is not an indexable route`);
    }
    if (locs.length !== indexable.length + dynamicRoutes.size) {
      err(`[sitemap] ${locs.length} URLs but ${indexable.length} indexable routes in the map + ${dynamicRoutes.size} prerendered blog/doctor pages`);
    }
    // Every indexable route must have been prerendered with its own content.
    for (const key of indexable) {
      const file = key === "/" ? path.join(distDir, "index.html") : path.join(distDir, key.slice(1), "index.html");
      if (!fs.existsSync(file)) {
        err(`[prerender] ${key} has no prerendered HTML (${path.relative(root, file)})`);
        continue;
      }
      const html = fs.readFileSync(file, "utf8");
      if (!html.includes("data-prerendered")) err(`[prerender] ${key} HTML is not marked data-prerendered`);
      const canonical = html.match(/<link[^>]*\srel="canonical"[^>]*\shref="([^"]+)"/);
      const want = SITE_ORIGIN + (SEO_ROUTES[key].canonical || key);
      if (!canonical || canonical[1].replace(/&amp;/g, "&") !== want) err(`[prerender] ${key} canonical is ${canonical && canonical[1]}, expected ${want}`);
      const count = (re) => (html.match(re) || []).length;
      const once = [
        ["<title>", count(/<title[\s>]/g)],
        ["canonical link", count(/<link[^>]*\srel="canonical"/g)],
        ["meta description", count(/<meta[^>]*\sname="description"/g)],
        ["meta robots", count(/<meta[^>]*\sname="robots"/g)],
      ];
      for (const [label, n] of once) if (n !== 1) err(`[prerender] ${key} has ${n} ${label} tags in the raw HTML (expected exactly 1)`);
      if ((html.match(/<h1[\s>]/g) || []).length < 1) warn(`[prerender] ${key} has no <h1> in the raw HTML`);
      for (const h1 of h1Texts(html)) (h1Pages[h1.toLowerCase()] ||= []).push(key);
      const faqBlocks = count(/"@type":"FAQPage"/g);
      if (faqBlocks > 1) err(`[schema] ${key} has ${faqBlocks} FAQPage blocks (expected at most 1)`);
      checkDomainTags(SEO_ROUTES[key].canonical || key, html, "prerender");
    }
    // Prerendered database blog posts: canonical, og:url, og:locale and hreflang for this domain too.
    for (const route of dynamicRoutes) {
      const file = path.join(distDir, route.slice(1), "index.html");
      if (!fs.existsSync(file)) {
        err(`[prerender] blog ${route} is in the manifest but has no HTML (${path.relative(root, file)})`);
        continue;
      }
      const html = fs.readFileSync(file, "utf8");
      const canonical = tagsOf(html, "link").filter((l) => l.rel === "canonical");
      if (canonical.length !== 1 || canonical[0].href !== SITE_ORIGIN + route) err(`[prerender] blog ${route} canonical is ${canonical.map((l) => l.href).join(", ") || "missing"}, expected ${SITE_ORIGIN + route}`);
      checkDomainTags(route, html, "prerender blog");
      // Database posts are edited in the Super Admin panel, so long titles/descriptions are warnings, not errors.
      const title = decodeEntities((html.match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || "");
      const desc = decodeEntities(tagsOf(html, "meta").find((m) => m.name === "description")?.content || "");
      if (title.length > MAX_TITLE) warn(`[meta] blog ${route} title is ${title.length} chars (max ${MAX_TITLE}; edit it in the admin panel)`);
      if (desc.length > MAX_DESC) warn(`[meta] blog ${route} description is ${desc.length} chars (max ${MAX_DESC}; edit it in the admin panel)`);
    }
    // Blog list pages /blogs/page/N: indexable, self-canonical, prev/next chain, never in the sitemap.
    const listDir = path.join(distDir, "blogs", "page");
    const listPages = fs.existsSync(listDir)
      ? fs.readdirSync(listDir).filter((n) => /^\d+$/.test(n)).map(Number).sort((a, b) => a - b)
      : [];
    listPages.forEach((n, i) => {
      if (n !== i + 2) err(`[pagination] ${distRel}/blogs/page/ has a gap: expected page ${i + 2}, found ${n}`);
    });
    const lastListPage = listPages.length ? listPages[listPages.length - 1] : 1;
    const listHref = (n) => SITE_ORIGIN + (n > 1 ? `/blogs/page/${n}` : "/blogs");
    for (let n = 1; n <= lastListPage; n++) {
      const route = n > 1 ? `/blogs/page/${n}` : "/blogs";
      const file = path.join(distDir, route.slice(1), "index.html");
      if (!fs.existsSync(file)) continue; // page 1 is reported by the map checks above
      const html = fs.readFileSync(file, "utf8");
      const links = tagsOf(html, "link");
      const rel = (r) => links.filter((l) => l.rel === r).map((l) => l.href);
      if (n > 1) {
        const canonical = rel("canonical");
        if (canonical.length !== 1 || canonical[0] !== SITE_ORIGIN + route) err(`[pagination] ${route} canonical is ${canonical.join(", ") || "missing"}`);
        if (/noindex/i.test(tagsOf(html, "meta").find((m) => m.name === "robots")?.content || "")) err(`[pagination] ${route} is noindex`);
        if (seen.has(SITE_ORIGIN + route)) err(`[pagination] ${route} is listed in ${distRel}/sitemap.xml`);
        checkDomainTags(route, html, "pagination");
      }
      const wantPrev = n > 1 ? [listHref(n - 1)] : [];
      const wantNext = n < lastListPage ? [listHref(n + 1)] : [];
      if (JSON.stringify(rel("prev")) !== JSON.stringify(wantPrev)) err(`[pagination] ${route} rel=prev is ${rel("prev").join(", ") || "missing"}, expected ${wantPrev.join(", ") || "none"}`);
      if (JSON.stringify(rel("next")) !== JSON.stringify(wantNext)) err(`[pagination] ${route} rel=next is ${rel("next").join(", ") || "missing"}, expected ${wantNext.join(", ") || "none"}`);
      for (let m = 1; m <= lastListPage; m++) {
        const href = m > 1 ? `/blogs/page/${m}` : "/blogs";
        if (!html.includes(`href="${href}"`)) err(`[pagination] ${route} does not link to ${href}`);
      }
    }
    if (dynamicRoutes.size > 9 && !listPages.length) warn(`[pagination] more than 9 blog posts but no /blogs/page/N pages were prerendered`);

    // Every indexable map page needs its own H1.
    for (const [h1, pages] of Object.entries(h1Pages)) {
      if (pages.length > 1) err(`[h1] "${h1}" is the H1 of ${pages.length} pages: ${pages.join(", ")}`);
    }
    // Redirect sources must not exist as pages (a real file wins over a host redirect) nor be in the sitemap; blog
    // posts that are redirect targets must exist.
    for (const { from } of REDIRECTS) {
      if (seen.has(SITE_ORIGIN + from)) err(`[redirect] source ${from} is listed in ${distRel}/sitemap.xml`);
      if (fs.existsSync(path.join(distDir, from.slice(1), "index.html")) || fs.existsSync(path.join(distDir, `${from.slice(1)}.html`))) {
        err(`[redirect] source ${from} was prerendered into ${distRel}/ (the file would be served instead of the 301)`);
      }
    }
    for (const to of BLOG_REDIRECT_TARGETS) {
      if (dynamicRoutes.size === 0) warn(`[redirect] blog posts were not prerendered (PRERENDER_SKIP_API?): cannot verify redirect target ${to}`);
      else if (!dynamicRoutes.has(to)) err(`[redirect] target ${to} is not a published, prerendered blog post in ${distRel}/`);
    }
    if (!fs.existsSync(path.join(distDir, "404.html"))) err(`[prerender] ${distRel}/404.html is missing`);
    for (const m of xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1])) err(`[sitemap] bad lastmod "${m[1]}"`);
    }
  }
}

// ---- report ----------------------------------------------------------------------------------
if (warnings.length) {
  console.warn(`SEO check: ${warnings.length} warning(s)`);
  for (const w of warnings.slice(0, 15)) console.warn("  warn  " + w);
  if (warnings.length > 15) console.warn(`  ... and ${warnings.length - 15} more`);
}
if (errors.length) {
  console.error(`\nSEO check FAILED: ${errors.length} error(s)`);
  for (const e of errors) console.error("  error " + e);
  process.exit(1);
}
console.log(
  `SEO check passed: ${indexable.length} indexable routes, ${Object.keys(SEO_ROUTES).length - indexable.length} non-public entries, ` +
    `${REDIRECTS.length + CASE_REDIRECTS.length} redirects${checkDist ? ", sitemap verified" : ""}.`
);
