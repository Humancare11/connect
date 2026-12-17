import { t as api } from "./api-Hy3yifFV.js";
import { a as timeOf, t as DeleteChatsDialog } from "./DeleteChatsDialog-CYbsWh_Q.js";
import { useCallback, useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveTrash.jsx
var BASE = "/api/admin/livechat";
var CONFIRM_ABOVE = 50;
var ERRORS = {
	confirm_required: "Type DELETE to confirm.",
	rate_limited: "Too many delete requests. Wait a minute and try again.",
	nothing_selected: "Nothing is selected.",
	server_error: "Something went wrong. Nothing was changed."
};
var dateTime = (iso) => iso ? `${new Date(iso).toLocaleDateString("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric"
})} ${timeOf(iso)}` : "–";
function AdminLiveTrash() {
	const [page, setPage] = useState(1);
	const [result, setResult] = useState(null);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [selected, setSelected] = useState(() => /* @__PURE__ */ new Set());
	const [busy, setBusy] = useState(false);
	const [dialog, setDialog] = useState(null);
	const [dialogError, setDialogError] = useState("");
	const load = useCallback((nextPage) => api.get(`${BASE}/trash`, { params: { page: nextPage } }).then(({ data }) => {
		setResult(data);
		setError("");
	}).catch(() => setError("Could not load Trash.")), []);
	useEffect(() => {
		load(page);
	}, [page, load]);
	const rows = result?.rows || [];
	const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.conversationId));
	const toggle = (id) => setSelected((s) => {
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
	const fail = (err) => ERRORS[err?.response?.data?.error] || ERRORS.server_error;
	const restore = async (ids) => {
		setBusy(true);
		setNotice("");
		try {
			const { data } = await api.post(`${BASE}/trash/restore`, { ids });
			setNotice(`${data.restored} chat${data.restored === 1 ? "" : "s"} restored to the Archive.`);
			setSelected(/* @__PURE__ */ new Set());
			await load(page);
		} catch (err) {
			setError(fail(err));
		} finally {
			setBusy(false);
		}
	};
	const purge = async (typed) => {
		setBusy(true);
		setDialogError("");
		try {
			const body = dialog.all ? { all: true } : { ids: dialog.ids };
			const { data } = await api.post(`${BASE}/trash/purge`, {
				...body,
				...typed ? { confirm: typed } : {}
			});
			setNotice(`${data.purged} chat${data.purged === 1 ? "" : "s"} deleted permanently.` + (data.failedStorage ? ` ${data.failedStorage} could not be removed from storage and will be retried.` : ""));
			setDialog(null);
			setSelected(/* @__PURE__ */ new Set());
			await load(page);
		} catch (err) {
			setDialogError(fail(err));
		} finally {
			setBusy(false);
		}
	};
	const ids = [...selected];
	return /* @__PURE__ */ jsxs("div", {
		className: "ar",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "ar-head",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", { children: "Trash" }), /* @__PURE__ */ jsx("p", {
					className: "wk-muted",
					children: "Deleted chats are kept here for 30 days, then removed for good with their messages and files. Only a Super Admin can see this page."
				})] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ar-bulk",
				children: [
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "wk-btn",
						disabled: !ids.length || busy,
						onClick: () => restore(ids),
						children: ["Restore selected", ids.length ? ` (${ids.length})` : ""]
					}),
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "wk-btn dc-danger",
						disabled: !ids.length || busy,
						onClick: () => setDialog({
							ids,
							all: false
						}),
						children: ["Delete permanently", ids.length ? ` (${ids.length})` : ""]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "wk-btn dc-danger-ghost",
						disabled: !result?.total || busy,
						onClick: () => setDialog({
							ids: [],
							all: true
						}),
						children: "Empty Trash"
					})
				]
			}),
			notice && /* @__PURE__ */ jsx("div", {
				className: "ar-note",
				role: "status",
				children: notice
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
					className: "ar-table ar-table--narrow",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", {
							className: "ar-check",
							children: /* @__PURE__ */ jsx("input", {
								type: "checkbox",
								checked: allOnPage,
								onChange: togglePage,
								"aria-label": "Select all chats on this page"
							})
						}),
						/* @__PURE__ */ jsx("th", { children: "Patient" }),
						/* @__PURE__ */ jsx("th", { children: "Type" }),
						/* @__PURE__ */ jsx("th", { children: "Archived" }),
						/* @__PURE__ */ jsx("th", { children: "Deleted" }),
						/* @__PURE__ */ jsx("th", { children: "Removed for good in" }),
						/* @__PURE__ */ jsx("th", {})
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [rows.map((row) => /* @__PURE__ */ jsxs("tr", {
						className: "ar-row--static",
						children: [
							/* @__PURE__ */ jsx("td", {
								className: "ar-check",
								children: /* @__PURE__ */ jsx("input", {
									type: "checkbox",
									checked: selected.has(row.conversationId),
									onChange: () => toggle(row.conversationId),
									"aria-label": `Select chat ${row.conversationId}`
								})
							}),
							/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("b", { children: row.name || "Visitor" }), /* @__PURE__ */ jsx("small", {
								className: "wk-mono wk-muted",
								children: row.conversationId
							})] }),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								className: `wk-tag ${row.type === "live" ? "wk-tag--human" : "wk-tag--ai"}`,
								children: row.type === "live" ? "Live agent" : "AI"
							}) }),
							/* @__PURE__ */ jsx("td", { children: dateTime(row.closedAt) }),
							/* @__PURE__ */ jsx("td", { children: dateTime(row.trashedAt) }),
							/* @__PURE__ */ jsxs("td", { children: [
								row.daysLeft,
								" day",
								row.daysLeft === 1 ? "" : "s"
							] }),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "wk-btn",
								disabled: busy,
								onClick: () => restore([row.conversationId]),
								children: "Restore"
							}) })
						]
					}, row.conversationId)), !rows.length && /* @__PURE__ */ jsx("tr", {
						className: "ar-empty",
						children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							children: result ? "Trash is empty." : "Loading…"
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
					disabled: page <= 1,
					onClick: () => setPage((p) => p - 1),
					children: "Previous"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "wk-btn",
					disabled: !result || page >= result.pages,
					onClick: () => setPage((p) => p + 1),
					children: "Next"
				})] })]
			}),
			dialog && /* @__PURE__ */ jsx(DeleteChatsDialog, {
				title: "Delete permanently",
				count: dialog.all ? result?.total ?? 0 : dialog.ids.length,
				countLabel: "will be removed for good",
				description: "Their messages, translations, contact details and files are deleted and cannot be restored.",
				confirmLabel: "Delete permanently",
				requireTyping: dialog.all || dialog.ids.length > CONFIRM_ABOVE,
				busy,
				error: dialogError,
				onConfirm: purge,
				onCancel: () => {
					setDialog(null);
					setDialogError("");
				}
			})
		]
	});
}
//#endregion
export { AdminLiveTrash as default };
