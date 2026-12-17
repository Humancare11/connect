import { i as URGENCY_META, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { t as partnerApi } from "./partnerApi-CIR3V1h9.js";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useMutation, useQueryClient } from "@tanstack/react-query";
//#region src/pages/partner/SubmitCare.jsx
var STEPS = [
	"When",
	"What",
	"Where",
	"Patient"
];
var EMPTY = {
	urgency: "routine",
	serviceType: "teleconsultation",
	preferredDate: "",
	preferredTime: "",
	country: "",
	state: "",
	postalCode: "",
	pharmacyAddress: "",
	clinicName: "",
	address: "",
	patientName: "",
	dob: "",
	gender: "",
	phone: "",
	language: "",
	complaint: ""
};
var URGENCY_ICONS = {
	routine: /* @__PURE__ */ jsxs("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "9"
		}), /* @__PURE__ */ jsx("path", { d: "M12 7v5l3 3" })]
	}),
	urgent: /* @__PURE__ */ jsxs("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M12 9v4M12 17h.01" }), /* @__PURE__ */ jsx("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" })]
	}),
	emergency: /* @__PURE__ */ jsx("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ jsx("path", { d: "M22 12h-4l-3 9L9 3l-3 9H2" })
	})
};
var DEFAULT_URGENCY_ICON = /* @__PURE__ */ jsx("svg", {
	width: "18",
	height: "18",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: /* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "9"
	})
});
var SERVICE_ICONS = {
	teleconsultation: /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M23 7l-7 5 7 5V7z" }), /* @__PURE__ */ jsx("rect", {
			x: "1",
			y: "5",
			width: "15",
			height: "14",
			rx: "2"
		})]
	}),
	"house-call": /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M3 9.5 12 3l9 6.5" }),
			/* @__PURE__ */ jsx("path", { d: "M5 10v10h14V10" }),
			/* @__PURE__ */ jsx("path", { d: "M9 20v-6h6v6" })
		]
	}),
	"in-clinic": /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M3 21V7l9-4 9 4v14" }), /* @__PURE__ */ jsx("path", { d: "M9 21v-6h6v6M9 12h.01M15 12h.01M12 8h.01" })]
	})
};
var DEFAULT_SERVICE_ICON = /* @__PURE__ */ jsx("svg", {
	width: "20",
	height: "20",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "1.9",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: /* @__PURE__ */ jsx("rect", {
		x: "3",
		y: "4",
		width: "18",
		height: "16",
		rx: "2"
	})
});
function SubmitCare() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [step, setStep] = useState(1);
	const [form, setForm] = useState(EMPTY);
	const [error, setError] = useState("");
	const set = (patch) => setForm((f) => ({
		...f,
		...patch
	}));
	const mutation = useMutation({
		mutationFn: (payload) => partnerApi.submitCase(payload),
		onSuccess: (created) => {
			queryClient.invalidateQueries({ queryKey: ["partner"] });
			navigate(`/partner-dashboard/cases/${created._id}`, { replace: true });
		},
		onError: (err) => setError(err.response?.data?.msg || "Could not submit the case.")
	});
	const submit = () => {
		setError("");
		if (!form.patientName.trim()) {
			setStep(4);
			setError("Patient name is required.");
			return;
		}
		if (!form.complaint.trim()) {
			setStep(4);
			setError("A chief complaint is required.");
			return;
		}
		if (!form.country.trim()) {
			setStep(3);
			setError("Patient country is required.");
			return;
		}
		mutation.mutate({
			serviceType: form.serviceType,
			urgency: form.urgency,
			preferredDate: form.preferredDate,
			preferredTime: form.preferredTime,
			patient: {
				name: form.patientName,
				dob: form.dob,
				gender: form.gender,
				phone: form.phone,
				language: form.language,
				complaint: form.complaint
			},
			location: {
				country: form.country,
				state: form.state,
				postalCode: form.postalCode,
				pharmacyAddress: form.serviceType === "teleconsultation" ? form.pharmacyAddress : "",
				clinicName: form.serviceType === "in-clinic" ? form.clinicName : "",
				address: form.serviceType === "teleconsultation" ? "" : form.address
			}
		});
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page pt-submit-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "pt-page-head",
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "pt-page-eyebrow",
						children: "New case"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "pt-page-title",
						children: "Submit new case"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "pt-page-sub",
						children: "Provide the details and our team will action it"
					})
				] })
			}),
			/* @__PURE__ */ jsx("ol", {
				className: "pt-stepper",
				"aria-label": `Step ${step} of ${STEPS.length}`,
				children: STEPS.map((label, i) => {
					const n = i + 1;
					const done = step > n;
					const current = step === n;
					return /* @__PURE__ */ jsxs("li", {
						className: `pt-stepper-item${done ? " is-done" : ""}${current ? " is-current" : ""}`,
						"aria-current": current ? "step" : void 0,
						children: [/* @__PURE__ */ jsx("span", {
							className: "pt-stepper-marker",
							children: done ? /* @__PURE__ */ jsx("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "3",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								"aria-hidden": "true",
								children: /* @__PURE__ */ jsx("path", { d: "M20 6 9 17l-5-5" })
							}) : n
						}), /* @__PURE__ */ jsx("span", {
							className: "pt-stepper-label",
							children: label
						})]
					}, label);
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pt-card pt-submit-card",
				children: [
					error && /* @__PURE__ */ jsxs("div", {
						className: "pt-error",
						children: [/* @__PURE__ */ jsxs("svg", {
							width: "16",
							height: "16",
							viewBox: "0 0 24 24",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "2",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							children: [/* @__PURE__ */ jsx("circle", {
								cx: "12",
								cy: "12",
								r: "9"
							}), /* @__PURE__ */ jsx("path", { d: "M12 8v5M12 16h.01" })]
						}), /* @__PURE__ */ jsx("span", { children: error })]
					}),
					step === 1 && /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("h3", {
							className: "pt-step-title",
							children: "When is the service needed?"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Urgency level" }), /* @__PURE__ */ jsx("div", {
								className: "pt-urgency-grid",
								children: Object.entries(URGENCY_META).map(([key, val]) => /* @__PURE__ */ jsxs("button", {
									type: "button",
									onClick: () => set({ urgency: key }),
									className: `pt-urgency-card${form.urgency === key ? " selected" : ""}`,
									style: { "--u-color": val.color },
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "pt-urgency-icon",
											children: URGENCY_ICONS[key] || DEFAULT_URGENCY_ICON
										}),
										/* @__PURE__ */ jsx("span", {
											className: "pt-urgency-label",
											children: val.label
										}),
										/* @__PURE__ */ jsx("span", { className: "pt-urgency-dot" })
									]
								}, key))
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-grid-2",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Preferred date" }), /* @__PURE__ */ jsx("input", {
									type: "date",
									value: form.preferredDate,
									onChange: (e) => set({ preferredDate: e.target.value })
								})]
							}), /* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Preferred time" }), /* @__PURE__ */ jsx("input", {
									type: "time",
									value: form.preferredTime,
									onChange: (e) => set({ preferredTime: e.target.value })
								})]
							})]
						})
					] }),
					step === 2 && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h3", {
						className: "pt-step-title",
						children: "What type of service?"
					}), /* @__PURE__ */ jsx("div", {
						className: "pt-service-list",
						children: Object.entries(SERVICE_META).map(([key, val]) => /* @__PURE__ */ jsxs("button", {
							type: "button",
							onClick: () => set({ serviceType: key }),
							className: `pt-service-card${form.serviceType === key ? " selected" : ""}`,
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "pt-service-icon",
									children: SERVICE_ICONS[key] || DEFAULT_SERVICE_ICON
								}),
								/* @__PURE__ */ jsxs("span", {
									className: "pt-service-text",
									children: [/* @__PURE__ */ jsx("span", {
										className: "pt-service-title",
										children: val.label
									}), /* @__PURE__ */ jsx("span", {
										className: "pt-service-desc",
										children: val.desc
									})]
								}),
								/* @__PURE__ */ jsx("span", {
									className: "pt-service-check",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx("svg", {
										width: "12",
										height: "12",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "3",
										strokeLinecap: "round",
										strokeLinejoin: "round",
										children: /* @__PURE__ */ jsx("path", { d: "M20 6 9 17l-5-5" })
									})
								})
							]
						}, key))
					})] }),
					step === 3 && /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("h3", {
							className: "pt-step-title",
							children: "Where is the patient?"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-grid-3",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Country *" }), /* @__PURE__ */ jsx("input", {
										value: form.country,
										onChange: (e) => set({ country: e.target.value })
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "State / Province" }), /* @__PURE__ */ jsx("input", {
										value: form.state,
										onChange: (e) => set({ state: e.target.value })
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Pincode / ZIP code" }), /* @__PURE__ */ jsx("input", {
										value: form.postalCode,
										onChange: (e) => set({ postalCode: e.target.value }),
										inputMode: "numeric",
										autoComplete: "postal-code",
										placeholder: "e.g. 560001"
									})]
								})
							]
						}),
						form.serviceType === "teleconsultation" && /* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Pharmacy address (optional)" }), /* @__PURE__ */ jsx("input", {
								value: form.pharmacyAddress,
								onChange: (e) => set({ pharmacyAddress: e.target.value })
							})]
						}),
						form.serviceType === "in-clinic" && /* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Clinic / hospital name" }), /* @__PURE__ */ jsx("input", {
								value: form.clinicName,
								onChange: (e) => set({ clinicName: e.target.value })
							})]
						}),
						(form.serviceType === "house-call" || form.serviceType === "in-clinic") && /* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Full address" }), /* @__PURE__ */ jsx("input", {
								value: form.address,
								onChange: (e) => set({ address: e.target.value })
							})]
						})
					] }),
					step === 4 && /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("h3", {
							className: "pt-step-title",
							children: "Patient information"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Full name *" }), /* @__PURE__ */ jsx("input", {
								value: form.patientName,
								onChange: (e) => set({ patientName: e.target.value })
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-grid-2",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Date of birth" }), /* @__PURE__ */ jsx("input", {
										type: "date",
										value: form.dob,
										onChange: (e) => set({ dob: e.target.value })
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Gender" }), /* @__PURE__ */ jsxs("select", {
										value: form.gender,
										onChange: (e) => set({ gender: e.target.value }),
										children: [
											/* @__PURE__ */ jsx("option", {
												value: "",
												children: "Select"
											}),
											/* @__PURE__ */ jsx("option", { children: "Male" }),
											/* @__PURE__ */ jsx("option", { children: "Female" }),
											/* @__PURE__ */ jsx("option", { children: "Other" })
										]
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Phone number" }), /* @__PURE__ */ jsx("input", {
										value: form.phone,
										onChange: (e) => set({ phone: e.target.value })
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "pt-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Language preference" }), /* @__PURE__ */ jsx("input", {
										value: form.language,
										onChange: (e) => set({ language: e.target.value })
									})]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pt-field",
							children: [/* @__PURE__ */ jsx("label", { children: "Chief complaint / symptoms *" }), /* @__PURE__ */ jsx("textarea", {
								rows: 3,
								value: form.complaint,
								onChange: (e) => set({ complaint: e.target.value })
							})]
						})
					] }),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-actions",
						children: [/* @__PURE__ */ jsxs("button", {
							type: "button",
							className: "pt-btn pt-btn-ghost",
							disabled: step === 1 || mutation.isPending,
							onClick: () => {
								setError("");
								setStep((s) => Math.max(1, s - 1));
							},
							children: [/* @__PURE__ */ jsx("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.4",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								children: /* @__PURE__ */ jsx("path", { d: "M19 12H5M12 19l-7-7 7-7" })
							}), "Back"]
						}), step < 4 ? /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: "pt-btn",
							onClick: () => {
								setError("");
								setStep((s) => Math.min(4, s + 1));
							},
							children: ["Next", /* @__PURE__ */ jsx("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.4",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								children: /* @__PURE__ */ jsx("path", { d: "M5 12h14M12 5l7 7-7 7" })
							})]
						}) : /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "pt-btn pt-btn-submit",
							disabled: mutation.isPending,
							onClick: submit,
							children: mutation.isPending ? "Submitting…" : "Submit case"
						})]
					})
				]
			})
		]
	});
}
//#endregion
export { SubmitCare as default };
