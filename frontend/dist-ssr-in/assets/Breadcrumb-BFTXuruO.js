import { d as breadcrumbItems } from "../entry-server.js";
import { Link, useLocation } from "react-router-dom";
import { Fragment } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/ui/Breadcrumb.jsx
function Breadcrumb({ tone = "dark", className = "" }) {
	const { pathname } = useLocation();
	const items = breadcrumbItems(pathname);
	if (items.length < 2) return null;
	return /* @__PURE__ */ jsx("nav", {
		"aria-label": "Breadcrumb",
		className: `hc-breadcrumb hc-breadcrumb--${tone}${className ? ` ${className}` : ""}`,
		children: /* @__PURE__ */ jsx("ol", {
			className: "hc-breadcrumb__list",
			children: items.map((it, i) => {
				const last = i === items.length - 1;
				return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("li", {
					className: "hc-breadcrumb__item",
					children: last ? /* @__PURE__ */ jsx("span", {
						"aria-current": "page",
						children: it.name
					}) : /* @__PURE__ */ jsx(Link, {
						to: it.path,
						className: "hc-breadcrumb__link",
						children: it.name
					})
				}), !last && /* @__PURE__ */ jsx("li", {
					className: "hc-breadcrumb__sep",
					"aria-hidden": "true",
					children: "›"
				})] }, it.path);
			})
		})
	});
}
//#endregion
export { Breadcrumb as t };
