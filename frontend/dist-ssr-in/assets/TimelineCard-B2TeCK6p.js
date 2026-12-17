import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/callReport/reportUtils.js
var CONNECTION_STATE_COLORS = {
	connected: "#16a34a",
	connecting: "#d97706",
	new: "#6b7280",
	disconnected: "#dc2626",
	failed: "#dc2626",
	closed: "#6b7280"
};
function formatDate(value) {
	if (!value) return "-";
	return new Date(value).toLocaleString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function roleLabel(role) {
	if (role === "doctor") return "Doctor";
	if (role === "patient") return "Patient";
	if (role === "initiator") return "Host";
	if (role === "guest") return "Guest";
	return "Participant";
}
//#endregion
//#region src/pages/admin/callReport/ProblemsCard.jsx
function ProblemsCard({ problems }) {
	if (!problems || problems.length === 0) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-card dvc-problems",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dvc-form__title",
			children: [/* @__PURE__ */ jsx("h2", { children: "Problems" }), /* @__PURE__ */ jsx("p", { children: "Things that went wrong during this call. Some causes are self-reported by the device right before it disconnects and aren't always caught in time — see each item's reliability note." })]
		}), /* @__PURE__ */ jsx("ul", {
			className: "dvc-problems__list",
			children: problems.map((p, i) => /* @__PURE__ */ jsxs("li", { children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dvc-problems__head",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "dvc-problems__label",
						children: [
							p.who,
							": ",
							p.label
						]
					}), /* @__PURE__ */ jsx("span", {
						className: `dvc-problems__detectable dvc-problems__detectable--${p.detectable}`,
						children: p.detectable === "server" ? "Reliable" : p.detectable === "best-effort" ? "Best-effort" : "Not reliably detectable"
					})]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "dvc-problems__suggestion",
					children: p.suggestion
				}),
				/* @__PURE__ */ jsx("span", {
					className: "dvc-problems__time",
					children: formatDate(p.at)
				})
			] }, i))
		})]
	});
}
//#endregion
//#region src/pages/admin/callReport/ParticipantsCard.jsx
function ParticipantsCard({ participants, columns, rowKey, emptyText }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-card",
		children: [/* @__PURE__ */ jsx("div", {
			className: "dvc-form__title",
			children: /* @__PURE__ */ jsx("h2", { children: "Participants" })
		}), participants.length === 0 ? /* @__PURE__ */ jsx("div", {
			className: "dvc-empty",
			children: emptyText
		}) : /* @__PURE__ */ jsx("div", {
			className: "dvc-table-wrap",
			children: /* @__PURE__ */ jsxs("table", {
				className: "dvc-table",
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: columns.map((c) => /* @__PURE__ */ jsx("th", { children: c.header }, c.header)) }) }), /* @__PURE__ */ jsx("tbody", { children: participants.map((p) => /* @__PURE__ */ jsx("tr", { children: columns.map((c) => /* @__PURE__ */ jsx("td", { children: c.render(p) }, c.header)) }, rowKey(p))) })]
			})
		})]
	});
}
//#endregion
//#region src/pages/admin/callReport/LiveCard.jsx
var isStale = (sample) => Date.now() - sample.at > 6e3;
function LiveCard({ liveOpen, participants, liveSamples, participantKey, showMedia = true, renderExtra }) {
	const active = participants.filter((p) => p.connectionState !== "left");
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-card",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dvc-form__title",
			children: [/* @__PURE__ */ jsx("h2", { children: "Live" }), /* @__PURE__ */ jsx("p", { children: "Technical connection data only — mic/camera on-off, connection state, network quality. Never audio, video, or an audio level. Updates automatically while this page is open, no action needed." })]
		}), !liveOpen ? /* @__PURE__ */ jsx("div", {
			className: "dvc-empty",
			children: "Connecting…"
		}) : active.length === 0 ? /* @__PURE__ */ jsx("div", {
			className: "dvc-empty",
			children: "Waiting for a participant to be in the call…"
		}) : /* @__PURE__ */ jsx("div", {
			style: {
				display: "flex",
				gap: 16,
				flexWrap: "wrap"
			},
			children: active.map((p) => {
				const sample = liveSamples[participantKey(p)];
				const stale = sample && isStale(sample);
				return /* @__PURE__ */ jsxs("div", {
					style: {
						minWidth: 220,
						flex: "1 1 240px",
						border: "1px solid #e5e7eb",
						borderRadius: 12,
						padding: 14,
						opacity: stale ? .5 : 1
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							fontWeight: 700,
							fontSize: 13,
							color: "#0a1f44",
							marginBottom: 8
						},
						children: roleLabel(p.role)
					}), !sample ? /* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 12,
							color: "#9ca3af"
						},
						children: "No samples yet…"
					}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 10,
								fontSize: 12,
								color: "#374151",
								flexWrap: "wrap"
							},
							children: [
								showMedia && /* @__PURE__ */ jsxs("span", { children: ["Mic: ", sample.micOn ? "On" : "Off"] }),
								showMedia && /* @__PURE__ */ jsxs("span", { children: ["Camera: ", sample.camOn ? "On" : "Off"] }),
								/* @__PURE__ */ jsx("span", {
									style: { color: CONNECTION_STATE_COLORS[sample.connectionState] || "#374151" },
									children: sample.connectionState || "unknown"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 10,
								fontSize: 12,
								color: "#6b7280",
								marginTop: 6,
								flexWrap: "wrap"
							},
							children: [
								/* @__PURE__ */ jsxs("span", { children: ["RTT: ", typeof sample.rtt === "number" ? `${sample.rtt}ms` : "-"] }),
								/* @__PURE__ */ jsxs("span", { children: ["Loss: ", typeof sample.packetLoss === "number" ? `${(sample.packetLoss * 100).toFixed(1)}%` : "-"] }),
								/* @__PURE__ */ jsxs("span", { children: ["Jitter: ", typeof sample.jitter === "number" ? `${sample.jitter}ms` : "-"] })
							]
						}),
						renderExtra && /* @__PURE__ */ jsx("div", {
							style: {
								display: "flex",
								gap: 10,
								fontSize: 12,
								color: "#6b7280",
								marginTop: 6,
								flexWrap: "wrap"
							},
							children: renderExtra(sample)
						}),
						stale && /* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 11,
								color: "#d97706",
								marginTop: 6
							},
							children: "No recent samples"
						})
					] })]
				}, participantKey(p));
			})
		})]
	});
}
//#endregion
//#region src/pages/admin/callReport/TimelineCard.jsx
function TimelineCard({ timeline, isSuperAdmin, actionBusy, onDelete, deleteLabel = "Delete timeline data", deleteWarning = (count) => `Permanently deletes all ${count} event(s). Are you sure?` }) {
	const [confirmDeleteTimeline, setConfirmDeleteTimeline] = useState(false);
	const handleDelete = async () => {
		try {
			await onDelete();
		} finally {
			setConfirmDeleteTimeline(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-card",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dvc-form__title",
			style: {
				display: "flex",
				justifyContent: "space-between",
				alignItems: "center"
			},
			children: [/* @__PURE__ */ jsx("h2", { children: "Timeline" }), isSuperAdmin && timeline.length > 0 && (!confirmDeleteTimeline ? /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "dvc-link-btn",
				disabled: !!actionBusy,
				onClick: () => setConfirmDeleteTimeline(true),
				style: {
					borderColor: "#fecaca",
					background: "#fee2e2",
					color: "#991b1b"
				},
				children: deleteLabel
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
						children: deleteWarning(timeline.length)
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dvc-link-btn",
						disabled: !!actionBusy,
						onClick: handleDelete,
						style: {
							borderColor: "#fecaca",
							background: "#fee2e2",
							color: "#991b1b"
						},
						children: actionBusy === "deleteTimeline" ? "Deleting…" : "Yes, delete it"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dvc-link-btn",
						onClick: () => setConfirmDeleteTimeline(false),
						children: "Cancel"
					})
				]
			}))]
		}), timeline.length === 0 ? /* @__PURE__ */ jsx("div", {
			className: "dvc-empty",
			children: "No events recorded yet."
		}) : /* @__PURE__ */ jsx("ul", {
			className: "dvc-timeline",
			children: timeline.map((event, i) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
				className: "dvc-timeline__time",
				children: formatDate(event.at)
			}), /* @__PURE__ */ jsx("span", {
				className: "dvc-timeline__summary",
				children: event.summary
			})] }, i))
		})]
	});
}
//#endregion
export { formatDate as a, ProblemsCard as i, LiveCard as n, roleLabel as o, ParticipantsCard as r, TimelineCard as t };
