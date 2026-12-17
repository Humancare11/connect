import { a as formatMoney, i as URGENCY_META, n as STATUS_META, o as statusLabel, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { t as partnerApi } from "./partnerApi-CIR3V1h9.js";
/* empty css                 */
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
//#region src/pages/partner/AllCases.jsx
var STATUS_OPTIONS = [
	"submitted",
	"assigned",
	"in-progress",
	"completed",
	"invoiced",
	"cancelled"
];
function AllCases() {
	const navigate = useNavigate();
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState("all");
	const casesQ = useQuery({
		queryKey: [
			"partner",
			"cases",
			{
				search,
				status
			}
		],
		queryFn: () => partnerApi.listCases({
			...search ? { q: search } : {},
			...status !== "all" ? { status } : {}
		}),
		keepPreviousData: true
	});
	const rows = casesQ.data || [];
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page",
		style: { maxWidth: "100%" },
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pt-page-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", {
					className: "pt-page-title",
					children: "All Cases"
				}), /* @__PURE__ */ jsx("p", {
					className: "pt-page-sub",
					children: "Every care case your company has submitted"
				})] }), /* @__PURE__ */ jsx(Link, {
					to: "/partner-dashboard/submit-case",
					className: "pt-btn",
					children: "+ Submit Case"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					gap: 10,
					marginBottom: 14,
					flexWrap: "wrap"
				},
				children: [/* @__PURE__ */ jsx("input", {
					className: "pt-field",
					style: {
						flex: 1,
						minWidth: 200,
						padding: "9px 12px",
						border: "1.5px solid #e2e8f0",
						borderRadius: 9
					},
					placeholder: "Search by case number or patient",
					value: search,
					onChange: (e) => setSearch(e.target.value)
				}), /* @__PURE__ */ jsxs("select", {
					style: {
						minWidth: 150,
						padding: "9px 12px",
						border: "1.5px solid #e2e8f0",
						borderRadius: 9
					},
					value: status,
					onChange: (e) => setStatus(e.target.value),
					children: [/* @__PURE__ */ jsx("option", {
						value: "all",
						children: "All statuses"
					}), STATUS_OPTIONS.map((s) => /* @__PURE__ */ jsx("option", {
						value: s,
						children: statusLabel(s)
					}, s))]
				})]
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
						/* @__PURE__ */ jsx("th", { children: "Submitted" }),
						/* @__PURE__ */ jsx("th", { children: "Amount" })
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						casesQ.isLoading && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: "Loading…"
						}) }),
						!casesQ.isLoading && rows.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: "No cases match your filters."
						}) }),
						rows.map((c) => {
							const m = STATUS_META[c.status] || {
								bg: "#e2e8f0",
								text: "#334155"
							};
							return /* @__PURE__ */ jsxs("tr", {
								className: "pt-row-link",
								tabIndex: 0,
								"aria-label": "Open case details",
								onClick: () => navigate(`/partner-dashboard/cases/${c._id}`),
								onKeyDown: (e) => {
									if (e.target !== e.currentTarget) return;
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										navigate(`/partner-dashboard/cases/${c._id}`);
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
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
										className: "pt-badge",
										style: {
											background: m.bg,
											color: m.text
										},
										children: statusLabel(c.status)
									}) }),
									/* @__PURE__ */ jsx("td", {
										style: { color: "#64748b" },
										children: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"
									}),
									/* @__PURE__ */ jsx("td", { children: formatMoney(c.amountCents, c.currency) })
								]
							}, c._id);
						})
					] })]
				})
			})
		]
	});
}
//#endregion
export { AllCases as default };
