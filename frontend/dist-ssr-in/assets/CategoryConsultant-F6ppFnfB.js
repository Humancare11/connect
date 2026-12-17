import { t as api } from "./api-Hy3yifFV.js";
import { M as useAuth, p as useToast } from "../entry-server.js";
import { n as track, t as bookingServiceType } from "./track-DORRKsvS.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
import { useLocation, useNavigate } from "react-router-dom";
import { Fragment, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/CategoryConsultant.jsx
var CATEGORY_MAP = {
	general: "General & Everyday Care",
	mental: "Mental Health",
	skin: "Skin & Hair",
	women: "Women's Health",
	men: "Men's Health",
	family: "Children & Family",
	weight: "Weight & Nutrition",
	chronic: "Chronic Care & Expert Opinion",
	eeb: "Eye, Ear & Bone",
	sexual: "Sexual Health",
	travel: "Travel & Global Care"
};
var MAX_CHARS = 500;
var SEVERITY_OPTIONS = [
	{
		id: "mild",
		icon: "😊",
		title: "Mild — manageable"
	},
	{
		id: "moderate",
		icon: "😐",
		title: "Moderate — affecting me"
	},
	{
		id: "severe",
		icon: "😟",
		title: "Severe — significant impact"
	},
	{
		id: "urgent",
		icon: "🚨",
		title: "Urgent — need help now"
	}
];
var SUPPORT_OPTIONS = [
	{
		id: "diagnosis",
		icon: "🩺",
		title: "Diagnosis & Advice"
	},
	{
		id: "prescription",
		icon: "💊",
		title: "Prescription"
	},
	{
		id: "note",
		icon: "📄",
		title: "Doctor's Note"
	},
	{
		id: "plan",
		icon: "📋",
		title: "Treatment Plan"
	}
];
var URGENCY_OPTIONS = [{
	id: "next",
	icon: "⚡",
	title: "Next Availability",
	subtitle: "Match with an available physician as soon as possible."
}, {
	id: "flexible",
	icon: "🌤️",
	title: "Flexible Timing",
	subtitle: "I'm available anytime during the selected period."
}];
function buildSlots(startHour, startMin, endHour, endMin) {
	const slots = [];
	let h = startHour;
	let m = startMin;
	while (h < endHour || h === endHour && m <= endMin) {
		const period = h >= 12 ? "PM" : "AM";
		const display = (h % 12 || 12).toString().padStart(2, "0");
		slots.push(`${display}:${m.toString().padStart(2, "0")} ${period}`);
		m += 30;
		if (m >= 60) {
			m = 0;
			h += 1;
		}
	}
	return slots;
}
var TIME_WINDOWS = [
	{
		id: "morning",
		label: "Morning",
		range: "6:00 AM – 12:00 PM",
		icon: "☀️",
		startHour: 6,
		endHour: 12,
		slots: buildSlots(6, 0, 11, 30)
	},
	{
		id: "afternoon",
		label: "Afternoon",
		range: "12:00 PM – 6:00 PM",
		icon: "🌤️",
		startHour: 12,
		endHour: 18,
		slots: buildSlots(12, 0, 17, 30)
	},
	{
		id: "evening",
		label: "Evening",
		range: "6:00 PM – 12:00 AM",
		icon: "🌆",
		startHour: 18,
		endHour: 24,
		slots: buildSlots(18, 0, 23, 30)
	},
	{
		id: "night",
		label: "Night",
		range: "12:00 AM – 6:00 AM",
		icon: "🌙",
		startHour: 0,
		endHour: 6,
		slots: buildSlots(0, 0, 5, 30)
	}
];
var STEPS = [1, 2];
var INITIAL_DATA = {
	concern: "",
	duration: "",
	severity: "",
	supportType: "",
	urgency: "",
	timeWindow: "",
	slot: "",
	date: ""
};
var CHECK_ICON = /* @__PURE__ */ jsx("svg", {
	width: "14",
	height: "14",
	viewBox: "0 0 14 14",
	fill: "none",
	children: /* @__PURE__ */ jsx("path", {
		d: "M2.5 7.2L5.5 10.2L11.5 3.8",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round"
	})
});
var CHEVRON_ICON = /* @__PURE__ */ jsx("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 16 16",
	fill: "none",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", {
		d: "M4 6l4 4 4-4",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round"
	})
});
function CategoryConsultant({ onComplete }) {
	const toast = useToast();
	const location = useLocation();
	const navigate = useNavigate();
	const { user } = useAuth();
	const [step, setStep] = useState(1);
	const [data, setData] = useState(INITIAL_DATA);
	const [openWindow, setOpenWindow] = useState(null);
	const [servicePrice, setServicePrice] = useState(null);
	const queryParams = new URLSearchParams(location.search);
	const categoryId = queryParams.get("category") || location.state?.categoryId || "general";
	const categoryLabel = CATEGORY_MAP[categoryId] || "General & Everyday Care";
	const specialtyName = queryParams.get("specialty") || location.state?.specialtyName || "";
	const conditionName = queryParams.get("condition") || location.state?.conditionName || "";
	const serviceSlug = queryParams.get("service") || "";
	const isServiceMode = Boolean(serviceSlug);
	const isPcpMode = queryParams.get("pcp") === "1";
	const [serviceName, setServiceName] = useState("");
	const categoryPrice = useCategoryPriceInfo(categoryId);
	const price = isServiceMode ? servicePrice : categoryPrice.usdAmount;
	useEffect(() => {
		if (!isServiceMode) return;
		const fetchServicePrice = async () => {
			try {
				const response = await api.get(`/api/services/by-slug/${serviceSlug}`);
				const fetched = Number(response.data?.price);
				setServicePrice(Number.isFinite(fetched) && fetched > 0 ? fetched : null);
				setServiceName(response.data?.name ?? "");
			} catch (err) {
				console.error("Failed to fetch service price in CategoryConsultant:", err);
			}
		};
		fetchServicePrice();
	}, [isServiceMode, serviceSlug]);
	const textareaRef = useRef(null);
	const [dateError, setDateError] = useState("");
	const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
	const isToday = data.date === todayStr;
	const isFlexibleTiming = data.urgency === "flexible";
	const isWindowDisabled = (window) => {
		if (!isFlexibleTiming) return true;
		if (!data.date) return true;
		if (!isToday) return false;
		const now = /* @__PURE__ */ new Date();
		return now.getHours() + now.getMinutes() / 60 >= window.endHour;
	};
	const slotToMinutes = (slot) => {
		const [time, period] = slot.split(" ");
		let [h, m] = time.split(":").map(Number);
		if (period === "PM" && h !== 12) h += 12;
		if (period === "AM" && h === 12) h = 0;
		return h * 60 + m;
	};
	const isSlotDisabled = (slot) => {
		if (!isToday) return false;
		const now = /* @__PURE__ */ new Date();
		const nowMinutes = now.getHours() * 60 + now.getMinutes();
		return slotToMinutes(slot) <= nowMinutes;
	};
	const getCurrentWindowId = () => {
		const nowHour = (/* @__PURE__ */ new Date()).getHours();
		const match = TIME_WINDOWS.find((w) => nowHour >= w.startHour && nowHour < w.endHour);
		return match ? match.id : TIME_WINDOWS[0].id;
	};
	const handleDateChange = (e) => {
		const value = e.target.value;
		setDateError("");
		setData((prev) => ({
			...prev,
			date: value,
			urgency: value ? "next" : "",
			timeWindow: "",
			slot: ""
		}));
		setOpenWindow(value === todayStr ? getCurrentWindowId() : null);
	};
	useEffect(() => {
		const el = textareaRef.current;
		if (el) {
			el.style.height = "auto";
			el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
		}
	}, [data.concern]);
	useEffect(() => {
		if (step === 2 && !openWindow) {
			const match = TIME_WINDOWS.find((w) => w.slots.includes(data.slot));
			if (match) setOpenWindow(match.id);
		}
	}, [step]);
	const handleConcernChange = (e) => {
		const value = e.target.value.slice(0, MAX_CHARS);
		setData({
			...data,
			concern: value
		});
	};
	const toggleWindow = (id) => {
		const win = TIME_WINDOWS.find((w) => w.id === id);
		if (win && isWindowDisabled(win)) return;
		setOpenWindow((prev) => prev === id ? null : id);
	};
	const selectSlot = (windowId, slot) => {
		setData({
			...data,
			timeWindow: windowId,
			slot
		});
	};
	const canContinueStep1 = data.concern.trim().length > 0 && data.severity && data.supportType;
	const canContinueStep2 = data.date && data.urgency && (isFlexibleTiming ? Boolean(data.slot) : true);
	const handleFinish = async () => {
		if (!data.date) {
			setDateError("Please select a date.");
			return;
		}
		if (!(Number(price) > 0)) {
			toast.error("The price is not available right now. Please try again in a moment.");
			return;
		}
		try {
			const selection = isServiceMode ? {
				catId: serviceSlug,
				catLabel: serviceName || serviceSlug,
				specName: "",
				specIco: "stethoscope",
				condName: "",
				condIco: "activity",
				cost: price,
				currency: "USD",
				isServiceBooking: true,
				serviceName: serviceName || serviceSlug
			} : {
				catId: categoryId,
				catLabel: categoryLabel,
				specName: specialtyName || "",
				specIco: "stethoscope",
				condName: conditionName || "",
				condIco: "activity",
				cost: price,
				currency: "USD",
				isCategoryBooking: true,
				isPcpBooking: isPcpMode,
				categoryName: categoryLabel,
				specialtyName: isPcpMode ? "" : specialtyName || "",
				conditionName: conditionName || "",
				pcpName: isPcpMode ? specialtyName || "Primary Care" : ""
			};
			track("booking_start", { service_type: bookingServiceType(selection) });
			sessionStorage.setItem("hcc_booking_pending", JSON.stringify({
				selection,
				formData: data
			}));
			if (user) navigate("/appointment-booking/category-confirm");
			else navigate("/login", { state: { from: "/appointment-booking/category-confirm" } });
			if (onComplete) onComplete(data);
		} catch (error) {
			console.error(error);
			toast.error("Error preparing booking");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-form-shell",
		children: [step === 1 && /* @__PURE__ */ jsxs("section", {
			className: "hc-concern-step",
			"aria-labelledby": "hc-concern-heading",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "hc-topbar",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-back-link",
						onClick: () => setStep(1),
						disabled: step === 1,
						children: "Steps"
					}), /* @__PURE__ */ jsx("div", {
						className: "hc-stepper",
						role: "img",
						"aria-label": `Step ${step} of ${STEPS.length}`,
						children: STEPS.map((s, idx) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
							className: `hc-stepper__circle ${step === s ? "is-active" : ""} ${step > s ? "is-done" : ""}`,
							children: step > s ? CHECK_ICON : s
						}), idx < STEPS.length - 1 && /* @__PURE__ */ jsx("div", { className: `hc-stepper__line ${step > s ? "is-filled" : ""}` })] }, s))
					})]
				}),
				/* @__PURE__ */ jsxs("header", {
					className: "hc-concern-step__header",
					children: [/* @__PURE__ */ jsx("h1", {
						id: "hc-concern-heading",
						className: "hc-concern-step__title",
						children: "Tell us about your concern"
					}), /* @__PURE__ */ jsx("p", {
						className: "hc-concern-step__subtitle",
						children: "Help us understand what you're experiencing so we can match you with the right physician."
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-field",
					children: [/* @__PURE__ */ jsx("label", {
						htmlFor: "hc-concern-input",
						className: "hc-field__label",
						children: "What's your main concern today?"
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-textarea-wrap",
						children: [/* @__PURE__ */ jsx("textarea", {
							id: "hc-concern-input",
							ref: textareaRef,
							className: "hc-textarea",
							placeholder: "Describe your symptoms or what you'd like help with…",
							value: data.concern,
							onChange: handleConcernChange,
							maxLength: MAX_CHARS,
							rows: 4
						}), /* @__PURE__ */ jsxs("span", {
							className: `hc-char-counter ${data.concern.length >= MAX_CHARS ? "is-limit" : ""}`,
							children: [
								data.concern.length,
								"/",
								MAX_CHARS
							]
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-field",
					children: [/* @__PURE__ */ jsx("span", {
						className: "hc-field__label",
						children: "Severity (how much does it affect your daily life?)"
					}), /* @__PURE__ */ jsx("div", {
						className: "hc-card-grid hc-card-grid--2",
						role: "radiogroup",
						"aria-label": "Severity",
						children: SEVERITY_OPTIONS.map((opt) => {
							const selected = data.severity === opt.id;
							return /* @__PURE__ */ jsxs("button", {
								type: "button",
								role: "radio",
								"aria-checked": selected,
								className: `hc-option-card hc-option-card--light ${selected ? "is-selected" : ""}`,
								onClick: () => setData({
									...data,
									severity: opt.id
								}),
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "hc-option-card__icon",
										"aria-hidden": "true",
										children: opt.icon
									}),
									/* @__PURE__ */ jsx("span", {
										className: "hc-option-card__text",
										children: /* @__PURE__ */ jsx("span", {
											className: "hc-option-card__title",
											children: opt.title
										})
									}),
									selected && /* @__PURE__ */ jsx("span", {
										className: "hc-option-card__check",
										"aria-hidden": "true",
										children: CHECK_ICON
									})
								]
							}, opt.id);
						})
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-field",
					children: [/* @__PURE__ */ jsx("span", {
						className: "hc-field__label",
						children: "What type of support are you looking for?"
					}), /* @__PURE__ */ jsx("div", {
						className: "hc-card-grid hc-card-grid--2",
						role: "radiogroup",
						"aria-label": "Support type",
						children: SUPPORT_OPTIONS.map((opt) => {
							const selected = data.supportType === opt.id;
							return /* @__PURE__ */ jsxs("button", {
								type: "button",
								role: "radio",
								"aria-checked": selected,
								className: `hc-option-card hc-option-card--light ${selected ? "is-selected" : ""}`,
								onClick: () => setData({
									...data,
									supportType: opt.id
								}),
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "hc-option-card__icon",
										"aria-hidden": "true",
										children: opt.icon
									}),
									/* @__PURE__ */ jsx("span", {
										className: "hc-option-card__text",
										children: /* @__PURE__ */ jsx("span", {
											className: "hc-option-card__title",
											children: opt.title
										})
									}),
									selected && /* @__PURE__ */ jsx("span", {
										className: "hc-option-card__check",
										"aria-hidden": "true",
										children: CHECK_ICON
									})
								]
							}, opt.id);
						})
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "hc-step-nav",
					style: { justifyContent: "flex-end" },
					children: /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-btn hc-btn--primary",
						disabled: !canContinueStep1,
						onClick: () => setStep(2),
						children: "Continue →"
					})
				})
			]
		}), step === 2 && /* @__PURE__ */ jsxs("section", {
			className: "hc-timing-step",
			"aria-labelledby": "hc-timing-heading",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "hc-topbar",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-back-link",
						onClick: () => setStep(1),
						disabled: step === 1,
						children: "Steps"
					}), /* @__PURE__ */ jsx("div", {
						className: "hc-stepper",
						role: "img",
						"aria-label": `Step ${step} of ${STEPS.length}`,
						children: STEPS.map((s, idx) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
							className: `hc-stepper__circle ${step === s ? "is-active" : ""} ${step > s ? "is-done" : ""}`,
							children: step > s ? CHECK_ICON : s
						}), idx < STEPS.length - 1 && /* @__PURE__ */ jsx("div", { className: `hc-stepper__line ${step > s ? "is-filled" : ""}` })] }, s))
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "hc-timing-step__badge",
					children: "◆ Premium Timeline Scheduler"
				}),
				/* @__PURE__ */ jsx("h1", {
					id: "hc-timing-heading",
					className: "hc-timing-step__title",
					children: "When do you require care?"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hc-timing-step__subtitle",
					children: "Skip standard calendars. Select your preferred consultation timing and we'll instantly match you with an available physician."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-timing-step__grid",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "hc-timing-col",
						children: [
							/* @__PURE__ */ jsx("h2", {
								className: "hc-timing-col__heading",
								children: "Choose Triage Urgency"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-field",
								style: { marginBottom: 16 },
								children: [
									/* @__PURE__ */ jsxs("label", {
										htmlFor: "hc-date-input",
										className: "hc-field__label",
										children: ["Select Date ", /* @__PURE__ */ jsx("span", {
											style: { color: "#e11d48" },
											children: "*"
										})]
									}),
									/* @__PURE__ */ jsx("input", {
										id: "hc-date-input",
										type: "date",
										className: `hc-date-input${dateError ? " hc-date-input--err" : ""}`,
										value: data.date,
										min: todayStr,
										onChange: handleDateChange
									}),
									dateError && /* @__PURE__ */ jsx("p", {
										className: "hc-error",
										children: dateError
									})
								]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-card-grid hc-card-grid--1",
								role: "radiogroup",
								"aria-label": "Triage urgency",
								children: URGENCY_OPTIONS.map((opt) => {
									const selected = data.urgency === opt.id;
									return /* @__PURE__ */ jsxs("button", {
										type: "button",
										role: "radio",
										"aria-checked": selected,
										disabled: !data.date,
										className: `hc-option-card hc-option-card--dark ${selected ? "is-selected" : ""} ${!data.date ? "is-disabled" : ""}`,
										onClick: () => {
											if (!data.date) return;
											setData((prev) => ({
												...prev,
												urgency: opt.id,
												...opt.id === "next" ? {
													timeWindow: "",
													slot: ""
												} : {}
											}));
											if (opt.id === "next") setOpenWindow(null);
										},
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "hc-option-card__icon",
												"aria-hidden": "true",
												children: opt.icon
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "hc-option-card__text",
												children: [/* @__PURE__ */ jsx("span", {
													className: "hc-option-card__title",
													children: opt.title
												}), opt.subtitle && /* @__PURE__ */ jsx("span", {
													className: "hc-option-card__subtitle",
													children: opt.subtitle
												})]
											}),
											selected && /* @__PURE__ */ jsx("span", {
												className: "hc-option-card__check",
												"aria-hidden": "true",
												children: CHECK_ICON
											})
										]
									}, opt.id);
								})
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-timing-col",
						children: [
							/* @__PURE__ */ jsx("h2", {
								className: "hc-timing-col__heading",
								children: "Select Time Window"
							}),
							!isFlexibleTiming && /* @__PURE__ */ jsx("p", {
								className: "hc-field__label",
								style: {
									marginBottom: 12,
									fontWeight: 400
								},
								children: "We'll match you with the earliest available physician — no need to pick a slot."
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-accordion",
								role: "region",
								"aria-label": "Time windows",
								children: TIME_WINDOWS.map((window) => {
									const isOpen = openWindow === window.id;
									const hasSelection = data.timeWindow === window.id && data.slot;
									const disabled = isWindowDisabled(window);
									return /* @__PURE__ */ jsxs("div", {
										className: `hc-accordion-item ${isOpen ? "is-open" : ""} ${hasSelection ? "has-selection" : ""} ${disabled ? "is-disabled" : ""}`,
										children: [/* @__PURE__ */ jsxs("button", {
											type: "button",
											className: "hc-accordion-item__header",
											"aria-expanded": isOpen,
											onClick: () => !disabled && toggleWindow(window.id),
											children: [
												/* @__PURE__ */ jsx("span", {
													className: "hc-accordion-item__icon",
													"aria-hidden": "true",
													children: window.icon
												}),
												/* @__PURE__ */ jsxs("span", {
													className: "hc-accordion-item__text",
													children: [/* @__PURE__ */ jsx("span", {
														className: "hc-accordion-item__label",
														children: window.label
													}), /* @__PURE__ */ jsx("span", {
														className: "hc-accordion-item__range",
														children: window.range
													})]
												}),
												hasSelection && /* @__PURE__ */ jsx("span", {
													className: "hc-accordion-item__chip",
													children: data.slot
												}),
												/* @__PURE__ */ jsx("span", {
													className: "hc-accordion-item__chevron",
													children: CHEVRON_ICON
												})
											]
										}), /* @__PURE__ */ jsx("div", {
											className: "hc-accordion-item__panel",
											style: { gridTemplateRows: isOpen ? "1fr" : "0fr" },
											children: /* @__PURE__ */ jsx("div", {
												className: "hc-accordion-item__panel-inner",
												children: /* @__PURE__ */ jsx("div", {
													className: "hc-slot-grid",
													children: window.slots.map((slot) => {
														const active = data.slot === slot && data.timeWindow === window.id;
														const slotDisabled = isSlotDisabled(slot);
														return /* @__PURE__ */ jsxs("button", {
															type: "button",
															disabled: slotDisabled,
															className: `hc-slot ${active ? "is-active" : ""} ${slotDisabled ? "is-disabled" : ""}`,
															onClick: () => !slotDisabled && selectSlot(window.id, slot),
															"aria-pressed": active,
															children: [slot, active && /* @__PURE__ */ jsx("svg", {
																width: "12",
																height: "12",
																viewBox: "0 0 14 14",
																fill: "none",
																"aria-hidden": "true",
																children: /* @__PURE__ */ jsx("path", {
																	d: "M2.5 7.2L5.5 10.2L11.5 3.8",
																	stroke: "currentColor",
																	strokeWidth: "2",
																	strokeLinecap: "round",
																	strokeLinejoin: "round"
																})
															})]
														}, slot);
													})
												})
											})
										})]
									}, window.id);
								})
							})
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-step-nav hc-step-nav--dark",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-btn hc-btn--ghost-dark",
						onClick: () => setStep(1),
						children: "← Back"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-btn hc-btn--primary-dark",
						disabled: !canContinueStep2,
						onClick: handleFinish,
						children: "Book Appointment"
					})]
				})
			]
		})]
	});
}
//#endregion
export { CategoryConsultant as default };
