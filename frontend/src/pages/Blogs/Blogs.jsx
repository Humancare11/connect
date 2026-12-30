import { useState, useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import "./Blogs.css";
import SEO from "../../components/Seo";
import { fetchBlogs, blogImageSrc } from "../../api/blogApi";
import { usePrerendered } from "../../seo/prerenderData";
import { SITE_ORIGIN } from "../../seo/routes";
import { blogsPageHref, parseBlogsPage, blogsPageSeo } from "../../seo/blogPagination";

import heroBg from "../../assets/BannerImages/blog-banner.webp";

const CARDS_PER_PAGE = 9;

const categoryColors = {
  "Preventive Care": { bg: "#E6F5F3", text: "#0C8B7A" },
  Nutrition: { bg: "#FEF3E2", text: "#C97B1A" },
  "Mental Health": { bg: "#EEF2FF", text: "#4F46E5" },
  Paediatrics: { bg: "#FFF0F6", text: "#C2185B" },
  "Chronic Care": { bg: "#F0FDF4", text: "#16A34A" },
  Wellness: { bg: "#F0F9FF", text: "#0284C7" },
  "Digital Health": { bg: "#F5F3FF", text: "#7C3AED" },
};

const ALL_CATEGORIES = ["All"];
// Full category list kept for later — uncomment to restore all filters:
// const ALL_CATEGORIES = ["All", ...Object.keys(categoryColors)];

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { page: pageSegment } = useParams();
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Page 1 is /blogs, page N is /blogs/page/N (each one indexable, see src/seo/blogPagination.js). The old ?page=N
  // links still work: they are replaced by the path below.
  const fromPath = pageSegment !== undefined ? parseBlogsPage(pageSegment) : null;
  const pageParam = parseInt(searchParams.get("page") || "1", 10);
  const rawPage = pageSegment !== undefined ? fromPath || 1 : isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  // Each page's posts are fetched at build time and are already in the prerendered HTML (so the post links are
  // crawlable); start from them when they are for this page, then refresh from the API as before.
  const prerenderedData = usePrerendered("blogs:list");
  const prerenderedList = prerenderedData && Number(prerenderedData.page) === rawPage ? prerenderedData : null;
  const prerenderedKey = prerenderedList ? `${rawPage}||All` : null;
  const [data, setData] = useState(prerenderedList || { blogs: [], page: 1, total: 0, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState(prerenderedKey);

  useEffect(() => {
    // /blogs/page/1 and invalid page numbers go to /blogs; /blogs?page=N goes to /blogs/page/N.
    if (pageSegment !== undefined && !fromPath) navigate("/blogs", { replace: true });
    else if (pageSegment === undefined && searchParams.has("page")) {
      const next = new URLSearchParams(searchParams);
      next.delete("page");
      const query = next.toString();
      navigate(blogsPageHref(rawPage) + (query ? `?${query}` : ""), { replace: true });
    }
  }, [pageSegment, fromPath, searchParams, rawPage, navigate]);

  // Filtering (search) starts again from page 1.
  const resetToFirstPage = () => {
    if (pageSegment !== undefined) navigate("/blogs", { replace: true });
    else if (searchParams.has("page")) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("page");
      setSearchParams(nextParams, { replace: true });
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Blogs come from the API (published posts only); search and pagination are
  // done server-side.
  const requestKey = `${rawPage}|${debouncedSearch}|${activeCategory}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    fetchBlogs(
      {
        page: rawPage,
        limit: CARDS_PER_PAGE,
        search: debouncedSearch,
        category: activeCategory === "All" ? "" : activeCategory,
      },
      controller.signal,
    )
      .then((res) => {
        setData(res);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.code === "ERR_CANCELED") return;
        console.error("Failed to load blogs:", err);
        // Keep the prerendered page on screen if the refresh fails.
        if (!(prerenderedList && requestKey === prerenderedKey)) setData({ blogs: [], page: 1, total: 0, totalPages: 1 });
        setLoadedKey(requestKey);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, rawPage, debouncedSearch, activeCategory]);

  // Same card shape as before. Category is intentionally not mapped: the list
  // cards do not show a category badge (it appears on the article page only).
  const visibleBlogs = data.blogs.map((b) => ({
    id: b.id,
    title: b.title,
    description: b.description,
    image: blogImageSrc(b.image),
    path: b.path,
  }));
  const totalPages = Math.max(1, data.totalPages);
  const currentPage = Math.min(rawPage, totalPages);

  useEffect(() => {
    if (currentPage > 1) {
      const timer = setTimeout(() => {
        document
          .getElementById("blog-grid")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [currentPage]);

  // eslint-disable-next-line no-unused-vars
  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    resetToFirstPage();
  };

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    resetToFirstPage();
  };

  const goTo = (page) => {
    if (page < 1 || page > totalPages) return;
    navigate(blogsPageHref(page) + (searchParams.toString() ? `?${searchParams}` : ""));
    document
      .getElementById("blog-grid")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Page N > 1 has its own title and description; prev/next point at the neighbouring pages (unfiltered list only).
  const outOfRange = !loading && rawPage > totalPages;
  const pageSeo = rawPage > 1 ? { ...blogsPageSeo(rawPage), ...(outOfRange ? { robots: "noindex, follow" } : {}) } : {};
  const showRelLinks = !debouncedSearch && activeCategory === "All" && (pageSegment === undefined || fromPath);

  return (
    <>
      <SEO {...pageSeo} />
      {showRelLinks && (
        <Helmet>
          {currentPage > 1 && <link rel="prev" href={SITE_ORIGIN + blogsPageHref(currentPage - 1)} />}
          {currentPage < totalPages && <link rel="next" href={SITE_ORIGIN + blogsPageHref(currentPage + 1)} />}
        </Helmet>
      )}
      <div className="blog-page">
        {/* ── HERO ── */}
        <section>
          <div
            className="corp-hero"
            style={{
              backgroundImage: `
                linear-gradient(
                  rgba(51, 71, 121, 0.75),
                  rgba(0, 0, 0, 0.75)
                ),
                url(${heroBg})
              `,
            }}
          >
            <div className="corp-hero-inner">
              <h1>Stay Informed. Stay Healthy.</h1>
              <p>
                Explore expert guidance, practical wellness tips, and trusted
                healthcare information tailored to your everyday needs.
              </p>

              {/* Search bar */}
              <div className="hero-search" style={{ marginTop: "20px" }}>
                <svg
                  className="search-icon"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  placeholder="Search articles…"
                  value={searchQuery}
                  onChange={handleSearch}
                  className="hero-search-input"
                  aria-label="Search articles"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => {
                      setSearchQuery("");
                      resetToFirstPage();
                    }}
                    aria-label="Clear search"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── CATEGORY FILTER (only "All" shown for now — ALL_CATEGORIES limits this) ── */}
        {/* <div className="filter-bar">
        <div className="filter-bar-inner">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-btn${activeCategory === cat ? " filter-btn--active" : ""}`}
              onClick={() => handleCategoryChange(cat)}
              style={
                activeCategory === cat && cat !== "All" && categoryColors[cat]
                  ? {
                      background: categoryColors[cat].bg,
                      color: categoryColors[cat].text,
                      borderColor: categoryColors[cat].text + "44",
                    }
                  : {}
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </div> */}

        {/* ── GRID SECTION ── */}
        <section className="blog-grid-section" id="blog-grid">
          <div className="section-header">
            <h2 className="section-title">Latest Articles</h2>
            <p className="section-sub">
              {!debouncedSearch && activeCategory === "All"
                ? "Stay informed with our most recent health guides"
                : `${data.total} article${data.total !== 1 ? "s" : ""} found`}
            </p>
          </div>

          {visibleBlogs.length > 0 ? (
            <div className="blog-grid">
              {visibleBlogs.map((blog) => {
                const color = categoryColors[blog.category] || {
                  bg: "#F4F7FB",
                  text: "#223A5E",
                };
                return (
                  <Link
                    to={blog.path}
                    state={{ fromPage: currentPage }}
                    className="blog-card"
                    key={blog.id}
                    aria-label={blog.title}
                  >
                    <article>
                      <div className="card-img-wrap">
                        <img decoding="async"
                          src={blog.image}
                          alt={blog.title}
                          className="card-img"
                          loading="lazy"
                        />
                        {blog.category && (
                          <span
                            className="card-category"
                            style={{ background: color.bg, color: color.text }}
                          >
                            {blog.category}
                          </span>
                        )}
                      </div>
                      <div className="card-body">
                        <h3 className="card-title">{blog.title}</h3>
                        <p className="card-desc">{blog.description}</p>
                      </div>
                    </article>
                  </Link>
                );
              })}
            </div>
          ) : loading ? null : (
            <div className="empty-state">
              <div className="empty-icon">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
              </div>
              <h3>No articles found</h3>
              <p>Try a different search term or category.</p>
              <button
                type="button"
                className="card-btn"
                onClick={() => {
                  setSearchQuery("");
                  resetToFirstPage();
                }}
              >
                Clear filters
              </button>
            </div>
          )}

          {/* Pagination — Prev / page numbers / Next, always visible at the bottom */}
          <div
            className="pagination"
            role="navigation"
            aria-label="Article pagination"
          >
            <button
              type="button"
              className="page-btn nav-btn"
              onClick={() => goTo(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path
                  d="M15 18l-6-6 6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Prev
            </button>

            {/* Page numbers are real links (/blogs, /blogs/page/N) so crawlers can reach every page of posts. */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Link
                key={page}
                to={blogsPageHref(page) + (searchParams.toString() ? `?${searchParams}` : "")}
                className={`page-btn num-btn${currentPage === page ? " active" : ""}`}
                onClick={() =>
                  document
                    .getElementById("blog-grid")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
              >
                {page}
              </Link>
            ))}

            <button
              type="button"
              className="page-btn nav-btn"
              onClick={() => goTo(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
            >
              Next
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path
                  d="M9 18l6-6-6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
