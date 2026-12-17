import { t as adminPartnerApi } from "./adminPartnerApi-DOSba798.js";
import { a as formatMoney, i as URGENCY_META, n as STATUS_META, o as statusLabel, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
//#region src/pages/admin/PartnerCases.jsx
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
function AdminPartnerCases() {
	const navigate = useNavigate();
	const [q, setQ] = useState("");
	const [status, setStatus] = useState("all");
	const [urgency, setUrgency] = useState("all");
	const [page, setPage] = useState(1);
	const listQ = useQuery({
		queryKey: [
			"admin",
			"partner-cases",
			{
				q,
				status,
				urgency,
				page
			}
		],
		queryFn: () => adminPartnerApi.listCases({
			...q ? { q } : {},
			...status !== "all" ? { status } : {},
			...urgency !== "all" ? { urgency } : {},
			page,
			limit: 25
		}),
		keepPreviousData: true
	});
	const data = listQ.data || {
		items: [],
		total: 0,
		pages: 1,
		page: 1
	};
	return /* @__PURE__ */ jsx("div", {
		className: "pcs-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "pcs-inner",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "pcs-head",
					children: [/* @__PURE__ */ jsx("h1", {
						className: "pcs-title",
						children: "Partners Cases"
					}), /* @__PURE__ */ jsx("p", {
						className: "pcs-sub",
						children: "Care cases submitted by Partner Companies"
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "pcs-toolbar",
					children: [
						/* @__PURE__ */ jsx("input", {
							className: "pcs-field pcs-field--search",
							type: "search",
							placeholder: "Search by case number or patient",
							"aria-label": "Search cases",
							value: q,
							onChange: (e) => {
								setPage(1);
								setQ(e.target.value);
							}
						}),
						/* @__PURE__ */ jsxs("select", {
							className: "pcs-field pcs-field--select",
							"aria-label": "Filter by status",
							value: status,
							onChange: (e) => {
								setPage(1);
								setStatus(e.target.value);
							},
							children: [/* @__PURE__ */ jsx("option", {
								value: "all",
								children: "All statuses"
							}), STATUS_OPTIONS.map((s) => /* @__PURE__ */ jsx("option", {
								value: s,
								children: statusLabel(s)
							}, s))]
						}),
						/* @__PURE__ */ jsxs("select", {
							className: "pcs-field pcs-field--select",
							"aria-label": "Filter by urgency",
							value: urgency,
							onChange: (e) => {
								setPage(1);
								setUrgency(e.target.value);
							},
							children: [/* @__PURE__ */ jsx("option", {
								value: "all",
								children: "All urgencies"
							}), URGENCY_OPTIONS.map((u) => /* @__PURE__ */ jsx("option", {
								value: u,
								children: URGENCY_META[u].label
							}, u))]
						})
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "pcs-panel",
					children: /* @__PURE__ */ jsxs("table", {
						className: "pcs-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Case no." }),
							/* @__PURE__ */ jsx("th", { children: "Partner" }),
							/* @__PURE__ */ jsx("th", { children: "Patient" }),
							/* @__PURE__ */ jsx("th", { children: "Service" }),
							/* @__PURE__ */ jsx("th", { children: "Urgency" }),
							/* @__PURE__ */ jsx("th", { children: "Status" }),
							/* @__PURE__ */ jsx("th", { children: "Submitted" }),
							/* @__PURE__ */ jsx("th", { children: "Amount" })
						] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
							listQ.isLoading && /* @__PURE__ */ jsx("tr", {
								className: "pcs-state-row",
								children: /* @__PURE__ */ jsx("td", {
									colSpan: 8,
									className: "pcs-state",
									children: "Loading…"
								})
							}),
							listQ.isError && !listQ.isLoading && /* @__PURE__ */ jsx("tr", {
								className: "pcs-state-row",
								children: /* @__PURE__ */ jsx("td", {
									colSpan: 8,
									className: "pcs-state pcs-state--error",
									role: "alert",
									children: "Failed to load partner cases."
								})
							}),
							!listQ.isLoading && !listQ.isError && data.items.length === 0 && /* @__PURE__ */ jsx("tr", {
								className: "pcs-state-row",
								children: /* @__PURE__ */ jsx("td", {
									colSpan: 8,
									className: "pcs-state",
									children: "No partner cases found."
								})
							}),
							data.items.map((c) => {
								const m = STATUS_META[c.status] || {
									bg: "#e2e8f0",
									text: "#334155"
								};
								return /* @__PURE__ */ jsxs("tr", {
									className: "pcs-row",
									tabIndex: 0,
									"aria-label": "Open case details",
									onClick: () => navigate(`/admin-dashboard/partner-cases/${c._id}`),
									onKeyDown: (e) => {
										if (e.target !== e.currentTarget) return;
										if (e.key === "Enter" || e.key === " ") {
											e.preventDefault();
											navigate(`/admin-dashboard/partner-cases/${c._id}`);
										}
									},
									children: [
										/* @__PURE__ */ jsx("td", {
											className: "pcs-num pcs-td--num",
											children: c.caseNumber
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-td--partner",
											children: c.partner?.companyName || "—"
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-td--patient",
											children: c.patient?.name
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-muted pcs-td--service",
											children: SERVICE_META[c.serviceType]?.label || c.serviceType
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-td--urgency",
											children: /* @__PURE__ */ jsx("span", {
												className: "pcs-dot",
												style: { color: URGENCY_META[c.urgency]?.color },
												children: URGENCY_META[c.urgency]?.label || c.urgency
											})
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-td--status",
											children: /* @__PURE__ */ jsx("span", {
												className: "pcs-badge",
												style: {
													background: m.bg,
													color: m.text
												},
												children: statusLabel(c.status)
											})
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-muted pcs-td--date",
											children: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"
										}),
										/* @__PURE__ */ jsx("td", {
											className: "pcs-amount pcs-td--amount",
											children: formatMoney(c.amountCents, c.currency)
										})
									]
								}, c._id);
							})
						] })]
					})
				}),
				data.pages > 1 && /* @__PURE__ */ jsxs("div", {
					className: "pcs-pager",
					children: [
						/* @__PURE__ */ jsx("button", {
							className: "pcs-btn",
							type: "button",
							disabled: page <= 1,
							onClick: () => setPage((p) => p - 1),
							children: "Prev"
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "pcs-pager__info",
							children: [
								"Page ",
								data.page,
								" of ",
								data.pages
							]
						}),
						/* @__PURE__ */ jsx("button", {
							className: "pcs-btn",
							type: "button",
							disabled: page >= data.pages,
							onClick: () => setPage((p) => p + 1),
							children: "Next"
						})
					]
				})
			]
		})
	});
}
//#endregion
export { AdminPartnerCases as default };
