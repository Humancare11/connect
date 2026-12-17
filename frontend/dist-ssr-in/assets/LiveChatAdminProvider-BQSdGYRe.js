import { d as inLiveChatTab, f as openLiveChat, t as hub } from "./liveChatHub-C_CUeVbR.js";
/* empty css                        */
import { t as useLiveChatAdmin } from "./useLiveChatAdmin-u4haJK7n.js";
import { useEffect } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/LiveChatToasts.jsx
function LiveChatToasts({ toasts, onOpen }) {
	return /* @__PURE__ */ jsx("div", {
		className: "lcx-toasts",
		"aria-live": "polite",
		children: toasts.map((toast) => /* @__PURE__ */ jsxs("a", {
			href: toast.path || void 0,
			target: toast.path ? "_blank" : void 0,
			rel: toast.path ? "noopener" : void 0,
			className: "lcx-toast",
			onClick: (event) => onOpen(toast, event),
			children: [/* @__PURE__ */ jsx("span", {
				className: "lcx-toast-av",
				"aria-hidden": "true",
				children: String(toast.title || "?").slice(0, 1).toUpperCase()
			}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: toast.title }), /* @__PURE__ */ jsx("span", { children: toast.body })] })]
		}, toast.id))
	});
}
//#endregion
//#region src/pages/admin/livechat/LiveChatAdminProvider.jsx
var AGENT_ROLES = ["admin", "superadmin"];
function LiveChatAdminProvider({ user }) {
	const { toasts, status } = useLiveChatAdmin();
	const allowed = hub.enabled && user && AGENT_ROLES.includes(user.role);
	const userId = user ? String(user._id || user.id || "") : "";
	useEffect(() => {
		if (!allowed) return void 0;
		return hub.acquire(userId);
	}, [allowed, userId]);
	if (!allowed || status === "off" || !toasts.length) return null;
	return /* @__PURE__ */ jsx(LiveChatToasts, {
		toasts,
		onOpen: (toast, event) => {
			hub.dismissToast(toast.id);
			if (toast.path && inLiveChatTab()) {
				event?.preventDefault();
				openLiveChat(toast.path);
			} else if (!toast.path) event?.preventDefault();
		}
	});
}
//#endregion
export { LiveChatAdminProvider as t };
