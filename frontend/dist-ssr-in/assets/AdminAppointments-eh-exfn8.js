import { t as Modal } from "./Modal-CB7MLupF.js";
import { f as useConfirm, p as useToast } from "../entry-server.js";
import { B as reactivateBooking, C as refundWarning, E as shortBookingId, I as cancelBooking, P as autoCompleteBooking, R as getRescheduleHistory, V as rescheduleBooking, a as STATUS_META, h as explainActionError, p as canReschedule, t as CANCEL_REASONS, z as getRescheduleSlots } from "./bookingFormat-DxYm0ffm.js";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/appointments/useBookingActions.js
var ADMIN_CONFIRM = "adp-confirm";
function useBookingActions({ reload }) {
	const toast = useToast();
	const confirm = useConfirm();
	const [busyId, setBusyId] = useState("");
	const [modal, setModal] = useState(null);
	const [submitting, setSubmitting] = useState(false);
	const [modalError, setModalError] = useState("");
	const closeModal = () => {
		if (submitting) return;
		setModal(null);
		setModalError("");
	};
	const perform = async (row, call, onSuccess, { inDialog = false } = {}) => {
		if (inDialog) {
			setSubmitting(true);
			setModalError("");
		} else setBusyId(row.id);
		try {
			const res = await call();
			onSuccess?.(res.data || {});
			if (inDialog) setModal(null);
			reload();
			return true;
		} catch (err) {
			const { message, refresh } = explainActionError(err);
			if (refresh) {
				toast.error(message);
				setModal(null);
				reload();
			} else if (inDialog) setModalError(message);
			else toast.error(message);
			return false;
		} finally {
			if (inDialog) setSubmitting(false);
			else setBusyId("");
		}
	};
	const label = (row) => shortBookingId(row);
	return {
		busyId,
		handlers: {
			cancel: (row) => {
				setModalError("");
				setModal({
					type: "cancel",
					row
				});
			},
			reschedule: (row) => {
				setModalError("");
				setModal({
					type: "reschedule",
					row
				});
			},
			history: (row) => {
				setModalError("");
				setModal({
					type: "history",
					row
				});
			},
			reactivate: async (row) => {
				if (await confirm({
					title: "Reactivate this appointment?",
					message: `Booking ${label(row)} with ${row.doctorName} goes from Complete back to Confirmed. The doctor and the patient are told it is active again, and the video call opens for both.`,
					confirmText: "Reactivate",
					className: "adp-confirm"
				})) perform(row, () => reactivateBooking(row.id), () => toast.success(`Booking ${label(row)} reactivated.`));
			},
			autoComplete: async (row) => {
				if (await confirm({
					title: "Auto complete appointment?",
					message: `Booking ${label(row)} with ${row.doctorName} will be marked Complete without waiting for the consultation to close.`,
					confirmText: "Mark complete",
					className: "adp-confirm"
				})) perform(row, () => autoCompleteBooking(row.id), () => toast.success(`Booking ${label(row)} marked Complete.`));
			}
		},
		submit: {
			reschedule: async (row, body) => {
				let updated = null;
				const ok = await perform(row, () => rescheduleBooking(row.id, body), (data) => {
					updated = data.booking || null;
					toast.success(`Booking ${label(row)} rescheduled.${body.notify ? " Patient and doctor notified." : ""}`);
				}, { inDialog: true });
				if (ok) setModal({
					type: "history",
					row: updated || row
				});
				return ok;
			},
			cancel: (row, choice) => perform(row, () => cancelBooking(row.id, choice), (data) => {
				toast.success(`Booking ${label(row)} cancelled.`);
				if (data.paid) toast.info(refundWarning(data.booking || row));
			}, { inDialog: true })
		},
		modal,
		modalError,
		submitting,
		closeModal
	};
}
//#endregion
//#region src/pages/admin/appointments/CancelModal.jsx
function CancelModal({ row, submitting, error, onSubmit, onClose }) {
	const [reason, setReason] = useState("");
	const submit = (event) => {
		event.preventDefault();
		if (reason && !submitting) onSubmit({ reason });
	};
	return /* @__PURE__ */ jsx(Modal, {
		open: true,
		onClose,
		dismissible: !submitting,
		title: "Cancel appointment?",
		role: "alertdialog",
		className: "adp-bk-modal",
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: submit,
			className: "adp-bk-modal-body",
			children: [
				/* @__PURE__ */ jsxs("p", {
					className: "adp-bk-modal-text",
					children: [
						"Booking ",
						shortBookingId(row),
						" for ",
						row.patient?.name || "the patient",
						" will be cancelled and the doctor’s slot is released."
					]
				}),
				row.paid && /* @__PURE__ */ jsx("p", {
					className: "adp-bk-modal-warning",
					role: "note",
					children: refundWarning(row)
				}),
				/* @__PURE__ */ jsxs("label", {
					className: "adp-bk-field",
					children: [/* @__PURE__ */ jsx("span", { children: "Reason" }), /* @__PURE__ */ jsxs("select", {
						value: reason,
						onChange: (e) => setReason(e.target.value),
						required: true,
						autoFocus: true,
						children: [/* @__PURE__ */ jsx("option", {
							value: "",
							children: "Choose a reason"
						}), CANCEL_REASONS.map((r) => /* @__PURE__ */ jsx("option", {
							value: r,
							children: r
						}, r))]
					})]
				}),
				error && /* @__PURE__ */ jsx("p", {
					className: "adp-bk-modal-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-modal__actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "adp-bk-btn",
						onClick: onClose,
						disabled: submitting,
						children: "Go back"
					}), /* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "adp-bk-btn adp-bk-btn--danger",
						disabled: !reason || submitting,
						children: submitting ? "Cancelling..." : "Cancel appointment"
					})]
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/appointments/StatusPill.jsx
function StatusPill({ status }) {
	const meta = STATUS_META[status] || STATUS_META.upcoming;
	return /* @__PURE__ */ jsx("span", {
		className: "adp-status-pill",
		style: {
			background: meta.bg,
			color: meta.color,
			borderColor: meta.bg
		},
		children: meta.label
	});
}
//#endregion
//#region src/pages/admin/appointments/rescheduleLogic.js
var pad = (n) => String(n).padStart(2, "0");
var isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function groupSlots(slots = []) {
	const groups = [
		{
			name: "Morning",
			slots: []
		},
		{
			name: "Afternoon",
			slots: []
		},
		{
			name: "Evening",
			slots: []
		}
	];
	for (const slot of slots) {
		const hour = Number(String(slot.time).slice(0, 2));
		groups[hour < 12 ? 0 : hour < 17 ? 1 : 2].slots.push(slot);
	}
	return groups.filter((g) => g.slots.length);
}
var timePart = (label) => String(label || "").split(", ").slice(-1)[0] || "";
function zoneNote(timezone) {
	if (!timezone) return "";
	const zone = timezone.patient;
	if (timezone.assumed) return `No time zone is recorded for this booking, so ${zone} is assumed for its times. IST is shown beneath each time.`;
	return `Times are the patient's local time (${zone}). IST is shown beneath each time.`;
}
var IST_ZONES = new Set(["Asia/Kolkata", "Asia/Calcutta"]);
var isIstZone = (zone) => IST_ZONES.has(String(zone || ""));
var parseMonth = (key) => {
	const [y, m] = String(key).split("-").map(Number);
	return {
		year: y,
		month: m - 1
	};
};
var monthKey = (year, month) => {
	const d = new Date(year, month, 1);
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
var shiftMonth = (key, delta) => {
	const { year, month } = parseMonth(key);
	return monthKey(year, month + delta);
};
var monthTitle = (key) => {
	const { year, month } = parseMonth(key);
	return new Date(year, month, 1).toLocaleDateString("en-GB", {
		month: "long",
		year: "numeric"
	});
};
function monthCells(key) {
	const { year, month } = parseMonth(key);
	const blanks = new Date(year, month, 1).getDay();
	const count = new Date(year, month + 1, 0).getDate();
	return [...Array(blanks).fill(null), ...Array.from({ length: count }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)];
}
function longDay(iso) {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
	if (!m) return iso || "";
	return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("en-GB", {
		weekday: "short",
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function zoneChip(zone, at = /* @__PURE__ */ new Date()) {
	if (isIstZone(zone)) return "India (IST)";
	let short = "";
	try {
		short = new Intl.DateTimeFormat("en-US", {
			timeZone: zone,
			timeZoneName: "short"
		}).formatToParts(at).find((p) => p.type === "timeZoneName")?.value || "";
	} catch {
		short = "";
	}
	return short ? `${zone} (${short})` : String(zone || "");
}
function zoneInfo(timezone) {
	if (!timezone) return {
		text: "",
		diff: false
	};
	const diff = !isIstZone(timezone.patient);
	if (timezone.assumed) return {
		text: zoneNote(timezone),
		diff
	};
	return {
		text: diff ? `Times are the patient's time (${timezone.patient}). India time is shown under each slot.` : "Times are in IST, same for patient and admin.",
		diff
	};
}
function needList({ date, time, reason, note }) {
	return [
		!date && "date",
		date && !time && "time",
		!reason && "reason",
		reason === "Other" && !String(note || "").trim() && "a note"
	].filter(Boolean);
}
//#endregion
//#region src/pages/admin/appointments/RescheduleCalendar.jsx
var WEEKDAYS = [
	"Su",
	"Mo",
	"Tu",
	"We",
	"Th",
	"Fr",
	"Sa"
];
var Chevron = ({ dir }) => /* @__PURE__ */ jsx("svg", {
	width: "14",
	height: "14",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2.4",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", { d: dir === "prev" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6" })
});
function RescheduleCalendar({ month, onMonth, today, value, disabled, onPick, onClear, onToday }) {
	const atStart = month <= today.slice(0, 7);
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-rs-cal",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "adp-rs-cal__head",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "adp-rs-cal__nav",
						"aria-label": "Previous month",
						disabled: atStart || disabled,
						onClick: () => onMonth(shiftMonth(month, -1)),
						children: /* @__PURE__ */ jsx(Chevron, { dir: "prev" })
					}),
					/* @__PURE__ */ jsx("b", {
						"aria-live": "polite",
						children: monthTitle(month)
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "adp-rs-cal__nav",
						"aria-label": "Next month",
						disabled,
						onClick: () => onMonth(shiftMonth(month, 1)),
						children: /* @__PURE__ */ jsx(Chevron, { dir: "next" })
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-rs-cal__grid",
				children: [WEEKDAYS.map((w) => /* @__PURE__ */ jsx("span", {
					className: "adp-rs-cal__wd",
					children: w
				}, w)), monthCells(month).map((iso, i) => {
					if (!iso) return /* @__PURE__ */ jsx("span", {
						className: "adp-rs-cal__day adp-rs-cal__day--out",
						"aria-hidden": "true"
					}, `b${i}`);
					const past = iso < today;
					return /* @__PURE__ */ jsx("button", {
						type: "button",
						className: `adp-rs-cal__day${iso === today ? " adp-rs-cal__day--today" : ""}`,
						"aria-pressed": value === iso,
						"aria-label": longDay(iso),
						disabled: past || disabled,
						onClick: () => onPick(iso),
						children: Number(iso.slice(8))
					}, iso);
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-rs-cal__foot",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-rs-cal__link",
					onClick: onClear,
					disabled,
					children: "Clear"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-rs-cal__link",
					onClick: () => onToday(isoDay(/* @__PURE__ */ new Date())),
					disabled,
					children: "Today"
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/appointments/RescheduleModal.jsx
var DEFAULT_REASONS = [
	"Patient not available",
	"Doctor not available",
	"Patient requested",
	"Technical issue",
	"Other"
];
var OFF_LABEL = {
	booked: "Booked",
	past: "Past",
	current: "Current slot"
};
var NOTE_MAX = 500;
var LOCK = /* @__PURE__ */ jsxs("svg", {
	width: "12",
	height: "12",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2.2",
	strokeLinecap: "round",
	"aria-hidden": "true",
	children: [/* @__PURE__ */ jsx("rect", {
		x: "4",
		y: "11",
		width: "16",
		height: "10",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "M8 11V7a4 4 0 0 1 8 0v4" })]
});
function RescheduleModal({ row, submitting, error, onSubmit, onClose }) {
	const [today] = useState(() => isoDay(/* @__PURE__ */ new Date()));
	const [ctx, setCtx] = useState(null);
	const [ctxError, setCtxError] = useState("");
	const [month, setMonth] = useState(today.slice(0, 7));
	const [date, setDate] = useState("");
	const [slots, setSlots] = useState(null);
	const [slotsError, setSlotsError] = useState("");
	const [time, setTime] = useState("");
	const [reason, setReason] = useState("");
	const [note, setNote] = useState("");
	const [notify, setNotify] = useState(true);
	const [showOff, setShowOff] = useState(true);
	const request = useRef(0);
	useEffect(() => {
		let alive = true;
		getRescheduleSlots(row.id).then((res) => alive && setCtx(res.data)).catch((err) => alive && setCtxError(err?.response?.data?.msg || "Could not load this booking. Close and try again."));
		return () => {
			alive = false;
		};
	}, [row.id]);
	const loadSlots = async (day) => {
		const mine = ++request.current;
		setSlots(null);
		setSlotsError("");
		if (!day) return;
		try {
			const res = await getRescheduleSlots(row.id, day);
			if (mine === request.current) setSlots(res.data.slots || []);
		} catch (err) {
			if (mine === request.current) setSlotsError(err?.response?.data?.msg || "Could not load the slots. Try again.");
		}
	};
	const pickDate = (day) => {
		setDate(day);
		setTime("");
		if (day) setMonth(day.slice(0, 7));
		loadSlots(day);
	};
	const goToday = () => {
		setMonth(today.slice(0, 7));
		pickDate(today);
	};
	const blocked = ctx && !ctx.canReschedule;
	const chosen = slots?.find((s) => s.time === time) || null;
	const need = needList({
		date,
		time,
		reason,
		note
	});
	const reasons = ctx?.reasons?.length ? ctx.reasons : DEFAULT_REASONS;
	const zone = ctx ? zoneInfo(ctx.timezone) : {
		text: "",
		diff: false
	};
	const diff = zone.diff;
	const noteMissing = reason === "Other" && !note.trim();
	const currentLabel = ctx?.current?.patient?.label || "";
	const currentIst = ctx?.current?.ist?.label || "";
	const freeNow = slots ? slots.filter((s) => s.status === "available").length : 0;
	const submit = async (event) => {
		event.preventDefault();
		if (need.length || submitting || blocked) return;
		if (await onSubmit({
			date,
			time,
			reason,
			reasonNote: note.trim(),
			notify
		}) === false && date) {
			setTime("");
			loadSlots(date);
		}
	};
	return /* @__PURE__ */ jsx(Modal, {
		open: true,
		onClose,
		dismissible: !submitting,
		title: "Reschedule appointment",
		className: "adp-bk-modal adp-rs-modal",
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: submit,
			className: "adp-rs-form",
			noValidate: true,
			children: [
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-rs-x",
					"aria-label": "Close",
					onClick: onClose,
					disabled: submitting,
					children: /* @__PURE__ */ jsx("svg", {
						width: "16",
						height: "16",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2.2",
						strokeLinecap: "round",
						"aria-hidden": "true",
						children: /* @__PURE__ */ jsx("path", { d: "M6 6l12 12M18 6L6 18" })
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "adp-rs-current",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "adp-rs-sub",
						children: [
							/* @__PURE__ */ jsx("strong", { children: row.patient?.name || "Unknown patient" }),
							" with ",
							/* @__PURE__ */ jsx("strong", { children: row.doctorName || "no doctor assigned" }),
							" ·",
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "adp-rs-id",
								children: shortBookingId(row)
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-rs-chipsrow",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "adp-rs-pillchip",
								children: ["Current ", /* @__PURE__ */ jsx("b", { children: ctx ? `${currentLabel}${diff && currentIst ? ` (${timePart(currentIst)} IST)` : ""}` : "…" })]
							}),
							/* @__PURE__ */ jsx(StatusPill, { status: row.status }),
							ctx && /* @__PURE__ */ jsxs("span", {
								className: "adp-rs-pillchip",
								children: ["Patient time zone ", /* @__PURE__ */ jsx("b", { children: zoneChip(ctx.timezone.patient) })]
							})
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "adp-rs-body",
					children: [
						ctxError && /* @__PURE__ */ jsx("p", {
							className: "adp-bk-modal-error",
							role: "alert",
							children: ctxError
						}),
						blocked && /* @__PURE__ */ jsx("p", {
							className: "adp-bk-modal-warning",
							role: "alert",
							children: ctx.blockedReason
						}),
						ctx && !blocked && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("section", {
							className: "adp-rs-step",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "adp-rs-step__head",
								children: [/* @__PURE__ */ jsxs("h3", { children: [/* @__PURE__ */ jsx("span", {
									className: "adp-rs-num",
									children: "1"
								}), "New date and time"] }), date && /* @__PURE__ */ jsxs("label", {
									className: "adp-rs-toggle",
									children: [/* @__PURE__ */ jsx("input", {
										type: "checkbox",
										checked: showOff,
										onChange: (e) => setShowOff(e.target.checked)
									}), " Show unavailable"]
								})]
							}), /* @__PURE__ */ jsxs("div", {
								className: "adp-rs-pick",
								children: [/* @__PURE__ */ jsx(RescheduleCalendar, {
									month,
									onMonth: setMonth,
									today,
									value: date,
									disabled: submitting,
									onPick: pickDate,
									onClear: () => pickDate(""),
									onToday: goToday
								}), /* @__PURE__ */ jsxs("div", {
									className: "adp-rs-right",
									children: [!date && /* @__PURE__ */ jsx("div", {
										className: "adp-rs-empty",
										children: "Pick a date in the calendar to see the time slots."
									}), date && /* @__PURE__ */ jsxs(Fragment$1, { children: [
										/* @__PURE__ */ jsxs("div", {
											className: "adp-rs-seldate",
											children: [
												"Slots for ",
												/* @__PURE__ */ jsx("b", { children: longDay(date) }),
												slots ? ` · ${freeNow} free` : ""
											]
										}),
										/* @__PURE__ */ jsx("div", {
											className: `adp-rs-tz${diff ? " adp-rs-tz--diff" : ""}`,
											children: zone.text
										}),
										!slots && !slotsError && /* @__PURE__ */ jsx("small", { children: "Loading slots…" }),
										slotsError && /* @__PURE__ */ jsx("small", {
											className: "adp-rs-err",
											role: "alert",
											children: slotsError
										}),
										slots && freeNow === 0 && /* @__PURE__ */ jsx("div", {
											className: "adp-rs-empty",
											children: "No free slots on this day. Pick another date."
										}),
										slots && /* @__PURE__ */ jsxs("div", {
											className: "adp-rs-slots",
											role: "group",
											"aria-label": "Time slots",
											children: [groupSlots(slots).map((group) => {
												const list = group.slots.filter((s) => showOff || s.status === "available");
												if (!list.length) return null;
												return /* @__PURE__ */ jsxs("div", {
													className: "adp-rs-group",
													children: [/* @__PURE__ */ jsx("span", {
														className: "adp-rs-label",
														children: group.name
													}), /* @__PURE__ */ jsx("div", {
														className: "adp-rs-chips",
														children: list.map((slot) => {
															const off = slot.status !== "available";
															return /* @__PURE__ */ jsxs("button", {
																type: "button",
																className: `adp-rs-chip${off ? ` adp-rs-chip--${slot.status}` : ""}`,
																"aria-pressed": time === slot.time,
																disabled: off || submitting,
																title: off ? OFF_LABEL[slot.status] : void 0,
																"aria-label": `${slot.label}${diff ? `, ${timePart(slot.ist)} IST` : ""}${off ? `, ${OFF_LABEL[slot.status]}` : ""}`,
																onClick: () => setTime(slot.time),
																children: [/* @__PURE__ */ jsx("span", { children: slot.label }), off ? /* @__PURE__ */ jsx("small", { children: OFF_LABEL[slot.status] }) : diff && /* @__PURE__ */ jsxs("small", { children: [timePart(slot.ist), " IST"] })]
															}, slot.time);
														})
													})]
												}, group.name);
											}), showOff && /* @__PURE__ */ jsxs("div", {
												className: "adp-rs-legend",
												children: [
													/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", {}), "Free"] }),
													/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { className: "adp-rs-legend__sel" }), "Selected"] }),
													/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { className: "adp-rs-legend__off" }), "Booked, past or current"] })
												]
											})]
										})
									] })]
								})]
							})]
						}), /* @__PURE__ */ jsxs("section", {
							className: "adp-rs-step",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "adp-rs-step__head",
									children: /* @__PURE__ */ jsxs("h3", { children: [/* @__PURE__ */ jsx("span", {
										className: "adp-rs-num",
										children: "2"
									}), "Reason"] })
								}),
								/* @__PURE__ */ jsx("div", {
									className: "adp-rs-reasonlist",
									role: "radiogroup",
									"aria-label": "Reason",
									children: reasons.map((r) => /* @__PURE__ */ jsxs("label", {
										className: reason === r ? "adp-rs-reason adp-rs-reason--on" : "adp-rs-reason",
										children: [/* @__PURE__ */ jsx("input", {
											type: "radio",
											name: "reschedule-reason",
											value: r,
											checked: reason === r,
											onChange: () => setReason(r),
											disabled: submitting
										}), r]
									}, r))
								}),
								/* @__PURE__ */ jsx("textarea", {
									className: `adp-rs-note${noteMissing ? " adp-rs-note--bad" : ""}`,
									rows: 2,
									maxLength: NOTE_MAX,
									value: note,
									onChange: (e) => setNote(e.target.value),
									placeholder: reason === "Other" ? "Write the reason (required)" : "Add a note (optional)",
									"aria-label": "Reason note",
									"aria-invalid": noteMissing || void 0,
									disabled: submitting
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "adp-rs-notehint",
									children: [/* @__PURE__ */ jsxs("span", {
										className: "adp-rs-lock",
										children: [LOCK, "Admins only. Patient and doctor only see that it was rescheduled."]
									}), /* @__PURE__ */ jsxs("span", { children: [
										note.length,
										"/",
										NOTE_MAX
									] })]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "adp-rs-opts",
									children: [/* @__PURE__ */ jsxs("label", {
										className: "adp-rs-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: notify,
											onChange: (e) => setNotify(e.target.checked),
											disabled: submitting
										}), /* @__PURE__ */ jsx("span", { children: "Email and notify the patient and doctor with the old and new time" })]
									}), /* @__PURE__ */ jsx("p", {
										className: "adp-rs-fine",
										children: "The old date and time stay in the history. Payment is not changed."
									})]
								})
							]
						})] }),
						error && /* @__PURE__ */ jsx("p", {
							className: "adp-bk-modal-error",
							role: "alert",
							children: error
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "adp-rs-foot",
					children: [/* @__PURE__ */ jsx("div", {
						className: "adp-rs-change",
						"aria-live": "polite",
						children: chosen ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsx("s", {
								className: "adp-rs-old",
								children: currentLabel
							}),
							/* @__PURE__ */ jsx("span", {
								className: "adp-rs-arrow",
								"aria-hidden": "true",
								children: "→"
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "adp-rs-new",
								children: [
									longDay(date),
									", ",
									chosen.label
								]
							}),
							diff && /* @__PURE__ */ jsxs("span", {
								className: "adp-rs-need",
								children: [
									"(",
									timePart(chosen.ist),
									" IST)"
								]
							})
						] }) : /* @__PURE__ */ jsx("span", {
							className: "adp-rs-need",
							children: blocked || !ctx ? "" : `Choose ${need.join(", ")} to continue`
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-rs-btns",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "adp-bk-btn",
							onClick: onClose,
							disabled: submitting,
							children: "Cancel"
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "adp-bk-btn adp-bk-btn--ok",
							disabled: submitting || !ctx || blocked || need.length > 0,
							children: submitting ? "Rescheduling..." : "Confirm reschedule"
						})]
					})]
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/appointments/RescheduleHistory.jsx
var stamp = (iso) => iso ? new Date(iso).toLocaleString("en-IN", {
	day: "numeric",
	month: "short",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit"
}) : "";
function Slot({ view, strike = false }) {
	const body = /* @__PURE__ */ jsxs(Fragment$1, { children: [view.patient.label, view.ist.label && /* @__PURE__ */ jsxs("small", {
		className: "adp-rs-tl__ist",
		children: [" · IST ", timePart(view.ist.label)]
	})] });
	return strike ? /* @__PURE__ */ jsx("s", { children: body }) : /* @__PURE__ */ jsx("b", { children: body });
}
function RescheduleHistory({ id, reloadKey = 0 }) {
	const [data, setData] = useState(null);
	const [error, setError] = useState("");
	useEffect(() => {
		let alive = true;
		getRescheduleHistory(id).then((res) => {
			if (!alive) return;
			setError("");
			setData(res.data);
		}).catch((err) => alive && setError(err?.response?.data?.msg || "Could not load the reschedule history."));
		return () => {
			alive = false;
		};
	}, [id, reloadKey]);
	if (error) return /* @__PURE__ */ jsx("p", {
		className: "adp-bk-modal-error",
		role: "alert",
		children: error
	});
	if (!data) return /* @__PURE__ */ jsx("p", {
		className: "adp-muted",
		children: "Loading history…"
	});
	const zone = data.timezone;
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-rs-history",
		children: [/* @__PURE__ */ jsxs("p", {
			className: "adp-rs-hint",
			children: [zone.assumed ? `No time zone is recorded; ${zone.patient} is assumed.` : `Patient's time zone: ${zone.patient}.`, " IST is shown beside each time."]
		}), data.count === 0 ? /* @__PURE__ */ jsxs("p", {
			className: "adp-muted",
			children: [
				"Never rescheduled. Booked for ",
				/* @__PURE__ */ jsx("b", { children: data.current.patient.label }),
				"."
			]
		}) : /* @__PURE__ */ jsxs("ol", {
			className: "adp-rs-tl",
			children: [/* @__PURE__ */ jsxs("li", {
				className: "adp-rs-tl__item adp-rs-tl__item--first",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "adp-rs-tl__title",
						children: "Originally booked"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "adp-rs-tl__move",
						children: /* @__PURE__ */ jsx(Slot, { view: data.original })
					}),
					/* @__PURE__ */ jsx("span", {
						className: "adp-rs-tl__meta",
						children: "Booked by patient"
					})
				]
			}), data.changes.map((c, i) => /* @__PURE__ */ jsxs("li", {
				className: `adp-rs-tl__item${i === data.changes.length - 1 ? " adp-rs-tl__item--now" : ""}`,
				children: [
					/* @__PURE__ */ jsxs("span", {
						className: "adp-rs-tl__title",
						children: ["Rescheduled", i === data.changes.length - 1 ? " · current" : ""]
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "adp-rs-tl__move",
						children: [
							/* @__PURE__ */ jsx(Slot, {
								view: c.from,
								strike: true
							}),
							" → ",
							/* @__PURE__ */ jsx(Slot, { view: c.to })
						]
					}),
					/* @__PURE__ */ jsxs("span", { children: [
						"Reason: ",
						c.reason,
						c.reasonNote ? ` · ${c.reasonNote}` : ""
					] }),
					/* @__PURE__ */ jsxs("span", {
						className: "adp-rs-tl__meta",
						children: [
							"By ",
							c.by,
							" · ",
							stamp(c.at),
							" · ",
							c.notified ? "Patient and doctor notified" : "No notification sent"
						]
					})
				]
			}, c.id))]
		})]
	});
}
//#endregion
//#region src/pages/admin/appointments/RescheduleHistoryDrawer.jsx
function RescheduleHistoryDrawer({ row, onReschedule, onClose }) {
	return /* @__PURE__ */ jsxs(Modal, {
		open: true,
		onClose,
		title: `Reschedule history · ${shortBookingId(row)}`,
		className: "adp-rs-drawer",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "adp-rs-drawer__who",
				children: [
					/* @__PURE__ */ jsx("strong", { children: row.patient?.name || "Unknown patient" }),
					/* @__PURE__ */ jsx("span", { children: row.doctorName || "Not assigned" }),
					/* @__PURE__ */ jsx(StatusPill, { status: row.status })
				]
			}),
			/* @__PURE__ */ jsx(RescheduleHistory, { id: row.id }),
			/* @__PURE__ */ jsx("p", {
				className: "adp-rs-info",
				children: "History is permanent. Each change keeps the old date and time."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hc-modal__actions",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-bk-btn",
					onClick: onClose,
					children: "Close"
				}), onReschedule && canReschedule(row) && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "adp-bk-btn adp-bk-btn--ok",
					onClick: () => onReschedule(row),
					children: "Reschedule again"
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/appointments/BookingActionModals.jsx
function BookingActionModals({ actions }) {
	const { modal, modalError, submitting, submit, closeModal, handlers } = actions;
	if (!modal) return null;
	const { row } = modal;
	if (modal.type === "cancel") return /* @__PURE__ */ jsx(CancelModal, {
		row,
		submitting,
		error: modalError,
		onSubmit: (choice) => submit.cancel(row, choice),
		onClose: closeModal
	}, row.id);
	if (modal.type === "reschedule") return /* @__PURE__ */ jsx(RescheduleModal, {
		row,
		submitting,
		error: modalError,
		onSubmit: (body) => submit.reschedule(row, body),
		onClose: closeModal
	}, row.id);
	if (modal.type === "history") return /* @__PURE__ */ jsx(RescheduleHistoryDrawer, {
		row,
		onReschedule: handlers.reschedule,
		onClose: closeModal
	}, row.id);
	return null;
}
//#endregion
export { useBookingActions as a, ADMIN_CONFIRM as i, RescheduleHistory as n, StatusPill as r, BookingActionModals as t };
