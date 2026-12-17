import { t as api } from "./api-Hy3yifFV.js";
import { t as Modal } from "./Modal-CB7MLupF.js";
import { p as useToast } from "../entry-server.js";
import { t as RetryButton } from "./RetryButton-CH53e589.js";
import { t as copyText } from "./copyText-Df8i_pGj.js";
import { useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
var TAB_ORDER = [
	"all",
	"unpaid",
	"paid",
	"on_hold",
	"not_payable"
];
var TAB_LABELS = {
	all: "All",
	unpaid: "Unpaid",
	paid: "Paid",
	on_hold: "On hold",
	not_payable: "Not payable"
};
var STATUS_OPTIONS = TAB_ORDER.filter((key) => key !== "all").map((key) => [key, TAB_LABELS[key]]);
var VIEWS = ["auto", "manual"];
var viewFromParam = (value) => VIEWS.includes(value) ? value : "auto";
var tabFromParam = (value) => TAB_ORDER.includes(value) ? value : "all";
var monthFromParam = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value || "") ? value : "";
function pageFromParam(value) {
	const n = Number(value);
	return Number.isInteger(n) && n >= 1 ? n : 1;
}
function viewToParams({ view, tab, month, page }) {
	const params = {};
	if (view && view !== "auto") params.view = view;
	if (tab && tab !== "all") params.tab = tab;
	if (month) params.month = month;
	if (page > 1) params.page = String(page);
	return params;
}
var formatSigned = (cents, currency = "usd") => `${cents < 0 ? "-" : ""}${formatMoney(Math.abs(cents), currency)}`;
function moneyByCurrency(byCurrency, pick, { signed = false } = {}) {
	const buckets = byCurrency || {};
	const shown = MONEY_CURRENCIES.filter((c) => c === "usd" || Object.values(buckets[c] || {}).some((v) => Number(v)));
	const one = (c) => {
		const cents = Number(pick(buckets[c] || {})) || 0;
		return signed ? formatSigned(cents, c) : formatMoney(cents, c);
	};
	return shown.length === 1 ? one("usd") : shown.map((c) => `${c.toUpperCase()} ${one(c)}`).join(" · ");
}
var totalsMoney = (totals, key) => moneyByCurrency(totals?.byCurrency, (bucket) => bucket[key]);
var usdTotals = (totals) => totals ? {
	rows: totals.rows,
	...totals.byCurrency?.usd || {}
} : totals;
function summaryBoxes(view, summary) {
	if (!summary) return [];
	const manual = view === "manual";
	const by = summary.byCurrency || {};
	const negativeMargin = MONEY_CURRENCIES.some((c) => Number(by[c]?.marginCents) < 0);
	return [
		{
			key: "received",
			label: manual ? "Received from companies" : "Received from patients",
			text: moneyByCurrency(by, (b) => b.receivedCents),
			tone: "ok"
		},
		{
			key: "toPay",
			label: "To pay providers",
			text: moneyByCurrency(by, (b) => b.toPayCents),
			tone: "warn"
		},
		{
			key: "margin",
			label: "Our margin",
			text: moneyByCurrency(by, (b) => b.marginCents, { signed: true }),
			tone: negativeMargin ? "neg" : ""
		}
	];
}
var MONEY_CURRENCIES = [
	"usd",
	"eur",
	"gbp",
	"inr"
];
var CURRENCY_SYMBOLS = {
	usd: "$",
	eur: "€",
	gbp: "£",
	inr: "₹"
};
var currencyOf = (row) => {
	const code = String(row?.currency || "usd").toLowerCase();
	return MONEY_CURRENCIES.includes(code) ? code : "usd";
};
var formatMoney = (cents, currency = "usd") => {
	const code = MONEY_CURRENCIES.includes(String(currency).toLowerCase()) ? String(currency).toLowerCase() : "usd";
	return `${CURRENCY_SYMBOLS[code]}${((Number.isFinite(cents) ? cents : 0) / 100).toLocaleString(code === "inr" ? "en-IN" : "en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}`;
};
var centsToInput = (cents) => Number.isFinite(cents) ? (cents / 100).toFixed(2) : "";
function cleanFeeInput(text) {
	const value = String(text ?? "").trim().replace(/^\$\s*/, "");
	if (value === "") return {
		ok: true,
		value: ""
	};
	return /^\d{1,7}(\.\d{1,2})?$/.test(value) ? {
		ok: true,
		value
	} : {
		ok: false,
		value
	};
}
function sameFee(typed, cents) {
	if (typed === "") return cents === null || cents === void 0;
	return Number.isFinite(cents) && Math.round(Number(typed) * 100) === cents;
}
var MONTHS_SHORT = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
var thisMonth = (now = /* @__PURE__ */ new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
function stepMonth(month, delta) {
	const [y, m] = month.split("-").map(Number);
	const index = y * 12 + (m - 1) + delta;
	return `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, "0")}`;
}
var monthOf = (year, index) => `${year}-${String(index + 1).padStart(2, "0")}`;
function arrowTarget(month, direction, { months = [], now = thisMonth() } = {}) {
	if (!month) {
		if (direction > 0) return null;
		return [...months].filter((m) => m <= now).sort().at(-1) || now;
	}
	const next = stepMonth(month, direction);
	return next > now ? null : next;
}
var MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
var MONTHS_LONG = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December"
];
function formatDay(day) {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || "");
	return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "—";
}
function formatMonth(month) {
	const m = /^(\d{4})-(\d{2})$/.exec(month || "");
	return m ? `${MONTHS_LONG[Number(m[2]) - 1]} ${m[1]}` : month || "";
}
function formatBooked(value) {
	const d = value ? new Date(value) : null;
	if (!d || Number.isNaN(d.getTime())) return "—";
	return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
var isManual = (row) => row?.kind === "manual";
var idText = (row) => isManual(row) ? row.shortId : `…${String(row.id || "").slice(-8).toUpperCase()}`;
function sourceLabel(row) {
	const group = row?.sourceGroup || "Unknown";
	return {
		text: group,
		tone: group.toLowerCase(),
		title: row?.sourceDetail || ""
	};
}
function feeCharged(row) {
	const charged = row.feeChargedCents ?? 0;
	const paid = row.amountPaidCents ?? 0;
	const currency = currencyOf(row);
	return {
		main: formatMoney(charged, currency),
		paid: paid !== charged ? `paid ${formatMoney(paid, currency)}` : ""
	};
}
var FEE_PLACEHOLDER = "0.00";
var totalsText = (rows) => `Totals for ${rows} row${rows === 1 ? "" : "s"}`;
function rangeText(page, shown, total, limit = 25) {
	if (!total || !shown) return "";
	const from = (page - 1) * limit + 1;
	return `Showing ${from}–${from + shown - 1} of ${total}`;
}
var rowNumber = (page, index, limit = 25) => (page - 1) * limit + index + 1;
var replaceRow = (items, fresh) => items.map((row) => row.kind === fresh.kind && row.id === fresh.id ? fresh : row);
var rowKey = (row) => `${row.kind}:${row.id}`;
function saveErrorText(error) {
	return error?.response?.data?.msg || (error?.response ? "Couldn't save. Try again." : "Couldn't save. Check your connection and try again.");
}
var isStale = (error) => error?.response?.status === 409 && error.response.data?.code === "stale";
function downloadName(header, fallbackDay = "") {
	const m = /filename="?([^";]+)"?/i.exec(header || "");
	return m ? m[1] : `entries${fallbackDay ? `-${fallbackDay}` : ""}.csv`;
}
var SERVICE_TYPES = [
	["house_call", "House call"],
	["teleconsultation", "Teleconsultation"],
	["others", "Others"]
];
var CASE_STATUSES = [
	["open", "Open"],
	["in_progress", "In progress"],
	["completed", "Completed"],
	["cancelled", "Cancelled"]
];
var MR_STATUSES = [["pending", "Pending"], ["received", "Received"]];
var SENT_STATUSES = [["not_sent", "Not sent"], ["sent", "Sent"]];
var PAYMENT_RECEIVED = [
	["not_received", "Not received"],
	["partly_received", "Partly received"],
	["received", "Received"]
];
var PAYMENT_TO_PROVIDER = [
	["unpaid", "Unpaid"],
	["on_hold", "On hold"],
	["paid", "Paid"],
	["not_payable", "Not payable"]
];
var MAX_FEEDBACK = 1e3;
var LOCKED_WHEN_PAID = [
	"date",
	"company",
	"caseNumber",
	"serviceType",
	"otherService",
	"caseStatus",
	"serviceProvider",
	"providerNumber",
	"patientName",
	"country",
	"contactNumber",
	"consultationFee",
	"doctorFee"
];
var newForm = (today) => ({
	date: today,
	company: "",
	caseNumber: "",
	serviceType: "teleconsultation",
	otherService: "",
	caseStatus: "open",
	serviceProvider: "",
	providerNumber: "",
	patientName: "",
	country: "",
	contactNumber: "",
	consultationFee: "",
	doctorFee: "",
	mrStatus: "pending",
	mrSentToCompany: "not_sent",
	invoiceSent: "not_sent",
	paymentReceived: "not_received",
	paymentReceivedDate: "",
	paymentToProvider: "unpaid",
	paidDateToProvider: "",
	feedbackSent: "",
	feedbackReceived: "",
	comment: ""
});
var formFromRow = (row) => ({
	...newForm(""),
	...row.manual?.form || {}
});
function changeField(form, key, value, today) {
	const next = {
		...form,
		[key]: value
	};
	if (key === "paymentReceived") next.paymentReceivedDate = value === "not_received" ? "" : form.paymentReceivedDate || today;
	if (key === "paymentToProvider" && value === "paid" && !form.paidDateToProvider) next.paidDateToProvider = today;
	return next;
}
var phoneOk = (text) => text.length <= 20 && /^[0-9 +\-()]*$/.test(text);
var cents = (text) => {
	const clean = cleanFeeInput(text);
	return clean.ok && clean.value !== "" ? Math.round(Number(clean.value) * 100) : null;
};
function calculation(form) {
	const consult = cents(form.consultationFee);
	const doctor = cents(form.doctorFee);
	if (consult === null || doctor === null) return {
		empty: true,
		text: "—",
		percent: "",
		negative: false
	};
	const margin = consult - doctor;
	return {
		empty: false,
		text: `${margin < 0 ? "-" : ""}${formatMoney(Math.abs(margin))}`,
		percent: consult > 0 ? `${(Math.round(margin / consult * 1e3) / 10).toFixed(1)}%` : "",
		negative: margin < 0
	};
}
function formProblem(form) {
	if (!form.date) return "Enter the date of the case.";
	if (form.serviceType === "others" && !form.otherService.trim()) return "Describe the other service.";
	if (!form.serviceProvider.trim()) return "Enter the service provider.";
	if (!phoneOk(form.providerNumber.trim())) return "The service provider number can have digits, spaces and + - ( ) only, up to 20 characters.";
	if (!form.patientName.trim()) return "Enter the patient's name.";
	if (!phoneOk(form.contactNumber.trim())) return "The contact number can have digits, spaces and + - ( ) only, up to 20 characters.";
	const fee = cleanFeeInput(form.consultationFee);
	if (!fee.ok || fee.value === "") return "Enter the consultation fee as a number, like 49.00 (0 is fine).";
	if (!cleanFeeInput(form.doctorFee).ok) return "The doctor's fee must be a number, like 36.75.";
	if (form.paymentToProvider === "paid") {
		if (!(cents(form.doctorFee) > 0)) return "Enter a doctor's fee above 0 before marking this Paid.";
		if (!form.paidDateToProvider) return "Enter the date it was paid to the provider.";
	}
	if (form.paymentReceived !== "not_received" && !form.paymentReceivedDate) return "Enter the date the payment was received.";
	return "";
}
function formBody(form, version) {
	const body = {
		date: form.date,
		company: form.company.trim(),
		caseNumber: form.caseNumber.trim(),
		serviceType: form.serviceType,
		otherService: form.serviceType === "others" ? form.otherService.trim() : "",
		caseStatus: form.caseStatus,
		serviceProvider: form.serviceProvider.trim(),
		providerNumber: form.providerNumber.trim(),
		patientName: form.patientName.trim(),
		country: form.country.trim(),
		contactNumber: form.contactNumber.trim(),
		consultationFee: cleanFeeInput(form.consultationFee).value,
		doctorFee: cleanFeeInput(form.doctorFee).value,
		mrStatus: form.mrStatus,
		mrSentToCompany: form.mrSentToCompany,
		invoiceSent: form.invoiceSent,
		paymentReceived: form.paymentReceived,
		paymentReceivedDate: form.paymentReceived === "not_received" ? "" : form.paymentReceivedDate,
		paymentToProvider: form.paymentToProvider,
		feedbackSent: form.feedbackSent.trim(),
		feedbackReceived: form.feedbackReceived.trim(),
		comment: form.comment.trim()
	};
	if (form.paymentToProvider === "paid") body.paidDateToProvider = form.paidDateToProvider;
	if (version !== void 0) body.version = version;
	return body;
}
//#endregion
//#region src/pages/admin/entries/EntriesSummary.jsx
function EntriesSummary({ view, summary, busy }) {
	const boxes = summaryBoxes(view, summary);
	if (!boxes.length) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "en-sum",
		"aria-label": "Summary",
		"aria-busy": busy || void 0,
		"data-testid": "summary",
		children: boxes.map((box) => /* @__PURE__ */ jsxs("div", {
			className: `en-kpi${box.tone ? ` en-kpi--${box.tone}` : ""}`,
			children: [/* @__PURE__ */ jsx("small", { children: box.label }), /* @__PURE__ */ jsx("b", { children: box.text })]
		}, box.key))
	});
}
//#endregion
//#region src/pages/admin/entries/EntryCells.jsx
var SAVED_SHOWN_MS = 1500;
function useCell({ serverText, run, textOf, onFailure }) {
	const [draft, setDraft] = useState(serverText);
	const [status, setStatus] = useState({
		state: "",
		msg: ""
	});
	const focused = useRef(false);
	const latest = useRef(serverText);
	const timer = useRef(null);
	const alive = useRef(true);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
			clearTimeout(timer.current);
		};
	}, []);
	useEffect(() => {
		latest.current = serverText;
		if (!focused.current) setDraft(serverText);
	}, [serverText]);
	const commit = async (value) => {
		clearTimeout(timer.current);
		setStatus({
			state: "saving",
			msg: ""
		});
		const result = await run(value);
		if (!alive.current) return;
		if (result.ok) {
			setDraft(textOf(result.item));
			setStatus({
				state: "saved",
				msg: ""
			});
			timer.current = setTimeout(() => alive.current && setStatus({
				state: "",
				msg: ""
			}), SAVED_SHOWN_MS);
		} else {
			setDraft(latest.current);
			setStatus({
				state: "err",
				msg: result.msg
			});
			onFailure?.(result);
		}
	};
	const cancel = () => setDraft(latest.current);
	return {
		draft,
		setDraft,
		status,
		commit,
		cancel,
		focus: () => {
			focused.current = true;
			if (status.state === "err") setStatus({
				state: "",
				msg: ""
			});
		},
		blur: () => {
			focused.current = false;
		}
	};
}
function Badge({ status }) {
	if (!status.state) return null;
	const text = {
		saving: "Saving…",
		saved: "Saved",
		err: "Couldn’t save"
	}[status.state];
	return /* @__PURE__ */ jsx("span", {
		className: `en-st en-st--${status.state}`,
		title: status.msg || void 0,
		role: status.state === "err" ? "alert" : "status",
		children: text
	});
}
var onEnterBlur = (event) => {
	if (event.key === "Enter") {
		event.preventDefault();
		event.currentTarget.blur();
	} else if (event.key === "Escape") {
		event.currentTarget.dataset.cancel = "1";
		event.currentTarget.blur();
	}
};
function FeeCell({ row, save, disabled }) {
	const serverText = centsToInput(row.entry.doctorFeeCents);
	const cell = useCell({
		serverText,
		run: (value) => save(row, "doctorFee", value),
		textOf: (item) => centsToInput(item.entry.doctorFeeCents)
	});
	const finish = (event) => {
		cell.blur();
		if (event.currentTarget.dataset.cancel) {
			delete event.currentTarget.dataset.cancel;
			cell.cancel();
			return;
		}
		const clean = cleanFeeInput(cell.draft);
		if (!clean.ok) return;
		if (sameFee(clean.value, row.entry.doctorFeeCents)) {
			cell.setDraft(serverText);
			return;
		}
		cell.commit(clean.value);
	};
	const invalid = !cleanFeeInput(cell.draft).ok;
	return /* @__PURE__ */ jsxs("div", {
		className: "en-cell",
		children: [/* @__PURE__ */ jsx("input", {
			className: "en-fee-in",
			inputMode: "decimal",
			value: cell.draft,
			placeholder: FEE_PLACEHOLDER,
			"aria-label": "Doctor fee",
			"aria-invalid": invalid || void 0,
			disabled,
			onFocus: cell.focus,
			onChange: (event) => cell.setDraft(event.target.value),
			onBlur: finish,
			onKeyDown: onEnterBlur
		}), invalid ? /* @__PURE__ */ jsx("span", {
			className: "en-st en-st--err",
			role: "alert",
			children: "Use a number like 74.25"
		}) : /* @__PURE__ */ jsx(Badge, { status: cell.status })]
	});
}
function StatusCell({ row, save, disabled }) {
	const cell = useCell({
		serverText: row.entry.paidStatus,
		run: (value) => save(row, "paidStatus", value),
		textOf: (item) => item.entry.paidStatus
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "en-cell",
		children: [/* @__PURE__ */ jsx("select", {
			className: `en-ps en-ps--${cell.draft}`,
			value: cell.draft,
			"aria-label": "Paid status",
			disabled,
			onFocus: cell.focus,
			onBlur: cell.blur,
			onChange: (event) => {
				const value = event.target.value;
				cell.setDraft(value);
				cell.commit(value);
			},
			children: STATUS_OPTIONS.map(([key, label]) => /* @__PURE__ */ jsx("option", {
				value: key,
				children: label
			}, key))
		}), /* @__PURE__ */ jsx(Badge, { status: cell.status })]
	});
}
function PaidOnCell({ row, save, disabled }) {
	const cell = useCell({
		serverText: row.entry.paidOn,
		run: (value) => save(row, "paidOn", value),
		textOf: (item) => item.entry.paidOn
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "en-cell",
		children: [/* @__PURE__ */ jsx("input", {
			type: "date",
			value: cell.draft,
			"aria-label": "Paid on",
			disabled,
			onFocus: cell.focus,
			onBlur: cell.blur,
			onChange: (event) => {
				const value = event.target.value;
				cell.setDraft(value);
				if (value !== row.entry.paidOn) cell.commit(value);
			}
		}), /* @__PURE__ */ jsx(Badge, { status: cell.status })]
	});
}
function CommentCell({ row, save, disabled }) {
	const cell = useCell({
		serverText: row.entry.comment,
		run: (value) => save(row, "comment", value),
		textOf: (item) => item.entry.comment
	});
	const finish = (event) => {
		cell.blur();
		if (event.currentTarget.dataset.cancel) {
			delete event.currentTarget.dataset.cancel;
			cell.cancel();
			return;
		}
		const value = cell.draft.trim();
		if (value === row.entry.comment) {
			cell.setDraft(row.entry.comment);
			return;
		}
		cell.commit(value);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "en-cell",
		children: [/* @__PURE__ */ jsx("input", {
			value: cell.draft,
			placeholder: disabled ? "" : "Add a note",
			maxLength: 500,
			"aria-label": "Comment",
			title: cell.draft || void 0,
			disabled,
			onFocus: cell.focus,
			onChange: (event) => cell.setDraft(event.target.value),
			onBlur: finish,
			onKeyDown: onEnterBlur
		}), /* @__PURE__ */ jsx(Badge, { status: cell.status })]
	});
}
//#endregion
//#region src/pages/admin/entries/EntriesTable.jsx
function EntriesTable({ rows, page, totals, save }) {
	return /* @__PURE__ */ jsx("div", {
		className: "en-scroll",
		children: /* @__PURE__ */ jsxs("table", {
			className: "en-table",
			children: [
				/* @__PURE__ */ jsxs("colgroup", { children: [
					/* @__PURE__ */ jsx("col", { className: "en-w-num" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-id" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-bk" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-cd" }),
					/* @__PURE__ */ jsx("col", {}),
					/* @__PURE__ */ jsx("col", {}),
					/* @__PURE__ */ jsx("col", { className: "en-w-fee" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-df" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-ps" }),
					/* @__PURE__ */ jsx("col", { className: "en-w-po" }),
					/* @__PURE__ */ jsx("col", {})
				] }),
				/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "#" }),
					/* @__PURE__ */ jsx("th", { children: "Booking ID" }),
					/* @__PURE__ */ jsx("th", {
						className: "en-c-bk",
						children: "Booked"
					}),
					/* @__PURE__ */ jsx("th", { children: "Consultation" }),
					/* @__PURE__ */ jsx("th", { children: "Patient" }),
					/* @__PURE__ */ jsx("th", { children: "Doctor" }),
					/* @__PURE__ */ jsx("th", {
						className: "en-r",
						children: "Fee charged"
					}),
					/* @__PURE__ */ jsx("th", {
						className: "en-ed en-r",
						children: "Doctor fee"
					}),
					/* @__PURE__ */ jsx("th", {
						className: "en-ed",
						children: "Paid status"
					}),
					/* @__PURE__ */ jsx("th", {
						className: "en-ed",
						children: "Paid on"
					}),
					/* @__PURE__ */ jsx("th", {
						className: "en-ed",
						children: "Comment"
					})
				] }) }),
				/* @__PURE__ */ jsx("tbody", { children: rows.map((row, index) => /* @__PURE__ */ jsx(EntryRow, {
					row,
					number: rowNumber(page, index),
					save
				}, rowKey(row))) }),
				/* @__PURE__ */ jsx("tfoot", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", {
						colSpan: 6,
						className: "en-lbl",
						children: totalsText(totals?.rows ?? rows.length)
					}),
					/* @__PURE__ */ jsx("td", {
						className: "en-r",
						"data-l": "Fee charged",
						children: totalsMoney(totals, "feeChargedCents")
					}),
					/* @__PURE__ */ jsx("td", {
						className: "en-r",
						"data-l": "Doctor fee",
						children: totalsMoney(totals, "doctorFeeCents")
					}),
					/* @__PURE__ */ jsx("td", {
						colSpan: 3,
						className: "en-hint",
						children: "Totals cover every matching row, on all pages. Only saved doctor fees are added up. Amounts in different currencies are never added together."
					})
				] }) })
			]
		})
	});
}
function EntryRow({ row, number, save }) {
	const label = sourceLabel(row);
	const fee = feeCharged(row);
	const manual = isManual(row);
	const consultation = row.consultation;
	const countryText = row.patient?.countryName || row.patient?.country || "—";
	return /* @__PURE__ */ jsxs("tr", {
		"data-kind": row.kind,
		"data-id": row.id,
		children: [
			/* @__PURE__ */ jsx("td", {
				className: "en-num",
				children: number
			}),
			/* @__PURE__ */ jsxs("td", {
				"data-l": "Booking ID",
				children: [/* @__PURE__ */ jsx(IdCopy, { row }), /* @__PURE__ */ jsx("span", {
					className: `en-src en-src--${label.tone}`,
					title: label.title,
					children: label.text
				})]
			}),
			/* @__PURE__ */ jsx("td", {
				"data-l": "Booked",
				className: "en-dt en-c-bk",
				children: formatBooked(row.bookedAt)
			}),
			/* @__PURE__ */ jsx("td", {
				"data-l": "Consultation",
				className: "en-dt",
				children: consultation?.date ? /* @__PURE__ */ jsxs(Fragment$1, { children: [formatDay(consultation.date), /* @__PURE__ */ jsx("span", { children: consultation.time || "" })] }) : /* @__PURE__ */ jsx("span", { children: "Not scheduled" })
			}),
			/* @__PURE__ */ jsxs("td", {
				"data-l": "Patient",
				className: "en-nm",
				children: [/* @__PURE__ */ jsx("b", {
					title: row.patient?.name,
					children: row.patient?.name || "—"
				}), /* @__PURE__ */ jsx("span", { children: countryText })]
			}),
			/* @__PURE__ */ jsxs("td", {
				"data-l": "Doctor",
				className: "en-nm",
				children: [row.doctorName ? /* @__PURE__ */ jsx("b", {
					title: row.doctorName,
					children: row.doctorName
				}) : /* @__PURE__ */ jsx("b", {
					className: "en-na",
					children: "Not assigned"
				}), row.doctorChanged && /* @__PURE__ */ jsx("span", {
					className: "en-flag",
					title: "The doctor on this booking changed after the fee was entered",
					children: "⚠ Doctor changed"
				})]
			}),
			/* @__PURE__ */ jsxs("td", {
				"data-l": "Fee charged",
				className: "en-r en-money",
				children: [fee.main, fee.paid && /* @__PURE__ */ jsx("small", { children: fee.paid })]
			}),
			/* @__PURE__ */ jsxs("td", {
				"data-l": "Doctor fee",
				className: "en-ed",
				children: [/* @__PURE__ */ jsx(FeeCell, {
					row,
					save,
					disabled: manual && row.manual?.locked
				}), currencyOf(row) !== "usd" && /* @__PURE__ */ jsx("small", {
					className: "en-cur",
					title: `The doctor fee for this booking is in ${currencyOf(row).toUpperCase()}`,
					children: currencyOf(row).toUpperCase()
				})]
			}),
			/* @__PURE__ */ jsx("td", {
				"data-l": "Paid status",
				className: "en-ed",
				children: /* @__PURE__ */ jsx(StatusCell, {
					row,
					save
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-l": "Paid on",
				className: "en-ed",
				children: /* @__PURE__ */ jsx(PaidOnCell, {
					row,
					save
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-l": "Comment",
				className: "en-ed",
				children: /* @__PURE__ */ jsx(CommentCell, {
					row,
					save
				})
			})
		]
	});
}
function IdCopy({ row }) {
	const toast = useToast();
	const full = useRef(null);
	const text = isManual(row) ? row.shortId : row.id;
	const copy = async () => {
		if (await copyText(text, {
			select: () => {
				const range = document.createRange();
				range.selectNodeContents(full.current);
				const selection = window.getSelection();
				selection.removeAllRanges();
				selection.addRange(range);
			},
			execCopy: () => document.execCommand("copy")
		}) === "copied") toast.success("Booking ID copied");
		else toast.info(`Could not copy automatically. The ID is selected, press Ctrl+C: ${text}`);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
		type: "button",
		className: "en-idcopy",
		title: "Click to copy",
		"aria-label": `Copy booking ID ${text}`,
		onClick: copy,
		children: /* @__PURE__ */ jsx("span", {
			className: "en-bid",
			children: idText(row)
		})
	}), /* @__PURE__ */ jsx("span", {
		ref: full,
		className: "en-fullid",
		children: text
	})] });
}
//#endregion
//#region src/pages/admin/entries/entriesApi.js
var listEntries = (params) => api.get("/api/admin/entries", { params });
var saveEntryField = (kind, id, { field, value, version }) => api.patch(`/api/admin/entries/${kind}/${id}`, {
	field,
	value,
	version
});
var createManualEntry = (body) => api.post("/api/admin/entries/manual", body);
var editManualEntry = (id, body) => api.patch(`/api/admin/entries/manual/${id}/details`, body);
var getManualHistory = (id) => api.get(`/api/admin/entries/manual/${id}/history`);
var deleteManualEntry = (id) => api.delete(`/api/admin/entries/manual/${id}`);
var exportEntriesCsv = (params) => api.get("/api/admin/entries/export.csv", {
	params,
	responseType: "blob"
});
//#endregion
//#region src/pages/admin/entries/sheetColumns.js
var sheetMoney = (value) => {
	const n = Number(value);
	if (!Number.isFinite(n)) return "";
	return n.toLocaleString("en-US", {
		minimumFractionDigits: n % 1 ? 2 : 0,
		maximumFractionDigits: 2
	});
};
var sheetCents = (cents) => Number.isFinite(cents) ? sheetMoney(cents / 100) : "";
var SERVICE_LABELS = {
	house_call: "House call",
	teleconsultation: "Teleconsultation",
	others: "Others"
};
var STATUS_LABELS = {
	open: "Open",
	in_progress: "In progress",
	completed: "Completed",
	cancelled: "Cancelled"
};
var MR_LABELS = {
	pending: "MR pending",
	received: "MR received"
};
var MR_SENT_LABELS = {
	not_sent: "Not sent",
	sent: "MR sent"
};
var INVOICE_LABELS = {
	not_sent: "Not sent",
	sent: "Invoice sent"
};
var RECEIVED_LABELS = {
	not_received: "Not received",
	partly_received: "Partly received",
	received: "Paid"
};
var PROVIDER_PAY_LABELS = {
	unpaid: "Need to pay",
	on_hold: "On hold",
	paid: "Paid",
	not_payable: "Not payable"
};
var options = (labels) => Object.entries(labels);
var SHEET_COLUMNS = [
	{
		key: "date",
		header: "Date",
		pin: "s1",
		kind: "date",
		show: (f) => formatDay(f.date)
	},
	{
		key: "company",
		header: "Company",
		pin: "s2",
		align: "l",
		kind: "text",
		show: (f) => f.company || "—"
	},
	{
		key: "caseNumber",
		header: "Case Number",
		pin: "s3",
		green: true,
		kind: "text",
		show: (f) => f.caseNumber || "—"
	},
	{
		key: "patientName",
		header: "Patient Name",
		pin: "s4",
		green: true,
		align: "l",
		kind: "text",
		show: (f) => f.patientName
	},
	{
		key: "serviceType",
		header: "Type of service",
		kind: "service",
		show: (f) => f.serviceType === "others" ? f.otherService || "Others" : SERVICE_LABELS[f.serviceType] || "—"
	},
	{
		key: "country",
		header: "Patient Country",
		kind: "text",
		show: (f) => f.country || "—"
	},
	{
		key: "serviceProvider",
		header: "Service provider",
		align: "l",
		kind: "text",
		show: (f) => f.serviceProvider
	},
	{
		key: "caseStatus",
		header: "Status",
		kind: "select",
		choices: options(STATUS_LABELS),
		show: (f) => STATUS_LABELS[f.caseStatus] || f.caseStatus
	},
	{
		key: "consultationFee",
		header: "Consultation Fee",
		align: "nr",
		kind: "money",
		show: (f) => sheetMoney(f.consultationFee)
	},
	{
		key: "doctorFee",
		header: "Doctor's Fee",
		align: "nr",
		kind: "money",
		show: (f) => f.doctorFee === "" ? "—" : sheetMoney(f.doctorFee)
	},
	{
		key: "mrStatus",
		header: "MR status from provider",
		kind: "select",
		choices: options(MR_LABELS),
		show: (f) => MR_LABELS[f.mrStatus] || f.mrStatus
	},
	{
		key: "mrSentToCompany",
		header: "MR sent status to the companies",
		kind: "select",
		choices: options(MR_SENT_LABELS),
		show: (f) => MR_SENT_LABELS[f.mrSentToCompany] || f.mrSentToCompany
	},
	{
		key: "invoiceSent",
		header: "Invoice sent status",
		kind: "select",
		choices: options(INVOICE_LABELS),
		show: (f) => INVOICE_LABELS[f.invoiceSent] || f.invoiceSent
	},
	{
		key: "paymentReceived",
		header: "Payment received",
		kind: "select",
		choices: options(RECEIVED_LABELS),
		show: (f) => RECEIVED_LABELS[f.paymentReceived] || f.paymentReceived
	},
	{
		key: "paymentToProvider",
		header: "Payment to Provider",
		kind: "select",
		choices: options(PROVIDER_PAY_LABELS),
		show: (f) => PROVIDER_PAY_LABELS[f.paymentToProvider] || f.paymentToProvider,
		tone: (f) => f.paymentToProvider === "paid" ? "paidc" : f.paymentToProvider === "unpaid" ? "need" : ""
	},
	{
		key: "paymentReceivedDate",
		header: "Payment received date",
		kind: "date",
		show: (f) => f.paymentReceivedDate ? formatDay(f.paymentReceivedDate) : "—"
	},
	{
		key: "paidDateToProvider",
		header: "Paid date to the provider",
		kind: "date",
		show: (f) => f.paidDateToProvider ? formatDay(f.paidDateToProvider) : "—"
	},
	{
		key: "contactNumber",
		header: "Contact Number",
		kind: "text",
		show: (f) => f.contactNumber || "—"
	},
	{
		key: "providerNumber",
		header: "Service provider number",
		kind: "text",
		show: (f) => f.providerNumber || "—"
	},
	{
		key: "feedbackSent",
		header: "Feedback Message Sent",
		align: "w",
		kind: "area",
		show: (f) => f.feedbackSent || "—"
	},
	{
		key: "feedbackReceived",
		header: "Feedback Received",
		align: "w",
		kind: "area",
		show: (f) => f.feedbackReceived || "—"
	},
	{
		key: "",
		header: "Calculation",
		align: "nr",
		kind: "calc"
	},
	{
		key: "comment",
		header: "Comment",
		align: "w",
		kind: "area",
		show: (f) => f.comment || "—"
	}
];
[...SHEET_COLUMNS.map((c) => c.header)];
function calcCell(cents) {
	if (!Number.isFinite(cents)) return {
		text: "—",
		negative: false
	};
	return {
		text: `${cents < 0 ? "−" : ""}${sheetCents(Math.abs(cents))}`,
		negative: cents < 0
	};
}
function draftCalc(draft) {
	const fee = cleanFeeInput(draft.consultationFee);
	const doctor = cleanFeeInput(draft.doctorFee);
	if (!fee.ok || fee.value === "" || !doctor.ok || doctor.value === "") return calcCell(null);
	return calcCell(Math.round(Number(fee.value) * 100) - Math.round(Number(doctor.value) * 100));
}
function sheetTotals(totals) {
	const consult = totals?.feeChargedCents ?? 0;
	const doctor = totals?.doctorFeeCents ?? 0;
	return {
		entries: totals?.rows ?? 0,
		consult: sheetCents(consult) || "0",
		doctor: sheetCents(doctor) || "0",
		calc: calcCell(consult - doctor)
	};
}
var entriesText = (n) => `${n} ${n === 1 ? "entry" : "entries"}`;
var PHONE = /^[0-9 +\-()]{0,20}$/;
function settleDraft(draft, today) {
	const d = { ...draft };
	if (d.serviceType !== "others") d.otherService = "";
	if (d.paymentReceived === "not_received") d.paymentReceivedDate = "";
	else if (!d.paymentReceivedDate) d.paymentReceivedDate = today;
	if (d.paymentToProvider === "paid") {
		if (!d.paidDateToProvider) d.paidDateToProvider = today;
	} else d.paidDateToProvider = "";
	return d;
}
function firstProblem(draft) {
	const bad = (key, msg) => ({
		key,
		msg
	});
	if (!draft.date) return bad("date", "Enter the date of the case.");
	if (!draft.patientName.trim()) return bad("patientName", "Enter the patient's name.");
	if (!draft.serviceProvider.trim()) return bad("serviceProvider", "Enter the service provider.");
	if (draft.serviceType === "others" && !draft.otherService.trim()) return bad("otherService", "Describe the other service, since you chose Others.");
	if (!PHONE.test(draft.providerNumber.trim())) return bad("providerNumber", "The service provider number can have digits, spaces and + - ( ) only, up to 20 characters.");
	if (!PHONE.test(draft.contactNumber.trim())) return bad("contactNumber", "The contact number can have digits, spaces and + - ( ) only, up to 20 characters.");
	const fee = cleanFeeInput(draft.consultationFee);
	if (!fee.ok || fee.value === "") return bad("consultationFee", "Consultation fee must be a number, like 49.00 (0 is fine).");
	const doctor = cleanFeeInput(draft.doctorFee);
	if (!doctor.ok) return bad("doctorFee", "Doctor's fee must be a number, like 36.75.");
	if (draft.paymentToProvider === "paid" && !(Number(doctor.value) > 0)) return bad("doctorFee", "Payment to Provider can only be Paid with a doctor's fee above 0.");
	return null;
}
function changedFields(original, draft, version) {
	const body = {};
	for (const key of Object.keys(draft)) {
		const was = original[key] ?? "";
		let now = draft[key] ?? "";
		if (key === "consultationFee" || key === "doctorFee") {
			now = cleanFeeInput(now).value;
			const wasFee = cleanFeeInput(was).value;
			if (Number(now || 0) === Number(wasFee || 0) && now === "" === (wasFee === "")) continue;
		} else if (typeof now === "string") now = now.trim();
		if (String(now) !== String(typeof was === "string" ? was.trim() : was)) body[key] = now;
	}
	return {
		changed: Object.keys(body),
		body: {
			...body,
			version
		}
	};
}
var isLockedWhenPaid = (key, paid) => paid && LOCKED_WHEN_PAID.includes(key);
//#endregion
//#region src/pages/admin/entries/ManualSheet.jsx
var localToday = () => {
	const d = /* @__PURE__ */ new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function ManualSheet({ rows, totals, page, onRowSaved, onDelete, onHistory }) {
	const [editId, setEditId] = useState(null);
	const sums = sheetTotals(totals);
	return /* @__PURE__ */ jsx("div", {
		className: "xs-wrap",
		"data-testid": "manual-sheet",
		children: /* @__PURE__ */ jsxs("table", {
			className: "xs",
			children: [
				/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", {
						className: "rn",
						children: "#"
					}),
					SHEET_COLUMNS.map((c) => /* @__PURE__ */ jsx("th", {
						className: `${c.pin ? `stick ${c.pin}` : ""}`.trim(),
						children: c.header
					}, c.header)),
					/* @__PURE__ */ jsx("th", {
						className: "act",
						children: "Actions"
					})
				] }) }),
				/* @__PURE__ */ jsx("tbody", { children: rows.map((row, index) => editId === row.id ? /* @__PURE__ */ jsx(EditRow, {
					row,
					number: rowNumber(page, index),
					onCancel: () => setEditId(null),
					onSaved: (item, message) => {
						setEditId(null);
						onRowSaved(item, message);
					},
					onConflict: (item) => {
						setEditId(null);
						if (item) onRowSaved(item, null);
					}
				}, row.id) : /* @__PURE__ */ jsx(ViewRow, {
					row,
					number: rowNumber(page, index),
					editing: editId !== null,
					onEdit: () => setEditId(row.id),
					onDelete,
					onHistory
				}, row.id)) }),
				/* @__PURE__ */ jsx("tfoot", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", { className: "rn" }),
					SHEET_COLUMNS.map((c) => {
						const pin = c.pin ? `stick ${c.pin}` : "";
						if (c.header === "Date") return /* @__PURE__ */ jsx("td", {
							className: `${pin} l`,
							children: "Total"
						}, c.header);
						if (c.header === "Company") return /* @__PURE__ */ jsx("td", {
							className: `${pin} l`,
							children: entriesText(sums.entries)
						}, c.header);
						if (c.header === "Consultation Fee") return /* @__PURE__ */ jsx("td", {
							className: "nr",
							children: sums.consult
						}, c.header);
						if (c.header === "Doctor's Fee") return /* @__PURE__ */ jsx("td", {
							className: "nr",
							children: sums.doctor
						}, c.header);
						if (c.header === "Calculation") return /* @__PURE__ */ jsx("td", {
							className: "nr",
							children: /* @__PURE__ */ jsx("span", {
								className: sums.calc.negative ? "neg" : "pos",
								children: sums.calc.text
							})
						}, c.header);
						return /* @__PURE__ */ jsx("td", { className: pin }, c.header);
					}),
					/* @__PURE__ */ jsx("td", { className: "act" })
				] }) })
			]
		})
	});
}
function CodeButton({ row, number }) {
	const toast = useToast();
	const full = useRef(null);
	const code = row.shortId;
	const copy = async () => {
		if (await copyText(code, {
			select: () => {
				const range = document.createRange();
				range.selectNodeContents(full.current);
				const selection = window.getSelection();
				selection.removeAllRanges();
				selection.addRange(range);
			},
			execCopy: () => document.execCommand("copy")
		}) === "copied") toast.success("Booking ID copied");
		else toast.info(`Could not copy automatically. The ID is selected, press Ctrl+C: ${code}`);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
		type: "button",
		className: "code",
		title: `${code} · click to copy`,
		"aria-label": `Copy booking ID ${code}`,
		onClick: copy,
		children: number
	}), /* @__PURE__ */ jsx("span", {
		ref: full,
		className: "en-fullid",
		children: code
	})] });
}
function ViewRow({ row, number, editing, onEdit, onDelete, onHistory }) {
	const form = row.manual.form;
	const calc = calcCell(row.manual.calculation?.cents);
	const count = row.manual.historyCount || 0;
	return /* @__PURE__ */ jsxs("tr", {
		"data-kind": "manual",
		"data-id": row.id,
		children: [
			/* @__PURE__ */ jsx("td", {
				className: "rn",
				children: /* @__PURE__ */ jsx(CodeButton, {
					row,
					number
				})
			}),
			SHEET_COLUMNS.map((c) => {
				const cls = [
					c.pin ? `stick ${c.pin}` : "",
					c.green ? "grn" : "",
					c.align || ""
				].filter(Boolean).join(" ");
				if (c.kind === "calc") return /* @__PURE__ */ jsx("td", {
					className: cls,
					"data-l": c.header,
					children: /* @__PURE__ */ jsx("span", {
						className: calc.negative ? "neg" : "pos",
						children: calc.text
					})
				}, c.header);
				const tone = c.tone?.(form);
				return /* @__PURE__ */ jsx("td", {
					className: cls,
					"data-l": c.header,
					title: c.header,
					children: tone ? /* @__PURE__ */ jsx("span", {
						className: tone,
						children: c.show(form)
					}) : c.show(form)
				}, c.header);
			}),
			/* @__PURE__ */ jsx("td", {
				className: "act",
				children: /* @__PURE__ */ jsxs("div", {
					className: "acts2",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: onEdit,
							disabled: editing,
							title: editing ? "Finish editing the other row first" : "Edit this row here in the table",
							children: "Edit"
						}),
						/* @__PURE__ */ jsxs("button", {
							type: "button",
							onClick: () => onHistory(row),
							title: "See who changed what",
							children: ["History", count ? /* @__PURE__ */ jsx("i", { children: count }) : null]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dl",
							onClick: () => onDelete(row),
							disabled: !row.manual.canDelete,
							title: row.manual.canDelete ? "Delete this manual entry" : "Change Payment to provider from Paid before deleting",
							children: "Delete"
						})
					]
				})
			})
		]
	});
}
function EditRow({ row, number, onCancel, onSaved, onConflict }) {
	const toast = useToast();
	const original = useMemo(() => formFromRow(row), [row]);
	const [draft, setDraft] = useState(original);
	const [bad, setBad] = useState("");
	const [saving, setSaving] = useState(false);
	const rowRef = useRef(null);
	const paid = Boolean(row.manual.locked);
	useEffect(() => {
		rowRef.current?.querySelector(".ie:not(:disabled)")?.focus();
	}, []);
	const set = (key) => (event) => {
		setBad("");
		setDraft((d) => ({
			...d,
			[key]: event.target.value
		}));
	};
	const save = async () => {
		if (saving) return;
		const settled = settleDraft(draft, localToday());
		const problem = firstProblem(settled);
		if (problem) {
			setBad(problem.key);
			toast.error(problem.msg);
			rowRef.current?.querySelector(`[data-f="${problem.key}"]`)?.focus();
			return;
		}
		const { changed, body } = changedFields(original, settled, row.entry.version);
		if (!changed.length) {
			toast.info("No changes");
			onCancel();
			return;
		}
		setSaving(true);
		try {
			onSaved((await editManualEntry(row.id, body)).data.item, `Saved ${changed.length} change${changed.length > 1 ? "s" : ""}`);
		} catch (err) {
			const data = err.response?.data;
			if (data?.item) {
				toast.error(data.code === "stale" ? "Someone else changed this row. Here is the latest." : saveErrorText(err));
				onConflict(data.item);
				return;
			}
			toast.error(saveErrorText(err));
			setSaving(false);
		}
	};
	const onKeyDown = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			onCancel();
		} else if (event.key === "Enter" && event.target.tagName !== "TEXTAREA" && event.target.tagName !== "BUTTON") {
			event.preventDefault();
			save();
		}
	};
	const calc = draftCalc(draft);
	const locked = (key) => isLockedWhenPaid(key, paid);
	const cellProps = (c) => ({
		"data-f": c.key,
		"aria-label": c.header,
		className: `ie${c.align === "nr" ? " nr" : ""}${bad === c.key ? " bad" : ""}`,
		disabled: saving || locked(c.key),
		title: locked(c.key) ? "Locked: already paid to the provider" : void 0,
		value: draft[c.key] ?? "",
		onChange: set(c.key)
	});
	const editor = (c) => {
		if (c.kind === "date") return /* @__PURE__ */ jsx("input", {
			type: "date",
			...cellProps(c)
		});
		if (c.kind === "money") return /* @__PURE__ */ jsx("input", {
			inputMode: "decimal",
			placeholder: "0.00",
			...cellProps(c)
		});
		if (c.kind === "area") return /* @__PURE__ */ jsx("textarea", {
			rows: 2,
			maxLength: c.key === "comment" ? 500 : 1e3,
			...cellProps(c)
		});
		if (c.kind === "select") return /* @__PURE__ */ jsx("select", {
			...cellProps(c),
			children: c.choices.map(([value, text]) => /* @__PURE__ */ jsx("option", {
				value,
				children: text
			}, value))
		});
		if (c.kind === "service") {
			const other = {
				key: "otherService",
				header: "Other service",
				align: ""
			};
			return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("select", {
				...cellProps(c),
				children: [draft.serviceType === "" && /* @__PURE__ */ jsx("option", {
					value: "",
					children: "Not set"
				}), [
					["house_call", "House call"],
					["teleconsultation", "Teleconsultation"],
					["others", "Others"]
				].map(([value, text]) => /* @__PURE__ */ jsx("option", {
					value,
					children: text
				}, value))]
			}), draft.serviceType === "others" && /* @__PURE__ */ jsx("input", {
				style: { marginTop: 4 },
				maxLength: 120,
				placeholder: "Other service",
				...cellProps(other)
			})] });
		}
		if (c.key === "country") return /* @__PURE__ */ jsx("input", {
			maxLength: 60,
			...cellProps(c)
		});
		const max = {
			company: 120,
			caseNumber: 60,
			patientName: 80,
			serviceProvider: 120,
			providerNumber: 20,
			contactNumber: 20
		}[c.key];
		return /* @__PURE__ */ jsx("input", {
			maxLength: max,
			...cellProps(c)
		});
	};
	return /* @__PURE__ */ jsxs("tr", {
		ref: rowRef,
		className: "editing",
		"data-kind": "manual",
		"data-id": row.id,
		onKeyDown,
		children: [
			/* @__PURE__ */ jsx("td", {
				className: "rn",
				children: /* @__PURE__ */ jsx(CodeButton, {
					row,
					number
				})
			}),
			SHEET_COLUMNS.map((c) => {
				const cls = [
					c.pin ? `stick ${c.pin}` : "",
					c.green ? "grn" : "",
					c.align || ""
				].filter(Boolean).join(" ");
				if (c.kind === "calc") return /* @__PURE__ */ jsx("td", {
					className: cls,
					children: /* @__PURE__ */ jsx("span", {
						className: calc.negative ? "neg" : "pos",
						children: calc.text
					})
				}, c.header);
				return /* @__PURE__ */ jsx("td", {
					className: cls,
					children: editor(c)
				}, c.header);
			}),
			/* @__PURE__ */ jsxs("td", {
				className: "act",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "acts2",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "sv",
						onClick: save,
						disabled: saving,
						children: saving ? "Saving…" : "Save"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onCancel,
						disabled: saving,
						children: "Cancel"
					})]
				}), paid && /* @__PURE__ */ jsx("div", {
					className: "lk",
					children: "Paid: some fields locked"
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/entries/HistoryDialog.jsx
var IST = new Intl.DateTimeFormat("en-GB", {
	timeZone: "Asia/Kolkata",
	day: "numeric",
	month: "short",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
	hour12: false
});
function formatIst(iso) {
	const d = iso ? new Date(iso) : null;
	return d && !Number.isNaN(d.getTime()) ? `${IST.format(d)} IST` : "";
}
var initials = (name) => String(name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
function HistoryDialog({ row, onClose }) {
	const [state, setState] = useState({
		loading: true,
		error: "",
		data: null
	});
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let alive = true;
		setState({
			loading: true,
			error: "",
			data: null
		});
		getManualHistory(row.id).then((res) => alive && setState({
			loading: false,
			error: "",
			data: res.data
		})).catch((err) => alive && setState({
			loading: false,
			error: err.response?.data?.msg || "Couldn’t load the history.",
			data: null
		}));
		return () => {
			alive = false;
		};
	}, [row.id, attempt]);
	const form = row.manual.form;
	const groups = state.data?.groups || [];
	return /* @__PURE__ */ jsxs(Modal, {
		open: true,
		onClose,
		title: `History · ${row.shortId}`,
		description: `${form.patientName} · ${form.company || "No company"} · case ${form.caseNumber || "—"}`,
		className: "en-modal en-hist",
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			className: "en-x",
			onClick: onClose,
			"aria-label": "Close",
			children: "✕"
		}), state.loading ? /* @__PURE__ */ jsx("p", {
			className: "en-hist-empty",
			children: "Loading…"
		}) : state.error ? /* @__PURE__ */ jsxs("div", {
			className: "en-hist-empty",
			children: [/* @__PURE__ */ jsx("p", { children: state.error }), /* @__PURE__ */ jsx(RetryButton, { onRetry: () => setAttempt((n) => n + 1) })]
		}) : groups.length === 0 ? /* @__PURE__ */ jsx("p", {
			className: "en-hist-empty",
			children: "No changes yet. Edits made here will be listed with who made them and when."
		}) : /* @__PURE__ */ jsx("div", {
			className: "hl",
			children: groups.map((g, i) => /* @__PURE__ */ jsxs("div", {
				className: "hg",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "hw",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "av2",
							children: initials(g.by.name)
						}),
						/* @__PURE__ */ jsx("b", { children: g.by.name }),
						g.by.roleLabel && /* @__PURE__ */ jsx("span", {
							className: "rl",
							children: g.by.roleLabel
						}),
						/* @__PURE__ */ jsx("time", {
							dateTime: g.at || void 0,
							children: formatIst(g.at)
						})
					]
				}), /* @__PURE__ */ jsxs("ul", { children: [g.created && /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("span", {
					className: "hf",
					children: "Created the entry"
				}) }), g.items.map((item, j) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "hf",
						children: item.field
					}),
					/* @__PURE__ */ jsx("span", {
						className: "ha",
						children: item.from
					}),
					/* @__PURE__ */ jsx("span", {
						className: "arr",
						children: "→"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "hb",
						children: item.to
					})
				] }, `${item.field}-${j}`))] })]
			}, `${g.at}-${i}`))
		})]
	});
}
//#endregion
//#region src/pages/admin/entries/MonthPicker.jsx
function MonthPicker({ month, withEntries = [], onChange }) {
	const now = thisMonth();
	const [open, setOpen] = useState(false);
	const [year, setYear] = useState(() => Number((month || now).slice(0, 4)));
	const [focus, setFocus] = useState(month || now);
	const root = useRef(null);
	const label = useRef(null);
	const popId = useId();
	const nowYear = Number(now.slice(0, 4));
	const has = new Set(withEntries);
	const toggle = () => {
		if (!open) {
			const start = month || now;
			setYear(Number(start.slice(0, 4)));
			setFocus(start);
		}
		setOpen(!open);
	};
	const close = (returnFocus = true) => {
		setOpen(false);
		if (returnFocus) label.current?.focus();
	};
	const pick = (value) => {
		onChange(value);
		close();
	};
	useEffect(() => {
		if (!open) return void 0;
		const onDown = (event) => {
			if (root.current && !root.current.contains(event.target)) close(false);
		};
		document.addEventListener("mousedown", onDown);
		document.addEventListener("touchstart", onDown);
		return () => {
			document.removeEventListener("mousedown", onDown);
			document.removeEventListener("touchstart", onDown);
		};
	}, [open]);
	useEffect(() => {
		if (open) root.current?.querySelector(`[data-month="${focus}"]`)?.focus();
	}, [
		open,
		focus,
		year
	]);
	const move = (delta) => {
		const [y, m] = focus.split("-").map(Number);
		const index = y * 12 + (m - 1) + delta;
		const target = `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, "0")}`;
		if (target > now) return;
		setFocus(target);
		setYear(Number(target.slice(0, 4)));
	};
	const onKeyDown = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			close();
			return;
		}
		const delta = {
			ArrowLeft: -1,
			ArrowRight: 1,
			ArrowUp: -3,
			ArrowDown: 3
		}[event.key];
		if (delta) {
			event.preventDefault();
			move(delta);
		}
	};
	const back = arrowTarget(month, -1, {
		months: withEntries,
		now
	});
	const forward = arrowTarget(month, 1, {
		months: withEntries,
		now
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "en-mp",
		ref: root,
		onKeyDown,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "en-mp-ctl",
			role: "group",
			"aria-label": "Month",
			children: [
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "en-mp-step",
					"aria-label": "Previous month",
					disabled: back === null,
					onClick: () => onChange(back),
					children: "‹"
				}),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					ref: label,
					className: "en-mp-label",
					"aria-haspopup": "dialog",
					"aria-expanded": open,
					"aria-controls": open ? popId : void 0,
					onClick: toggle,
					children: [
						month ? formatMonth(month) : "All time",
						" ",
						/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							children: "▾"
						})
					]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "en-mp-step",
					"aria-label": "Next month",
					disabled: forward === null,
					onClick: () => onChange(forward),
					children: "›"
				})
			]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "en-mp-pop",
			id: popId,
			role: "dialog",
			"aria-label": "Pick a month",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "en-mp-year",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							"aria-label": "Previous year",
							onClick: () => setYear(year - 1),
							children: "‹"
						}),
						/* @__PURE__ */ jsx("b", { children: year }),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							"aria-label": "Next year",
							disabled: year >= nowYear,
							onClick: () => setYear(year + 1),
							children: "›"
						})
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "en-mp-grid",
					role: "group",
					"aria-label": `Months of ${year}`,
					children: MONTHS_SHORT.map((name, i) => {
						const value = monthOf(year, i);
						const future = value > now;
						return /* @__PURE__ */ jsx("button", {
							type: "button",
							className: [
								"en-mp-m",
								value === month ? "is-selected" : "",
								value === now ? "is-now" : "",
								!has.has(value) ? "is-empty" : ""
							].filter(Boolean).join(" "),
							"data-month": value,
							disabled: future,
							"aria-pressed": value === month,
							"aria-label": `${formatMonth(value)}${has.has(value) ? "" : " (no entries)"}`,
							tabIndex: value === focus ? 0 : -1,
							onClick: () => pick(value),
							children: name
						}, value);
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "en-mp-foot",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "en-btn",
						onClick: () => pick(now),
						children: "This month"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "en-btn",
						onClick: () => pick(""),
						children: "All time"
					})]
				})
			]
		})]
	});
}
//#endregion
//#region src/pages/admin/entries/ManualEntryModal.jsx
var countryNames = null;
var allCountryNames = () => countryNames || (countryNames = Country.getAllCountries().map((c) => c.name));
function todayInput() {
	const d = /* @__PURE__ */ new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function ManualEntryModal({ onSaved, onClose }) {
	const today = useMemo(todayInput, []);
	const [form, setForm] = useState(() => newForm(today));
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const set = (key) => (event) => setForm((f) => changeField(f, key, event.target.value, today));
	const calc = calculation(form);
	const paidToProvider = form.paymentToProvider === "paid";
	const received = form.paymentReceived !== "not_received";
	const submit = async (event) => {
		event.preventDefault();
		if (saving) return;
		const problem = formProblem(form);
		if (problem) {
			setError(problem);
			return;
		}
		setSaving(true);
		setError("");
		try {
			onSaved((await createManualEntry(formBody(form))).data.item);
		} catch (err) {
			setError(saveErrorText(err));
			setSaving(false);
		}
	};
	const text = (key, label, props = {}) => /* @__PURE__ */ jsxs("label", {
		className: props.className,
		children: [
			/* @__PURE__ */ jsx("span", {
				className: props.required ? "en-req" : void 0,
				children: label
			}),
			/* @__PURE__ */ jsx("input", {
				value: form[key],
				onChange: set(key),
				required: props.required,
				maxLength: props.maxLength,
				placeholder: props.placeholder,
				inputMode: props.inputMode,
				list: props.list,
				type: props.type,
				autoFocus: props.autoFocus
			}),
			props.list === "en-countries" && /* @__PURE__ */ jsx("datalist", {
				id: "en-countries",
				children: allCountryNames().map((name) => /* @__PURE__ */ jsx("option", { value: name }, name))
			})
		]
	});
	const choice = (key, label, options) => /* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: label }), /* @__PURE__ */ jsx("select", {
		value: form[key],
		onChange: set(key),
		children: options.map(([value, optionText]) => /* @__PURE__ */ jsx("option", {
			value,
			children: optionText
		}, value))
	})] });
	const section = (n, title, body) => /* @__PURE__ */ jsxs("section", {
		className: "en-section",
		children: [/* @__PURE__ */ jsxs("h4", { children: [/* @__PURE__ */ jsx("span", { children: n }), title] }), body]
	});
	return /* @__PURE__ */ jsxs(Modal, {
		open: true,
		onClose,
		dismissible: !saving,
		title: "Add manual entry",
		description: "A case that didn’t come through the website or app, for example sent by a partner company.",
		className: "en-modal en-modal--wide",
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			className: "en-x",
			onClick: onClose,
			disabled: saving,
			"aria-label": "Close",
			children: "✕"
		}), /* @__PURE__ */ jsxs("form", {
			onSubmit: submit,
			noValidate: true,
			className: "en-bigform",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "en-sections",
				children: [
					section(1, "Case", /* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--3",
						children: [
							text("date", "Date", {
								type: "date",
								required: true
							}),
							text("company", "Company", {
								maxLength: 120,
								placeholder: "e.g. Allianz Care"
							}),
							text("caseNumber", "Case number", {
								maxLength: 60,
								placeholder: "e.g. ALZ-2026-10432"
							}),
							choice("serviceType", "Type of service", SERVICE_TYPES),
							form.serviceType === "others" && text("otherService", "Other service", {
								required: true,
								maxLength: 120,
								placeholder: "Describe the service"
							}),
							choice("caseStatus", "Status", CASE_STATUSES)
						]
					})),
					section(2, "Service provider", /* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--3",
						children: [text("serviceProvider", "Service provider", {
							required: true,
							maxLength: 120,
							placeholder: "Doctor or clinic name",
							autoFocus: true
						}), text("providerNumber", "Service provider number", {
							maxLength: 20,
							inputMode: "tel",
							placeholder: "+91 98765 43210"
						})]
					})),
					section(3, "Patient", /* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--3",
						children: [
							text("patientName", "Patient name", {
								required: true,
								maxLength: 80,
								placeholder: "Full name"
							}),
							text("country", "Patient country", {
								maxLength: 60,
								placeholder: "e.g. United Arab Emirates",
								list: "en-countries"
							}),
							text("contactNumber", "Contact number", {
								maxLength: 20,
								inputMode: "tel",
								placeholder: "+971 50 123 4567"
							})
						]
					})),
					section(4, "Fees", /* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--3",
						children: [
							text("consultationFee", "Consultation fee ($)", {
								inputMode: "decimal",
								placeholder: "0.00",
								required: true
							}),
							text("doctorFee", "Doctor’s fee ($)", {
								inputMode: "decimal",
								placeholder: "0.00"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "en-calc",
								"aria-live": "polite",
								"data-testid": "calculation",
								children: [
									/* @__PURE__ */ jsx("small", { children: "Calculation (our margin)" }),
									/* @__PURE__ */ jsx("b", {
										className: calc.negative ? "en-neg" : void 0,
										children: calc.empty ? "—" : calc.text
									}),
									/* @__PURE__ */ jsx("span", { children: calc.percent ? `${calc.percent} of the consultation fee` : "Consultation fee − Doctor’s fee" })
								]
							})
						]
					})),
					section(5, "Medical report & invoice", /* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--3",
						children: [
							choice("mrStatus", "MR status from provider", MR_STATUSES),
							choice("mrSentToCompany", "MR sent to the company", SENT_STATUSES),
							choice("invoiceSent", "Invoice sent", SENT_STATUSES)
						]
					})),
					section(6, "Payments", /* @__PURE__ */ jsxs("div", {
						className: "en-pay",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "en-paybox",
							children: [
								/* @__PURE__ */ jsx("b", { children: "From the company" }),
								choice("paymentReceived", "Payment received", PAYMENT_RECEIVED),
								/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Payment received date" }), /* @__PURE__ */ jsx("input", {
									type: "date",
									value: received ? form.paymentReceivedDate : "",
									onChange: set("paymentReceivedDate"),
									disabled: !received
								})] })
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "en-paybox",
							children: [
								/* @__PURE__ */ jsx("b", { children: "To the provider" }),
								choice("paymentToProvider", "Payment to provider", PAYMENT_TO_PROVIDER),
								/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Paid date to the provider" }), /* @__PURE__ */ jsx("input", {
									type: "date",
									value: paidToProvider ? form.paidDateToProvider : "",
									onChange: set("paidDateToProvider"),
									disabled: !paidToProvider
								})] })
							]
						})]
					})),
					section(7, "Feedback", /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
						className: "en-grid en-grid--2",
						children: [/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Feedback message sent" }), /* @__PURE__ */ jsx("textarea", {
							value: form.feedbackSent,
							onChange: set("feedbackSent"),
							maxLength: MAX_FEEDBACK,
							rows: 3,
							placeholder: "The message sent to the patient asking for feedback"
						})] }), /* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Feedback received" }), /* @__PURE__ */ jsx("textarea", {
							value: form.feedbackReceived,
							onChange: set("feedbackReceived"),
							maxLength: MAX_FEEDBACK,
							rows: 3,
							placeholder: "What the patient or company replied"
						})] })]
					}), /* @__PURE__ */ jsx("div", {
						className: "en-comment",
						children: text("comment", "Comment", {
							maxLength: 500,
							placeholder: "Optional internal note"
						})
					})] }))
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "en-popup-foot",
				children: [error && /* @__PURE__ */ jsx("p", {
					className: "en-form-error",
					role: "alert",
					children: error
				}), /* @__PURE__ */ jsxs("div", {
					className: "en-popup-buttons",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "en-reqnote",
							children: "Patient name and service provider are required."
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "en-btn",
							onClick: onClose,
							disabled: saving,
							children: "Cancel"
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "en-btn en-btn--primary",
							disabled: saving,
							children: saving ? "Saving…" : "Save entry"
						})
					]
				})]
			})]
		})]
	});
}
//#endregion
//#region src/pages/admin/entries/DeleteManualModal.jsx
function DeleteManualModal({ row, onDeleted, onClose }) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const confirm = async () => {
		if (busy) return;
		setBusy(true);
		setError("");
		try {
			await deleteManualEntry(row.id);
			onDeleted(row);
		} catch (err) {
			setError(saveErrorText(err));
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsx(Modal, {
		open: true,
		onClose,
		dismissible: !busy,
		title: "Delete this manual entry?",
		role: "alertdialog",
		initialFocus: ".en-keep",
		className: "en-modal",
		children: /* @__PURE__ */ jsxs("div", {
			className: "en-form",
			children: [
				/* @__PURE__ */ jsxs("p", {
					className: "en-modal-text",
					children: [
						row.patient?.name,
						" · ",
						row.doctorName || "No doctor",
						" · ",
						formatMoney(row.feeChargedCents),
						". Only manual entries can be deleted. Rows from real bookings can’t."
					]
				}),
				error && /* @__PURE__ */ jsx("p", {
					className: "en-form-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-modal__actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "en-btn en-keep",
						onClick: onClose,
						disabled: busy,
						children: "Keep it"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "en-btn en-btn--danger",
						onClick: confirm,
						disabled: busy,
						children: busy ? "Deleting…" : "Delete entry"
					})]
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/entries/entrySaver.js
function createSaveQueue({ send, getRow, onRow }) {
	const tails = /* @__PURE__ */ new Map();
	const run = async (row, field, value) => {
		const current = getRow(rowKey(row)) || row;
		try {
			const res = await send(current.kind, current.id, {
				field,
				value,
				version: current.entry.version
			});
			onRow(res.data.item);
			return {
				ok: true,
				item: res.data.item,
				noop: Boolean(res.data.noop)
			};
		} catch (error) {
			const stale = isStale(error);
			if (stale && error.response.data.item) onRow(error.response.data.item);
			return {
				ok: false,
				stale,
				msg: saveErrorText(error)
			};
		}
	};
	const save = (row, field, value) => {
		const key = rowKey(row);
		const result = (tails.get(key) || Promise.resolve()).then(() => run(row, field, value));
		const tail = result.then(() => void 0);
		tails.set(key, tail);
		tail.then(() => {
			if (tails.get(key) === tail) tails.delete(key);
		});
		return result;
	};
	return { save };
}
//#endregion
//#region src/pages/admin/entries/useEntries.js
var REFRESH_AFTER_SAVE_MS = 700;
function useEntries({ view, tab, month, q, page }) {
	const [state, setState] = useState({
		data: null,
		loading: true,
		error: ""
	});
	const [attempt, setAttempt] = useState(0);
	const requestId = useRef(0);
	const dataRef = useRef(null);
	const refreshTimer = useRef(null);
	const params = useMemo(() => ({
		view,
		tab,
		page,
		limit: 25,
		...month ? { month } : {},
		...q ? { q } : {}
	}), [
		view,
		tab,
		month,
		q,
		page
	]);
	const load = useCallback((quiet) => {
		const id = ++requestId.current;
		if (!quiet) setState((s) => ({
			...s,
			loading: true,
			error: ""
		}));
		return listEntries(params).then((res) => {
			if (id !== requestId.current) return;
			dataRef.current = res.data;
			setState({
				data: res.data,
				loading: false,
				error: ""
			});
		}).catch((err) => {
			if (id !== requestId.current) return;
			console.error("Failed to load appointment entries", err);
			const msg = err.response?.data?.msg || "Failed to load appointment entries.";
			setState((s) => quiet ? {
				...s,
				loading: false
			} : {
				...s,
				loading: false,
				error: msg
			});
		});
	}, [params]);
	useEffect(() => {
		load(false);
		return () => {
			requestId.current += 1;
			clearTimeout(refreshTimer.current);
		};
	}, [load, attempt]);
	const refreshSoon = useCallback(() => {
		clearTimeout(refreshTimer.current);
		refreshTimer.current = setTimeout(() => load(true), REFRESH_AFTER_SAVE_MS);
	}, [load]);
	const getRow = useCallback((key) => dataRef.current?.items.find((row) => rowKey(row) === key), []);
	const putRow = useCallback((item) => {
		if (!dataRef.current) return;
		dataRef.current = {
			...dataRef.current,
			items: replaceRow(dataRef.current.items, item)
		};
		setState((s) => ({
			...s,
			data: dataRef.current
		}));
	}, []);
	const queue = useMemo(() => createSaveQueue({
		send: saveEntryField,
		getRow,
		onRow: putRow
	}), [getRow, putRow]);
	const save = useCallback(async (row, field, value) => {
		const result = await queue.save(row, field, value);
		refreshSoon();
		return result;
	}, [queue, refreshSoon]);
	return {
		...state,
		reload: () => setAttempt((n) => n + 1),
		refresh: () => load(true),
		save,
		putRow
	};
}
//#endregion
//#region src/pages/admin/AdminEntries.jsx
var SEARCH_DELAY_MS = 300;
function AdminEntries() {
	const toast = useToast();
	const [searchParams, setSearchParams] = useSearchParams();
	const view = viewFromParam(searchParams.get("view"));
	const tab = tabFromParam(searchParams.get("tab"));
	const month = monthFromParam(searchParams.get("month"));
	const page = pageFromParam(searchParams.get("page"));
	const [searchText, setSearchText] = useState("");
	const [q, setQ] = useState("");
	const timer = useRef(null);
	useEffect(() => () => clearTimeout(timer.current), []);
	const entries = useEntries({
		view,
		tab,
		month,
		q,
		page
	});
	const { data, loading, error, reload } = entries;
	const ready = Boolean(data) && data.view === view;
	const rows = ready ? data.items : [];
	const firstLoad = !ready && loading;
	const [modal, setModal] = useState(null);
	const [exporting, setExporting] = useState(false);
	const latest = useRef({
		view,
		tab,
		month,
		page
	});
	latest.current = {
		view,
		tab,
		month,
		page
	};
	const setParams = (next) => {
		latest.current = {
			...latest.current,
			...next
		};
		setSearchParams(viewToParams(latest.current));
	};
	const onSearch = (event) => {
		const value = event.target.value;
		setSearchText(value);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setQ(value.trim()), SEARCH_DELAY_MS);
		if (page > 1) setParams({ page: 1 });
	};
	const save = useCallback(async (row, field, value) => {
		const result = await entries.save(row, field, value);
		if (!result.ok) toast.error(result.msg);
		return result;
	}, [entries.save, toast]);
	useEffect(() => {
		if (!loading && ready && rows.length === 0 && data.total > 0 && page > 1) setParams({ page: Math.max(1, data.totalPages || 1) });
	}, [loading, data]);
	const onAdded = (item) => {
		entries.putRow(item);
		setModal(null);
		toast.success("Manual entry added");
		if (view !== "manual") setParams({
			view: "manual",
			tab: "all",
			page: 1
		});
		else entries.refresh();
	};
	const onRowSaved = (item, message) => {
		entries.putRow(item);
		if (message) toast.success(message);
		entries.refresh();
	};
	const onDeleted = () => {
		setModal(null);
		toast.success("Manual entry deleted");
		entries.refresh();
	};
	const exportCsv = async () => {
		if (exporting) return;
		setExporting(true);
		try {
			const res = await exportEntriesCsv({
				view,
				tab,
				...month ? { month } : {},
				...q ? { q } : {}
			});
			const url = URL.createObjectURL(res.data);
			const link = document.createElement("a");
			link.href = url;
			link.download = downloadName(res.headers?.["content-disposition"]);
			document.body.appendChild(link);
			link.click();
			link.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1e3);
			const count = res.headers?.["x-export-rows"] || "";
			toast.success(res.headers?.["x-export-truncated"] === "true" ? `Exported the first ${count} rows (the list is longer than one file holds).` : `Exported ${count} row${count === "1" ? "" : "s"}`);
		} catch (err) {
			toast.error(err.response?.status === 400 ? "Couldn’t export with those filters." : "Couldn’t export the entries. Try again.");
		} finally {
			setExporting(false);
		}
	};
	const counts = ready ? data.counts : null;
	const views = data?.views;
	const switchView = (next) => {
		if (next !== view) {
			setSearchText("");
			setQ("");
			setParams({
				view: next,
				tab: "all",
				page: 1
			});
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "en-page",
		children: [
			/* @__PURE__ */ jsxs("section", {
				className: "en-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "en-head",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "vsw",
							role: "tablist",
							"aria-label": "Entry type",
							children: [/* @__PURE__ */ jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": view === "auto",
								className: view === "auto" ? "on" : "",
								onClick: () => switchView("auto"),
								children: [
									/* @__PURE__ */ jsxs("svg", {
										viewBox: "0 0 24 24",
										"aria-hidden": "true",
										children: [/* @__PURE__ */ jsx("path", { d: "M4 4h16v16H4z" }), /* @__PURE__ */ jsx("path", { d: "M4 9h16M9 9v11" })]
									}),
									"Auto entries",
									/* @__PURE__ */ jsx("i", { children: views ? views.auto : "–" })
								]
							}), /* @__PURE__ */ jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": view === "manual",
								className: view === "manual" ? "on" : "",
								onClick: () => switchView("manual"),
								children: [
									/* @__PURE__ */ jsxs("svg", {
										viewBox: "0 0 24 24",
										"aria-hidden": "true",
										children: [/* @__PURE__ */ jsx("path", { d: "M4 20h4L19 9l-4-4L4 16z" }), /* @__PURE__ */ jsx("path", { d: "M13 7l4 4" })]
									}),
									"Manual entries",
									/* @__PURE__ */ jsx("i", { children: views ? views.manual : "–" })
								]
							})]
						}), ready && /* @__PURE__ */ jsx(EntriesSummary, {
							view,
							summary: data.summary,
							busy: loading
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "en-bar",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "en-tabs",
								role: "tablist",
								"aria-label": "Payout status",
								children: TAB_ORDER.map((key) => /* @__PURE__ */ jsxs("button", {
									type: "button",
									role: "tab",
									"aria-selected": tab === key,
									className: `en-tab${tab === key ? " is-on" : ""}`,
									onClick: () => setParams({
										tab: key,
										page: 1
									}),
									children: [TAB_LABELS[key], /* @__PURE__ */ jsx("i", { children: counts ? counts[key] : "–" })]
								}, key))
							}),
							/* @__PURE__ */ jsx(MonthPicker, {
								month,
								withEntries: ready ? data.months || [] : [],
								onChange: (value) => setParams({
									month: value,
									page: 1
								})
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "en-search",
								"aria-label": "Search entries",
								children: [/* @__PURE__ */ jsxs("svg", {
									width: "14",
									height: "14",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2",
									"aria-hidden": "true",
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
									placeholder: view === "auto" ? "Search patient, doctor, ID, country" : "Search case, company, patient, provider",
									value: searchText,
									maxLength: 100,
									onChange: onSearch
								})]
							}),
							view === "manual" && /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "en-btn en-btn--primary",
								onClick: () => setModal({ type: "add" }),
								children: [/* @__PURE__ */ jsx("svg", {
									viewBox: "0 0 24 24",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12h14" })
								}), "Add manual entry"]
							}),
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "en-btn",
								onClick: exportCsv,
								disabled: exporting,
								children: [/* @__PURE__ */ jsx("svg", {
									viewBox: "0 0 24 24",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx("path", { d: "M12 4v11M7 10l5 5 5-5M5 20h14" })
								}), exporting ? "Exporting…" : "Export CSV"]
							})
						]
					}),
					view === "auto" && /* @__PURE__ */ jsxs("div", {
						className: "en-legend",
						children: [/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { className: "en-legend-auto" }), "Filled in automatically from the booking"] }), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { className: "en-legend-edit" }), "You type here (saves as you go)"] })]
					}),
					firstLoad ? /* @__PURE__ */ jsxs("div", {
						className: "en-state",
						children: [/* @__PURE__ */ jsx("div", { className: "en-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading entries…" })]
					}) : error && !ready ? /* @__PURE__ */ jsxs("div", {
						className: "en-state",
						children: [
							/* @__PURE__ */ jsx("h3", { children: "Could not load the entries" }),
							/* @__PURE__ */ jsx("p", { children: error }),
							/* @__PURE__ */ jsx(RetryButton, { onRetry: reload })
						]
					}) : ready && rows.length === 0 && !loading ? /* @__PURE__ */ jsxs("div", {
						className: "en-state",
						children: [/* @__PURE__ */ jsx("h3", { children: view === "manual" ? "No manual entries match this view" : "No entries match this view" }), /* @__PURE__ */ jsx("p", { children: q ? "Nothing matches your search." : view === "manual" ? "Try another tab or month, or use Add manual entry." : "Try another tab or month." })]
					}) : ready ? /* @__PURE__ */ jsxs("div", {
						className: loading ? "en-loading" : void 0,
						"aria-busy": loading,
						children: [
							error && /* @__PURE__ */ jsxs("div", {
								className: "en-error",
								role: "alert",
								children: [
									error,
									" ",
									/* @__PURE__ */ jsx(RetryButton, { onRetry: reload })
								]
							}),
							view === "manual" ? /* @__PURE__ */ jsx(ManualSheet, {
								rows,
								page,
								totals: usdTotals(data.totals),
								onRowSaved,
								onDelete: (row) => setModal({
									type: "delete",
									row
								}),
								onHistory: (row) => setModal({
									type: "history",
									row
								})
							}) : /* @__PURE__ */ jsx(EntriesTable, {
								rows,
								page,
								totals: data.totals,
								save
							}),
							/* @__PURE__ */ jsx(Pager, {
								page,
								totalPages: data.totalPages || 1,
								shown: rows.length,
								total: data.total || 0,
								onPage: (next) => setParams({ page: next })
							})
						]
					}) : /* @__PURE__ */ jsxs("div", {
						className: "en-state",
						children: [/* @__PURE__ */ jsx("div", { className: "en-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading entries…" })]
					})
				]
			}),
			modal?.type === "add" && /* @__PURE__ */ jsx(ManualEntryModal, {
				onSaved: (item) => onAdded(item),
				onClose: () => setModal(null)
			}),
			modal?.type === "delete" && /* @__PURE__ */ jsx(DeleteManualModal, {
				row: modal.row,
				onDeleted,
				onClose: () => setModal(null)
			}),
			modal?.type === "history" && /* @__PURE__ */ jsx(HistoryDialog, {
				row: modal.row,
				onClose: () => setModal(null)
			})
		]
	});
}
function Pager({ page, totalPages, shown, total, onPage }) {
	if (!total) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "en-foot",
		children: [/* @__PURE__ */ jsx("span", { children: rangeText(page, shown, total, 25) }), totalPages > 1 && /* @__PURE__ */ jsxs("span", {
			className: "en-pager",
			children: [
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "en-btn",
					disabled: page <= 1,
					onClick: () => onPage(page - 1),
					children: "Previous"
				}),
				/* @__PURE__ */ jsxs("span", { children: [
					"Page ",
					page,
					" of ",
					totalPages
				] }),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "en-btn",
					disabled: page >= totalPages,
					onClick: () => onPage(page + 1),
					children: "Next"
				})
			]
		})]
	});
}
//#endregion
export { AdminEntries as default };
