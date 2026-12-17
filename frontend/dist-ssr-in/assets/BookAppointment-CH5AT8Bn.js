import { t as api } from "./api-Hy3yifFV.js";
import { i as withBookingSource } from "./bookingSource-DwHOEJPz.js";
import { M as useAuth } from "../entry-server.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { i as profileIsComplete, n as WEB_CLIENT_CONFIG, r as isProfileIncompleteError, t as PatientDetailsStep } from "./Appointment-BqITLBmd.js";
import { n as track } from "./track-DORRKsvS.js";
import { n as notifyUserActivityUpdated } from "./activityEvents-DgFPf_Qw.js";
import { t as useCurrency } from "./useCurrency-B4rV_i7c.js";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
//#region src/pages/BookAppointment.jsx
var stripePromise = loadStripe("pk_live_51TJvvkR8QB8PkUmsYMsRrC6yD1q2op0IihSHy4UaoADdsHWtJ5SpRtrqm5YVAmc5YyYeX865HQEteptvczYgR86K00kptAsaCZ");
var PAYPAL_CLIENT_ID = "";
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
		colorPrimary: "#223a5e",
		colorBackground: "#ffffff",
		colorText: "#0f172a",
		colorDanger: "#dc2626",
		fontFamily: "'Inter'",
		borderRadius: "10px",
		fontSizeBase: "15px",
		spacingUnit: "4px"
	},
	rules: {
		".Input": {
			border: "1.5px solid #e2e8f0",
			boxShadow: "none",
			backgroundColor: "#f8fafc"
		},
		".Input:focus": {
			border: "1.5px solid #223a5e",
			boxShadow: "0 0 0 3px rgba(34,58,94,.12)",
			backgroundColor: "#fff"
		},
		".Label": {
			color: "#334155",
			fontWeight: "600",
			fontSize: "13px"
		},
		".Tab": {
			border: "1.5px solid #e2e8f0",
			borderRadius: "10px"
		},
		".Tab:hover": { border: "1.5px solid #223a5e" },
		".Tab--selected": {
			border: "1.5px solid #223a5e",
			backgroundColor: "#eef4fb"
		}
	}
};
var ALL_SLOTS = [];
for (let h = 8; h < 20; h++) {
	ALL_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
	ALL_SLOTS.push(`${String(h).padStart(2, "0")}:30`);
}
function getBookingDoctorId(doctor) {
	return doctor?.mongoId || doctor?.doctorMongoId || doctor?.doctorIdMongo || doctor?.doctorId || doctor?.id;
}
function formatSlot(time) {
	if (!time) return "—";
	const [h, m] = time.split(":").map(Number);
	return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function formatDisplayDate(dateStr) {
	if (!dateStr) return "";
	const [year, month, day] = dateStr.split("-");
	if (!year || !month || !day) return dateStr;
	return `${month}/${day}/${year}`;
}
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
function StripeForm({ clientSecret, amount, doctor, form, reports, onSuccess, formatFee }) {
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
		sessionStorage.setItem("ap_booking_pending", JSON.stringify({
			doctor,
			form,
			reports,
			amount
		}));
		track("payment_start", {
			payment_provider: "stripe",
			service_type: "consultation"
		});
		const { error } = await stripe.confirmPayment({
			elements,
			confirmParams: { return_url: `${window.location.origin}/book-appointment` },
			redirect: "if_required"
		});
		if (error) {
			track("payment_failed", {
				payment_provider: "stripe",
				reason_code: error.code || error.type
			});
			sessionStorage.removeItem("ap_booking_pending");
			setPayError(error.message);
			setPaying(false);
		} else {
			const piId = clientSecret.match(/^(pi_\w+)_secret_/)?.[1];
			track("payment_success", { payment_provider: "stripe" });
			if (piId) onSuccess(piId);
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
			/* @__PURE__ */ jsxs("div", {
				className: "ap-pay-notice",
				style: {
					fontSize: "12px",
					padding: "12px",
					background: "#eef4fb",
					border: "1px solid #cbd9ea",
					borderRadius: "8px",
					color: "#223a5e",
					marginTop: "12px"
				},
				children: [
					/* @__PURE__ */ jsx("strong", { children: "Test Mode:" }),
					" Use card number",
					" ",
					/* @__PURE__ */ jsx("code", {
						style: {
							background: "#fff",
							padding: "2px 4px",
							borderRadius: "4px"
						},
						children: "4242 4242 4242 4242"
					}),
					" ",
					"with any future date and any CVC."
				]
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
					width: "13",
					height: "13",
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
				children: paying ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }), " Processing payment…"] }) : `Pay ${formatFee(amount)} →`
			})
		]
	});
}
function PaymentStage({ amount, doctor, form, reports, onBack, onComplete, formatFee, onProfileIncomplete }) {
	const [method, setMethod] = useState(null);
	const [clientSecret, setClientSecret] = useState("");
	const [stripeCreating, setStripeCreating] = useState(false);
	const [stripeError, setStripeError] = useState("");
	const [paypalLoading, setPaypalLoading] = useState(false);
	const [paypalError, setPaypalError] = useState("");
	const selectStripe = async () => {
		setStripeError("");
		if (clientSecret) {
			setMethod("stripe");
			return;
		}
		setStripeCreating(true);
		try {
			const doctorId = getBookingDoctorId(doctor);
			setClientSecret((await api.post("/api/payments/create-intent", { doctorId }, WEB_CLIENT_CONFIG)).data.clientSecret);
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
	const createPaypalOrder = async () => {
		setPaypalError("");
		track("payment_start", {
			payment_provider: "paypal",
			service_type: "consultation"
		});
		try {
			const doctorId = getBookingDoctorId(doctor);
			return (await api.post("/api/paypal/create-order", { doctorId }, WEB_CLIENT_CONFIG)).data.orderId;
		} catch (err) {
			if (isProfileIncompleteError(err)) {
				onProfileIncomplete?.();
				throw new Error("Please complete your details to continue.");
			}
			throw new Error(err.response?.data?.msg || "Failed to start PayPal payment. Please try again.");
		}
	};
	const onPaypalApprove = async (data) => {
		setPaypalLoading(true);
		setPaypalError("");
		try {
			const res = await api.post("/api/paypal/capture-order", { orderId: data.orderID });
			if (res.data.status === "COMPLETED") {
				track("payment_success", { payment_provider: "paypal" });
				onComplete(res.data.orderId, "paypal", res.data.amountCents);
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
	return /* @__PURE__ */ jsx(PayPalScriptProvider, {
		options: {
			"client-id": PAYPAL_CLIENT_ID,
			currency: "USD",
			intent: "capture"
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "ap-pay-root",
			children: [
				/* @__PURE__ */ jsxs("button", {
					className: "ap-pay-back",
					type: "button",
					onClick: onBack,
					children: [/* @__PURE__ */ jsx("svg", {
						width: "16",
						height: "16",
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
							children: [/* @__PURE__ */ jsx("span", { children: "Doctor" }), /* @__PURE__ */ jsx("strong", { children: doctor.name })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Speciality" }), /* @__PURE__ */ jsx("strong", { children: doctor.specialty || "General" })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Date" }), /* @__PURE__ */ jsx("strong", { children: formatDisplayDate(form.date) })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row",
							children: [/* @__PURE__ */ jsx("span", { children: "Time" }), /* @__PURE__ */ jsx("strong", { children: formatSlot(form.time) })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-pay-summary-row ap-pay-summary-row--fee",
							children: [/* @__PURE__ */ jsx("span", { children: "Consultation Fee" }), /* @__PURE__ */ jsx("strong", {
								className: "ap-pay-fee-amount",
								children: formatFee(amount)
							})]
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("div", {
						className: "ap-pay-method-label",
						children: "Choose Payment Method"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "ap-pay-methods",
						children: [/* @__PURE__ */ jsxs("button", {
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
										width: "26",
										height: "26",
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
						})]
					}),
					stripeError && /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "ap-error",
						style: { marginTop: 10 },
						children: stripeError
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							fontSize: 12,
							color: "#94a3b8",
							marginTop: 6
						},
						children: "PayPal not configured (VITE_PAYPAL_CLIENT_ID missing)"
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
						amount,
						doctor,
						form,
						reports,
						onSuccess: (piId) => onComplete(piId, "stripe"),
						formatFee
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
							height: 48
						},
						createOrder: createPaypalOrder,
						onApprove: onPaypalApprove,
						onError: (err) => {
							track("payment_failed", {
								payment_provider: "paypal",
								reason_code: "paypal_error"
							});
							setPaypalError(err.message || "PayPal encountered an error. Please try again.");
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
function BookAppointment() {
	const { state } = useLocation();
	const { user, loading: authLoading } = useAuth();
	const { formatPrice } = useCurrency();
	const getDoctorFee = (doc = doctor) => {
		return {
			amount: typeof doc?.price === "number" ? doc.price : Number(doc?.price) || 0,
			currency: doc?.feeCurrency || "USD"
		};
	};
	const formatDoctorPrice = (doc = doctor) => {
		const fee = getDoctorFee(doc);
		return formatPrice(fee.amount, fee.currency);
	};
	const formatFee = () => formatDoctorPrice();
	const [doctor, setDoctor] = useState(state?.doctor || null);
	const [form, setForm] = useState({
		date: "",
		time: "",
		problem: ""
	});
	const [reports, setReports] = useState([]);
	const [uploading, setUploading] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	const [stage, setStage] = useState("form");
	const [appointment, setAppointment] = useState(null);
	const [error, setError] = useState("");
	const [bookedSlots, setBookedSlots] = useState([]);
	const [loadingSlots, setLoadingSlots] = useState(false);
	const [paymentAmount, setPaymentAmount] = useState(0);
	const [fetchingFee, setFetchingFee] = useState(false);
	const fileInputRef = useRef(null);
	const todayStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const piId = params.get("payment_intent");
		const redirectStatus = params.get("redirect_status");
		if (!piId) return;
		window.history.replaceState({}, "", window.location.pathname);
		const raw = sessionStorage.getItem("ap_booking_pending");
		const pending = raw ? JSON.parse(raw) : null;
		sessionStorage.removeItem("ap_booking_pending");
		if (redirectStatus === "succeeded" && pending) {
			track("payment_success", { payment_provider: "stripe" });
			setDoctor(pending.doctor);
			setForm(pending.form);
			setReports(pending.reports);
			setPaymentAmount(pending.amount);
			setStage("confirming");
			bookAppointment(piId, "stripe", pending.doctor, pending.form, pending.reports, pending.amount);
		} else {
			track("payment_failed", {
				payment_provider: "stripe",
				reason_code: redirectStatus || "redirect_not_completed"
			});
			if (pending) {
				setDoctor(pending.doctor);
				setForm(pending.form);
				setReports(pending.reports);
			}
			setError("Payment was not completed. Please try again.");
			setStage("form");
		}
	}, []);
	useEffect(() => {
		if (!form.date || !doctor || !user) return;
		setLoadingSlots(true);
		const doctorId = getBookingDoctorId(doctor);
		api.get(`/api/appointments/booked-slots?doctorId=${doctorId}&date=${form.date}`).then((res) => setBookedSlots(res.data.slots || [])).catch(() => setBookedSlots([])).finally(() => setLoadingSlots(false));
	}, [
		form.date,
		doctor,
		user
	]);
	const getEarliestAllowed = () => {
		if (form.date !== todayStr) return null;
		const d = /* @__PURE__ */ new Date();
		d.setMinutes(d.getMinutes() + 30);
		return d.toTimeString().slice(0, 5);
	};
	const slotStatus = (slot) => {
		if (bookedSlots.includes(slot)) return "booked";
		const e = getEarliestAllowed();
		if (e && slot < e) return "past";
		return "available";
	};
	const handleDateChange = (e) => {
		setForm({
			date: e.target.value,
			time: "",
			problem: form.problem
		});
		setBookedSlots([]);
	};
	const selectSlot = (slot) => {
		if (slotStatus(slot) === "available") setForm((f) => ({
			...f,
			time: slot
		}));
	};
	const uploadFiles = async (fileList) => {
		setUploading(true);
		const results = [];
		for (const file of Array.from(fileList)) try {
			const uploaded = await uploadFileDirectToS3(file);
			results.push({
				url: uploaded.url,
				name: uploaded.name,
				type: uploaded.type,
				size: uploaded.size
			});
		} catch {
			setError(`Failed to upload "${file.name}". Max 10 MB.`);
		}
		setReports((prev) => [...prev, ...results]);
		setUploading(false);
	};
	const handleFileChange = (e) => {
		if (e.target.files?.length) uploadFiles(e.target.files);
		e.target.value = "";
	};
	const handleDrop = (e) => {
		e.preventDefault();
		setDragOver(false);
		if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
	};
	const removeReport = (idx) => setReports((prev) => prev.filter((_, i) => i !== idx));
	const handleProceedToPayment = async () => {
		setError("");
		if (!user) {
			setError("Please login again before booking your appointment.");
			return;
		}
		setFetchingFee(true);
		try {
			const doctorId = getBookingDoctorId(doctor);
			const res = await api.get(`/api/payments/fee?doctorId=${doctorId}`);
			if (res.data.feeAmount && res.data.feeCurrency) setDoctor((prev) => prev ? {
				...prev,
				price: res.data.feeAmount,
				feeCurrency: res.data.feeCurrency
			} : prev);
			setPaymentAmount(res.data.feeCents);
			track("booking_start", { service_type: "consultation" });
			track("booking_step", {
				step_name: profileIsComplete(user) ? "payment" : "details",
				service_type: "consultation"
			});
			setStage(profileIsComplete(user) ? "payment" : "details");
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to load fee. Please try again.");
		} finally {
			setFetchingFee(false);
		}
	};
	const handlePaymentComplete = (paymentRef, gateway, amountPaise) => {
		if (amountPaise) setPaymentAmount(amountPaise);
		track("booking_step", {
			step_name: "confirming",
			service_type: "consultation"
		});
		setStage("confirming");
		bookAppointment(paymentRef, gateway);
	};
	const bookAppointment = async (paymentRef, gateway, doc, frm, reps, amt) => {
		setError("");
		try {
			const d = doc || doctor;
			const f = frm || form;
			const r = reps || reports;
			const body = {
				doctorId: getBookingDoctorId(d),
				date: f.date,
				time: f.time,
				appointmentDateTimeUtc: toAppointmentUtc(f.date, f.time),
				patientTimezone: getClientTimezone(),
				problem: f.problem,
				medicalReports: r
			};
			if (gateway === "paypal") body.paypalOrderId = paymentRef;
			else body.paymentIntentId = paymentRef;
			const res = await api.post("/api/appointments", withBookingSource(body));
			setAppointment(res.data.appointment);
			if (amt) setPaymentAmount(amt);
			track("booking_complete", {
				payment_provider: gateway,
				service_type: "consultation"
			});
			setStage("success");
			notifyUserActivityUpdated({
				source: "appointment",
				id: res.data?.appointment?._id
			});
		} catch (err) {
			setError(err.response?.data?.msg || "Appointment booking failed after payment. Please contact support.");
			setStage("form");
		}
	};
	const availableCount = form.date ? ALL_SLOTS.filter((s) => slotStatus(s) === "available").length : 0;
	const stepBase = form.date ? 0 : -1;
	const canProceed = form.date && form.time && form.problem.trim() && !uploading;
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
	if (!user) return /* @__PURE__ */ jsx(Navigate, {
		to: "/login",
		state: {
			from: "/book-appointment",
			doctor: state?.doctor
		},
		replace: true
	});
	if (stage === "confirming") return /* @__PURE__ */ jsx("div", {
		className: "ap-page",
		children: /* @__PURE__ */ jsx("div", {
			className: "ap-card",
			children: /* @__PURE__ */ jsxs("div", {
				className: "ap-confirming",
				children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--lg" }), /* @__PURE__ */ jsx("p", { children: "Confirming your appointment…" })]
			})
		})
	});
	if (!doctor) return /* @__PURE__ */ jsx("h2", {
		style: {
			padding: 40,
			textAlign: "center"
		},
		children: "No Doctor Selected"
	});
	const stageIndex = stage === "form" || stage === "details" ? 0 : stage === "payment" ? 1 : 2;
	return /* @__PURE__ */ jsx("div", {
		className: "ap-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "ap-card",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "ap-hero",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "ap-hero-avatar",
							style: { background: doctor.color || "#223a5e" },
							children: doctor.initials
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-hero-body",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "ap-hero-eyebrow",
									children: "Book Appointment"
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "ap-hero-name",
									children: doctor.name
								}),
								/* @__PURE__ */ jsx("span", {
									className: "ap-hero-spec",
									children: doctor.specialty || "General"
								})
							]
						}),
						doctor.price > 0 && stage === "form" && /* @__PURE__ */ jsxs("div", {
							className: "ap-hero-fee",
							children: [/* @__PURE__ */ jsx("span", {
								className: "ap-hero-fee-label",
								children: "Fee"
							}), /* @__PURE__ */ jsx("span", {
								className: "ap-hero-fee-amount",
								children: formatDoctorPrice(doctor)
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
						className: `ap-progress-step ${i <= stageIndex ? "ap-progress-step--done" : ""} ${i === stageIndex ? "ap-progress-step--active" : ""}`,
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
							children: [/* @__PURE__ */ jsxs("div", {
								className: "ap-step-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "ap-step-num",
									children: "1"
								}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
									className: "ap-step-title",
									children: "Select a Date"
								}), form.date && /* @__PURE__ */ jsx("div", {
									className: "ap-step-meta",
									children: formatDisplayDate(form.date)
								})] })]
							}), /* @__PURE__ */ jsx("input", {
								className: "ap-date-input",
								type: "date",
								lang: "en-US",
								value: form.date,
								min: todayStr,
								onChange: handleDateChange,
								placeholder: "MM/DD/YYYY",
								required: true
							})]
						}),
						form.date && /* @__PURE__ */ jsxs("div", {
							className: "ap-step",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "ap-step-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "ap-step-num",
									children: "2"
								}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
									className: "ap-step-title",
									children: "Choose a Time Slot"
								}), /* @__PURE__ */ jsx("div", {
									className: "ap-step-meta",
									children: loadingSlots ? "Checking availability…" : `${availableCount} of ${ALL_SLOTS.length} slots available`
								})] })]
							}), loadingSlots ? /* @__PURE__ */ jsxs("div", {
								className: "ap-slots-loading",
								children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner" }), " Checking availability…"]
							}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
								className: "ap-slots-grid",
								children: ALL_SLOTS.map((slot) => {
									const status = slotStatus(slot);
									return /* @__PURE__ */ jsxs("button", {
										type: "button",
										className: `ap-slot ap-slot--${status} ${form.time === slot ? "ap-slot--selected" : ""}`,
										onClick: () => selectSlot(slot),
										disabled: status !== "available",
										children: [
											formatSlot(slot),
											status === "booked" && /* @__PURE__ */ jsx("span", {
												className: "ap-slot-tag",
												children: "Booked"
											}),
											status === "past" && /* @__PURE__ */ jsx("span", {
												className: "ap-slot-tag",
												children: "Passed"
											})
										]
									}, slot);
								})
							}), /* @__PURE__ */ jsxs("div", {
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
							})] })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-step",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "ap-step-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "ap-step-num",
									children: stepBase + 3
								}), /* @__PURE__ */ jsx("div", {
									className: "ap-step-title",
									children: "Describe Your Problem"
								})]
							}), /* @__PURE__ */ jsx("textarea", {
								className: "ap-textarea",
								rows: 4,
								placeholder: "Briefly describe your symptoms or reason for visit…",
								value: form.problem,
								onChange: (e) => setForm((f) => ({
									...f,
									problem: e.target.value
								})),
								required: true
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-step",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "ap-step-header",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-step-num",
										children: stepBase + 4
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
											(() => !uploading && fileInputRef.current?.click())(e);
										}
									},
									className: `ap-upload-zone ${dragOver ? "ap-upload-zone--over" : ""} ${uploading ? "ap-upload-zone--busy" : ""}`,
									onClick: () => !uploading && fileInputRef.current?.click(),
									onDragOver: (e) => {
										e.preventDefault();
										setDragOver(true);
									},
									onDragLeave: () => setDragOver(false),
									onDrop: handleDrop,
									children: [/* @__PURE__ */ jsx("input", {
										ref: fileInputRef,
										type: "file",
										multiple: true,
										accept: ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.txt",
										style: { display: "none" },
										onChange: handleFileChange
									}), uploading ? /* @__PURE__ */ jsxs("div", {
										className: "ap-upload-busy",
										children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner" }), " Uploading…"]
									}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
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
									] })]
								}),
								reports.length > 0 && /* @__PURE__ */ jsx("div", {
									className: "ap-report-list",
									children: reports.map((r, i) => /* @__PURE__ */ jsxs("div", {
										className: "ap-report-item",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "ap-report-icon",
												children: fileIcon(r.type)
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "ap-report-meta",
												children: [/* @__PURE__ */ jsx("span", {
													className: "ap-report-name",
													children: r.name
												}), /* @__PURE__ */ jsx("span", {
													className: "ap-report-size",
													children: formatBytes(r.size)
												})]
											}),
											/* @__PURE__ */ jsx("button", {
												type: "button",
												className: "ap-report-remove",
												onClick: () => removeReport(i),
												children: "×"
											})
										]
									}, i))
								})
							]
						}),
						error && /* @__PURE__ */ jsx("p", {
							role: "alert",
							className: "ap-error",
							children: error
						}),
						/* @__PURE__ */ jsx("button", {
							className: "ap-submit",
							type: "button",
							disabled: !canProceed || fetchingFee,
							onClick: handleProceedToPayment,
							children: fetchingFee ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }), " Loading…"] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
								"Proceed to Payment",
								doctor.price > 0 ? ` — ${formatDoctorPrice(doctor)}` : "",
								" →"
							] })
						})
					]
				}),
				stage === "details" && /* @__PURE__ */ jsx(PatientDetailsStep, {
					onSaved: () => {
						track("booking_step", {
							step_name: "payment",
							service_type: "consultation"
						});
						setStage("payment");
					},
					onBack: () => setStage("form")
				}),
				stage === "payment" && /* @__PURE__ */ jsx(PaymentStage, {
					amount: paymentAmount,
					doctor,
					form,
					reports,
					onBack: () => setStage("form"),
					onComplete: handlePaymentComplete,
					formatFee,
					onProfileIncomplete: () => {
						track("booking_step", {
							step_name: "details",
							service_type: "consultation"
						});
						setStage("details");
					}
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
							children: "Appointment Booked!"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "ap-success-sub",
							children: "Payment confirmed. Your doctor will review and confirm shortly."
						}),
						appointment && /* @__PURE__ */ jsxs("div", {
							className: "ap-success-details",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "ap-success-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-success-key",
										children: "Doctor"
									}), /* @__PURE__ */ jsx("span", {
										className: "ap-success-val",
										children: doctor.name
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-success-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-success-key",
										children: "Date"
									}), /* @__PURE__ */ jsx("span", {
										className: "ap-success-val",
										children: formatDisplayDate(appointment.date)
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-success-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-success-key",
										children: "Time"
									}), /* @__PURE__ */ jsx("span", {
										className: "ap-success-val",
										children: formatSlot(appointment.time)
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-success-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-success-key",
										children: "Amount Paid"
									}), /* @__PURE__ */ jsx("span", {
										className: "ap-success-val ap-success-val--green",
										children: formatFee(paymentAmount)
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ap-success-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-success-key",
										children: "Status"
									}), /* @__PURE__ */ jsx("span", {
										className: "ap-badge ap-badge--pending",
										children: "Pending Confirmation"
									})]
								})
							]
						}),
						/* @__PURE__ */ jsx(Link, {
							to: "/user/dashboard",
							className: "ap-btn-outline",
							children: "Back to Dashboard"
						})
					]
				})
			]
		})
	});
}
//#endregion
export { PaymentStage, BookAppointment as default };
