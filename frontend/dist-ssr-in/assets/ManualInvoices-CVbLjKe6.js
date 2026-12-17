import { t as api } from "./api-Hy3yifFV.js";
import { p as useToast } from "../entry-server.js";
import { i as B2cInvoiceFields, n as splitDateTime, r as useB2cServices, t as personOf } from "./recentPayments-BKpLRFda.js";
/* empty css                      */
import { useEffect, useMemo, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/ManualInvoices.jsx
var CURRENCY = "USD";
var HISTORY_PAGE_SIZE = 8;
var STATUS_FILTER_OPTIONS = [
	{
		value: "all",
		label: "All statuses"
	},
	{
		value: "due",
		label: "Due"
	},
	{
		value: "paid",
		label: "Paid"
	}
];
var ISSUE_AS_OPTIONS = [{
	value: "due",
	label: "Due — not yet paid"
}, {
	value: "paid",
	label: "Paid — already received"
}];
var invoicePeriod = `${String((/* @__PURE__ */ new Date()).getFullYear()).slice(-2)}${String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0")}`;
function formatMoney(amountCents, currency = "USD") {
	const code = String(currency || "USD").toUpperCase();
	try {
		return ((amountCents || 0) / 100).toLocaleString("en-US", {
			style: "currency",
			currency: code
		});
	} catch {
		return `${code} ${((amountCents || 0) / 100).toFixed(2)}`;
	}
}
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
	return status === "paid" ? "Paid" : "Due";
}
function ManualInvoiceCell({ invoice, downloading, sending, onDownload, onSend, onMarkPaid }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-recent__inv",
		children: [/* @__PURE__ */ jsx("span", {
			className: `pl-recent__mail pl-recent__mail--${invoice.emailed ? "yes" : invoice.emailError ? "bad" : "no"}`,
			title: invoice.emailError || void 0,
			children: invoice.emailed ? "✓ Email sent" : invoice.emailError ? "Email failed — try again" : "Email not sent"
		}), /* @__PURE__ */ jsxs("div", {
			className: "pl-inline-actions",
			children: [
				/* @__PURE__ */ jsx("button", {
					className: "pl-link-btn",
					type: "button",
					disabled: downloading,
					onClick: () => onDownload(invoice._id),
					children: downloading ? "Preparing…" : "Download"
				}),
				/* @__PURE__ */ jsx("button", {
					className: "pl-link-btn pl-recent__send",
					type: "button",
					disabled: sending,
					onClick: () => onSend(invoice._id),
					children: sending ? "Sending…" : invoice.emailed ? "Resend Email" : "Send Email"
				}),
				invoice.status === "due" && invoice.source !== "payment_link" && /* @__PURE__ */ jsx("button", {
					className: "pl-link-btn",
					type: "button",
					onClick: () => onMarkPaid(invoice._id),
					children: "Mark as Paid"
				})
			]
		})]
	});
}
function ManualInvoices() {
	const toast = useToast();
	const [person, setPerson] = useState({
		name: "",
		email: ""
	});
	const serviceState = useB2cServices();
	const { subtotal, count: serviceCount } = serviceState;
	const [status, setStatus] = useState("due");
	const [note, setNote] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState("");
	const [created, setCreated] = useState(null);
	const [history, setHistory] = useState([]);
	const [historyLoading, setHistoryLoading] = useState(true);
	const [historyPage, setHistoryPage] = useState(1);
	const [historyTotalPages, setHistoryTotalPages] = useState(1);
	const [historyTotal, setHistoryTotal] = useState(0);
	const [searchInput, setSearchInput] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");
	const [dueCount, setDueCount] = useState(0);
	const [paidCount, setPaidCount] = useState(0);
	const [markPaidRowId, setMarkPaidRowId] = useState("");
	const [markPaidBusy, setMarkPaidBusy] = useState(false);
	const [markPaidError, setMarkPaidError] = useState("");
	const [downloadingId, setDownloadingId] = useState("");
	const [resendingId, setResendingId] = useState("");
	const [resendError, setResendError] = useState("");
	const fetchHistory = (overrides = {}) => {
		const page = overrides.page ?? historyPage;
		const filterStatus = overrides.status ?? statusFilter;
		const q = overrides.q ?? searchInput;
		setHistoryLoading(true);
		const params = {
			page,
			limit: HISTORY_PAGE_SIZE
		};
		if (filterStatus !== "all") params.status = filterStatus;
		if (q.trim()) params.q = q.trim();
		api.get("/api/admin/manual-invoices", { params }).then((res) => {
			setHistory(res.data.invoices || []);
			setHistoryPage(res.data.page || page);
			setHistoryTotalPages(res.data.totalPages || 1);
			setHistoryTotal(res.data.total ?? 0);
		}).catch(() => {
			setHistory([]);
			setHistoryTotalPages(1);
			setHistoryTotal(0);
		}).finally(() => setHistoryLoading(false));
	};
	const fetchCounts = () => {
		Promise.all([api.get("/api/admin/manual-invoices", { params: {
			status: "due",
			limit: 1
		} }), api.get("/api/admin/manual-invoices", { params: {
			status: "paid",
			limit: 1
		} })]).then(([dueRes, paidRes]) => {
			setDueCount(dueRes.data.total || 0);
			setPaidCount(paidRes.data.total || 0);
		}).catch(() => {});
	};
	const goToHistoryPage = (page) => {
		const target = Math.min(Math.max(1, page), historyTotalPages);
		if (target === historyPage || historyLoading) return;
		fetchHistory({ page: target });
	};
	const isFirstHistoryFetch = useRef(true);
	useEffect(() => {
		if (isFirstHistoryFetch.current) {
			isFirstHistoryFetch.current = false;
			fetchHistory({ page: 1 });
			fetchCounts();
			return;
		}
		const timer = setTimeout(() => {
			fetchHistory({ page: 1 });
		}, 350);
		return () => clearTimeout(timer);
	}, [searchInput, statusFilter]);
	useEffect(() => {
		if (!markPaidRowId) return void 0;
		const onKeyDown = (event) => {
			if (event.key === "Escape" && !markPaidBusy) setMarkPaidRowId("");
		};
		document.addEventListener("keydown", onKeyDown);
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.body.style.overflow = previousOverflow;
		};
	}, [markPaidRowId, markPaidBusy]);
	const markPaidInvoice = useMemo(() => history.find((invoice) => invoice._id === markPaidRowId) || null, [history, markPaidRowId]);
	const submit = async (event) => {
		event.preventDefault();
		setError("");
		setCreated(null);
		setSubmitting(true);
		try {
			setCreated((await api.post("/api/admin/manual-invoices", {
				customerType: "b2c",
				...person,
				status,
				note,
				currency: CURRENCY,
				items: serviceState.toPayload()
			})).data.invoice);
			setPerson({
				name: "",
				email: ""
			});
			serviceState.resetServices();
			setStatus("due");
			setNote("");
			fetchHistory({ page: 1 });
			fetchCounts();
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to generate invoice.");
		} finally {
			setSubmitting(false);
		}
	};
	const download = async (id) => {
		setDownloadingId(id);
		try {
			const res = await api.get(`/api/admin/manual-invoices/${id}/download`);
			if (res.data?.url) window.open(res.data.url, "_blank", "noopener,noreferrer");
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to generate download link.");
		} finally {
			setDownloadingId("");
		}
	};
	const resendEmail = async (id) => {
		setResendingId(id);
		setResendError("");
		try {
			await api.post(`/api/admin/manual-invoices/${id}/resend-email`);
			setCreated((prev) => prev && prev._id === id ? {
				...prev,
				emailed: true,
				emailError: void 0
			} : prev);
			fetchHistory();
			return true;
		} catch (err) {
			setResendError(err.response?.data?.msg || "Failed to send the email.");
			return false;
		} finally {
			setResendingId("");
		}
	};
	const openMarkPaid = (id) => {
		setMarkPaidRowId(id);
		setMarkPaidError("");
	};
	const closeMarkPaid = () => {
		if (markPaidBusy) return;
		setMarkPaidRowId("");
	};
	const confirmMarkPaid = async (id) => {
		setMarkPaidBusy(true);
		setMarkPaidError("");
		try {
			await api.patch(`/api/admin/manual-invoices/${id}/mark-paid`, {});
			setMarkPaidRowId("");
			setCreated((prev) => prev && prev._id === id ? {
				...prev,
				status: "paid",
				emailed: false
			} : prev);
			fetchHistory();
			fetchCounts();
		} catch (err) {
			setMarkPaidError(err.response?.data?.msg || "Failed to update invoice.");
		} finally {
			setMarkPaidBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-admin pl-admin--wide mi-inv-page mi-b2c",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pl-admin__header pl-admin__header--surface",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("p", {
						className: "pl-admin__eyebrow",
						children: "Billing · Manual Invoice"
					}),
					/* @__PURE__ */ jsx("h1", { children: "Generate Invoice" }),
					/* @__PURE__ */ jsx("p", { children: "Create an invoice for an individual customer. No payment link is created." })
				] }), /* @__PURE__ */ jsxs("div", {
					className: "pl-header-metrics",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "pl-header-metric",
						children: [/* @__PURE__ */ jsx("span", { children: "Awaiting payment" }), /* @__PURE__ */ jsx("strong", { children: dueCount })]
					}), /* @__PURE__ */ jsxs("div", {
						className: "pl-header-metric",
						children: [/* @__PURE__ */ jsx("span", { children: "Paid" }), /* @__PURE__ */ jsx("strong", { children: paidCount })]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-admin__grid",
				children: [/* @__PURE__ */ jsxs("form", {
					className: "pl-card pl-form",
					onSubmit: submit,
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "pl-form__title",
							children: [/* @__PURE__ */ jsx("h2", { children: "Invoice Details" }), /* @__PURE__ */ jsxs("p", { children: [
								"The invoice amount is the total of the services (",
								CURRENCY,
								")."
							] })]
						}),
						/* @__PURE__ */ jsx(B2cInvoiceFields, {
							person,
							onPersonChange: (field, value) => setPerson((prev) => ({
								...prev,
								[field]: value
							})),
							serviceState,
							currency: CURRENCY,
							totalText: formatMoney(subtotal, CURRENCY),
							children: /* @__PURE__ */ jsxs("section", {
								className: "pl-section",
								children: [/* @__PURE__ */ jsx("h3", {
									className: "pl-section__title",
									children: "Payment"
								}), /* @__PURE__ */ jsxs("label", {
									className: "pl-field",
									children: [
										/* @__PURE__ */ jsx("span", { children: "Issue as" }),
										/* @__PURE__ */ jsx("select", {
											className: "pl-select",
											value: status,
											onChange: (event) => setStatus(event.target.value),
											children: ISSUE_AS_OPTIONS.map((option) => /* @__PURE__ */ jsx("option", {
												value: option.value,
												children: option.label
											}, option.value))
										}),
										/* @__PURE__ */ jsx("span", {
											className: "pl-hint",
											children: "Due: payment is still pending. Paid: payment is already received, so the invoice is issued as a receipt."
										})
									]
								})]
							})
						}),
						/* @__PURE__ */ jsxs("label", {
							className: "pl-field",
							children: [/* @__PURE__ */ jsx("span", { children: "Note" }), /* @__PURE__ */ jsx("textarea", {
								rows: 2,
								maxLength: 250,
								value: note,
								onChange: (event) => setNote(event.target.value),
								placeholder: "Optional internal note"
							})]
						}),
						error && /* @__PURE__ */ jsx("div", {
							className: "pl-error",
							children: error
						}),
						/* @__PURE__ */ jsx("button", {
							className: "pl-primary",
							type: "submit",
							disabled: submitting || !subtotal,
							children: submitting ? "Generating..." : "Generate Invoice"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "pl-hint",
							children: "The email is not sent automatically. Use the Send Email button after the invoice is created."
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "pl-card pl-preview",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "pl-preview__label",
							children: "Invoice total"
						}),
						/* @__PURE__ */ jsx("strong", { children: formatMoney(subtotal, CURRENCY) }),
						/* @__PURE__ */ jsx("p", { children: "This is the Total printed on the invoice." }),
						/* @__PURE__ */ jsx("span", {
							className: "pl-preview__label pl-preview__label--invoice",
							children: "Invoice preview"
						}),
						/* @__PURE__ */ jsxs("dl", {
							className: "pl-invoice-preview",
							children: [
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Invoice no." }), /* @__PURE__ */ jsxs("dd", { children: [
									"Auto (HCnn-",
									invoicePeriod,
									")"
								] })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Name" }), /* @__PURE__ */ jsx("dd", { children: person.name || "-" })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Email" }), /* @__PURE__ */ jsx("dd", {
									className: "pl-invoice-preview__wrap",
									children: person.email || "-"
								})] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Services" }), /* @__PURE__ */ jsx("dd", { children: serviceCount })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Issue as" }), /* @__PURE__ */ jsx("dd", { children: statusLabel(status) })] }),
								/* @__PURE__ */ jsxs("div", {
									className: "pl-invoice-preview__total",
									children: [/* @__PURE__ */ jsx("dt", { children: "Total" }), /* @__PURE__ */ jsx("dd", { children: formatMoney(subtotal, CURRENCY) })]
								})
							]
						})
					]
				})]
			}),
			created && /* @__PURE__ */ jsx("div", {
				className: "pl-card pl-result pl-result--stack",
				children: /* @__PURE__ */ jsxs("div", {
					className: "pl-invoice-box",
					children: [/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "pl-result__label",
							children: "Invoice created"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pl-invoice-cell__top",
							children: [/* @__PURE__ */ jsx("strong", {
								className: "pl-strong",
								children: created.invoiceNumber
							}), /* @__PURE__ */ jsx("span", {
								className: `pl-status pl-status--${created.status === "paid" ? "paid" : "pending"}`,
								children: statusLabel(created.status)
							})]
						}),
						/* @__PURE__ */ jsx("span", {
							className: `pl-email-flag${created.emailed ? " pl-email-flag--sent" : ""}`,
							children: created.emailed ? `✓ Emailed to ${created.clientEmail}` : "Email not sent yet"
						})
					] }), /* @__PURE__ */ jsxs("div", {
						className: "pl-inline-actions",
						children: [/* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							disabled: downloadingId === created._id,
							onClick: () => download(created._id),
							children: downloadingId === created._id ? "Preparing…" : "Download PDF"
						}), /* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							disabled: resendingId === created._id,
							onClick: () => resendEmail(created._id),
							children: resendingId === created._id ? "Sending…" : created.emailed ? "Resend Email" : "Send Email"
						})]
					})]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-card pl-history",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pl-history__head",
						children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
							className: "pl-result__label",
							children: "History"
						}), /* @__PURE__ */ jsx("h2", { children: "Recent Invoices" })] }), /* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							onClick: () => fetchHistory(),
							children: "Refresh"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pl-filterbar mi-b2c__filters",
						children: [/* @__PURE__ */ jsxs("label", {
							className: "mi-b2c__search",
							children: [/* @__PURE__ */ jsx("span", { children: "Search" }), /* @__PURE__ */ jsx("input", {
								type: "search",
								placeholder: "Search by client, email, or invoice #",
								value: searchInput,
								onChange: (event) => setSearchInput(event.target.value)
							})]
						}), /* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Status" }), /* @__PURE__ */ jsx("select", {
							value: statusFilter,
							onChange: (event) => setStatusFilter(event.target.value),
							children: STATUS_FILTER_OPTIONS.map((option) => /* @__PURE__ */ jsx("option", {
								value: option.value,
								children: option.label
							}, option.value))
						})] })]
					}),
					resendError && /* @__PURE__ */ jsx("div", {
						className: "pl-error",
						role: "alert",
						children: resendError
					}),
					historyLoading ? /* @__PURE__ */ jsx("div", {
						className: "pl-empty",
						children: "Loading invoices..."
					}) : history.length === 0 ? /* @__PURE__ */ jsx("div", {
						className: "pl-empty",
						children: searchInput.trim() || statusFilter !== "all" ? "No invoices match your search." : "No invoices yet. Invoices you generate above will appear here, newest first."
					}) : /* @__PURE__ */ jsx("div", {
						className: "pl-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "pl-table pl-table--recent",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Sr No" }),
								/* @__PURE__ */ jsx("th", { children: "Case Number" }),
								/* @__PURE__ */ jsx("th", { children: "Name" }),
								/* @__PURE__ */ jsx("th", { children: "Created" }),
								/* @__PURE__ */ jsx("th", { children: "Amount" }),
								/* @__PURE__ */ jsx("th", { children: "Status" }),
								/* @__PURE__ */ jsx("th", { children: "Note" }),
								/* @__PURE__ */ jsx("th", { children: "Invoice" })
							] }) }), /* @__PURE__ */ jsx("tbody", { children: history.map((invoice, index) => {
								const who = personOf({
									customerName: invoice.clientName,
									customerEmail: invoice.clientEmail
								});
								const when = splitDateTime(formatDate(invoice.createdAt));
								return /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("td", {
										className: "pl-recent__sr",
										children: (historyPage - 1) * HISTORY_PAGE_SIZE + index + 1
									}),
									/* @__PURE__ */ jsx("td", {
										className: "pl-recent__case",
										children: invoice.invoiceNumber || "-"
									}),
									/* @__PURE__ */ jsxs("td", { children: [
										/* @__PURE__ */ jsx("div", {
											className: "pl-recent__name",
											children: who.name
										}),
										who.email && /* @__PURE__ */ jsx("div", {
											className: "pl-recent__email",
											children: who.email
										}),
										invoice.source === "payment_link" && /* @__PURE__ */ jsx("span", {
											className: "pl-recent__badge",
											title: "Created with a payment link; settled automatically when it is paid",
											children: "Payment link"
										}),
										invoice.partner && /* @__PURE__ */ jsx("span", {
											className: "pl-recent__badge",
											title: `Partner: ${invoice.partner.companyName}`,
											children: invoice.partner.partnerCode || invoice.partner.companyName
										})
									] }),
									/* @__PURE__ */ jsxs("td", {
										className: "pl-recent__date",
										children: [/* @__PURE__ */ jsx("div", { children: when.date }), when.time && /* @__PURE__ */ jsx("div", {
											className: "pl-recent__time",
											children: when.time
										})]
									}),
									/* @__PURE__ */ jsx("td", {
										className: "pl-strong pl-recent__amount",
										children: formatMoney(invoice.amountCents, invoice.currency)
									}),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
										className: `pl-status pl-status--${invoice.status === "paid" ? "paid" : "pending"}`,
										children: statusLabel(invoice.status)
									}) }),
									/* @__PURE__ */ jsx("td", {
										className: "pl-recent__note",
										children: invoice.description || "-"
									}),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(ManualInvoiceCell, {
										invoice,
										downloading: downloadingId === invoice._id,
										sending: resendingId === invoice._id,
										onDownload: download,
										onSend: resendEmail,
										onMarkPaid: openMarkPaid
									}) })
								] }, invoice._id);
							}) })]
						})
					}),
					!historyLoading && history.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "mi-pagination",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "mi-pagination__info",
							children: [
								"Page ",
								historyPage,
								" of ",
								historyTotalPages,
								" · ",
								historyTotal,
								" invoice",
								historyTotal === 1 ? "" : "s"
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "mi-pagination__controls",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mi-btn mi-btn--ghost mi-btn--sm",
								onClick: () => goToHistoryPage(historyPage - 1),
								disabled: historyPage <= 1,
								children: "← Previous"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mi-btn mi-btn--ghost mi-btn--sm",
								onClick: () => goToHistoryPage(historyPage + 1),
								disabled: historyPage >= historyTotalPages,
								children: "Next →"
							})]
						})]
					})
				]
			}),
			markPaidInvoice && /* @__PURE__ */ jsx("div", {
				className: "mi-inv-modal",
				role: "presentation",
				onMouseDown: closeMarkPaid,
				children: /* @__PURE__ */ jsxs("div", {
					className: "mi-inv-modal__panel",
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "mi-modal-title",
					onMouseDown: (event) => event.stopPropagation(),
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "mi-inv-modal__head",
							children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
								className: "mi-eyebrow",
								children: "Mark as paid"
							}), /* @__PURE__ */ jsx("h3", {
								id: "mi-modal-title",
								children: markPaidInvoice.invoiceNumber
							})] }), /* @__PURE__ */ jsx("button", {
								className: "mi-icon-btn",
								type: "button",
								onClick: closeMarkPaid,
								disabled: markPaidBusy,
								"aria-label": "Close",
								children: "×"
							})]
						}),
						/* @__PURE__ */ jsxs("dl", {
							className: "mi-summary",
							children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Client" }), /* @__PURE__ */ jsx("dd", { children: markPaidInvoice.clientName })] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Amount" }), /* @__PURE__ */ jsx("dd", {
								className: "mi-cell-amount",
								children: formatMoney(markPaidInvoice.amountCents, markPaidInvoice.currency)
							})] })]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mi-inv-modal__note",
							children: [
								"The invoice PDF is regenerated as a paid receipt. No email is sent — use “Send Email” on the invoice afterward to send the updated receipt to ",
								markPaidInvoice.clientEmail,
								"."
							]
						}),
						markPaidError && /* @__PURE__ */ jsx("div", {
							className: "mi-alert",
							role: "alert",
							children: markPaidError
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mi-inv-modal__buttons",
							children: [/* @__PURE__ */ jsx("button", {
								className: "mi-btn mi-btn--ghost",
								type: "button",
								onClick: closeMarkPaid,
								disabled: markPaidBusy,
								children: "Cancel"
							}), /* @__PURE__ */ jsxs("button", {
								className: "mi-btn mi-btn--primary",
								type: "button",
								disabled: markPaidBusy,
								onClick: () => confirmMarkPaid(markPaidInvoice._id),
								children: [markPaidBusy && /* @__PURE__ */ jsx("span", {
									className: "mi-spinner",
									"aria-hidden": "true"
								}), markPaidBusy ? "Saving…" : "Confirm Paid"]
							})]
						})
					]
				})
			})
		]
	});
}
//#endregion
export { ManualInvoices as default };
