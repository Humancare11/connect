import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorMessages.jsx
function DoctorMessages() {
	return /* @__PURE__ */ jsxs("div", {
		className: "dd-card",
		children: [/* @__PURE__ */ jsx("h2", {
			className: "dd-card-title",
			children: "Messages"
		}), /* @__PURE__ */ jsx("p", { children: "No new messages." })]
	});
}
//#endregion
export { DoctorMessages as default };
