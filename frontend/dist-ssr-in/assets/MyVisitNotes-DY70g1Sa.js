import { t as api } from "./api-Hy3yifFV.js";
import { i as fmtDate } from "./visitNote-C94s5cqA.js";
import { t as VisitNoteDownload } from "./VisitNoteDownload-CM-IrXyr.js";
/* empty css                        */
/* empty css                   */
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/MyVisitNotes.jsx
function MyVisitNotes() {
	const navigate = useNavigate();
	const [reports, setReports] = useState([]);
	const [pending, setPending] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	useEffect(() => {
		api.get("/api/consultation-reports/mine", { authRole: "user" }).then((res) => {
			setReports(res.data?.reports || []);
			setPending(res.data?.pending || []);
		}).catch((err) => setError(err.response?.data?.msg || "Could not load your Visit Notes.")).finally(() => setLoading(false));
	}, []);
	const items = useMemo(() => {
		const dateKey = (d) => String(d || "").slice(0, 10);
		return [...reports.map((r) => ({
			kind: "report",
			key: r._id,
			date: dateKey(r.consultation?.date || r.signedAt),
			r
		})), ...pending.map((p) => ({
			kind: "pending",
			key: p.appointmentId,
			date: dateKey(p.date),
			p
		}))].sort((a, b) => b.date.localeCompare(a.date));
	}, [reports, pending]);
	return /* @__PURE__ */ jsxs("div", {
		className: "vn-page",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "vn-eyebrow",
				children: "Patient account"
			}),
			/* @__PURE__ */ jsx("h2", { children: "My Visit Notes" }),
			/* @__PURE__ */ jsxs("p", {
				className: "vn-sub",
				children: [
					"All your consultation notes, newest first. Drafts are never shown here. Looking for other reports?",
					" ",
					/* @__PURE__ */ jsx(Link, {
						to: "/user/my-records",
						children: "Go to My Records"
					})
				]
			}),
			loading ? /* @__PURE__ */ jsx("div", {
				className: "vn-empty",
				children: "Loading…"
			}) : error ? /* @__PURE__ */ jsx("div", {
				className: "vn-error",
				role: "alert",
				children: error
			}) : items.length === 0 ? /* @__PURE__ */ jsx("div", {
				className: "vn-empty",
				children: "No consultations yet. Your doctor's signed notes will appear here."
			}) : /* @__PURE__ */ jsx("div", {
				className: "vn-panel-list",
				children: items.map((it) => it.kind === "report" ? /* @__PURE__ */ jsxs("div", {
					className: "vn-card",
					children: [/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "vn-item-title",
							children: fmtDate(it.r.consultation?.date || it.r.signedAt)
						}),
						/* @__PURE__ */ jsx("span", {
							className: "vn-tag vn-tag--ok",
							children: "Signed"
						}),
						it.r.amendments?.length > 0 && /* @__PURE__ */ jsx("span", {
							className: "vn-tag vn-tag--warn",
							children: "Amended"
						}),
						/* @__PURE__ */ jsxs("small", { children: [
							it.r.physician?.name || "Doctor",
							" · Video consultation · ",
							it.r.reportNumber
						] })
					] }), /* @__PURE__ */ jsxs("div", {
						className: "vn-card-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "vn-btn",
							onClick: () => navigate(`/user/my-visit-notes/${it.r._id}`),
							children: "View"
						}), /* @__PURE__ */ jsx(VisitNoteDownload, {
							report: it.r,
							role: "user",
							className: "vn-btn vn-btn--primary"
						})]
					})]
				}, it.key) : /* @__PURE__ */ jsx("div", {
					className: "vn-card vn-card--pending",
					children: /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "vn-item-title",
							children: fmtDate(it.p.date)
						}),
						/* @__PURE__ */ jsx("span", {
							className: "vn-tag",
							children: "Report pending"
						}),
						/* @__PURE__ */ jsxs("small", { children: [it.p.doctorName ? `${it.p.doctorName} is preparing this note` : "Your doctor is preparing this note", it.p.time ? ` · ${it.p.time}` : ""] })
					] })
				}, it.key))
			})
		]
	});
}
//#endregion
export { MyVisitNotes as default };
