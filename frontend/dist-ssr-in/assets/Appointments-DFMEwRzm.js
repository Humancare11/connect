import { t as api } from "./api-Hy3yifFV.js";
import socket from "./socket-X6-5neJ-.js";
import { Link, useLocation } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/appointmentTabs.js
var PENDING_STATUSES = [
	"requested",
	"upcoming",
	"pending",
	"assigned"
];
var COMPLETED_STATUSES = ["complete", "completed"];
function appointmentTab(status) {
	if (PENDING_STATUSES.includes(status)) return "pending";
	if (status === "confirmed") return "confirmed";
	if (COMPLETED_STATUSES.includes(status)) return "completed";
	return "";
}
function groupAppointments(appointments) {
	const groups = {
		pending: [],
		confirmed: [],
		completed: []
	};
	for (const appointment of appointments) {
		const tab = appointmentTab(appointment?.status || "");
		if (tab) groups[tab].push(appointment);
	}
	return groups;
}
function pendingNote(status) {
	return ["requested", "upcoming"].includes(status) ? "Awaiting admin review and doctor assignment" : "Awaiting doctor confirmation";
}
//#endregion
//#region src/pages/user/Appointments.jsx
function Appointments() {
	const location = useLocation();
	const [appointments, setAppointments] = useState([]);
	const [loading, setLoading] = useState(true);
	const [activeTab, setActiveTab] = useState("confirmed");
	const [focusedAppointmentId, setFocusedAppointmentId] = useState("");
	const refreshTimerRef = useRef(null);
	const loadAppointments = useCallback(async (withLoader = false) => {
		if (withLoader) setLoading(true);
		try {
			const res = await api.get("/api/appointments/mine");
			setAppointments(Array.isArray(res.data) ? res.data : []);
		} catch (err) {
			console.error("Failed to load appointments", err);
		} finally {
			if (withLoader) setLoading(false);
		}
	}, []);
	const queueRefresh = useCallback(() => {
		if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		refreshTimerRef.current = setTimeout(() => {
			refreshTimerRef.current = null;
			loadAppointments(false);
		}, 200);
	}, [loadAppointments]);
	useEffect(() => {
		loadAppointments(true);
	}, [loadAppointments]);
	useEffect(() => {
		const onFocus = () => queueRefresh();
		const onVisible = () => {
			if (document.visibilityState === "visible") queueRefresh();
		};
		const socketEvents = [
			"appointment-updated",
			"new-prescription",
			"new-certificate"
		];
		socketEvents.forEach((ev) => socket.on(ev, queueRefresh));
		window.addEventListener("focus", onFocus);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			socketEvents.forEach((ev) => socket.off(ev, queueRefresh));
			window.removeEventListener("focus", onFocus);
			document.removeEventListener("visibilitychange", onVisible);
			if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		};
	}, [queueRefresh]);
	useEffect(() => {
		const activityId = new URLSearchParams(location.search).get("activityId");
		if (!activityId || appointments.length === 0) {
			setFocusedAppointmentId("");
			return;
		}
		const target = appointments.find((a) => a._id === activityId);
		if (!target) {
			setFocusedAppointmentId("");
			return;
		}
		setFocusedAppointmentId(activityId);
		const tab = appointmentTab(target.status || "");
		if (tab) setActiveTab(tab);
		setTimeout(() => {
			document.getElementById(`appt-${activityId}`)?.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
		}, 40);
	}, [appointments, location.search]);
	const tabData = groupAppointments(appointments);
	const currentList = tabData[activeTab];
	const formatDate = (dateStr) => {
		if (!dateStr) return "—";
		const d = new Date(dateStr);
		if (isNaN(d)) return dateStr;
		return d.toLocaleDateString("en-IN", {
			day: "numeric",
			month: "short",
			year: "numeric"
		});
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "appt-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "appt-header",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "appt-header-text",
					children: [
						/* @__PURE__ */ jsx("p", {
							className: "appt-eyebrow",
							children: "Humancare connect"
						}),
						/* @__PURE__ */ jsx("h1", {
							className: "appt-title",
							children: "My Appointments"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "appt-subtitle",
							children: "Track, manage and connect with your doctors"
						})
					]
				}), /* @__PURE__ */ jsxs(Link, {
					to: "/appointment-booking",
					state: { tab: "spec" },
					className: "appt-book-btn",
					children: [/* @__PURE__ */ jsx("span", {
						className: "appt-book-icon",
						children: "+"
					}), "Book Appointment"]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "appt-stats",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "appt-stat-card",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-num",
								children: tabData.pending.length
							}),
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-label",
								children: "Pending"
							}),
							/* @__PURE__ */ jsx("div", { className: "appt-stat-dot pending-dot" })
						]
					}),
					/* @__PURE__ */ jsx("div", { className: "appt-stat-divider" }),
					/* @__PURE__ */ jsxs("div", {
						className: "appt-stat-card",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-num",
								children: tabData.confirmed.length
							}),
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-label",
								children: "Confirmed"
							}),
							/* @__PURE__ */ jsx("div", { className: "appt-stat-dot confirmed-dot" })
						]
					}),
					/* @__PURE__ */ jsx("div", { className: "appt-stat-divider" }),
					/* @__PURE__ */ jsxs("div", {
						className: "appt-stat-card",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-num",
								children: tabData.completed.length
							}),
							/* @__PURE__ */ jsx("span", {
								className: "appt-stat-label",
								children: "Completed"
							}),
							/* @__PURE__ */ jsx("div", { className: "appt-stat-dot completed-dot" })
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "appt-tabs",
				children: [
					"pending",
					"confirmed",
					"completed"
				].map((tab) => /* @__PURE__ */ jsxs("button", {
					className: `appt-tab ${activeTab === tab ? "active" : ""} tab-${tab}`,
					onClick: () => setActiveTab(tab),
					children: [/* @__PURE__ */ jsx("span", {
						className: "tab-label",
						children: tab.charAt(0).toUpperCase() + tab.slice(1)
					}), /* @__PURE__ */ jsx("span", {
						className: "tab-count",
						children: tabData[tab].length
					})]
				}, tab))
			}),
			/* @__PURE__ */ jsx("div", {
				className: "appt-content",
				children: loading ? /* @__PURE__ */ jsxs("div", {
					className: "appt-loading",
					children: [/* @__PURE__ */ jsx("div", { className: "appt-spinner" }), /* @__PURE__ */ jsx("p", { children: "Fetching your appointments…" })]
				}) : currentList.length === 0 ? /* @__PURE__ */ jsxs("div", {
					className: "appt-empty",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "appt-empty-icon",
							children: activeTab === "pending" ? "⏳" : activeTab === "confirmed" ? "✅" : "📋"
						}),
						/* @__PURE__ */ jsxs("h3", { children: [
							"No ",
							activeTab,
							" appointments"
						] }),
						/* @__PURE__ */ jsx("p", { children: activeTab === "pending" ? "You have no appointments awaiting confirmation." : activeTab === "confirmed" ? "No confirmed appointments right now." : "Your completed consultations will appear here." }),
						activeTab !== "completed" && /* @__PURE__ */ jsx(Link, {
							to: "/appointment-booking",
							state: { tab: "spec" },
							className: "appt-empty-cta",
							children: "Book Appointment"
						}),
						activeTab === "completed" && /* @__PURE__ */ jsx(Link, {
							to: "/user/my-records",
							className: "appt-empty-cta",
							children: "View Medical Records"
						})
					]
				}) : /* @__PURE__ */ jsx("div", {
					className: "appt-list",
					children: currentList.map((appt, i) => /* @__PURE__ */ jsxs("div", {
						id: `appt-${appt._id}`,
						className: `appt-card appt-card--${activeTab}`,
						style: { animationDelay: `${i * 60}ms` },
						"data-focused": focusedAppointmentId === appt._id ? "true" : "false",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "appt-card-left",
							children: [/* @__PURE__ */ jsx("div", {
								className: "appt-avatar",
								children: appt.doctorId?.name?.charAt(0)?.toUpperCase() || "D"
							}), /* @__PURE__ */ jsx("div", { className: `appt-status-line status-line--${activeTab}` })]
						}), /* @__PURE__ */ jsxs("div", {
							className: "appt-card-body",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "appt-card-top",
									children: [/* @__PURE__ */ jsx("div", {
										className: "appt-doctor-info",
										children: /* @__PURE__ */ jsx("h4", {
											className: "appt-doctor-name",
											children: appt.doctorId?.name ? `Dr. ${appt.doctorId.name}` : "Doctor assignment pending"
										})
									}), /* @__PURE__ */ jsxs("span", {
										className: `appt-badge appt-badge--${activeTab}`,
										children: [
											activeTab === "pending" && "⏳ Pending",
											activeTab === "confirmed" && "✅ Confirmed",
											activeTab === "completed" && "✔ Completed"
										]
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "appt-meta",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "appt-meta-item",
											children: [/* @__PURE__ */ jsx("span", {
												className: "appt-meta-icon",
												children: "📅"
											}), /* @__PURE__ */ jsx("span", { children: formatDate(appt.date) })]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "appt-meta-item",
											children: [/* @__PURE__ */ jsx("span", {
												className: "appt-meta-icon",
												children: "🕐"
											}), /* @__PURE__ */ jsx("span", { children: appt.time || "—" })]
										}),
										appt.problem && /* @__PURE__ */ jsxs("div", {
											className: "appt-meta-item appt-problem",
											children: [/* @__PURE__ */ jsx("span", {
												className: "appt-meta-icon",
												children: "📝"
											}), /* @__PURE__ */ jsx("span", { children: appt.problem })]
										})
									]
								}),
								appt.reschedule && /* @__PURE__ */ jsxs("div", {
									className: "appt-resched",
									role: "note",
									children: [
										/* @__PURE__ */ jsx("b", { children: "Your appointment was rescheduled" }),
										/* @__PURE__ */ jsxs("span", { children: [
											"Rescheduled from ",
											formatDate(appt.reschedule.previousDate),
											appt.reschedule.previousTime ? `, ${appt.reschedule.previousTime}` : ""
										] }),
										appt.reschedule.lastAt && /* @__PURE__ */ jsxs("span", {
											className: "appt-resched-when",
											children: ["Changed on ", new Date(appt.reschedule.lastAt).toLocaleString("en-IN", {
												day: "numeric",
												month: "short",
												year: "numeric",
												hour: "numeric",
												minute: "2-digit"
											})]
										})
									]
								}),
								appt.medicalReports?.length > 0 && /* @__PURE__ */ jsxs("div", {
									className: "appt-reports",
									children: [/* @__PURE__ */ jsx("p", {
										className: "appt-reports-label",
										children: "Medical Reports"
									}), /* @__PURE__ */ jsx("div", {
										className: "appt-reports-list",
										children: appt.medicalReports.map((r, idx) => /* @__PURE__ */ jsxs("a", {
											href: r.url,
											target: "_blank",
											rel: "noopener noreferrer",
											className: "appt-report-chip",
											title: r.name,
											children: [r.type?.includes("pdf") ? "📄" : r.type?.startsWith("image/") ? "🖼️" : "📎", /* @__PURE__ */ jsx("span", { children: r.name })]
										}, idx))
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "appt-card-actions",
									children: [
										activeTab === "pending" && /* @__PURE__ */ jsx("span", {
											className: "appt-waiting-text",
											children: pendingNote(appt.status)
										}),
										activeTab === "confirmed" && /* @__PURE__ */ jsx(Link, {
											to: `/video-call/${appt._id}`,
											state: { role: "user" },
											className: "appt-btn appt-btn--primary",
											children: "Join Consultation"
										}),
										activeTab === "completed" && /* @__PURE__ */ jsxs("div", {
											className: "appt-completed-actions",
											children: [/* @__PURE__ */ jsx("span", {
												className: "appt-done-text",
												children: "✔ Consultation completed"
											}), /* @__PURE__ */ jsx(Link, {
												to: "/user/my-records",
												className: "appt-btn appt-btn--records",
												children: "📋 View Prescription & Certificate"
											})]
										})
									]
								})
							]
						})]
					}, appt._id))
				})
			})
		]
	});
}
//#endregion
export { Appointments as default };
