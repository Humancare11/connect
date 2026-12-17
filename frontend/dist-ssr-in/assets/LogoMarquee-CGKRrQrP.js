import React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/LogoMarquee.jsx
var labels = [
	"24/7 ACCESS",
	"LICENSED PROVIDERS",
	"SAME-DAY APPOINTMENTS",
	"SECURE PRESCRIPTIONS",
	"PRIVATE CONSULTATIONS"
];
function MM() {
	return /* @__PURE__ */ jsx("div", {
		className: "logo-marquee",
		children: /* @__PURE__ */ jsx("div", {
			className: "lm-mask",
			children: /* @__PURE__ */ jsx("div", {
				className: "lm-track",
				children: [
					...labels,
					...labels,
					...labels,
					...labels
				].map((name, i) => /* @__PURE__ */ jsxs(React.Fragment, { children: [/* @__PURE__ */ jsx("span", { children: name }), /* @__PURE__ */ jsx("span", {
					className: "lm-separator",
					children: "•"
				})] }, i))
			})
		})
	});
}
//#endregion
export { MM as default };
