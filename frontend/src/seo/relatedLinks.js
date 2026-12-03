// Related-links blocks (components/RelatedLinks): a few crawlable links from each page to its neighbours, so that every
// public page is reachable through plain <a href> links in the prerendered HTML ("0 orphans").
//
// Nothing here is hand-picked per page. Each family of pages is put in a fixed order (a ring) and every page links to the
// next few pages of its ring, so every member of a ring gets links from the members before it:
//   condition pages  ring per category (src/data/searchIndex.js), sorted by specialty then path; plus the specialty hub
//   service pages    ring of the service pages below; plus "all services" and the telehealth consent page
//   category hubs    ring of the categories; plus /categories
//   articles         ring of the hand-written articles, plus up to 3 condition pages whose name is in the article's title
// Only indexable pages of the SEO map are ever linked. At most 10 links per block.
import { categories as INDEX_CATEGORIES, specialties as INDEX_SPECIALTIES, conditions as INDEX_CONDITIONS } from "../data/searchIndex.js";
import { SEO_ROUTES, isIndexable } from "./routes.js";

const NEXT = 5; // ring neighbours linked from each page
const MAX_LINKS = 10;

// Condition-type pages that are not in searchIndex.js; the category is the one App.jsx gives the page (categoryId).
const EXTRA_CONDITIONS = [{ route: "/burnout", title: "Burnout", category: "mental-health", specialty: "" }];

// Service pages (the "service" pages of src/utils/pageIdentity.js plus the other bookable services), in a fixed order.
const SERVICE_PAGES = [
  ["/general-consultation", "General Consultation"],
  ["/primary-care-provider", "Primary Care Provider"],
  ["/online-prescription-refills", "Online Prescription Refills"],
  ["/online-second-medical-opinion", "Online Second Medical Opinion"],
  ["/doctors-note", "Doctor's Note"],
  ["/doctors-note-sick-notes", "Doctor's Note & Sick Notes"],
  ["/fit-to-fly-certificate", "Fit to Fly Certificate"],
  ["/lab-requisitions", "Lab Requisitions"],
  ["/chronic-care-management", "Chronic Care Management"],
  ["/weight-loss-programs", "Weight Loss Programs"],
  ["/service-sexual-health", "Sexual Health Services"],
  ["/corporates", "Corporate Telemedicine"],
];

// The hand-written article pages (pages/Blogs/*, the BLOG_PATHS of src/utils/pageIdentity.js that still exist).
const ARTICLE_PAGES = [
  "/what-is-telemedicine",
  "/telemedicine-services",
  "/how-does-a-telemedicine-appointment-work",
  "/online-doctor-consultation",
  "/top-telemedicine-platforms-providers",
  "/is-telemedicine-safe",
  "/telemedicine-vs-in-person-doctor-visits",
  "/telemedicine-cost-usa",
  "/are-online-doctors-real-doctors",
  "/future-of-telemedicine",
  "/migraine-vs-headache-symptoms-causes-differences-and-treatment-options",
  "/telehealth-for-hypertension",
];

const shortTitle = (route) => String(SEO_ROUTES[route]?.title || route).split(" | ")[0].trim();
const link = (href, label) => ({ href, label });
const ring = (list, index, count) => {
  const out = [];
  for (let k = 1; k <= Math.min(count, list.length - 1); k++) out.push(list[(index + k) % list.length]);
  return out;
};
const capped = (links) => {
  const seen = new Set();
  return links.filter((l) => l && !seen.has(l.href) && seen.add(l.href)).slice(0, MAX_LINKS);
};

// ---- condition rings --------------------------------------------------------------------------------------------
// Condition pages of the SEO map at /<category>/<specialty>/<condition> that searchIndex.js does not list (e.g. the
// mental-health ones): grouped by their path, named by their page title.
const indexRoutes = new Set(INDEX_CONDITIONS.map((c) => c.route));
const MAP_CONDITIONS = Object.keys(SEO_ROUTES)
  .filter((route) => route.split("/").length === 4 && !indexRoutes.has(route) && isIndexable(route))
  .map((route) => {
    const [, category, specialty] = route.split("/");
    return { route, title: shortTitle(route), category, specialty };
  });
