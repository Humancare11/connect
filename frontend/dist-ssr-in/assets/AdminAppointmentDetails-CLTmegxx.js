import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin, f as useConfirm, p as useToast } from "../entry-server.js";
import { L as getBookingRow, p as canReschedule } from "./bookingFormat-DxYm0ffm.js";
import { a as useBookingActions, n as RescheduleHistory, t as BookingActionModals } from "./AdminAppointments-eh-exfn8.js";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/components/AdminAppointmentStatusActions.jsx
var normalize = (status) => String(status || "").toLowerCase();
var isComplete = (status) => ["complete", "completed"].includes(normalize(status));
var canComplete = (status) => ["assigned", "confirmed"].includes(normalize(status));
var COPY = {
	complete: {
		path: "admin-complete",
		button: "Mark as Complete",
		question: "Mark this appointment as complete? The patient will be notified.",
		yes: "Yes, complete",
		done: "Appointment marked as complete.",
		next: "complete"
	},
	reopen: {
		path: "reopen",
		button: "Reopen Appointment",
		question: "Reopen this appointment? It returns to Confirmed and the patient and doctor will be notified. Existing prescriptions are kept.",
		yes: "Yes, reopen",
		done: "Appointment reopened.",
		next: "confirmed"
	}
};
function AdminAppointmentStatusActions({ appointmentId, status, onChanged }) {
	const [pending, setPending] = useState(null);
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState(null);
	const action = isComplete(status) ? "reopen" : canComplete(status) ? "complete" : null;
	if (!action && !result) return null;
	const run = async (name) => {
		const copy = COPY[name];
		setBusy(true);
		setResult(null);
		try {
			await api.put(`/api/appointments/${appointmentId}/${copy.path}`, {});
			setPending(null);
			setResult({
				ok: true,
				text: copy.done
			});
			onChanged?.(copy.next);
		} catch (err) {
			setPending(null);
			setResult({
				ok: false,
				text: err.response?.data?.msg || "Could not update the appointment."
			});
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		action && !pending && /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "adp-alt-btn",
			onClick: () => setPending(action),
			children: COPY[action].button
		}),
		pending && /* @__PURE__ */ jsxs("span", {
			role: "alertdialog",
			style: {
				display: "inline-flex",
				gap: 8,
				alignItems: "center",
				flexWrap: "wrap"
			},
			children: [
				/* @__PURE__ */ jsx("span", {
					style: {
						maxWidth: 340,
						fontSize: 13
					},
					children: COPY[pending].question
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-alt-btn",
					disabled: busy,
					onClick: () => run(pending),
					children: busy ? "Working…" : COPY[pending].yes
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-back-button",
					disabled: busy,
					onClick: () => setPending(null),
					children: "Cancel"
				})
			]
		}),
		result && /* @__PURE__ */ jsx("span", {
			role: "status",
			style: {
				fontSize: 13,
				color: result.ok ? "#15803d" : "#b91c1c"
			},
			children: result.text
		})
	] });
}
//#endregion
//#region src/pages/admin/AdminAppointmentDetails.jsx
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
function formatMoney(value, currency = "usd") {
	const amount = Number(value);
	if (!Number.isFinite(amount) || amount <= 0) return "-";
	const code = String(currency || "usd").toUpperCase();
	const shown = [
		"USD",
		"EUR",
		"GBP",
		"INR"
	].includes(code) ? code : "USD";
	return new Intl.NumberFormat(shown === "INR" ? "en-IN" : "en-US", {
		style: "currency",
		currency: shown,
		maximumFractionDigits: 0
	}).format(amount);
}
function formatBytes(value) {
	const size = Number(value);
	if (!Number.isFinite(size) || size <= 0) return "";
	if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
function getLocalTimezone() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}
function legacyAppointmentInstant(appointment) {
	if (!appointment?.date || !appointment?.time) return null;
	const match = String(appointment.time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
	if (!match) return null;
	let hours = Number(match[1]);
	const minutes = Number(match[2]);
	const meridiem = match[3]?.toUpperCase();
	if (meridiem === "PM" && hours !== 12) hours += 12;
	if (meridiem === "AM" && hours === 12) hours = 0;
	const date = /* @__PURE__ */ new Date(`${appointment.date}T00:00:00.000Z`);
	if (Number.isNaN(date.getTime())) return null;
	date.setUTCHours(hours, minutes, 0, 0);
	return date;
}
function appointmentInstant(appointment) {
	const utc = appointment?.appointmentDateTimeUtc ? new Date(appointment.appointmentDateTimeUtc) : null;
	if (utc && !Number.isNaN(utc.getTime())) return utc;
	return legacyAppointmentInstant(appointment);
}
function formatInTimezone(date, timezone) {
	if (!date) return "-";
	const options = {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hour12: true,
		timeZone: timezone || "UTC",
		timeZoneName: "short"
	};
	try {
		return new Intl.DateTimeFormat("en-IN", options).format(date);
	} catch {
		return new Intl.DateTimeFormat("en-IN", {
			...options,
			timeZone: "UTC"
		}).format(date);
	}
}
function InfoTile({ label, value }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-info-tile",
		children: [/* @__PURE__ */ jsx("span", { children: label }), /* @__PURE__ */ jsx("strong", { children: value || "-" })]
	});
}
function formatPatientId(value) {
	if (value === void 0 || value === null || value === "") return "";
	const numeric = Number(value);
	if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) return String(numeric).padStart(5, "0");
	return String(value);
}
var FLOW = [
	{
		key: "upcoming",
		label: "Upcoming"
	},
	{
		key: "assigned",
		label: "Assigned"
	},
	{
		key: "pending",
		label: "Pending"
	},
	{
		key: "confirmed",
		label: "Confirmed"
	},
	{
		key: "complete",
		label: "Complete"
	}
];
function canonicalStatus(status) {
	if (status === "requested") return "upcoming";
	if (status === "completed") return "complete";
	return status || "upcoming";
}
function statusLabel(status) {
	const key = canonicalStatus(status);
	return FLOW.find((item) => item.key === key)?.label || status || "-";
}
function Section({ title, children }) {
	return /* @__PURE__ */ jsxs("section", {
		className: "adp-detail-section",
		children: [/* @__PURE__ */ jsx("h2", { children: title }), children]
	});
}
function AdminAppointmentDetails() {
	const { id } = useParams();
	const [appointment, setAppointment] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const { admin } = useAdmin();
	const confirm = useConfirm();
	const toast = useToast();
	const navigate = useNavigate();
	const [deleting, setDeleting] = useState(false);
	const [row, setRow] = useState(null);
	const [tick, setTick] = useState(0);
	const actions = useBookingActions({ reload: () => setTick((n) => n + 1) });
	useEffect(() => {
		let alive = true;
		async function loadAppointment() {
			if (tick === 0) setLoading(true);
			setError("");
			try {
				const [res, rowRes] = await Promise.all([api.get(`/api/appointments/${id}`), getBookingRow(id).catch(() => null)]);
				if (alive) {
					setAppointment(res.data);
					setRow(rowRes?.data?.booking || null);
				}
			} catch (err) {
				console.error("Failed to load appointment", err);
				if (alive) setError(err.response?.data?.msg || "Failed to load appointment.");
			} finally {
				if (alive) setLoading(false);
			}
		}
		loadAppointment();
		return () => {
			alive = false;
		};
	}, [id, tick]);
	const deleteBooking = async () => {
		if (!await confirm({
			title: "Delete this consultation?",
			message: "It is removed for good. Nothing is refunded and nobody is notified. To keep a record, cancel it from the Appointments list instead.",
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setDeleting(true);
		try {
			await api.delete(`/api/admin/bookings/${id}`);
			toast.success("Consultation deleted.");
			navigate("/admin-dashboard/appointments?tab=all", { replace: true });
		} catch (err) {
			toast.error(err.response?.data?.msg || "Could not delete the consultation.");
			setDeleting(false);
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "adp-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "adp-loading",
			children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading appointment..." })]
		})
	});
	if (error || !appointment) return /* @__PURE__ */ jsx("div", {
		className: "adp-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "adp-empty",
			children: [
				/* @__PURE__ */ jsx("h3", { children: "Appointment unavailable" }),
				/* @__PURE__ */ jsx("p", { children: error || "The appointment could not be found." }),
				/* @__PURE__ */ jsx(Link, {
					className: "adp-view-btn",
					to: "/admin-dashboard/appointments",
					children: "Back to appointments"
				})
			]
		})
	});
	const patientDetails = appointment.patientDetails || {};
	const reports = Array.isArray(appointment.medicalReports) ? appointment.medicalReports : [];
	const currentStatus = canonicalStatus(appointment.status);
	FLOW.findIndex((step) => step.key === currentStatus);
	const instant = appointmentInstant(appointment);
	const patientTimezone = appointment.patientTimezone || "UTC";
	const doctorTimezone = appointment.doctorTimezone || appointment.doctorMeta?.timezone || "UTC";
	const adminTimezone = getLocalTimezone();
	const userId = formatPatientId(appointment.patientId?.patientId) || appointment.patientId?._id || appointment.patientId || "-";
	const doctorId = appointment.doctorId?.doctorId || appointment.doctorId?._id || appointment.doctorId || "-";
	const userLocation = [appointment.patientDetails?.city || appointment.patientId?.city, getCountryName(appointment.patientDetails?.country || appointment.patientId?.country)].filter(Boolean).join(", ");
	const doctorLocation = [appointment.doctorMeta?.city, getCountryName(appointment.doctorMeta?.country)].filter(Boolean).join(", ");
	const doctorPhone = [appointment.doctorMeta?.countryCode, appointment.doctorMeta?.phoneNumber].filter(Boolean).join(" ");
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "adp-detail-hero",
				children: /* @__PURE__ */ jsxs("div", {
					className: "adp-detail-actions",
					children: [
						/* @__PURE__ */ jsx(Link, {
							className: "adp-back-button",
							to: "/admin-dashboard/appointments",
							children: "Back to Appointments"
						}),
						/* @__PURE__ */ jsx(Link, {
							className: "adp-alt-btn",
							to: `/admin-dashboard/appointments/${appointment._id}/call-report`,
							children: "View call report"
						}),
						row && canReschedule(row) && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "adp-alt-btn",
							onClick: () => actions.handlers.reschedule(row),
							children: "Reschedule"
						}),
						admin?.role === "superadmin" && appointment.isCategoryConsultation && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "adp-alt-btn",
							disabled: deleting,
							onClick: deleteBooking,
							children: deleting ? "Deleting..." : "Delete"
						}),
						/* @__PURE__ */ jsx(AdminAppointmentStatusActions, {
							appointmentId: appointment._id,
							status: appointment.status,
							onChanged: (status) => setAppointment((current) => ({
								...current,
								status
							}))
						})
					]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-detail-grid",
				children: [
					/* @__PURE__ */ jsx(Section, {
						title: "Appointment Details",
						children: /* @__PURE__ */ jsxs("div", {
							className: "adp-info-grid",
							children: [
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Patient ID",
									value: userId
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "User Name",
									value: appointment.patientId?.name
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor ID",
									value: doctorId
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Appointment ID",
									value: appointment._id
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Name",
									value: appointment.doctorId?.name || "Unassigned"
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Specialty",
									value: appointment.doctorMeta?.specialty || appointment.specialty
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Patient Problem / Condition",
									value: appointment.problem || appointment.condition
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "User Consultation Date & Time",
									value: formatInTimezone(instant, patientTimezone)
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Consultation Date & Time",
									value: formatInTimezone(instant, doctorTimezone)
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Admin Consultation Date & Time",
									value: formatInTimezone(instant, adminTimezone)
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Status",
									value: statusLabel(appointment.status)
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Consultation Fee",
									value: formatMoney(appointment.consultationPrice || appointment.paymentAmount / 100, appointment.paymentCurrency)
								})
							]
						})
					}),
					/* @__PURE__ */ jsx(Section, {
						title: "User Details",
						children: /* @__PURE__ */ jsxs("div", {
							className: "adp-info-grid",
							children: [
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Gender",
									value: patientDetails.gender || appointment.patientId?.gender
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Date of Birth",
									value: patientDetails.dob || appointment.patientId?.dob
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Location",
									value: userLocation
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "State / Province",
									value: patientDetails.state || appointment.patientId?.state
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Phone Number",
									value: appointment.patientId?.mobile || patientDetails.phone
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Email ID",
									value: appointment.patientId?.email || patientDetails.email
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Timezone",
									value: patientTimezone
								})
							]
						})
					}),
					/* @__PURE__ */ jsx(Section, {
						title: "Doctor Details",
						children: /* @__PURE__ */ jsxs("div", {
							className: "adp-info-grid",
							children: [
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Name",
									value: appointment.doctorId?.name || "Unassigned"
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Specialization",
									value: appointment.doctorMeta?.specialty || appointment.specialty
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Location",
									value: doctorLocation
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Email ID",
									value: appointment.doctorId?.email
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Doctor Phone Number",
									value: doctorPhone
								}),
								/* @__PURE__ */ jsx(InfoTile, {
									label: "Timezone",
									value: doctorTimezone
								})
							]
						})
					}),
					/* @__PURE__ */ jsx(Section, {
						title: `Reschedule history${row?.rescheduleCount ? ` (${row.rescheduleCount})` : ""}`,
						children: /* @__PURE__ */ jsx(RescheduleHistory, {
							id,
							reloadKey: tick
						})
					}),
					/* @__PURE__ */ jsx(Section, {
						title: "Medical Reports",
						children: reports.length === 0 ? /* @__PURE__ */ jsx("p", {
							className: "adp-muted",
							children: "No medical reports attached."
						}) : /* @__PURE__ */ jsx("div", {
							className: "adp-report-grid",
							children: reports.map((report, index) => /* @__PURE__ */ jsxs("a", {
								href: report.url,
								target: "_blank",
								rel: "noopener noreferrer",
								className: "adp-report-card",
								children: [/* @__PURE__ */ jsx("strong", { children: report.name || `Report ${index + 1}` }), /* @__PURE__ */ jsxs("span", { children: [
									report.type || "File",
									" ",
									formatBytes(report.size)
								] })]
							}, `${report.url}-${index}`))
						})
					})
				]
			}),
			/* @__PURE__ */ jsx(BookingActionModals, { actions })
		]
	});
}
//#endregion
export { AdminAppointmentDetails as default };
