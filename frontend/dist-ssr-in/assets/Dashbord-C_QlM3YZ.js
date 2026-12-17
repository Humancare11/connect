import { t as api } from "./api-Hy3yifFV.js";
import { j as useDoctorAuth } from "../entry-server.js";
/* empty css                   */
import { Link, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/Dashbord.jsx
function DoctorDashboard() {
	const { doctor = {} } = useDoctorAuth();
	const navigate = useNavigate();
	const [appointments, setAppointments] = useState([]);
	const [loading, setLoading] = useState(true);
	const [currentPage, setCurrentPage] = useState(1);
	const refreshTimerRef = useRef(null);
	const ACTIVITY_PAGE_SIZE = 8;
	const loadData = useCallback(async (withLoader = true) => {
		if (withLoader) setLoading(true);
		try {
			const [apptRes] = await Promise.allSettled([api.get("/api/appointments/doctor")]);
			setAppointments(apptRes.status === "fulfilled" && Array.isArray(apptRes.value.data) ? apptRes.value.data : []);
		} catch {} finally {
			if (withLoader) setLoading(false);
		}
	}, []);
	const queueRefresh = useCallback(() => {
		if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		refreshTimerRef.current = setTimeout(() => {
			refreshTimerRef.current = null;
			loadData(false);
		}, 150);
	}, [loadData]);
	useEffect(() => {
		loadData(true);
	}, [loadData]);
	useEffect(() => {
		const onFocus = () => queueRefresh();
		const onVisibility = () => {
			if (document.visibilityState === "visible") queueRefresh();
		};
		window.addEventListener("focus", onFocus);
		document.addEventListener("visibilitychange", onVisibility);
		return () => {
			window.removeEventListener("focus", onFocus);
			document.removeEventListener("visibilitychange", onVisibility);
			if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		};
	}, [queueRefresh]);
	const pendingCount = appointments.filter((a) => a.status === "pending").length;
	const confirmedCount = appointments.filter((a) => a.status === "confirmed").length;
	const getGreeting = () => {
		const h = (/* @__PURE__ */ new Date()).getHours();
		if (h < 12) return "Good morning";
		if (h < 17) return "Good afternoon";
		return "Good evening";
	};
	const formatDate = (dateStr) => {
		if (!dateStr) return "—";
		const d = new Date(dateStr);
		if (Number.isNaN(d.getTime())) return dateStr;
		return d.toLocaleDateString("en-IN", {
			day: "numeric",
			month: "short",
			year: "numeric"
		});
	};
	const timeAgo = (date) => {
		const stamp = new Date(date).getTime();
		if (Number.isNaN(stamp)) return "—";
		const diff = Date.now() - stamp;
		const m = Math.floor(diff / 6e4);
		if (m < 1) return "Just now";
		if (m < 60) return `${m}m ago`;
		const h = Math.floor(m / 60);
		if (h < 24) return `${h}h ago`;
		const d = Math.floor(h / 24);
		return d < 30 ? `${d}d ago` : formatDate(date);
	};
	const allActivities = [...appointments.map((a) => ({
		id: a._id,
		type: "appointment",
		icon: a.status === "confirmed" ? "✅" : [
			"complete",
			"completed",
			"done"
		].includes(a.status) ? "📋" : "⏳",
		title: `Patient: ${a.patientId?.name || "Unknown"}`,
		detail: `${formatDate(a.date)}${a.time ? " · " + a.time : ""}`,
		status: [
			"complete",
			"completed",
			"done"
		].includes(a.status) ? "completed" : a.status === "confirmed" ? "confirmed" : "pending",
		createdAt: new Date(a.createdAt || a.date),
		path: `/doctor-dashboard/appointments?activityId=${a._id}`
	}))].sort((a, b) => b.createdAt - a.createdAt);
	const totalPages = Math.max(1, Math.ceil(allActivities.length / ACTIVITY_PAGE_SIZE));
	const pagedActivities = allActivities.slice((currentPage - 1) * ACTIVITY_PAGE_SIZE, currentPage * ACTIVITY_PAGE_SIZE);
	useEffect(() => {
		setCurrentPage((prev) => {
			if (prev > totalPages) return totalPages;
			if (prev < 1) return 1;
			return prev;
		});
	}, [totalPages]);
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-dash__page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "hc-dash__header",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "hc-dash__header-text",
					children: [
						/* @__PURE__ */ jsx("p", {
							className: "hc-dash__eyebrow",
							children: "Humancare"
						}),
						/* @__PURE__ */ jsxs("h1", {
							className: "hc-dash__title",
							children: [
								getGreeting(),
								", ",
								doctor.name || "Doctor",
								" 👋"
							]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "hc-dash__subtitle",
							children: "Here's your practice overview for today"
						})
					]
				}), /* @__PURE__ */ jsxs(Link, {
					to: "/doctor-dashboard/appointments",
					className: "hc-dash__book-btn",
					children: [/* @__PURE__ */ jsx("span", { children: "📅" }), " View Appointments"]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hc-dash__overview hc-dash__overview--two",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "hc-dash__ov-card hc-dash__ov-card--appt",
					children: [/* @__PURE__ */ jsx("div", {
						className: "hc-dash__ov-left",
						children: /* @__PURE__ */ jsx("span", {
							className: "hc-dash__ov-icon",
							children: "🗓️"
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__ov-right",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-num",
								children: appointments.length
							}),
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-label",
								children: "Total Appointments"
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "hc-dash__ov-sub",
								children: [
									pendingCount,
									" pending · ",
									confirmedCount,
									" confirmed"
								]
							})
						]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "hc-dash__ov-card hc-dash__ov-card--qna",
					children: [/* @__PURE__ */ jsx("div", {
						className: "hc-dash__ov-left",
						children: /* @__PURE__ */ jsx("span", {
							className: "hc-dash__ov-icon",
							children: "⏳"
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__ov-right",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-num",
								children: pendingCount
							}),
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-label",
								children: "Pending Approval"
							}),
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-sub",
								children: "awaiting confirmation"
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hc-dash__section",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "hc-dash__section-header",
						children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
							className: "hc-dash__section-title",
							children: "Recent Activity"
						}), /* @__PURE__ */ jsx("p", {
							className: "hc-dash__section-sub",
							children: "Your latest appointments"
						})] })
					}),
					loading ? /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__loading",
						children: [/* @__PURE__ */ jsx("div", { className: "hc-dash__spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading activity…" })]
					}) : allActivities.length === 0 ? /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__empty",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "hc-dash__empty-icon",
								children: "📋"
							}),
							/* @__PURE__ */ jsx("h3", { children: "No activity yet" }),
							/* @__PURE__ */ jsx("p", { children: "Your appointments will appear here." }),
							/* @__PURE__ */ jsx(Link, {
								to: "/doctor-dashboard/appointments",
								className: "hc-dash__empty-cta",
								children: "View Appointments"
							})
						]
					}) : /* @__PURE__ */ jsx("ul", {
						className: "hc-dash__activity-list",
						children: pagedActivities.map((act) => /* @__PURE__ */ jsxs("li", {
							className: "hc-dash__activity-item hc-dash__activity-item--clickable",
							role: "button",
							tabIndex: 0,
							onClick: () => navigate(act.path),
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									navigate(act.path);
								}
							},
							children: [
								/* @__PURE__ */ jsx("div", { className: `hc-dash__activity-dot hc-dash__activity-dot--${act.status}` }),
								/* @__PURE__ */ jsx("div", {
									className: "hc-dash__activity-icon",
									children: act.icon
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "hc-dash__activity-body",
									children: [/* @__PURE__ */ jsx("span", {
										className: "hc-dash__activity-title",
										children: act.title
									}), /* @__PURE__ */ jsxs("span", {
										className: "hc-dash__activity-meta",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: `hc-dash__activity-tag hc-dash__activity-tag--${act.type}`,
												children: "Appointment"
											}),
											"\xA0· ",
											act.detail
										]
									})]
								}),
								/* @__PURE__ */ jsx("span", {
									className: "hc-dash__activity-time",
									children: timeAgo(act.createdAt)
								})
							]
						}, `${act.type}-${act.id}`))
					}),
					!loading && allActivities.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__pagination",
						children: [
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hc-dash__page-btn",
								onClick: () => setCurrentPage((p) => Math.max(1, p - 1)),
								disabled: currentPage === 1,
								children: "Previous"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-dash__page-numbers",
								children: Array.from({ length: totalPages }, (_, idx) => {
									const page = idx + 1;
									return /* @__PURE__ */ jsx("button", {
										type: "button",
										className: `hc-dash__page-btn hc-dash__page-btn--num ${currentPage === page ? "hc-dash__page-btn--active" : ""}`,
										onClick: () => setCurrentPage(page),
										children: page
									}, page);
								})
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hc-dash__page-btn",
								onClick: () => setCurrentPage((p) => Math.min(totalPages, p + 1)),
								disabled: currentPage === totalPages,
								children: "Next"
							})
						]
					})
				]
			})
		]
	});
}
//#endregion
export { DoctorDashboard as default };
