import { a as formatMoney, i as URGENCY_META, n as STATUS_META, o as statusLabel, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { t as partnerApi } from "./partnerApi-CIR3V1h9.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
//#region src/pages/partner/PartnerDashboard.jsx
var STATUS_OPTIONS = [
	"submitted",
	"assigned",
	"in-progress",
	"completed",
	"invoiced",
	"cancelled"
];
var URGENCY_OPTIONS = [
	"routine",
	"urgent",
	"emergency"
];
var PAGE_SIZE = 10;
function StatusBadge({ status }) {
	const m = STATUS_META[status] || {
		bg: "#e2e8f0",
		text: "#334155"
	};
	return /* @__PURE__ */ jsx("span", {
		className: "pt-badge",
		style: {
			background: m.bg,
			color: m.text
		},
		children: statusLabel(status)
	});
}
function PartnerDashboard() {
	const navigate = useNavigate();
	const [searchInput, setSearchInput] = useState("");
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState("all");
	const [urgency, setUrgency] = useState("all");
	const [page, setPage] = useState(1);
	useEffect(() => {
		const next = searchInput.trim();
		if (next === search) return void 0;
		const timer = setTimeout(() => {
			setSearch(next);
			setPage(1);
		}, 350);
		return () => clearTimeout(timer);
	}, [searchInput, search]);
	const openCase = (id) => navigate(`/partner-dashboard/cases/${id}`);
	const changeStatus = (value) => {
		setStatus(value);
		setPage(1);
	};
	const changeUrgency = (value) => {
		setUrgency(value);
		setPage(1);
	};
	const statsQ = useQuery({
		queryKey: ["partner", "dashboard"],
		queryFn: partnerApi.dashboard
	});
	const casesParams = useMemo(() => ({
		page,
		limit: PAGE_SIZE,
		...search ? { q: search } : {},
		...status !== "all" ? { status } : {},
		...urgency !== "all" ? { urgency } : {}
	}), [
		page,
		search,
		status,
		urgency
	]);
	const casesQ = useQuery({
		queryKey: [
			"partner",
			"cases",
			casesParams
		],
		queryFn: () => partnerApi.listCasesPaged(casesParams),
		placeholderData: keepPreviousData
	});
	const stats = statsQ.data || {
		total: 0,
		active: 0,
		completed: 0,
		billedCents: 0
	};
	const data = casesQ.data || {
		items: [],
		total: 0,
		page: 1,
		pages: 1
	};
	const rows = data.items;
	const totalPages = data.pages || 1;
	const hasFilters = Boolean(search) || status !== "all" || urgency !== "all";
	const clearFilters = () => {
		setSearchInput("");
		setSearch("");
		setStatus("all");
		setUrgency("all");
		setPage(1);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page",
		style: { maxWidth: "100%" },
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pt-page-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", {
					className: "pt-page-title",
					children: "Dashboard"
				}), /* @__PURE__ */ jsx("p", {
					className: "pt-page-sub",
					children: "Overview of your submitted care cases"
				})] }), /* @__PURE__ */ jsx(Link, {
					to: "/partner-dashboard/submit-case",
					className: "pt-btn",
					children: "+ Submit Care"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pt-stat-grid",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pt-stat",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-stat-label",
							children: "Total cases"
						}), /* @__PURE__ */ jsx("p", {
							className: "pt-stat-value",
							children: stats.total
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-stat",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-stat-label",
							children: "Active cases"
						}), /* @__PURE__ */ jsx("p", {
							className: "pt-stat-value",
							children: stats.active
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-stat",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-stat-label",
							children: "Completed"
						}), /* @__PURE__ */ jsx("p", {
							className: "pt-stat-value",
							children: stats.completed
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-stat",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-stat-label",
							children: "Total billed"
						}), /* @__PURE__ */ jsx("p", {
							className: "pt-stat-value",
							children: formatMoney(stats.billedCents)
						})]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pt-page-head",
				style: { marginBottom: 12 },
				children: [/* @__PURE__ */ jsx("h2", {
					className: "pt-page-title",
					style: { fontSize: 15 },
					children: "Cases"
				}), /* @__PURE__ */ jsx(Link, {
					to: "/partner-dashboard/cases",
					style: {
						fontSize: 13,
						color: "#0369a1"
					},
					children: "View all"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pt-filters",
				children: [
					/* @__PURE__ */ jsx("input", {
						className: "pt-filter-search",
						type: "search",
						placeholder: "Search by case number or patient",
						value: searchInput,
						onChange: (e) => setSearchInput(e.target.value),
						"aria-label": "Search cases"
					}),
					/* @__PURE__ */ jsxs("select", {
						className: "pt-filter-select",
						value: status,
						onChange: (e) => changeStatus(e.target.value),
						"aria-label": "Filter by status",
						children: [/* @__PURE__ */ jsx("option", {
							value: "all",
							children: "All statuses"
						}), STATUS_OPTIONS.map((s) => /* @__PURE__ */ jsx("option", {
							value: s,
							children: statusLabel(s)
						}, s))]
					}),
					/* @__PURE__ */ jsxs("select", {
						className: "pt-filter-select",
						value: urgency,
						onChange: (e) => changeUrgency(e.target.value),
						"aria-label": "Filter by urgency",
						children: [/* @__PURE__ */ jsx("option", {
							value: "all",
							children: "All urgencies"
						}), URGENCY_OPTIONS.map((u) => /* @__PURE__ */ jsx("option", {
							value: u,
							children: URGENCY_META[u]?.label || u
						}, u))]
					}),
					hasFilters && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "pt-btn pt-btn-ghost",
						onClick: clearFilters,
						children: "Clear"
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "pt-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "pt-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Case no." }),
						/* @__PURE__ */ jsx("th", { children: "Patient" }),
						/* @__PURE__ */ jsx("th", { children: "Service" }),
						/* @__PURE__ */ jsx("th", { children: "Urgency" }),
						/* @__PURE__ */ jsx("th", { children: "Status" }),
						/* @__PURE__ */ jsx("th", { children: "Amount" }),
						/* @__PURE__ */ jsx("th", {
							style: { textAlign: "right" },
							children: "View"
						})
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						casesQ.isLoading && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: "Loading…"
						}) }),
						!casesQ.isLoading && rows.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: hasFilters ? "No cases match your filters." : "No cases yet. Submit your first case to get started."
						}) }),
						!casesQ.isLoading && rows.map((c) => /* @__PURE__ */ jsxs("tr", {
							className: "pt-row-link",
							tabIndex: 0,
							"aria-label": "Open case details",
							onClick: () => openCase(c._id),
							onKeyDown: (e) => {
								if (e.target !== e.currentTarget) return;
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									openCase(c._id);
								}
							},
							children: [
								/* @__PURE__ */ jsx("td", {
									style: {
										fontWeight: 600,
										color: "#0369a1"
									},
									children: c.caseNumber
								}),
								/* @__PURE__ */ jsx("td", { children: c.patient?.name }),
								/* @__PURE__ */ jsx("td", {
									style: { color: "#64748b" },
									children: SERVICE_META[c.serviceType]?.label || c.serviceType
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
									className: "pt-dot",
									style: { color: URGENCY_META[c.urgency]?.color || "#64748b" },
									children: URGENCY_META[c.urgency]?.label || c.urgency
								}) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(StatusBadge, { status: c.status }) }),
								/* @__PURE__ */ jsx("td", { children: formatMoney(c.amountCents, c.currency) }),
								/* @__PURE__ */ jsx("td", {
									style: { textAlign: "right" },
									children: /* @__PURE__ */ jsx(Link, {
										to: `/partner-dashboard/cases/${c._id}`,
										className: "pt-view-btn",
										onClick: (e) => e.stopPropagation(),
										children: "View"
									})
								})
							]
						}, c._id))
					] })]
				})
			}),
			totalPages > 1 && /* @__PURE__ */ jsxs("div", {
				className: "pt-pagination",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "pt-btn pt-btn-ghost",
						onClick: () => setPage((p) => Math.max(1, p - 1)),
						disabled: page <= 1 || casesQ.isFetching,
						children: "Prev"
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "pt-pagination-info",
						children: [
							"Page ",
							data.page || page,
							" of ",
							totalPages
						]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "pt-btn pt-btn-ghost",
						onClick: () => setPage((p) => Math.min(totalPages, p + 1)),
						disabled: page >= totalPages || casesQ.isFetching,
						children: "Next"
					})
				]
			})
		]
	});
}
//#endregion
export { PartnerDashboard as default };
