import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/CookieBanner.jsx
function CookieBanner() {
	const [show, setShow] = useState(false);
	useEffect(() => {
		if (!localStorage.getItem("cookieConsent")) setShow(true);
	}, []);
	const announce = (value) => {
		window.dispatchEvent(new CustomEvent("hc:cookie-consent", { detail: { value } }));
	};
	const handleAccept = () => {
		localStorage.setItem("cookieConsent", "accepted");
		setShow(false);
		announce("accepted");
	};
	const handleReject = () => {
		localStorage.setItem("cookieConsent", "rejected");
		setShow(false);
		announce("rejected");
	};
	useEffect(() => {
		document.documentElement.classList.toggle("hc-cookie-open", show);
		return () => document.documentElement.classList.remove("hc-cookie-open");
	}, [show]);
	if (!show) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "cookie-banner-overlay",
		children: /* @__PURE__ */ jsxs("div", {
			className: "cookie-banner",
			role: "region",
			"aria-label": "Cookie preferences",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "cookie-banner-content",
				children: [/* @__PURE__ */ jsx("h4", { children: "Cookie Preferences" }), /* @__PURE__ */ jsx("p", { children: "We use cookies and similar technologies to improve your experience, and analyze website traffic." })]
			}), /* @__PURE__ */ jsxs("div", {
				className: "cookie-banner-actions",
				children: [/* @__PURE__ */ jsx("button", {
					className: "cookie-btn cookie-btn-secondary",
					onClick: handleReject,
					children: "Reject"
				}), /* @__PURE__ */ jsx("button", {
					className: "cookie-btn cookie-btn-primary",
					onClick: handleAccept,
					children: "Accept All"
				})]
			})]
		})
	});
}
//#endregion
export { CookieBanner as default };
