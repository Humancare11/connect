import { a as dismissBanner, c as notificationsSupported, i as bannerDismissed, l as requestNotificationPermission, o as installAudioUnlock, r as audioUnlocked, s as notificationPermission, u as subscribeAudioState } from "./liveChatHub-C_CUeVbR.js";
/* empty css                        */
import { useEffect, useState, useSyncExternalStore } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/NotificationsBanner.jsx
function NotificationsBanner() {
	const [permission, setPermission] = useState(notificationPermission);
	const [dismissed, setDismissed] = useState(bannerDismissed);
	const unlocked = useSyncExternalStore(subscribeAudioState, audioUnlocked);
	useEffect(() => {
		installAudioUnlock();
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "lcn-bar",
		children: [notificationsSupported() && permission === "default" && !dismissed && /* @__PURE__ */ jsxs("div", {
			className: "lcn-banner",
			role: "region",
			"aria-label": "Notifications",
			children: [
				/* @__PURE__ */ jsx("span", { children: "🔔 Never miss a patient chat." }),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: async () => setPermission(await requestNotificationPermission()),
					children: "Turn on notifications"
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "lcn-x",
					"aria-label": "Dismiss",
					onClick: () => {
						dismissBanner();
						setDismissed(true);
					},
					children: "✕"
				})
			]
		}), !unlocked && /* @__PURE__ */ jsx("span", {
			className: "lcn-hint",
			role: "status",
			children: "🔈 Click anywhere on this page to enable sound"
		})]
	});
}
//#endregion
export { NotificationsBanner as t };
