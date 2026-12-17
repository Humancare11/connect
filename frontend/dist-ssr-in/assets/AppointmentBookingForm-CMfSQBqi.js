import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { i as withBookingSource } from "./bookingSource-DwHOEJPz.js";
import { D as usePricingMeta, E as usePrices, M as useAuth, _ as formatPrice, b as paymentStepState, g as useSiteCurrency, u as SEO, v as normalizeCurrency, w as selectionPriceInfo, x as paypalProviderProps, y as paymentStepKey } from "../entry-server.js";
import { n as HealthcareIcon } from "./HealthcareIcon-BpWnyyc4.js";
import { n as selectionFromUrl, r as selectionMatchesRoute, t as normalizeAppointmentTree } from "./appointmentTree-CSdCL0mn.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
import { n as useServiceRecord } from "./useServicePrice-DYpD7m5r.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { i as profileIsComplete, n as WEB_CLIENT_CONFIG, r as isProfileIncompleteError, t as PatientDetailsStep } from "./Appointment-BqITLBmd.js";
import { n as track, t as bookingServiceType } from "./track-DORRKsvS.js";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
//#region src/utils/paymentFields.js
function paymentFields(gateway, paymentRef) {
	if (gateway === "razorpay") return {
		razorpayOrderId: paymentRef?.razorpay_order_id,
		razorpayPaymentId: paymentRef?.razorpay_payment_id,
		razorpaySignature: paymentRef?.razorpay_signature
	};
	if (gateway === "paypal") return { paypalOrderId: paymentRef };
	return { paymentIntentId: paymentRef };
}
//#endregion
//#region src/utils/booking.js
var BOOKING_PENDING_KEY$1 = "hcc_booking_pending";
var BOOKING_RESUME_KEY$1 = "hcc_booking_resume_after_login";
function readPendingBooking$1() {
	const raw = sessionStorage.getItem(BOOKING_PENDING_KEY$1);
	if (!raw) return null;
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
function savePendingBooking$1(payload) {
	sessionStorage.setItem(BOOKING_PENDING_KEY$1, JSON.stringify(payload));
}
function clearPendingBooking() {
	sessionStorage.removeItem(BOOKING_PENDING_KEY$1);
}
function getClientTimezone$1() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}
function toAppointmentUtc$1(date, time) {
	if (!date || !time) return "";
	const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
	if (!match) return "";
	let hours = Number(match[1]);
	const minutes = Number(match[2]);
	const meridiem = match[3]?.toUpperCase();
	if (meridiem === "PM" && hours !== 12) hours += 12;
	if (meridiem === "AM" && hours === 12) hours = 0;
	const localDate = /* @__PURE__ */ new Date(`${date}T00:00:00`);
	if (Number.isNaN(localDate.getTime())) return "";
	localDate.setHours(hours, minutes, 0, 0);
	return localDate.toISOString();
}
function formatDisplayDate$1(dateStr) {
	if (!dateStr) return "";
	return (/* @__PURE__ */ new Date(dateStr + "T00:00:00")).toLocaleDateString("en-GB", {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric"
	});
}
//#endregion
//#region src/utils/razorpayCheckout.js
var RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
var loads = /* @__PURE__ */ new WeakMap();
function loadRazorpayScript(doc = typeof document === "undefined" ? null : document, win = typeof window === "undefined" ? null : window) {
	if (!doc || !win) return Promise.resolve(false);
	if (win.Razorpay) return Promise.resolve(true);
	if (loads.has(win)) return loads.get(win);
	const loading = new Promise((resolve) => {
		const script = doc.createElement("script");
		script.src = RAZORPAY_SCRIPT_URL;
		script.async = true;
		script.onload = () => resolve(Boolean(win.Razorpay));
		script.onerror = () => {
			script.remove();
			resolve(false);
		};
		doc.body.appendChild(script);
	}).then((ok) => {
		if (!ok) loads.delete(win);
		return ok;
	});
	loads.set(win, loading);
	return loading;
}
function razorpayPrefill(user) {
	return {
		name: String(user?.name || "").trim(),
		email: String(user?.email || "").trim(),
		contact: String(user?.mobile || user?.phone || "").trim()
	};
}
function buildRazorpayOptions({ keyId, order, user, description = "Consultation booking fee", onSuccess, onDismiss }) {
	let settled = false;
	return {
		key: keyId,
		order_id: order?.orderId,
		amount: order?.amountCents,
		currency: "INR",
		name: "Humancare Connect",
		description,
		prefill: razorpayPrefill(user),
		theme: { color: "#0a1f44" },
		retry: { enabled: true },
		handler: (response) => {
			if (settled) return;
			settled = true;
			onSuccess?.(response);
		},
		modal: {
			confirm_close: true,
			ondismiss: () => {
				if (!settled) onDismiss?.();
			}
		}
	};
}
//#endregion
//#region src/components/ReportFileList.jsx
var FILE_ICONS = {
	pdf: "📄",
	image: "🖼️",
	doc: "📝",
	default: "📎"
};
function fileIcon(type = "") {
	if (type.includes("pdf")) return FILE_ICONS.pdf;
	if (type.startsWith("image/")) return FILE_ICONS.image;
	if (type.includes("word") || type.includes("doc")) return FILE_ICONS.doc;
	return FILE_ICONS.default;
}
function formatBytes(b) {
	if (!b) return "";
	if (b < 1024) return `${b} B`;
	if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
	return `${(b / 1048576).toFixed(1)} MB`;
}
function ReportFileList({ files, onRemove, uploaded = false }) {
	if (!Array.isArray(files) || files.length === 0) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "ap-report-list",
		children: [uploaded && /* @__PURE__ */ jsx("span", {
			role: "status",
			style: {
				position: "absolute",
				width: 1,
				height: 1,
				overflow: "hidden",
				clip: "rect(0 0 0 0)"
			},
			children: files.length === 1 ? "1 file uploaded" : `${files.length} files uploaded`
		}), files.map((f, i) => /* @__PURE__ */ jsxs("div", {
			className: "ap-report-item",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "ap-report-icon",
					children: fileIcon(f.type)
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "ap-report-meta",
					children: [/* @__PURE__ */ jsx("span", {
						className: "ap-report-name",
						children: f.name
					}), /* @__PURE__ */ jsxs("span", {
						className: "ap-report-size",
						children: [formatBytes(f.size), uploaded && /* @__PURE__ */ jsx("span", {
							className: "ap-report-uploaded",
							style: {
								marginLeft: 8,
								color: "#15803d",
								fontWeight: 600
							},
							children: "✓ Uploaded"
						})]
					})]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "ap-report-remove",
					"aria-label": `Remove ${f.name}`,
					onClick: () => onRemove(i),
					children: "×"
				})
			]
		}, `${f.name}-${i}`))]
	});
}
//#endregion
//#region src/pages/AppointmentBookingForm.jsx
var stripePromise = loadStripe("pk_live_51TJvvkR8QB8PkUmsYMsRrC6yD1q2op0IihSHy4UaoADdsHWtJ5SpRtrqm5YVAmc5YyYeX865HQEteptvczYgR86K00kptAsaCZ");
var PAYPAL_CLIENT_ID = "";
var RAZORPAY_KEY_ID = "";
function PayPalScope({ clientId, currency, children }) {
	if (String(currency || "").toUpperCase() === "INR") return children;
	const props = paypalProviderProps(clientId, currency);
	return /* @__PURE__ */ jsx(PayPalScriptProvider, {
		options: props.options,
		children
	}, props.key);
}
var BOOKING_PENDING_KEY = "hcc_booking_pending";
var BOOKING_RESUME_KEY = "hcc_booking_resume_after_login";
function readPendingBooking() {
	const raw = sessionStorage.getItem(BOOKING_PENDING_KEY);
	if (!raw) return null;
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
function savePendingBooking(payload) {
	sessionStorage.setItem(BOOKING_PENDING_KEY, JSON.stringify(payload));
}
function getClientTimezone() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}
function toAppointmentUtc(date, time) {
	if (!date || !time) return "";
	const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
	if (!match) return "";
	let hours = Number(match[1]);
	const minutes = Number(match[2]);
	const meridiem = match[3]?.toUpperCase();
	if (meridiem === "PM" && hours !== 12) hours += 12;
	if (meridiem === "AM" && hours === 12) hours = 0;
	const localDate = /* @__PURE__ */ new Date(`${date}T00:00:00`);
	if (Number.isNaN(localDate.getTime())) return "";
	localDate.setHours(hours, minutes, 0, 0);
	return localDate.toISOString();
}
var ELEMENTS_APPEARANCE = {
	theme: "stripe",
	variables: {
		colorPrimary: "#1a3a5c",
		colorBackground: "#ffffff",
		colorText: "#111827",
		colorDanger: "#dc2626",
		fontFamily: "'Inter'",
		borderRadius: "8px",
		fontSizeBase: "14px",
		spacingUnit: "4px"
	},
	rules: {
		".Input": {
			border: "1px solid #d1d5db",
			boxShadow: "none",
			backgroundColor: "#f9fafb"
		},
		".Input:focus": {
			border: "1px solid #1a3a5c",
			boxShadow: "0 0 0 3px rgba(26,58,92,.1)",
			backgroundColor: "#fff"
		},
		".Label": {
			color: "#374151",
			fontWeight: "600",
			fontSize: "13px"
		},
		".Tab": {
			border: "1px solid #d1d5db",
			borderRadius: "8px"
		},
		".Tab:hover": { border: "1px solid #1a3a5c" },
		".Tab--selected": {
			border: "1px solid #1a3a5c",
			backgroundColor: "#eef4fb"
		}
	}
};
var ALL_TIME_SLOTS = [];
for (let hour = 0; hour < 24; hour++) for (let minute = 0; minute < 60; minute += 30) {
	const date = /* @__PURE__ */ new Date();
	date.setHours(hour, minute, 0, 0);
	ALL_TIME_SLOTS.push(date.toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
		hour12: true
	}));
}
function isSlotPassed(dateStr, slot) {
	if (dateStr !== (/* @__PURE__ */ new Date()).toISOString().split("T")[0]) return false;
	const now = /* @__PURE__ */ new Date();
	const [time, ampm] = slot.split(" ");
	let [h, m] = time.split(":").map(Number);
	if (ampm === "PM" && h !== 12) h += 12;
	if (ampm === "AM" && h === 12) h = 0;
	return now.getHours() > h || now.getHours() === h && now.getMinutes() >= m;
}
function formatDisplayDate(dateStr) {
	if (!dateStr) return "";
	const [year, month, day] = dateStr.split("-");
	if (!year || !month || !day) return dateStr;
	return `${month}/${day}/${year}`;
}
function StripeForm({ clientSecret, amount, currency, selection, formData, uploadedReports, onSuccess }) {
	const stripe = useStripe();
	const elements = useElements();
	const [paying, setPaying] = useState(false);
	const [payError, setPayError] = useState("");
	const [ready, setReady] = useState(false);
	const handlePay = async (e) => {
		e.preventDefault();
		if (!stripe || !elements) return;
		setPaying(true);
		setPayError("");
		savePendingBooking({
			selection,
			formData,
			uploadedReports
		});
		track("payment_start", {
			payment_provider: "stripe",
			service_type: bookingServiceType(selection)
		});
		const { error, paymentIntent } = await stripe.confirmPayment({
			elements,
			confirmParams: { return_url: `${window.location.origin}${window.location.pathname}` },
			redirect: "if_required"
		});
		if (error) {
			track("payment_failed", {
				payment_provider: "stripe",
				reason_code: error.code || error.type
			});
			sessionStorage.removeItem(BOOKING_PENDING_KEY);
			setPayError(error.message);
			setPaying(false);
		} else if (paymentIntent?.status === "succeeded") {
			sessionStorage.removeItem(BOOKING_PENDING_KEY);
			onSuccess(paymentIntent.id);
		}
	};
	return /* @__PURE__ */ jsxs("form", {
		onSubmit: handlePay,
		className: "ap-pay-form",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "ap-pay-element-wrap",
				children: /* @__PURE__ */ jsx(PaymentElement, {
					onReady: () => setReady(true),
					options: {
						layout: "tabs",
						paymentMethodOrder: ["card"]
					}
				})
			}),
			!ready && /* @__PURE__ */ jsxs("div", {
				className: "ap-pay-element-loading",
				children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner" }), " Loading payment options…"]
			}),
			payError && /* @__PURE__ */ jsx("p", {
				role: "alert",
				className: "ap-error",
				children: payError
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ap-pay-security",
				children: [/* @__PURE__ */ jsxs("svg", {
					width: "12",
					height: "12",
					viewBox: "0 0 24 24",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					children: [/* @__PURE__ */ jsx("rect", {
						x: "3",
						y: "11",
						width: "18",
						height: "11",
						rx: "2"
					}), /* @__PURE__ */ jsx("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" })]
				}), "Payments are secured and encrypted by Stripe"]
			}),
			/* @__PURE__ */ jsx("button", {
				className: "ap-submit",
				type: "submit",
				disabled: !stripe || !ready || paying,
				children: paying ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }), " Processing…"] }) : `Pay ${formatPrice(amount, currency)} ->`
			})
		]
	});
}
function PaymentStep({ priceInfo, onBack, ...rest }) {
	const state = paymentStepState(priceInfo);
	if (state !== "ready") return /* @__PURE__ */ jsxs("div", {
		className: "ap-pay-root",
		children: [/* @__PURE__ */ jsx("button", {
			className: "ap-pay-back",
			type: "button",
			onClick: onBack,
			children: "Back"
		}), state === "loading" ? /* @__PURE__ */ jsx("p", {
			className: "ap-pay-loading",
			role: "status",
			"aria-busy": "true",
			children: "Loading your price..."
		}) : /* @__PURE__ */ jsx("p", {
			className: "ap-error",
			role: "alert",
			children: "The price is not available right now. Please go back and try again in a moment."
		})]
	});
	return /* @__PURE__ */ jsx(PaymentStage, {
		amount: priceInfo.amount,
		currency: priceInfo.currency,
		onBack,
		...rest
	}, paymentStepKey(priceInfo));
}
function PaymentStage({ amount, currency = "USD", selection, formData, uploadedReports, onBack, onComplete, onProfileIncomplete }) {
	const [method, setMethod] = useState(null);
	const [clientSecret, setClientSecret] = useState("");
	const [stripeCreating, setStripeCreating] = useState(false);
	const [stripeError, setStripeError] = useState("");
	const [paypalLoading, setPaypalLoading] = useState(false);
	const [paypalError, setPaypalError] = useState("");
	const { user: checkoutUser } = useAuth();
	const isInr = String(currency || "").toUpperCase() === "INR";
	const [razorpayBusy, setRazorpayBusy] = useState(false);
	const [razorpayError, setRazorpayError] = useState("");
	const [charge, setCharge] = useState(null);
	const { recheck } = useSiteCurrency();
	const chargeRef = useRef(null);
	const updateCharge = (value) => {
		chargeRef.current = value;
		setCharge(value);
	};
	const shownAmount = charge ? charge.amount : amount;
	const shownCurrency = charge ? charge.currency : currency;
	const chargeOf = (data) => Number.isFinite(Number(data?.amountCents)) && data?.currency ? {
		amount: Number(data.amountCents) / 100,
		currency: String(data.currency).toUpperCase()
	} : null;
	const currencyChangedBeforeCharge = async () => (await recheck({ force: true })).changed;
	const checkReportsBeforeCharge = async () => {
		if (!uploadedReports?.length) return;
		await api.post("/api/upload/check-reports", { medicalReports: uploadedReports });
	};
	const chargeMatchesScreen = async (data) => {
		const made = chargeOf(data);
		if (!made || made.currency === normalizeCurrency(currency)) return true;
		await recheck({ force: true });
		return false;
	};
	const CHANGED_MSG = "Your location changed, so the price was updated. Please check it and choose a payment method again.";
	const isServiceBooking = Boolean(selection?.isServiceBooking);
	const priceType = isServiceBooking ? "service" : "category";
	const priceRef = isServiceBooking ? selection?.serviceName || selection?.catId || "" : selection?.pricingSlug || selection?.catId || selection?.categoryName || selection?.catLabel || "";
	const selectStripe = async () => {
		setStripeError("");
		if (clientSecret) {
			setMethod("stripe");
			return;
		}
		setStripeCreating(true);
		try {
			await checkReportsBeforeCharge();
			if (await currencyChangedBeforeCharge()) return;
			const res = await api.post("/api/payments/create-intent-by-amount", {
				priceType,
				priceRef
			}, WEB_CLIENT_CONFIG);
			if (!await chargeMatchesScreen(res.data)) {
				setStripeError(CHANGED_MSG);
				return;
			}
			setClientSecret(res.data.clientSecret);
			updateCharge(chargeOf(res.data));
			setMethod("stripe");
		} catch (err) {
			if (isProfileIncompleteError(err)) {
				onProfileIncomplete?.();
				return;
			}
			setStripeError(err.response?.data?.msg || "Failed to initialize payment. Please try again.");
		} finally {
			setStripeCreating(false);
		}
	};
	const profileGate = (err) => {
		if (isProfileIncompleteError(err)) {
			onProfileIncomplete?.();
			throw new Error("Please complete your details to continue.");
		}
		throw err;
	};
	const createPaypalOrder = async () => {
		try {
			await checkReportsBeforeCharge();
		} catch (err) {
			throw new Error(err.response?.data?.msg || "Your files could not be checked. Please try again.");
		}
		if (await currencyChangedBeforeCharge()) throw new Error(CHANGED_MSG);
		track("payment_start", {
			payment_provider: "paypal",
			service_type: bookingServiceType(selection)
		});
		const res = await api.post("/api/paypal/create-order-by-amount", {
			priceType,
			priceRef
		}, WEB_CLIENT_CONFIG).catch(profileGate);
		if (!await chargeMatchesScreen(res.data)) throw new Error(CHANGED_MSG);
		updateCharge(chargeOf(res.data));
		return res.data.orderId;
	};
	const onPaypalApprove = async (data) => {
		setPaypalLoading(true);
		setPaypalError("");
		try {
			const res = await api.post("/api/paypal/capture-order", { orderId: data.orderID });
			if (res.data.status === "COMPLETED") {
				track("payment_success", {
					payment_provider: "paypal",
					value: chargeRef.current?.amount,
					currency: chargeRef.current?.currency
				});
				onComplete(res.data.orderId, "paypal", chargeRef.current);
			}
		} catch (err) {
			track("payment_failed", {
				payment_provider: "paypal",
				reason_code: "capture_failed"
			});
			setPaypalError(err.response?.data?.msg || "PayPal payment failed. Please try again.");
		} finally {
			setPaypalLoading(false);
		}
	};
	const payWithRazorpay = async () => {
		setRazorpayError("");
		setRazorpayBusy(true);
		try {
			if (!await loadRazorpayScript()) throw new Error("Could not load the Razorpay payment window. Check your connection and try again.");
			await checkReportsBeforeCharge();
			if (await currencyChangedBeforeCharge()) {
				setRazorpayBusy(false);
				return;
			}
			track("payment_start", {
				payment_provider: "razorpay",
				service_type: bookingServiceType(selection)
			});
			const res = await api.post("/api/razorpay/create-order", {
				priceType,
				priceRef
			}, WEB_CLIENT_CONFIG);
			if (!await chargeMatchesScreen(res.data)) throw new Error(CHANGED_MSG);
			updateCharge(chargeOf(res.data));
			const checkout = new window.Razorpay(buildRazorpayOptions({
				keyId: res.data.keyId || RAZORPAY_KEY_ID,
				order: res.data,
				user: checkoutUser,
				description: `${selection?.catLabel || "Consultation"} booking fee`,
				onSuccess: (response) => {
					setRazorpayBusy(false);
					track("payment_success", {
						payment_provider: "razorpay",
						value: chargeRef.current?.amount,
						currency: chargeRef.current?.currency
					});
					onComplete(response, "razorpay", chargeRef.current);
				},
				onDismiss: () => {
					setRazorpayBusy(false);
					track("payment_failed", {
						payment_provider: "razorpay",
						reason_code: "cancelled"
					});
					setRazorpayError("Payment was cancelled. You have not been charged. You can try again.");
				}
			}));
			checkout.on("payment.failed", (failure) => {
				track("payment_failed", {
					payment_provider: "razorpay",
					reason_code: failure?.error?.code || failure?.error?.reason
				});
				setRazorpayError(failure?.error?.description || "Payment failed. Please try again.");
			});
			checkout.open();
		} catch (err) {
			setRazorpayBusy(false);
			if (isProfileIncompleteError(err)) {
				onProfileIncomplete?.();
				return;
			}
			setRazorpayError(err.response?.data?.msg || err.message || "Failed to start the payment. Please try again.");
		}
	};
	return /* @__PURE__ */ jsx(PayPalScope, {
		clientId: PAYPAL_CLIENT_ID,
		currency,
		children: /* @__PURE__ */ jsxs("div", {
			className: "ap-pay-root",
			children: [
				/* @__PURE__ */ jsxs("button", {
					className: "ap-pay-back",
					type: "button",
					onClick: onBack,
					children: [/* @__PURE__ */ jsx("svg", {
						width: "15",
						height: "15",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2.5",
						strokeLinecap: "round",
						children: /* @__PURE__ */ jsx("polyline", { points: "15 18 9 12 15 6" })
					}), "Back to details"]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "ap-pay-summary",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "ap-pay-summary-title",
							children: "Appointment Summary"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Category" }), /* @__PURE__ */ jsx("strong", { children: selection.catLabel })]
						}),
						selection.specName && /* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Specialty" }), /* @__PURE__ */ jsx("strong", { children: selection.specName })]
						}),
						selection.condName && /* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Condition" }), /* @__PURE__ */ jsxs("strong", { children: [
								/* @__PURE__ */ jsx(HealthcareIcon, {
									name: selection.condIco,
									size: 16
								}),
								" ",
								selection.condName
							] })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Date" }), /* @__PURE__ */ jsx("strong", { children: formatDisplayDate(formData.date) })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Time" }), /* @__PURE__ */ jsx("strong", { children: formData.time })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row ap-pay-summary-row--fee",
							children: [/* @__PURE__ */ jsx("span", { children: "Consultation Fee" }), /* @__PURE__ */ jsx("strong", {
								className: "ap-pay-fee-amount",
								children: formatPrice(shownAmount, shownCurrency)
							})]
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("div", {
						className: "ap-pay-method-label",
						children: "Choose Payment Method"
					}),
					/* @__PURE__ */ jsx("div", {
						className: "ap-pay-methods",
						children: isInr ? /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `ap-pay-method-btn ap-pay-method-btn--active${razorpayBusy ? " ap-pay-method-btn--loading" : ""}`,
							onClick: payWithRazorpay,
							disabled: razorpayBusy,
							children: [
								razorpayBusy ? /* @__PURE__ */ jsx("span", { className: "ap-spinner" }) : /* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-icon",
									children: "💳"
								}),
								/* @__PURE__ */ jsxs("span", { children: [
									"Pay ",
									formatPrice(shownAmount, shownCurrency),
									" with Razorpay"
								] }),
								/* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-sub",
									children: "UPI · Cards · Netbanking · Wallets"
								})
							]
						}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `ap-pay-method-btn${method === "stripe" ? " ap-pay-method-btn--active" : ""}${stripeCreating ? " ap-pay-method-btn--loading" : ""}`,
							onClick: selectStripe,
							disabled: stripeCreating,
							children: [
								stripeCreating ? /* @__PURE__ */ jsx("span", { className: "ap-spinner" }) : /* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-icon",
									children: "💳"
								}),
								/* @__PURE__ */ jsx("span", { children: "Credit / Debit Card" }),
								/* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-sub",
									children: "Stripe · Secure"
								})
							]
						}), /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `ap-pay-method-btn${method === "paypal" ? " ap-pay-method-btn--active" : ""}`,
							onClick: () => {
								setMethod("paypal");
								setPaypalError("");
							},
							disabled: true,
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-icon",
									children: /* @__PURE__ */ jsxs("svg", {
										viewBox: "0 0 24 24",
										width: "24",
										height: "24",
										fill: "none",
										children: [/* @__PURE__ */ jsx("path", {
											d: "M19.5 7.5c.28 1.63-.1 3.14-1.1 4.3C17.4 13 15.88 13.75 14 13.75H12.3l-.9 5.25H8.5L10.5 7.5h9z",
											fill: "#009cde"
										}), /* @__PURE__ */ jsx("path", {
											d: "M21.5 5.5c.28 1.63-.1 3.14-1.1 4.3C19.4 11 17.88 11.75 16 11.75H14.3l-.9 5.25H10.5L12.5 5.5h9z",
											fill: "#012169",
											opacity: ".6"
										})]
									})
								}),
								/* @__PURE__ */ jsx("span", { children: "PayPal" }),
								/* @__PURE__ */ jsx("span", {
									className: "ap-pay-method-sub",
									children: "Fast & Secure"
								})
							]
						})] })
					}),
					isInr && razorpayError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "ap-error",
						style: { marginTop: 10 },
						children: razorpayError
					}),
					stripeError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "ap-error",
						style: { marginTop: 10 },
						children: stripeError
					}),
					!isInr && /* @__PURE__ */ jsx("p", {
						style: {
							fontSize: 12,
							color: "#9ca3af",
							marginTop: 6
						},
						children: "PayPal not configured"
					})
				] }),
				method === "stripe" && clientSecret && /* @__PURE__ */ jsx(Elements, {
					stripe: stripePromise,
					options: {
						clientSecret,
						appearance: ELEMENTS_APPEARANCE,
						fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" }]
					},
					children: /* @__PURE__ */ jsx(StripeForm, {
						clientSecret,
						amount: shownAmount,
						currency: shownCurrency,
						selection,
						formData,
						uploadedReports,
						onSuccess: (piId) => {
							track("payment_success", {
								payment_provider: "stripe",
								value: chargeRef.current?.amount,
								currency: chargeRef.current?.currency
							});
							onComplete(piId, "stripe", chargeRef.current);
						}
					})
				}),
				method === "paypal" && /* @__PURE__ */ jsxs("div", {
					className: "ap-paypal-wrap",
					children: [paypalLoading ? /* @__PURE__ */ jsxs("div", {
						className: "ap-paypal-loading",
						children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--lg" }), /* @__PURE__ */ jsx("p", { children: "Confirming your payment…" })]
					}) : /* @__PURE__ */ jsx(PayPalButtons, {
						style: {
							layout: "vertical",
							color: "blue",
							shape: "rect",
							label: "pay",
							height: 46
						},
						createOrder: createPaypalOrder,
						onApprove: onPaypalApprove,
						onError: (err) => {
							track("payment_failed", {
								payment_provider: "paypal",
								reason_code: "paypal_error"
							});
							setPaypalError(err.message || "PayPal encountered an error.");
						}
					}), paypalError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "ap-error",
						style: { marginTop: 10 },
						children: paypalError
					})]
				})
			]
		})
	});
}
function AppointmentBookingForm() {
	const { state, pathname } = useLocation();
	const { category: categorySlug, specialty: specialtySlug, condition: conditionSlug } = useParams();
	const { user, loading: authLoading } = useAuth();
	const { currency: siteCurrency, loading: currencyLoading } = useSiteCurrency();
	const prices = usePrices();
	const { loading: pricesLoading } = usePricingMeta();
	const navigate = useNavigate();
	const fileInputRef = useRef(null);
	const [paidCharge, setPaidCharge] = useState(null);
	const [reportsWarning, setReportsWarning] = useState("");
	const route = {
		categorySlug,
		specialtySlug,
		conditionSlug
	};
	const usableSelection = (candidate) => candidate && selectionMatchesRoute(candidate, route) ? candidate : null;
	const [selection, setSelection] = useState(() => usableSelection(state?.selection) || usableSelection(readPendingBooking()?.selection));
	const [resolvingSelection, setResolvingSelection] = useState(() => {
		if (usableSelection(state?.selection) || usableSelection(readPendingBooking()?.selection)) return false;
		return !!(categorySlug && specialtySlug && conditionSlug);
	});
	useEffect(() => {
		if (!resolvingSelection) return;
		let cancelled = false;
		(async () => {
			try {
				const res = await api.get("/api/appointment-tree");
				if (cancelled) return;
				const resolved = selectionFromUrl(normalizeAppointmentTree(res.data), {
					categorySlug,
					specialtySlug,
					conditionSlug
				});
				if (resolved) setSelection(resolved);
			} catch {} finally {
				if (!cancelled) setResolvingSelection(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);
	const [stage, setStage] = useState("form");
	useEffect(() => {
		window.scrollTo(0, 0);
	}, [stage]);
	const [form, setForm] = useState(() => {
		const formData = readPendingBooking()?.formData;
		return {
			notes: formData?.notes || "",
			date: formData?.date || "",
			time: formData?.time || "",
			files: []
		};
	});
	const [errors, setErrors] = useState({});
	const [proceedErr, setProceedErr] = useState("");
	const [proceeding, setProceeding] = useState(false);
	const [uploadedReports, setUploadedReports] = useState([]);
	const [confirmErr, setConfirmErr] = useState("");
	const [dragOver, setDragOver] = useState(false);
	const [showConsentModal, setShowConsentModal] = useState(false);
	const consentModalRef = useRef(null);
	useModalA11y(consentModalRef, showConsentModal, () => setShowConsentModal(false));
	const [consents, setConsents] = useState({
		agree: false,
		age: false
	});
	const allConsentsChecked = Object.values(consents).every(Boolean);
	const toggleConsent = (key) => setConsents((prev) => ({
		...prev,
		[key]: !prev[key]
	}));
	const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
	const service = useServiceRecord(selection?.isServiceBooking ? selection.catId : "");
	const priceInfo = selectionPriceInfo({
		selection,
		prices,
		currency: siteCurrency,
		currencyLoading,
		pricesLoading,
		serviceRecord: service.record,
		serviceLoading: service.loading
	});
	const hasAppointmentPrice = !priceInfo.loading && Number.isFinite(Number(priceInfo.amount)) && Number(priceInfo.amount) > 0;
	const pricingIssue = !selection?.catId ? "Please reselect your appointment category so the current database price can be loaded." : priceInfo.loading ? "" : !hasAppointmentPrice ? "No valid database price is configured for this category." : "";
	const availableSlots = useMemo(() => ALL_TIME_SLOTS.filter((t) => !isSlotPassed(form.date, t)), [form.date]);
	const continueToPayment = async ({ formData = form, reports = uploadedReports } = {}) => {
		setProceeding(true);
		setProceedErr("");
		try {
			const uploaded = reports?.length ? reports : [];
			if (!uploaded.length && formData.files?.length) for (const file of formData.files) uploaded.push(await uploadFileDirectToS3(file));
			setUploadedReports(uploaded);
			setForm((prev) => ({
				...prev,
				notes: formData.notes || "",
				date: formData.date || "",
				time: formData.time || "",
				files: formData.files || []
			}));
			track("booking_step", {
				step_name: profileIsComplete(user) ? "payment" : "details",
				service_type: bookingServiceType(selection)
			});
			setStage(profileIsComplete(user) ? "payment" : "details");
		} catch (err) {
			setProceedErr(err?.response?.data?.msg || "Failed to upload reports. Please try again.");
		} finally {
			setProceeding(false);
		}
	};
	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const piId = params.get("payment_intent");
		const redirectStatus = params.get("redirect_status");
		if (!piId) return;
		window.history.replaceState({}, "", window.location.pathname);
		const pending = readPendingBooking();
		sessionStorage.removeItem(BOOKING_PENDING_KEY);
		if (redirectStatus === "succeeded" && pending) {
			track("payment_success", { payment_provider: "stripe" });
			setSelection(pending.selection);
			createAppointment(piId, "stripe", pending.formData, pending.uploadedReports || []);
		} else {
			track("payment_failed", {
				payment_provider: "stripe",
				reason_code: redirectStatus || "redirect_not_completed"
			});
			if (pending?.selection) setSelection(pending.selection);
			setProceedErr("Payment was not completed. Please try again.");
		}
	}, []);
	useEffect(() => {
		if (authLoading || !user) return;
		if (sessionStorage.getItem(BOOKING_RESUME_KEY) !== "1") return;
		const pending = readPendingBooking();
		sessionStorage.removeItem(BOOKING_RESUME_KEY);
		if (!pending?.selection || !pending?.formData || !usableSelection(pending.selection)) return;
		setSelection(pending.selection);
		setForm({
			notes: pending.formData.notes || "",
			date: pending.formData.date || "",
			time: pending.formData.time || "",
			files: []
		});
		setUploadedReports(pending.uploadedReports || []);
		continueToPayment({
			formData: {
				notes: pending.formData.notes || "",
				date: pending.formData.date || "",
				time: pending.formData.time || "",
				files: []
			},
			reports: pending.uploadedReports || []
		});
	}, [authLoading, user]);
	const validate = () => {
		const e = {};
		if (!form.date) e.date = "Please select a date.";
		if (!form.time) e.time = "Please choose a time slot.";
		if (!form.notes.trim()) e.notes = "Please describe your problem.";
		setErrors(e);
		return Object.keys(e).length === 0;
	};
	const handleDateChange = (val) => {
		setForm((f) => ({
			...f,
			date: val,
			time: ""
		}));
		setErrors((e) => {
			const n = { ...e };
			delete n.date;
			delete n.time;
			return n;
		});
	};
	const selectTime = (t) => {
		setForm((f) => ({
			...f,
			time: t
		}));
		setErrors((e) => {
			const n = { ...e };
			delete n.time;
			return n;
		});
	};
	const addFiles = (fileList) => {
		const incoming = Array.from(fileList).filter((f) => f.size <= 10 * 1024 * 1024);
		setForm((prev) => ({
			...prev,
			files: [...prev.files, ...incoming.filter((f) => !prev.files.find((x) => x.name === f.name))]
		}));
	};
	const removeFile = (i) => setForm((prev) => ({
		...prev,
		files: prev.files.filter((_, idx) => idx !== i)
	}));
	const handleProceedClick = () => {
		if (!validate()) return;
		if (pricingIssue) {
			setProceedErr(pricingIssue);
			return;
		}
		track("booking_start", { service_type: bookingServiceType(selection) });
		setConsents({
			agree: false,
			age: false
		});
		setShowConsentModal(true);
	};
	const handleConsentConfirm = () => {
		setShowConsentModal(false);
		handleProceedToPayment();
	};
	const handleProceedToPayment = async () => {
		if (!user) {
			savePendingBooking({
				selection,
				formData: {
					notes: form.notes,
					date: form.date,
					time: form.time
				},
				uploadedReports: []
			});
			sessionStorage.setItem(BOOKING_RESUME_KEY, "1");
			navigate("/login", {
				state: {
					from: pathname,
					resumeBooking: true
				},
				replace: true
			});
			return;
		}
		continueToPayment();
	};
	const createAppointment = async (paymentRef, gateway, formData, reports) => {
		track("booking_step", {
			step_name: "confirming",
			service_type: bookingServiceType(selection)
		});
		setStage("confirming");
		setConfirmErr("");
		try {
			const body = {
				category: selection.catLabel,
				specialty: selection.specName,
				condition: selection.condName,
				consultationPrice: Number(selection.cost),
				date: formData.date,
				time: formData.time,
				appointmentDateTimeUtc: toAppointmentUtc(formData.date, formData.time),
				patientTimezone: getClientTimezone(),
				problem: formData.notes,
				medicalReports: reports
			};
			Object.assign(body, paymentFields(gateway, paymentRef));
			setReportsWarning((await api.post("/api/appointments", withBookingSource(body))).data?.warning || "");
			sessionStorage.removeItem(BOOKING_PENDING_KEY);
			sessionStorage.removeItem(BOOKING_RESUME_KEY);
			track("booking_complete", {
				payment_provider: gateway,
				service_type: bookingServiceType(selection)
			});
			setStage("success");
		} catch (err) {
			setConfirmErr(err?.response?.data?.msg || "Appointment creation failed after payment. Please contact support.");
			setStage("payment");
		}
	};
	const handlePaymentComplete = (paymentRef, gateway, charge = null) => {
		setPaidCharge(charge);
		createAppointment(paymentRef, gateway, form, uploadedReports);
	};
	if (authLoading) return /* @__PURE__ */ jsx("div", {
		className: "ap-page",
		children: /* @__PURE__ */ jsx("div", {
			className: "ap-card",
			children: /* @__PURE__ */ jsxs("div", {
				className: "ap-confirming",
				children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--lg" }), /* @__PURE__ */ jsx("p", { children: "Loading…" })]
			})
		})
	});
	if (resolvingSelection) return /* @__PURE__ */ jsx("div", {
		className: "ap-page",
		children: /* @__PURE__ */ jsx("div", {
			className: "ap-card",
			children: /* @__PURE__ */ jsxs("div", {
				className: "ap-confirming",
				children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--lg" }), /* @__PURE__ */ jsx("p", { children: "Loading your appointment details…" })]
			})
		})
	});
	if (!selection) return /* @__PURE__ */ jsx(Navigate, {
		to: "/appointment-booking",
		replace: true
	});
	if (!user && stage !== "form") return /* @__PURE__ */ jsx(Navigate, {
		to: "/login",
		state: { from: pathname },
		replace: true
	});
	const stageIndex = stage === "form" || stage === "details" ? 0 : stage === "payment" ? 1 : 2;
	const siteOrigin = "https://humancareconnect.co";
	const canonicalUrl = `${siteOrigin}/appointment-booking/${categorySlug}/${specialtySlug}/${conditionSlug}`;
	return /* @__PURE__ */ jsxs("div", {
		className: "ap-page",
		children: [
			/* @__PURE__ */ jsx(SEO, {
				title: `Book ${selection.condName} Appointment | ${selection.specName} | Humancare Connect`,
				description: `Book an online ${selection.condName} appointment with a licensed ${selection.specName} provider under ${selection.catLabel} through Humancare Connect's secure virtual healthcare services.`,
				schemaData: {
					"@context": "https://schema.org",
					"@type": "BreadcrumbList",
					itemListElement: [
						{
							"@type": "ListItem",
							position: 1,
							name: "Appointment Booking",
							item: `${siteOrigin}/appointment-booking`
						},
						{
							"@type": "ListItem",
							position: 2,
							name: selection.catLabel,
							item: `${siteOrigin}/appointment-booking/${categorySlug}`
						},
						{
							"@type": "ListItem",
							position: 3,
							name: selection.specName,
							item: `${siteOrigin}/appointment-booking/${categorySlug}/${specialtySlug}`
						},
						{
							"@type": "ListItem",
							position: 4,
							name: selection.condName,
							item: canonicalUrl
						}
					]
				}
			}),
			stage === "form" && /* @__PURE__ */ jsxs("div", {
				className: "ap-page-title",
				children: [/* @__PURE__ */ jsx("h1", { children: "Book Appointment" }), /* @__PURE__ */ jsx("p", { children: "Select your preferred date and time, then proceed to payment." })]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ap-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "ap-hero",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "ap-hero-avatar",
								children: /* @__PURE__ */ jsx(HealthcareIcon, {
									name: selection.specIco,
									size: 30
								})
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "ap-hero-body",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "ap-hero-eyebrow",
										children: selection.catLabel
									}),
									/* @__PURE__ */ jsx("h2", {
										className: "ap-hero-name",
										children: selection.specName
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "ap-hero-spec",
										children: [
											/* @__PURE__ */ jsx(HealthcareIcon, {
												name: selection.condIco,
												size: 16
											}),
											" ",
											selection.condName
										]
									})
								]
							}),
							(hasAppointmentPrice || priceInfo.loading) && stage === "form" && /* @__PURE__ */ jsxs("div", {
								className: "ap-hero-fee",
								children: [/* @__PURE__ */ jsx("span", {
									className: "ap-hero-fee-label",
									children: "Fee"
								}), /* @__PURE__ */ jsx("span", {
									className: "ap-hero-fee-amount",
									children: /* @__PURE__ */ jsx(PriceText, { info: priceInfo })
								})]
							})
						]
					}),
					stage !== "success" && /* @__PURE__ */ jsx("div", {
						className: "ap-progress",
						children: [
							"Details",
							"Payment",
							"Confirmed"
						].map((label, i) => /* @__PURE__ */ jsxs("div", {
							className: `ap-progress-step ${i < stageIndex ? "ap-progress-step--done" : ""} ${i === stageIndex ? "ap-progress-step--active" : ""}`,
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "ap-progress-dot",
									children: i < stageIndex ? "✓" : i + 1
								}),
								/* @__PURE__ */ jsx("span", { children: label }),
								i < 2 && /* @__PURE__ */ jsx("div", { className: `ap-progress-line ${i < stageIndex ? "ap-progress-line--done" : ""}` })
							]
						}, label))
					}),
					stage === "form" && /* @__PURE__ */ jsxs("div", {
						className: "ap-form",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "ap-step",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-step-header",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-step-num",
											children: "1"
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
											className: "ap-step-title",
											children: ["Appointment Date ", /* @__PURE__ */ jsx("span", {
												style: { color: "#e11d48" },
												children: "*"
											})]
										}), form.date && /* @__PURE__ */ jsx("div", {
											className: "ap-step-meta",
											children: formatDisplayDate(form.date)
										})] })]
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": errors.date ? "true" : void 0,
										"aria-describedby": errors.date ? "ap-date-error" : void 0,
										className: `ap-date-input${errors.date ? " ap-date-input--err" : ""}`,
										type: "date",
										lang: "en-US",
										value: form.date,
										min: today,
										onChange: (e) => handleDateChange(e.target.value),
										placeholder: "MM/DD/YYYY"
									}),
									errors.date && /* @__PURE__ */ jsx("p", {
										className: "ap-error",
										id: "ap-date-error",
										role: "alert",
										children: errors.date
									})
								]
							}),
							form.date ? /* @__PURE__ */ jsxs("div", {
								className: "ap-step",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-step-header",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-step-num",
											children: "2"
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
											className: "ap-step-title",
											children: [
												"Preferred Time Slot",
												" ",
												/* @__PURE__ */ jsx("span", {
													style: { color: "#e11d48" },
													children: "*"
												})
											]
										}), /* @__PURE__ */ jsxs("div", {
											className: "ap-step-meta",
											children: [
												availableSlots.length,
												" of ",
												ALL_TIME_SLOTS.length,
												" slots available"
											]
										})] })]
									}),
									/* @__PURE__ */ jsx("div", {
										className: "ap-slots-grid",
										children: ALL_TIME_SLOTS.map((slot) => {
											const passed = isSlotPassed(form.date, slot);
											const selected = form.time === slot;
											return /* @__PURE__ */ jsxs("button", {
												type: "button",
												className: `ap-slot ap-slot--${passed ? "past" : "available"} ${selected ? "ap-slot--selected" : ""}`,
												onClick: () => !passed && selectTime(slot),
												disabled: passed,
												children: [slot, passed && /* @__PURE__ */ jsx("span", {
													className: "ap-slot-tag",
													children: "Passed"
												})]
											}, slot);
										})
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-slots-legend",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "ap-legend-item ap-legend--avail",
												children: "Available"
											}),
											/* @__PURE__ */ jsx("span", {
												className: "ap-legend-item ap-legend--sel",
												children: "Selected"
											}),
											/* @__PURE__ */ jsx("span", {
												className: "ap-legend-item ap-legend--na",
												children: "Unavailable"
											})
										]
									}),
									errors.time && /* @__PURE__ */ jsx("p", {
										className: "ap-error",
										id: "ap-time-error",
										role: "alert",
										children: errors.time
									})
								]
							}) : /* @__PURE__ */ jsx("div", {
								className: "ap-step ap-step--locked",
								children: /* @__PURE__ */ jsxs("div", {
									className: "ap-step-header",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-step-num ap-step-num--inactive",
										children: "2"
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "ap-step-title",
										style: { color: "#9ca3af" },
										children: "Preferred Time Slot"
									}), /* @__PURE__ */ jsx("div", {
										className: "ap-step-meta",
										style: { color: "#f59e0b" },
										children: "⚠ Select a date above to see available slots"
									})] })]
								})
							}),
							/* @__PURE__ */ jsx("div", { className: "ap-divider" }),
							/* @__PURE__ */ jsxs("div", {
								className: "ap-step",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-step-header",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-step-num",
											children: "3"
										}), /* @__PURE__ */ jsxs("div", {
											className: "ap-step-title",
											children: [
												"Describe Your Problem",
												" ",
												/* @__PURE__ */ jsx("span", {
													style: { color: "#e11d48" },
													children: "*"
												})
											]
										})]
									}),
									/* @__PURE__ */ jsx("textarea", {
										"aria-invalid": errors.notes ? "true" : void 0,
										"aria-describedby": errors.notes ? "ap-notes-error" : void 0,
										className: "ap-textarea",
										rows: 4,
										placeholder: "Briefly describe your symptoms or reason for visit…",
										value: form.notes,
										required: true,
										maxLength: 1e3,
										onChange: (e) => {
											setForm((f) => ({
												...f,
												notes: e.target.value
											}));
											if (errors.notes) setErrors((prev) => ({
												...prev,
												notes: ""
											}));
										}
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-char-count",
										children: [form.notes.length, "/1000 characters"]
									}),
									errors.notes && /* @__PURE__ */ jsx("p", {
										className: "ap-error",
										id: "ap-notes-error",
										role: "alert",
										children: errors.notes
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "ap-step",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-step-header",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-step-num",
											children: "4"
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
											className: "ap-step-title",
											children: "Medical Reports"
										}), /* @__PURE__ */ jsx("div", {
											className: "ap-step-meta",
											children: "Optional — PDF, Images, Word, Excel · max 10 MB each"
										})] })]
									}),
									/* @__PURE__ */ jsxs("div", {
										role: "button",
										tabIndex: 0,
										onKeyDown: (e) => {
											if (e.target !== e.currentTarget) return;
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault();
												(() => fileInputRef.current?.click())(e);
											}
										},
										className: `ap-upload-zone ${dragOver ? "ap-upload-zone--over" : ""}`,
										onClick: () => fileInputRef.current?.click(),
										onDragOver: (e) => {
											e.preventDefault();
											setDragOver(true);
										},
										onDragLeave: () => setDragOver(false),
										onDrop: (e) => {
											e.preventDefault();
											setDragOver(false);
											if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
										},
										children: [
											/* @__PURE__ */ jsx("input", {
												ref: fileInputRef,
												type: "file",
												multiple: true,
												accept: ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp",
												style: { display: "none" },
												onChange: (e) => {
													if (e.target.files?.length) addFiles(e.target.files);
													e.target.value = "";
												}
											}),
											/* @__PURE__ */ jsx("span", {
												className: "ap-upload-icon",
												children: "📂"
											}),
											/* @__PURE__ */ jsxs("p", {
												className: "ap-upload-text",
												children: [
													"Drag & drop or",
													" ",
													/* @__PURE__ */ jsx("span", {
														className: "ap-upload-link",
														children: "browse files"
													})
												]
											}),
											/* @__PURE__ */ jsx("p", {
												className: "ap-upload-sub",
												children: "Max 10 MB per file"
											})
										]
									}),
									/* @__PURE__ */ jsx(ReportFileList, {
										files: form.files,
										onRemove: removeFile
									})
								]
							}),
							(pricingIssue || proceedErr) && /* @__PURE__ */ jsx("p", {
								role: "alert",
								className: "ap-error",
								children: proceedErr || pricingIssue
							}),
							/* @__PURE__ */ jsx("button", {
								className: "ap-submit",
								type: "button",
								disabled: proceeding || !!pricingIssue || priceInfo.loading,
								onClick: handleProceedClick,
								children: proceeding ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }), " Preparing…"] }) : `Proceed to Payment${hasAppointmentPrice ? ` - ${formatPrice(priceInfo.amount, priceInfo.currency)}` : ""} ->`
							})
						]
					}),
					stage === "confirming" && /* @__PURE__ */ jsxs("div", {
						className: "ap-confirming",
						children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--lg" }), /* @__PURE__ */ jsx("p", { children: "Creating your appointment…" })]
					}),
					stage === "details" && /* @__PURE__ */ jsx(PatientDetailsStep, {
						onSaved: () => {
							track("booking_step", {
								step_name: "payment",
								service_type: bookingServiceType(selection)
							});
							setStage("payment");
						},
						onBack: () => {
							setStage("form");
							setConfirmErr("");
						}
					}),
					stage === "payment" && /* @__PURE__ */ jsx(PaymentStep, {
						priceInfo,
						selection,
						formData: form,
						uploadedReports,
						onBack: () => {
							setStage("form");
							setConfirmErr("");
						},
						onComplete: handlePaymentComplete,
						onProfileIncomplete: () => {
							track("booking_step", {
								step_name: "details",
								service_type: bookingServiceType(selection)
							});
							setStage("details");
						}
					}),
					confirmErr && stage !== "form" && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "ap-error",
						style: { margin: "0 28px 20px" },
						children: confirmErr
					}),
					stage === "success" && /* @__PURE__ */ jsxs("div", {
						className: "ap-success",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "ap-success-icon",
								children: /* @__PURE__ */ jsx("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2.5",
									strokeLinecap: "round",
									strokeLinejoin: "round",
									children: /* @__PURE__ */ jsx("polyline", { points: "20 6 9 17 4 12" })
								})
							}),
							/* @__PURE__ */ jsx("h3", {
								className: "ap-success-title",
								children: "Appointment Requested!"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "ap-success-sub",
								children: "Payment confirmed. Our team will review and assign a doctor shortly. You'll receive an email once a doctor is assigned."
							}),
							reportsWarning && /* @__PURE__ */ jsx("p", {
								role: "alert",
								className: "ap-error",
								"data-testid": "reports-warning",
								children: reportsWarning
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "ap-success-details",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Specialty"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-success-val",
											children: selection.specName
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Condition"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-success-val",
											children: selection.condName
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Date"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-success-val",
											children: formatDisplayDate(form.date)
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Time"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-success-val",
											children: form.time
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Amount Paid"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-success-val ap-success-val--green",
											children: paidCharge ? formatPrice(paidCharge.amount, paidCharge.currency) : formatPrice(priceInfo.amount, priceInfo.currency)
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-success-row",
										children: [/* @__PURE__ */ jsx("span", {
											className: "ap-success-key",
											children: "Status"
										}), /* @__PURE__ */ jsx("span", {
											className: "ap-badge ap-badge--pending",
											children: "Awaiting Doctor Assignment"
										})]
									})
								]
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/user/appointments",
								className: "ap-submit",
								style: {
									display: "block",
									textAlign: "center",
									textDecoration: "none"
								},
								children: "View My Appointments"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "ap-btn-outline",
								style: { marginTop: 10 },
								onClick: () => navigate("/appointment-booking", { state: { tab: "spec" } }),
								children: "Book Another Appointment"
							})
						]
					}),
					showConsentModal && /* @__PURE__ */ jsx("div", {
						className: "ap-modal-overlay",
						onClick: () => setShowConsentModal(false),
						children: /* @__PURE__ */ jsxs("div", {
							className: "ap-modal",
							ref: consentModalRef,
							role: "dialog",
							"aria-modal": "true",
							"aria-labelledby": "ap-consent-title",
							onClick: (e) => e.stopPropagation(),
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "ap-modal-header",
									children: [/* @__PURE__ */ jsx("div", {
										className: "ap-modal-title",
										id: "ap-consent-title",
										children: "Patient Informed Consent"
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "ap-modal-close",
										onClick: () => setShowConsentModal(false),
										"aria-label": "Close",
										children: "×"
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-modal-body",
									children: [/* @__PURE__ */ jsx("div", {
										className: "ap-consent-scroll",
										children: /* @__PURE__ */ jsxs("p", {
											className: "ap-consent-text",
											children: [/* @__PURE__ */ jsx("strong", { children: "Patient Informed Consent:" }), " By booking this appointment, you consent to receive telehealth services from licensed physicians through Humancare Connect. You understand that (1) telehealth is not a substitute for in-person care in all situations; (2) physicians on this platform are independent contractors; (3) in a medical emergency, call 911 immediately. You have read and agree to our Telehealth Informed Consent policy."]
										})
									}), /* @__PURE__ */ jsx("div", {
										className: "ap-consent-checks",
										style: { marginTop: 12 },
										children: [{
											key: "agree",
											label: "I agree to the ",
											parts: [
												{
													text: "Telehealth Informed Consent",
													href: "/telehealth-informed-consent"
												},
												{ text: ", " },
												{
													text: "Terms of Service",
													href: "/terms-of-service"
												},
												{ text: ", " },
												{
													text: "Privacy Policy",
													href: "/privacy-policy"
												},
												{ text: ", and " },
												{
													text: "HIPAA Notice of Privacy Practices",
													href: "/hipaa-notice-of-privacy-practices"
												}
											]
										}, {
											key: "age",
											label: "I confirm I am 18 years of age or older"
										}].map(({ key, label, parts }) => /* @__PURE__ */ jsxs("label", {
											htmlFor: `consent-${key}`,
											className: "ap-consent-row",
											children: [/* @__PURE__ */ jsx("input", {
												type: "checkbox",
												id: `consent-${key}`,
												name: `consent-${key}`,
												className: "ap-consent-checkbox",
												checked: consents[key],
												onChange: () => toggleConsent(key)
											}), /* @__PURE__ */ jsxs("span", {
												className: "ap-consent-label",
												children: [label, parts?.map((part, idx) => part.href ? /* @__PURE__ */ jsx("a", {
													href: part.href,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "ap-consent-link",
													onClick: (e) => e.stopPropagation(),
													children: part.text
												}, idx) : /* @__PURE__ */ jsx("span", { children: part.text }, idx))]
											})]
										}, key))
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-modal-footer",
									children: [/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "ap-btn-outline",
										onClick: () => setShowConsentModal(false),
										children: "Cancel"
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "ap-submit",
										style: {
											marginTop: 0,
											flex: 1
										},
										disabled: !allConsentsChecked || proceeding,
										onClick: handleConsentConfirm,
										children: proceeding ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
											/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }),
											" ",
											"Preparing…"
										] }) : "Confirm & Continue →"
									})]
								})
							]
						})
					})
				]
			})
		]
	});
}
//#endregion
export { PaymentStage, PaymentStep, getClientTimezone$1 as a, toAppointmentUtc$1 as c, AppointmentBookingForm as default, formatDisplayDate$1 as i, paymentFields as l, BOOKING_RESUME_KEY$1 as n, readPendingBooking$1 as o, clearPendingBooking as r, savePendingBooking$1 as s, ReportFileList as t };
