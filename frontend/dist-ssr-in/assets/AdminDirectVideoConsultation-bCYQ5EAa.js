import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
/* empty css                                      */
import { Link } from "react-router-dom";
import { Fragment, useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminDirectVideoConsultation.jsx
function formatDate(value) {
	if (!value) return "-";
	return new Date(value).toLocaleString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function statusLabel(status) {
	if (status === "active") return "Active";
	if (status === "closed") return "Closed";
	if (status === "expired") return "Expired";
	return status || "-";
}
function buildPinMessage(joinLink, roleLabel, pin) {
	return `Join your video consultation as the ${roleLabel}:\n${joinLink}\n\nYour PIN: ${pin}\n(Enter this PIN when the page asks for it. Please don't share it with anyone else.)`;
}
function PinRow({ roleLabel, pin, joinLink, onCopyNotice, onRegenerate, regenerating }) {
	const confirm = useConfirm();
	const [confirmEnd, setConfirmEnd] = useState(false);
	const [showRegenerate, setShowRegenerate] = useState(false);
	const copy = async (text, label) => {
		try {
			await navigator.clipboard.writeText(text);
			onCopyNotice(`${label} copied.`);
		} catch {
			onCopyNotice("Could not copy — please copy manually.");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dvc-pin-row",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-pin-row__head",
				children: [/* @__PURE__ */ jsx("span", {
					className: "dvc-pin-row__label",
					children: roleLabel
				}), /* @__PURE__ */ jsx("span", {
					className: "dvc-pin-row__value",
					children: pin || "------"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-pin-row__actions",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dvc-link-btn",
						disabled: !pin,
						onClick: () => copy(pin, `${roleLabel} PIN`),
						children: "Copy PIN"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dvc-link-btn",
						disabled: !pin,
						onClick: () => copy(buildPinMessage(joinLink, roleLabel, pin), `${roleLabel} WhatsApp message`),
						children: "Copy WhatsApp message"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dvc-link-btn",
						onClick: () => setShowRegenerate((v) => !v),
						children: "Regenerate…"
					})
				]
			}),
			showRegenerate && /* @__PURE__ */ jsxs("div", {
				className: "dvc-pin-regen",
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: "dvc-pin-regen__checkbox",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: confirmEnd,
							onChange: (e) => setConfirmEnd(e.target.checked)
						}), "Also end the current live session for this role (disconnects them now)"]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dvc-pin-regen__actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dvc-secondary",
							disabled: regenerating,
							onClick: async () => {
								if (confirmEnd && !await confirm({
									title: "End current session",
									message: `End ${roleLabel}'s current session and require the new PIN? This disconnects them immediately if they're on the call.`,
									confirmText: "End session",
									tone: "danger"
								})) return;
								onRegenerate(confirmEnd);
								setShowRegenerate(false);
								setConfirmEnd(false);
							},
							children: regenerating ? "Regenerating…" : "Regenerate PIN"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dvc-link-btn",
							onClick: () => setShowRegenerate(false),
							children: "Cancel"
						})]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dvc-pin-regen__hint",
						children: confirmEnd ? "The old PIN stops working immediately and this role's current session is ended right away." : "The old PIN stops working for NEW joins, but anyone already on the call stays connected — a refresh won't kick them."
					})
				]
			})
		]
	});
}
function AdminDirectVideoConsultation() {
	const confirm = useConfirm();
	const [note, setNote] = useState("");
	const [expiresInHours, setExpiresInHours] = useState(24);
	const [doctorId, setDoctorId] = useState("");
	const [doctors, setDoctors] = useState([]);
	const [generating, setGenerating] = useState(false);
	const [error, setError] = useState("");
	const [created, setCreated] = useState(null);
	const [createdPins, setCreatedPins] = useState(null);
	const [createdCopyNotice, setCreatedCopyNotice] = useState("");
	const [rooms, setRooms] = useState([]);
	const [historyLoading, setHistoryLoading] = useState(true);
	const [closingRoomId, setClosingRoomId] = useState("");
	const [historyNotice, setHistoryNotice] = useState("");
	const [expandedPinRoomId, setExpandedPinRoomId] = useState("");
	const [pinDataByRoom, setPinDataByRoom] = useState({});
	const [pinLoadingRoomId, setPinLoadingRoomId] = useState("");
	const [pinErrorByRoom, setPinErrorByRoom] = useState({});
	const [regeneratingKey, setRegeneratingKey] = useState("");
	const fetchHistory = () => {
		setHistoryLoading(true);
		api.get("/api/direct-video-room").then((res) => setRooms(res.data?.rooms || [])).catch(() => setRooms([])).finally(() => setHistoryLoading(false));
	};
	useEffect(() => {
		fetchHistory();
		api.get("/api/admin/doctors").then((res) => setDoctors((res.data || []).filter((d) => d.approvalStatus === "approved"))).catch(() => setDoctors([]));
	}, []);
	const generateLink = async (event) => {
		event.preventDefault();
		setError("");
		setCreated(null);
		setCreatedPins(null);
		setGenerating(true);
		try {
			const res = await api.post("/api/direct-video-room", {
				note,
				expiresInHours,
				doctorId: doctorId || void 0
			});
			setCreated(res.data?.room || null);
			if (res.data?.doctorPin && res.data?.patientPin) setCreatedPins({
				doctorPin: res.data.doctorPin,
				patientPin: res.data.patientPin
			});
			setNote("");
			setDoctorId("");
			fetchHistory();
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to generate the video consultation link.");
		} finally {
			setGenerating(false);
		}
	};
	const copyHistoryLink = async (link) => {
		await navigator.clipboard.writeText(link);
		setHistoryNotice("Link copied.");
		setTimeout(() => setHistoryNotice(""), 1800);
	};
	const closeRoom = async (roomId) => {
		if (!await confirm({
			title: "End video consultation room",
			message: "End this video consultation room? Anyone currently on the call will be disconnected.",
			confirmText: "End room",
			tone: "danger"
		})) return;
		setClosingRoomId(roomId);
		setHistoryNotice("");
		try {
			await api.post(`/api/direct-video-room/${roomId}/close`);
			setHistoryNotice("Room closed.");
			fetchHistory();
		} catch (err) {
			setHistoryNotice(err.response?.data?.msg || "Failed to close the room.");
		} finally {
			setClosingRoomId("");
			setTimeout(() => setHistoryNotice(""), 2500);
		}
	};
	const togglePinPanel = async (roomId) => {
		if (expandedPinRoomId === roomId) {
			setExpandedPinRoomId("");
			return;
		}
		setExpandedPinRoomId(roomId);
		if (pinDataByRoom[roomId]) return;
		setPinLoadingRoomId(roomId);
		setPinErrorByRoom((prev) => ({
			...prev,
			[roomId]: ""
		}));
		try {
			const res = await api.get(`/api/direct-video-room/${roomId}/pins`);
			setPinDataByRoom((prev) => ({
				...prev,
				[roomId]: res.data
			}));
		} catch (err) {
			setPinErrorByRoom((prev) => ({
				...prev,
				[roomId]: err.response?.data?.msg || "Could not load PINs."
			}));
		} finally {
			setPinLoadingRoomId("");
		}
	};
	const regeneratePin = async (roomId, role, endCurrentSession) => {
		setRegeneratingKey(`${roomId}:${role}`);
		try {
			const res = await api.post(`/api/direct-video-room/${roomId}/regenerate-pin`, {
				role,
				endCurrentSession
			});
			setPinDataByRoom((prev) => ({
				...prev,
				[roomId]: {
					...prev[roomId],
					[`${role}Pin`]: res.data.pin
				}
			}));
			setHistoryNotice(`${role === "doctor" ? "Doctor" : "Patient"} PIN regenerated.`);
		} catch (err) {
			setHistoryNotice(err.response?.data?.msg || "Failed to regenerate PIN.");
		} finally {
			setRegeneratingKey("");
			setTimeout(() => setHistoryNotice(""), 2500);
		}
	};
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
					/* @__PURE__ */ jsx("h1", { children: "Direct Video Consultation" }),
					/* @__PURE__ */ jsx("p", { children: "Generate a secure meeting link and share it along with two PINs — one for the Doctor, one for the Patient. Each PIN decides which role that person joins as. No registration or login needed on either side." })
				] }), /* @__PURE__ */ jsxs("div", {
					className: "dvc-header-metric",
					children: [/* @__PURE__ */ jsx("span", { children: "Rooms generated" }), /* @__PURE__ */ jsx("strong", { children: rooms.length })]
				})]
			}),
			/* @__PURE__ */ jsxs("form", {
				className: "dvc-card dvc-form",
				onSubmit: generateLink,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dvc-form__title",
						children: [/* @__PURE__ */ jsx("h2", { children: "Generate a Secure Link" }), /* @__PURE__ */ jsx("p", { children: "Share the link with both participants, along with their own PIN — the Doctor's PIN and the Patient's PIN are different, and each one decides which role that device joins as." })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dvc-form-grid",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "dvc-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "dvc-field__label",
								children: "Link expires in"
							}), /* @__PURE__ */ jsxs("select", {
								value: expiresInHours,
								onChange: (e) => setExpiresInHours(Number(e.target.value)),
								children: [
									/* @__PURE__ */ jsx("option", {
										value: 1,
										children: "1 hour"
									}),
									/* @__PURE__ */ jsx("option", {
										value: 6,
										children: "6 hours"
									}),
									/* @__PURE__ */ jsx("option", {
										value: 24,
										children: "24 hours"
									}),
									/* @__PURE__ */ jsx("option", {
										value: 72,
										children: "72 hours"
									})
								]
							})]
						}), /* @__PURE__ */ jsxs("label", {
							className: "dvc-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "dvc-field__label",
								children: "Doctor (optional)"
							}), /* @__PURE__ */ jsxs("select", {
								value: doctorId,
								onChange: (e) => setDoctorId(e.target.value),
								children: [/* @__PURE__ */ jsx("option", {
									value: "",
									children: "— None —"
								}), doctors.map((d) => /* @__PURE__ */ jsx("option", {
									value: d._id,
									children: d.name
								}, d._id))]
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "dvc-field",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dvc-field__label",
							children: "Note (optional, internal only)"
						}), /* @__PURE__ */ jsx("textarea", {
							rows: 3,
							maxLength: 500,
							value: note,
							onChange: (e) => setNote(e.target.value),
							placeholder: "Internal note to help identify this room later"
						})]
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "dvc-error",
						children: error
					}),
					/* @__PURE__ */ jsx("button", {
						className: "dvc-primary",
						type: "submit",
						disabled: generating,
						children: generating ? "Generating…" : "Generate Secure Link"
					})
				]
			}),
			created && /* @__PURE__ */ jsxs("div", {
				className: "dvc-card dvc-result dvc-result--pins",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dvc-result__link",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "dvc-result__label",
							children: "Generated video consultation link"
						}),
						/* @__PURE__ */ jsx("a", {
							href: created.joinLink,
							target: "_blank",
							rel: "noreferrer",
							children: created.joinLink
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "dvc-result__note",
							children: [
								"Expires ",
								formatDate(created.expiresAt),
								". Limited to 2 participants."
							]
						})
					]
				}), createdPins && /* @__PURE__ */ jsxs("div", {
					className: "dvc-pin-panel",
					children: [
						createdCopyNotice && /* @__PURE__ */ jsx("span", {
							className: "dvc-notice",
							children: createdCopyNotice
						}),
						/* @__PURE__ */ jsx(PinRow, {
							roleLabel: "Doctor",
							pin: createdPins.doctorPin,
							joinLink: created.joinLink,
							onCopyNotice: (msg) => {
								setCreatedCopyNotice(msg);
								setTimeout(() => setCreatedCopyNotice(""), 1800);
							},
							onRegenerate: (endCurrentSession) => regeneratePin(created.roomId, "doctor", endCurrentSession),
							regenerating: regeneratingKey === `${created.roomId}:doctor`
						}),
						/* @__PURE__ */ jsx(PinRow, {
							roleLabel: "Patient",
							pin: createdPins.patientPin,
							joinLink: created.joinLink,
							onCopyNotice: (msg) => {
								setCreatedCopyNotice(msg);
								setTimeout(() => setCreatedCopyNotice(""), 1800);
							},
							onRegenerate: (endCurrentSession) => regeneratePin(created.roomId, "patient", endCurrentSession),
							regenerating: regeneratingKey === `${created.roomId}:patient`
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dvc-card dvc-history",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dvc-history__head",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
						className: "dvc-result__label",
						children: "History"
					}), /* @__PURE__ */ jsx("h2", { children: "Generated Rooms" })] }), /* @__PURE__ */ jsxs("div", {
						className: "dvc-history__actions",
						children: [historyNotice && /* @__PURE__ */ jsx("span", {
							className: "dvc-notice",
							children: historyNotice
						}), /* @__PURE__ */ jsx("button", {
							className: "dvc-secondary",
							type: "button",
							onClick: fetchHistory,
							children: "Refresh"
						})]
					})]
				}), historyLoading ? /* @__PURE__ */ jsx("div", {
					className: "dvc-empty",
					children: "Loading history…"
				}) : rooms.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "dvc-empty",
					children: "No video consultation rooms generated yet."
				}) : /* @__PURE__ */ jsx("div", {
					className: "dvc-table-wrap",
					children: /* @__PURE__ */ jsxs("table", {
						className: "dvc-table dvc-table--rooms",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Created" }),
							/* @__PURE__ */ jsx("th", { children: "Doctor" }),
							/* @__PURE__ */ jsx("th", { children: "Expires" }),
							/* @__PURE__ */ jsx("th", { children: "Note" }),
							/* @__PURE__ */ jsx("th", { children: "Status" }),
							/* @__PURE__ */ jsx("th", { children: "Link" }),
							/* @__PURE__ */ jsx("th", { children: "PINs" }),
							/* @__PURE__ */ jsx("th", { children: "Report" }),
							/* @__PURE__ */ jsx("th", { children: "Action" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: rooms.map((room) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", {
								"data-label": "Created",
								children: formatDate(room.createdAt)
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Doctor",
								children: room.doctorName || "-"
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Expires",
								children: formatDate(room.expiresAt)
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Note",
								children: room.note || "-"
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Status",
								children: /* @__PURE__ */ jsx("span", {
									className: `dvc-status dvc-status--${room.status}`,
									children: statusLabel(room.status)
								})
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Link",
								children: /* @__PURE__ */ jsx("button", {
									className: "dvc-link-btn",
									type: "button",
									onClick: () => copyHistoryLink(room.joinLink),
									children: "Copy"
								})
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "PINs",
								children: room.hasPin ? /* @__PURE__ */ jsx("button", {
									className: "dvc-link-btn",
									type: "button",
									onClick: () => togglePinPanel(room.roomId),
									children: expandedPinRoomId === room.roomId ? "Hide PINs" : "View PINs"
								}) : "-"
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Report",
								children: /* @__PURE__ */ jsx(Link, {
									className: "dvc-link-btn",
									to: `/admin-dashboard/direct-video-consultation/calls/${room.roomId}`,
									children: "Report"
								})
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Action",
								children: /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "dvc-link-btn",
									disabled: room.status !== "active" || closingRoomId === room.roomId,
									onClick: () => closeRoom(room.roomId),
									children: room.status === "active" ? "End" : "-"
								})
							})
						] }), expandedPinRoomId === room.roomId && /* @__PURE__ */ jsx("tr", {
							className: "dvc-pin-panel-row",
							children: /* @__PURE__ */ jsx("td", {
								colSpan: 9,
								children: pinLoadingRoomId === room.roomId ? /* @__PURE__ */ jsx("div", {
									className: "dvc-empty",
									children: "Loading PINs…"
								}) : pinErrorByRoom[room.roomId] ? /* @__PURE__ */ jsx("div", {
									className: "dvc-error",
									children: pinErrorByRoom[room.roomId]
								}) : pinDataByRoom[room.roomId] ? /* @__PURE__ */ jsxs("div", {
									className: "dvc-pin-panel",
									children: [/* @__PURE__ */ jsx(PinRow, {
										roleLabel: "Doctor",
										pin: pinDataByRoom[room.roomId].doctorPin,
										joinLink: room.joinLink,
										onCopyNotice: (msg) => {
											setHistoryNotice(msg);
											setTimeout(() => setHistoryNotice(""), 1800);
										},
										onRegenerate: (endCurrentSession) => regeneratePin(room.roomId, "doctor", endCurrentSession),
										regenerating: regeneratingKey === `${room.roomId}:doctor`
									}), /* @__PURE__ */ jsx(PinRow, {
										roleLabel: "Patient",
										pin: pinDataByRoom[room.roomId].patientPin,
										joinLink: room.joinLink,
										onCopyNotice: (msg) => {
											setHistoryNotice(msg);
											setTimeout(() => setHistoryNotice(""), 1800);
										},
										onRegenerate: (endCurrentSession) => regeneratePin(room.roomId, "patient", endCurrentSession),
										regenerating: regeneratingKey === `${room.roomId}:patient`
									})]
								}) : null
							})
						})] }, room.roomId)) })]
					})
				})]
			})
		]
	});
}
//#endregion
export { AdminDirectVideoConsultation as default };
