import { r as getUserAuthToken, t as api } from "./api-Hy3yifFV.js";
import { A as postToTabs, O as useAdmin, a as ErrorBoundary, k as onTabMessage } from "../entry-server.js";
/* empty css                        */
import { t as notificationLink } from "./adminNotificationLinks-Ixcvegy1.js";
import { n as speakPhrase } from "./liveChatHub-C_CUeVbR.js";
import { t as LiveChatAdminProvider } from "./LiveChatAdminProvider-BQSdGYRe.js";
import { n as marketingApi } from "./emailMarketingApi-BJpZkThy.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { io } from "socket.io-client";
//#region src/pages/admin/directCallAlertLabels.js
var ALERT_LABELS = {
	room_full: "Meeting full",
	repeated_retries: "Repeated reconnects",
	never_connected: "Never connected",
	pin_brute_force: "Repeated PIN verification failures"
};
function alertLabel(type) {
	if (typeof type === "string" && Object.prototype.hasOwnProperty.call(ALERT_LABELS, type)) return ALERT_LABELS[type];
	return String(type ?? "").replace(/[^a-zA-Z0-9]+/g, " ").trim().toLowerCase().replace(/^./, (c) => c.toUpperCase()) || "Alert";
}
//#endregion
//#region src/pages/admin/adminNotificationFeed.js
var POLL_MS = 3e4;
var MAX_ITEMS = 30;
var GENERAL = "/api/admin/notifications";
var DIRECT = "/api/direct-video-room/alerts";
function timeAgo(iso, now = Date.now()) {
	const ms = now - new Date(iso).getTime();
	const min = Math.floor(ms / 6e4);
	if (!(min >= 1)) return "just now";
	if (min < 60) return `${min}m ago`;
	const hr = Math.floor(min / 60);
	if (hr < 24) return `${hr}h ago`;
	return `${Math.floor(hr / 24)}d ago`;
}
function normalizeGeneral(n) {
	return {
		key: `n:${n.id}`,
		source: "general",
		id: n.id,
		title: n.title || "Notification",
		message: n.message || "",
		createdAt: n.createdAt,
		read: !!n.read,
		link: notificationLink(n),
		linkLabel: "View"
	};
}
function normalizeDirect(a) {
	return {
		key: `d:${a._id}`,
		source: "direct",
		id: a._id,
		title: alertLabel(a.type),
		message: `${a.message || ""}${a.doctorName ? ` — Dr. ${a.doctorName}` : ""}`,
		createdAt: a.createdAt,
		read: !!a.readAt,
		link: a.roomId ? `/admin-dashboard/direct-video-consultation/calls/${encodeURIComponent(a.roomId)}` : null,
		linkLabel: "View call →"
	};
}
var byNewest = (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
var unreadTotal = (state) => state.generalUnread + state.directUnread;
function createAdminNotificationFeed({ api, pollMs = POLL_MS, setIntervalFn = (...a) => setInterval(...a), clearIntervalFn = (...a) => clearInterval(...a) } = {}) {
	let state = {
		generalUnread: 0,
		directUnread: 0,
		items: [],
		status: "idle",
		partial: false,
		markError: ""
	};
	const listeners = /* @__PURE__ */ new Set();
	let timer = null;
	let active = false;
	let panelOpen = false;
	let countSeq = 0;
	let listSeq = 0;
	let countsInFlight = false;
	const patch = (next) => {
		state = {
			...state,
			...next
		};
		listeners.forEach((fn) => fn());
	};
	async function refreshCounts({ force = false } = {}) {
		if (!active || countsInFlight && !force) return;
		const seq = ++countSeq;
		countsInFlight = true;
		const [g, d] = await Promise.allSettled([api.get(`${GENERAL}/unread-count`), api.get(`${DIRECT}/unread-count`)]);
		if (seq === countSeq) countsInFlight = false;
		if (!active || seq !== countSeq) return;
		const next = {};
		if (g.status === "fulfilled") next.generalUnread = Number(g.value.data?.count) || 0;
		if (d.status === "fulfilled") next.directUnread = Number(d.value.data?.count) || 0;
		patch(next);
	}
	async function loadItems({ silent = false } = {}) {
		if (!active) return;
		const seq = ++listSeq;
		if (!silent) patch({
			status: "loading",
			markError: ""
		});
		const [g, d] = await Promise.allSettled([api.get(`${GENERAL}?limit=20`), api.get(`${DIRECT}?limit=20`)]);
		if (!active || seq !== listSeq) return;
		if (g.status === "rejected" && d.status === "rejected") {
			if (!silent) patch({
				status: "error",
				partial: false,
				items: []
			});
			return;
		}
		patch({
			items: [...g.status === "fulfilled" ? (g.value.data?.notifications || []).map(normalizeGeneral) : [], ...d.status === "fulfilled" ? (d.value.data?.alerts || []).map(normalizeDirect) : []].sort(byNewest).slice(0, MAX_ITEMS),
			status: "ready",
			partial: g.status === "rejected" || d.status === "rejected"
		});
	}
	const readPath = (item) => `${item.source === "general" ? GENERAL : DIRECT}/${item.id}/read`;
	const countField = (source) => source === "general" ? "generalUnread" : "directUnread";
	async function markRead(key) {
		const item = state.items.find((i) => i.key === key);
		if (!active || !item || item.read) return;
		countSeq += 1;
		listSeq += 1;
		const field = countField(item.source);
		patch({
			markError: "",
			[field]: Math.max(0, state[field] - 1),
			items: state.items.map((i) => i.key === key ? {
				...i,
				read: true
			} : i)
		});
		try {
			await api.post(readPath(item));
		} catch {
			if (active) patch({
				markError: "Couldn't mark it as read. Please try again.",
				[field]: state[field] + 1,
				items: state.items.map((i) => i.key === key ? {
					...i,
					read: false
				} : i)
			});
		}
		refreshCounts({ force: true });
	}
	async function markAllRead() {
		if (!active || state.generalUnread === 0) return;
		countSeq += 1;
		listSeq += 1;
		const previousUnread = state.generalUnread;
		const previousRead = new Map(state.items.filter((i) => i.source === "general").map((i) => [i.key, i.read]));
		patch({
			markError: "",
			generalUnread: 0,
			items: state.items.map((i) => i.source === "general" ? {
				...i,
				read: true
			} : i)
		});
		try {
			await api.post(`${GENERAL}/read-all`);
		} catch {
			if (active) patch({
				markError: "Couldn't mark all as read. Please try again.",
				generalUnread: previousUnread,
				items: state.items.map((i) => previousRead.has(i.key) ? {
					...i,
					read: previousRead.get(i.key)
				} : i)
			});
		}
		refreshCounts({ force: true });
	}
	function start() {
		if (active) return;
		active = true;
		countSeq += 1;
		listSeq += 1;
		countsInFlight = false;
		refreshCounts();
		timer = setIntervalFn(() => {
			refreshCounts();
			if (panelOpen) loadItems({ silent: true });
		}, pollMs);
	}
	function stop() {
		active = false;
		panelOpen = false;
		if (timer != null) clearIntervalFn(timer);
		timer = null;
	}
	function setPanelOpen(open) {
		panelOpen = !!open;
		if (panelOpen) loadItems();
	}
	return {
		start,
		stop,
		setPanelOpen,
		refreshCounts,
		loadItems,
		markRead,
		markAllRead,
		getState: () => state,
		subscribe: (fn) => {
			listeners.add(fn);
			return () => listeners.delete(fn);
		}
	};
}
//#endregion
//#region src/pages/admin/DirectCallAlertsBell.jsx
function DirectCallAlertsBell() {
	const [feed] = useState(() => createAdminNotificationFeed({ api }));
	const state = useSyncExternalStore(feed.subscribe, feed.getState);
	const [open, setOpen] = useState(false);
	const panelRef = useRef(null);
	useEffect(() => {
		feed.start();
		return () => feed.stop();
	}, [feed]);
	useEffect(() => {
		if (!open) return void 0;
		const onPointerDown = (event) => {
			if (panelRef.current && !panelRef.current.contains(event.target)) setOpen(false);
		};
		document.addEventListener("mousedown", onPointerDown);
		return () => document.removeEventListener("mousedown", onPointerDown);
	}, [open]);
	useEffect(() => {
		feed.setPanelOpen(open);
	}, [feed, open]);
	const total = unreadTotal(state);
	const { items, status, partial, markError } = state;
	return /* @__PURE__ */ jsxs("div", {
		ref: panelRef,
		className: "ad-bell",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			onClick: () => setOpen((prev) => !prev),
			"aria-label": total > 0 ? `Notifications, ${total} unread` : "Notifications",
			"aria-expanded": open,
			className: "ad-bell-btn",
			style: {
				position: "relative",
				background: "rgba(255,255,255,0.12)",
				border: "1px solid rgba(255,255,255,0.2)",
				borderRadius: 10,
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				cursor: "pointer",
				color: "#fff"
			},
			children: [/* @__PURE__ */ jsxs("svg", {
				width: "17",
				height: "17",
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.8",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				children: [/* @__PURE__ */ jsx("path", { d: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" }), /* @__PURE__ */ jsx("path", { d: "M13.73 21a2 2 0 0 1-3.46 0" })]
			}), total > 0 && /* @__PURE__ */ jsx("span", {
				style: {
					position: "absolute",
					top: -4,
					right: -4,
					background: "#ef4444",
					color: "#fff",
					borderRadius: 999,
					fontSize: 11,
					fontWeight: 700,
					minWidth: 18,
					height: 18,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: "0 4px"
				},
				children: total > 99 ? "99+" : total
			})]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "ad-bell-panel",
			style: {
				maxHeight: 420,
				overflowY: "auto",
				background: "#fff",
				border: "1px solid #e5e7eb",
				borderRadius: 12,
				boxShadow: "0 12px 32px rgba(0,0,0,0.14)",
				zIndex: 300
			},
			children: [
				/* @__PURE__ */ jsxs("div", {
					style: {
						padding: "10px 14px",
						fontWeight: 700,
						fontSize: 13,
						borderBottom: "1px solid #f1f5f9",
						color: "#0a1f44",
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
						gap: 8
					},
					children: [/* @__PURE__ */ jsx("span", { children: "Notifications" }), state.generalUnread > 0 && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: feed.markAllRead,
						title: "Marks the notifications read for you. Direct call alerts are marked one by one.",
						style: {
							fontSize: 12,
							color: "#4b5db8",
							fontWeight: 600,
							background: "none",
							border: "none",
							cursor: "pointer",
							padding: 0
						},
						children: "Mark all as read"
					})]
				}),
				markError && /* @__PURE__ */ jsx("div", {
					role: "alert",
					style: {
						padding: "8px 14px",
						fontSize: 12,
						color: "#b91c1c",
						background: "#fef2f2"
					},
					children: markError
				}),
				partial && status === "ready" && /* @__PURE__ */ jsxs("div", {
					role: "alert",
					style: {
						padding: "8px 14px",
						fontSize: 12,
						color: "#92400e",
						background: "#fffbeb"
					},
					children: [
						"Some notifications couldn't be loaded.",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => feed.loadItems(),
							style: retryStyle,
							children: "Retry"
						})
					]
				}),
				status === "loading" || status === "idle" ? /* @__PURE__ */ jsx("div", {
					style: {
						padding: 16,
						fontSize: 13,
						color: "#6b7280"
					},
					children: "Loading…"
				}) : status === "error" ? /* @__PURE__ */ jsxs("div", {
					role: "alert",
					style: {
						padding: 16,
						fontSize: 13,
						color: "#b91c1c"
					},
					children: [
						"Unable to load notifications. Please try again.",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => feed.loadItems(),
							style: {
								...retryStyle,
								fontSize: 13
							},
							children: "Retry"
						})
					]
				}) : items.length === 0 ? /* @__PURE__ */ jsx("div", {
					style: {
						padding: 16,
						fontSize: 13,
						color: "#6b7280"
					},
					children: "No notifications yet."
				}) : items.map((item) => /* @__PURE__ */ jsxs("div", {
					style: {
						padding: "10px 14px",
						borderBottom: "1px solid #f1f5f9",
						background: item.read ? "#fff" : "#eff6ff"
					},
					children: [
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								gap: 8
							},
							children: [/* @__PURE__ */ jsx("span", {
								style: {
									fontSize: 12,
									fontWeight: 700,
									color: "#0a1f44"
								},
								children: item.title
							}), /* @__PURE__ */ jsx("span", {
								style: {
									fontSize: 11,
									color: "#9ca3af",
									whiteSpace: "nowrap"
								},
								children: timeAgo(item.createdAt)
							})]
						}),
						item.message && /* @__PURE__ */ jsx("p", {
							style: {
								margin: "4px 0",
								fontSize: 12.5,
								color: "#374151"
							},
							children: item.message
						}),
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 10,
								alignItems: "center"
							},
							children: [item.link && /* @__PURE__ */ jsx(Link, {
								to: item.link,
								onClick: () => {
									setOpen(false);
									if (item.source === "general") feed.markRead(item.key);
								},
								style: {
									fontSize: 12,
									color: "#4b5db8",
									fontWeight: 600,
									textDecoration: "none"
								},
								children: item.linkLabel
							}), !item.read && /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => feed.markRead(item.key),
								style: {
									fontSize: 12,
									color: "#6b7280",
									background: "none",
									border: "none",
									cursor: "pointer",
									padding: 0
								},
								children: "Mark as read"
							})]
						})
					]
				}, item.key))
			]
		})]
	});
}
var retryStyle = {
	fontSize: 12,
	color: "#4b5db8",
	fontWeight: 600,
	background: "none",
	border: "none",
	cursor: "pointer",
	padding: 0
};
//#endregion
//#region src/pages/admin/registrationVoice.js
var REGISTRATION_PHRASE = "New patient registered";
var VOICE_GAP_MS = 1500;
var MAX_SPEAK_MS = 6e3;
var SEEN_CAP = 300;
var beats = (a, b) => {
	for (const key of [
		"activated",
		"visible",
		"random"
	]) if (a[key] !== b[key]) return a[key] > b[key];
	return String(a.tabId) > String(b.tabId);
};
function createRegistrationVoice({ speak, post = () => {}, tabId = Math.random().toString(36).slice(2), random = Math.random, isVisible = () => true, isActivated = () => true, now = () => Date.now(), setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id) } = {}) {
	const seen = /* @__PURE__ */ new Set();
	const claims = /* @__PURE__ */ new Map();
	const queue = [];
	let speaking = false;
	let lastEnd = -Infinity;
	let pumpTimer = null;
	let safetyTimer = null;
	const remember = (id) => {
		seen.add(id);
		if (seen.size > SEEN_CAP) for (const old of [...seen].slice(0, SEEN_CAP / 3)) seen.delete(old);
		if (claims.size > SEEN_CAP) for (const old of [...claims.keys()].slice(0, SEEN_CAP / 3)) claims.delete(old);
	};
	function pump() {
		clearTimer(pumpTimer);
		pumpTimer = null;
		if (speaking || !queue.length) return;
		const wait = lastEnd + VOICE_GAP_MS - now();
		if (wait > 0) {
			pumpTimer = setTimer(pump, wait);
			return;
		}
		queue.shift();
		speaking = true;
		let ended = false;
		const finish = () => {
			if (ended) return;
			ended = true;
			clearTimer(safetyTimer);
			speaking = false;
			lastEnd = now();
			pump();
		};
		safetyTimer = setTimer(finish, MAX_SPEAK_MS);
		let started = false;
		try {
			started = speak(REGISTRATION_PHRASE, { onEnd: finish }) !== false;
		} catch {
			started = false;
		}
		if (!started) finish();
	}
	function speakFor(id) {
		if (queue.length >= 5) return;
		queue.push(id);
		pump();
	}
	return {
		handleEvent(payload) {
			const id = typeof payload?.id === "string" ? payload.id : "";
			if (!id || seen.has(id)) return false;
			remember(id);
			const mine = {
				tabId,
				activated: isActivated() ? 1 : 0,
				visible: isVisible() ? 1 : 0,
				random: random()
			};
			post({
				type: "reg:claim",
				id,
				claim: mine
			});
			setTimer(() => {
				const others = claims.get(id) || [];
				claims.delete(id);
				if (others.every((other) => beats(mine, other))) speakFor(id);
			}, 300);
			return true;
		},
		handleTabMessage(message) {
			if (message?.type !== "reg:claim" || typeof message.id !== "string" || !message.claim) return;
			if (message.claim.tabId === tabId) return;
			const list = claims.get(message.id) || [];
			list.push(message.claim);
			claims.set(message.id, list);
		},
		_state: () => ({
			queued: queue.length,
			speaking
		})
	};
}
//#endregion
//#region src/pages/admin/useAdminRegistrationVoice.js
var parseTransports = (value) => {
	const list = String(value || "").split(",").map((t) => t.trim()).filter(Boolean);
	return list.length ? list : ["polling", "websocket"];
};
var adminToken = () => getUserAuthToken("admin") || getUserAuthToken("superadmin") || "";
var refs = 0;
var releaseTimer = null;
var socket = null;
var offTabs = null;
var voice = null;
function connect() {
	if (socket) return;
	voice = voice || createRegistrationVoice({
		speak: (text, options) => speakPhrase(text, options),
		post: postToTabs,
		isVisible: () => typeof document === "undefined" || document.visibilityState === "visible",
		isActivated: () => typeof navigator !== "undefined" && navigator.userActivation ? navigator.userActivation.hasBeenActive : true
	});
	offTabs = onTabMessage((message) => voice.handleTabMessage(message));
	const url = window.location.origin;
	socket = io(url, {
		path: "/socket.io/",
		transports: parseTransports(void 0),
		withCredentials: true,
		reconnection: true,
		reconnectionDelayMax: 3e4,
		auth: (cb) => cb({ token: adminToken() })
	});
	socket.on("connect", () => socket.emit("admin-alerts-watch", { token: adminToken() }));
	socket.on("admin-user-registered", (payload) => {
		try {
			voice.handleEvent(payload);
		} catch {}
	});
}
function disconnect() {
	offTabs?.();
	offTabs = null;
	socket?.off();
	socket?.disconnect();
	socket = null;
}
function useAdminRegistrationVoice(user) {
	const allowed = Boolean(user) && ["admin", "superadmin"].includes(user.role);
	useEffect(() => {
		if (!allowed) return void 0;
		refs += 1;
		clearTimeout(releaseTimer);
		connect();
		return () => {
			refs -= 1;
			if (refs <= 0) releaseTimer = setTimeout(() => refs <= 0 && disconnect(), 3e3);
		};
	}, [allowed]);
}
//#endregion
//#region src/pages/admin/adminNav.js
var NAV_ITEMS = [
	{
		key: "dashboard",
		label: "Dashboard",
		path: "/admin-dashboard",
		exact: true,
		icon: "dashboard"
	},
	{
		key: "doctors",
		label: "Doctors",
		icon: "ourDoctors",
		children: [{
			path: "/admin-dashboard/our-doctors",
			label: "Our Doctors",
			icon: "ourDoctors"
		}, {
			path: "/admin-dashboard/manage-doctors",
			label: "Manage Doctors",
			icon: "users"
		}]
	},
	{
		key: "users",
		label: "Users",
		icon: "users",
		children: [{
			path: "/admin-dashboard/manage-users",
			label: "Manage Users",
			icon: "users"
		}, {
			path: "/admin-dashboard/deletion-requests",
			label: "Deletion Requests",
			icon: "document"
		}]
	},
	{
		key: "appointments",
		label: "Appointments",
		path: "/admin-dashboard/appointments",
		icon: "calendar"
	},
	{
		key: "entries",
		label: "Appointment entries",
		path: "/admin-dashboard/appointment-entries",
		roles: ["admin", "superadmin"],
		icon: "document"
	},
	{
		key: "direct-video",
		label: "Direct Video Consultation",
		path: "/admin-dashboard/direct-video-consultation",
		icon: "video"
	},
	{
		key: "documents",
		label: "Documents",
		icon: "document",
		children: [
			{
				path: "/admin-dashboard/manual-invoices",
				paymentAdminPath: "/payment-admin/manual-invoices",
				label: "Manual Invoices",
				roles: [
					"paymentadmin",
					"admin",
					"superadmin"
				],
				icon: "document"
			},
			{
				path: "/admin-dashboard/gop",
				label: "Guarantee of Payment",
				roles: ["admin", "superadmin"],
				icon: "shield"
			},
			{
				path: "/admin-dashboard/medical-reports",
				label: "Medical Report",
				roles: ["admin", "superadmin"],
				icon: "document"
			}
		]
	},
	{
		key: "visit-notes",
		label: "Visit Notes",
		path: "/admin-dashboard/visit-notes",
		roles: ["admin", "superadmin"],
		icon: "document"
	},
	{
		key: "payment-links",
		path: "/admin-dashboard/payment-links",
		paymentAdminPath: "/payment-admin/payment-links",
		label: "Payment Links",
		roles: ["paymentadmin"],
		icon: "link"
	},
	{
		key: "payment-history",
		path: "/admin-dashboard/payment-link-history",
		paymentAdminPath: "/payment-admin/payment-history",
		label: "Payment History",
		roles: ["paymentadmin"],
		icon: "chart"
	},
	{
		key: "partner-cases",
		label: "Partner Cases",
		path: "/admin-dashboard/partner-cases",
		roles: ["admin", "superadmin"],
		icon: "partners"
	},
	{
		key: "email",
		label: "Email",
		path: "/admin-dashboard/email",
		roles: ["admin", "superadmin"],
		icon: "email"
	},
	{
		key: "email-marketing",
		label: "Email Marketing",
		path: "/admin-dashboard/email-marketing",
		roles: ["admin", "superadmin"],
		icon: "emailMarketing"
	},
	{
		key: "live-chat",
		label: "Live Chat",
		path: "/admin-dashboard/live-chat",
		external: true,
		roles: ["admin", "superadmin"],
		icon: "chat"
	},
	{
		key: "search-analytics",
		label: "Search Analytics",
		path: "/admin-dashboard/search-analytics",
		roles: ["admin", "superadmin"],
		icon: "chart"
	},
	{
		key: "tickets",
		label: "Support Tickets",
		path: "/admin-dashboard/tickets",
		icon: "ticket"
	}
];
var isVisibleTo = (item, role) => {
	if (role === "paymentadmin") return Boolean(item.roles?.includes("paymentadmin"));
	if (item.roles) return item.roles.includes(role);
	return !item.superadminOnly || role === "superadmin";
};
var pathMatches = (target, pathname, exact) => pathname === target || !exact && pathname.startsWith(`${target}/`);
var targetOf = (link, role) => role === "paymentadmin" && link.paymentAdminPath ? link.paymentAdminPath : link.path;
function buildNav(role, { liveChat = false, emailMarketing = false } = {}) {
	const withTarget = (link) => ({
		...link,
		target: targetOf(link, role)
	});
	return NAV_ITEMS.filter((item) => item.key !== "live-chat" || liveChat).filter((item) => item.key !== "email-marketing" || emailMarketing).map((item) => item.children ? {
		...item,
		links: item.children.filter((c) => isVisibleTo(c, role)).map(withTarget)
	} : item).filter((item) => item.children ? item.links.length > 0 : isVisibleTo(item, role));
}
//#endregion
//#region src/pages/admin/AdminLayout.jsx
var svg = (children) => /* @__PURE__ */ jsx("svg", {
	width: "17",
	height: "17",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "1.8",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children
});
var ICONS = {
	dashboard: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "3",
			width: "7",
			height: "7",
			rx: "1"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "14",
			y: "3",
			width: "7",
			height: "7",
			rx: "1"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "14",
			width: "7",
			height: "7",
			rx: "1"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "14",
			y: "14",
			width: "7",
			height: "7",
			rx: "1"
		})
	] })),
	ourDoctors: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }),
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "7",
			r: "4"
		}),
		/* @__PURE__ */ jsx("path", { d: "M12 11v4M10 13h4" })
	] })),
	users: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" }),
		/* @__PURE__ */ jsx("circle", {
			cx: "9",
			cy: "7",
			r: "4"
		}),
		/* @__PURE__ */ jsx("path", { d: "M23 21v-2a4 4 0 0 0-3-3.87" }),
		/* @__PURE__ */ jsx("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" })
	] })),
	calendar: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "4",
			width: "18",
			height: "18",
			rx: "2"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "2",
			x2: "16",
			y2: "6"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "8",
			y1: "2",
			x2: "8",
			y2: "6"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "3",
			y1: "10",
			x2: "21",
			y2: "10"
		})
	] })),
	video: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M23 7l-7 5 7 5V7z" }), /* @__PURE__ */ jsx("rect", {
		x: "1",
		y: "5",
		width: "15",
		height: "14",
		rx: "2",
		ry: "2"
	})] })),
	link: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.93" }), /* @__PURE__ */ jsx("path", { d: "M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07L13 19.07" })] })),
	chart: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M3 3v18h18" }), /* @__PURE__ */ jsx("path", { d: "M7 14l3-3 3 2 5-6" })] })),
	document: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
		/* @__PURE__ */ jsx("polyline", { points: "14 2 14 8 20 8" }),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "13",
			x2: "8",
			y2: "13"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "17",
			x2: "8",
			y2: "17"
		})
	] })),
	shield: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M20 13c0 5-3.5 7.5-7.35 8.95a1 1 0 0 1-1.3 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.79 17 5 19 5a1 1 0 0 1 1 1z" }), /* @__PURE__ */ jsx("path", { d: "m9 12 2 2 4-4" })] })),
	partners: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }),
		/* @__PURE__ */ jsx("circle", {
			cx: "9",
			cy: "7",
			r: "4"
		}),
		/* @__PURE__ */ jsx("path", { d: "M22 21v-2a4 4 0 0 0-3-3.87" }),
		/* @__PURE__ */ jsx("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" })
	] })),
	chat: svg(/* @__PURE__ */ jsx(Fragment$1, { children: /* @__PURE__ */ jsx("path", { d: "M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" }) })),
	email: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("rect", {
		x: "3",
		y: "5",
		width: "18",
		height: "14",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "m3 7 9 6 9-6" })] })),
	emailMarketing: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "m3 11 15-6v14L3 13z" }),
		/* @__PURE__ */ jsx("path", { d: "M7 13.5V18a2 2 0 0 0 4 0v-2.5" }),
		/* @__PURE__ */ jsx("path", { d: "M21 9.5v5" })
	] })),
	ticket: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M15 5v2" }),
		/* @__PURE__ */ jsx("path", { d: "M15 11v2" }),
		/* @__PURE__ */ jsx("path", { d: "M15 17v2" }),
		/* @__PURE__ */ jsx("path", { d: "M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z" })
	] }))
};
var SHELL_ICONS = {
	chevronRight: /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "m9 6 6 6-6 6" })
	}),
	chevronLeft: /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "m15 6-6 6 6 6" })
	}),
	chevronDown: /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "m6 9 6 6 6-6" })
	}),
	burger: /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "M4 7h16M4 12h16M4 17h16" })
	}),
	signOut: /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" })
	})
};
var COLLAPSE_KEY = "hc-admin-sidebar-collapsed";
var readCollapsed = () => {
	try {
		return window.localStorage.getItem(COLLAPSE_KEY) === "1";
	} catch {
		return false;
	}
};
var saveCollapsed = (value) => {
	try {
		window.localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
	} catch {}
};
var NAV_COUNTS = {};
var HOT_KEYS = new Set(["email", "live-chat"]);
var ROLE_LABELS = {
	superadmin: "Super Admin",
	paymentadmin: "Payment Admin",
	admin: "Admin"
};
var ROLE_CLASSES = {
	superadmin: "ash-role--super",
	paymentadmin: "ash-role--payment",
	admin: "ash-role--admin"
};
function useMediaQuery(query) {
	const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
	useEffect(() => {
		const media = window.matchMedia(query);
		const onChange = (event) => setMatches(event.matches);
		media.addEventListener("change", onChange);
		return () => media.removeEventListener("change", onChange);
	}, [query]);
	return matches;
}
function NavCount({ itemKey }) {
	const count = NAV_COUNTS[itemKey];
	if (!count) return null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
		className: `ash-nav-count${HOT_KEYS.has(itemKey) ? " ash-nav-count--hot" : ""}`,
		children: count
	}), /* @__PURE__ */ jsx("span", {
		className: "ash-nav-dot",
		"aria-hidden": "true"
	})] });
}
function LiveChatNavLink({ item, mini }) {
	return /* @__PURE__ */ jsxs("a", {
		href: item.path,
		target: "_blank",
		rel: "noopener",
		className: "ash-nav-item",
		title: mini ? `${item.label} (opens in a new tab)` : "Opens in a new tab",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "ash-nav-icon",
				children: ICONS[item.icon]
			}),
			/* @__PURE__ */ jsx("span", {
				className: "ash-nav-label",
				children: item.label
			}),
			/* @__PURE__ */ jsx(NavCount, { itemKey: item.key })
		]
	});
}
function NavGroup({ item, links, active, isLinkActive, open, mini, onToggle, onNavigate }) {
	const menuId = `ad-submenu-${item.key}`;
	const onButtonKeyDown = (event) => {
		if (event.key === "Escape" && open) {
			event.preventDefault();
			onToggle(item.key, false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "ash-nav-group",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: `ash-nav-item ash-nav-parent${active ? " within" : ""}${open ? " open" : ""}`,
			"aria-expanded": open,
			"aria-controls": menuId,
			title: mini ? item.label : void 0,
			onClick: () => onToggle(item.key, !open),
			onKeyDown: onButtonKeyDown,
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "ash-nav-icon",
					children: ICONS[item.icon]
				}),
				/* @__PURE__ */ jsx("span", {
					className: "ash-nav-label",
					children: item.label
				}),
				/* @__PURE__ */ jsx(NavCount, { itemKey: item.key }),
				/* @__PURE__ */ jsx("span", {
					className: "ash-nav-arrow",
					"aria-hidden": "true",
					children: SHELL_ICONS.chevronRight
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "ash-subnav",
			id: menuId,
			hidden: !open || mini,
			children: links.map((link) => /* @__PURE__ */ jsxs(Link, {
				to: link.target,
				className: `ash-nav-item${isLinkActive(link) ? " active" : ""}`,
				"aria-current": isLinkActive(link) ? "page" : void 0,
				onClick: onNavigate,
				children: [/* @__PURE__ */ jsx("span", {
					className: "ash-nav-icon",
					children: ICONS[link.icon]
				}), /* @__PURE__ */ jsx("span", {
					className: "ash-nav-label",
					children: link.label
				})]
			}, link.target))
		})]
	});
}
function ProfileMenu({ user, onSignOut }) {
	const [open, setOpen] = useState(false);
	const root = useRef(null);
	const chip = useRef(null);
	const first = useRef(null);
	const initials = (user.name || "").split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "A";
	const roleLabel = ROLE_LABELS[user.role] || "Admin";
	useEffect(() => {
		if (!open) return void 0;
		first.current?.focus();
		const onKeyDown = (event) => {
			if (event.key !== "Escape") return;
			setOpen(false);
			chip.current?.focus();
		};
		const onPointerDown = (event) => {
			if (root.current && !root.current.contains(event.target)) setOpen(false);
		};
		document.addEventListener("keydown", onKeyDown);
		document.addEventListener("mousedown", onPointerDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("mousedown", onPointerDown);
		};
	}, [open]);
	return /* @__PURE__ */ jsxs("div", {
		className: "ash-prof",
		ref: root,
		children: [/* @__PURE__ */ jsxs("button", {
			ref: chip,
			type: "button",
			className: "ash-chip",
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-label": `${user.name || "Account"}, ${roleLabel}. Account menu`,
			onClick: () => setOpen((v) => !v),
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "ash-avatar",
					children: initials
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "ash-chip-text",
					children: [/* @__PURE__ */ jsx("b", { children: user.name }), /* @__PURE__ */ jsx("span", {
						className: `ash-role ${ROLE_CLASSES[user.role] || "ash-role--admin"}`,
						children: roleLabel.toUpperCase()
					})]
				}),
				/* @__PURE__ */ jsx("span", {
					className: "ash-chip-caret",
					"aria-hidden": "true",
					children: SHELL_ICONS.chevronDown
				})
			]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "ash-menu",
			role: "menu",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "ash-menu-head",
				children: [/* @__PURE__ */ jsx("b", { children: user.name }), user.email && /* @__PURE__ */ jsx("small", { children: user.email })]
			}), /* @__PURE__ */ jsxs("button", {
				ref: first,
				type: "button",
				role: "menuitem",
				className: "ash-menu-item ash-menu-item--danger",
				onClick: () => {
					setOpen(false);
					onSignOut();
				},
				children: [SHELL_ICONS.signOut, "Sign out"]
			})]
		})]
	});
}
function AdminLayout({ children }) {
	const { admin: user, loading, logout: contextLogout } = useAdmin();
	useAdminRegistrationVoice(user);
	const [sideOpen, setSideOpen] = useState(false);
	const [collapsed, setCollapsed] = useState(readCollapsed);
	const [openKey, setOpenKey] = useState(void 0);
	const isPhone = useMediaQuery("(max-width: 900px)");
	const burgerRef = useRef(null);
	const navigate = useNavigate();
	const location = useLocation();
	const mini = collapsed && !isPhone;
	useEffect(() => {
		if (!loading && (!user || ![
			"admin",
			"superadmin",
			"paymentadmin"
		].includes(user.role))) navigate("/adminauth");
	}, [
		user,
		loading,
		navigate
	]);
	const [marketingAllowed, setMarketingAllowed] = useState(false);
	useEffect(() => {
		if (!user || !["admin", "superadmin"].includes(user.role)) return void 0;
		let live = true;
		marketingApi.access().then((r) => live && setMarketingAllowed(Boolean(r?.allowed))).catch(() => live && setMarketingAllowed(false));
		return () => {
			live = false;
		};
	}, [`${user?.role || ""}:${user?._id || user?.id || user?.email || ""}`]);
	if (!isPhone && sideOpen) setSideOpen(false);
	useEffect(() => {
		if (!sideOpen || !isPhone) return void 0;
		const onKeyDown = (event) => {
			if (event.key !== "Escape") return;
			setSideOpen(false);
			burgerRef.current?.focus();
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [sideOpen, isPhone]);
	const logout = async () => {
		await contextLogout();
		navigate(user?.role === "paymentadmin" ? "/payment-admin-login" : "/adminauth");
	};
	if (loading || !user) return null;
	const pathname = location.pathname;
	const leavesOf = (item) => item.children ? item.children : [item];
	const EXTRA_TITLES = { "/payment-admin/payment-links": "Payment Links" };
	let titleLeaf = null;
	let titleParent = null;
	let titleLength = -1;
	NAV_ITEMS.forEach((item) => {
		leavesOf(item).forEach((leaf) => {
			[leaf.path, leaf.paymentAdminPath].filter(Boolean).forEach((candidate) => {
				if (pathMatches(candidate, pathname, leaf.exact) && candidate.length > titleLength) {
					titleLeaf = leaf;
					titleParent = item.children ? item.label : null;
					titleLength = candidate.length;
				}
			});
		});
	});
	const pageTitle = titleLeaf && (titleLeaf.title || titleLeaf.label) || EXTRA_TITLES[pathname] || "Admin";
	const crumbParent = titleParent || "Workspace";
	const visibleItems = buildNav(user.role, {
		liveChat: false,
		emailMarketing: marketingAllowed
	});
	let activeTarget = null;
	visibleItems.flatMap((item) => item.links ? item.links : [{
		...item,
		target: targetOf(item, user.role)
	}]).forEach((leaf) => {
		if (pathMatches(leaf.target, pathname, leaf.exact) && leaf.target.length > (activeTarget?.length ?? -1)) activeTarget = leaf.target;
	});
	const isLinkActive = (link) => link.target === activeTarget;
	const closeDrawer = () => setSideOpen(false);
	const toggleCollapsed = () => {
		setCollapsed((value) => {
			saveCollapsed(!value);
			return !value;
		});
	};
	const toggleGroup = (key, open) => {
		if (mini) {
			setCollapsed(false);
			saveCollapsed(false);
			setOpenKey(key);
			return;
		}
		setOpenKey(open ? key : null);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: `ad-root ash-root${mini ? " ash-mini" : ""}`,
		children: [
			/* @__PURE__ */ jsx(LiveChatAdminProvider, { user }),
			sideOpen && isPhone && /* @__PURE__ */ jsx("div", {
				className: "ash-scrim",
				onClick: () => setSideOpen(false)
			}),
			/* @__PURE__ */ jsxs("aside", {
				id: "ad-sidebar",
				className: `ash-sidebar${sideOpen ? " open" : ""}`,
				"aria-label": "Admin navigation",
				inert: isPhone && !sideOpen,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "ash-brand",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "ash-logo",
								"aria-hidden": "true",
								children: "H"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "ash-brand-text",
								children: [/* @__PURE__ */ jsx("b", { children: "Humancare" }), /* @__PURE__ */ jsx("small", { children: "ADMIN CONSOLE" })]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "ash-collapse",
								"aria-label": mini ? "Expand sidebar" : "Collapse sidebar",
								title: mini ? "Expand sidebar" : "Collapse sidebar",
								onClick: toggleCollapsed,
								children: SHELL_ICONS.chevronLeft
							})
						]
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "ash-nav",
						"aria-label": "Main",
						children: visibleItems.map((item) => {
							if (item.links) {
								const active = item.links.some(isLinkActive);
								const open = openKey === item.key || openKey === void 0 && active;
								return /* @__PURE__ */ jsx(NavGroup, {
									item,
									links: item.links,
									active,
									isLinkActive,
									open,
									mini,
									onToggle: toggleGroup,
									onNavigate: closeDrawer
								}, item.key);
							}
							if (item.external) return /* @__PURE__ */ jsx(LiveChatNavLink, {
								item,
								mini
							}, item.key);
							const target = targetOf(item, user.role);
							const active = target === activeTarget;
							return /* @__PURE__ */ jsxs(Link, {
								to: target,
								className: `ash-nav-item${active ? " active" : ""}`,
								"aria-current": active ? "page" : void 0,
								title: mini ? item.label : void 0,
								onClick: closeDrawer,
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "ash-nav-icon",
										children: ICONS[item.icon]
									}),
									/* @__PURE__ */ jsx("span", {
										className: "ash-nav-label",
										children: item.label
									}),
									/* @__PURE__ */ jsx(NavCount, { itemKey: item.key })
								]
							}, target);
						})
					}),
					/* @__PURE__ */ jsx("div", {
						className: "ash-foot",
						children: /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: "ash-nav-item ash-signout",
							title: "Sign out",
							onClick: logout,
							children: [/* @__PURE__ */ jsx("span", {
								className: "ash-nav-icon",
								children: SHELL_ICONS.signOut
							}), /* @__PURE__ */ jsx("span", {
								className: "ash-nav-label",
								children: "Sign out"
							})]
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("main", {
				className: "ad-main ash-main",
				id: "main-content",
				tabIndex: -1,
				children: [/* @__PURE__ */ jsxs("header", {
					className: "ash-topbar",
					children: [
						/* @__PURE__ */ jsx("button", {
							ref: burgerRef,
							type: "button",
							className: "ad-menu-btn ash-menu-btn",
							"aria-label": sideOpen ? "Close navigation menu" : "Open navigation menu",
							"aria-controls": "ad-sidebar",
							"aria-expanded": sideOpen,
							onClick: () => setSideOpen((p) => !p),
							children: SHELL_ICONS.burger
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ash-ttl",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "ash-crumb",
								children: [
									crumbParent,
									/* @__PURE__ */ jsx("span", {
										className: "ash-crumb-sep",
										"aria-hidden": "true",
										children: SHELL_ICONS.chevronRight
									}),
									/* @__PURE__ */ jsx("span", { children: pageTitle })
								]
							}), /* @__PURE__ */ jsx("div", {
								className: "ash-topbar-title",
								children: pageTitle
							})]
						}),
						/* @__PURE__ */ jsx("span", { className: "ash-topbar-sp" }),
						/* @__PURE__ */ jsxs("div", {
							className: "ash-topbar-right",
							children: [
								["admin", "superadmin"].includes(user.role) && /* @__PURE__ */ jsx(DirectCallAlertsBell, {}),
								/* @__PURE__ */ jsx("span", {
									className: "ash-vr",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ jsx(ProfileMenu, {
									user,
									onSignOut: logout
								})
							]
						})
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "ad-content",
					children: /* @__PURE__ */ jsx(ErrorBoundary, {
						resetKey: location.pathname,
						children
					})
				})]
			})
		]
	});
}
//#endregion
export { AdminLayout as default };
