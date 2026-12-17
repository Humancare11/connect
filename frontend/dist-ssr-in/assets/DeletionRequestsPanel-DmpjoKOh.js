import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { i as rejectUserDeletion, t as approveUserDeletion } from "./ManageUsers-DS61QCJ9.js";
import { Link, useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/DeletionRequestsPanel.jsx
var STATUS_TABS = [
	{
		key: "all",
		label: "All"
	},
	{
		key: "pending",
		label: "Pending"
	},
	{
		key: "approved",
		label: "Approved (deleted)"
	},
	{
		key: "rejected",
		label: "Rejected"
	},
	{
		key: "cancelled",
		label: "Cancelled"
	},
	{
		key: "deleted_by_admin",
		label: "Deleted by admin"
	}
];
var SOURCE_OPTIONS = [
	{
		key: "all",
		label: "All sources"
	},
	{
		key: "web",
		label: "Web"
	},
	{
		key: "app",
		label: "App"
	}
];
var STATUS_LABELS = {
	pending: "Pending",
	approved: "Approved · account deleted",
	rejected: "Rejected",
	cancelled: "Cancelled by user",
	deleted_by_admin: "Deleted by admin"
};
var VALID_STATUS = new Set(STATUS_TABS.map((t) => t.key));
var VALID_SOURCE = new Set(SOURCE_OPTIONS.map((s) => s.key));
var SEARCH_DEBOUNCE_MS = 300;
function formatPatientId(value) {
	if (value === void 0 || value === null || value === "") return "—";
	const numeric = Number(value);
	if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) return String(numeric).padStart(5, "0");
	return String(value);
}
var formatDateTime = (value) => {
	if (!value) return "—";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return date.toLocaleString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit"
	});
};
function formatRequestedVia(row) {
	if (row.status === "deleted_by_admin") return "—";
	const { platform, subType, appVersion } = row.requestSource || {};
	if (platform === "web") return subType ? `Web · ${subType}` : "Web";
	if (platform === "app") return [
		"App",
		{
			android: "Android",
			ios: "iOS"
		}[String(subType || "").toLowerCase()] || "",
		appVersion ? `v${appVersion}` : ""
	].filter(Boolean).join(" · ");
	return "Unknown";
}
function decidedByText(row) {
	if (row.status === "pending") return "";
	if (row.status === "cancelled") return "by the user";
	const who = row.decidedBy?.name || row.decidedBy?.email;
	const via = row.decidedVia === "direct_delete" && row.status === "approved" ? " (Delete User)" : "";
	return who ? `by ${who}${via}` : "by an admin (unknown)";
}
function initialsOf(name) {
	return String(name || "").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "U";
}
function ReasonCell({ text }) {
	const [open, setOpen] = useState(false);
	if (!text) return /* @__PURE__ */ jsx("span", {
		className: "adr-muted",
		children: "—"
	});
	const long = text.length > 90;
	return /* @__PURE__ */ jsxs("div", {
		className: "adr-reason",
		children: [/* @__PURE__ */ jsx("span", { children: open || !long ? text : `${text.slice(0, 90)}…` }), long && /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "adr-link",
			onClick: () => setOpen((v) => !v),
			children: open ? "Show less" : "Show more"
		})]
	});
}
/**
* @param {boolean}  syncUrl    keep status/source/q/page in the URL (standalone page)
* @param {string}   search     search text owned by the parent; when given, the
*                              panel shows no search box of its own
* @param {Function} onDecided  called after an approve/reject succeeds
* @param {Function} onToast    (msg, ok) — if omitted the panel shows its own toast
*/
function DeletionRequestsPanel({ syncUrl = false, search: externalSearch, onDecided, onToast }) {
	const confirm = useConfirm();
	const hasExternalSearch = externalSearch !== void 0;
	const [searchParams, setSearchParams] = useSearchParams();
	const [local, setLocal] = useState({
		status: "all",
		source: "all",
		q: "",
		page: 1
	});
	const fromUrl = {
		status: VALID_STATUS.has(searchParams.get("status")) ? searchParams.get("status") : "all",
		source: VALID_SOURCE.has(searchParams.get("source")) ? searchParams.get("source") : "all",
		q: searchParams.get("q") || "",
		page: Math.max(parseInt(searchParams.get("page"), 10) || 1, 1)
	};
	const current = syncUrl ? fromUrl : local;
	const { status, source, page } = current;
	const [debouncedExternal, setDebouncedExternal] = useState((externalSearch || "").trim());
	useEffect(() => {
		if (!hasExternalSearch) return void 0;
		const timer = setTimeout(() => setDebouncedExternal((externalSearch || "").trim()), SEARCH_DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [externalSearch, hasExternalSearch]);
	const q = hasExternalSearch ? debouncedExternal : current.q;
	const [seenQ, setSeenQ] = useState(q);
	if (!syncUrl && seenQ !== q) {
		setSeenQ(q);
		setLocal((prev) => ({
			...prev,
			page: 1
		}));
	}
	const update = useCallback((patch) => {
		if (!syncUrl) {
			setLocal((prev) => ({
				...prev,
				page: 1,
				...patch
			}));
			return;
		}
		const next = {
			...fromUrl,
			page: 1,
			...patch
		};
		const params = {};
		if (next.status !== "all") params.status = next.status;
		if (next.source !== "all") params.source = next.source;
		if (next.q) params.q = next.q;
		if (next.page > 1) params.page = String(next.page);
		setSearchParams(params, { replace: true });
	}, [
		syncUrl,
		fromUrl.status,
		fromUrl.source,
		fromUrl.q,
		fromUrl.page,
		setSearchParams
	]);
	const [searchText, setSearchText] = useState(current.q);
	useEffect(() => {
		if (hasExternalSearch || searchText.trim() === current.q) return void 0;
		const timer = setTimeout(() => update({ q: searchText.trim() }), SEARCH_DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [
		searchText,
		current.q,
		hasExternalSearch,
		update
	]);
	const [data, setData] = useState({
		items: [],
		total: 0,
		pages: 1,
		counts: {}
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [ownToast, setOwnToast] = useState(null);
	const [busyId, setBusyId] = useState("");
	const requestRef = useRef(0);
	const load = useCallback(async () => {
		const id = ++requestRef.current;
		setLoading(true);
		setError("");
		try {
			const res = await api.get("/api/admin/deletion-requests", { params: {
				status,
				source,
				q,
				page,
				limit: 25
			} });
			if (id !== requestRef.current) return;
			setData(res.data);
		} catch (err) {
			if (id !== requestRef.current) return;
			setError(err?.response?.data?.msg || "Failed to load deletion requests.");
		} finally {
			if (id === requestRef.current) setLoading(false);
		}
	}, [
		status,
		source,
		q,
		page
	]);
	useEffect(() => {
		load();
	}, [load]);
	useEffect(() => {
		if (!ownToast) return void 0;
		const timer = setTimeout(() => setOwnToast(null), 4e3);
		return () => clearTimeout(timer);
	}, [ownToast]);
	const notify = (msg, ok) => onToast ? onToast(msg, ok) : setOwnToast({
		ok,
		msg
	});
	const decide = async (row, action) => {
		if (busyId) return;
		setBusyId(row._id);
		const result = await (action === "approve" ? approveUserDeletion : rejectUserDeletion)(row.userId, row.name, confirm);
		setBusyId("");
		if (!result.done) return;
		notify(result.message, result.ok);
		if (result.ok) {
			load();
			onDecided?.();
		}
	};
	const counts = data.counts || {};
	const hasFilters = status !== "all" || source !== "all" || q;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		ownToast && /* @__PURE__ */ jsxs("div", {
			className: `adp-toast ${ownToast.ok ? "adp-toast--ok" : "adp-toast--err"}`,
			children: [
				/* @__PURE__ */ jsx("span", { children: ownToast.ok ? "✓" : "!" }),
				" ",
				ownToast.msg
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "adp-card-header adr-toolbar",
			children: [/* @__PURE__ */ jsx("div", {
				className: "adp-tabs",
				role: "tablist",
				"aria-label": "Request status",
				children: STATUS_TABS.map((tab) => /* @__PURE__ */ jsxs("button", {
					type: "button",
					role: "tab",
					"aria-selected": status === tab.key,
					className: `adp-tab ${status === tab.key ? "active" : ""}`,
					onClick: () => update({ status: tab.key }),
					children: [tab.label, /* @__PURE__ */ jsx("span", {
						className: "adp-tab-count",
						children: counts[tab.key] ?? 0
					})]
				}, tab.key))
			}), /* @__PURE__ */ jsxs("div", {
				className: "adr-filters",
				children: [/* @__PURE__ */ jsx("select", {
					className: "adr-select",
					"aria-label": "Requested via",
					value: source,
					onChange: (e) => update({ source: e.target.value }),
					children: SOURCE_OPTIONS.map((o) => /* @__PURE__ */ jsx("option", {
						value: o.key,
						children: o.key === "all" ? "Requested via: all" : `Requested via: ${o.label}`
					}, o.key))
				}), !hasExternalSearch && /* @__PURE__ */ jsxs("div", {
					className: "adp-search",
					children: [/* @__PURE__ */ jsxs("svg", {
						width: "14",
						height: "14",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						"aria-hidden": "true",
						children: [/* @__PURE__ */ jsx("circle", {
							cx: "11",
							cy: "11",
							r: "8"
						}), /* @__PURE__ */ jsx("line", {
							x1: "21",
							y1: "21",
							x2: "16.65",
							y2: "16.65"
						})]
					}), /* @__PURE__ */ jsx("input", {
						"aria-label": "Search deletion requests",
						placeholder: "Search by name, email or patient ID…",
						value: searchText,
						onChange: (e) => setSearchText(e.target.value)
					})]
				})]
			})]
		}),
		loading && data.items.length === 0 ? /* @__PURE__ */ jsxs("div", {
			className: "adp-loading",
			children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading deletion requests…" })]
		}) : error ? /* @__PURE__ */ jsxs("div", {
			className: "adp-empty",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "adp-empty-icon",
					children: "⚠️"
				}),
				/* @__PURE__ */ jsx("h3", { children: "Couldn’t load the list" }),
				/* @__PURE__ */ jsx("p", { children: error }),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-btn adp-btn--view",
					onClick: load,
					children: "Retry"
				})
			]
		}) : data.items.length === 0 ? /* @__PURE__ */ jsxs("div", {
			className: "adp-empty",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "adp-empty-icon",
					children: "🗑️"
				}),
				/* @__PURE__ */ jsx("h3", { children: "No deletion requests" }),
				/* @__PURE__ */ jsx("p", { children: hasFilters ? "Nothing matches these filters." : "No one has requested account deletion yet." })
			]
		}) : /* @__PURE__ */ jsx("div", {
			className: "adp-table-wrap adr-wrap",
			"aria-busy": loading,
			children: /* @__PURE__ */ jsxs("table", {
				className: "adp-table adr-table",
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "Person" }),
					/* @__PURE__ */ jsx("th", { children: "Patient ID" }),
					/* @__PURE__ */ jsx("th", { children: "Requested" }),
					/* @__PURE__ */ jsx("th", { children: "Requested via" }),
					/* @__PURE__ */ jsx("th", { children: "Reason" }),
					/* @__PURE__ */ jsx("th", { children: "Status" }),
					/* @__PURE__ */ jsx("th", { children: "Decision" }),
					/* @__PURE__ */ jsx("th", { children: "Actions" })
				] }) }), /* @__PURE__ */ jsx("tbody", { children: data.items.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", {
						"data-label": "Person",
						children: /* @__PURE__ */ jsxs("div", {
							className: "adr-person",
							children: [/* @__PURE__ */ jsx("span", {
								className: "adr-avatar",
								"aria-hidden": "true",
								children: initialsOf(row.name)
							}), /* @__PURE__ */ jsxs("div", {
								className: "adr-who",
								children: [/* @__PURE__ */ jsx("div", {
									className: "adr-name",
									children: row.name || "—"
								}), /* @__PURE__ */ jsx("div", {
									className: "adr-muted",
									children: row.email || "—"
								})]
							})]
						})
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Patient ID",
						className: "adr-mono",
						children: formatPatientId(row.patientId)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Requested",
						children: row.status === "deleted_by_admin" ? /* @__PURE__ */ jsx("span", {
							className: "adr-muted",
							children: "No request"
						}) : formatDateTime(row.requestedAt)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Requested via",
						children: /* @__PURE__ */ jsx("span", {
							className: row.requestSource?.platform ? "" : "adr-muted",
							children: formatRequestedVia(row)
						})
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Reason",
						children: /* @__PURE__ */ jsx(ReasonCell, { text: row.reason })
					}),
					/* @__PURE__ */ jsxs("td", {
						"data-label": "Status",
						children: [/* @__PURE__ */ jsx("span", {
							className: `adr-badge adr-badge--${row.status}`,
							children: STATUS_LABELS[row.status] || row.status
						}), /* @__PURE__ */ jsxs("div", {
							className: "adr-muted adr-emails",
							title: "Whether the emails to the person were sent",
							children: [row.status !== "deleted_by_admin" && /* @__PURE__ */ jsxs(Fragment$1, { children: [
								"✉ received ",
								row.emails.requested ? "✓" : "✗",
								row.status !== "pending" && row.status !== "cancelled" && /* @__PURE__ */ jsxs(Fragment$1, { children: [" · decision ", row.emails.decision ? "✓" : "✗"] })
							] }), row.backfilled && /* @__PURE__ */ jsx("span", {
								className: "adr-tag",
								title: "Added from existing data; the decider and source may be unknown",
								children: "backfilled"
							})]
						})]
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Decision",
						children: row.status === "pending" ? /* @__PURE__ */ jsx("span", {
							className: "adr-muted",
							children: "Awaiting decision"
						}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", { children: formatDateTime(row.decidedAt) }), /* @__PURE__ */ jsx("div", {
							className: "adr-muted",
							children: decidedByText(row)
						})] })
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Actions",
						children: /* @__PURE__ */ jsxs("div", {
							className: "adr-actions",
							children: [
								row.userExists && /* @__PURE__ */ jsx(Link, {
									className: "adp-btn adp-btn--view",
									to: `/admin-dashboard/manage-users/${row.userId}`,
									children: "View"
								}),
								row.status === "pending" && row.userExists && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "adp-btn adp-btn--approve",
									disabled: Boolean(busyId),
									onClick: () => decide(row, "approve"),
									children: "Approve"
								}), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "adp-btn adp-btn--reject",
									disabled: Boolean(busyId),
									onClick: () => decide(row, "reject"),
									children: "Reject"
								})] }),
								!row.userExists && /* @__PURE__ */ jsx("span", {
									className: "adr-muted",
									children: "Account deleted"
								})
							]
						})
					})
				] }, row._id)) })]
			})
		}),
		data.total > 0 && /* @__PURE__ */ jsxs("div", {
			className: "adr-pager",
			children: [/* @__PURE__ */ jsxs("span", {
				className: "adr-muted",
				children: [
					data.total,
					" request",
					data.total === 1 ? "" : "s",
					" · page ",
					data.page || page,
					" of ",
					data.pages || 1
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "adr-pager-buttons",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-btn adp-btn--view",
					disabled: page <= 1 || loading,
					onClick: () => update({ page: page - 1 }),
					children: "Previous"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-btn adp-btn--view",
					disabled: page >= (data.pages || 1) || loading,
					onClick: () => update({ page: page + 1 }),
					children: "Next"
				})]
			})]
		})
	] });
}
//#endregion
export { DeletionRequestsPanel as t };
