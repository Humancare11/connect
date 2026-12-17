import { t as api } from "./api-Hy3yifFV.js";
import { T as servicePriceInfo, g as useSiteCurrency, u as SEO } from "../entry-server.js";
import { t as RetryButton } from "./RetryButton-CH53e589.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Services.jsx
function ServiceIcon({ icon, name }) {
	const value = String(icon || "").trim();
	if (/^(https?:)?\/\//.test(value) || value.startsWith("/") || value.startsWith("data:image/")) return /* @__PURE__ */ jsx("img", {
		decoding: "async",
		className: "dynamic-service-icon-img",
		src: value,
		alt: "",
		loading: "lazy"
	});
	return /* @__PURE__ */ jsx("span", {
		className: "dynamic-service-icon-text",
		"aria-hidden": "true",
		children: value || name?.charAt(0) || "S"
	});
}
function HealthcareAlternating() {
	const prerenderedServices = usePrerendered("services:list");
	const hasPrerendered = Array.isArray(prerenderedServices) && prerenderedServices.length > 0;
	const [services, setServices] = useState(hasPrerendered ? prerenderedServices : []);
	const [loading, setLoading] = useState(!hasPrerendered);
	const [error, setError] = useState("");
	const [attempt, setAttempt] = useState(0);
	const { currency, loading: currencyLoading } = useSiteCurrency();
	useEffect(() => {
		let active = true;
		api.get("/api/services").then((res) => {
			if (active) setServices(Array.isArray(res.data) ? res.data : []);
		}).catch(() => {
			if (active && !hasPrerendered) setError("Services are not available right now.");
		}).finally(() => {
			if (active) setLoading(false);
		});
		return () => {
			active = false;
		};
	}, [attempt, hasPrerendered]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsxs("div", {
		className: "ha-page",
		children: [/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
			className: "ms-hero",
			children: /* @__PURE__ */ jsxs("div", {
				className: "ms-hero-inner",
				children: [/* @__PURE__ */ jsx("h1", { children: "Our Healthcare Services" }), /* @__PURE__ */ jsx("p", { children: "Reliable, fast & professional medical support available anytime, anywhere." })]
			})
		}) }), /* @__PURE__ */ jsx("div", {
			className: "dynamic-services-main",
			children: loading ? /* @__PURE__ */ jsx("p", {
				className: "dynamic-services-state",
				children: "Loading services..."
			}) : error ? /* @__PURE__ */ jsxs("div", {
				className: "dynamic-services-state",
				children: [/* @__PURE__ */ jsx("p", { children: error }), /* @__PURE__ */ jsx(RetryButton, { onRetry: () => {
					setError("");
					setLoading(true);
					setAttempt((n) => n + 1);
				} })]
			}) : services.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dynamic-services-state",
				children: "No services are available yet."
			}) : /* @__PURE__ */ jsx("section", {
				className: "dynamic-services-grid",
				"aria-label": "Healthcare services",
				children: services.map((service) => /* @__PURE__ */ jsxs("article", {
					className: "dynamic-service-card",
					children: [/* @__PURE__ */ jsx("div", {
						className: "dynamic-service-icon",
						children: /* @__PURE__ */ jsx(ServiceIcon, {
							icon: service.icon,
							name: service.name
						})
					}), /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("h2", { children: service.name }),
						/* @__PURE__ */ jsx("p", {
							className: "dynamic-service-description",
							children: service.description
						}),
						/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx(PriceText, { info: servicePriceInfo({
							record: service,
							currency,
							currencyLoading
						}) }) })
					] })]
				}, service._id))
			})
		})]
	})] });
}
//#endregion
export { HealthcareAlternating as default };
