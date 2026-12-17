import { t as api } from "./api-Hy3yifFV.js";
import { p as useToast } from "../entry-server.js";
import { t as RetryButton } from "./RetryButton-CH53e589.js";
import { useCallback, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/PaymentHistory.jsx
function formatDate(d) {
	if (!d) return "—";
	const parsed = new Date(d);
	if (isNaN(parsed)) return d;
	return parsed.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function formatAmount(amountCents, currency = "usd") {
	const amount = (Number(amountCents) || 0) / 100;
	try {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: String(currency || "usd").toUpperCase()
		}).format(amount);
	} catch {
		return `${String(currency || "USD").toUpperCase()} ${amount.toFixed(2)}`;
	}
}
function gatewayLabel(gateway) {
	return gateway === "paypal" ? "PayPal" : "Card";
}
function PaymentHistory() {
	const toast = useToast();
	const [payments, setPayments] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [downloadingId, setDownloadingId] = useState("");
	const loadPayments = useCallback(async (targetPage = 1) => {
		setLoading(true);
		setError("");
		try {
			const res = await api.get("/api/payments/mine", { params: {
				page: targetPage,
				limit: 20
			} });
			setPayments(Array.isArray(res.data?.payments) ? res.data.payments : []);
			setTotalPages(res.data?.totalPages || 1);
			setPage(res.data?.page || targetPage);
		} catch (err) {
			console.error("Failed to load payment history", err);
			if (err.response) setError(err.response.status === 401 ? "Your session has expired. Please log in again to view your payment history." : err.response.data?.msg || "We couldn't load your payment history. Please try again.");
			else if (err.request) setError("We couldn't reach the server. Please check your connection and try again.");
			else setError("We couldn't load your payment history. Please try again.");
			setPayments([]);
		} finally {
			setLoading(false);
		}
	}, []);
	useEffect(() => {
		loadPayments(1);
	}, [loadPayments]);
	const handleDownload = async (paymentId) => {
		setDownloadingId(paymentId);
		try {
			const url = (await api.get(`/api/payments/${paymentId}/invoice-url`)).data?.url;
			if (url) window.open(url, "_blank", "noopener,noreferrer");
		} catch (err) {
			console.error("Failed to fetch invoice URL", err);
			toast.error(err?.response?.data?.msg || "Invoice isn't ready yet. Please try again in a moment.");
		} finally {
			setDownloadingId("");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "ph-page",
		children: [/* @__PURE__ */ jsx("div", {
			className: "ph-header",
			children: /* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("p", {
					className: "ph-eyebrow",
					children: "Billing"
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "ph-title",
					children: "Payment History"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "ph-subtitle",
					children: "View your past payments and download invoices for your records."
				})
			] })
		}), /* @__PURE__ */ jsx("div", {
			className: "ph-panel",
			children: loading ? /* @__PURE__ */ jsx("div", {
				className: "ph-state",
				children: "Loading payment history…"
			}) : error ? /* @__PURE__ */ jsxs("div", {
				className: "ph-state ph-state--error",
				children: [error, /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(RetryButton, { onRetry: () => loadPayments(1) }) })]
			}) : payments.length === 0 ? /* @__PURE__ */ jsx("div", {
				className: "ph-state",
				children: "No payments yet. Your payment history will appear here after your first booking."
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
				className: "ph-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "ph-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Date" }),
						/* @__PURE__ */ jsx("th", { children: "Description" }),
						/* @__PURE__ */ jsx("th", { children: "Method" }),
						/* @__PURE__ */ jsx("th", { children: "Amount" }),
						/* @__PURE__ */ jsx("th", { children: "Invoice" }),
						/* @__PURE__ */ jsx("th", {})
					] }) }), /* @__PURE__ */ jsx("tbody", { children: payments.map((p) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", {
							"data-label": "Date",
							className: "ph-date",
							children: formatDate(p.paidAt)
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Description",
							className: "ph-desc",
							children: "Tele Consultation"
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Method",
							children: gatewayLabel(p.gateway)
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Amount",
							className: "ph-amount",
							children: formatAmount(p.amountCents, p.currency)
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Invoice",
							className: "ph-invoice-cell",
							children: p.invoice ? /* @__PURE__ */ jsx("span", {
								className: "ph-invoice-no",
								children: p.invoice.invoiceNumber
							}) : /* @__PURE__ */ jsx("span", {
								className: "ph-invoice-pending",
								children: "Generating…"
							})
						}),
						/* @__PURE__ */ jsx("td", {
							className: "ph-action-cell",
							children: /* @__PURE__ */ jsx("button", {
								className: "ph-download-btn",
								disabled: !p.invoice || downloadingId === p._id,
								onClick: () => handleDownload(p._id),
								children: downloadingId === p._id ? "…" : "⬇ Download"
							})
						})
					] }, p._id)) })]
				})
			}), totalPages > 1 && /* @__PURE__ */ jsxs("div", {
				className: "ph-pagination",
				children: [
					/* @__PURE__ */ jsx("button", {
						disabled: page <= 1,
						onClick: () => loadPayments(page - 1),
						children: "Previous"
					}),
					/* @__PURE__ */ jsxs("span", { children: [
						"Page ",
						page,
						" of ",
						totalPages
					] }),
					/* @__PURE__ */ jsx("button", {
						disabled: page >= totalPages,
						onClick: () => loadPayments(page + 1),
						children: "Next"
					})
				]
			})] })
		})]
	});
}
//#endregion
export { PaymentHistory as default };
