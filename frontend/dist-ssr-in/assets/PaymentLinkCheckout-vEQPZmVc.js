import { t as api } from "./api-Hy3yifFV.js";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { FiInfo } from "react-icons/fi";
//#region src/pages/PaymentLinkCheckout.jsx
var stripePublishableKey = "pk_live_51TJvvkR8QB8PkUmsYMsRrC6yD1q2op0IihSHy4UaoADdsHWtJ5SpRtrqm5YVAmc5YyYeX865HQEteptvczYgR86K00kptAsaCZ";
var stripePromise = loadStripe(stripePublishableKey);
var stripeMode = stripePublishableKey.startsWith("pk_live_") ? "Live" : "Sandbox";
var ELEMENTS_APPEARANCE = {
	theme: "stripe",
	variables: {
		colorPrimary: "#1d4ed8",
		colorText: "#0f172a",
		colorDanger: "#dc2626",
		borderRadius: "8px",
		fontFamily: "'Inter'"
	}
};
var ZERO_DECIMAL_CURRENCIES = new Set(["JPY"]);
function currencyFactor(currency) {
	return ZERO_DECIMAL_CURRENCIES.has(String(currency).toUpperCase()) ? 1 : 100;
}
function formatMoney(amountMinor, currency = "INR") {
	const code = String(currency || "INR").toUpperCase();
	return (amountMinor / currencyFactor(code)).toLocaleString("en-IN", {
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
function CheckoutForm({ amountPaise, currency, token, email, onPaid }) {
	const stripe = useStripe();
	const elements = useElements();
	const [ready, setReady] = useState(false);
	const [paying, setPaying] = useState(false);
	const [error, setError] = useState("");
	const submit = async (event) => {
		event.preventDefault();
		if (!stripe || !elements) return;
		setError("");
		setPaying(true);
		try {
			const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
				elements,
				confirmParams: { payment_method_data: { billing_details: { email } } },
				redirect: "if_required"
			});
			if (confirmError) {
				setError(confirmError.message || "Payment failed.");
				return;
			}
			if (paymentIntent?.status === "succeeded") {
				const res = await api.post(`/api/payments/payment-links/${token}/confirm`, { paymentIntentId: paymentIntent.id });
				onPaid({
					paymentIntentId: paymentIntent.id,
					...res.data
				});
			}
		} catch (err) {
			setError(err.response?.data?.msg || "Payment failed. Please try again.");
		} finally {
			setPaying(false);
		}
	};
	return /* @__PURE__ */ jsxs("form", {
		className: "plc-form",
		onSubmit: submit,
		children: [
			/* @__PURE__ */ jsx(PaymentElement, {
				onReady: () => setReady(true),
				onLoadError: ({ error: loadError }) => setError(loadError?.message || "Unable to load the card form. Please refresh and try again."),
				options: {
					layout: "tabs",
					paymentMethodOrder: ["card"]
				}
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "plc-error",
				children: error
			}),
			/* @__PURE__ */ jsx("button", {
				type: "submit",
				disabled: !stripe || !ready || paying,
				children: paying ? "Processing..." : `Pay ${formatMoney(amountPaise, currency)}`
			})
		]
	});
}
var VISUALLY_HIDDEN = {
	position: "absolute",
	width: 1,
	height: 1,
	padding: 0,
	margin: -1,
	overflow: "hidden",
	clip: "rect(0, 0, 0, 0)",
	whiteSpace: "nowrap",
	border: 0
};
function PaymentLinkCheckoutPage() {
	const { token } = useParams();
	const [link, setLink] = useState(null);
	const [clientSecret, setClientSecret] = useState("");
	const [loading, setLoading] = useState(true);
	const [creating, setCreating] = useState(false);
	const [paidRef, setPaidRef] = useState("");
	const [receipt, setReceipt] = useState(null);
	const [error, setError] = useState("");
	const [billingEmail, setBillingEmail] = useState("");
	const amountLabel = useMemo(() => link ? formatMoney(link.amountPaise, link.currency) : "", [link]);
	useEffect(() => {
		setLoading(true);
		api.get(`/api/payments/payment-links/${token}`).then((res) => setLink(res.data)).catch((err) => setError(err.response?.data?.msg || "Payment link not found.")).finally(() => setLoading(false));
	}, [token]);
	async function startPayment() {
		setError("");
		setCreating(true);
		try {
			setClientSecret((await api.post(`/api/payments/payment-links/${token}/create-intent`)).data.clientSecret);
		} catch (err) {
			setError(err.response?.data?.msg || "Unable to initialize payment.");
		} finally {
			setCreating(false);
		}
	}
	useEffect(() => {
		if (link && !clientSecret && link.status !== "paid" && !error) startPayment();
	}, [
		link,
		clientSecret,
		error,
		token
	]);
	const handlePaid = (payment) => {
		const paidAt = payment.paidAt || (/* @__PURE__ */ new Date()).toISOString();
		setPaidRef(payment.paymentIntentId);
		setReceipt({
			paymentIntentId: payment.paymentIntentId,
			amountPaise: payment.amountPaise || link.amountPaise,
			currency: payment.currency || link.currency,
			paidAt,
			note: link.note
		});
		setLink((prev) => prev ? {
			...prev,
			status: "paid",
			paidAt,
			paymentIntentId: payment.paymentIntentId
		} : prev);
	};
	const printReceipt = () => {
		window.print();
	};
	const downloadReceipt = () => {
		const data = receipt || {
			paymentIntentId: paidRef || link?.paymentIntentId,
			amountPaise: link?.amountPaise,
			currency: link?.currency,
			paidAt: link?.paidAt,
			note: link?.note
		};
		const lines = [
			"Humancare Payment Receipt",
			`Transaction ID: ${data.paymentIntentId || "-"}`,
			`Amount Paid: ${formatMoney(data.amountPaise || 0, data.currency)}`,
			`Currency: ${String(data.currency || "").toUpperCase()}`,
			`Payment Date: ${formatDate(data.paidAt)}`,
			`Note: ${data.note || "-"}`
		];
		const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const linkEl = document.createElement("a");
		linkEl.href = url;
		linkEl.download = `payment-receipt-${data.paymentIntentId || "receipt"}.txt`;
		linkEl.click();
		URL.revokeObjectURL(url);
	};
	return /* @__PURE__ */ jsx("div", {
		className: "plc-page",
		children: /* @__PURE__ */ jsxs("section", {
			className: "plc-card",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "plc-topbar",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "plc-brand",
					children: [/* @__PURE__ */ jsx("span", {
						className: "plc-brand-icon",
						children: "🩺"
					}), /* @__PURE__ */ jsx("strong", { children: "Humancare Connect" })]
				}), /* @__PURE__ */ jsx("span", {
					className: "plc-badge",
					children: stripeMode
				})]
			}), loading ? /* @__PURE__ */ jsxs("div", {
				className: "plc-state",
				children: [/* @__PURE__ */ jsx("h1", {
					style: VISUALLY_HIDDEN,
					children: "Secure Payment"
				}), "Loading payment..."]
			}) : error && !link ? /* @__PURE__ */ jsxs("div", {
				className: "plc-error",
				children: [/* @__PURE__ */ jsx("h1", {
					style: VISUALLY_HIDDEN,
					children: "Secure Payment"
				}), error]
			}) : paidRef || link?.status === "paid" ? /* @__PURE__ */ jsxs("div", {
				className: "plc-grid plc-success-grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "plc-summary-panel",
					children: [
						/* @__PURE__ */ jsx("span", { children: "Pay Humancare Connect" }),
						/* @__PURE__ */ jsx("h1", { children: amountLabel }),
						/* @__PURE__ */ jsxs("div", {
							className: "plc-order-lines",
							children: [
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Online consultation" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Subtotal" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Tax" }), /* @__PURE__ */ jsx("strong", { children: formatMoney(0, link.currency) })] }),
								/* @__PURE__ */ jsxs("div", {
									className: "plc-total-line",
									children: [/* @__PURE__ */ jsx("span", { children: "Total paid" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })]
								})
							]
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "plc-right-panel plc-success-panel",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "plc-success-mark",
							children: "✓"
						}),
						/* @__PURE__ */ jsx("h2", { children: "Thanks for your payment" }),
						/* @__PURE__ */ jsx("p", { children: "A payment to Humancare Connect, Inc will appear on your statement." }),
						/* @__PURE__ */ jsxs("div", {
							className: "plc-receipt-box",
							children: [
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Transaction ID" }), /* @__PURE__ */ jsx("strong", { children: paidRef || link?.paymentIntentId || "-" })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Amount Paid" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Currency" }), /* @__PURE__ */ jsx("strong", { children: String(link?.currency || "").toUpperCase() })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Payment Date" }), /* @__PURE__ */ jsx("strong", { children: formatDate(receipt?.paidAt || link?.paidAt || /* @__PURE__ */ new Date()) })] })
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "plc-actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: downloadReceipt,
								children: "Download Receipt"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "plc-print",
								onClick: printReceipt,
								children: "Print Receipt"
							})]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "plc-powered",
							children: "Powered by stripe"
						})
					]
				})]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "plc-grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "plc-summary-panel",
					children: [/* @__PURE__ */ jsx("h1", { children: amountLabel }), /* @__PURE__ */ jsxs("div", {
						className: "plc-order-lines",
						children: [
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Online consultation" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })] }),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Subtotal" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })] }),
							/* @__PURE__ */ jsxs("div", {
								className: "plc-order-line plc-tax-line",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "plc-tax-label",
									children: ["Tax", /* @__PURE__ */ jsxs("span", {
										className: "plc-info-icon",
										"aria-label": "Tax information",
										children: [/* @__PURE__ */ jsx(FiInfo, {}), /* @__PURE__ */ jsx("span", {
											className: "plc-tooltip",
											children: "Tax is determined by billing information."
										})]
									})]
								}), /* @__PURE__ */ jsx("strong", { children: formatMoney(0, link.currency) })]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "plc-total-line",
								children: [/* @__PURE__ */ jsx("span", { children: "Total due" }), /* @__PURE__ */ jsx("strong", { children: amountLabel })]
							})
						]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "plc-right-panel",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "plc-payment-header",
							children: /* @__PURE__ */ jsx("span", { children: "Contact information" })
						}),
						/* @__PURE__ */ jsxs("label", {
							className: "plc-field",
							children: [/* @__PURE__ */ jsx("span", { children: "Email" }), /* @__PURE__ */ jsx("input", {
								type: "email",
								value: billingEmail,
								onChange: (e) => setBillingEmail(e.target.value),
								placeholder: "email@example.com",
								required: true
							})]
						}),
						!stripePromise ? /* @__PURE__ */ jsx("div", {
							className: "plc-error",
							children: "Stripe publishable key is not configured."
						}) : !clientSecret ? /* @__PURE__ */ jsx(Fragment$1, { children: error ? /* @__PURE__ */ jsx("div", {
							className: "plc-error",
							children: error
						}) : /* @__PURE__ */ jsx("div", {
							className: "plc-state",
							children: "Preparing payment..."
						}) }) : /* @__PURE__ */ jsx(Elements, {
							stripe: stripePromise,
							options: {
								clientSecret,
								appearance: ELEMENTS_APPEARANCE,
								fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" }]
							},
							children: /* @__PURE__ */ jsx(CheckoutForm, {
								amountPaise: link.amountPaise,
								currency: link.currency,
								token,
								email: billingEmail,
								onPaid: handlePaid
							})
						}),
						/* @__PURE__ */ jsx("div", {
							className: "plc-powered",
							children: "Powered by stripe"
						})
					]
				})]
			})]
		})
	});
}
function PaymentLinkCheckout() {
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(Helmet, { children: /* @__PURE__ */ jsx("title", { children: "Secure Payment | Humancare Connect" }) }), /* @__PURE__ */ jsx(PaymentLinkCheckoutPage, {})] });
}
//#endregion
export { PaymentLinkCheckout as default };
