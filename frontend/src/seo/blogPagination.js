// Blog list pagination: page 1 is /blogs, page N (N >= 2) is /blogs/page/N.
//
// Every page is indexable with a self-referencing canonical and rel prev/next links (src/pages/Blogs/Blogs.jsx).
// The pages are prerendered (scripts/prerender.mjs) but deliberately NOT listed in the sitemap: they only exist so
// crawlers can reach every post through plain links.

export const BLOGS_PAGE_PREFIX = "/blogs/page/";

export function blogsPageHref(page) {
  return page > 1 ? `${BLOGS_PAGE_PREFIX}${page}` : "/blogs";
}

// "2" -> 2. Anything else ("1", "0", "02", "abc") -> null: page 1 lives at /blogs and there is one URL per page.
export function parseBlogsPage(segment) {
  return /^[1-9][0-9]{0,3}$/.test(String(segment)) && Number(segment) >= 2 ? Number(segment) : null;
}

export function blogsPageSeo(page) {
  return {
    title: `Healthcare & Wellness | Telemedicine Insights | Page ${page}`,
    description: `Page ${page} of our healthcare and telemedicine articles: trusted insights, wellness tips and expert guidance to help you make informed decisions about your health.`,
  };
}
