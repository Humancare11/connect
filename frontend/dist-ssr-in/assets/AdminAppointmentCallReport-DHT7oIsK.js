import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import socket, { setSocketAuthRole } from "./socket-X6-5neJ-.js";
/* empty css                                      */
import { a as formatDate, i as ProblemsCard, n as LiveCard, o as roleLabel, r as ParticipantsCard, t as TimelineCard } from "./TimelineCard-B2TeCK6p.js";
import { Link, useParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminAppointmentCallReport.jsx
var END_REASON_LABELS = {
	completed: "Appointment marked complete",
	cancelled: "Appointment cancelled",
	participants_left: "Everyone left"
};
var PLATFORM_BADGES = {
	web: "Web",
	android: "App · Android",
	ios: "App · iOS",
	app: "App"
};
var NOT_REPORTED = "not reported";
var relayDetail = (p, value) => value || (p.stats && p.stats.iceType !== "relay" && p.stats.iceType ? "no relay" : NOT_REPORTED);
var PARTICIPANT_COLUMNS = [
	{
		header: "Role",
		render: (p) => roleLabel(p.role)
	},
	{
		header: "Joined from",
		render: (p) => /* @__PURE__ */ jsxs("span", {
			title: p.platformSource ? `How we know: ${p.platformSource}` : void 0,
			children: [
				/* @__PURE__ */ jsx("strong", { children: PLATFORM_BADGES[p.platform] || "Unknown" }),
				/* @__PURE__ */ jsx("br", {}),
				/* @__PURE__ */ jsx("span", {
					style: {
						fontSize: 12,
						color: "#6b7280"
					},
					children: p.joinedFrom
				})
			]
		})
	},
	{
		header: "App version",
		render: (p) => p.platform === "web" ? "-" : p.appVersion || NOT_REPORTED
	},
	{
		header: "First join",
		render: (p) => formatDate(p.firstJoinedAt)
	},
	{
		header: "Last seen",
		render: (p) => formatDate(p.lastSeenAt)
	},
	{
		header: "Left",
		render: (p) => formatDate(p.leftAt)
	},
	{
		header: "Joins",
		render: (p) => p.joins
	},
	{
		header: "Reconnects",
		render: (p) => p.reconnects
	},
	{
		header: "Disconnects",
		render: (p) => p.disconnects
	},
	{
		header: "Connection",
		render: (p) => p.connectionState
	},
	{
		header: "Connection type",
		render: (p) => p.statsReceived ? p.connectionType : /* @__PURE__ */ jsx("span", {
			style: { color: "#9ca3af" },
			children: "No stats received"
		})
	},
	{
		header: "Relay protocol",
		render: (p) => relayDetail(p, p.stats?.relayProtocol?.toUpperCase())
	},
	{
		header: "TURN server",
		render: (p) => relayDetail(p, p.stats?.turnHost)
	},
	{
		header: "Delay (ms) min / avg / max",
		render: (p) => triple(p.stats?.rttMs)
	},
	{
		header: "Packet loss (%) avg / max",
		render: (p) => pair(p.stats?.packetLossPct)
	},
	{
		header: "Jitter (ms) avg / max",
		render: (p) => pair(p.stats?.jitterMs)
	},
	{
		header: "Incoming kbps min / avg / max",
		render: (p) => triple(p.stats?.bitrateKbps)
	},
	{
		header: "Quality",
		render: (p) => p.stats ? QUALITY_LABELS[p.quality] || "-" : "-"
	},
	{
		header: "IP (masked)",
		render: (p) => p.maskedIp || "-"
	}
];
var QUALITY_LABELS = {
	good: "Good",
	weak: "Weak",
	poor: "Poor",
	unknown: "Unknown"
};
var show = (v) => v === null || v === void 0 ? "-" : v;
var triple = (m) => m ? `${show(m.min)} / ${show(m.avg)} / ${show(m.max)}` : "-";
var pair = (m) => m ? `${show(m.avg)} / ${show(m.max)}` : "-";
function connectedLabel(summary) {
	if (!summary.connected) return "No";
	return summary.connectedSource === "client" ? "Yes" : "Yes (inferred: both stayed together)";
}
function AdminAppointmentCallReport() {
	const { id } = useParams();
	const { admin } = useAdmin();
	const isSuperAdmin = admin?.role === "superadmin";
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [actionBusy, setActionBusy] = useState("");
	const [actionNotice, setActionNotice] = useState("");
	const [liveOpen, setLiveOpen] = useState(false);
	const [liveSamples, setLiveSamples] = useState({});
	const liveOpenRef = useRef(false);
	const handleLiveSample = useCallback((sample) => {
		if (!sample?.role) return;
		setLiveSamples((prev) => ({
			...prev,
			[sample.role]: {
				...sample,
				at: Date.now()
			}
		}));
	}, []);
	const stopWatching = useCallback(() => {
		if (!liveOpenRef.current) return;
		liveOpenRef.current = false;
		setLiveOpen(false);
		socket.emit("admin-unwatch-call", { appointmentId: id });
		socket.off("call-live-stats", handleLiveSample);
	}, [id, handleLiveSample]);
	const startWatching = useCallback(async () => {
		await api.post("/api/auth/refresh", null, {
			authRole: "admin",
			skipAuthRefresh: true
		}).catch(() => {});
		setSocketAuthRole("admin");
		if (socket.connected) socket.disconnect();
		socket.connect();
		liveOpenRef.current = true;
		setLiveOpen(true);
		setLiveSamples({});
		socket.on("call-live-stats", handleLiveSample);
		socket.emit("admin-watch-call", { appointmentId: id });
	}, [id, handleLiveSample]);
	useEffect(() => {
		startWatching();
		return () => stopWatching();
	}, [id]);
	const fetchReport = useCallback(() => {
		setLoading(true);
		setError("");
		api.get(`/api/call-reports/${id}`).then((res) => setData(res.data)).catch((err) => setError(err.response?.status === 404 ? "This appointment was not found." : "Failed to load this call's report.")).finally(() => setLoading(false));
	}, [id]);
	useEffect(() => {
		fetchReport();
	}, [fetchReport]);
	const deleteReport = async () => {
		setActionBusy("deleteTimeline");
		setActionNotice("");
		try {
			setActionNotice((await api.delete(`/api/call-reports/${id}`)).data?.msg || "Call report deleted.");
			fetchReport();
		} catch (err) {
			setActionNotice(err.response?.data?.msg || "Failed to delete the call report.");
		} finally {
			setActionBusy("");
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dvc-page dvc-empty",
		children: "Loading call report…"
	});
	if (error || !data) return /* @__PURE__ */ jsx("div", {
		className: "dvc-page dvc-error",
		children: error || "Not found."
	});
	const { appointment, participants, timeline, summary } = data;
	const problems = data.problems || [];
	const isConsultation = appointment.kind === "category_consultation";
	const detailsPath = `/admin-dashboard/appointments/${id}`;
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dvc-header",
			children: [/* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("p", {
					className: "dvc-eyebrow",
					children: "Admin Dashboard"
				}),
				/* @__PURE__ */ jsx("h1", { children: "Call Report" }),
				/* @__PURE__ */ jsxs("p", { children: [
					appointment.patientName || "Patient",
					appointment.doctorName ? ` with Dr. ${appointment.doctorName}` : "",
					" ·",
					" ",
					isConsultation ? "Category consultation" : "Appointment",
					appointment.date ? ` · ${appointment.date}${appointment.time ? ` ${appointment.time}` : ""}` : "",
					appointment.status ? ` · ${appointment.status}` : ""
				] })
			] }), /* @__PURE__ */ jsxs(Link, {
				to: detailsPath,
				className: "dvc-secondary",
				children: ["← Back to ", isConsultation ? "Consultation" : "Appointment"]
			})]
		}), data.empty ? /* @__PURE__ */ jsx("div", {
			className: "dvc-card",
			children: /* @__PURE__ */ jsxs("div", {
				className: "dvc-empty",
				children: [
					"No video call has been recorded for this ",
					isConsultation ? "consultation" : "appointment",
					" yet. A report appears as soon as the doctor or the patient joins the call."
				]
			})
		}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-card",
				children: [/* @__PURE__ */ jsx("div", {
					className: "dvc-form__title",
					children: /* @__PURE__ */ jsx("h2", { children: "Summary" })
				}), /* @__PURE__ */ jsx("div", {
					className: "dvc-table-wrap",
					children: /* @__PURE__ */ jsx("table", {
						className: "dvc-table",
						children: /* @__PURE__ */ jsxs("tbody", { children: [
							/* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Call duration" }),
								/* @__PURE__ */ jsxs("td", { children: [summary.durationLabel || "0s", summary.inProgress ? " (in progress)" : ""] }),
								/* @__PURE__ */ jsx("th", { children: "Connected" }),
								/* @__PURE__ */ jsx("td", { children: connectedLabel(summary) })
							] }),
							/* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Both in the call from" }),
								/* @__PURE__ */ jsx("td", { children: formatDate(summary.bothPresentAt) }),
								/* @__PURE__ */ jsx("th", { children: "Call ended" }),
								/* @__PURE__ */ jsx("td", { children: summary.inProgress ? "-" : formatDate(summary.callEndedAt) })
							] }),
							/* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "How it ended" }),
								/* @__PURE__ */ jsx("td", { children: END_REASON_LABELS[summary.endReason] || (summary.inProgress ? "Still going" : "-") }),
								/* @__PURE__ */ jsx("th", { children: "First activity" }),
								/* @__PURE__ */ jsx("td", { children: formatDate(summary.firstActivityAt) })
							] })
						] })
					})
				})]
			}),
			/* @__PURE__ */ jsx(ProblemsCard, { problems }),
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-card",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "dvc-form__title",
						children: /* @__PURE__ */ jsx("h2", { children: "Admin Actions" })
					}),
					actionNotice && /* @__PURE__ */ jsx("div", {
						className: "dvc-notice",
						style: { marginBottom: 10 },
						children: actionNotice
					}),
					/* @__PURE__ */ jsx("div", {
						style: {
							display: "flex",
							gap: 10,
							flexWrap: "wrap"
						},
						children: /* @__PURE__ */ jsxs(Link, {
							to: detailsPath,
							className: "dvc-secondary",
							children: [
								"View ",
								isConsultation ? "consultation" : "appointment",
								" details"
							]
						})
					})
				]
			}),
			/* @__PURE__ */ jsx(ParticipantsCard, {
				participants,
				rowKey: (p) => p.key,
				emptyText: "Nobody has joined this call yet.",
				columns: PARTICIPANT_COLUMNS
			}),
			/* @__PURE__ */ jsx(LiveCard, {
				liveOpen,
				participants,
				liveSamples,
				participantKey: (p) => p.role,
				showMedia: false,
				renderExtra: (sample) => /* @__PURE__ */ jsxs(Fragment$1, { children: [
					/* @__PURE__ */ jsx("span", { children: sample.iceType ? sample.iceType === "relay" ? "Relay" : "Direct" : "-" }),
					sample.iceType === "relay" && /* @__PURE__ */ jsx("span", { children: sample.relayProtocol ? sample.relayProtocol.toUpperCase() : NOT_REPORTED }),
					/* @__PURE__ */ jsxs("span", { children: ["In: ", typeof sample.bitrateKbps === "number" ? `${sample.bitrateKbps} kbps` : "-"] }),
					/* @__PURE__ */ jsxs("span", { children: ["Out: ", typeof sample.outKbps === "number" ? `${sample.outKbps} kbps` : "-"] }),
					/* @__PURE__ */ jsx("span", { children: sample.resolution || "-" })
				] })
			}),
			/* @__PURE__ */ jsx(TimelineCard, {
				timeline,
				isSuperAdmin,
				actionBusy,
				onDelete: deleteReport,
				deleteLabel: "Delete call report",
				deleteWarning: (count) => `Permanently deletes this whole call report (participants and ${count} event(s)). Are you sure?`
			})
		] })]
	});
}
//#endregion
export { AdminAppointmentCallReport as default };
