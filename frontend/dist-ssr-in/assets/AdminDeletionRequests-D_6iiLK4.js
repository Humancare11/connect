import "./ManageUsers-DS61QCJ9.js";
import { t as DeletionRequestsPanel } from "./DeletionRequestsPanel-DmpjoKOh.js";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminDeletionRequests.jsx
function AdminDeletionRequests() {
	return /* @__PURE__ */ jsxs("div", {
		className: "adr-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "adp-header",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "adp-eyebrow",
					children: "Admin Panel"
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "adp-title",
					children: "Deletion Requests"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "adp-sub",
					children: "Every account-deletion request and what happened to it — kept even after the account is deleted."
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "adp-card",
			children: /* @__PURE__ */ jsx(DeletionRequestsPanel, { syncUrl: true })
		})]
	});
}
//#endregion
export { AdminDeletionRequests as default };
