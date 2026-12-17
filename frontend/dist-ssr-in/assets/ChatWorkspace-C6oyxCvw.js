import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { t as useLiveChatAdmin } from "./useLiveChatAdmin-u4haJK7n.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { t as NotificationsBanner } from "./NotificationsBanner-B4MxCnhd.js";
import { a as timeOf } from "./DeleteChatsDialog-CYbsWh_Q.js";
import { u as initials } from "./PatientContext-BRPA3DOe.js";
import { n as ChatConversation, t as PatientPanel } from "./ChatDetailsPanel-Cm7mVAzq.js";
import { useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
var IST_OFFSET_MS = 5.5 * 36e5;
var DAY_MS = 864e5;
var istDayStart = (ms) => Math.floor((ms + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS;
var activityAt = (row) => new Date(row.lastMessageAt || row.startedAt || 0).getTime();
function bucketOf(row, nowMs) {
	const at = activityAt(row);
	if (!Number.isFinite(at) || !Number.isFinite(nowMs)) return "active";
	if (nowMs - at < 6e5) return "active";
	if (row.mode === "queue") return "active";
	return at >= istDayStart(nowMs) ? "recent" : "archive";
}
//#endregion
//#region src/pages/admin/livechat/ChatList.jsx
var RECENT = "Recent (temp archive)";
var groupsFor = (view, me) => view === "live" ? [
	["Queue", (c) => c.bucket === "active" && c.mode === "queue"],
	["My chats", (c) => c.bucket === "active" && c.mode === "live" && c.assignee?.id === me],
	["Other agents", (c) => c.bucket === "active" && c.mode === "live" && c.assignee?.id !== me],
	["Back with the AI", (c) => c.bucket === "active" && c.mode === "ai"],
	["Ended or resolved", (c) => c.bucket === "active" && c.mode === "archived"],
	[RECENT, (c) => c.bucket === "recent"]
] : [
	["Talking to the AI", (c) => c.bucket === "active" && c.mode !== "archived"],
	["Ended or resolved", (c) => c.bucket === "active" && c.mode === "archived"],
	[RECENT, (c) => c.bucket === "recent"]
];
function Item({ row, active, typing, onSelect }) {
	const last = row.preview;
	let preview = "";
	let withReply = false;
	if (last) {
		withReply = last.sender === "ai" || last.sender === "agent";
		preview = last.text;
	}
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: `wk-conv${active ? " is-active" : ""}${row.mode === "archived" ? " is-closed" : ""}`,
		onClick: () => onSelect(row.conversationId),
		children: [/* @__PURE__ */ jsx("span", {
			className: `wk-av${row.name ? "" : " wk-av--anon"}`,
			children: row.name ? initials(row.name) : "V"
		}), /* @__PURE__ */ jsxs("span", {
			className: "wk-conv-main",
			children: [/* @__PURE__ */ jsxs("span", {
				className: "wk-row",
				children: [/* @__PURE__ */ jsx("span", {
					className: "wk-conv-name",
					children: row.name || row.ip || "Visitor"
				}), /* @__PURE__ */ jsx("span", {
					className: "wk-mono wk-small wk-muted",
					children: timeOf(row.preview?.at || row.lastMessageAt)
				})]
			}), /* @__PURE__ */ jsxs("span", {
				className: "wk-row",
				children: [typing ? /* @__PURE__ */ jsx("span", {
					className: "wk-prev wk-prev--typing",
					children: "typing…"
				}) : /* @__PURE__ */ jsxs("span", {
					className: "wk-prev",
					children: [withReply && /* @__PURE__ */ jsx(Icon, {
						name: "reply",
						size: 13
					}), /* @__PURE__ */ jsx("span", {
						style: {
							overflow: "hidden",
							textOverflow: "ellipsis"
						},
						children: preview
					})]
				}), row.unread > 0 && /* @__PURE__ */ jsx("span", {
					className: "wk-badge",
					children: row.unread
				})]
			})]
		})]
	});
}
function ChatList({ view, rows, me, activeId, typing, query, onQuery, onSelect, loading, clockOffset = 0 }) {
	const [collapsed, setCollapsed] = useState({});
	const [tick, setTick] = useState(() => Date.now());
	useEffect(() => {
		const timer = window.setInterval(() => setTick(Date.now()), 15e3);
		return () => window.clearInterval(timer);
	}, []);
	const live = view === "live";
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		const current = rows.map((r) => ({
			...r,
			bucket: bucketOf(r, tick + clockOffset)
		})).filter((r) => r.bucket !== "archive");
		if (!q) return current;
		return current.filter((r) => [
			r.name,
			r.email,
			r.ip,
			r.city,
			r.state,
			r.country,
			r.conversationId,
			r.topic
		].join(" ").toLowerCase().includes(q));
	}, [
		rows,
		query,
		tick,
		clockOffset
	]);
	return /* @__PURE__ */ jsxs("nav", {
		className: "wk-list",
		"aria-label": "Chats",
		"data-lenis-prevent": true,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "lhead",
				children: live ? "All chats" : "AI chats"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "wk-notif",
				children: /* @__PURE__ */ jsx(NotificationsBanner, {})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "wk-search",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "search",
					size: 16
				}), /* @__PURE__ */ jsx("input", {
					type: "search",
					value: query,
					onChange: (e) => onQuery(e.target.value),
					placeholder: "Search name, email, IP or city",
					"aria-label": "Search chats"
				})]
			}),
			/* @__PURE__ */ jsxs("div", { children: [!loading && filtered.length === 0 && /* @__PURE__ */ jsx("div", {
				className: "wk-empty",
				children: query ? "No chats match" : live ? "No live agent chats yet" : "No AI chats right now"
			}), groupsFor(view, me).map(([title, test]) => {
				const items = filtered.filter(test).sort((a, b) => activityAt(b) - activityAt(a));
				if (!items.length) return null;
				const closed = collapsed[title];
				return /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "lh",
					children: /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "lh-t",
						"aria-expanded": !closed,
						onClick: () => setCollapsed({
							...collapsed,
							[title]: !closed
						}),
						children: [
							title,
							" ",
							items.length,
							" ",
							/* @__PURE__ */ jsx(Icon, {
								name: "chevD",
								size: 15
							})
						]
					})
				}), !closed && items.map((row) => /* @__PURE__ */ jsx(Item, {
					row,
					active: row.conversationId === activeId,
					typing: typing.has(row.visitorId),
					onSelect
				}, row.conversationId))] }, title);
			})] })
		]
	});
}
//#endregion
//#region src/pages/admin/livechat/ChatWorkspace.jsx
var BASE = "/api/admin/livechat";
var PAGE = {
	ai: "ai-chats",
	live: "agent-chats"
};
var MESSAGES = {
	assigned: (e) => `${e.assignee?.name || "Another agent"} already has this chat.`,
	not_assignee: (e) => `${e.assignee?.name || "Another agent"} is handling this chat. You can add internal notes.`,
	closed: () => "This chat has already ended.",
	not_live: () => "This chat is not with an agent.",
	empty_message: () => "Type a message first.",
	message_too_long: () => "Messages can be up to 2,000 characters.",
	rate_limited: () => "Too many requests. Wait a moment and try again.",
	file_too_large: () => "That file is over 10 MB.",
	unsupported_type: () => "Only PDF, JPG or PNG files can be sent.",
	extension_mismatch: () => "That file doesn't look like a PDF, JPG or PNG.",
	empty_file: () => "That file is empty.",
	too_many_files: () => "This chat has reached its limit of files.",
	storage_failed: () => "The file storage is not reachable right now. Try again in a moment.",
	ai_unavailable: () => "The AI assistant is unavailable right now."
};
var errorText = (err) => {
	const data = err?.response?.data || {};
	return (MESSAGES[data.error] || (() => "Something went wrong. Please try again."))(data);
};
function ChatWorkspace({ view }) {
	const { conversationId } = useParams();
	const navigate = useNavigate();
	const { admin } = useAdmin();
	const me = String(admin?._id || admin?.id || "");
	const { status, clockOffset } = useLiveChatAdmin();
	const [rows, setRows] = useState([]);
	const [loading, setLoading] = useState(true);
	const [query, setQuery] = useState("");
	const [detail, setDetail] = useState(null);
	const [detailError, setDetailError] = useState("");
	const [busy, setBusy] = useState(false);
	const [actionError, setActionError] = useState("");
	const [canned, setCanned] = useState({
		agentName: "",
		replies: []
	});
	const [typing, setTyping] = useState(() => /* @__PURE__ */ new Set());
	const [now, setNow] = useState(() => Date.now());
	const [panelOpen, setPanelOpen] = useState(() => {
		try {
			return localStorage.getItem("hcLiveChatPanelOpen") !== "0";
		} catch {
			return true;
		}
	});
	const togglePanel = () => setPanelOpen((open) => {
		try {
			localStorage.setItem("hcLiveChatPanelOpen", open ? "0" : "1");
		} catch {}
		return !open;
	});
	const activeId = conversationId || "";
	const activeRef = useRef(activeId);
	const viewRef = useRef(view);
	const clockRef = useRef(clockOffset);
	useEffect(() => {
		activeRef.current = activeId;
		viewRef.current = view;
		clockRef.current = clockOffset;
	});
	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1e3);
		return () => window.clearInterval(timer);
	}, []);
	const go = useCallback((id, replace = false) => navigate(`/admin-dashboard/live-chat/${PAGE[viewRef.current]}${id ? `/${id}` : ""}`, { replace }), [navigate]);
	const loadList = useCallback(async () => {
		try {
			const { data } = await api.get(`${BASE}/conversations`, { params: { view } });
			setRows(data.conversations || []);
		} catch {} finally {
			setLoading(false);
		}
	}, [view]);
	const listTimer = useRef(null);
	const reloadListSoon = useCallback(() => {
		clearTimeout(listTimer.current);
		listTimer.current = setTimeout(loadList, 300);
	}, [loadList]);
	const loadDetail = useCallback(async (id) => {
		try {
			const { data } = await api.get(`${BASE}/conversations/${id}`);
			if (id !== activeRef.current) return;
			const belongs = data.conversation.everLive ? "live" : "ai";
			if (belongs !== viewRef.current) {
				navigate(`/admin-dashboard/live-chat/${PAGE[belongs]}/${id}`, { replace: true });
				return;
			}
			setDetail({
				...data,
				fetchedAt: Date.now() + clockRef.current
			});
			setDetailError("");
			setRows((current) => current.map((r) => r.conversationId === id ? {
				...r,
				unread: 0
			} : r));
			hub.refreshUnread();
		} catch (err) {
			if (id === activeRef.current) {
				setDetail(null);
				setDetailError(err?.response?.status === 404 ? "This chat no longer exists." : "Could not load this chat.");
			}
		}
	}, [navigate]);
	useEffect(() => {
		setRows([]);
		setLoading(true);
		loadList();
	}, [loadList]);
	useEffect(() => {
		api.get(`${BASE}/canned-replies`).then(({ data }) => setCanned({
			agentName: data.agentName || "",
			replies: data.replies || []
		})).catch(() => {});
	}, []);
	useEffect(() => {
		if (!activeId && rows.length) go(rows[0].conversationId, true);
	}, [
		activeId,
		rows,
		go
	]);
	useEffect(() => {
		hub.setActiveConversation(activeId);
		setActionError("");
		setDetail(null);
		setDetailError("");
		if (activeId) loadDetail(activeId);
		return () => hub.setActiveConversation("");
	}, [activeId, loadDetail]);
	useEffect(() => {
		let readTimer;
		const off = hub.on((event, p) => {
			if (event === "chat:new" || event === "queue:new" || event === "chat:reopened") reloadListSoon();
			else if (event === "chat:updated") {
				const belongs = p.row?.everLive ? "live" : "ai";
				if (p.row && belongs === viewRef.current) setRows((current) => {
					const without = current.filter((r) => r.conversationId !== p.conversationId);
					const previous = current.find((r) => r.conversationId === p.conversationId);
					return [{
						...p.row,
						unread: previous?.unread || 0,
						preview: previous?.preview || p.row.preview
					}, ...without].sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
				});
				else setRows((current) => current.filter((r) => r.conversationId !== p.conversationId));
				if (p.conversationId === activeRef.current) loadDetail(p.conversationId);
			} else if (event === "chat:message") {
				const m = p.message;
				const current = p.conversationId === activeRef.current;
				if (current) {
					setDetail((d) => d && !d.messages.some((x) => x.id === m.id) ? {
						...d,
						messages: [...d.messages, m]
					} : d);
					if (m.sender === "patient") {
						clearTimeout(readTimer);
						readTimer = setTimeout(() => api.post(`${BASE}/conversations/${p.conversationId}/read`).then(hub.refreshUnread).catch(() => {}), 500);
					}
				}
				if (m.sender !== "note" && !m.internal) setRows((rowsNow) => rowsNow.map((r) => r.conversationId === p.conversationId ? {
					...r,
					lastMessageAt: m.at,
					preview: [
						"patient",
						"ai",
						"agent"
					].includes(m.sender) ? {
						sender: m.sender,
						text: String(m.text).slice(0, 120),
						at: m.at
					} : r.preview,
					unread: m.sender === "patient" && !current ? r.unread + 1 : r.unread
				} : r));
			} else if (event === "chat:typing") {
				setTyping((set) => {
					const next = new Set(set);
					if (p.typing) next.add(p.visitorId);
					else next.delete(p.visitorId);
					return next;
				});
				if (p.typing) setTimeout(() => setTyping((set) => set.has(p.visitorId) ? new Set([...set].filter((v) => v !== p.visitorId)) : set), 4e3);
			}
		});
		return () => {
			off();
			clearTimeout(readTimer);
			clearTimeout(listTimer.current);
		};
	}, [loadDetail, reloadListSoon]);
	const act = useCallback(async (request) => {
		setBusy(true);
		setActionError("");
		try {
			const { data } = await request();
			return {
				ok: true,
				data
			};
		} catch (err) {
			setActionError(errorText(err));
			loadDetail(activeRef.current);
			reloadListSoon();
			return {
				ok: false,
				error: err
			};
		} finally {
			setBusy(false);
		}
	}, [loadDetail, reloadListSoon]);
	const id = detail?.conversation.conversationId;
	const post = (path, body) => () => api.post(`${BASE}/conversations/${id}/${path}`, body);
	const handlers = {
		takeover: async () => {
			const r = await act(post("takeover"));
			if (r.ok) loadDetail(id);
			return r.ok;
		},
		handback: async () => {
			if ((await act(post("handback"))).ok) loadDetail(id);
		},
		resolve: async () => {
			if ((await act(post("resolve"))).ok) loadDetail(id);
		},
		send: async (text, sourceText) => {
			const r = await act(post("messages", sourceText ? {
				text,
				sourceText
			} : { text }));
			if (r.ok) {
				const m = r.data.message;
				setDetail((d) => d && !d.messages.some((x) => x.id === m.id) ? {
					...d,
					messages: [...d.messages, m]
				} : d);
				loadDetail(id);
			}
			return r.ok;
		},
		translate: async (messageIds) => {
			try {
				const { data } = await api.post(`${BASE}/conversations/${id}/translate`, { messageIds });
				return {
					ok: true,
					data
				};
			} catch (err) {
				return {
					ok: false,
					status: err?.response?.status
				};
			}
		},
		translateReply: async (text, target) => {
			try {
				const { data } = await api.post(`${BASE}/conversations/${id}/translate-reply`, target ? {
					text,
					target
				} : { text });
				return {
					ok: true,
					text: data.text
				};
			} catch (err) {
				return {
					ok: false,
					status: err?.response?.status
				};
			}
		},
		sendFile: async (file) => {
			const form = new FormData();
			form.append("file", file);
			const r = await act(() => api.post(`${BASE}/conversations/${id}/files`, form));
			if (r.ok) {
				const m = r.data.message;
				setDetail((d) => d && !d.messages.some((x) => x.id === m.id) ? {
					...d,
					messages: [...d.messages, m]
				} : d);
				loadDetail(id);
			}
			return r.ok;
		},
		setView: (view) => api.put(`${BASE}/conversations/${id}/view`, { view }).catch(() => {}),
		note: async (text) => {
			const r = await act(post("notes", { text }));
			if (r.ok) {
				const m = r.data.message;
				setDetail((d) => d && !d.messages.some((x) => x.id === m.id) ? {
					...d,
					messages: [...d.messages, m]
				} : d);
			}
			return r.ok;
		},
		fileUrl: async (file, purpose = "open") => {
			const { data } = await api.get(`${BASE}/files/${file.id}/url`, { params: { purpose } });
			if (!data?.url) throw new Error("no link");
			return data.url;
		},
		downloadFile: async (file) => {
			try {
				const { data } = await api.get(`${BASE}/files/${file.id}/url`, { params: { purpose: "download" } });
				const link = document.createElement("a");
				link.href = data.url;
				link.rel = "noopener";
				link.style.display = "none";
				document.body.appendChild(link);
				link.click();
				link.remove();
			} catch (err) {
				setActionError(err?.response?.status === 502 ? "The file storage is not reachable right now. Try again in a moment." : "Could not download that file.");
			}
		},
		openFile: async (file) => {
			const tab = window.open("", "_blank");
			if (tab) tab.opener = null;
			try {
				const { data } = await api.get(`${BASE}/files/${file.id}/url`, { params: { purpose: "open" } });
				if (tab) tab.location.href = data.url;
				else setActionError("Your browser blocked the new tab. Allow pop-ups for this site to open files.");
			} catch (err) {
				tab?.close();
				setActionError(err?.response?.status === 502 ? "The file storage is not reachable right now. Try again in a moment." : "Could not open that file.");
			}
		},
		download: async () => {
			try {
				const { data } = await api.get(`${BASE}/conversations/${id}/transcript`, { responseType: "blob" });
				const url = URL.createObjectURL(data);
				const link = document.createElement("a");
				link.href = url;
				link.download = `chat-${id}.txt`;
				document.body.appendChild(link);
				link.click();
				link.remove();
				URL.revokeObjectURL(url);
			} catch {
				setActionError("Could not download the transcript.");
			}
		},
		blockIp: async () => {
			const ip = detail?.conversation.ip;
			if (!ip || !window.confirm(`Block IP ${ip}? Its chats are closed and it cannot connect again until you unblock it (Real-time visitors > Blocked IPs).`)) return;
			if ((await act(post("block-ip", { reason: "Blocked from a chat" }))).ok) {
				loadDetail(id);
				reloadListSoon();
			}
		},
		detect: async () => {
			try {
				const { data } = await api.post(`${BASE}/conversations/${id}/detect-language`);
				return {
					language: data.language || null,
					reason: data.reason || ""
				};
			} catch (err) {
				return {
					language: null,
					reason: err?.response?.status === 429 ? "busy" : "failed"
				};
			}
		},
		remove: async () => {
			try {
				await api.post(`${BASE}/archive/delete`, { ids: [id] });
				go(null, true);
				reloadListSoon();
				return { ok: true };
			} catch (err) {
				return {
					ok: false,
					error: err?.response?.data?.error === "rate_limited" ? "Too many delete requests. Wait a minute and try again." : "Could not delete this chat."
				};
			}
		},
		suggest: async () => {
			const r = await act(post("suggest"));
			return r.ok ? r.data.reply : "";
		},
		saveContact: async (values) => {
			try {
				await api.put(`${BASE}/conversations/${id}/contact`, values);
				loadDetail(id);
				return { ok: true };
			} catch (err) {
				return {
					ok: false,
					errors: err?.response?.data?.errors || { form: errorText(err) }
				};
			}
		},
		saveTags: async (tags) => {
			try {
				await api.put(`${BASE}/conversations/${id}/tags`, { tags });
				loadDetail(id);
			} catch (err) {
				setActionError(errorText(err));
			}
		}
	};
	const lastTyping = useRef(0);
	const onTyping = () => {
		if (Date.now() - lastTyping.current < 2e3 || !id) return;
		lastTyping.current = Date.now();
		hub.emit("chat:typing", {
			conversationId: id,
			typing: true
		});
	};
	const serverNow = now + clockOffset;
	const typingActive = useMemo(() => Boolean(detail && typing.has(detail.conversation.visitorId)), [detail, typing]);
	if (status === "off") return /* @__PURE__ */ jsxs("div", {
		className: "wk-off",
		children: [
			/* @__PURE__ */ jsx("b", { children: "Live chat is switched off." }),
			" Set ",
			/* @__PURE__ */ jsx("code", { children: "LIVECHAT_ENABLED=true" }),
			" on the server and ",
			/* @__PURE__ */ jsx("code", { children: "VITE_LIVECHAT_ENABLED=true" }),
			" in the frontend build to turn it on."
		]
	});
	return /* @__PURE__ */ jsx("div", {
		className: "wk-wrap-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: `wk-inbox${panelOpen ? "" : " no-panel"}`,
			children: [
				/* @__PURE__ */ jsx(ChatList, {
					view,
					rows,
					me,
					activeId,
					typing,
					query,
					onQuery: setQuery,
					onSelect: (cid) => go(cid),
					loading,
					clockOffset
				}),
				detail ? /* @__PURE__ */ jsx(ChatConversation, {
					detail,
					me,
					role: admin?.role,
					typing: typingActive,
					canned,
					busy,
					error: actionError,
					panelOpen,
					onTogglePanel: togglePanel,
					onTakeOver: handlers.takeover,
					onHandBack: handlers.handback,
					onResolve: handlers.resolve,
					onSend: handlers.send,
					onTranslate: handlers.translate,
					onTranslateReply: handlers.translateReply,
					onSetView: handlers.setView,
					onNote: handlers.note,
					onSuggest: handlers.suggest,
					onTyping,
					onOpenFile: handlers.openFile,
					onFileUrl: handlers.fileUrl,
					onDownloadFile: handlers.downloadFile,
					onBlockIp: handlers.blockIp,
					onDelete: handlers.remove,
					onDetect: handlers.detect,
					onDownload: handlers.download,
					onSendFile: handlers.sendFile
				}, detail.conversation.conversationId) : /* @__PURE__ */ jsx("div", {
					className: "wk-chat",
					children: /* @__PURE__ */ jsx("div", {
						className: "wk-empty",
						children: detailError || (activeId ? "Loading…" : rows.length || loading ? "Pick a chat on the left" : "No chats yet")
					})
				}),
				detail ? /* @__PURE__ */ jsx(PatientPanel, {
					detail,
					now: serverNow,
					onSaveContact: handlers.saveContact,
					onSaveTags: handlers.saveTags
				}) : /* @__PURE__ */ jsx("aside", {
					className: "wk-profile",
					"data-lenis-prevent": true
				})
			]
		})
	});
}
//#endregion
export { ChatWorkspace as t };
