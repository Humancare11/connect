import { jsx } from "react/jsx-runtime";
//#region src/components/ui/RetryButton.jsx
function RetryButton({ onRetry, className = "" }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: `hc-retry-btn ${className}`.trim(),
		onClick: onRetry,
		children: "Try again"
	});
}
//#endregion
export { RetryButton as t };