const conditionPages = [...INDEX_CONDITIONS, ...MAP_CONDITIONS, ...EXTRA_CONDITIONS].filter((c) => isIndexable(c.route));
const byRoute = new Map();
for (const c of conditionPages) if (!byRoute.has(c.route)) byRoute.set(c.route, c);
const conditionRings = new Map(); // category -> [condition]
for (const c of byRoute.values()) {
  if (!conditionRings.has(c.category)) conditionRings.set(c.category, []);
  conditionRings.get(c.category).push(c);
}
for (const list of conditionRings.values()) {
  list.sort((a, b) => (a.specialty || "").localeCompare(b.specialty || "") || a.route.localeCompare(b.route));
}
const hubFor = (c) => {
  const specialty = INDEX_SPECIALTIES.find((s) => s.id === c.specialty && (!s.category || s.category === c.category));
  if (specialty && isIndexable(specialty.route)) return link(specialty.route, specialty.title);
  const parent = c.route.split("/").slice(0, -1).join("/");
  if (parent && isIndexable(parent)) return link(parent, shortTitle(parent));
  const category = INDEX_CATEGORIES.find((k) => k.id === c.category);
  if (category && isIndexable(category.route)) return link(category.route, category.title);
  if (isIndexable(`/${c.category}`)) return link(`/${c.category}`, shortTitle(`/${c.category}`));
  return null;
};

// ---- other rings ------------------------------------------------------------------------------------------------
const services = SERVICE_PAGES.filter(([route]) => isIndexable(route));
const categoryHubs = INDEX_CATEGORIES.filter((k) => isIndexable(k.route));
const articles = ARTICLE_PAGES.filter((route) => isIndexable(route));

// Condition pages whose name appears as a whole word in a title (longest names first), for article blocks.
const conditionNames = [...byRoute.values()]
  .filter((c) => c.title && c.title.length >= 3)
  .sort((a, b) => b.title.length - a.title.length);
export function conditionsMentionedIn(text, limit = 3) {
  const hay = ` ${String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  const out = [];
  for (const c of conditionNames) {
    const name = c.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (name && hay.includes(` ${name} `) && !out.some((o) => o.title === c.title)) out.push(c);
    if (out.length >= limit) break;
  }
  return out.map((c) => link(c.route, c.title));
}

// The block for an article: the next 3 hand-written articles (from `seed`'s place in the ring, or a stable spot for a
// Super Admin post), up to 3 condition pages named in its title, else General Consultation; and About us.
export function articleLinks(path, title) {
  const index = articles.indexOf(path);
  let start = index;
  if (start < 0) {
    let h = 0;
    for (const ch of String(path)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    start = articles.length ? h % articles.length : 0;
  }
  const others = articles.length ? (index >= 0 ? ring(articles, index, 3) : [0, 1, 2].map((k) => articles[(start + k) % articles.length])) : [];
  const conditions = conditionsMentionedIn(title || shortTitle(path));
  const fallback = isIndexable("/general-consultation") ? [link("/general-consultation", "General Consultation")] : [];
  return {
    heading: "Related reading",
    links: capped([
      ...others.filter((r) => r !== path).map((r) => link(r, shortTitle(r))),
      ...(conditions.length ? conditions : fallback),
      isIndexable("/about-us") ? link("/about-us", "About Humancare Connect") : null,
    ]),
  };
}

// The block for a page of the SEO map, or null when it has none.
export function relatedLinksFor(path) {
  const condition = byRoute.get(path);
  if (condition) {
    const list = conditionRings.get(condition.category);
    const next = ring(list, list.indexOf(condition), NEXT);
    return { heading: "Related conditions", links: capped([hubFor(condition), ...next.map((c) => link(c.route, c.title))]) };
  }
  const serviceIndex = services.findIndex(([route]) => route === path);
  if (serviceIndex >= 0) {
    return {
      heading: "More services",
      links: capped([
        ...ring(services, serviceIndex, NEXT).map(([route, label]) => link(route, label)),
        isIndexable("/medical-services") ? link("/medical-services", "All services") : null,
        isIndexable("/telehealth-informed-consent") ? link("/telehealth-informed-consent", "Telehealth Informed Consent") : null,
      ]),
    };
  }
  const categoryIndex = categoryHubs.findIndex((k) => k.route === path);
  if (categoryIndex >= 0) {
    return {
      heading: "Other care categories",
      links: capped([
        ...ring(categoryHubs, categoryIndex, NEXT).map((k) => link(k.route, k.title)),
        isIndexable("/categories") ? link("/categories", "All categories") : null,
      ]),
    };
  }
  if (articles.includes(path)) return articleLinks(path);
  return null;
}
