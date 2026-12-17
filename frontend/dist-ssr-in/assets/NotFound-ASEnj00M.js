import { i as HasMainContext } from "../entry-server.js";
import { Helmet } from "react-helmet-async";
import { useContext } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/404-hero.webp
var _404_hero_default = "/assets/404-hero-5iDqIgxr.webp";
//#endregion
//#region src/components/NotFound.jsx
function NotFound() {
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs(Helmet, { children: [/* @__PURE__ */ jsx("title", { children: "Page not found | Humancare Connect" }), /* @__PURE__ */ jsx("meta", {
		name: "robots",
		content: "noindex, nofollow"
	})] }), /* @__PURE__ */ jsx(NotFoundContent, {})] });
}
function NotFoundContent() {
	const hasMain = useContext(HasMainContext);
	return /* @__PURE__ */ jsxs(hasMain ? "div" : "main", {
		className: "nf-page",
		...hasMain ? {} : {
			id: "main-content",
			tabIndex: -1
		},
		children: [/* @__PURE__ */ jsxs("section", {
			className: "nf-hero",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "nf-hero-left",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "nf-404",
						children: "404"
					}),
					/* @__PURE__ */ jsxs("h1", {
						className: "nf-heading",
						children: [
							"Oops! This page ",
							/* @__PURE__ */ jsx("br", {}),
							" can't be found."
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "nf-sub",
						children: "The page you're looking for may have been moved, deleted, or never existed."
					}),
					/* @__PURE__ */ jsxs("a", {
						href: "/",
						className: "nf-home-btn",
						children: [/* @__PURE__ */ jsx("span", {
							className: "nf-arrow",
							children: "←"
						}), " Go Back Home"]
					})
				]
			}), /* @__PURE__ */ jsx("div", {
				className: "nf-hero-right",
				children: /* @__PURE__ */ jsx("div", {
					className: "nf-illustration-card",
					children: /* @__PURE__ */ jsx("img", {
						decoding: "async",
						src: _404_hero_default,
						alt: "Illustration of a person looking at a signpost with two directional signs: 'We're here to support you' and 'Let's get you back on track'",
						className: "nf-illustration",
						width: "612",
						height: "408"
					})
				})
			})]
		}), /* @__PURE__ */ jsx("section", {
			className: "nf-links-section",
			children: /* @__PURE__ */ jsxs("div", {
				className: "nf-support-banner",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "nf-support-left",
					children: [/* @__PURE__ */ jsx("span", {
						className: "nf-support-logo",
						"aria-hidden": "true",
						children: "💙"
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
						className: "nf-support-title",
						children: "We're here to support you."
					}), /* @__PURE__ */ jsx("p", {
						className: "nf-support-desc",
						children: "If you need assistance or have any questions, our team is ready to help."
					})] })]
				}), /* @__PURE__ */ jsx("a", {
					href: "/contact-us",
					className: "nf-support-btn",
					children: "Contact Us"
				})]
			})
		})]
	});
}
//#endregion
export { NotFound as default };
