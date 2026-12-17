import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorAnalytics.jsx
function DoctorAnalytics() {
	return /* @__PURE__ */ jsxs("div", {
		className: "dd-card",
		children: [/* @__PURE__ */ jsx("h2", {
			className: "dd-card-title",
			children: "Analytics"
		}), /* @__PURE__ */ jsx("p", { children: "Analytics will be available once you have patient data." })]
	});
}
//#endregion
export { DoctorAnalytics as default };
