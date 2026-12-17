import { t as api } from "./api-Hy3yifFV.js";
import { M as useAuth } from "../entry-server.js";
import { t as USER_ACTIVITY_UPDATED_EVENT } from "./activityEvents-DgFPf_Qw.js";
import socket from "./socket-X6-5neJ-.js";
/* empty css                   */
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/Dashboard.jsx
var formatDateShort = (d) => {
	if (!d) return "—";
	return new Date(d).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric"
	});
};
function Dashboard() {
	const { user } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const [appointments, setAppointments] = useState([]);
	const [tickets, setTickets] = useState([]);
	const [prescriptions, setPrescriptions] = useState([]);
	const [certificates, setCertificates] = useState([]);
	const [loading, setLoading] = useState(true);
	const [currentPage, setCurrentPage] = useState(1);
	const refreshTimerRef = useRef(null);
	const ACTIVITY_PAGE_SIZE = 8;
	const loadDashboardData = useCallback(async (withLoader = true) => {
		if (withLoader) setLoading(true);
		try {
			const [apptRes, ticketRes, rxRes, certRes] = await Promise.allSettled([
				api.get("/api/appointments/mine"),
				api.get("/api/tickets/user/my"),
				api.get("/api/medical/my-prescriptions"),
				api.get("/api/medical/my-certificates")
			]);
			if (apptRes.status === "fulfilled") setAppointments(Array.isArray(apptRes.value.data) ? apptRes.value.data : []);
			else {
				console.error("Dashboard appointments load error", apptRes.reason);
				setAppointments([]);
			}
			if (ticketRes.status === "fulfilled") setTickets(Array.isArray(ticketRes.value.data) ? ticketRes.value.data : []);
			else {
				console.error("Dashboard tickets load error", ticketRes.reason);
				setTickets([]);
			}
			if (rxRes.status === "fulfilled") setPrescriptions(Array.isArray(rxRes.value.data) ? rxRes.value.data : []);
			else setPrescriptions([]);
			if (certRes.status === "fulfilled") setCertificates(Array.isArray(certRes.value.data) ? certRes.value.data : []);
			else setCertificates([]);
		} catch (err) {
			console.error("Dashboard load error", err);
		} finally {
			if (withLoader) setLoading(false);
		}
	}, []);
	const queueRefresh = useCallback(() => {
		if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		refreshTimerRef.current = setTimeout(() => {
			refreshTimerRef.current = null;
			loadDashboardData(false);
		}, 150);
	}, [loadDashboardData]);
	useEffect(() => {
		loadDashboardData(true);
	}, [loadDashboardData, location.key]);
	useEffect(() => {
		const onActivityEvent = () => queueRefresh();
		const onFocus = () => queueRefresh();
		const onVisibility = () => {
			if (document.visibilityState === "visible") queueRefresh();
		};
		const socketEvents = [
			"appointment-updated",
			"ticket-created",
			"ticket-updated",
			"new-prescription",
			"new-certificate"
		];
		window.addEventListener(USER_ACTIVITY_UPDATED_EVENT, onActivityEvent);
		window.addEventListener("focus", onFocus);
		document.addEventListener("visibilitychange", onVisibility);
		socketEvents.forEach((evt) => socket.on(evt, onActivityEvent));
		return () => {
			window.removeEventListener(USER_ACTIVITY_UPDATED_EVENT, onActivityEvent);
			window.removeEventListener("focus", onFocus);
			document.removeEventListener("visibilitychange", onVisibility);
			socketEvents.forEach((evt) => socket.off(evt, onActivityEvent));
			if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		};
	}, [queueRefresh]);
	const pendingCount = appointments.filter((a) => a.status === "pending").length;
	const confirmedCount = appointments.filter((a) => a.status === "confirmed").length;
	const completedCount = appointments.filter((a) => ["complete", "completed"].includes(a.status)).length;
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
	const getGreeting = () => {
		const h = (/* @__PURE__ */ new Date()).getHours();
		if (h < 12) return "Good morning";
		if (h < 17) return "Good afternoon";
		return "Good evening";
	};
	const allActivities = [...appointments.map((a) => ({
		id: a._id,
		type: "appointment",
		icon: a.status === "confirmed" ? "✅" : ["complete", "completed"].includes(a.status) ? "📋" : "⏳",
		title: `Appointment with Dr. ${a.doctorId?.name || "Unknown"}`,
		detail: `${formatDate(a.date)}${a.time ? " · " + a.time : ""}`,
		status: ["complete", "completed"].includes(a.status) ? "completed" : a.status === "confirmed" ? "confirmed" : "pending",
		createdAt: new Date(a.createdAt || a.date)
	})), ...tickets.map((t) => ({
		id: t._id,
		type: "ticket",
		icon: t.status === "resolved" ? "✅" : "🎫",
		title: t.title || "Support Request",
		detail: t.status === "resolved" ? "Resolved" : "Open",
		status: t.status === "resolved" ? "completed" : "pending",
		createdAt: new Date(t.createdAt)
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
	const handleActivityClick = (activity) => {
		const encodedId = encodeURIComponent(activity.id);
		if (activity.type === "appointment") {
			navigate(`/user/appointments?activityId=${encodedId}`);
			return;
		}
		navigate(`/user/raise-ticket?activityId=${encodedId}`);
	};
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
							children: "Humancare Connect"
						}),
						/* @__PURE__ */ jsxs("h1", {
							className: "hc-dash__title",
							children: [
								getGreeting(),
								", ",
								user?.name?.split(" ")[0] || "there",
								" 👋"
							]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "hc-dash__subtitle",
							children: "Here's your health overview for today"
						})
					]
				}), /* @__PURE__ */ jsxs(Link, {
					to: "/appointment-booking",
					state: { tab: "spec" },
					className: "hc-dash__book-btn",
					children: [/* @__PURE__ */ jsx("span", { children: "+" }), " Book Appointment"]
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
									/* @__PURE__ */ jsxs("span", { children: [pendingCount, " pending"] }),
									/* @__PURE__ */ jsxs("span", { children: [confirmedCount, " confirmed"] }),
									/* @__PURE__ */ jsxs("span", { children: [completedCount, " completed"] })
								]
							})
						]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "hc-dash__ov-card hc-dash__ov-card--ticket",
					children: [/* @__PURE__ */ jsx("div", {
						className: "hc-dash__ov-left",
						children: /* @__PURE__ */ jsx("span", {
							className: "hc-dash__ov-icon",
							children: "🎫"
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__ov-right",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-num",
								children: tickets.length
							}),
							/* @__PURE__ */ jsx("span", {
								className: "hc-dash__ov-label",
								children: "Support Tickets"
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "hc-dash__ov-sub",
								children: [tickets.filter((t) => t.status === "open").length, " open"]
							})
						]
					})]
				})]
			}),
			(prescriptions.length > 0 || certificates.length > 0) && /* @__PURE__ */ jsxs("div", {
				className: "hc-dash__section",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "hc-dash__section-header",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						className: "hc-dash__section-title",
						children: "Medical Records"
					}), /* @__PURE__ */ jsx("p", {
						className: "hc-dash__section-sub",
						children: "Prescriptions and certificates from your consultations"
					})] }), /* @__PURE__ */ jsx(Link, {
						to: "/user/my-records",
						className: "hc-dash__section-link",
						children: "View all →"
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "hc-dash__records-grid",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "hc-dash__record-card",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "hc-dash__record-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "hc-dash__record-icon",
									children: "💊"
								}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", {
									className: "hc-dash__record-title",
									children: "Prescriptions"
								}), /* @__PURE__ */ jsxs("p", {
									className: "hc-dash__record-count",
									children: [prescriptions.length, " total"]
								})] })]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-dash__record-list",
								children: prescriptions.slice(0, 3).map((rx) => /* @__PURE__ */ jsxs("div", {
									className: "hc-dash__record-item",
									children: [/* @__PURE__ */ jsx("div", { className: "hc-dash__record-item-dot hc-dash__record-item-dot--rx" }), /* @__PURE__ */ jsxs("div", {
										className: "hc-dash__record-item-body",
										children: [/* @__PURE__ */ jsx("span", {
											className: "hc-dash__record-item-title",
											children: rx.diagnosis
										}), /* @__PURE__ */ jsxs("span", {
											className: "hc-dash__record-item-meta",
											children: [
												"Dr. ",
												rx.doctorId?.name || "—",
												" · ",
												formatDateShort(rx.createdAt)
											]
										})]
									})]
								}, rx._id))
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/user/my-records",
								className: "hc-dash__record-cta",
								children: "View prescriptions →"
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-dash__record-card",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "hc-dash__record-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "hc-dash__record-icon",
									children: "📄"
								}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", {
									className: "hc-dash__record-title",
									children: "Medical Certificates"
								}), /* @__PURE__ */ jsxs("p", {
									className: "hc-dash__record-count",
									children: [certificates.length, " total"]
								})] })]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-dash__record-list",
								children: certificates.slice(0, 3).map((cert) => /* @__PURE__ */ jsxs("div", {
									className: "hc-dash__record-item",
									children: [/* @__PURE__ */ jsx("div", { className: "hc-dash__record-item-dot hc-dash__record-item-dot--cert" }), /* @__PURE__ */ jsxs("div", {
										className: "hc-dash__record-item-body",
										children: [/* @__PURE__ */ jsx("span", {
											className: "hc-dash__record-item-title",
											children: cert.diagnosis
										}), /* @__PURE__ */ jsxs("span", {
											className: "hc-dash__record-item-meta",
											children: [
												"Dr. ",
												cert.doctorId?.name || "—",
												" · Issued ",
												formatDateShort(cert.issuedDate)
											]
										})]
									})]
								}, cert._id))
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/user/my-records?tab=certificates",
								className: "hc-dash__record-cta",
								children: "View certificates →"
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
							children: "Your latest actions across appointments & tickets"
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
							/* @__PURE__ */ jsx("p", { children: "Your actions will appear here once you start using the platform." }),
							/* @__PURE__ */ jsx(Link, {
								to: "/appointment-booking",
								state: { tab: "spec" },
								className: "hc-dash__empty-cta",
								children: "Book Appointment"
							})
						]
					}) : /* @__PURE__ */ jsx("ul", {
						className: "hc-dash__activity-list",
						children: pagedActivities.map((act) => /* @__PURE__ */ jsxs("li", {
							className: "hc-dash__activity-item hc-dash__activity-item--clickable",
							role: "button",
							tabIndex: 0,
							onClick: () => handleActivityClick(act),
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									handleActivityClick(act);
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
												children: act.type === "appointment" ? "Appointment" : "Ticket"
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
export { Dashboard as default };
