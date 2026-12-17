import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
/* empty css                      */
import { i as useInvoiceActions, t as InvoiceCell } from "./PaymentLinkInvoice-Cy0MsOY4.js";
import { useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/PaymentLinkHistory.jsx
var SUPPORTED_CURRENCIES = ["USD"];
var ZERO_DECIMAL_CURRENCIES = new Set(["JPY"]);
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
function statusLabel(status) {
	return status === "paid" ? "Paid" : status === "expired" ? "Expired" : "Pending";
}
function cardLabel(cardDetails) {
	if (!cardDetails?.last4) return "-";
	const brand = cardDetails.brand ? cardDetails.brand.toUpperCase() : "CARD";
	const type = cardDetails.cardType ? ` ${cardDetails.cardType}` : "";
	return `${cardDetails.maskedNumber || `**** **** **** ${cardDetails.last4}`} · ${brand}${type} · Last 4 ${cardDetails.last4}`;
}
function PaymentLinkHistory() {
	const { admin } = useAdmin();
	const isSuperAdmin = admin?.role === "superadmin";
	const [links, setLinks] = useState([]);
	const [creators, setCreators] = useState([]);
	const [filters, setFilters] = useState({
		startDate: "",
		endDate: "",
		status: "",
		emailStatus: "",
		createdBy: "",
		currency: "",
		amountMin: "",
		amountMax: "",
		q: ""
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const query = useMemo(() => {
		const params = new URLSearchParams();
		Object.entries(filters).forEach(([key, value]) => {
			if (value) params.set(key, value);
		});
		return params.toString();
	}, [filters]);
	const fetchLinks = () => {
		setLoading(true);
		setError("");
		api.get(`/api/payments/admin/payment-links${query ? `?${query}` : ""}`).then((res) => setLinks(res.data.links || [])).catch((err) => setError(err.response?.data?.msg || "Failed to load payment history.")).finally(() => setLoading(false));
	};
	useEffect(() => {
		if (!isSuperAdmin) return;
		api.get("/api/payments/admin/payment-link-creators").then((res) => setCreators(res.data.creators || [])).catch(() => setCreators([]));
	}, [isSuperAdmin]);
	useEffect(() => {
		fetchLinks();
	}, [query]);
	const setFilter = (key, value) => {
		setFilters((prev) => ({
			...prev,
			[key]: value
		}));
	};
	const resetFilters = () => {
		setFilters({
			startDate: "",
			endDate: "",
			status: "",
			emailStatus: "",
			createdBy: "",
			currency: "",
			amountMin: "",
			amountMax: "",
			q: ""
		});
	};
	const actions = useInvoiceActions(() => fetchLinks());
	const copyLink = async (url) => {
		await navigator.clipboard.writeText(url);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-admin pl-admin--wide",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "pl-admin__header pl-admin__header--surface",
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("p", {
						className: "pl-admin__eyebrow",
						children: isSuperAdmin ? "Super Admin" : "Payment Admin"
					}),
					/* @__PURE__ */ jsx("h1", { children: "Payment History" }),
					/* @__PURE__ */ jsx("p", { children: "Filter and review generated payment links, payment status, card metadata, and creator details." })
				] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-card pl-filterbar pl-filterbar--advanced",
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: "pl-filter-search",
						children: [/* @__PURE__ */ jsx("span", { children: "Search" }), /* @__PURE__ */ jsx("input", {
							type: "search",
							placeholder: "Search note, token, transaction ID",
							value: filters.q,
							onChange: (event) => setFilter("q", event.target.value)
						})]
					}),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Date From" }), /* @__PURE__ */ jsx("input", {
						type: "date",
						value: filters.startDate,
						onChange: (event) => setFilter("startDate", event.target.value)
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Date To" }), /* @__PURE__ */ jsx("input", {
						type: "date",
						value: filters.endDate,
						onChange: (event) => setFilter("endDate", event.target.value)
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Status" }), /* @__PURE__ */ jsxs("select", {
						value: filters.status,
						onChange: (event) => setFilter("status", event.target.value),
						children: [
							/* @__PURE__ */ jsx("option", {
								value: "",
								children: "All Statuses"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "pending",
								children: "Pending"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "paid",
								children: "Paid"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "expired",
								children: "Expired"
							})
						]
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Email" }), /* @__PURE__ */ jsxs("select", {
						value: filters.emailStatus,
						onChange: (event) => setFilter("emailStatus", event.target.value),
						children: [
							/* @__PURE__ */ jsx("option", {
								value: "",
								children: "All"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "sent",
								children: "Sent"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "unsent",
								children: "Not sent"
							})
						]
					})] }),
					isSuperAdmin && /* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Payment Admin" }), /* @__PURE__ */ jsxs("select", {
						value: filters.createdBy,
						onChange: (event) => setFilter("createdBy", event.target.value),
						children: [/* @__PURE__ */ jsx("option", {
							value: "",
							children: "All Payment Admins"
						}), creators.map((creator) => /* @__PURE__ */ jsxs("option", {
							value: creator._id,
							children: [
								creator.name,
								" (",
								creator.email,
								")"
							]
						}, creator._id))]
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Currency" }), /* @__PURE__ */ jsxs("select", {
						value: filters.currency,
						onChange: (event) => setFilter("currency", event.target.value),
						children: [/* @__PURE__ */ jsx("option", {
							value: "",
							children: "All Currencies"
						}), SUPPORTED_CURRENCIES.map((code) => /* @__PURE__ */ jsx("option", {
							value: code,
							children: code
						}, code))]
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Min Amount" }), /* @__PURE__ */ jsx("input", {
						type: "number",
						min: "0",
						step: "0.01",
						value: filters.amountMin,
						onChange: (event) => setFilter("amountMin", event.target.value)
					})] }),
					/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("span", { children: "Max Amount" }), /* @__PURE__ */ jsx("input", {
						type: "number",
						min: "0",
						step: "0.01",
						value: filters.amountMax,
						onChange: (event) => setFilter("amountMax", event.target.value)
					})] }),
					/* @__PURE__ */ jsxs("div", {
						className: "pl-filter-actions",
						children: [/* @__PURE__ */ jsx("button", {
							className: "pl-secondary",
							type: "button",
							onClick: fetchLinks,
							children: "Refresh"
						}), /* @__PURE__ */ jsx("button", {
							className: "pl-link-btn",
							type: "button",
							onClick: resetFilters,
							children: "Reset"
						})]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-card pl-history",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "pl-history__head",
						children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
							className: "pl-result__label",
							children: "Records"
						}), /* @__PURE__ */ jsxs("h2", { children: [
							links.length,
							" payment record",
							links.length === 1 ? "" : "s"
						] })] })
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "pl-error",
						children: error
					}),
					loading ? /* @__PURE__ */ jsx("div", {
						className: "pl-empty",
						children: "Loading payment history..."
					}) : links.length === 0 ? /* @__PURE__ */ jsx("div", {
						className: "pl-empty",
						children: "No payment records found."
					}) : /* @__PURE__ */ jsx("div", {
						className: "pl-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "pl-table pl-table--wide",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Created Date" }),
								/* @__PURE__ */ jsx("th", { children: "Amount" }),
								/* @__PURE__ */ jsx("th", { children: "Currency" }),
								/* @__PURE__ */ jsx("th", { children: "Status" }),
								/* @__PURE__ */ jsx("th", { children: "Note" }),
								/* @__PURE__ */ jsx("th", { children: "Payment Admin Name" }),
								/* @__PURE__ */ jsx("th", { children: "Card Details" }),
								/* @__PURE__ */ jsx("th", { children: "Invoice" }),
								/* @__PURE__ */ jsx("th", { children: "Payment Link" })
							] }) }), /* @__PURE__ */ jsx("tbody", { children: links.map((link) => /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", { children: formatDate(link.createdAt) }),
								/* @__PURE__ */ jsx("td", {
									className: "pl-strong",
									children: formatMoney(link.amountPaise, link.currency)
								}),
								/* @__PURE__ */ jsx("td", { children: String(link.currency || "").toUpperCase() }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
									className: `pl-status pl-status--${link.status}`,
									children: statusLabel(link.status)
								}) }),
								/* @__PURE__ */ jsx("td", { children: link.note || "-" }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
									className: "pl-person",
									children: [/* @__PURE__ */ jsx("strong", { children: link.createdBy?.name || "Unknown" }), /* @__PURE__ */ jsx("span", { children: link.createdBy?.email || "-" })]
								}) }),
								/* @__PURE__ */ jsx("td", { children: cardLabel(link.cardDetails) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(InvoiceCell, {
									link,
									actions
								}) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
									className: "pl-link-btn",
									type: "button",
									onClick: () => copyLink(link.url),
									children: "Copy"
								}) })
							] }, link._id || link.token)) })]
						})
					})
				]
			})
		]
	});
}
//#endregion
export { PaymentLinkHistory as default };
