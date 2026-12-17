import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { i as withBookingSource } from "./bookingSource-DwHOEJPz.js";
import { D as usePricingMeta, E as usePrices, M as useAuth, _ as formatPrice, g as useSiteCurrency, w as selectionPriceInfo } from "../entry-server.js";
import { n as HealthcareIcon } from "./HealthcareIcon-BpWnyyc4.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
import { n as useServiceRecord } from "./useServicePrice-DYpD7m5r.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { i as profileIsComplete, t as PatientDetailsStep } from "./Appointment-BqITLBmd.js";
import { n as track, t as bookingServiceType } from "./track-DORRKsvS.js";
import { PaymentStep, a as getClientTimezone, c as toAppointmentUtc, i as formatDisplayDate, l as paymentFields, n as BOOKING_RESUME_KEY, o as readPendingBooking, r as clearPendingBooking, s as savePendingBooking, t as ReportFileList } from "./AppointmentBookingForm-CMfSQBqi.js";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/CategoryAppointmentConfirm.jsx
var NEXT_AVAILABILITY_LABEL = "Next Availability";
function CategoryAppointmentConfirm() {
	const { user, loading: authLoading } = useAuth();
	const { currency: siteCurrency, loading: currencyLoading } = useSiteCurrency();
	const prices = usePrices();
	const { loading: pricesLoading } = usePricingMeta();
	const navigate = useNavigate();
	const pending = readPendingBooking();
	const [selection, setSelection] = useState(pending?.selection || null);
	const [livePrice, setLivePrice] = useState(pending?.selection?.cost ?? null);
	const [notes] = useState(pending?.formData?.notes || pending?.formData?.concern || "");
	const [time] = useState(pending?.formData?.time || pending?.formData?.slot || "");
	const isNextAvailability = !time && pending?.formData?.urgency !== "flexible";
	const displayTime = time || (isNextAvailability ? NEXT_AVAILABILITY_LABEL : "");
	const [date, setDate] = useState(pending?.formData?.date || "");
	const [stage, setStage] = useState("form");
	const [reports, setReports] = useState([]);
	const [uploading, setUploading] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	const fileInputRef = useRef(null);
	const [confirmErr, setConfirmErr] = useState("");
	const [uploadErr, setUploadErr] = useState("");
	const [reportsWarning, setReportsWarning] = useState("");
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
	useEffect(() => {
		if (authLoading || !user) return;
		if (sessionStorage.getItem("hcc_booking_resume_after_login") !== "1") return;
		sessionStorage.removeItem(BOOKING_RESUME_KEY);
		const p = readPendingBooking();
		if (p?.selection) setSelection(p.selection);
		if (p?.formData?.date) setDate(p.formData.date);
		track("booking_step", {
			step_name: profileIsComplete(user) ? "payment" : "details",
			service_type: bookingServiceType(p?.selection)
		});
		setStage(profileIsComplete(user) ? "payment" : "details");
	}, [authLoading, user]);
	const service = useServiceRecord(selection?.isServiceBooking ? selection.catId : "");
	const priceInfo = selectionPriceInfo({
		selection: selection ? {
			...selection,
			cost: livePrice
		} : null,
		prices,
		currency: siteCurrency,
		currencyLoading,
		pricesLoading,
		serviceRecord: service.record,
		serviceLoading: service.loading
	});
	useEffect(() => {
		if (!selection?.catLabel) return;
		const fetchLivePrice = async () => {
			try {
				const category = (await api.get("/api/appointment-tree")).data.find((item) => item.name === selection.catLabel);
				if (category && category.price !== void 0) setLivePrice(category.price);
			} catch (error) {
				console.error("Failed to refresh pricing:", error);
			}
		};
		fetchLivePrice();
	}, [selection?.catLabel]);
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
	if (!selection) return /* @__PURE__ */ jsx(Navigate, {
		to: "/category-consultant",
		replace: true
	});
	if (!user && stage !== "form") return /* @__PURE__ */ jsx(Navigate, {
		to: "/login",
		state: { from: "/appointment-booking/category-confirm" },
		replace: true
	});
	const handleProceedClick = () => {
		setConsents({
			agree: false,
			age: false
		});
		setShowConsentModal(true);
	};
	const uploadFiles = async (fileList) => {
		setUploading(true);
		setUploadErr("");
		const results = [];
		const failed = [];
		for (const file of Array.from(fileList)) try {
			const uploaded = await uploadFileDirectToS3(file);
			results.push({
				url: uploaded.url,
				key: uploaded.key,
				name: uploaded.name || file.name,
				type: uploaded.type || file.type,
				size: uploaded.size || file.size
			});
		} catch {
			failed.push(file.name);
		}
		if (failed.length) setUploadErr(`Failed to upload ${failed.map((n) => `"${n}"`).join(", ")}. Max 10 MB.`);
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
	const handleConsentConfirm = () => {
		setShowConsentModal(false);
		if (!user) {
			savePendingBooking({
				selection,
				formData: {
					notes,
					date,
					time
				}
			});
			sessionStorage.setItem(BOOKING_RESUME_KEY, "1");
			navigate("/login", {
				state: {
					from: "/appointment-booking/category-confirm",
					resumeBooking: true
				},
				replace: true
			});
			return;
		}
		track("booking_step", {
			step_name: profileIsComplete(user) ? "payment" : "details",
			service_type: bookingServiceType(selection)
		});
		setStage(profileIsComplete(user) ? "payment" : "details");
	};
	const createAppointment = async (paymentRef, gateway) => {
		track("booking_step", {
			step_name: "confirming",
			service_type: bookingServiceType(selection)
		});
		setStage("confirming");
		setConfirmErr("");
		try {
			if (selection?.isCategoryBooking || selection?.isServiceBooking) {
				const body = {
					concern: pending.formData.concern,
					duration: pending.formData.duration,
					severity: pending.formData.severity,
					supportType: pending.formData.supportType,
					urgency: pending.formData.urgency,
					timeWindow: pending.formData.timeWindow,
					slot: pending.formData.slot,
					date: pending.formData.date,
					medicalReports: reports,
					consultationPrice: Number(livePrice),
					categoryName: selection.categoryName || "",
					categoryId: selection.catId || "",
					specialtyName: selection.specialtyName || "",
					conditionName: selection.conditionName || "",
					serviceName: selection.serviceName || "",
					pcpName: selection.pcpName || ""
				};
				Object.assign(body, paymentFields(gateway, paymentRef));
				setReportsWarning((await api.post("/api/category-consultation", withBookingSource(body))).data?.warning || "");
			} else {
				const body = {
					category: selection.catLabel,
					categoryId: selection.catId || "",
					specialty: selection.specName,
					condition: selection.condName,
					consultationPrice: Number(livePrice),
					date,
					time,
					appointmentDateTimeUtc: toAppointmentUtc(date, time),
					patientTimezone: getClientTimezone(),
					problem: notes,
					medicalReports: reports
				};
				Object.assign(body, paymentFields(gateway, paymentRef));
				setReportsWarning((await api.post("/api/appointments", withBookingSource(body))).data?.warning || "");
			}
			clearPendingBooking();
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
	const stageIndex = stage === "form" || stage === "details" ? 0 : stage === "payment" ? 1 : 2;
	return /* @__PURE__ */ jsxs("div", {
		className: "ap-page",
		children: [stage === "form" && /* @__PURE__ */ jsxs("div", {
			className: "ap-page-title",
			children: [/* @__PURE__ */ jsx("h1", { children: "Confirm Your Appointment" }), /* @__PURE__ */ jsx("p", { children: "Just pick a date — we've saved the rest from your intake." })]
		}), /* @__PURE__ */ jsxs("div", {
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
									children: selection.specName || selection.catLabel
								}),
								selection.condName && /* @__PURE__ */ jsxs("span", {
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
						stage === "form" && /* @__PURE__ */ jsxs("div", {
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
							children: [/* @__PURE__ */ jsx("div", {
								className: "ap-step-title",
								style: { marginBottom: 8 },
								children: "What you told us"
							}), /* @__PURE__ */ jsxs("div", {
								className: "ap-pay-summary",
								style: { padding: 16 },
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "ap-pay-summary-row",
										children: [/* @__PURE__ */ jsx("span", { children: "Concern" }), /* @__PURE__ */ jsx("strong", { children: notes.split("\n")[0] })]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-pay-summary-row",
										children: [/* @__PURE__ */ jsx("span", { children: "Date" }), /* @__PURE__ */ jsx("strong", { children: date ? formatDisplayDate(date) : "—" })]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "ap-pay-summary-row",
										children: [/* @__PURE__ */ jsx("span", { children: "Preferred time" }), /* @__PURE__ */ jsx("strong", { children: displayTime || "—" })]
									})
								]
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ap-step",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "ap-step-header",
									children: [/* @__PURE__ */ jsx("span", {
										className: "ap-step-num",
										children: "1"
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
								uploadErr && /* @__PURE__ */ jsx("p", {
									role: "alert",
									className: "ap-error",
									children: uploadErr
								}),
								/* @__PURE__ */ jsx(ReportFileList, {
									files: reports,
									onRemove: removeReport,
									uploaded: true
								})
							]
						}),
						/* @__PURE__ */ jsxs("button", {
							className: "ap-submit",
							type: "button",
							onClick: handleProceedClick,
							disabled: priceInfo.loading,
							children: [
								"Proceed to Payment - ",
								priceInfo.loading ? "…" : formatPrice(priceInfo.amount, priceInfo.currency),
								" →"
							]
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
					formData: {
						notes,
						date,
						time: displayTime
					},
					uploadedReports: reports,
					onBack: () => {
						setStage("form");
						setConfirmErr("");
					},
					onProfileIncomplete: () => {
						track("booking_step", {
							step_name: "details",
							service_type: bookingServiceType(selection)
						});
						setStage("details");
					},
					onComplete: (paymentRef, gateway) => createAppointment(paymentRef, gateway)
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
							children: "Payment confirmed. Our team will review and assign a doctor shortly."
						}),
						reportsWarning && /* @__PURE__ */ jsx("p", {
							role: "alert",
							className: "ap-error",
							"data-testid": "reports-warning",
							children: reportsWarning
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
									disabled: !allConsentsChecked,
									onClick: handleConsentConfirm,
									children: "Confirm & Continue →"
								})]
							})
						]
					})
				})
			]
		})]
	});
}
//#endregion
export { CategoryAppointmentConfirm as default };
