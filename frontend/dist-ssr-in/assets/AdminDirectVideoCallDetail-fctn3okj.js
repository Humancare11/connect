import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import socket, { setSocketAuthRole } from "./socket-X6-5neJ-.js";
/* empty css                                      */
import { a as formatDate, i as ProblemsCard, n as LiveCard, o as roleLabel, r as ParticipantsCard, t as TimelineCard } from "./TimelineCard-B2TeCK6p.js";
import { Link, useParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminDirectVideoCallDetail.jsx
var DIRECT_PARTICIPANT_COLUMNS = [
	{
		header: "Role",
		render: (p) => roleLabel(p.role)
	},
	{
		header: "Device",
		render: (p) => [
			p.device,
			p.browser,
			p.os
		].filter(Boolean).join(", ") || "-"
	},
	{
		header: "Joined",
		render: (p) => formatDate(p.joinedAt)
	},
	{
		header: "Last seen",
		render: (p) => formatDate(p.lastSeenAt)
	},
	{
		header: "Connection",
		render: (p) => p.connectionState
	},
	{
		header: "Mic",
		render: (p) => p.isMicOff === null ? "-" : p.isMicOff ? "Off" : "On"
	},
	{
		header: "Camera",
		render: (p) => p.isCamOff === null ? "-" : p.isCamOff ? "Off" : "On"
	},
	{
		header: "IP (masked)",
		render: (p) => p.maskedIp || "-"
	}
];
function AdminDirectVideoCallDetail() {
	const { roomId } = useParams();
	const { admin } = useAdmin();
	const isSuperAdmin = admin?.role === "superadmin";
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [actionBusy, setActionBusy] = useState("");
	const [actionNotice, setActionNotice] = useState("");
	const [confirmForceEnd, setConfirmForceEnd] = useState(false);
	const [liveOpen, setLiveOpen] = useState(false);
	const [liveSamples, setLiveSamples] = useState({});
	const liveOpenRef = useRef(false);
	const handleLiveSample = useCallback((sample) => {
		if (!sample?.guestId) return;
		setLiveSamples((prev) => ({
			...prev,
			[sample.guestId]: {
				...sample,
				at: Date.now()
			}
		}));
	}, []);
	const stopWatching = useCallback(() => {
		if (!liveOpenRef.current) return;
		liveOpenRef.current = false;
		setLiveOpen(false);
		socket.emit("admin-unwatch-direct-room", { roomId });
		socket.off("direct-call-stats", handleLiveSample);
	}, [roomId, handleLiveSample]);
	const startWatching = useCallback(async (isCancelled = () => false) => {
		await api.post("/api/auth/refresh", null, {
			authRole: "admin",
			skipAuthRefresh: true
		}).catch(() => {});
		if (isCancelled()) return;
		setSocketAuthRole("admin");
		if (socket.connected) socket.disconnect();
		socket.connect();
		liveOpenRef.current = true;
		setLiveOpen(true);
		setLiveSamples({});
		socket.on("direct-call-stats", handleLiveSample);
		socket.emit("admin-watch-direct-room", { roomId });
	}, [roomId, handleLiveSample]);
	useEffect(() => {
		let cancelled = false;
		startWatching(() => cancelled);
		return () => {
			cancelled = true;
			stopWatching();
		};
	}, [roomId]);
	const fetchReport = () => {
		setLoading(true);
		setError("");
		api.get(`/api/direct-video-room/${roomId}/events`).then((res) => setData(res.data)).catch((err) => {
			const status = err.response?.status;
			if (status === 404) setError("This call could not be found. It may have been removed.");
			else if (status === 401 || status === 403) setError("You don't have access to this call's report.");
			else setError("Failed to load this call's report.");
		}).finally(() => setLoading(false));
	};
	useEffect(() => {
		fetchReport();
	}, [roomId]);
	const runAction = async (action, endpoint, body) => {
		setActionBusy(action);
		setActionNotice("");
		try {
			setActionNotice((await api.post(`/api/direct-video-room/${roomId}/${endpoint}`, body || {})).data?.msg || "Done.");
			fetchReport();
		} catch (err) {
			setActionNotice(err.response?.data?.msg || "Action failed.");
		} finally {
			setActionBusy("");
			setConfirmForceEnd(false);
		}
	};
	const deleteTimeline = async () => {
		setActionBusy("deleteTimeline");
		setActionNotice("");
		try {
			setActionNotice((await api.delete(`/api/direct-video-room/${roomId}/events`)).data?.msg || "Timeline deleted.");
			fetchReport();
		} catch (err) {
			setActionNotice(err.response?.data?.msg || "Failed to delete the timeline.");
		} finally {
			setActionBusy("");
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dvc-page dvc-empty",
		children: "Loading call report…"
	});
	if (error || !data || !data.room) return /* @__PURE__ */ jsxs("div", {
		className: "dvc-page",
		children: [/* @__PURE__ */ jsx("div", {
			className: "dvc-error",
			children: error || "Not found."
		}), /* @__PURE__ */ jsx(Link, {
			to: "/admin-dashboard/direct-video-consultation",
			className: "dvc-secondary",
			children: "← Back to Direct Video Consultation"
		})]
	});
	const { room } = data;
	const participants = data.participants || [];
	const timeline = data.timeline || [];
	const problems = data.problems || [];
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-header",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("p", {
						className: "dvc-eyebrow",
						children: "Admin Dashboard"
					}),
					/* @__PURE__ */ jsx("h1", { children: "Call Report" }),
					/* @__PURE__ */ jsxs("p", { children: [
						room.doctorName ? `Dr. ${room.doctorName}` : "No doctor assigned",
						" · Created",
						" ",
						formatDate(room.createdAt),
						" · Expires ",
						formatDate(room.expiresAt)
					] })
				] }), /* @__PURE__ */ jsx(Link, {
					to: "/admin-dashboard/direct-video-consultation",
					className: "dvc-secondary",
					children: "← Back to Direct Video Consultation"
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
					/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 10,
							flexWrap: "wrap"
						},
						children: [
							/* @__PURE__ */ jsx("button", {
								className: "dvc-secondary",
								type: "button",
								disabled: !!actionBusy,
								onClick: () => runAction("extend", "extend", { extraHours: 24 }),
								children: actionBusy === "extend" ? "Extending…" : "Extend Link (+24h)"
							}),
							/* @__PURE__ */ jsx("button", {
								className: "dvc-secondary",
								type: "button",
								disabled: !!actionBusy,
								onClick: () => runAction("clear", "clear-stuck-seats"),
								children: actionBusy === "clear" ? "Clearing…" : "Clear Stuck Seats"
							}),
							!confirmForceEnd ? /* @__PURE__ */ jsx("button", {
								className: "dvc-link-btn",
								type: "button",
								disabled: !!actionBusy,
								onClick: () => setConfirmForceEnd(true),
								style: {
									borderColor: "#fecaca",
									background: "#fee2e2",
									color: "#991b1b"
								},
								children: "Force End Call"
							}) : /* @__PURE__ */ jsxs("span", {
								style: {
									display: "flex",
									gap: 8,
									alignItems: "center"
								},
								children: [
									/* @__PURE__ */ jsx("span", {
										style: {
											fontSize: 13,
											fontWeight: 700,
											color: "#991b1b"
										},
										children: "This disconnects an active call. Are you sure?"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "dvc-link-btn",
										type: "button",
										disabled: !!actionBusy,
										onClick: () => runAction("forceEnd", "force-end"),
										style: {
											borderColor: "#fecaca",
											background: "#fee2e2",
											color: "#991b1b"
										},
										children: actionBusy === "forceEnd" ? "Ending…" : "Yes, end it"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "dvc-link-btn",
										type: "button",
										onClick: () => setConfirmForceEnd(false),
										children: "Cancel"
									})
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx(ParticipantsCard, {
				participants,
				rowKey: (p) => p.guestId,
				emptyText: "Nobody has joined this room yet.",
				columns: DIRECT_PARTICIPANT_COLUMNS
			}),
			/* @__PURE__ */ jsx(LiveCard, {
				liveOpen,
				participants,
				liveSamples,
				participantKey: (p) => p.guestId
			}),
			/* @__PURE__ */ jsx(TimelineCard, {
				timeline,
				isSuperAdmin,
				actionBusy,
				onDelete: deleteTimeline
			})
		]
	});
}
//#endregion
export { AdminDirectVideoCallDetail as default };
