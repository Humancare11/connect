import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { a as timeOf, n as CLOSED_LABEL, t as DeleteChatsDialog } from "./DeleteChatsDialog-CYbsWh_Q.js";
import { n as ChatConversation, t as PatientPanel } from "./ChatDetailsPanel-Cm7mVAzq.js";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveArchive.jsx
var BASE = "/api/admin/livechat";
var ARCHIVE = "/admin-dashboard/live-chat/archive";
var ZONE = "America/New_York";
var STORE_KEY = "hcLiveChatArchiveFilters";
var REASONS = [
	["all", "All reasons"],
	["inactive", "Inactive"],
	["patient_left", "Left"],
	["patient_ended", "Ended by patient"],
	["resolved", "Resolved"],
	["blocked", "Blocked"]
];
var TYPES = [
	["all", "AI and Live agent"],
	["ai", "AI"],
	["live", "Live agent"]
];
var REASON_LABEL = {
	...CLOSED_LABEL,
	resolved: "Resolved"
};
var dayOf = (date) => new Intl.DateTimeFormat("en-CA", {
	timeZone: ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit"
}).format(date);
var addDays = (day, n) => {
	const [y, m, d] = day.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
var presetRange = (preset) => {
	const today = dayOf(/* @__PURE__ */ new Date());
	if (preset === "today") return {
		from: today,
		to: today
	};
	if (preset === "7") return {
		from: addDays(today, -6),
		to: today
	};
	return {
		from: addDays(today, -29),
		to: today
	};
};
var defaults = () => ({
	preset: "30",
	...presetRange("30"),
	type: "all",
	reason: "all",
	q: "",
	page: 1
});
var readFilters = () => {
	try {
		const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
		if (saved && typeof saved === "object") return {
			...defaults(),
			...saved
		};
	} catch {}
	return defaults();
};
var dateTime = (iso) => iso ? `${new Date(iso).toLocaleDateString("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric"
})} ${timeOf(iso)}` : "–";
var ERRORS = {
	invalid_range: "That date range is not valid.",
	server_error: "Could not load the archive."
};
var DELETE_ERRORS = {
	confirm_required: "Type DELETE to confirm.",
	rate_limited: "Too many delete requests. Wait a minute and try again.",
	search_too_broad: "This search covers too many chats to delete safely. Narrow the date range and try again.",
	nothing_selected: "No chats match.",
	server_error: "Something went wrong. Nothing was deleted."
};
var CONFIRM_ABOVE = 50;
function ArchiveViewer({ id }) {
	const { admin } = useAdmin();
	const navigate = useNavigate();
	const me = String(admin?._id || admin?.id || "");
	const [detail, setDetail] = useState(null);
	const [error, setError] = useState("");
	const [panelOpen, setPanelOpen] = useState(true);
	const [actionError, setActionError] = useState("");
	useEffect(() => {
		let live = true;
		api.get(`${BASE}/conversations/${id}`, { params: { archive: 1 } }).then(({ data }) => live && setDetail({
			...data,
			fetchedAt: Date.now()
		})).catch((err) => live && setError(err?.response?.status === 404 ? "This chat no longer exists." : "Could not load this chat."));
		return () => {
			live = false;
		};
	}, [id]);
	const handlers = {
		remove: async () => {
			try {
				await api.post(`${BASE}/archive/delete`, { ids: [id] });
				navigate(ARCHIVE, { replace: true });
				return { ok: true };
			} catch (err) {
				return {
					ok: false,
					error: DELETE_ERRORS[err?.response?.data?.error] || DELETE_ERRORS.server_error
				};
			}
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
		setView: (view) => api.put(`${BASE}/conversations/${id}/view`, { view }).catch(() => {}),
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
			} catch {
				setActionError("Could not download that file.");
			}
		},
		openFile: async (file) => {
			const tab = window.open("", "_blank");
			if (tab) tab.opener = null;
			try {
				const { data } = await api.get(`${BASE}/files/${file.id}/url`, { params: { purpose: "open" } });
				if (tab) tab.location.href = data.url;
				else setActionError("Your browser blocked the new tab. Allow pop-ups for this site to open files.");
			} catch {
				tab?.close();
				setActionError("Could not open that file.");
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
		}
	};
	const none = async () => false;
	return /* @__PURE__ */ jsxs("div", {
		className: "ar-viewer wk-wrap-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "ar-back",
			children: [/* @__PURE__ */ jsxs(Link, {
				to: ARCHIVE,
				className: "wk-btn",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "back",
					size: 15
				}), " Back to Archive"]
			}), /* @__PURE__ */ jsx("span", {
				className: "wk-small wk-muted",
				children: "Read-only"
			})]
		}), /* @__PURE__ */ jsxs("div", {
			className: "wk-inbox ar-two",
			children: [detail ? /* @__PURE__ */ jsx(ChatConversation, {
				readOnly: true,
				detail,
				me,
				role: admin?.role,
				typing: false,
				canned: {
					agentName: "",
					replies: []
				},
				busy: false,
				error: actionError,
				panelOpen,
				onTogglePanel: () => setPanelOpen((open) => !open),
				onTakeOver: none,
				onHandBack: none,
				onResolve: none,
				onSend: none,
				onNote: none,
				onSuggest: none,
				onTyping: () => {},
				onBlockIp: () => {},
				onSendFile: none,
				onTranslateReply: none,
				onTranslate: handlers.translate,
				onSetView: handlers.setView,
				onOpenFile: handlers.openFile,
				onFileUrl: handlers.fileUrl,
				onDownloadFile: handlers.downloadFile,
				onDownload: handlers.download,
				onDelete: handlers.remove
			}, detail.conversation.conversationId) : /* @__PURE__ */ jsx("div", {
				className: "wk-chat",
				children: /* @__PURE__ */ jsx("div", {
					className: "wk-empty",
					children: error || "Loading…"
				})
			}), detail && panelOpen ? /* @__PURE__ */ jsx(PatientPanel, {
				readOnly: true,
				detail,
				now: detail.fetchedAt,
				onSaveContact: none,
				onSaveTags: none
			}) : /* @__PURE__ */ jsx("aside", {
				className: "wk-profile",
				"data-lenis-prevent": true
			})]
		})]
	});
}
function AdminLiveArchive() {
	const { conversationId } = useParams();
	const navigate = useNavigate();
	if (conversationId) return /* @__PURE__ */ jsx(ArchiveViewer, { id: conversationId }, conversationId);
	return /* @__PURE__ */ jsx(ArchiveList, { navigate });
}
function ArchiveList({ navigate }) {
	const { admin } = useAdmin();
	const isSuper = admin?.role === "superadmin";
	const [filters, setFilters] = useState(readFilters);
	const [selected, setSelected] = useState(() => /* @__PURE__ */ new Set());
	const [reloadTick, setReloadTick] = useState(0);
	const [notice, setNotice] = useState("");
	const [dialog, setDialog] = useState(null);
	const [draft, setDraft] = useState(filters.q);
	const [answer, setAnswer] = useState({
		key: "",
		result: null,
		error: ""
	});
	const update = useCallback((patch) => setFilters((f) => ({
		...f,
		page: 1,
		...patch
	})), []);
	useEffect(() => {
		try {
			sessionStorage.setItem(STORE_KEY, JSON.stringify(filters));
		} catch {}
	}, [filters]);
	useEffect(() => {
		if (draft.trim() === filters.q) return void 0;
		const timer = window.setTimeout(() => update({ q: draft.trim() }), 400);
		return () => window.clearTimeout(timer);
	}, [
		draft,
		filters.q,
		update
	]);
	const params = useMemo(() => {
		const p = {
			page: filters.page,
			type: filters.type,
			reason: filters.reason
		};
		if (filters.from) p.from = filters.from;
		if (filters.to) p.to = filters.to;
		if (filters.q) p.q = filters.q;
		return p;
	}, [filters]);
	const key = JSON.stringify(params);
	useEffect(() => {
		setSelected(/* @__PURE__ */ new Set());
	}, [key]);
	useEffect(() => {
		let current = true;
		api.get(`${BASE}/archive`, { params }).then(({ data }) => current && setAnswer({
			key,
			result: data,
			error: ""
		})).catch((err) => current && setAnswer((a) => ({
			key,
			result: a.result,
			error: ERRORS[err?.response?.data?.error] || ERRORS.server_error
		})));
		return () => {
			current = false;
		};
	}, [
		key,
		params,
		reloadTick
	]);
	const { result, error } = answer;
	const loading = answer.key !== key;
	const pickPreset = (preset) => update({
		preset,
		...presetRange(preset)
	});
	const rows = result?.rows || [];
	const open = (id) => navigate(`${ARCHIVE}/${id}`);
	const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.conversationId));
	const toggleRow = (id) => setSelected((s) => {
		const next = new Set(s);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	});
	const togglePage = () => setSelected((s) => {
		const next = new Set(s);
		rows.forEach((r) => allOnPage ? next.delete(r.conversationId) : next.add(r.conversationId));
		return next;
	});
	const filterBody = () => {
		const f = {
			type: filters.type,
			reason: filters.reason
		};
		if (filters.from) f.from = filters.from;
		if (filters.to) f.to = filters.to;
		if (filters.q) f.q = filters.q;
		return f;
	};
	const startDeleteSelected = () => {
		setNotice("");
		setDialog({
			mode: "selected",
			count: selected.size,
			error: "",
			busy: false
		});
	};
	const startDeleteMatching = async () => {
		setNotice("");
		setDialog({
			mode: "matching",
			count: null,
			error: "",
			busy: false
		});
		try {
			const { data } = await api.post(`${BASE}/archive/delete-preview`, { filters: filterBody() });
			setDialog((d) => d && {
				...d,
				count: data.count,
				error: data.capped ? DELETE_ERRORS.search_too_broad : ""
			});
		} catch (err) {
			setDialog((d) => d && {
				...d,
				count: 0,
				error: DELETE_ERRORS[err?.response?.data?.error] || DELETE_ERRORS.server_error
			});
		}
	};
	const confirmDelete = async (typed) => {
		setDialog((d) => ({
			...d,
			busy: true,
			error: ""
		}));
		try {
			const body = dialog.mode === "matching" ? {
				matching: true,
				filters: filterBody()
			} : { ids: [...selected] };
			const { data } = await api.post(`${BASE}/archive/delete`, {
				...body,
				...typed ? { confirm: typed } : {}
			});
			setNotice(`${data.deleted} chat${data.deleted === 1 ? "" : "s"} moved to Trash.` + (data.refused ? ` ${data.refused} could not be deleted because they are no longer archived.` : ""));
			setDialog(null);
			setSelected(/* @__PURE__ */ new Set());
			setReloadTick((n) => n + 1);
		} catch (err) {
			setDialog((d) => d && {
				...d,
				busy: false,
				error: DELETE_ERRORS[err?.response?.data?.error] || DELETE_ERRORS.server_error
			});
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "ar",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "ar-head",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", { children: "Archive" }), /* @__PURE__ */ jsx("p", {
					className: "wk-muted",
					children: "Every archived chat, AI and Live agent, until retention deletes it. Click a chat to read it."
				})] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ar-filters",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "ar-presets",
						role: "group",
						"aria-label": "Date range presets",
						children: [
							["today", "Today"],
							["7", "Last 7 days"],
							["30", "Last 30 days"]
						].map(([key, label]) => /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "ar-chip",
							"aria-pressed": filters.preset === key,
							onClick: () => pickPreset(key),
							children: label
						}, key))
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "ar-field",
						children: [/* @__PURE__ */ jsx("span", { children: "From" }), /* @__PURE__ */ jsx("input", {
							type: "date",
							value: filters.from,
							max: filters.to || void 0,
							onChange: (e) => update({
								preset: "",
								from: e.target.value
							})
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "ar-field",
						children: [/* @__PURE__ */ jsx("span", { children: "To" }), /* @__PURE__ */ jsx("input", {
							type: "date",
							value: filters.to,
							min: filters.from || void 0,
							onChange: (e) => update({
								preset: "",
								to: e.target.value
							})
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "ar-field",
						children: [/* @__PURE__ */ jsx("span", { children: "Type" }), /* @__PURE__ */ jsx("select", {
							value: filters.type,
							onChange: (e) => update({ type: e.target.value }),
							children: TYPES.map(([value, label]) => /* @__PURE__ */ jsx("option", {
								value,
								children: label
							}, value))
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "ar-field",
						children: [/* @__PURE__ */ jsx("span", { children: "Reason" }), /* @__PURE__ */ jsx("select", {
							value: filters.reason,
							onChange: (e) => update({ reason: e.target.value }),
							children: REASONS.map(([value, label]) => /* @__PURE__ */ jsx("option", {
								value,
								children: label
							}, value))
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "ar-field ar-search",
						children: [/* @__PURE__ */ jsx("span", { children: "Search" }), /* @__PURE__ */ jsxs("span", {
							className: "ar-searchbox",
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "search",
								size: 15
							}), /* @__PURE__ */ jsx("input", {
								type: "search",
								value: draft,
								maxLength: 100,
								placeholder: "Name, email, phone, IP, city or chat ID",
								onChange: (e) => setDraft(e.target.value),
								"aria-label": "Search the archive"
							})]
						})]
					}),
					(filters.from || filters.to) && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "ar-link",
						onClick: () => update({
							preset: "",
							from: "",
							to: ""
						}),
						children: "All dates"
					})
				]
			}),
			isSuper && /* @__PURE__ */ jsxs("div", {
				className: "ar-bulk",
				children: [/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "wk-btn dc-danger",
					disabled: !selected.size,
					onClick: startDeleteSelected,
					children: ["Delete selected", selected.size ? ` (${selected.size})` : ""]
				}), /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "wk-btn dc-danger-ghost",
					disabled: !result?.total || loading,
					onClick: startDeleteMatching,
					children: ["Delete all matching filters", result?.total ? ` (${result.total})` : ""]
				})]
			}),
			notice && /* @__PURE__ */ jsx("div", {
				className: "ar-note",
				role: "status",
				children: notice
			}),
			result?.appliedRange && /* @__PURE__ */ jsxs("div", {
				className: "ar-note",
				role: "status",
				children: [
					"Partial name, email and phone search looked at ",
					result.appliedRange.from,
					" to ",
					result.appliedRange.to,
					". Choose a date range to look further back."
				]
			}),
			result?.capped && /* @__PURE__ */ jsx("div", {
				className: "ar-note",
				role: "status",
				children: "This search covers a lot of chats, so only the newest 5,000 were checked. Narrow the date range to be sure nothing is missed."
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "wk-error",
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ jsx("div", {
				className: "ar-tablewrap",
				"data-lenis-prevent": true,
				children: /* @__PURE__ */ jsxs("table", {
					className: "ar-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						isSuper && /* @__PURE__ */ jsx("th", {
							className: "ar-check",
							children: /* @__PURE__ */ jsx("input", {
								type: "checkbox",
								checked: allOnPage,
								onChange: togglePage,
								"aria-label": "Select all chats on this page"
							})
						}),
						/* @__PURE__ */ jsx("th", { children: "Patient" }),
						/* @__PURE__ */ jsx("th", { children: "Email" }),
						/* @__PURE__ */ jsx("th", { children: "Type" }),
						/* @__PURE__ */ jsx("th", { children: "Reason" }),
						/* @__PURE__ */ jsx("th", { children: "Assignee" }),
						/* @__PURE__ */ jsx("th", { children: "Started" }),
						/* @__PURE__ */ jsx("th", { children: "Archived" }),
						/* @__PURE__ */ jsx("th", {
							className: "ar-num",
							children: "Messages"
						})
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [rows.map((row) => /* @__PURE__ */ jsxs("tr", {
						tabIndex: 0,
						onClick: () => open(row.conversationId),
						onKeyDown: (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								open(row.conversationId);
							}
						},
						children: [
							isSuper && /* @__PURE__ */ jsx("td", {
								className: "ar-check",
								onClick: (e) => e.stopPropagation(),
								onKeyDown: (e) => e.stopPropagation(),
								children: /* @__PURE__ */ jsx("input", {
									type: "checkbox",
									checked: selected.has(row.conversationId),
									onChange: () => toggleRow(row.conversationId),
									"aria-label": `Select chat ${row.conversationId}`
								})
							}),
							/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("b", { children: row.name || "Visitor" }), /* @__PURE__ */ jsx("small", {
								className: "wk-mono wk-muted",
								children: row.conversationId
							})] }),
							/* @__PURE__ */ jsx("td", { children: row.email || "–" }),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								className: `wk-tag ${row.type === "live" ? "wk-tag--human" : "wk-tag--ai"}`,
								children: row.type === "live" ? "Live agent" : "AI"
							}) }),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								className: "wk-tag wk-tag--done",
								children: REASON_LABEL[row.reason] || "Resolved"
							}) }),
							/* @__PURE__ */ jsx("td", { children: row.assignee || "–" }),
							/* @__PURE__ */ jsx("td", { children: dateTime(row.startedAt) }),
							/* @__PURE__ */ jsx("td", { children: dateTime(row.closedAt) }),
							/* @__PURE__ */ jsx("td", {
								className: "ar-num",
								children: row.messages
							})
						]
					}, row.conversationId)), !rows.length && /* @__PURE__ */ jsx("tr", {
						className: "ar-empty",
						children: /* @__PURE__ */ jsx("td", {
							colSpan: isSuper ? 9 : 8,
							children: loading ? "Loading…" : "No archived chats match these filters."
						})
					})] })]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ar-pager",
				children: [/* @__PURE__ */ jsx("span", {
					className: "wk-small wk-muted",
					children: result ? `${result.total} chat${result.total === 1 ? "" : "s"} · page ${result.page} of ${result.pages}` : ""
				}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "wk-btn",
					disabled: loading || filters.page <= 1,
					onClick: () => setFilters((f) => ({
						...f,
						page: f.page - 1
					})),
					children: "Previous"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "wk-btn",
					disabled: loading || !result || filters.page >= result.pages,
					onClick: () => setFilters((f) => ({
						...f,
						page: f.page + 1
					})),
					children: "Next"
				})] })]
			}),
			dialog && /* @__PURE__ */ jsx(DeleteChatsDialog, {
				title: dialog.mode === "matching" ? "Delete all matching chats" : "Delete selected chats",
				count: dialog.count,
				countLabel: "will be moved to Trash",
				description: "They disappear from the lists, Archive and reports, and patients cannot reopen them. You can restore them from Trash for 30 days, then they are removed for good.",
				confirmLabel: "Move to Trash",
				requireTyping: dialog.mode === "matching" || (dialog.count || 0) > CONFIRM_ABOVE,
				busy: dialog.busy,
				error: dialog.error,
				onConfirm: confirmDelete,
				onCancel: () => setDialog(null)
			})
		]
	});
}
//#endregion
export { AdminLiveArchive as default };
