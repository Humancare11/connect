import { i as ORGANIZATION_ORIGIN, l as hreflangLinks, r as OG_LOCALE, s as SITE_ORIGIN, t as DEFAULT_OG_IMAGE } from "./routes-dH5PyfNK.js";
import { r as setPageHints } from "./bookingSource-DwHOEJPz.js";
import { c as RelatedLinksBlock, l as articleLinks } from "../entry-server.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { n as fetchBlog, t as blogImageSrc } from "./blogApi-blOAncHG.js";
import { n as faqAnswerText, r as usableFaqs, t as BlogArticle } from "./BlogArticle-3RmgsvAl.js";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { lazy, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/BlogPost.jsx
var NotFound = lazy(() => import("./NotFound-ASEnj00M.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/NotFound");
	return m;
}));
var DEFAULT_OG_IMAGE_URL = SITE_ORIGIN + DEFAULT_OG_IMAGE;
function BlogPost() {
	const { slug } = useParams();
	const prerendered = usePrerendered(`blog:${slug}`);
	const [result, setResult] = useState(() => prerendered ? {
		slug,
		status: "ready",
		blog: prerendered
	} : {
		slug: null,
		status: "loading",
		blog: null
	});
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		const controller = new AbortController();
		fetchBlog(slug, controller.signal).then((blog) => setResult(blog && typeof blog === "object" ? {
			slug,
			status: "ready",
			blog
		} : {
			slug,
			status: "notfound",
			blog: null
		})).catch((err) => {
			if (controller.signal.aborted || err?.code === "ERR_CANCELED") return;
			if (prerendered && err?.response?.status !== 404) return;
			setResult({
				slug,
				status: err?.response?.status === 404 ? "notfound" : "error",
				blog: null
			});
		});
		return () => controller.abort();
	}, [slug, attempt]);
	const state = result.slug === slug ? result : {
		status: "loading",
		blog: null
	};
	const blogTitle = state.status === "ready" && !state.blog?.isLegacy ? state.blog?.title : "";
	useEffect(() => {
		if (blogTitle) setPageHints(`/${slug}`, { blogTitle });
	}, [slug, blogTitle]);
	if (state.status === "notfound") return /* @__PURE__ */ jsx(NotFound, {});
	if (state.status === "error") return /* @__PURE__ */ jsxs("div", {
		className: "blog-page",
		style: {
			padding: "120px 20px",
			textAlign: "center"
		},
		role: "alert",
		children: [
			/* @__PURE__ */ jsx("h1", {
				style: { fontSize: "1.5rem" },
				children: "We couldn't load this page"
			}),
			/* @__PURE__ */ jsx("p", { children: "Something went wrong while loading this page. Please check your connection and try again." }),
			/* @__PURE__ */ jsxs("p", { children: [
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => {
						setResult({
							slug: null,
							status: "loading",
							blog: null
						});
						setAttempt((n) => n + 1);
					},
					children: "Retry"
				}),
				" ",
				/* @__PURE__ */ jsx(Link, {
					to: "/",
					children: "Go to Home"
				})
			] })
		]
	});
	if (state.status === "loading") return /* @__PURE__ */ jsx("div", {
		className: "blog-page",
		style: {
			minHeight: "60vh",
			padding: "120px 20px",
			textAlign: "center"
		},
		role: "status",
		"aria-busy": "true",
		children: /* @__PURE__ */ jsx("p", { children: "Loading…" })
	});
	const { blog } = state;
	if (blog.isLegacy) return /* @__PURE__ */ jsx(NotFound, {});
	const title = blog.metaTitle || blog.title;
	const description = blog.metaDescription || blog.description;
	const url = `${SITE_ORIGIN}/${blog.slug}`;
	const imageSrc = blog.image ? blogImageSrc(blog.image) : "";
	const image = imageSrc.startsWith("/api/") ? SITE_ORIGIN + imageSrc : imageSrc;
	JSON.stringify({
		"@context": "https://schema.org",
		"@type": "Article",
		headline: title,
		description,
		image: image || DEFAULT_OG_IMAGE_URL,
		datePublished: blog.publishedAt || void 0,
		mainEntityOfPage: url,
		publisher: {
			"@type": "Organization",
			name: "Humancare Connect",
			logo: {
				"@type": "ImageObject",
				url: `${ORGANIZATION_ORIGIN}/single-logo.png`
			}
		}
	}).replace(/</g, "\\u003c");
	const faqs = usableFaqs(blog.faqs);
	const faqJsonLd = faqs.length ? JSON.stringify({
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: faqs.map((f) => ({
			"@type": "Question",
			name: String(f.question).trim(),
			acceptedAnswer: {
				"@type": "Answer",
				text: faqAnswerText(f.answer)
			}
		}))
	}).replace(/</g, "<") : "";
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs(Helmet, { children: [
			/* @__PURE__ */ jsx("title", { children: title }),
			/* @__PURE__ */ jsx("meta", {
				name: "description",
				content: description
			}),
			/* @__PURE__ */ jsx("meta", {
				name: "robots",
				content: "index, follow, max-image-preview:large"
			}),
			/* @__PURE__ */ jsx("link", {
				rel: "canonical",
				href: url
			}),
			hreflangLinks(`/${blog.slug}`).map((alt) => /* @__PURE__ */ jsx("link", {
				rel: "alternate",
				hrefLang: alt.hrefLang,
				href: alt.href
			}, alt.hrefLang)),
			/* @__PURE__ */ jsx("meta", {
				property: "og:type",
				content: "article"
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:locale",
				content: OG_LOCALE
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:title",
				content: title
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:description",
				content: description
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:url",
				content: url
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:image",
				content: image || DEFAULT_OG_IMAGE_URL
			}),
			/* @__PURE__ */ jsx("meta", {
				property: "og:site_name",
				content: "Humancare Connect"
			}),
			/* @__PURE__ */ jsx("meta", {
				name: "twitter:card",
				content: "summary_large_image"
			}),
			/* @__PURE__ */ jsx("meta", {
				name: "twitter:title",
				content: title
			}),
			/* @__PURE__ */ jsx("meta", {
				name: "twitter:description",
				content: description
			}),
			image && /* @__PURE__ */ jsx("meta", {
				name: "twitter:image",
				content: image
			}),
			faqJsonLd && /* @__PURE__ */ jsx("script", {
				type: "application/ld+json",
				children: faqJsonLd
			})
		] }),
		/* @__PURE__ */ jsx(BlogArticle, { blog: {
			title: blog.title,
			coverImage: blog.image,
			category: blog.category,
			tags: blog.tags,
			publishedAt: blog.publishedAt,
			readTime: blog.readTime,
			content: blog.content,
			faqs: blog.faqs
		} }),
		/* @__PURE__ */ jsx(RelatedLinksBlock, { block: articleLinks(`/${blog.slug}`, blog.title) })
	] });
}
//#endregion
export { BlogPost as default };
