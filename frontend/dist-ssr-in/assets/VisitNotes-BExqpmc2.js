import { t as api } from "./api-Hy3yifFV.js";
import { a as fmtDateTime, i as fmtDate } from "./visitNote-C94s5cqA.js";
import { t as VisitNoteDownload } from "./VisitNoteDownload-CM-IrXyr.js";
/* empty css                        */
/* empty css                   */
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/VisitNotes.jsx
var PAGE_SIZE = 25;
function VisitNotes() {
	const navigate = useNavigate();
	const [q, setQ] = useState("");
	const [query, setQuery] = useState("");
	const [page, setPage] = useState(1);
	const requestKey = `${query}|${page}`;
	const [result, setResult] = useState({
		key: "",
		reports: [],
		total: 0,
		error: ""
	});
	const loading = result.key !== requestKey;
	const data = result;
	const error = result.error;
	useEffect(() => {
		const t = setTimeout(() => {
			setQuery(q.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [q]);
	useEffect(() => {
		let cancelled = false;
		api.get("/api/consultation-reports/admin", {
			authRole: "admin",
			params: {
				q: query || void 0,
				page,
				limit: PAGE_SIZE
			}
		}).then((res) => {
			if (!cancelled) setResult({
				key: requestKey,
				reports: res.data?.reports || [],
				total: res.data?.total || 0,
				error: ""
			});
		}).catch((err) => {
			if (!cancelled) setResult({
				key: requestKey,
				reports: [],
				total: 0,
				error: err.response?.data?.msg || "Could not load Visit Notes."
			});
		});
		return () => {
			cancelled = true;
		};
	}, [
		query,
		page,
		requestKey
	]);
	const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
	return /* @__PURE__ */ jsxs("div", {
		className: "vn-page",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "vn-eyebrow",
				children: "Admin"
			}),
			/* @__PURE__ */ jsx("h2", { children: "Visit Notes" }),
			/* @__PURE__ */ jsx("p", {
				className: "vn-sub",
				children: "Every signed consultation note on the platform. Admin can view and download, not edit."
			}),
			/* @__PURE__ */ jsx("div", {
				className: "vn-toolbar",
				children: /* @__PURE__ */ jsx("input", {
					className: "vn-search",
					type: "search",
					placeholder: "Search by patient or report ID",
					value: q,
					onChange: (e) => setQ(e.target.value),
					"aria-label": "Search Visit Notes"
				})
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "vn-error",
				role: "alert",
				children: error
			}),
			loading ? /* @__PURE__ */ jsx("div", {
				className: "vn-empty",
				children: "Loading…"
			}) : data.reports.length === 0 ? /* @__PURE__ */ jsx("div", {
				className: "vn-empty",
				children: "No Visit Notes match."
			}) : /* @__PURE__ */ jsx("div", {
				className: "vn-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "vn-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Report ID" }),
						/* @__PURE__ */ jsx("th", { children: "Patient" }),
						/* @__PURE__ */ jsx("th", { children: "Doctor" }),
						/* @__PURE__ */ jsx("th", { children: "Consultation" }),
						/* @__PURE__ */ jsx("th", { children: "Signed on" }),
						/* @__PURE__ */ jsx("th", { children: "Status" }),
						/* @__PURE__ */ jsx("th", { children: "Actions" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: data.reports.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
							className: "vn-id",
							children: r.reportNumber
						}) }),
						/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
							className: "vn-pt",
							children: [/* @__PURE__ */ jsx("span", {
								className: "vn-av",
								children: (r.patient?.name || "P")[0]
							}), r.patient?.name || "Patient"]
						}) }),
						/* @__PURE__ */ jsx("td", { children: r.physician?.name || "—" }),
						/* @__PURE__ */ jsx("td", { children: fmtDate(r.consultation?.date || r.signedAt) }),
						/* @__PURE__ */ jsx("td", { children: fmtDateTime(r.signedAt) }),
						/* @__PURE__ */ jsx("td", { children: r.amendments?.length ? /* @__PURE__ */ jsxs("span", {
							className: "vn-tag vn-tag--warn",
							style: { marginLeft: 0 },
							children: ["Amended ×", r.amendments.length]
						}) : /* @__PURE__ */ jsx("span", {
							className: "vn-tag vn-tag--ok",
							style: { marginLeft: 0 },
							children: "Signed"
						}) }),
						/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
							className: "vn-acts",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "vn-btn",
								onClick: () => navigate(`/admin-dashboard/visit-notes/${r._id}`),
								children: "View"
							}), /* @__PURE__ */ jsx(VisitNoteDownload, {
								report: r,
								role: "admin",
								className: "vn-btn vn-btn--primary"
							})]
						}) })
					] }, r._id)) })]
				})
			}),
			data.total > PAGE_SIZE && /* @__PURE__ */ jsxs("div", {
				className: "vn-pager",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "vn-btn",
						disabled: page <= 1,
						onClick: () => setPage((p) => p - 1),
						children: "Previous"
					}),
					/* @__PURE__ */ jsxs("span", { children: [
						"Page ",
						page,
						" of ",
						pages
					] }),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "vn-btn",
						disabled: page >= pages,
						onClick: () => setPage((p) => p + 1),
						children: "Next"
					})
				]
			})
		]
	});
}
//#endregion
export { VisitNotes as default };
