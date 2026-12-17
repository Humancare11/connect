import { t as api } from "./api-Hy3yifFV.js";
import { i as B2cInvoiceFields, n as splitDateTime, r as useB2cServices, t as personOf } from "./recentPayments-BKpLRFda.js";
/* empty css                      */
import { i as useInvoiceActions, n as InvoiceStatusPill, r as emailStatusLabel } from "./PaymentLinkInvoice-Cy0MsOY4.js";
import { useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/PaymentLinks.jsx
var ZERO_DECIMAL_CURRENCIES = new Set(["JPY"]);
var CURRENCY = "USD";
var CUSTOMER_TYPE = "b2c";
function currencyFactor(currency) {
	return ZERO_DECIMAL_CURRENCIES.has(String(currency).toUpperCase()) ? 1 : 100;
}
function formatMoney(amountMinor, currency = "USD") {
	const code = String(currency || "USD").toUpperCase();
	return (amountMinor / currencyFactor(code)).toLocaleString("en-US", {
		style: "currency",
		currency: code,
		maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2
	});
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
var invoicePeriod = `${String((/* @__PURE__ */ new Date()).getFullYear()).slice(-2)}${String((/* @__PURE__ */ new Date()).getMonth() + 1).padStart(2, "0")}`;
function statusLabel(status) {
	return status === "paid" ? "Paid" : status === "expired" ? "Expired" : "Pending";
}
function RecentInvoiceCell({ link, actions }) {
	const invoice = link.invoice;
	if (!invoice) return link.invoiceError ? /* @__PURE__ */ jsxs("div", {
		className: "pl-recent__inv",
		children: [/* @__PURE__ */ jsx("span", {
			className: "pl-recent__mail pl-recent__mail--bad",
			title: link.invoiceError,
			children: "Invoice failed"
		}), /* @__PURE__ */ jsx("div", {
			className: "pl-inline-actions",
			children: /* @__PURE__ */ jsx("button", {
				className: "pl-link-btn",
				type: "button",
				disabled: Boolean(actions.busy),
				onClick: () => actions.retryInvoice(link),
				children: actions.busy === `retry:${link._id}` ? "Retrying…" : "Retry invoice"
			})
		})]
	}) : "-";
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-recent__inv",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: `pl-recent__mail pl-recent__mail--${invoice.emailed ? "yes" : invoice.emailError ? "bad" : "no"}`,
				title: invoice.emailError || void 0,
				children: invoice.emailed ? "✓ Email sent" : invoice.emailError ? "Email failed — try again" : "Email not sent"
			}),
			link.invoiceError && /* @__PURE__ */ jsx("span", {
				className: "pl-recent__mail pl-recent__mail--bad",
				title: link.invoiceError,
				children: "Receipt not generated"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-inline-actions",
				children: [
					/* @__PURE__ */ jsx("button", {
						className: "pl-link-btn",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.download(invoice),
						children: actions.busy === `dl:${invoice._id}` ? "Preparing…" : "Download"
					}),
					/* @__PURE__ */ jsx("button", {
						className: "pl-link-btn pl-recent__send",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.sendEmail(link),
						children: actions.busy === `mail:${link._id}` ? "Sending…" : invoice.emailed ? "Resend Email" : "Send Email"
					}),
					link.invoiceError && /* @__PURE__ */ jsx("button", {
						className: "pl-link-btn",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.retryInvoice(link),
						children: actions.busy === `retry:${link._id}` ? "Retrying…" : "Retry receipt"
					})
				]
			})
		]
	});
}
function PaymentLinks() {
	const [person, setPerson] = useState({
		name: "",
		email: ""
	});
	const serviceState = useB2cServices();
	const { subtotal, count: itemCount } = serviceState;
	const [note, setNote] = useState("");
	const [created, setCreated] = useState(null);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	const [copied, setCopied] = useState(false);
	const [history, setHistory] = useState([]);
	const [historyLoading, setHistoryLoading] = useState(true);
	const awaitingPayment = useMemo(() => history.filter((link) => link.invoice?.status === "due").length, [history]);
	const generatedUrl = created?.url || (created ? `${window.location.origin}/pay/${created.token}` : "");
	const fetchHistory = () => {
		setHistoryLoading(true);
		api.get("/api/payments/admin/payment-links").then((res) => setHistory(res.data.links || [])).catch(() => setHistory([])).finally(() => setHistoryLoading(false));
	};
	useEffect(() => {
		fetchHistory();
	}, []);
	const actions = useInvoiceActions((invoice, link) => {
		if (invoice) setCreated((prev) => prev && prev._id === link._id ? {
			...prev,
			invoice
		} : prev);
		fetchHistory();
	});
	const resetForm = () => {
		setPerson({
			name: "",
			email: ""
		});
		serviceState.resetServices();
		setNote("");
	};
	const createLink = async (event) => {
		event.preventDefault();
		setError("");
		setCopied(false);
		setCreated(null);
		setLoading(true);
		try {
			const payload = {
				customerType: CUSTOMER_TYPE,
				...person,
				note,
				currency: CURRENCY,
				items: serviceState.toPayload()
			};
			setCreated((await api.post("/api/payments/admin/payment-links", payload)).data);
			resetForm();
			fetchHistory();
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to generate payment link.");
		} finally {
			setLoading(false);
		}
	};
	const copyHistoryLink = async (url) => {
		await navigator.clipboard.writeText(url);
	};
	const copyLink = async () => {
		if (!generatedUrl) return;
		await navigator.clipboard.writeText(generatedUrl);
		setCopied(true);
		setTimeout(() => setCopied(false), 1800);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-admin pl-admin--wide",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pl-admin__header pl-admin__header--surface",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("p", {
						className: "pl-admin__eyebrow",
						children: "Payment Admin"
					}),
					/* @__PURE__ */ jsx("h1", { children: "Generate Payment Link" }),
					/* @__PURE__ */ jsx("p", { children: "Create a fixed-amount payment page and send the link to a client." })
				] }), /* @__PURE__ */ jsxs("div", {
					className: "pl-header-metrics",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "pl-header-metric",
						children: [/* @__PURE__ */ jsx("span", { children: "Awaiting payment" }), /* @__PURE__ */ jsx("strong", { children: awaitingPayment })]
					}), /* @__PURE__ */ jsxs("div", {
						className: "pl-header-metric",
						children: [/* @__PURE__ */ jsx("span", { children: "Recent activity" }), /* @__PURE__ */ jsx("strong", { children: history.length })]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-admin__grid",
				children: [/* @__PURE__ */ jsxs("form", {
					className: "pl-card pl-form",
					onSubmit: createLink,
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "pl-form__title",
							children: [/* @__PURE__ */ jsx("h2", { children: "Payment Details" }), /* @__PURE__ */ jsxs("p", { children: [
								"The customer pays the total of the services (",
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
								}), /* @__PURE__ */ jsx("p", {
									className: "pl-terms",
									children: "Due on receipt. The customer pays as soon as they open the link."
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
							disabled: loading || !subtotal,
							children: loading ? "Generating..." : "Generate Link & Invoice"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "pl-hint",
							children: "The email is not sent automatically. Use the Send Email button after the link is created."
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "pl-card pl-preview",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "pl-preview__label",
							children: "Client will pay"
						}),
						/* @__PURE__ */ jsx("strong", { children: formatMoney(subtotal, CURRENCY) }),
						/* @__PURE__ */ jsx("p", { children: "This exact amount and currency will appear on the customer payment page." }),
						/* @__PURE__ */ jsx("span", {
							className: "pl-preview__from",
							children: "Amount = invoice Total"
						}),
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
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Services" }), /* @__PURE__ */ jsx("dd", { children: itemCount })] }),
								/* @__PURE__ */ jsxs("div", {
									className: "pl-invoice-preview__total",
									children: [/* @__PURE__ */ jsx("dt", { children: "Total" }), /* @__PURE__ */ jsx("dd", { children: formatMoney(subtotal, CURRENCY) })]
								})
							]
						})
					]
				})]
			}),
			created && /* @__PURE__ */ jsxs("div", {
				className: "pl-card pl-result pl-result--stack",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "pl-result__row",
					children: [/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "pl-result__label",
							children: "Generated payment link"
						}),
						/* @__PURE__ */ jsx("a", {
							href: generatedUrl,
							target: "_blank",
							rel: "noreferrer",
							children: generatedUrl
						}),
						/* @__PURE__ */ jsx("span", {
							className: "pl-result__amount",
							children: formatMoney(created.amountPaise, created.currency)
						})
					] }), /* @__PURE__ */ jsx("button", {
						className: "pl-secondary",
						type: "button",
						onClick: copyLink,
						children: copied ? "Copied" : "Copy Link"
					})]
				}), created.invoice && /* @__PURE__ */ jsxs("div", {
					className: "pl-invoice-box",
					children: [/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "pl-result__label",
							children: "Invoice"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pl-invoice-cell__top",
							children: [/* @__PURE__ */ jsx("strong", {
								className: "pl-strong",
								children: created.invoice.invoiceNumber
							}), /* @__PURE__ */ jsx(InvoiceStatusPill, { status: created.invoice.status })]
						}),
						/* @__PURE__ */ jsx("span", {
							className: `pl-email-flag${created.invoice.emailed ? " pl-email-flag--sent" : ""}`,
							children: created.invoice.emailed || created.invoice.emailError ? emailStatusLabel(created.invoice) : "Email not sent yet"
						})
					] }), /* @__PURE__ */ jsxs("div", {
						className: "pl-inline-actions",
						children: [/* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							disabled: Boolean(actions.busy),
							onClick: () => actions.download(created.invoice),
							children: actions.busy === `dl:${created.invoice._id}` ? "Preparing…" : "Download PDF"
						}), /* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							disabled: Boolean(actions.busy),
							onClick: () => actions.sendEmail(created),
							children: actions.busy === `mail:${created._id}` ? "Sending…" : created.invoice.emailed ? "Resend Email" : "Send Email"
						})]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-card pl-history",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "pl-history__head",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
						className: "pl-result__label",
						children: "History"
					}), /* @__PURE__ */ jsx("h2", { children: "Recent Payments" })] }), /* @__PURE__ */ jsx("button", {
						className: "pl-secondary",
						type: "button",
						onClick: fetchHistory,
						children: "Refresh"
					})]
				}), historyLoading ? /* @__PURE__ */ jsx("div", {
					className: "pl-empty",
					children: "Loading history..."
				}) : history.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "pl-empty",
					children: "No payment links generated yet."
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
							/* @__PURE__ */ jsx("th", { children: "Invoice" }),
							/* @__PURE__ */ jsx("th", { children: "Link" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: history.slice(0, 8).map((link, index) => {
							const person = personOf(link);
							const created = splitDateTime(formatDate(link.createdAt));
							return /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", {
									className: "pl-recent__sr",
									children: index + 1
								}),
								/* @__PURE__ */ jsx("td", {
									className: "pl-recent__case",
									children: link.invoice?.invoiceNumber || "-"
								}),
								/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("div", {
									className: "pl-recent__name",
									children: person.name
								}), person.email && /* @__PURE__ */ jsx("div", {
									className: "pl-recent__email",
									children: person.email
								})] }),
								/* @__PURE__ */ jsxs("td", {
									className: "pl-recent__date",
									children: [/* @__PURE__ */ jsx("div", { children: created.date }), created.time && /* @__PURE__ */ jsx("div", {
										className: "pl-recent__time",
										children: created.time
									})]
								}),
								/* @__PURE__ */ jsx("td", {
									className: "pl-strong pl-recent__amount",
									children: formatMoney(link.amountPaise, link.currency)
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
									className: `pl-status pl-status--${link.status}`,
									children: statusLabel(link.status)
								}) }),
								/* @__PURE__ */ jsx("td", {
									className: "pl-recent__note",
									children: link.note || "-"
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(RecentInvoiceCell, {
									link,
									actions
								}) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
									className: "pl-link-btn",
									type: "button",
									onClick: () => copyHistoryLink(link.url),
									children: "Copy"
								}) })
							] }, link._id || link.token);
						}) })]
					})
				})]
			})
		]
	});
}
//#endregion
export { PaymentLinks as default };
