import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { j as useDoctorAuth } from "../entry-server.js";
import { t as CertificateModal } from "./CertificateModal-5CAGrh8d.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Fragment, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiAward, FiCheck, FiChevronDown, FiClipboard, FiFileText, FiVideo } from "react-icons/fi";
//#region src/pages/doctors/DoctorAppointments.jsx
var STATUS_META = {
	assigned: {
		label: "Assigned",
		icon: "A",
		color: "teal"
	},
	pending: {
		label: "Pending",
		icon: "⏳",
		color: "amber"
	},
	confirmed: {
		label: "Confirmed",
		icon: "✓",
		color: "teal"
	},
	cancelled: {
		label: "Cancelled",
		icon: "✕",
		color: "red"
	},
	complete: {
		label: "Complete",
		icon: "C",
		color: "slate"
	},
	completed: {
		label: "Complete",
		icon: "C",
		color: "slate"
	}
};
function formatDate(dateStr) {
	if (!dateStr) return "—";
	const d = new Date(dateStr);
	if (isNaN(d)) return dateStr;
	return d.toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function getGreeting() {
	const h = (/* @__PURE__ */ new Date()).getHours();
	if (h < 12) return "Good morning";
	if (h < 17) return "Good afternoon";
	return "Good evening";
}
function DoctorAppointments() {
	const { doctor } = useDoctorAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const doctorName = doctor?.name || "Doctor";
	const [appointments, setAppointments] = useState([]);
	const [loading, setLoading] = useState(true);
	const [filter, setFilter] = useState("all");
	const [selectedId, setSelectedId] = useState(null);
	const [focusedId, setFocusedId] = useState("");
	const [confirmingId, setConfirmingId] = useState(null);
	const [completingId, setCompletingId] = useState(null);
	const [toast, setToast] = useState(null);
	const [completeConfirmId, setCompleteConfirmId] = useState(null);
	const [certAppt, setCertAppt] = useState(null);
	const [visitStates, setVisitStates] = useState({});
	const completeDialogRef = useRef(null);
	useModalA11y(completeDialogRef, !!completeConfirmId, () => setCompleteConfirmId(null));
	const showToast = (msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	const viewCertificate = async (appt) => {
		const patientId = appt.patientId?._id;
		if (!patientId) return;
		try {
			const res = await api.get(`/api/medical/patients/${patientId}/history`);
			const certs = (res.data.certificates || []).filter((c) => (c.appointmentId?._id || c.appointmentId) === appt._id);
			if (certs.length === 0) {
				showToast("No certificate has been issued for this appointment yet.", false);
				return;
			}
			navigate(`/doctor-dashboard/patients/${patientId}/certificates/${certs[0]._id}`, { state: {
				cert: certs[0],
				patient: appt.patientId,
				doctorEnrollment: res.data.doctorEnrollment
			} });
		} catch {
			showToast("Could not load the certificate.", false);
		}
	};
	useEffect(() => {
		api.get("/api/appointments/doctor").then((res) => setAppointments(res.data)).catch((err) => console.error("Failed to load appointments", err)).finally(() => setLoading(false));
	}, []);
	useEffect(() => {
		api.get("/api/consultation-reports/doctor/states", { authRole: "doctor" }).then((res) => setVisitStates(res.data?.states || {})).catch(() => {});
	}, []);
	const openVisitNote = (appt) => {
		const info = visitStates[appt._id];
		navigate(info?.state === "signed" && info.reportId ? `/doctor-dashboard/visit-notes/report/${info.reportId}` : `/doctor-dashboard/visit-notes/${appt._id}`);
	};
	useEffect(() => {
		const activityId = new URLSearchParams(location.search).get("activityId");
		if (!activityId || appointments.length === 0) {
			setFocusedId("");
			return;
		}
		if (!appointments.find((a) => a._id === activityId)) {
			setFocusedId("");
			return;
		}
		setFocusedId(activityId);
		setSelectedId(activityId);
		setFilter("all");
		setTimeout(() => {
			document.getElementById(`appt-row-${activityId}`)?.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
		}, 60);
	}, [appointments, location.search]);
	const confirmAppointment = async (id) => {
		setConfirmingId(id);
		try {
			await api.put(`/api/appointments/${id}/confirm`, {});
			setAppointments((prev) => prev.map((a) => a._id === id ? {
				...a,
				status: "confirmed",
				sessionStarted: true
			} : a));
		} catch {
			showToast("Could not confirm appointment.", false);
		} finally {
			setConfirmingId(null);
		}
	};
	const completeAppointment = async (id) => {
		setCompleteConfirmId(null);
		setCompletingId(id);
		try {
			await api.put(`/api/appointments/${id}/complete`, {});
			setAppointments((prev) => prev.map((a) => a._id === id ? {
				...a,
				status: "complete"
			} : a));
			showToast("Consultation marked as completed.");
			navigate("/doctor-dashboard/patients");
		} catch {
			showToast("Could not complete appointment.", false);
		} finally {
			setCompletingId(null);
		}
	};
	const counts = {
		all: appointments.length,
		assigned: appointments.filter((a) => a.status === "assigned").length,
		pending: appointments.filter((a) => a.status === "pending").length,
		confirmed: appointments.filter((a) => a.status === "confirmed").length,
		complete: appointments.filter((a) => ["complete", "completed"].includes(a.status)).length
	};
	const filtered = filter === "all" ? appointments : appointments.filter((a) => filter === "complete" ? ["complete", "completed"].includes(a.status) : a.status === filter);
	return /* @__PURE__ */ jsxs("div", {
		className: "da-root",
		children: [
			toast && /* @__PURE__ */ jsxs("div", {
				style: {
					position: "fixed",
					top: 20,
					right: 20,
					zIndex: 9999,
					background: toast.ok ? "#f0fdf4" : "#fef2f2",
					border: `1px solid ${toast.ok ? "#86efac" : "#fca5a5"}`,
					color: toast.ok ? "#15803d" : "#dc2626",
					borderRadius: 10,
					padding: "12px 18px",
					fontSize: 13,
					fontWeight: 600,
					boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
					display: "flex",
					alignItems: "center",
					gap: 8,
					animation: "adp-fadein 0.2s ease"
				},
				children: [
					toast.ok ? "✓" : "!",
					" ",
					toast.msg
				]
			}),
			certAppt && /* @__PURE__ */ jsx(CertificateModal, {
				patient: certAppt.patientId,
				appointments: [certAppt],
				onClose: () => setCertAppt(null),
				onSaved: () => {
					setCertAppt(null);
					showToast("Medical certificate issued.");
				}
			}),
			completeConfirmId && /* @__PURE__ */ jsx("div", {
				style: {
					position: "fixed",
					inset: 0,
					zIndex: 9998,
					background: "rgba(0,0,0,0.35)",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: 16
				},
				onClick: () => setCompleteConfirmId(null),
				children: /* @__PURE__ */ jsxs("div", {
					ref: completeDialogRef,
					role: "alertdialog",
					"aria-modal": "true",
					"aria-label": "Mark as completed",
					style: {
						background: "#fff",
						borderRadius: 14,
						padding: "28px 32px",
						maxWidth: 400,
						width: "100%",
						textAlign: "center",
						boxShadow: "0 20px 60px rgba(0,0,0,0.2)"
					},
					onClick: (e) => e.stopPropagation(),
					children: [
						/* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 36,
								marginBottom: 12
							},
							children: "✓"
						}),
						/* @__PURE__ */ jsx("h3", {
							style: {
								margin: "0 0 8px",
								fontSize: 17,
								color: "#111827"
							},
							children: "Mark as Completed?"
						}),
						/* @__PURE__ */ jsx("p", {
							style: {
								margin: "0 0 24px",
								fontSize: 14,
								color: "#6b7280"
							},
							children: "This will mark the consultation as completed. This action cannot be undone."
						}),
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 10,
								justifyContent: "center"
							},
							children: [/* @__PURE__ */ jsx("button", {
								onClick: () => setCompleteConfirmId(null),
								style: {
									padding: "9px 20px",
									borderRadius: 8,
									border: "1.5px solid #d1d5db",
									background: "#fff",
									color: "#374151",
									fontSize: 13,
									fontWeight: 600,
									cursor: "pointer"
								},
								children: "Cancel"
							}), /* @__PURE__ */ jsx("button", {
								onClick: () => completeAppointment(completeConfirmId),
								style: {
									padding: "9px 22px",
									borderRadius: 8,
									border: "none",
									background: "#059669",
									color: "#fff",
									fontSize: 13,
									fontWeight: 700,
									cursor: "pointer"
								},
								children: "Yes, Complete"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("header", {
				className: "da-header",
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "da-eyebrow",
						children: "Humancare"
					}),
					/* @__PURE__ */ jsxs("h1", {
						className: "da-greeting",
						children: [
							getGreeting(),
							", ",
							doctorName,
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "da-wave",
								children: "👋"
							})
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "da-sub",
						children: "Manage your patient appointments"
					})
				] })
			}),
			/* @__PURE__ */ jsx("div", {
				className: "da-stats",
				children: [
					{
						key: "assigned",
						label: "Assigned",
						dot: "teal"
					},
					{
						key: "pending",
						label: "Pending",
						dot: "amber"
					},
					{
						key: "confirmed",
						label: "Confirmed",
						dot: "teal"
					},
					{
						key: "complete",
						label: "Complete",
						dot: "green"
					},
					{
						key: "all",
						label: "Total",
						dot: "purple"
					}
				].map(({ key, label, dot }, i) => /* @__PURE__ */ jsxs("div", {
					role: "button",
					tabIndex: 0,
					onKeyDown: (e) => {
						if (e.target !== e.currentTarget) return;
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							(() => setFilter(key))(e);
						}
					},
					className: `da-stat ${filter === key ? "da-stat--active" : ""}`,
					style: { animationDelay: `${i * .07}s` },
					onClick: () => setFilter(key),
					children: [/* @__PURE__ */ jsx("span", { className: `da-dot da-dot--${dot}` }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
						className: "da-stat-num",
						children: counts[key] ?? 0
					}), /* @__PURE__ */ jsx("div", {
						className: "da-stat-label",
						children: label
					})] })]
				}, key))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "da-panel",
				children: [/* @__PURE__ */ jsx("div", {
					className: "da-panel-top",
					children: /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("h2", {
						className: "da-panel-title",
						children: "Appointments"
					}) })
				}), loading ? /* @__PURE__ */ jsx("p", { children: "Loading..." }) : /* @__PURE__ */ jsx("div", {
					className: "da-table-wrap",
					children: /* @__PURE__ */ jsxs("table", {
						className: "da-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Patient" }),
							/* @__PURE__ */ jsx("th", { children: "Date" }),
							/* @__PURE__ */ jsx("th", { children: "Time" }),
							/* @__PURE__ */ jsx("th", { children: "Problem" }),
							/* @__PURE__ */ jsx("th", { children: "Status" }),
							/* @__PURE__ */ jsx("th", { children: "Actions" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: filtered.map((appt, idx) => {
							const meta = STATUS_META[appt.status] || {
								label: appt.status,
								color: "slate",
								icon: "•"
							};
							const isOpen = selectedId === appt._id;
							const actionNodes = [
								["assigned", "pending"].includes(appt.status) && /* @__PURE__ */ jsx("button", {
									className: "da-btn da-btn--confirm",
									onClick: (e) => {
										e.stopPropagation();
										confirmAppointment(appt._id);
									},
									disabled: confirmingId === appt._id,
									children: confirmingId === appt._id ? /* @__PURE__ */ jsx("span", { className: "da-spinner" }) : "Confirm"
								}, "confirm"),
								appt.status === "confirmed" && /* @__PURE__ */ jsxs(Link, {
									className: "da-btn da-btn--join",
									to: `/video-call/${appt._id}`,
									state: { role: "doctor" },
									onClick: (e) => e.stopPropagation(),
									children: [/* @__PURE__ */ jsx(FiVideo, { "aria-hidden": "true" }), "Join"]
								}, "join"),
								appt.status === "confirmed" && /* @__PURE__ */ jsx("button", {
									className: "da-btn da-btn--complete",
									onClick: (e) => {
										e.stopPropagation();
										setCompleteConfirmId(appt._id);
									},
									disabled: completingId === appt._id,
									children: completingId === appt._id ? /* @__PURE__ */ jsx("span", { className: "da-spinner" }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(FiCheck, { "aria-hidden": "true" }), "Complete"] })
								}, "complete"),
								["assigned", "confirmed"].includes(appt.status) && /* @__PURE__ */ jsxs(Link, {
									className: "da-btn da-btn--rx",
									to: `/doctor-dashboard/appointments/${appt._id}/prescription`,
									onClick: (e) => e.stopPropagation(),
									children: [/* @__PURE__ */ jsx(FiFileText, { "aria-hidden": "true" }), "Prescription"]
								}, "rx"),
								["assigned", "confirmed"].includes(appt.status) && /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "da-btn da-btn--rx",
									onClick: (e) => {
										e.stopPropagation();
										setCertAppt(appt);
									},
									children: [/* @__PURE__ */ jsx(FiAward, { "aria-hidden": "true" }), "Certificate"]
								}, "cert"),
								["complete", "completed"].includes(appt.status) && /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "da-btn da-btn--rx",
									onClick: (e) => {
										e.stopPropagation();
										openVisitNote(appt);
									},
									children: [
										/* @__PURE__ */ jsx(FiClipboard, { "aria-hidden": "true" }),
										"Visit Note",
										visitStates[appt._id] && /* @__PURE__ */ jsx("span", {
											className: `da-vn-state da-vn-state--${visitStates[appt._id].state}`,
											children: visitStates[appt._id].state === "signed" ? "Signed" : "Draft"
										})
									]
								}, "visit-note"),
								[
									"assigned",
									"confirmed",
									"complete",
									"completed"
								].includes(appt.status) && /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "da-btn da-btn--rx",
									onClick: (e) => {
										e.stopPropagation();
										viewCertificate(appt);
									},
									children: [/* @__PURE__ */ jsx(FiAward, { "aria-hidden": "true" }), "View Cert"]
								}, "view-cert")
							].filter(Boolean);
							return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("tr", {
								id: `appt-row-${appt._id}`,
								className: `da-row ${isOpen ? "da-row--open" : ""} ${focusedId === appt._id ? "da-row--focused" : ""}`,
								style: { animationDelay: `${idx * .04}s` },
								children: [
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
										className: "da-patient",
										children: [/* @__PURE__ */ jsx("div", {
											className: "da-avatar",
											children: (appt.patientId?.name || "?").charAt(0).toUpperCase()
										}), /* @__PURE__ */ jsx("span", {
											className: "da-patient-name",
											children: appt.patientId?.name || "Unknown"
										})]
									}) }),
									/* @__PURE__ */ jsxs("td", {
										className: "da-mono",
										children: [
											formatDate(appt.date),
											appt.time && /* @__PURE__ */ jsx("span", {
												className: "da-time-inline",
												children: appt.time
											}),
											appt.reschedule?.previousDate && /* @__PURE__ */ jsx("span", {
												className: "da-was",
												title: "Date before the admin rescheduled it",
												children: formatDate(appt.reschedule.previousDate)
											})
										]
									}),
									/* @__PURE__ */ jsxs("td", {
										className: "da-mono",
										children: [appt.time || "—", appt.reschedule?.previousTime && /* @__PURE__ */ jsx("span", {
											className: "da-was",
											title: "Time before the admin rescheduled it",
											children: appt.reschedule.previousTime
										})]
									}),
									/* @__PURE__ */ jsx("td", {
										className: "da-problem",
										children: appt.problem || "—"
									}),
									/* @__PURE__ */ jsxs("td", { children: [
										/* @__PURE__ */ jsxs("span", {
											className: `da-badge da-badge--${meta.color}`,
											children: [
												meta.icon,
												" ",
												meta.label
											]
										}),
										appt.status === "confirmed" && appt.reopenedByAdmin && /* @__PURE__ */ jsx("span", {
											className: "da-reopened-note",
											children: "Reopened by admin"
										}),
										appt.reschedule && /* @__PURE__ */ jsx("span", {
											className: "da-rescheduled-note",
											title: `Originally booked for ${formatDate(appt.reschedule.originalDate)}${appt.reschedule.originalTime ? `, ${appt.reschedule.originalTime}` : ""}`,
											children: "Rescheduled by admin"
										})
									] }),
									/* @__PURE__ */ jsx("td", {
										onClick: (e) => e.stopPropagation(),
										children: /* @__PURE__ */ jsxs("div", {
											className: "da-action-group",
											children: [actionNodes.length > 0 && /* @__PURE__ */ jsx("div", {
												className: "da-action-buttons",
												children: actionNodes
											}), /* @__PURE__ */ jsx("button", {
												type: "button",
												className: `da-btn da-btn--ghost da-expand-btn ${isOpen ? "da-btn--ghost-on" : ""}`,
												onClick: (e) => {
													e.stopPropagation();
													setSelectedId(isOpen ? null : appt._id);
												},
												"aria-label": isOpen ? "Hide appointment details" : "Show appointment details",
												"aria-expanded": isOpen,
												children: /* @__PURE__ */ jsx(FiChevronDown, {
													size: 14,
													"aria-hidden": "true",
													style: {
														transform: isOpen ? "rotate(180deg)" : "none",
														transition: "transform 0.22s"
													}
												})
											})]
										})
									})
								]
							}), isOpen && /* @__PURE__ */ jsx("tr", {
								className: "da-expand-row",
								children: /* @__PURE__ */ jsx("td", {
									colSpan: 6,
									children: /* @__PURE__ */ jsxs("div", {
										className: "da-expand",
										children: [/* @__PURE__ */ jsxs("div", {
											className: "da-expand-grid",
											children: [
												/* @__PURE__ */ jsxs("div", {
													className: "da-exp-item",
													children: [/* @__PURE__ */ jsx("span", {
														className: "da-exp-label",
														children: "Patient"
													}), /* @__PURE__ */ jsx("span", {
														className: "da-exp-value",
														children: appt.patientId?.name || "—"
													})]
												}),
												appt.reschedule && /* @__PURE__ */ jsxs("div", {
													className: "da-exp-item da-exp-item--full",
													children: [/* @__PURE__ */ jsx("span", {
														className: "da-exp-label",
														children: "Rescheduled by admin"
													}), /* @__PURE__ */ jsxs("span", {
														className: "da-exp-value",
														children: [
															"Originally ",
															formatDate(appt.reschedule.originalDate),
															appt.reschedule.originalTime ? `, ${appt.reschedule.originalTime}` : "",
															appt.reschedule.count > 1 ? ` · moved ${appt.reschedule.count} times` : ""
														]
													})]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "da-exp-item da-exp-item--full",
													children: [/* @__PURE__ */ jsx("span", {
														className: "da-exp-label",
														children: "Problem"
													}), /* @__PURE__ */ jsx("span", {
														className: "da-exp-value",
														children: appt.problem || "—"
													})]
												})
											]
										}), /* @__PURE__ */ jsxs("div", {
											className: "da-reports",
											children: [/* @__PURE__ */ jsx("p", {
												className: "da-reports-label",
												children: "Medical Reports"
											}), appt.medicalReports?.length > 0 ? /* @__PURE__ */ jsx("div", {
												className: "da-reports-list",
												children: appt.medicalReports.map((r, i) => /* @__PURE__ */ jsxs("a", {
													href: r.url,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "da-report-chip",
													title: r.name,
													children: [
														/* @__PURE__ */ jsx("span", { children: r.type?.includes("pdf") ? "📄" : r.type?.startsWith("image/") ? "🖼️" : "📎" }),
														/* @__PURE__ */ jsx("span", {
															className: "da-report-chip-name",
															children: r.name
														}),
														/* @__PURE__ */ jsx("span", {
															className: "da-report-chip-arrow",
															children: "↗"
														})
													]
												}, i))
											}) : /* @__PURE__ */ jsx("p", {
												className: "da-no-reports",
												children: "No medical reports attached"
											})]
										})]
									})
								})
							})] }, appt._id);
						}) })]
					})
				})]
			})
		]
	});
}
//#endregion
export { DoctorAppointments as default };
