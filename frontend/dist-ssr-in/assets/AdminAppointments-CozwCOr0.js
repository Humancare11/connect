import { t as api } from "./api-Hy3yifFV.js";
import { t as Modal } from "./Modal-CB7MLupF.js";
import { O as useAdmin, f as useConfirm, p as useToast } from "../entry-server.js";
import { t as RetryButton } from "./RetryButton-CH53e589.js";
import { D as sourceFromParam, E as shortBookingId, F as bulk, O as sourcePageText, S as rangeText, T as rowNumber, _ as formatConsultation, b as pageFromParam, c as assignedByHint, d as canAutoComplete, f as canCancel, g as formatBookedOn, h as explainActionError, i as SOURCE_FILTERS, k as tabFromParam, l as canAlternate, m as currencyCode, n as CARD_BELOW, o as TAB_LABELS, p as canReschedule, s as TAB_ORDER, t as CANCEL_REASONS, u as canAssign, v as formatFee, w as rowActions, x as pageWindow, y as originalDoctorHint } from "./bookingFormat-DxYm0ffm.js";
import { a as useBookingActions, r as StatusPill, t as BookingActionModals } from "./AdminAppointments-eh-exfn8.js";
import { t as copyText } from "./copyText-Df8i_pGj.js";
import { t as assignUrl } from "./assignPageLogic-BjhflhM0.js";
import { Link, useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { Country } from "country-state-city";
//#region src/pages/admin/appointments/BookingTabs.jsx
function BookingTabs({ tab, counts, hideTesting, onTab, onToggleHideTesting }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-tabs",
		children: [/* @__PURE__ */ jsx("div", {
			className: "adp-tabs",
			role: "tablist",
			"aria-label": "Appointment status",
			children: TAB_ORDER.map((key) => /* @__PURE__ */ jsxs("button", {
				type: "button",
				role: "tab",
				"aria-selected": tab === key,
				className: `adp-tab ${tab === key ? "active" : ""}`,
				onClick: () => onTab(key),
				children: [TAB_LABELS[key], /* @__PURE__ */ jsx("span", {
					className: "adp-tab-count",
					children: counts?.[key] ?? "–"
				})]
			}, key))
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: `adp-tab adp-bk-hide ${hideTesting ? "active" : ""}`,
			"aria-pressed": hideTesting,
			onClick: onToggleHideTesting,
			children: hideTesting ? "Showing without testing" : "Hide testing"
		})]
	});
}
//#endregion
//#region src/pages/admin/appointments/selectionLogic.js
var BULK_ACTIONS = {
	"auto-complete": {
		label: "Auto complete",
		title: "Auto complete"
	},
	cancel: {
		label: "Cancel",
		title: "Cancel"
	},
	"mark-testing": {
		label: "Mark testing",
		title: "Mark as testing"
	},
	"unmark-testing": {
		label: "Unmark testing",
		title: "Unmark testing"
	}
};
var MENU_LABELS = {
	selectPage: "Select this page",
	oneByOne: "Select one by one",
	clear: "Clear selection",
	exit: "Exit selection"
};
function menuOptions({ selecting, selectedCount, pageCount }) {
	const all = pageCount > 0 && selectedCount >= pageCount;
	let ids;
	if (selectedCount === 0) ids = selecting ? ["selectPage", "exit"] : ["selectPage", "oneByOne"];
	else if (all) ids = ["clear", "exit"];
	else ids = [
		"selectPage",
		"clear",
		"exit"
	];
	return ids.map((id) => ({
		id,
		label: MENU_LABELS[id]
	}));
}
var selectionText = (count) => `${count} selected on this page`;
function pruneSelection(selected, rows) {
	const present = new Set(rows.map((r) => r.id));
	let changed = false;
	const next = /* @__PURE__ */ new Set();
	for (const id of selected) if (present.has(id)) next.add(id);
	else changed = true;
	return changed ? next : selected;
}
var gatewayName = (row) => ({
	stripe: "Stripe",
	paypal: "PayPal",
	razorpay: "Razorpay"
})[String(row.paymentGateway || "").toLowerCase()] || "";
function bulkRefundNote(rows, noun = "selected") {
	const paid = rows.filter((r) => r.paid);
	if (paid.length === 0) return "";
	if (paid.length === 1) {
		const name = gatewayName(paid[0]);
		const code = currencyCode(paid[0].currency);
		const amount = code === "USD" ? "" : ` (${Number(paid[0].fee) > 0 ? formatFee(paid[0].fee, code) : code})`;
		return `1 of the ${noun} bookings was paid and is not refunded automatically. Refund it ${name ? `in ${name}` : "with the payment provider"}${amount}.`;
	}
	const counts = /* @__PURE__ */ new Map();
	for (const r of paid) {
		const name = gatewayName(r) || "other";
		counts.set(name, (counts.get(name) || 0) + 1);
	}
	const list = [
		"Stripe",
		"PayPal",
		"Razorpay",
		"other"
	].filter((name) => counts.has(name)).map((name) => `${name} (${counts.get(name)})`).join(", ");
	const currencies = /* @__PURE__ */ new Map();
	for (const r of paid) currencies.set(currencyCode(r.currency), (currencies.get(currencyCode(r.currency)) || 0) + 1);
	const currencyNote = currencies.size === 1 && currencies.has("USD") ? "" : ` Currencies: ${[
		"USD",
		"EUR",
		"GBP",
		"INR"
	].filter((c) => currencies.has(c)).map((c) => `${c} (${currencies.get(c)})`).join(", ")}.`;
	return `${paid.length} of the ${noun} bookings were paid and are not refunded automatically. Refund them: ${list}.${currencyNote}`;
}
function eligibleCount(action, rows) {
	if (action === "auto-complete") return rows.filter(canAutoComplete).length;
	if (action === "cancel") return rows.filter(canCancel).length;
	return rows.length;
}
function describeBulkResult(result, rowsById) {
	const row = rowsById.get(result.id);
	const name = row ? `${shortBookingId(row)} · ${row.patient?.name || "Unknown patient"}` : `…${String(result.id).slice(-8).toUpperCase()}`;
	if (result.status === "ok") return {
		id: result.id,
		name,
		outcome: "done",
		reason: "",
		paid: result.paid === true
	};
	if (result.status === "not_found") return {
		id: result.id,
		name,
		outcome: "skipped",
		reason: "This booking no longer exists.",
		paid: false
	};
	if (result.status === "conflict") return {
		id: result.id,
		name,
		outcome: "skipped",
		reason: result.message || "It can't be changed in its current state.",
		paid: false
	};
	return {
		id: result.id,
		name,
		outcome: "failed",
		reason: result.message || "Something went wrong with this booking.",
		paid: false
	};
}
var TESTING_ACTIONS = {
	"mark-testing": "unmark-testing",
	"unmark-testing": "mark-testing"
};
var UNDO_TOAST_MS = 1e4;
function testingToastText(action, count) {
	const noun = count === 1 ? "booking" : "bookings";
	return action === "mark-testing" ? `${count} ${noun} marked as testing.` : `${count} ${noun} unmarked as testing.`;
}
function summarizeBulk(items) {
	const summary = {
		done: 0,
		skipped: 0,
		failed: 0
	};
	for (const item of items) summary[item.outcome] += 1;
	return summary;
}
function summaryText(summary) {
	const parts = [`${summary.done} done`];
	if (summary.skipped) parts.push(`${summary.skipped} skipped`);
	if (summary.failed) parts.push(`${summary.failed} failed`);
	return parts.join(", ");
}
//#endregion
//#region src/pages/admin/appointments/SelectionMenu.jsx
var placeBelow = (element) => {
	const box = element.getBoundingClientRect();
	return {
		top: box.bottom + 4,
		left: Math.max(8, Math.min(box.left, window.innerWidth - 200))
	};
};
var CHOOSE = {
	selectPage: "selectPage",
	oneByOne: "enter",
	clear: "clear",
	exit: "exit"
};
function SelectionMenu({ selection, pageCount, variant = "checkbox" }) {
	const [open, setOpen] = useState(false);
	const [position, setPosition] = useState({
		top: 0,
		left: 0
	});
	const anchor = useRef(null);
	const menu = useRef(null);
	const options = menuOptions({
		selecting: selection.selecting,
		selectedCount: selection.count,
		pageCount
	});
	useEffect(() => {
		if (anchor.current && variant === "checkbox") anchor.current.indeterminate = selection.selecting && selection.count > 0 && !selection.allSelected;
	}, [
		variant,
		selection.selecting,
		selection.count,
		selection.allSelected
	]);
	useEffect(() => {
		if (!open) return void 0;
		const close = () => setOpen(false);
		const follow = () => {
			if (!anchor.current || !anchor.current.isConnected) return close();
			setPosition(placeBelow(anchor.current));
		};
		const onKey = (event) => {
			if (event.key === "Escape") {
				close();
				anchor.current?.focus();
			}
		};
		const onDown = (event) => {
			if (!menu.current?.contains(event.target) && !anchor.current?.contains(event.target)) close();
		};
		window.addEventListener("scroll", follow, true);
		window.addEventListener("resize", follow);
		document.addEventListener("keydown", onKey);
		document.addEventListener("mousedown", onDown);
		menu.current?.querySelector("button")?.focus();
		return () => {
			window.removeEventListener("scroll", follow, true);
			window.removeEventListener("resize", follow);
			document.removeEventListener("keydown", onKey);
			document.removeEventListener("mousedown", onDown);
		};
	}, [open]);
	const toggle = (event) => {
		event.preventDefault();
		if (open) return setOpen(false);
		setPosition(placeBelow(anchor.current));
		setOpen(true);
	};
	const choose = (id) => {
		setOpen(false);
		selection[CHOOSE[id]]();
	};
	const popup = open ? createPortal(/* @__PURE__ */ jsx("div", {
		ref: menu,
		className: "adp-bk-menu",
		role: "menu",
		style: {
			top: position.top,
			left: position.left
		},
		children: options.map((option) => /* @__PURE__ */ jsx("button", {
			type: "button",
			role: "menuitem",
			"data-choice": option.id,
			onClick: () => choose(option.id),
			children: option.label
		}, option.id))
	}), document.body) : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [variant === "checkbox" ? /* @__PURE__ */ jsx("input", {
		ref: anchor,
		type: "checkbox",
		className: "adp-bk-headcheck",
		"aria-label": "Selection options",
		"aria-haspopup": "menu",
		"aria-expanded": open,
		checked: selection.selecting && selection.allSelected,
		onClick: toggle,
		onChange: () => {}
	}) : /* @__PURE__ */ jsx("button", {
		ref: anchor,
		type: "button",
		className: "adp-bk-btn",
		"aria-haspopup": "menu",
		"aria-expanded": open,
		onClick: toggle,
		children: selection.selecting ? `Selection (${selection.count})` : "Select"
	}), popup] });
}
//#endregion
//#region src/pages/admin/appointments/BulkBar.jsx
function BulkBar({ count, busy, canCancel = true, onAction, onDone }) {
	const none = count === 0 || busy;
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-bulk",
		role: "toolbar",
		"aria-label": "Bulk actions",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "adp-bk-bulk-count",
				"aria-live": "polite",
				children: selectionText(count)
			}),
			Object.entries(BULK_ACTIONS).filter(([action]) => action !== "cancel" || canCancel).map(([action, { label }]) => /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-bulk-btn",
				"data-bulk": action,
				disabled: none,
				onClick: () => onAction(action),
				children: label
			}, action)),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-bulk-btn adp-bk-bulk-btn--done",
				onClick: onDone,
				disabled: busy,
				children: "Done"
			})
		]
	});
}
//#endregion
//#region src/pages/admin/appointments/CallBadge.jsx
function CallBadge({ summary, row }) {
	if (!summary) return /* @__PURE__ */ jsx("span", {
		className: "adp-bk-call adp-bk-call--none",
		children: "-"
	});
	return /* @__PURE__ */ jsxs(Link, {
		className: `adp-bk-call adp-bk-call--${summary.hasProblem ? "problem" : summary.connected ? "ok" : "idle"}`,
		to: `/admin-dashboard/appointments/${row.id}/call-report`,
		title: summary.firstProblem || (summary.connected ? "Call connected" : "Joined, but never connected"),
		children: [
			/* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: "📞"
			}),
			" ",
			summary.durationLabel || "0s",
			summary.inProgress ? " · live" : "",
			/* @__PURE__ */ jsx("br", {}),
			summary.connected ? "Connected" : "Not connected",
			summary.hasProblem && /* @__PURE__ */ jsxs("span", {
				className: "adp-bk-call-warn",
				children: ["⚠ ", summary.problemCount]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/appointments/BookingsTable.jsx
function getCountryName(value) {
	if (!value) return "";
	return Country.getCountryByCode(value)?.name || value;
}
function SourceLabel({ row }) {
	const group = row.sourceGroup === "Web" || row.sourceGroup === "App" ? row.sourceGroup : "Unknown";
	return /* @__PURE__ */ jsx("span", {
		className: `adp-bk-plat adp-bk-plat--${group.toLowerCase()}`,
		title: row.sourceDetail || void 0,
		children: group
	});
}
function SourcePageCell({ row }) {
	const page = row.sourcePage;
	if (!page) return /* @__PURE__ */ jsx("div", {
		className: "adp-bk-src adp-bk-src--none",
		title: "Not recorded: this booking was made before source tracking started",
		children: "Not recorded"
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-src",
		title: sourcePageText(page),
		children: [
			/* @__PURE__ */ jsx("b", { children: page.name ? `${page.type}:` : page.type }),
			page.name && /* @__PURE__ */ jsx("span", { children: page.name }),
			page.clickedOn && /* @__PURE__ */ jsxs("small", { children: ["on ", page.clickedOn] })
		]
	});
}
function BookingIdCell({ row }) {
	const toast = useToast();
	const fullId = useRef(null);
	const copy = async () => {
		if (await copyText(row.id, {
			select: () => {
				const range = document.createRange();
				range.selectNodeContents(fullId.current);
				const selection = window.getSelection();
				selection.removeAllRanges();
				selection.addRange(range);
			},
			execCopy: () => document.execCommand("copy")
		}) === "copied") toast.success("Booking ID copied");
		else toast.info(`Could not copy automatically. The ID is selected, press Ctrl+C: ${row.id}`);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-idcell",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-idcopy",
				title: "Click to copy the booking ID",
				"aria-label": `Copy booking ID ${row.id}`,
				onClick: copy,
				children: /* @__PURE__ */ jsx("span", {
					className: "adp-booking-id",
					children: shortBookingId(row)
				})
			}),
			/* @__PURE__ */ jsx(SourceLabel, { row }),
			/* @__PURE__ */ jsx("span", {
				ref: fullId,
				className: "adp-bk-fullid",
				children: row.id
			}),
			row.isTesting && /* @__PURE__ */ jsx("span", {
				className: "adp-bk-tag",
				children: "TESTING"
			})
		]
	});
}
function DoctorLink({ row, allowed, busy, className, children }) {
	const [searchParams] = useSearchParams();
	if (busy || !allowed) return /* @__PURE__ */ jsx("button", {
		type: "button",
		className,
		disabled: true,
		children
	});
	return /* @__PURE__ */ jsx(Link, {
		className,
		to: assignUrl(row.id, searchParams.toString()),
		children
	});
}
function DoctorCell({ row, busy }) {
	if (!row.doctorName) return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-doctor",
		children: [/* @__PURE__ */ jsx("strong", {
			className: "adp-bk-nodoc",
			children: "Not assigned"
		}), /* @__PURE__ */ jsx(DoctorLink, {
			row,
			busy,
			allowed: canAssign(row),
			className: "adp-bk-alt adp-bk-assign",
			children: "Assign doctor"
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-doctor",
		title: originalDoctorHint(row) || void 0,
		children: [/* @__PURE__ */ jsx("strong", {
			title: row.doctorName,
			children: row.doctorName
		}), /* @__PURE__ */ jsx(DoctorLink, {
			row,
			busy,
			allowed: canAlternate(row),
			className: "adp-bk-alt",
			children: "Alternate doctor"
		})]
	});
}
function StatusCell({ row, actions }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-statusbox",
		children: [
			/* @__PURE__ */ jsx(StatusPill, { status: row.status }),
			row.rescheduleCount > 0 && /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "adp-rs-tag",
				title: "Show the reschedule history",
				onClick: () => actions.handlers.history(row),
				children: ["Rescheduled ×", row.rescheduleCount]
			}),
			row.doctorName && /* @__PURE__ */ jsxs("span", {
				className: `adp-bk-by${row.assignedBy ? "" : " adp-bk-by--none"}`,
				title: row.assignedBy ? `Assigned by ${row.assignedBy}` : assignedByHint(row),
				children: ["by ", row.assignedBy || "—"]
			})
		]
	});
}
function ActionsCell({ row, actions, busy, isSuperAdmin }) {
	const { handlers } = actions;
	const shown = rowActions(row, { isSuperAdmin });
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-actions",
		children: [
			shown.includes("view") && /* @__PURE__ */ jsx(Link, {
				className: "adp-bk-btn",
				to: `/admin-dashboard/appointments/${row.id}`,
				children: "View"
			}),
			canReschedule(row) && /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-btn adp-bk-btn--outline-ok",
				disabled: busy,
				title: "Move this booking to another date and time",
				onClick: () => handlers.reschedule(row),
				children: "Reschedule"
			}),
			shown.includes("autoComplete") && /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-btn adp-bk-btn--ok",
				disabled: busy,
				onClick: () => handlers.autoComplete(row),
				children: "Auto complete"
			}),
			shown.includes("reactivate") && /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-btn adp-bk-btn--ok",
				disabled: busy,
				title: "Move this booking back to Confirmed",
				onClick: () => handlers.reactivate(row),
				children: "Reactivate"
			}),
			shown.includes("cancel") && /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-bk-btn adp-bk-btn--cancel",
				disabled: busy,
				onClick: () => handlers.cancel(row),
				children: "Cancel"
			})
		]
	});
}
function useIsNarrow(ref, max = CARD_BELOW) {
	const [narrow, setNarrow] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el || typeof ResizeObserver === "undefined") return void 0;
		const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < max));
		observer.observe(el);
		return () => observer.disconnect();
	}, [ref, max]);
	return narrow;
}
function BookingsTable({ rows, page, callSummaries = {}, actions, selection, bulk, isSuperAdmin = false }) {
	const block = useRef(null);
	return /* @__PURE__ */ jsxs("div", {
		ref: block,
		className: "adp-bk-block",
		children: [
			useIsNarrow(block) && /* @__PURE__ */ jsx("div", {
				className: "adp-bk-seltools",
				children: /* @__PURE__ */ jsx(SelectionMenu, {
					selection,
					pageCount: rows.length,
					variant: "button"
				})
			}),
			selection.selecting && /* @__PURE__ */ jsx(BulkBar, {
				count: selection.count,
				busy: bulk.busy,
				canCancel: isSuperAdmin,
				onAction: bulk.start,
				onDone: selection.exit
			}),
			/* @__PURE__ */ jsx("div", {
				className: "adp-table-wrap adp-bk-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: `adp-flow-table adp-bk${selection.selecting ? " adp-bk--selecting" : ""}`,
					children: [
						/* @__PURE__ */ jsxs("colgroup", { children: [
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-num" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-id" }),
							/* @__PURE__ */ jsx("col", {}),
							/* @__PURE__ */ jsx("col", {}),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-c-src" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-booked adp-bk-c-booked" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-consult" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-fee" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-status" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-call adp-bk-c-call" }),
							/* @__PURE__ */ jsx("col", { className: "adp-bk-col-actions" })
						] }),
						/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-num adp-bk-headcell",
								children: /* @__PURE__ */ jsx(SelectionMenu, {
									selection,
									pageCount: rows.length
								})
							}),
							/* @__PURE__ */ jsx("th", { children: "Booking ID" }),
							/* @__PURE__ */ jsx("th", { children: "Patient" }),
							/* @__PURE__ */ jsx("th", { children: "Doctor" }),
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-c-src",
								children: "Source page"
							}),
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-c-booked",
								children: "Booked"
							}),
							/* @__PURE__ */ jsx("th", { children: "Consultation" }),
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-fee",
								children: "Fee"
							}),
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-status",
								children: "Status"
							}),
							/* @__PURE__ */ jsx("th", {
								className: "adp-bk-c-call",
								children: "Call"
							}),
							/* @__PURE__ */ jsx("th", { children: "Actions" })
						] }) }),
						/* @__PURE__ */ jsx("tbody", { children: rows.map((row, index) => {
							const busy = actions.busyId === row.id;
							const consultation = formatConsultation(row.consultation);
							const country = getCountryName(row.patient?.country);
							const patientName = row.patient?.name || "Unknown patient";
							return /* @__PURE__ */ jsxs("tr", {
								className: [
									selection.isSelected(row.id) && "adp-bk-row--selected",
									row.isTesting && "adp-bk-row--testing",
									row.status === "cancelled" && "adp-bk-row--cancelled",
									busy && "adp-bk-row--busy"
								].filter(Boolean).join(" ") || void 0,
								"aria-busy": busy || void 0,
								children: [
									/* @__PURE__ */ jsx("td", {
										className: "adp-sr-cell adp-bk-num",
										"data-label": "#",
										children: selection.selecting ? /* @__PURE__ */ jsx("input", {
											type: "checkbox",
											className: "adp-bk-rowcheck",
											checked: selection.isSelected(row.id),
											onChange: () => selection.toggle(row.id),
											"aria-label": `Select booking ${shortBookingId(row)}`
										}) : /* @__PURE__ */ jsx("span", {
											className: "adp-bk-rownum",
											children: rowNumber(page, index)
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Booking ID",
										children: /* @__PURE__ */ jsx(BookingIdCell, { row })
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Patient",
										className: "adp-bk-cut",
										children: /* @__PURE__ */ jsxs("div", {
											className: "adp-patient-cell",
											children: [/* @__PURE__ */ jsx("strong", {
												title: patientName,
												children: patientName
											}), /* @__PURE__ */ jsx("span", { children: country || "—" })]
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Doctor",
										className: "adp-bk-cut",
										children: /* @__PURE__ */ jsx(DoctorCell, {
											row,
											busy
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Source page",
										className: "adp-bk-cut adp-bk-c-src",
										children: /* @__PURE__ */ jsx(SourcePageCell, { row })
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Booked",
										className: "adp-bk-nowrap adp-bk-date adp-bk-c-booked",
										children: formatBookedOn(row.bookedAt)
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Consultation",
										className: "adp-bk-nowrap adp-bk-date",
										children: consultation ? /* @__PURE__ */ jsxs("span", {
											className: "adp-bk-when",
											children: [consultation.day, consultation.time && /* @__PURE__ */ jsx("span", {
												className: "adp-bk-time",
												children: consultation.time
											})]
										}) : /* @__PURE__ */ jsx("span", {
											className: "adp-bk-muted",
											children: "Not scheduled"
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Fee",
										className: "adp-bk-fee",
										children: formatFee(row.fee, row.currency)
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Status",
										className: "adp-bk-status",
										children: /* @__PURE__ */ jsx(StatusCell, {
											row,
											actions
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Call",
										className: "adp-bk-c-call",
										children: /* @__PURE__ */ jsx(CallBadge, {
											summary: callSummaries[row.id],
											row
										})
									}),
									/* @__PURE__ */ jsx("td", {
										"data-label": "Actions",
										className: "adp-bk-actions-cell",
										children: /* @__PURE__ */ jsx(ActionsCell, {
											row,
											actions,
											busy,
											isSuperAdmin
										})
									})
								]
							}, `${row.kind}:${row.id}`);
						}) })
					]
				})
			})
		]
	});
}
//#endregion
//#region src/pages/admin/appointments/BookingsPager.jsx
function BookingsPager({ page, totalPages, shown, total, onPage }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-bk-foot",
		children: [/* @__PURE__ */ jsx("span", { children: rangeText(page, shown, total) }), totalPages > 1 && /* @__PURE__ */ jsxs("nav", {
			className: "adp-bk-pager",
			"aria-label": "Appointment pages",
			children: [
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "adp-bk-pager-btn",
					"aria-label": "Previous page",
					disabled: page <= 1,
					onClick: () => onPage(page - 1),
					children: [/* @__PURE__ */ jsx("span", {
						className: "adp-bk-pager-text",
						children: "Previous"
					}), /* @__PURE__ */ jsx("span", {
						className: "adp-bk-pager-chev",
						"aria-hidden": "true",
						children: "‹"
					})]
				}),
				pageWindow(page, totalPages).map((p, i) => p === "gap" ? /* @__PURE__ */ jsx("span", {
					className: "adp-bk-pager-gap",
					"aria-hidden": "true",
					children: "…"
				}, `gap-${i}`) : /* @__PURE__ */ jsx("button", {
					type: "button",
					className: `adp-bk-pager-btn${p === page ? " adp-bk-pager-btn--active" : ""}`,
					"aria-current": p === page ? "page" : void 0,
					onClick: () => p !== page && onPage(p),
					children: p
				}, p)),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "adp-bk-pager-btn",
					"aria-label": "Next page",
					disabled: page >= totalPages,
					onClick: () => onPage(page + 1),
					children: [/* @__PURE__ */ jsx("span", {
						className: "adp-bk-pager-text",
						children: "Next"
					}), /* @__PURE__ */ jsx("span", {
						className: "adp-bk-pager-chev",
						"aria-hidden": "true",
						children: "›"
					})]
				})
			]
		})]
	});
}
//#endregion
//#region src/pages/admin/appointments/useAdminBookings.js
function useAdminBookings({ status, source = "all", hideTesting, q, page, limit }) {
	const [state, setState] = useState({
		data: null,
		loading: true,
		error: ""
	});
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let alive = true;
		setState((s) => ({
			...s,
			loading: true,
			error: ""
		}));
		api.get("/api/admin/bookings", { params: {
			status,
			hideTesting,
			page,
			limit,
			...q ? { q } : {},
			...source !== "all" ? { source } : {}
		} }).then((res) => {
			if (alive) setState({
				data: res.data,
				loading: false,
				error: ""
			});
		}).catch((err) => {
			console.error("Failed to load appointments", err);
			if (alive) setState((s) => ({
				...s,
				loading: false,
				error: err.response?.data?.msg || "Failed to load appointments."
			}));
		});
		return () => {
			alive = false;
		};
	}, [
		status,
		source,
		hideTesting,
		q,
		page,
		limit,
		attempt
	]);
	return {
		...state,
		reload: () => setAttempt((n) => n + 1)
	};
}
//#endregion
//#region src/pages/admin/appointments/BulkCancelModal.jsx
function BulkCancelModal({ rows, submitting, onSubmit, onClose }) {
	const [reason, setReason] = useState("");
	const cancellable = eligibleCount("cancel", rows);
	const skipped = rows.length - cancellable;
	const refund = bulkRefundNote(rows.filter((r) => r.paid), "selected");
	const submit = (event) => {
		event.preventDefault();
		if (reason && !submitting) onSubmit({ reason });
	};
	return /* @__PURE__ */ jsx(Modal, {
		open: true,
		onClose,
		dismissible: !submitting,
		title: `Cancel ${rows.length} ${rows.length === 1 ? "booking" : "bookings"}?`,
		role: "alertdialog",
		className: "adp-bk-modal",
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: submit,
			className: "adp-bk-modal-body",
			children: [
				/* @__PURE__ */ jsxs("p", {
					className: "adp-bk-modal-text",
					children: ["The doctors’ slots are released.", skipped > 0 && ` ${skipped} of the selected bookings ${skipped === 1 ? "is" : "are"} already Complete or Cancelled and will be skipped.`]
				}),
				refund && /* @__PURE__ */ jsx("p", {
					className: "adp-bk-modal-warning",
					role: "note",
					children: refund
				}),
				/* @__PURE__ */ jsxs("label", {
					className: "adp-bk-field",
					children: [/* @__PURE__ */ jsx("span", { children: "Reason (applies to all)" }), /* @__PURE__ */ jsxs("select", {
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
						children: submitting ? "Cancelling..." : "Cancel appointments"
					})]
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/appointments/BulkResultModal.jsx
var OUTCOME_LABEL = {
	skipped: "Skipped",
	failed: "Failed"
};
function BulkResultModal({ result, onClose }) {
	const { action, items, summary, refundNote } = result;
	const notDone = items.filter((i) => i.outcome !== "done");
	const done = items.filter((i) => i.outcome === "done");
	return /* @__PURE__ */ jsx(Modal, {
		open: true,
		onClose,
		title: `${BULK_ACTIONS[action].title}: ${summaryText(summary)}`,
		className: "adp-bk-modal",
		children: /* @__PURE__ */ jsxs("div", {
			className: "adp-bk-modal-body",
			"data-testid": "bulk-result",
			children: [
				notDone.length > 0 && /* @__PURE__ */ jsx("ul", {
					className: "adp-bk-results",
					"aria-label": "Not done",
					children: notDone.map((item) => /* @__PURE__ */ jsxs("li", {
						className: `adp-bk-result adp-bk-result--${item.outcome}`,
						children: [/* @__PURE__ */ jsx("span", {
							className: "adp-bk-result-tag",
							children: OUTCOME_LABEL[item.outcome]
						}), /* @__PURE__ */ jsxs("span", {
							className: "adp-bk-result-main",
							children: [/* @__PURE__ */ jsx("b", { children: item.name }), /* @__PURE__ */ jsx("small", { children: item.reason })]
						})]
					}, item.id))
				}),
				done.length > 0 && /* @__PURE__ */ jsxs("details", {
					className: "adp-bk-done",
					open: notDone.length === 0 && done.length <= 8,
					children: [/* @__PURE__ */ jsxs("summary", { children: [
						"Done (",
						done.length,
						")"
					] }), /* @__PURE__ */ jsx("ul", {
						className: "adp-bk-results",
						"aria-label": "Done",
						children: done.map((item) => /* @__PURE__ */ jsxs("li", {
							className: "adp-bk-result adp-bk-result--done",
							children: [/* @__PURE__ */ jsx("span", {
								className: "adp-bk-result-tag",
								children: "Done"
							}), /* @__PURE__ */ jsx("span", {
								className: "adp-bk-result-main",
								children: /* @__PURE__ */ jsx("b", { children: item.name })
							})]
						}, item.id))
					})]
				}),
				refundNote && /* @__PURE__ */ jsx("p", {
					className: "adp-bk-modal-warning",
					role: "note",
					children: refundNote
				}),
				/* @__PURE__ */ jsx("div", {
					className: "hc-modal__actions",
					children: /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "adp-bk-btn adp-bk-btn--ok",
						onClick: onClose,
						autoFocus: true,
						children: "Close"
					})
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/appointments/useBulkActions.js
function useBulkActions({ selection, reload }) {
	const toast = useToast();
	const confirm = useConfirm();
	const [busy, setBusy] = useState(false);
	const [dialog, setDialog] = useState(null);
	const run = async (action, rows, extra = {}) => {
		const rowsById = new Map(rows.map((r) => [r.id, r]));
		setBusy(true);
		try {
			const items = ((await bulk({
				action,
				ids: rows.map((r) => r.id),
				...extra
			})).data.results || []).map((r) => describeBulkResult(r, rowsById));
			const cancelledRows = items.filter((i) => i.outcome === "done").map((i) => rowsById.get(i.id)).filter(Boolean);
			setDialog({
				type: "result",
				result: {
					action,
					items,
					summary: summarizeBulk(items),
					refundNote: action === "cancel" ? bulkRefundNote(cancelledRows, "cancelled") : ""
				}
			});
			selection.clear();
			reload();
			return true;
		} catch (err) {
			toast.error(explainActionError(err).message);
			return false;
		} finally {
			setBusy(false);
		}
	};
	const runTesting = async (action, rows) => {
		const rowsById = new Map(rows.map((r) => [r.id, r]));
		setBusy(true);
		try {
			const items = ((await bulk({
				action,
				ids: rows.map((r) => r.id)
			})).data.results || []).map((r) => describeBulkResult(r, rowsById));
			const summary = summarizeBulk(items);
			const doneIds = items.filter((i) => i.outcome === "done").map((i) => i.id);
			const target = action === "mark-testing";
			const changedIds = doneIds.filter((id) => rowsById.get(id)?.isTesting === true !== target);
			if (summary.skipped || summary.failed) setDialog({
				type: "result",
				result: {
					action,
					items,
					summary,
					refundNote: ""
				}
			});
			if (doneIds.length) {
				const undoAction = TESTING_ACTIONS[action];
				toast.success(testingToastText(action, doneIds.length), {
					duration: UNDO_TOAST_MS,
					action: changedIds.length === 0 ? void 0 : {
						label: "Undo",
						onClick: async () => {
							try {
								await bulk({
									action: undoAction,
									ids: changedIds
								});
								toast.info("Undone.");
							} catch (err) {
								toast.error(explainActionError(err).message);
							} finally {
								reload();
							}
						}
					}
				});
			}
			selection.clear();
			reload();
		} catch (err) {
			toast.error(explainActionError(err).message);
		} finally {
			setBusy(false);
		}
	};
	const start = async (action) => {
		const rows = selection.selectedRows;
		if (rows.length === 0) return;
		if (action === "cancel") {
			setDialog({
				type: "cancel",
				rows
			});
			return;
		}
		if (action === "auto-complete") {
			const can = eligibleCount(action, rows);
			if (can === 0) {
				toast.info("None of the selected bookings can be auto completed: only Assigned or Confirmed ones can.");
				return;
			}
			const skipped = rows.length - can;
			if (await confirm({
				title: `Auto complete ${can} ${can === 1 ? "appointment" : "appointments"}?`,
				message: `They will be marked Complete without waiting for the consultation to close.` + (skipped > 0 ? ` ${skipped} of the selected bookings ${skipped === 1 ? "is" : "are"} not Assigned or Confirmed and will be skipped.` : ""),
				confirmText: "Mark complete",
				className: "adp-confirm"
			})) run(action, rows);
			return;
		}
		runTesting(action, rows);
	};
	return {
		busy,
		dialog,
		start,
		submitCancel: (choice) => run("cancel", dialog.rows, choice),
		closeDialog: () => {
			if (!busy) setDialog(null);
		}
	};
}
//#endregion
//#region src/pages/admin/appointments/useSelection.js
function useSelection({ rows, resetKey }) {
	const [selecting, setSelecting] = useState(false);
	const [selected, setSelected] = useState(() => /* @__PURE__ */ new Set());
	useEffect(() => {
		setSelected((current) => current.size ? /* @__PURE__ */ new Set() : current);
	}, [resetKey]);
	useEffect(() => {
		setSelected((current) => pruneSelection(current, rows));
	}, [rows]);
	const enter = useCallback(() => setSelecting(true), []);
	const clear = useCallback(() => setSelected(/* @__PURE__ */ new Set()), []);
	const exit = useCallback(() => {
		setSelecting(false);
		setSelected(/* @__PURE__ */ new Set());
	}, []);
	const selectPage = useCallback(() => {
		setSelecting(true);
		setSelected(new Set(rows.map((r) => r.id)));
	}, [rows]);
	const toggle = useCallback((id) => {
		setSelected((current) => {
			const next = new Set(current);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}, []);
	return useMemo(() => ({
		selecting,
		selected,
		count: selected.size,
		allSelected: rows.length > 0 && selected.size === rows.length,
		isSelected: (id) => selected.has(id),
		selectedRows: rows.filter((r) => selected.has(r.id)),
		enter,
		exit,
		clear,
		selectPage,
		toggle
	}), [
		selecting,
		selected,
		rows,
		enter,
		exit,
		clear,
		selectPage,
		toggle
	]);
}
//#endregion
//#region src/pages/admin/appointments/useCallSummaries.js
function useCallSummaries(rows) {
	const [summaries, setSummaries] = useState({});
	const idsKey = useMemo(() => rows.map((row) => row.id).join(","), [rows]);
	useEffect(() => {
		const ids = idsKey ? idsKey.split(",") : [];
		if (ids.length === 0) return void 0;
		let alive = true;
		const chunks = [];
		for (let i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
		Promise.all(chunks.map((chunk) => api.post("/api/call-reports/summaries", { ids: chunk }).then((res) => res.data?.summaries || {}).catch(() => ({})))).then((parts) => {
			if (alive) setSummaries(Object.assign({}, ...parts));
		});
		return () => {
			alive = false;
		};
	}, [idsKey]);
	return summaries;
}
//#endregion
//#region src/pages/admin/AdminAppointments.jsx
var SEARCH_DELAY_MS = 300;
function AdminAppointments() {
	const [searchParams, setSearchParams] = useSearchParams();
	const tab = tabFromParam(searchParams.get("tab"));
	const hideTesting = searchParams.get("hideTesting") === "1";
	const source = sourceFromParam(searchParams.get("source"));
	const page = pageFromParam(searchParams.get("page"));
	const [searchText, setSearchText] = useState("");
	const [q, setQ] = useState("");
	const timer = useRef(null);
	useEffect(() => () => clearTimeout(timer.current), []);
	const { data, loading, error, reload } = useAdminBookings({
		status: tab,
		source,
		hideTesting,
		q,
		page,
		limit: 25
	});
	const actions = useBookingActions({ reload });
	const isSuperAdmin = useAdmin()?.admin?.role === "superadmin";
	const setView = (next) => {
		const view = {
			tab,
			source,
			hideTesting,
			page,
			...next
		};
		const params = {};
		if (view.tab !== "upcoming") params.tab = view.tab;
		if (view.source !== "all") params.source = view.source;
		if (view.hideTesting) params.hideTesting = "1";
		if (view.page > 1) params.page = String(view.page);
		setSearchParams(params);
	};
	const onSearch = (event) => {
		const value = event.target.value;
		setSearchText(value);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setQ(value.trim()), SEARCH_DELAY_MS);
		if (page > 1) setView({ page: 1 });
	};
	const rows = data?.items || [];
	const callSummaries = useCallSummaries(rows);
	const firstLoad = loading && !data;
	const selection = useSelection({
		rows,
		resetKey: `${tab}|${source}|${hideTesting}|${q}|${page}`
	});
	const bulk = useBulkActions({
		selection,
		reload
	});
	useEffect(() => {
		if (!loading && data && rows.length === 0 && data.total > 0 && page > 1) setView({ page: Math.max(1, data.totalPages || 1) });
	}, [loading, data]);
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-page adp-bk-page",
		children: [
			/* @__PURE__ */ jsxs("section", {
				className: "adp-card adp-bk-card",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "adp-card-header",
					children: [/* @__PURE__ */ jsx(BookingTabs, {
						tab,
						counts: data?.counts,
						hideTesting,
						onTab: (next) => setView({
							tab: next,
							page: 1
						}),
						onToggleHideTesting: () => setView({
							hideTesting: !hideTesting,
							page: 1
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-bk-find",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "adp-bk-source",
							children: ["Source", /* @__PURE__ */ jsx("select", {
								value: source,
								onChange: (event) => setView({
									source: event.target.value,
									page: 1
								}),
								children: SOURCE_FILTERS.map(([key, label]) => /* @__PURE__ */ jsx("option", {
									value: key,
									children: label
								}, key))
							})]
						}), /* @__PURE__ */ jsxs("label", {
							className: "adp-search",
							"aria-label": "Search appointments",
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2",
								children: [/* @__PURE__ */ jsx("circle", {
									cx: "11",
									cy: "11",
									r: "8"
								}), /* @__PURE__ */ jsx("line", {
									x1: "21",
									y1: "21",
									x2: "16.65",
									y2: "16.65"
								})]
							}), /* @__PURE__ */ jsx("input", {
								placeholder: "Search patient, doctor, source page, booking ID...",
								value: searchText,
								maxLength: 100,
								onChange: onSearch
							})]
						})]
					})]
				}), firstLoad ? /* @__PURE__ */ jsxs("div", {
					className: "adp-loading",
					children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading appointments..." })]
				}) : error && !data ? /* @__PURE__ */ jsxs("div", {
					className: "adp-empty",
					children: [
						/* @__PURE__ */ jsx("h3", { children: "Could not load appointments" }),
						/* @__PURE__ */ jsx("p", { children: error }),
						/* @__PURE__ */ jsx(RetryButton, { onRetry: reload })
					]
				}) : rows.length === 0 && !loading ? /* @__PURE__ */ jsxs("div", {
					className: "adp-empty",
					children: [/* @__PURE__ */ jsx("h3", { children: "No appointments found" }), /* @__PURE__ */ jsx("p", { children: q ? "No appointments match your search." : `No ${TAB_LABELS[tab].toLowerCase()} appointments${source !== "all" ? " from this source" : ""}${hideTesting ? " (testing hidden)" : ""}.` })]
				}) : /* @__PURE__ */ jsxs("div", {
					className: loading ? "adp-bk-loading" : void 0,
					"aria-busy": loading,
					children: [
						error && /* @__PURE__ */ jsxs("div", {
							className: "adp-bk-error",
							role: "alert",
							children: [
								error,
								" ",
								/* @__PURE__ */ jsx(RetryButton, { onRetry: reload })
							]
						}),
						/* @__PURE__ */ jsx(BookingsTable, {
							rows,
							page,
							callSummaries,
							actions,
							selection,
							bulk,
							isSuperAdmin
						}),
						/* @__PURE__ */ jsx(BookingsPager, {
							page,
							totalPages: data?.totalPages || 1,
							shown: rows.length,
							total: data?.total || 0,
							onPage: (next) => setView({ page: next })
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx(BookingActionModals, { actions }),
			bulk.dialog?.type === "cancel" && /* @__PURE__ */ jsx(BulkCancelModal, {
				rows: bulk.dialog.rows,
				submitting: bulk.busy,
				onSubmit: bulk.submitCancel,
				onClose: bulk.closeDialog
			}),
			bulk.dialog?.type === "result" && /* @__PURE__ */ jsx(BulkResultModal, {
				result: bulk.dialog.result,
				onClose: bulk.closeDialog
			})
		]
	});
}
//#endregion
export { AdminAppointments as default };
