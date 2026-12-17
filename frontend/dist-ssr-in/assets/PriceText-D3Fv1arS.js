import { S as priceTextState } from "../entry-server.js";
import { Fragment, jsx } from "react/jsx-runtime";
//#region src/components/PriceText.jsx
var HIDDEN_TEXT_STYLE = {
	position: "absolute",
	width: "1px",
	height: "1px",
	padding: 0,
	margin: "-1px",
	overflow: "hidden",
	clip: "rect(0, 0, 0, 0)",
	whiteSpace: "nowrap",
	border: 0,
	color: "transparent",
	userSelect: "none"
};
/**
* A price slot: a skeleton while loading, "Price unavailable" when there is no price, else the formatted price ($30, €30, £30).
* `info` is what useCategoryPriceInfo / selectionPriceInfo return.
*/
function PriceText({ info }) {
	const state = priceTextState(info);
	if (state.kind === "skeleton") return /* @__PURE__ */ jsx("span", {
		className: `pt-skeleton${state.text ? " pt-skeleton--text" : ""}`,
		role: "status",
		"aria-busy": "true",
		"aria-label": "Loading price",
		children: state.text ? /* @__PURE__ */ jsx("span", {
			className: "pt-hidden-text",
			style: HIDDEN_TEXT_STYLE,
			children: state.text
		}) : null
	});
	if (state.kind === "unavailable") return /* @__PURE__ */ jsx("span", {
		className: "pt-unavailable",
		children: state.text
	});
	return /* @__PURE__ */ jsx(Fragment, { children: state.text });
}
//#endregion
export { PriceText as t };
