import { Link } from "react-router-dom";
import { forwardRef } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/components/ui/Button.jsx
var Button = forwardRef(function Button({ variant = "primary", size = "md", loading = false, disabled = false, href, to, type = "button", className = "", children, ...rest }, ref) {
	const cls = `hc-ui-btn hc-ui-btn--${variant} hc-ui-btn--${size}${className ? ` ${className}` : ""}`;
	const content = /* @__PURE__ */ jsxs(Fragment$1, { children: [loading && /* @__PURE__ */ jsx("span", {
		className: "hc-ui-btn__spinner",
		"aria-hidden": "true"
	}), children] });
	const busy = loading ? { "aria-busy": true } : {};
	if (to) return /* @__PURE__ */ jsx(Link, {
		ref,
		to,
		className: cls,
		...busy,
		...rest,
		children: content
	});
	if (href) return /* @__PURE__ */ jsx("a", {
		ref,
		href,
		className: cls,
		...busy,
		...rest,
		children: content
	});
	return /* @__PURE__ */ jsx("button", {
		ref,
		type,
		className: cls,
		disabled: disabled || loading,
		...busy,
		...rest,
		children: content
	});
});
//#endregion
export { Button as t };
