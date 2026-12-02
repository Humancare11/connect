// Builds the website twice from the same code: once per domain. Content and prices are the same; what differs is the
// domain in every canonical, og:url, hreflang-independent JSON-LD URL, sitemap.xml and robots.txt (src/seo/routes.js
// reads VITE_SITE_ORIGIN).
//
//   .co (global)  https://humancareconnect.co  ->  dist/      (+ dist-ssr/,    the server bundle used to prerender)
//   .in (India)   https://humancareconnect.in  ->  dist-in/   (+ dist-ssr-in/)
//
//   node scripts/build-sites.mjs --mode=production      (npm run build / build:prod)
//   node scripts/build-sites.mjs --mode=uat             (npm run build:uat;  robots.txt = Disallow: / for both)
//   node scripts/build-sites.mjs --mode=development     (npm run build:local)
//   ... --only=co | --only=in                            build one domain only
//
// Per domain this runs exactly the steps the build scripts ran before: vite client build, CSS prefix check, SSR
// build, the SPA shell copy (200.html), prerender, sitemap + robots.txt, and the SEO check of the built folder.
// The source-level SEO check runs once, first. Any failing step stops the build (exit 1).
// Nothing here changes how the site reaches the API: VITE_API_URL and friends come from the same .env.<mode> files.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : fallback;
};
const mode = arg("mode", "production");
const only = arg("only", "");

export const SITES = [
  { key: "co", origin: "https://humancareconnect.co", out: "dist", ssrOut: "dist-ssr" },
  { key: "in", origin: "https://humancareconnect.in", out: "dist-in", ssrOut: "dist-ssr-in" },
];

const vite = path.join(root, "node_modules", "vite", "bin", "vite.js");

function run(label, args, env = {}) {
  console.log(`\n[build-sites] ${label}\n> node ${args.map((a) => path.relative(root, a) || a).join(" ")}`);
  const res = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (res.status !== 0) {
    console.error(`\n[build-sites] FAILED: ${label} (exit ${res.status ?? res.signal})`);
    process.exit(1);
  }
}

const sites = SITES.filter((s) => !only || s.key === only);
if (!sites.length) {
  console.error(`[build-sites] --only must be one of: ${SITES.map((s) => s.key).join(", ")}`);
  process.exit(1);
}

const started = Date.now();
run("SEO check (sources)", ["scripts/check-seo.mjs"]);

for (const site of sites) {
  const env = { VITE_SITE_ORIGIN: site.origin };
  const tag = `${site.key} (${site.origin} -> ${site.out}/)`;
  run(`${tag}: client build`, [vite, "build", "--mode", mode, "--outDir", site.out], env);
  run(`${tag}: CSS prefix check`, ["scripts/check-css-prefixes.mjs", site.out], env);
  run(`${tag}: SSR build`, [vite, "build", "--ssr", "src/entry-server.jsx", "--outDir", site.ssrOut, "--mode", mode], env);
  // The untouched client index.html is the SPA shell for app-only routes (dashboards, login, booking, ...).
  fs.copyFileSync(path.join(root, site.out, "index.html"), path.join(root, site.out, "200.html"));
  run(`${tag}: prerender`, ["scripts/prerender.mjs", `--mode=${mode}`, `--out=${site.out}`, `--ssr-out=${site.ssrOut}`], env);
  run(`${tag}: sitemap + robots.txt`, ["scripts/generate-sitemap.mjs", `--mode=${mode}`, `--out=${site.out}`], env);
  run(`${tag}: SEO check (built folder)`, ["scripts/check-seo.mjs", "--dist", `--out=${site.out}`, `--mode=${mode}`], env);
}

console.log(`\n[build-sites] done in ${((Date.now() - started) / 1000).toFixed(0)}s: ${sites.map((s) => `${s.out}/ (${s.origin})`).join(", ")}`);
