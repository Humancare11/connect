import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { p as registerLiveChatTab } from "./liveChatHub-C_CUeVbR.js";
import { t as LiveChatAdminProvider } from "./LiveChatAdminProvider-BQSdGYRe.js";
import { t as useLiveChatAdmin } from "./useLiveChatAdmin-u4haJK7n.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/useLiveChatTheme.js
var KEY = "hc-livechat-theme";
var read = () => {
	try {
		return localStorage.getItem(KEY) === "light" ? "light" : "dark";
	} catch {
		return "dark";
	}
};
function useLiveChatTheme() {
	const [theme, setTheme] = useState(read);
	return {
		theme,
		toggle: useCallback(() => {
			setTheme((current) => {
				const next = current === "dark" ? "light" : "dark";
				try {
					localStorage.setItem(KEY, next);
				} catch {}
				return next;
			});
		}, [])
	};
}
//#endregion
//#region src/pages/admin/livechat/LiveChatShell.jsx
var BASE = "/admin-dashboard/live-chat";
var ITEMS = [
	{
		path: BASE,
		label: "Real-time visitors",
		icon: "eye",
		exact: true
	},
	{
		path: `${BASE}/ai-chats`,
		label: "AI chats",
		icon: "bot",
		badge: "ai"
	},
	{
		path: `${BASE}/agent-chats`,
		label: "Live agent chats",
		icon: "headset",
		badge: "live"
	},
	{
		path: `${BASE}/archive`,
		label: "Archive",
		icon: "archive"
	},
	{
		path: `${BASE}/ai-review`,
		label: "AI Review",
		icon: "shield",
		reviewOnly: true
	},
	{
		path: `${BASE}/trash`,
		label: "Trash",
		icon: "trash",
		superOnly: true
	},
	{
		path: `${BASE}/team`,
		label: "Team",
		icon: "users"
	},
	{
		path: `${BASE}/reports`,
		label: "Reports",
		icon: "chart"
	},
	{
		path: `${BASE}/settings`,
		label: "AI agent settings",
		icon: "sliders"
	}
];
var BASE_API = "/api/admin/livechat";
var isChatRoute = (pathname) => /\/live-chat\/(ai-chats|agent-chats)(\/|$)/.test(pathname);
var matches = (item, pathname) => item.exact ? pathname === item.path : pathname === item.path || pathname.startsWith(`${item.path}/`);
var initialsOf = (name) => String(name || "").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
function LiveChatShell({ children }) {
	const { admin: user, logout: contextLogout } = useAdmin();
	const { unread } = useLiveChatAdmin();
	const { theme, toggle } = useLiveChatTheme();
	const { pathname } = useLocation();
	const navigate = useNavigate();
	const [collapsed, setCollapsed] = useState(false);
	const [phoneOpen, setPhoneOpen] = useState(false);
	const [canReview, setCanReview] = useState(false);
	const autoCollapsed = useRef(false);
	useEffect(() => {
		let cancelled = false;
		api.get(`${BASE_API}/review/access`).then(({ data }) => {
			if (!cancelled) setCanReview(Boolean(data.canReview));
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, []);
	useEffect(() => {
		document.documentElement.classList.add("lc-shell-open");
		return () => document.documentElement.classList.remove("lc-shell-open");
	}, []);
	useEffect(() => registerLiveChatTab((path) => navigate(path)), [navigate]);
	useEffect(() => {
		setPhoneOpen(false);
		if (isChatRoute(pathname)) {
			if (!collapsed) {
				autoCollapsed.current = true;
				setCollapsed(true);
			}
		} else if (autoCollapsed.current) {
			autoCollapsed.current = false;
			setCollapsed(false);
		}
	}, [pathname]);
	const toggleSide = () => {
		if (window.matchMedia("(max-width: 768px)").matches) {
			setPhoneOpen((open) => !open);
			return;
		}
		autoCollapsed.current = false;
		setCollapsed((value) => !value);
	};
	const logout = async () => {
		await contextLogout();
		navigate("/adminauth");
	};
	const roleLabel = user?.role === "superadmin" ? "Super Admin" : "Admin";
	return /* @__PURE__ */ jsxs("div", {
		className: "lcx",
		"data-theme": theme,
		children: [/* @__PURE__ */ jsxs("div", {
			className: `lx-root${collapsed ? " collapsed" : ""}${phoneOpen ? " side-open" : ""}`,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "lx-scrim",
					onClick: () => setPhoneOpen(false)
				}),
				/* @__PURE__ */ jsx("button", {
					className: "lx-fab",
					type: "button",
					onClick: toggleSide,
					"aria-label": "Open the menu",
					title: "Menu",
					children: /* @__PURE__ */ jsxs("svg", {
						width: "20",
						height: "20",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						children: [
							/* @__PURE__ */ jsx("line", {
								x1: "3",
								y1: "6",
								x2: "21",
								y2: "6"
							}),
							/* @__PURE__ */ jsx("line", {
								x1: "3",
								y1: "12",
								x2: "21",
								y2: "12"
							}),
							/* @__PURE__ */ jsx("line", {
								x1: "3",
								y1: "18",
								x2: "21",
								y2: "18"
							})
						]
					})
				}),
				/* @__PURE__ */ jsxs("aside", {
					className: "lx-sidebar",
					"aria-label": "Live Chat menu",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "lx-profile",
							children: [/* @__PURE__ */ jsx("div", {
								className: "lx-profile-avatar",
								children: initialsOf(user?.name) || "A"
							}), /* @__PURE__ */ jsxs("div", {
								className: "lx-profile-info",
								children: [/* @__PURE__ */ jsx("div", {
									className: "lx-profile-name",
									children: user?.name || "Admin"
								}), /* @__PURE__ */ jsx("div", {
									className: "lx-profile-role",
									children: roleLabel
								})]
							})]
						}),
						/* @__PURE__ */ jsxs("nav", {
							className: "lx-nav",
							"data-lenis-prevent": true,
							children: [/* @__PURE__ */ jsxs(Link, {
								to: "/admin-dashboard",
								className: "lx-nav-item",
								title: "Admin dashboard",
								children: [/* @__PURE__ */ jsx("span", {
									className: "lx-nav-icon",
									children: /* @__PURE__ */ jsx(Icon, {
										name: "back",
										size: 17
									})
								}), /* @__PURE__ */ jsx("span", {
									className: "lx-nav-label",
									children: "Admin dashboard"
								})]
							}), ITEMS.filter((item) => (!item.superOnly || user?.role === "superadmin") && (!item.reviewOnly || canReview)).map((item) => {
								const active = matches(item, pathname);
								const count = item.badge ? unread[item.badge] || 0 : 0;
								return /* @__PURE__ */ jsxs(Link, {
									to: item.path,
									className: `lx-nav-item${active ? " active" : ""}`,
									title: item.label,
									"aria-current": active ? "page" : void 0,
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "lx-nav-icon",
											children: /* @__PURE__ */ jsx(Icon, {
												name: item.icon,
												size: 17
											})
										}),
										/* @__PURE__ */ jsx("span", {
											className: "lx-nav-label",
											children: item.label
										}),
										count > 0 && /* @__PURE__ */ jsx("span", {
											className: "lx-nav-badge",
											children: count > 99 ? "99+" : count
										})
									]
								}, item.path);
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lx-sidebar-footer",
							children: [
								/* @__PURE__ */ jsxs("button", {
									className: "lx-collapse-btn",
									type: "button",
									onClick: toggleSide,
									title: "Collapse or expand sidebar",
									"aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar",
									children: [/* @__PURE__ */ jsx("svg", {
										width: "16",
										height: "16",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "1.8",
										strokeLinecap: "round",
										strokeLinejoin: "round",
										children: /* @__PURE__ */ jsx("path", { d: "m11 17-5-5 5-5M18 17l-5-5 5-5" })
									}), /* @__PURE__ */ jsx("span", {
										className: "lx-nav-label",
										children: "Collapse"
									})]
								}),
								/* @__PURE__ */ jsxs("button", {
									className: "lx-collapse-btn lx-theme-btn",
									type: "button",
									onClick: toggle,
									title: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
									"aria-label": theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
									children: [/* @__PURE__ */ jsx(Icon, {
										name: theme === "dark" ? "sun" : "moon",
										size: 16
									}), /* @__PURE__ */ jsx("span", {
										className: "lx-nav-label",
										children: theme === "dark" ? "Light mode" : "Dark mode"
									})]
								}),
								/* @__PURE__ */ jsxs("button", {
									className: "lx-logout-btn",
									type: "button",
									onClick: logout,
									children: [/* @__PURE__ */ jsxs("svg", {
										width: "16",
										height: "16",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "1.8",
										strokeLinecap: "round",
										strokeLinejoin: "round",
										children: [
											/* @__PURE__ */ jsx("path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }),
											/* @__PURE__ */ jsx("polyline", { points: "16 17 21 12 16 7" }),
											/* @__PURE__ */ jsx("line", {
												x1: "21",
												y1: "12",
												x2: "9",
												y2: "12"
											})
										]
									}), /* @__PURE__ */ jsx("span", {
										className: "lx-nav-label",
										children: "Sign Out"
									})]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ jsx("main", {
					className: "lx-main",
					children: /* @__PURE__ */ jsx("div", {
						className: "lx-content",
						"data-lenis-prevent": true,
						children
					})
				})
			]
		}), /* @__PURE__ */ jsx(LiveChatAdminProvider, { user })]
	});
}
//#endregion
export { LiveChatShell as default };
