import { a as resolveBlogImages, t as blogImageSrc } from "./blogApi-blOAncHG.js";
/* empty css                      */
import { useEffect, useMemo, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import DOMPurify from "dompurify";
//#region src/utils/blogContent.js
var PURIFY_CONFIG = {
	ALLOWED_TAGS: [
		"h2",
		"h3",
		"h4",
		"p",
		"br",
		"strong",
		"b",
		"em",
		"i",
		"u",
		"s",
		"ul",
		"ol",
		"li",
		"blockquote",
		"a",
		"img",
		"hr"
	],
	ALLOWED_ATTR: [
		"href",
		"target",
		"rel",
		"src",
		"alt",
		"id"
	],
	ALLOW_DATA_ATTR: false
};
var FAQ_PURIFY_CONFIG = {
	ALLOWED_TAGS: [
		"p",
		"br",
		"strong",
		"b",
		"em",
		"i",
		"ul",
		"ol",
		"li",
		"a"
	],
	ALLOWED_ATTR: [
		"href",
		"target",
		"rel"
	],
	ALLOW_DATA_ATTR: false
};
var HEADING_ANCHOR_TEXT_RE = /^[#¶§\u{1F517}]+$/u;
var LEADING_BULLET_TEXT_RE = /^\s*[•●▪◦‣∙·]+\s*/;
function cleanPastedArtifacts(root) {
	root.querySelectorAll("a").forEach((a) => {
		if (HEADING_ANCHOR_TEXT_RE.test(a.textContent.trim())) a.remove();
	});
	root.querySelectorAll("li").forEach((li) => {
		const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
		let node = walker.nextNode();
		while (node && !node.nodeValue.trim()) node = walker.nextNode();
		if (node) node.nodeValue = node.nodeValue.replace(LEADING_BULLET_TEXT_RE, "");
	});
}
var FAQ_SERVER_TAGS = new Set([
	"p",
	"br",
	"strong",
	"b",
	"em",
	"i",
	"ul",
	"ol",
	"li",
	"a"
]);
var FAQ_SERVER_DROP_RE = /<(script|style|iframe|frame|frameset|object|embed|noscript|template|svg|math|textarea|title|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
var FAQ_SERVER_TOKEN_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
var FAQ_SERVER_ATTR_RE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
var HIDDEN_CHARS_RE = /[\p{Cc}\p{Cf}\s]/gu;
function safeCodePoint(code, fallback) {
	return Number.isInteger(code) && code > 0 && code <= 1114111 && !(code >= 55296 && code <= 57343) ? String.fromCodePoint(code) : fallback;
}
function decodeHtmlText(text) {
	return String(text).replace(/&#x([0-9a-f]+);/gi, (m, h) => safeCodePoint(parseInt(h, 16), m)).replace(/&#(\d+);/g, (m, d) => safeCodePoint(parseInt(d, 10), m)).replace(/&nbsp;/gi, "\xA0").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, "\"").replace(/&apos;/gi, "'").replace(/&amp;/gi, "&");
}
var escapeText = (t) => t.replace(/&/g, "&amp;").replace(/\xa0/g, "&nbsp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var escapeAttr = (t) => t.replace(/&/g, "&amp;").replace(/\xa0/g, "&nbsp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function isSafeFaqHref(value) {
	const href = value.replace(HIDDEN_CHARS_RE, "");
	if (!href || href.startsWith("//")) return false;
	const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href);
	return scheme ? [
		"http",
		"https",
		"mailto",
		"tel"
	].includes(scheme[1].toLowerCase()) : !href.includes(":") || /^[/?#.]/.test(href);
}
function faqAnchorAttrs(rawAttrs) {
	let out = "";
	for (const m of rawAttrs.matchAll(FAQ_SERVER_ATTR_RE)) {
		const name = m[1].toLowerCase();
		const value = decodeHtmlText(m[2] ?? m[3] ?? m[4] ?? "");
		if (name === "href" && isSafeFaqHref(value)) out += ` href="${escapeAttr(value)}"`;
		else if (name === "target" && value === "_blank") out += " target=\"_blank\"";
		else if (name === "rel" && /^[\w\s-]+$/.test(value)) out += ` rel="${escapeAttr(value)}"`;
	}
	return out;
}
function prepareFaqAnswerWithoutDom(html) {
	const source = String(html || "").replace(/<!--[\s\S]*?-->/g, "").replace(FAQ_SERVER_DROP_RE, "");
	const open = [];
	let out = "";
	let last = 0;
	for (const m of source.matchAll(FAQ_SERVER_TOKEN_RE)) {
		out += escapeText(decodeHtmlText(source.slice(last, m.index)));
		last = m.index + m[0].length;
		const closing = m[1] === "/";
		const tag = m[2].toLowerCase();
		if (!FAQ_SERVER_TAGS.has(tag)) continue;
		if (tag === "br") {
			if (!closing) out += "<br>";
		} else if (closing) {
			const at = open.lastIndexOf(tag);
			if (at === -1) continue;
			while (open.length > at) out += `</${open.pop()}>`;
		} else {
			open.push(tag);
			out += `<${tag}${tag === "a" ? faqAnchorAttrs(m[3]) : ""}>`;
		}
	}
	out += escapeText(decodeHtmlText(source.slice(last)));
	while (open.length) out += `</${open.pop()}>`;
	return out;
}
function prepareFaqAnswer(html) {
	if (typeof DOMParser === "undefined") return prepareFaqAnswerWithoutDom(html);
	const clean = DOMPurify.sanitize(html || "", FAQ_PURIFY_CONFIG);
	const doc = new DOMParser().parseFromString(`<body>${clean}</body>`, "text/html");
	cleanPastedArtifacts(doc.body);
	return doc.body.innerHTML;
}
function usableFaqs(faqs) {
	return (Array.isArray(faqs) ? faqs : []).filter((f) => f && String(f.question || "").trim() && prepareFaqAnswer(f.answer).replace(/<[^>]*>/g, "").trim());
}
function faqAnswerText(html) {
	if (typeof DOMParser === "undefined") return decodeHtmlText(prepareFaqAnswer(html).replace(/<(\/(p|li)|br\s*\/?)>/gi, " $&").replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
	return new DOMParser().parseFromString(`<body>${prepareFaqAnswer(html).replace(/<(\/(p|li)|br\s*\/?)>/gi, " $&")}</body>`, "text/html").body.textContent.replace(/\s+/g, " ").trim();
}
function slugifyHeading(text) {
	return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
}
function prepareBlogHtml(rawHtml) {
	if (typeof DOMParser === "undefined") return prepareBlogHtmlWithoutDom(rawHtml);
	const clean = DOMPurify.sanitize(resolveBlogImages(rawHtml || ""), PURIFY_CONFIG);
	const doc = new DOMParser().parseFromString(`<body>${clean}</body>`, "text/html");
	cleanPastedArtifacts(doc.body);
	const used = new Set(Array.from(doc.body.querySelectorAll("h2[id]")).map((h) => h.id));
	const toc = [];
	doc.body.querySelectorAll("h2").forEach((h2) => {
		const label = h2.textContent.replace(/\s+/g, " ").trim();
		if (!label) return;
		if (!h2.id) {
			const base = slugifyHeading(label);
			let id = base;
			for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
			used.add(id);
			h2.id = id;
		}
		toc.push({
			id: h2.id,
			label
		});
	});
	wrapTables(doc);
	return {
		html: doc.body.innerHTML,
		toc
	};
}
function wrapTables(doc) {
	doc.body.querySelectorAll("table").forEach((table) => {
		if (table.parentElement?.classList.contains("hc-table-scroll")) return;
		const wrap = doc.createElement("div");
		wrap.className = "hc-table-scroll";
		table.replaceWith(wrap);
		wrap.appendChild(table);
	});
}
function prepareBlogHtmlWithoutDom(rawHtml) {
	const used = /* @__PURE__ */ new Set();
	const html = resolveBlogImages(rawHtml || "");
	const headings = [];
	const withIds = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (match, attrs, inner) => {
		const label = decodeEntities(inner.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
		const existing = /\sid="([^"]*)"/i.exec(" " + attrs);
		headings.push({
			existing: existing ? existing[1] : "",
			label,
			match,
			attrs,
			inner
		});
		if (existing) used.add(existing[1]);
		return match;
	});
	const toc = [];
	let out = withIds;
	for (const h of headings) {
		if (!h.label) continue;
		let id = h.existing;
		if (!id) {
			const base = slugifyHeading(h.label);
			id = base;
			for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
			used.add(id);
			out = out.replace(h.match, `<h2${h.attrs} id="${id}">${h.inner}</h2>`);
		}
		toc.push({
			id,
			label: h.label
		});
	}
	out = out.replace(/<table[\s\S]*?<\/table>/gi, (table) => `<div class="hc-table-scroll">${table}</div>`);
	return {
		html: out,
		toc
	};
}
function decodeEntities(text) {
	return text.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#0*39;|&apos;/g, "'").replace(/&amp;/g, "&");
}
function formatBlogDate(value) {
	if (!value) return "";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "";
	return d.toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric"
	});
}
//#endregion
//#region src/pages/Blogs/BlogArticle.jsx
function BlogArticle({ blog, preview = false }) {
	const [scrollPct, setScrollPct] = useState(0);
	const [activeSection, setActiveSection] = useState("");
	const tocCardRef = useRef(null);
	const [openFaq, setOpenFaq] = useState(null);
	const { html, toc: headingToc } = useMemo(() => prepareBlogHtml(blog.content), [blog.content]);
	const faqs = useMemo(() => usableFaqs(blog.faqs), [blog.faqs]);
	const toc = useMemo(() => faqs.length ? [...headingToc, {
		id: "faq",
		label: "FAQs"
	}] : headingToc, [headingToc, faqs.length]);
	const date = formatBlogDate(blog.publishedAt);
	const stickyTop = preview ? { top: 52 } : void 0;
	const stickyMetaTop = preview ? { top: 56 } : void 0;
	useEffect(() => {
		const scroller = preview ? document.getElementById("blog-preview-scroll") : document;
		const target = preview ? scroller : window;
		if (!scroller) return void 0;
		function onScroll() {
			const scrollTop = preview ? scroller.scrollTop : window.scrollY;
			const height = preview ? scroller.scrollHeight - scroller.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
			const pct = height > 0 ? Math.min(100, Math.max(0, scrollTop / height * 100)) : 0;
			setScrollPct(Math.round(pct));
		}
		target.addEventListener("scroll", onScroll, { passive: true });
		onScroll();
		return () => target.removeEventListener("scroll", onScroll);
	}, [preview, html]);
	useEffect(() => {
		if (!toc.length) return void 0;
		const scroller = preview ? document.getElementById("blog-preview-scroll") : window;
		if (!scroller) return void 0;
		const READING_LINE = 151;
		let frame = 0;
		const update = () => {
			frame = 0;
			const base = preview ? scroller.getBoundingClientRect().top : 0;
			const atBottom = preview ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
			let current = toc[0].id;
			for (const item of toc) {
				const el = document.getElementById(item.id);
				if (!el) continue;
				if (el.getBoundingClientRect().top - base <= READING_LINE) current = item.id;
				else break;
			}
			if (atBottom) current = toc[toc.length - 1].id;
			setActiveSection(current);
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		scroller.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			scroller.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [toc, preview]);
	useEffect(() => {
		const card = tocCardRef.current;
		const link = card?.querySelector("a.active");
		if (!card || !link) return;
		const pad = 12;
		const c = card.getBoundingClientRect();
		const l = link.getBoundingClientRect();
		if (l.top < c.top + pad) card.scrollBy({
			top: l.top - c.top - pad,
			behavior: "smooth"
		});
		else if (l.bottom > c.bottom - pad) card.scrollBy({
			top: l.bottom - c.bottom + pad,
			behavior: "smooth"
		});
	}, [activeSection]);
	function jumpTo(event, id) {
		const el = document.getElementById(id);
		if (!el) return;
		event.preventDefault();
		el.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
		setActiveSection(id);
		if (!preview && window.history?.replaceState) window.history.replaceState(null, "", `#${id}`);
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "blog-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "progress-rail",
				"aria-hidden": "true",
				style: stickyTop,
				children: /* @__PURE__ */ jsx("div", {
					className: "progress-fill",
					style: { width: `${scrollPct}%` }
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "progress-meta",
				style: stickyMetaTop,
				children: /* @__PURE__ */ jsxs("div", {
					className: "wrap",
					children: [
						blog.readTime ? /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsxs("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: [/* @__PURE__ */ jsx("circle", {
								cx: "12",
								cy: "12",
								r: "9",
								stroke: "currentColor",
								strokeWidth: "2"
							}), /* @__PURE__ */ jsx("path", {
								d: "M12 7v5l3 3",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round"
							})]
						}), /* @__PURE__ */ jsxs("span", { children: [blog.readTime, " min read"] })] }) : null,
						date ? /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsxs("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: [/* @__PURE__ */ jsx("rect", {
								x: "4",
								y: "5",
								width: "16",
								height: "15",
								rx: "2",
								stroke: "currentColor",
								strokeWidth: "2"
							}), /* @__PURE__ */ jsx("path", {
								d: "M4 10h16M9 3v4M15 3v4",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round"
							})]
						}), /* @__PURE__ */ jsx("span", { children: date })] }) : null,
						/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: /* @__PURE__ */ jsx("path", {
								d: "M12 3v18M4 12l8-8 8 8",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								transform: "rotate(90 12 12)"
							})
						}), /* @__PURE__ */ jsxs("span", { children: [scrollPct, "% read"] })] })
					]
				})
			}),
			/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("div", {
				className: "wrap",
				children: [/* @__PURE__ */ jsxs("section", {
					className: "hero blog-hero",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "hero-top",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "badge-row",
							children: [blog.category ? /* @__PURE__ */ jsx("span", {
								className: "badge",
								children: blog.category
							}) : null, blog.tags?.[0] ? /* @__PURE__ */ jsx("span", {
								className: "badge outline",
								children: blog.tags[0]
							}) : null]
						}), /* @__PURE__ */ jsx("h1", {
							className: "article-title",
							children: blog.title
						})]
					}), blog.coverImage ? /* @__PURE__ */ jsx("figure", {
						className: "hero-media",
						children: /* @__PURE__ */ jsx("img", {
							decoding: "async",
							src: blogImageSrc(blog.coverImage),
							alt: blog.title,
							loading: "eager"
						})
					}) : null]
				}), /* @__PURE__ */ jsxs("div", {
					className: "article-layout blog-layout",
					children: [
						/* @__PURE__ */ jsx("aside", {
							className: "toc-col",
							"aria-label": "Table of contents",
							children: toc.length > 0 && /* @__PURE__ */ jsxs("nav", {
								className: "toc-card",
								ref: tocCardRef,
								"data-lenis-prevent": true,
								children: [/* @__PURE__ */ jsx("h2", { children: "In this guide" }), /* @__PURE__ */ jsx("ol", { children: toc.map((item) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", {
									href: `#${item.id}`,
									className: activeSection === item.id ? "active" : "",
									onClick: (e) => jumpTo(e, item.id),
									children: item.label
								}) }, item.id)) })]
							})
						}),
						toc.length > 0 && /* @__PURE__ */ jsxs("details", {
							className: "toc-mobile",
							children: [/* @__PURE__ */ jsxs("summary", {
								className: "toc-mobile-summary",
								children: ["Jump to a section", /* @__PURE__ */ jsx("svg", {
									width: "16",
									height: "16",
									viewBox: "0 0 24 24",
									fill: "none",
									children: /* @__PURE__ */ jsx("path", {
										d: "M6 9l6 6 6-6",
										stroke: "currentColor",
										strokeWidth: "2",
										strokeLinecap: "round"
									})
								})]
							}), /* @__PURE__ */ jsx("ol", {
								className: "toc-mobile-list",
								children: toc.map((item) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", {
									href: `#${item.id}`,
									onClick: (e) => jumpTo(e, item.id),
									children: item.label
								}) }, item.id))
							})]
						}),
						/* @__PURE__ */ jsxs("article", {
							className: "content-col blog-richtext",
							children: [/* @__PURE__ */ jsx("div", {
								id: "articleBody",
								dangerouslySetInnerHTML: { __html: html }
							}), faqs.length > 0 && /* @__PURE__ */ jsxs("section", {
								id: "faq",
								className: "faq-section",
								children: [/* @__PURE__ */ jsx("h2", { children: "Frequently asked questions" }), faqs.map((item, idx) => /* @__PURE__ */ jsxs("details", {
									className: "faq-item",
									open: openFaq === idx,
									onToggle: (e) => {
										if (e.currentTarget.open) setOpenFaq(idx);
										else setOpenFaq((cur) => cur === idx ? null : cur);
									},
									children: [/* @__PURE__ */ jsxs("summary", {
										className: "faq-q",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "faq-num",
												"aria-hidden": "true",
												children: idx + 1
											}),
											/* @__PURE__ */ jsx("span", {
												className: "faq-q-text",
												children: item.question
											}),
											/* @__PURE__ */ jsx("svg", {
												className: "chev",
												width: "18",
												height: "18",
												viewBox: "0 0 24 24",
												fill: "none",
												children: /* @__PURE__ */ jsx("path", {
													d: "M6 9l6 6 6-6",
													stroke: "currentColor",
													strokeWidth: "2",
													strokeLinecap: "round",
													strokeLinejoin: "round"
												})
											})
										]
									}), /* @__PURE__ */ jsx("div", {
										className: "faq-a",
										dangerouslySetInnerHTML: { __html: prepareFaqAnswer(item.answer) }
									})]
								}, `${idx}-${item.question}`))]
							})]
						})
					]
				})]
			}) })
		]
	});
}
//#endregion
export { faqAnswerText as n, usableFaqs as r, BlogArticle as t };
