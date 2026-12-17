import { t as api } from "./api-Hy3yifFV.js";
//#region src/pages/admin/appointments/bookingApi.js
var post = (id, action, body = {}) => api.post(`/api/admin/bookings/${id}/${action}`, body);
var assignDoctor = (id, { doctorId, appointmentTime }) => post(id, "assign-doctor", {
	doctorId,
	...appointmentTime ? { appointmentTime } : {}
});
var alternateDoctor = (id, { doctorId }) => post(id, "alternate-doctor", { doctorId });
var revertDoctor = (id) => post(id, "revert-doctor");
var reactivateBooking = (id) => post(id, "reactivate");
var autoCompleteBooking = (id) => post(id, "auto-complete");
var cancelBooking = (id, { reason }) => post(id, "cancel", { reason });
var bulk = ({ action, ids, reason }) => api.post("/api/admin/bookings/bulk", {
	action,
	ids,
	...reason ? { reason } : {}
});
var rescheduleBooking = (id, body) => post(id, "reschedule", body);
var getRescheduleSlots = (id, date) => api.get(`/api/admin/bookings/${id}/reschedule-slots`, { params: date ? { date } : {} });
var getRescheduleHistory = (id) => api.get(`/api/admin/bookings/${id}/reschedule-history`);
var getBookingRow = (id) => api.get(`/api/admin/bookings/${id}`);
var TAB_ORDER = [
	"all",
	"upcoming",
	"assigned",
	"pending",
	"confirmed",
	"complete",
	"cancelled",
	"testing"
];
var TAB_LABELS = {
	all: "All",
	upcoming: "Upcoming",
	assigned: "Assigned",
	pending: "Pending",
	confirmed: "Confirmed",
	complete: "Complete",
	cancelled: "Cancelled",
	testing: "Testing"
};
var DEFAULT_TAB = "upcoming";
var STATUS_META = {
	upcoming: {
		label: "Upcoming",
		bg: "#e0f2fe",
		color: "#0369a1"
	},
	assigned: {
		label: "Assigned",
		bg: "#ede9fe",
		color: "#6d28d9"
	},
	pending: {
		label: "Pending",
		bg: "#fff2d6",
		color: "#9a6200"
	},
	confirmed: {
		label: "Confirmed",
		bg: "#e3edfc",
		color: "#1f5fbf"
	},
	complete: {
		label: "Complete",
		bg: "#dcfce7",
		color: "#15803d"
	},
	cancelled: {
		label: "Cancelled",
		bg: "#fde7e4",
		color: "#b4372f"
	}
};
var isClosed = (status) => status === "complete" || status === "cancelled";
var CARD_BELOW = 1e3;
var SOURCE_FILTERS = [
	["all", "All"],
	["web", "Web"],
	["app", "App"],
	["unknown", "Unknown"]
];
var sourceFromParam = (value) => SOURCE_FILTERS.some(([key]) => key === value) ? value : "all";
function sourcePageText(page) {
	if (!page) return "Not recorded";
	const head = page.name ? `${page.type}: ${page.name}` : page.type;
	return page.clickedOn ? `${head} (clicked on ${page.clickedOn})` : head;
}
var tabFromParam = (value) => TAB_ORDER.includes(value) ? value : DEFAULT_TAB;
function pageFromParam(value) {
	const n = Number(value);
	return Number.isInteger(n) && n >= 1 ? n : 1;
}
var rowNumber = (page, index) => (page - 1) * 25 + index + 1;
function rangeText(page, shown, total) {
	if (!total || !shown) return "";
	const from = (page - 1) * 25 + 1;
	return `Showing ${from}–${from + shown - 1} of ${total}`;
}
function pageWindow(current, total) {
	const sorted = [...new Set([
		1,
		total,
		current - 1,
		current,
		current + 1
	])].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
	const out = [];
	sorted.forEach((p, i) => {
		if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
		out.push(p);
	});
	return out;
}
var DAY_FORMAT = {
	day: "numeric",
	month: "short",
	year: "numeric"
};
function formatBookedOn(iso) {
	if (!iso) return "—";
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", DAY_FORMAT);
}
function formatConsultation(consultation) {
	if (!consultation?.date) return null;
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(consultation.date);
	if (!match) return {
		day: String(consultation.date),
		time: consultation.time || ""
	};
	return {
		day: new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toLocaleDateString("en-GB", DAY_FORMAT),
		time: consultation.time || ""
	};
}
var currencyCode = (currency) => {
	const code = String(currency || "usd").toUpperCase();
	return [
		"USD",
		"EUR",
		"GBP",
		"INR"
	].includes(code) ? code : "USD";
};
function formatFee(value, currency = "usd") {
	const amount = Number(value);
	if (!Number.isFinite(amount) || amount <= 0) return "—";
	const code = currencyCode(currency);
	return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en-US", {
		style: "currency",
		currency: code,
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(amount);
}
var shortBookingId = (row) => `…${row.shortId || String(row.id).slice(-8).toUpperCase()}`;
function assignedByHint(row) {
	if (!row.doctorName || row.assignedBy) return "";
	return row.status === "assigned" || row.kind === "category" ? "Assigned before tracking started" : "No admin assignment recorded: booked directly with the doctor, or assigned before tracking started";
}
var originalDoctorHint = (row) => row.originalDoctorName ? `Originally with ${row.originalDoctorName}` : "";
var CANCEL_REASONS = [
	"Patient requested",
	"Doctor unavailable",
	"Payment failed",
	"Duplicate booking",
	"Testing booking"
];
var GATEWAY_NAMES = {
	stripe: "Stripe",
	paypal: "PayPal",
	razorpay: "Razorpay"
};
function refundWarning(row) {
	const name = GATEWAY_NAMES[String(row?.paymentGateway || "").toLowerCase()];
	const code = currencyCode(row?.currency);
	const paid = code !== "USD" ? ` (${Number(row?.fee) > 0 ? formatFee(row.fee, code) : code})` : "";
	return name ? `This booking was paid${paid}. Refund it in ${name}.` : `This booking was paid${paid}. Refund it with the payment provider.`;
}
var hasDoctor = (row) => Boolean(row.doctorName);
var canAssign = (row) => !hasDoctor(row) && !isClosed(row.status);
var canAlternate = (row) => hasDoctor(row) && !isClosed(row.status);
var canReactivate = (row) => hasDoctor(row) && row.status === "complete";
var canAutoComplete = (row) => hasDoctor(row) && ["assigned", "confirmed"].includes(row.status);
var canCancel = (row) => !isClosed(row.status);
var canReschedule = (row) => !isClosed(row.status);
function rowActions(row, { isSuperAdmin = false } = {}) {
	const out = ["view"];
	if (canAutoComplete(row)) out.push("autoComplete");
	if (canReactivate(row)) out.push("reactivate");
	if (isSuperAdmin && canCancel(row)) out.push("cancel");
	return out;
}
function toTime12(value) {
	const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || "").trim());
	if (!match) return "";
	const hours = Number(match[1]);
	if (hours > 23 || Number(match[2]) > 59) return "";
	const period = hours >= 12 ? "PM" : "AM";
	return `${String(hours % 12 || 12).padStart(2, "0")}:${match[2]} ${period}`;
}
function toTime24(display) {
	const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(display || "").trim());
	if (!match) return "";
	let hours = Number(match[1]) % 12;
	if (match[3].toUpperCase() === "PM") hours += 12;
	return `${String(hours).padStart(2, "0")}:${match[2]}`;
}
function explainActionError(err) {
	const status = err?.response?.status;
	const data = err?.response?.data;
	if (status === 409 && ![
		"slot_taken",
		"closed",
		"no_doctor",
		"status"
	].includes(data?.code)) return {
		message: "This booking was already updated, refreshing",
		refresh: true
	};
	if (data?.msg) return {
		message: data.msg,
		refresh: false
	};
	if (!err?.response) return {
		message: "Could not reach the server. Check your connection and try again.",
		refresh: false
	};
	return {
		message: "Something went wrong. Please try again.",
		refresh: false
	};
}
//#endregion
export { toTime12 as A, reactivateBooking as B, refundWarning as C, sourceFromParam as D, shortBookingId as E, bulk as F, revertDoctor as H, cancelBooking as I, getBookingRow as L, alternateDoctor as M, assignDoctor as N, sourcePageText as O, autoCompleteBooking as P, getRescheduleHistory as R, rangeText as S, rowNumber as T, rescheduleBooking as V, formatConsultation as _, STATUS_META as a, pageFromParam as b, assignedByHint as c, canAutoComplete as d, canCancel as f, formatBookedOn as g, explainActionError as h, SOURCE_FILTERS as i, toTime24 as j, tabFromParam as k, canAlternate as l, currencyCode as m, CARD_BELOW as n, TAB_LABELS as o, canReschedule as p, DEFAULT_TAB as r, TAB_ORDER as s, CANCEL_REASONS as t, canAssign as u, formatFee as v, rowActions as w, pageWindow as x, originalDoctorHint as y, getRescheduleSlots as z };
