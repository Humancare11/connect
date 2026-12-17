import { s as SITE_ORIGIN } from "./routes-dH5PyfNK.js";
import { u as SEO } from "../entry-server.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { r as fetchBlogs, t as blogImageSrc } from "./blogApi-blOAncHG.js";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/seo/blogPagination.js
var BLOGS_PAGE_PREFIX = "/blogs/page/";
function blogsPageHref(page) {
	return page > 1 ? `${BLOGS_PAGE_PREFIX}${page}` : "/blogs";
}
function parseBlogsPage(segment) {
	return /^[1-9][0-9]{0,3}$/.test(String(segment)) && Number(segment) >= 2 ? Number(segment) : null;
}
function blogsPageSeo(page) {
	return {
		title: `Healthcare & Wellness | Telemedicine Insights | Page ${page}`,
		description: `Page ${page} of our healthcare and telemedicine articles: trusted insights, wellness tips and expert guidance to help you make informed decisions about your health.`
	};
}
//#endregion
//#region src/assets/BannerImages/blog-banner.webp
var blog_banner_default = "/assets/blog-banner-B9GQRfEF.webp";
//#endregion
//#region src/pages/Blogs/Blogs.jsx
var CARDS_PER_PAGE = 9;
var categoryColors = {
	"Preventive Care": {
		bg: "#E6F5F3",
		text: "#0C8B7A"
	},
	Nutrition: {
		bg: "#FEF3E2",
		text: "#C97B1A"
	},
	"Mental Health": {
		bg: "#EEF2FF",
		text: "#4F46E5"
	},
	Paediatrics: {
		bg: "#FFF0F6",
		text: "#C2185B"
	},
	"Chronic Care": {
		bg: "#F0FDF4",
		text: "#16A34A"
	},
	Wellness: {
		bg: "#F0F9FF",
		text: "#0284C7"
	},
	"Digital Health": {
		bg: "#F5F3FF",
		text: "#7C3AED"
	}
};
function BlogPage() {
	const [searchParams, setSearchParams] = useSearchParams();
	const navigate = useNavigate();
	const { page: pageSegment } = useParams();
	const [activeCategory, setActiveCategory] = useState("All");
	const [searchQuery, setSearchQuery] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const fromPath = pageSegment !== void 0 ? parseBlogsPage(pageSegment) : null;
	const pageParam = parseInt(searchParams.get("page") || "1", 10);
	const rawPage = pageSegment !== void 0 ? fromPath || 1 : isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
	const prerenderedData = usePrerendered("blogs:list");
	const prerenderedList = prerenderedData && Number(prerenderedData.page) === rawPage ? prerenderedData : null;
	const prerenderedKey = prerenderedList ? `${rawPage}||All` : null;
	const [data, setData] = useState(prerenderedList || {
		blogs: [],
		page: 1,
		total: 0,
		totalPages: 1
	});
	const [loadedKey, setLoadedKey] = useState(prerenderedKey);
	useEffect(() => {
		if (pageSegment !== void 0 && !fromPath) navigate("/blogs", { replace: true });
		else if (pageSegment === void 0 && searchParams.has("page")) {
			const next = new URLSearchParams(searchParams);
			next.delete("page");
			const query = next.toString();
			navigate(blogsPageHref(rawPage) + (query ? `?${query}` : ""), { replace: true });
		}
	}, [
		pageSegment,
		fromPath,
		searchParams,
		rawPage,
		navigate
	]);
	const resetToFirstPage = () => {
		if (pageSegment !== void 0) navigate("/blogs", { replace: true });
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
	const requestKey = `${rawPage}|${debouncedSearch}|${activeCategory}`;
	const loading = loadedKey !== requestKey;
	useEffect(() => {
		const controller = new AbortController();
		fetchBlogs({
			page: rawPage,
			limit: CARDS_PER_PAGE,
			search: debouncedSearch,
			category: activeCategory === "All" ? "" : activeCategory
		}, controller.signal).then((res) => {
			setData(res);
			setLoadedKey(requestKey);
		}).catch((err) => {
			if (controller.signal.aborted || err?.code === "ERR_CANCELED") return;
			console.error("Failed to load blogs:", err);
			if (!(prerenderedList && requestKey === prerenderedKey)) setData({
				blogs: [],
				page: 1,
				total: 0,
				totalPages: 1
			});
			setLoadedKey(requestKey);
		});
		return () => controller.abort();
	}, [
		requestKey,
		rawPage,
		debouncedSearch,
		activeCategory
	]);
	const visibleBlogs = data.blogs.map((b) => ({
		id: b.id,
		title: b.title,
		description: b.description,
		image: blogImageSrc(b.image),
		path: b.path
	}));
	const totalPages = Math.max(1, data.totalPages);
	const currentPage = Math.min(rawPage, totalPages);
	useEffect(() => {
		if (currentPage > 1) {
			const timer = setTimeout(() => {
				document.getElementById("blog-grid")?.scrollIntoView({
					behavior: "smooth",
					block: "start"
				});
			}, 50);
			return () => clearTimeout(timer);
		}
	}, [currentPage]);
	const handleSearch = (e) => {
		setSearchQuery(e.target.value);
		resetToFirstPage();
	};
	const goTo = (page) => {
		if (page < 1 || page > totalPages) return;
		navigate(blogsPageHref(page) + (searchParams.toString() ? `?${searchParams}` : ""));
		document.getElementById("blog-grid")?.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
	};
	const outOfRange = !loading && rawPage > totalPages;
	const pageSeo = rawPage > 1 ? {
		...blogsPageSeo(rawPage),
		...outOfRange ? { robots: "noindex, follow" } : {}
	} : {};
	const showRelLinks = !debouncedSearch && activeCategory === "All" && (pageSegment === void 0 || fromPath);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(SEO, { ...pageSeo }),
		showRelLinks && /* @__PURE__ */ jsxs(Helmet, { children: [currentPage > 1 && /* @__PURE__ */ jsx("link", {
			rel: "prev",
			href: SITE_ORIGIN + blogsPageHref(currentPage - 1)
		}), currentPage < totalPages && /* @__PURE__ */ jsx("link", {
			rel: "next",
			href: SITE_ORIGIN + blogsPageHref(currentPage + 1)
		})] }),
		/* @__PURE__ */ jsxs("div", {
			className: "blog-page",
			children: [/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
				className: "corp-hero",
				style: { backgroundImage: `
                linear-gradient(
                  rgba(51, 71, 121, 0.75),
                  rgba(0, 0, 0, 0.75)
                ),
                url(${blog_banner_default})
              ` },
				children: /* @__PURE__ */ jsxs("div", {
					className: "corp-hero-inner",
					children: [
						/* @__PURE__ */ jsx("h1", { children: "Stay Informed. Stay Healthy." }),
						/* @__PURE__ */ jsx("p", { children: "Explore expert guidance, practical wellness tips, and trusted healthcare information tailored to your everyday needs." }),
						/* @__PURE__ */ jsxs("div", {
							className: "hero-search",
							style: { marginTop: "20px" },
							children: [
								/* @__PURE__ */ jsxs("svg", {
									className: "search-icon",
									width: "18",
									height: "18",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2.2",
									children: [/* @__PURE__ */ jsx("circle", {
										cx: "11",
										cy: "11",
										r: "8"
									}), /* @__PURE__ */ jsx("path", {
										d: "M21 21l-4.35-4.35",
										strokeLinecap: "round"
									})]
								}),
								/* @__PURE__ */ jsx("input", {
									type: "text",
									placeholder: "Search articles…",
									value: searchQuery,
									onChange: handleSearch,
									className: "hero-search-input",
									"aria-label": "Search articles"
								}),
								searchQuery && /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "search-clear",
									onClick: () => {
										setSearchQuery("");
										resetToFirstPage();
									},
									"aria-label": "Clear search",
									children: /* @__PURE__ */ jsx("svg", {
										width: "14",
										height: "14",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2.5",
										children: /* @__PURE__ */ jsx("path", {
											d: "M18 6L6 18M6 6l12 12",
											strokeLinecap: "round"
										})
									})
								})
							]
						})
					]
				})
			}) }), /* @__PURE__ */ jsxs("section", {
				className: "blog-grid-section",
				id: "blog-grid",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "section-header",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "section-title",
							children: "Latest Articles"
						}), /* @__PURE__ */ jsx("p", {
							className: "section-sub",
							children: !debouncedSearch && activeCategory === "All" ? "Stay informed with our most recent health guides" : `${data.total} article${data.total !== 1 ? "s" : ""} found`
						})]
					}),
					visibleBlogs.length > 0 ? /* @__PURE__ */ jsx("div", {
						className: "blog-grid",
						children: visibleBlogs.map((blog) => {
							const color = categoryColors[blog.category] || {
								bg: "#F4F7FB",
								text: "#223A5E"
							};
							return /* @__PURE__ */ jsx(Link, {
								to: blog.path,
								state: { fromPage: currentPage },
								className: "blog-card",
								"aria-label": blog.title,
								children: /* @__PURE__ */ jsxs("article", { children: [/* @__PURE__ */ jsxs("div", {
									className: "card-img-wrap",
									children: [/* @__PURE__ */ jsx("img", {
										decoding: "async",
										src: blog.image,
										alt: blog.title,
										className: "card-img",
										loading: "lazy"
									}), blog.category && /* @__PURE__ */ jsx("span", {
										className: "card-category",
										style: {
											background: color.bg,
											color: color.text
										},
										children: blog.category
									})]
								}), /* @__PURE__ */ jsxs("div", {
									className: "card-body",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "card-title",
										children: blog.title
									}), /* @__PURE__ */ jsx("p", {
										className: "card-desc",
										children: blog.description
									})]
								})] })
							}, blog.id);
						})
					}) : loading ? null : /* @__PURE__ */ jsxs("div", {
						className: "empty-state",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "empty-icon",
								children: /* @__PURE__ */ jsxs("svg", {
									width: "48",
									height: "48",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "1.5",
									children: [/* @__PURE__ */ jsx("circle", {
										cx: "11",
										cy: "11",
										r: "8"
									}), /* @__PURE__ */ jsx("path", {
										d: "M21 21l-4.35-4.35",
										strokeLinecap: "round"
									})]
								})
							}),
							/* @__PURE__ */ jsx("h3", { children: "No articles found" }),
							/* @__PURE__ */ jsx("p", { children: "Try a different search term or category." }),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "card-btn",
								onClick: () => {
									setSearchQuery("");
									resetToFirstPage();
								},
								children: "Clear filters"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pagination",
						role: "navigation",
						"aria-label": "Article pagination",
						children: [
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "page-btn nav-btn",
								onClick: () => goTo(currentPage - 1),
								disabled: currentPage === 1,
								"aria-label": "Previous page",
								children: [/* @__PURE__ */ jsx("svg", {
									width: "15",
									height: "15",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2.5",
									children: /* @__PURE__ */ jsx("path", {
										d: "M15 18l-6-6 6-6",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								}), "Prev"]
							}),
							Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => /* @__PURE__ */ jsx(Link, {
								to: blogsPageHref(page) + (searchParams.toString() ? `?${searchParams}` : ""),
								className: `page-btn num-btn${currentPage === page ? " active" : ""}`,
								onClick: () => document.getElementById("blog-grid")?.scrollIntoView({
									behavior: "smooth",
									block: "start"
								}),
								"aria-label": `Page ${page}`,
								"aria-current": currentPage === page ? "page" : void 0,
								children: page
							}, page)),
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "page-btn nav-btn",
								onClick: () => goTo(currentPage + 1),
								disabled: currentPage === totalPages,
								"aria-label": "Next page",
								children: ["Next", /* @__PURE__ */ jsx("svg", {
									width: "15",
									height: "15",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2.5",
									children: /* @__PURE__ */ jsx("path", {
										d: "M9 18l6-6-6-6",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								})]
							})
						]
					})
				]
			})]
		})
	] });
}
//#endregion
export { BlogPage as default };
